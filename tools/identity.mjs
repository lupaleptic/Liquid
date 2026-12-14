// Builds identity/index.html (the grid) and identity/anim/liquid-<story>.html (each story on its own), all self-contained.
// Usage: node tools/identity.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "identity");
const src = (f) => readFileSync(join(dir, "src", f), "utf8");
const page = src("index.html").replace("{{ENGINE}}", () => src("engine.js")).replace("{{SCENES}}", () => src("scenes.js"));
writeFileSync(join(dir, "index.html"), page);
const NAMES = { advance: "salary-advance", earned: "earned-wage-access", limits: "limits", repay: "repayment", day: "24-hours", transfer: "instant-transfer", employer: "employer-and-employees", payroll: "payroll-cycle", secure: "security-and-control", clear: "no-hidden-fees", approve: "approval", expenses: "expenses" };
rmSync(join(dir, "anim"), { recursive: true, force: true }); mkdirSync(join(dir, "anim"));
for (const [k, n] of Object.entries(NAMES))
  writeFileSync(join(dir, "anim", `liquid-${n}.html`), page.replace("<title>Liquid identity</title>", `<title>Liquid · ${n.replaceAll("-", " ")}</title>`).replace("<script>\n", `<script>window.STORY_ONLY = "${k}";</script>\n<script>\n`));
// an example of a story in use: the salary advance loop behind a landing-page hero
const moz = readFileSync(join(dir, "..", "site", "brand", "fonts", "MozillaText-Variable.woff2")).toString("base64");
mkdirSync(join(dir, "example"), { recursive: true });
writeFileSync(join(dir, "example", "salary-advance-hero.html"), src("example.html").replace("{{MOZ}}", moz).replace("{{ENGINE}}", () => src("engine.js")).replace("{{SCENES}}", () => src("scenes.js")));
console.log(`identity/index.html · ${(page.length / 1024).toFixed(0)} KB · ${Object.keys(NAMES).length} standalone stories`);
