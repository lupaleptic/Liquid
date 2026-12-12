// Builds brandbook/index.html from src/book.html, inlining fonts and logo geometry
// so the book is a single self-contained file.  Usage: node brandbook/build.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const brand = join(here, "..", "brand");
const b64 = (p) => readFileSync(join(brand, "fonts", p)).toString("base64");
const svg = (p) => readFileSync(join(brand, "logo", "svg", p), "utf8");
const inner = (s) => s.match(/<g fill="[^"]+">([\s\S]*)<\/g><\/svg>/)[1];

const geo = JSON.parse(readFileSync(join(brand, "logo", "geometry.json"), "utf8"));
const q = `<path d="${geo.q}"/>`;
const assist = svg("liquid-assist-blue.svg");
const tokens = {
  MOZ: b64("MozillaText-Variable.woff2"),
  PLEX300: b64("ibm-plex-mono-latin-300-normal.woff2"),
  PLEX400: b64("ibm-plex-mono-latin-400-normal.woff2"),
  NEWS: b64("Newsreader-opsz.woff2"),
  NEWSI: b64("Newsreader-opsz-Italic.woff2"),
  Q: q,
  QD: q.match(/d="([^"]+)"/)[1],
  WORD: inner(svg("liquid-wordmark-blue.svg")),
  ASSIST: inner(assist),
  GEO: JSON.stringify(geo),
  ASW: assist.match(/viewBox="0 0 ([\d.]+) /)[1],
};

// the wordmark's letters, in drawing order L I Q U I D, for letter-by-letter animation
const parts = tokens.WORD.match(/<(polygon|rect|path)[^>]*\/>/g);
Object.assign(tokens, { WL: parts[0], WI1: parts[1], WU: parts[3], WI2: parts[4], WD: parts[5] });
const src = (f) => readFileSync(join(here, "src", f), "utf8");
let html = src("book.html")
  .replace("{{MORE_CSS}}", () => src("more.css"))
  .replace("{{MORE_PAGES}}", () => src("more.html"))
  .replace("{{MORE_JS}}", () => src("more.js"))
  .replace("{{THREAD_CSS}}", () => readFileSync(join(here, "..", "site", "src", "thread.css"), "utf8"))
  .replace("{{ART_JS}}", () => readFileSync(join(here, "..", "site", "src", "art.js"), "utf8"))
  .replace("{{THREAD_JS}}", () => readFileSync(join(here, "..", "site", "src", "thread.js"), "utf8"));
html = html.replace(/\{\{(\w+)\}\}/g, (m, k) => {
  if (!(k in tokens)) throw new Error(`Unknown token ${m}`);
  return tokens[k];
});
writeFileSync(join(here, "index.html"), html);
console.log(`brandbook/index.html · ${(html.length / 1024).toFixed(0)} KB`);

// the brand site (a scrolling web page) shares the same tokens; its assets load from ./brand
const siteSrc = join(here, "..", "site", "src", "index.html");
const site = readFileSync(siteSrc, "utf8")
  .replace("{{ART_JS}}", () => readFileSync(join(here, "..", "site", "src", "art.js"), "utf8"))
  .replace("{{THREAD_CSS}}", () => readFileSync(join(here, "..", "site", "src", "thread.css"), "utf8"))
  .replace("{{THREAD_JS}}", () => readFileSync(join(here, "..", "site", "src", "thread.js"), "utf8"))
  .replace(/\{\{(\w+)\}\}/g, (m, k) => {
  if (k === "BOOK") return m;
  if (!(k in tokens)) throw new Error(`Unknown token ${m} in site`);
  return tokens[k];
});
// claude.ai copy links the brand book artifact; the GitHub Pages copy at the repo root links ./brandbook/
writeFileSync(join(here, "..", "site", "index.html"), site.replaceAll("{{BOOK}}", "https://claude.ai/artifact/VBhzpf9U6Vubz6kbvWFztn"));
writeFileSync(join(here, "..", "index.html"), site.replaceAll("{{BOOK}}", "brandbook/"));
console.log(`site/index.html · ${(site.length / 1024).toFixed(0)} KB`);
