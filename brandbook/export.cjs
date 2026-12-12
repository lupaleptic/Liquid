// Exports PNG logos (transparent, 2048 px on the long side) and the brand book PDF.
// Usage: node brandbook/export.cjs   (needs Playwright with Chromium)
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const svgDir = path.join(root, "brand/logo/svg");
const pngDir = path.join(root, "brand/logo/png");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  fs.mkdirSync(pngDir, { recursive: true });

  for (const file of fs.readdirSync(svgDir).filter((f) => f.endsWith(".svg"))) {
    const svg = fs.readFileSync(path.join(svgDir, file), "utf8");
    const [, , , w, h] = svg.match(/viewBox="([\d.-]+) ([\d.-]+) ([\d.]+) ([\d.]+)"/).map(Number);
    const scale = 2048 / Math.max(w, h);
    const W = Math.round(w * scale), H = Math.round(h * scale);
    await page.setViewportSize({ width: W, height: H });
    await page.setContent(
      `<html><body style="margin:0;background:transparent">${svg.replace("<svg ", `<svg width="${W}" height="${H}" `)}</body></html>`
    );
    await page.screenshot({ path: path.join(pngDir, file.replace(".svg", ".png")), omitBackground: true });
  }

  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("file://" + path.join(__dirname, "index.html"));
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({
    path: path.join(__dirname, "Liquid-Brand-Identity.pdf"),
    width: "1920px",
    height: "1080px",
    printBackground: true,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
  });
  await browser.close();
  console.log("PNG logos and PDF exported");
})();
