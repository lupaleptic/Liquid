// Builds identity/index.html (the grid) and identity/anim/liquid-<story>.html (each story on its own), all self-contained.
// Usage: node tools/identity.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "identity");
const src = (f) => readFileSync(join(dir, "src", f), "utf8");
// the 3D stories and the files each one needs, forms first; a page gets the 3D engine and only the stories it plays
const THREE = { advance: ["hand3d.js", "advance3d.js"], earned: ["moon3d.js", "earned3d.js"], limits: ["top3d.js", "limits3d.js"] };
const fill = (html, keys) => html.replace("{{ENGINE}}", () => src("engine.js")).replace("{{SCENES}}", () => src("scenes.js")).replace("{{THREE}}\n", () => (keys.length ? ["engine3d.js", ...keys.flatMap((k) => THREE[k])].map((f) => `${src(f)}\n`).join("") : ""));
const page = fill(src("index.html"), Object.keys(THREE));
writeFileSync(join(dir, "index.html"), page);
const NAMES = { advance: "salary-advance", earned: "earned-wage-access", limits: "limits", repay: "repayment", day: "24-hours", transfer: "instant-transfer", employer: "employer-and-employees", payroll: "payroll-cycle", secure: "security-and-control", clear: "no-hidden-fees", approve: "approval" };
const TALE = {
  advance: "In 3D, a hand grabs at flying banknotes and misses twice, leaps, catches one in slow motion and flicks it into a fan under a rain of money.",
  earned: "In 3D, drops leap from the sea and build a moon slice by slice; one slice slides out early, turns into a coin and skips across the water, and the rest still fills up for payday.",
  limits: "Flat, from straight above, three seconds: coins fill a dashed ring until seven fit and the line turns solid; one more coin hits it, the line gives like a rubber band and flings it back out, and it returns as the first coin of the next round.",
};
const about = (k, n) => `Liquid ${n}: a full-screen looping animation drawn live in fine contour lines. ` + (TALE[k] || "One of Liquid's product stories, made to drop into a page.");
rmSync(join(dir, "anim"), { recursive: true, force: true }); mkdirSync(join(dir, "anim"));
for (const [k, n] of Object.entries(NAMES))
  writeFileSync(join(dir, "anim", `liquid-${n}.html`), fill(src("index.html"), THREE[k] ? [k] : []).replace("<title>Liquid identity</title>", `<title>Liquid · ${n.replaceAll("-", " ")}</title>`).replace(/(<meta name="claude:search" content=")[^"]*/, (_, m) => m + about(k, n.replaceAll("-", " "))).replace("<script>\n", `<script>window.STORY_ONLY = "${k}";</script>\n<script>\n`));
// an example of a story in use: the salary advance loop behind a landing-page hero
const moz = readFileSync(join(dir, "..", "site", "brand", "fonts", "MozillaText-Variable.woff2")).toString("base64");
mkdirSync(join(dir, "example"), { recursive: true });
writeFileSync(join(dir, "example", "salary-advance-hero.html"), fill(src("example.html"), ["advance"]).replace("{{MOZ}}", moz));
console.log(`identity/index.html · ${(page.length / 1024).toFixed(0)} KB · ${Object.keys(NAMES).length} standalone stories`);
