#!/usr/bin/env node
/** Run one Lighthouse audit in an isolated process with a clean Chrome profile. */

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const chromeLauncher = require("chrome-launcher");
const lighthouseModule = require("lighthouse");
const lighthouse = lighthouseModule.default || lighthouseModule;

function arg(name) {
  const prefix = `--${name}=`;
  const found = process.argv.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : "";
}

const url = arg("url");
const device = arg("device") || "mobile";
const file = arg("file");
const index = Number(arg("index") || 0);

if (!url || !file) {
  console.error("usage: audit-one.cjs --url=... --device=mobile|desktop --file=... [--index=0]");
  process.exit(2);
}

async function settingsFor() {
  const { screenEmulationMetrics, throttling, userAgents } = await import(
    "lighthouse/core/config/constants.js"
  );
  if (device === "desktop") {
    return {
      formFactor: "desktop",
      throttling: throttling.desktopDense4G,
      screenEmulation: screenEmulationMetrics.desktop,
      emulatedUserAgent: userAgents.desktop,
    };
  }
  return {
    formFactor: "mobile",
    throttling: throttling.mobileSlow4G,
    screenEmulation: screenEmulationMetrics.mobile,
    emulatedUserAgent: userAgents.mobile,
  };
}

async function main() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), `lh-one-${index}-`));
  const chrome = await chromeLauncher.launch({
    chromeFlags: [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
      "--no-first-run",
      "--no-default-browser-check",
      `--user-data-dir=${profile}`,
    ],
  });
  try {
    const result = await lighthouse(
      url,
      {
        port: chrome.port,
        output: "json",
        logLevel: "silent",
        onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
      },
      {
        extends: "lighthouse:default",
        settings: await settingsFor(),
      }
    );
    fs.writeFileSync(file, JSON.stringify(result.lhr, null, 2));
    const scores = Object.fromEntries(
      Object.entries(result.lhr.categories || {}).map(([k, v]) => [
        k,
        Math.round((v.score || 0) * 100),
      ])
    );
    console.log(JSON.stringify({ ok: true, scores }));
  } catch (error) {
    const failure = { ok: false, error: String(error?.message || error) };
    fs.writeFileSync(`${file}.error.json`, JSON.stringify({ url, device, ...failure }, null, 2));
    console.log(JSON.stringify(failure));
    process.exitCode = 1;
  } finally {
    await chrome.kill();
    fs.rmSync(profile, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.log(JSON.stringify({ ok: false, error: String(error?.message || error) }));
  process.exitCode = 1;
});
