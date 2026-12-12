// Records the logo page's motion studies to MP4 (1920×1080, 30 fps) in brand/logo/motion.
// Usage: serve the repo root on :8765, then node tools/logo-motion.cjs   (needs Playwright + ffmpeg)
const { chromium } = require("playwright");
const { spawn } = require("child_process");
const fs = require("fs"), path = require("path");
const out = path.join(__dirname, "..", "brand/logo/motion");
const JOBS = { reveal: "reveal", ripple: "ripple", products: "products", level: "level", nodes: "points", outline2: "outlines", construct: "construction" };
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  for (const [scene, name] of Object.entries(JOBS)) {
    await p.goto(`http://localhost:8765/index.html?scene=${scene}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    const dur = await p.evaluate(() => window.__dur), N = Math.round(dur * 30);
    const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", "30", "-i", "-", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-movflags", "+faststart", path.join(out, `liquid-logo-${name}.mp4`)]);
    for (let i = 0; i < N; i++) {
      await p.evaluate((t) => window.__seek(t), i / 30);
      const buf = await p.screenshot({ type: "jpeg", quality: 92 });
      if (i === Math.round(N * .6)) fs.writeFileSync(path.join(out, `liquid-logo-${name}.jpg`), buf);
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
    }
    ff.stdin.end(); await new Promise((r) => ff.on("close", r)); console.log(name, N, "frames");
  }
  await b.close();
})();
