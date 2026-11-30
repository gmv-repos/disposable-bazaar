#!/usr/bin/env node
/**
 * Build a complete inventory of publicly reachable live URLs.
 *
 * Starts from the production sitemap and known route seeds, fetches each page,
 * follows same-origin HTML links, and probes common paginated routes.
 */

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const ORIGIN = process.env.SITE_ORIGIN || "https://dispasible-bazar-persnal.vercel.app";
const OUT_DIR = path.join(ROOT, "reports");
const SITEMAP_URL = `${ORIGIN}/sitemap.xml`;

const STATIC_SEEDS = [
  "/",
  "/shop/",
  "/blog/",
  "/about-us/",
  "/contact-us/",
  "/customization/",
  "/bundles/",
  "/reviews/",
  "/privacy-policy/",
  "/return-policy/",
  "/terms-and-conditions/",
  "/cart/",
  "/checkout/",
  "/login/",
  "/register/",
  "/profile/",
  "/wishlist/",
  "/security/",
  "/inquiry/",
  "/inquiryform/",
  "/customdetails/",
  "/customizatiocategory/",
  "/errorpage/",
  "/CustomSeo/",
];

function normalize(raw) {
  try {
    const u = new URL(raw, ORIGIN);
    if (u.origin !== ORIGIN) return null;
    if (u.pathname.startsWith("/_next/") || u.pathname.startsWith("/api/")) return null;
    if (/\.(?:js|css|png|jpe?g|gif|svg|webp|ico|txt|xml|woff2?|ttf)$/i.test(u.pathname)) return null;
    u.search = "";
    u.hash = "";
    if (!u.pathname.endsWith("/")) u.pathname += "/";
    return u.toString();
  } catch {
    return null;
  }
}

function templateFor(pathname) {
  if (pathname === "/") return "home";
  if (pathname.startsWith("/product/")) return "product";
  if (pathname.startsWith("/product-category/")) return "category";
  if (pathname.startsWith("/customization/")) return "customization";
  if (pathname.startsWith("/bundle/")) return "bundle";
  if (pathname.startsWith("/blog/page/")) return "blog-pagination";
  if (pathname.startsWith("/shop/")) return "shop-pagination";
  if (pathname.startsWith("/bundles/")) return "bundle-pagination";
  if (pathname.startsWith("/blog/")) return "blog-listing";
  if (/^\/[a-z0-9-]+\/$/.test(pathname)) return "blog-detail-or-static";
  return "other";
}

async function fetchStatus(url) {
  try {
    const res = await fetch(url, { redirect: "follow" });
    const contentType = res.headers.get("content-type") || "";
    const html = contentType.includes("text/html") ? await res.text() : "";
    return { url, status: res.status, contentType, html, finalUrl: res.url };
  } catch (error) {
    return { url, status: 0, contentType: "", html: "", error: String(error?.message || error) };
  }
}

function extractLinks(html) {
  const links = [];
  for (const match of html.matchAll(/\b(?:href|action)=["']([^"']+)["']/gi)) {
    const normalized = normalize(match[1]);
    if (normalized) links.push(normalized);
  }
  return links;
}

async function main() {
  const sitemap = await fetch(SITEMAP_URL).then((r) => r.text());
  const sitemapUrls = [...sitemap.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)].map((m) => normalize(m[1]));
  const seeds = [...sitemapUrls, ...STATIC_SEEDS.map((p) => normalize(`${ORIGIN}${p}`))].filter(Boolean);

  // Common paginated routes, probed because they are not in the XML sitemap.
  for (const prefix of ["/shop/", "/blog/page/", "/bundles/"]) {
    for (let i = 1; i <= 30; i++) seeds.push(normalize(`${ORIGIN}${prefix}${i}/`));
  }

  const queue = [...new Set(seeds)];
  const seen = new Set();
  const results = [];
  const concurrency = 8;
  let cursor = 0;

  async function worker() {
    while (cursor < queue.length) {
      const url = queue[cursor++];
      if (seen.has(url)) continue;
      seen.add(url);
      const result = await fetchStatus(url);
      results.push({
        url: result.finalUrl || url,
        requestedUrl: url,
        status: result.status,
        template: templateFor(new URL(result.finalUrl || url).pathname),
        error: result.error || "",
      });
      if (result.status >= 200 && result.status < 300 && result.html) {
        for (const link of extractLinks(result.html)) {
          if (!seen.has(link)) queue.push(link);
        }
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, worker));

  const live = results
    .filter((r) => r.status >= 200 && r.status < 300)
    .map((r) => r.url)
    .filter((u) => new URL(u).pathname !== "/robots.txt/")
    .sort();
  const uniqueLive = [...new Set(live)];

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, "live-urls.txt"), uniqueLive.join("\n") + "\n");

  const headers = ["URL", "Requested URL", "Status", "Template", "Error"];
  const csv = [
    headers.join(","),
    ...results
      .sort((a, b) => a.url.localeCompare(b.url))
      .map((r) =>
        [r.url, r.requestedUrl, r.status, r.template, r.error]
          .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
          .join(",")
      ),
  ].join("\r\n");
  fs.writeFileSync(path.join(OUT_DIR, "url-inventory.csv"), csv);

  const counts = {};
  for (const url of uniqueLive) {
    const t = templateFor(new URL(url).pathname);
    counts[t] = (counts[t] || 0) + 1;
  }
  console.log(`Probed ${results.length} URLs; ${uniqueLive.length} live.`);
  console.log(JSON.stringify(counts, null, 2));
  console.log(`Wrote ${path.relative(ROOT, path.join(OUT_DIR, "live-urls.txt"))}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
