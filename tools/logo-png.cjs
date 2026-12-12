// Renders brand/logo/svg/*.svg to transparent PNGs in brand/logo/png (2048 px long side; icons at fixed sizes).
// Usage: node tools/logo-png.cjs   (needs Playwright)
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const svgDir = path.join(root, "brand/logo/svg"), pngDir = path.join(root, "brand/logo/png");
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  fs.rmSync(pngDir, { recursive: true, force: true }); fs.mkdirSync(pngDir, { recursive: true });
  const jobs = [];
  for (const f of fs.readdirSync(svgDir)) {
    const s = fs.readFileSync(path.join(svgDir, f), "utf8");
    const [, , w, h] = s.match(/viewBox="([^"]+)"/)[1].split(" ").map(Number);
    const base = f.replace(".svg", "");
    if (base === "liquid-favicon") for (const n of [16, 32, 48, 180, 512]) jobs.push([s, n, n, `${base}-${n}.png`]);
    else if (base.includes("app-icon")) jobs.push([s, 1024, 1024, `${base}.png`]);
    else if (base === "liquid-avatar") jobs.push([s, 800, 800, `${base}.png`]);
    else { const k = 2048 / Math.max(w, h); jobs.push([s, Math.round(w * k), Math.round(h * k), `${base}.png`]); }
  }
  for (const [s, w, h, name] of jobs) {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<style>*{margin:0}svg{display:block;width:${w}px;height:${h}px}</style>${s}`);
    await p.screenshot({ path: path.join(pngDir, name), omitBackground: true });
  }
  console.log(`${jobs.length} PNGs → brand/logo/png`); await b.close();
})();
