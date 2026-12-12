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

const q = inner(svg("liquid-q-mark-blue.svg"));
const assist = svg("liquid-assist-blue.svg");
const tokens = {
  MOZ: b64("MozillaText-Variable.woff2"),
  PLEX300: b64("ibm-plex-mono-latin-300-normal.woff2"),
  PLEX400: b64("ibm-plex-mono-latin-400-normal.woff2"),
  Q: q,
  QD: q.match(/d="([^"]+)"/)[1],
  WORD: inner(svg("liquid-wordmark-blue.svg")),
  ASSIST: inner(assist),
  ASW: assist.match(/viewBox="0 0 ([\d.]+) /)[1],
};

let html = readFileSync(join(here, "src", "book.html"), "utf8");
html = html.replace(/\{\{(\w+)\}\}/g, (m, k) => {
  if (!(k in tokens)) throw new Error(`Unknown token ${m}`);
  return tokens[k];
});
writeFileSync(join(here, "index.html"), html);
console.log(`brandbook/index.html · ${(html.length / 1024).toFixed(0)} KB`);
