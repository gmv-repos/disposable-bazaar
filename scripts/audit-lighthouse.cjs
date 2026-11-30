#!/usr/bin/env node
/**
 * Site-wide Lighthouse audit runner.
 *
 * Uses a clean temporary Chrome profile per worker and Google Lighthouse as the
 * source of truth. Produces one raw LHR per URL/device plus a CSV/Markdown
 * report using the benchmarks from the reference document.
 */

const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..");
const REPORTS = path.join(ROOT, "reports");
const SITEMAP_URL =
  process.env.SITEMAP_URL ||
  "https://dispasible-bazar-persnal.vercel.app/sitemap.xml";

function arg(name, fallback) {
  const prefix = `--${name}=`;
  const found = process.argv.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : fallback;
}

const phase = arg("phase", "audit");
const devices = arg("devices", "mobile,desktop").split(",").filter(Boolean);
const concurrency = Math.max(1, Number(arg("concurrency", "4")) || 4);
const limit = Math.max(0, Number(arg("limit", "0")) || 0);
const urlFile = arg("urls", "");
const typeFilter = arg("type", "");
const reportsDir = path.join(REPORTS, phase);
const rawDir = path.join(reportsDir, "raw");

fs.mkdirSync(rawDir, { recursive: true });

function templateFor(urlPath) {
  if (urlPath === "/") return "home";
  if (urlPath.startsWith("/product/")) return "product";
  if (urlPath.startsWith("/product-category/")) return "category";
  if (urlPath.startsWith("/customization/")) return "customization";
  if (urlPath.startsWith("/blog/")) return "blog-listing";
  if (/^\/[a-z0-9-]+\/$/.test(urlPath)) return "blog-detail-or-static";
  return "other";
}

function safeName(url) {
  const parsed = new URL(url);
  const slug = parsed.pathname.replace(/^\/+|\/+$/g, "").replace(/[^a-zA-Z0-9]+/g, "-");
  return slug || "home";
}

async function getUrls() {
  let urls;
  if (urlFile) {
    urls = fs
      .readFileSync(path.resolve(urlFile), "utf8")
      .split(/\r?\n/)
      .map((u) => u.trim())
      .filter(Boolean);
  } else {
    const res = await fetch(SITEMAP_URL);
    if (!res.ok) throw new Error(`Failed to fetch sitemap: ${res.status}`);
    const xml = await res.text();
    urls = [...xml.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)].map((m) => m[1].trim());
  }

  urls = [...new Set(urls)]
    .filter((u) => {
      try {
        new URL(u);
        return true;
      } catch {
        return false;
      }
    })
    .sort();

  if (typeFilter) {
    urls = urls.filter((u) => templateFor(new URL(u).pathname) === typeFilter);
  }
  if (limit) urls = urls.slice(0, limit);
  return urls;
}

function auditOne(url, device, index) {
  const file = path.join(rawDir, `${safeName(url)}-${device}.json`);
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [
        path.join(__dirname, "audit-one.cjs"),
        `--url=${url}`,
        `--device=${device}`,
        `--file=${file}`,
        `--index=${index}`,
      ],
      { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] }
    );
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.stderr.on("data", (chunk) => (stderr += chunk));
    child.on("error", (error) => {
      resolve({ url, device, ok: false, file: null, error: String(error?.message || error) });
    });
    child.on("close", (code) => {
      let parsed = null;
      try {
        parsed = JSON.parse(stdout.trim().split(/\r?\n/).pop() || "{}");
      } catch {
        // handled below
      }
      if (code === 0 && parsed?.ok) {
        resolve({ url, device, ok: true, file, scores: parsed.scores });
        return;
      }
      const error = parsed?.error || stderr.trim() || `Audit process exited with code ${code}`;
      fs.writeFileSync(
        path.join(rawDir, `${safeName(url)}-${device}.error.json`),
        JSON.stringify({ url, device, error }, null, 2)
      );
      resolve({ url, device, ok: false, file: null, error });
    });
  });
}

function scoreOf(lhr, category) {
  const value = lhr?.categories?.[category]?.score;
  return value === null || value === undefined ? null : Math.round(value * 100);
}

function metric(lhr, id) {
  const value = lhr?.audits?.[id]?.numericValue;
  return value === null || value === undefined ? null : Math.round(value);
}

function statusFor(device, scores) {
  const perfTarget = device === "desktop" ? 90 : 85;
  const checks = [
    scores.performance >= perfTarget,
    scores.accessibility === 100,
    scores["best-practices"] === 100,
    scores.seo === 100,
  ];
  return checks.every(Boolean) ? "PASS" : "FAIL";
}

function buildReports(results) {
  const rows = [];
  const failures = [];
  for (const result of results) {
    if (!result.ok) {
      failures.push(result);
      continue;
    }
    const lhr = JSON.parse(fs.readFileSync(result.file, "utf8"));
    const scores = {
      performance: scoreOf(lhr, "performance"),
      accessibility: scoreOf(lhr, "accessibility"),
      "best-practices": scoreOf(lhr, "best-practices"),
      seo: scoreOf(lhr, "seo"),
    };
    rows.push({
      url: result.url,
      device: result.device,
      template: templateFor(new URL(result.url).pathname),
      performance: scores.performance,
      accessibility: scores.accessibility,
      bestPractices: scores["best-practices"],
      seo: scores.seo,
      lcpMs: metric(lhr, "largest-contentful-paint"),
      tbtMs: metric(lhr, "total-blocking-time"),
      cls: lhr?.audits?.["cumulative-layout-shift"]?.numericValue ?? null,
      status: statusFor(result.device, scores),
      report: path.relative(ROOT, result.file).replace(/\\/g, "/"),
    });
  }

  rows.sort((a, b) => a.url.localeCompare(b.url) || a.device.localeCompare(b.device));

  const header = [
    "URL",
    "Device",
    "Template",
    "Performance",
    "Accessibility",
    "Best Practices",
    "SEO",
    "LCP (ms)",
    "TBT (ms)",
    "CLS",
    "Status",
    "Report",
  ];
  const csv = [
    header.join(","),
    ...rows.map((r) =>
      [
        r.url,
        r.device,
        r.template,
        r.performance,
        r.accessibility,
        r.bestPractices,
        r.seo,
        r.lcpMs,
        r.tbtMs,
        r.cls === null ? "" : r.cls.toFixed(4),
        r.status,
        r.report,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    ),
  ].join("\r\n");
  const csvFile = path.join(reportsDir, "scores.csv");
  fs.writeFileSync(csvFile, csv);

  const byTemplate = new Map();
  for (const row of rows) {
    const key = `${row.template} / ${row.device}`;
    if (!byTemplate.has(key)) byTemplate.set(key, []);
    byTemplate.get(key).push(row);
  }
  const avg = (arr, key) => {
    const nums = arr.map((r) => r[key]).filter((n) => typeof n === "number");
    return nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : "n/a";
  };
  const md = [
    `# Lighthouse audit: ${phase}`,
    "",
    `Generated: ${new Date().toISOString()}`,
    "",
    `Targets: Performance >=90 desktop / >=85 mobile; Accessibility, Best Practices, and SEO = 100 on both devices.`,
    "",
    `- URL/device combinations: **${rows.length}**`,
    `- Passing: **${rows.filter((r) => r.status === "PASS").length}**`,
    `- Failing: **${rows.filter((r) => r.status === "FAIL").length}**`,
    `- Audit errors: **${failures.length}**`,
    "",
    "| Template / Device | Count | Perf avg | A11y avg | BP avg | SEO avg | Passing |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...[...byTemplate.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, arr]) => {
        const pass = arr.filter((r) => r.status === "PASS").length;
        return `| ${key} | ${arr.length} | ${avg(arr, "performance")} | ${avg(arr, "accessibility")} | ${avg(arr, "bestPractices")} | ${avg(arr, "seo")} | ${pass}/${arr.length} |`;
      }),
    "",
    "Full URL-by-URL results: `scores.csv`. Raw Lighthouse reports: `raw/`.",
    "",
  ];
  if (failures.length) {
    md.push("## Audit errors", "");
    for (const f of failures) md.push(`- ${f.device} ${f.url}: ${f.error}`);
  }
  fs.writeFileSync(path.join(reportsDir, "summary.md"), md.join("\n"));

  return { rows, failures, csvFile };
}

async function main() {
  const urls = await getUrls();
  const jobs = [];
  for (const url of urls) for (const device of devices) jobs.push({ url, device });
  console.log(
    `Auditing ${jobs.length} URL/device combinations (${urls.length} URLs, ${devices.join("/")}) with ${concurrency} workers.`
  );

  const results = [];
  let cursor = 0;
  async function worker(index) {
    while (cursor < jobs.length) {
      const job = jobs[cursor++];
      const label = `${job.device} ${new URL(job.url).pathname}`;
      const started = Date.now();
      const result = await auditOne(job.url, job.device, index);
      results.push(result);
      const scores = result.ok
        ? Object.entries(result.scores).map(([k, v]) => `${k}=${v}`).join(" ")
        : `ERROR ${result.error}`;
      console.log(`[${results.length}/${jobs.length}] ${label} ${scores} (${Date.now() - started}ms)`);
    }
  }
  await Promise.all(Array.from({ length: concurrency }, (_, i) => worker(i)));

  const built = buildReports(results);
  console.log(`\nWrote ${built.csvFile}`);
  console.log(`PASS ${built.rows.filter((r) => r.status === "PASS").length}/${built.rows.length}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
