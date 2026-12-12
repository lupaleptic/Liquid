// Renders each animation stage in the brand book to an MP4 (1920 x 1080, 30 fps)
// by pausing the CSS animations and stepping them frame by frame.
// Usage: node brandbook/motion.cjs [name ...]     (needs Playwright + ffmpeg)
const { chromium } = require("playwright");
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const out = path.join(__dirname, "..", "brand", "motion");
const FPS = 30;
const PIECES = { "logo-reveal": 6, "q-pour": 5, "sky-cycle": 20, verify: 5, notification: 6, "24h": 5, "sweep-wipe": 7.5, process: 6, "rain-level": 8 };
const only = process.argv.slice(2);

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto("file://" + path.join(__dirname, "index.html"));
  await page.evaluate(() => document.fonts.ready);

  for (const [name, secs] of Object.entries(PIECES)) {
    if (only.length && !only.includes(name)) continue;
    await page.evaluate((n) => {
      document.body.classList.add("solo");
      document.querySelectorAll(".st").forEach((s) => s.classList.toggle("on", s.dataset.anim === n));
      window.scrollTo(0, 0);
    }, name);
    const file = path.join(out, `liquid-${name}.mp4`);
    const ff = spawn("ffmpeg", ["-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-",
      "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-movflags", "+faststart", file]);
    const frames = Math.round(secs * FPS);
    for (let f = 0; f < frames; f++) {
      await page.evaluate((t) => {
        const el = document.querySelector(".st.on");
        for (const a of el.getAnimations({ subtree: true })) { a.pause(); a.currentTime = t; }
      }, (f * 1000) / FPS);
      const buf = await page.screenshot({ type: "jpeg", quality: 95 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
      if (f === Math.round(frames * 0.6)) fs.writeFileSync(path.join(out, `liquid-${name}.jpg`), buf);
    }
    ff.stdin.end();
    await new Promise((r) => ff.on("close", r));
    console.log(`${name}: ${frames} frames → ${path.relative(process.cwd(), file)}`);
  }
  await browser.close();
})();
