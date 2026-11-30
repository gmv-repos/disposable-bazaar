#!/usr/bin/env node
/** Diagnostic: capture layout-shift entries and source nodes for one URL. */

const chromeLauncher = require("chrome-launcher");
const puppeteer = require("puppeteer-core");

function arg(name) {
  const prefix = `--${name}=`;
  const found = process.argv.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : "";
}

const url = arg("url");
const waitMs = Number(arg("wait") || 8000);
const device = arg("device") || "desktop";

if (!url) {
  console.error("usage: debug-cls.cjs --url=... [--device=desktop|mobile] [--wait=8000]");
  process.exit(2);
}

async function main() {
  const browser = await puppeteer.launch({
    executablePath: chromeLauncher.getChromePath(),
    headless: "new",
    args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"],
  });
  try {
    const page = await browser.newPage();
    const viewport =
      device === "mobile"
        ? { width: 412, height: 823, deviceScaleFactor: 1.75, isMobile: true }
        : { width: 1350, height: 940, deviceScaleFactor: 1, isMobile: false };
    await page.setViewport(viewport);
    await page.evaluateOnNewDocument(() => {
      window.__clsEntries = [];
      function describe(node) {
        if (!node || node.nodeType !== 1) return null;
        const parts = [];
        let el = node;
        while (el && el.nodeType === 1 && parts.length < 8) {
          let part = el.tagName.toLowerCase();
          if (el.id) part += `#${el.id}`;
          if (el.className && typeof el.className === "string") {
            const cls = el.className.trim().split(/\s+/).slice(0, 3).join(".");
            if (cls) part += `.${cls}`;
          }
          parts.unshift(part);
          if (el === document.body) break;
          el = el.parentElement;
        }
        return {
          path: parts.join(" > "),
          text: (node.textContent || "").replace(/\s+/g, " ").slice(0, 100),
        };
      }
      function rect(r) {
        if (!r) return null;
        return {
          top: Math.round(r.top),
          left: Math.round(r.left),
          width: Math.round(r.width),
          height: Math.round(r.height),
        };
      }
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.hadRecentInput) continue;
          window.__clsEntries.push({
            value: entry.value,
            time: Math.round(entry.startTime),
            sources: (entry.sources || []).map((source) => ({
              node: describe(source.node),
              previousRect: rect(source.previousRect),
              currentRect: rect(source.currentRect),
            })),
          });
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto(url, { waitUntil: "load", timeout: 60000 });
    await new Promise((resolve) => setTimeout(resolve, waitMs));
    const entries = await page.evaluate(() => window.__clsEntries || []);
    console.log(JSON.stringify(entries, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
