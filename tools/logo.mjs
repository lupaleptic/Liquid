// Writes every Liquid logo version as SVG into brand/logo/svg from brand/logo/geometry.json.
// Usage: node tools/logo.mjs   (then node tools/logo-png.cjs for PNGs)
import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "brand", "logo", "svg");
const geo = JSON.parse(readFileSync(join(root, "brand", "logo", "geometry.json"), "utf8"));
const oldAssist = readFileSync(join(root, "brand", "logo", "svg", "liquid-assist-blue.svg"), "utf8");
const assistD = (geo.assist ||= oldAssist.match(/translate\(918 171\.44\)" d="([^"]+)"/)[1]);
writeFileSync(join(root, "brand", "logo", "geometry.json"), JSON.stringify(geo, null, 1));

// shift a path's absolute x coordinates (relative commands move with their start point)
const shift = (d, dx) =>
  d.replace(/([MLCSQTHA])([^MLCSQTHAVZmlcsqthavz]*)/g, (m, c, a) => {
    const n = a.match(/-?\d*\.?\d+(e-?\d+)?/g) || [];
    const f = (v) => +(+v).toFixed(2);
    const s = n.map((v, i) => (c === "H" || (c === "A" ? i % 7 === 5 : i % 2 === 0) ? f(+v + dx) : f(v)));
    return c + s.join(" ");
  });

// Refined wordmark. Cap height 1.46–171.44, stems 17.97, horizontals 15.54.
// Spacing: straight–round 40.26, straight–straight 54.6. U stems equalised to 17.97 and made symmetric.
const sU = 1.38, sI = 1.83, sD = 1.08, W = 847.08;
const L = `<polygon points="17.97 1.46 0 1.46 0 171.44 113.16 171.44 113.16 155.9 17.97 155.9 17.97 1.46"/>`;
const I1 = `<rect x="143.02" y="1.46" width="17.97" height="169.98"/>`;
const Q = `<path d="${geo.q}"/>`;
const uD = `M540.28,98.1c0,40.31-18.85,58.76-51.84,58.76s-51.84-18.46-51.84-58.76V1.46h-17.97v97.37c0,48.81,26.4,74.06,69.81,74.06s69.81-25.25,69.81-74.06V1.46h-17.97Z`;
const U = `<path d="${shift(uD, sU)}"/>`;
const I2 = `<rect x="${(612.4 + sI).toFixed(2)}" y="1.46" width="17.97" height="169.98"/>`;
const dD = "M754.93,1.46h-69.21v169.98h69.21c54.39,0,91.06-34.97,91.06-84.99S809.33,1.46,754.93,1.46ZM753.96,155.9h-50.26V17h50.26c45.17,0,74.31,28.65,74.31,69.45s-29.14,69.45-74.31,69.45Z";
const D = `<path d="${shift(dD, sD)}"/>`;
const WORD = L + I1 + Q + U + I2 + D;
geo.wordmark = { width: W, height: 186.69, stem: 17.97, bar: 15.54, cap: [1.46, 171.44], letters: { L: [0, 113.16], I: [143.02, 160.99], Q: [201.25, 384.7], U: [418.63 + sU, 558.25 + sU], I2: [612.4 + sI, 630.37 + sI], D: [685.72 + sD, W] } };
writeFileSync(join(root, "brand", "logo", "geometry.json"), JSON.stringify(geo, null, 1));

const COL = { blue: "#004FFF", ink: "#071019", white: "#FFFFFF" };
const QX = 201.25, QW = 184, QH = 186.69; // symbol box: ring 201.25–379.75, tail to ~384.7
const files = {};
const svg = (name, vb, label, body, bg) =>
  (files[name] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img" aria-label="${label}"><title>${label}</title>${bg || ""}${body}</svg>\n`);
const g = (fill, inner, t = "") => `<g fill="${fill}"${t ? ` transform="${t}"` : ""}>${inner}</g>`;

for (const [c, hex] of Object.entries(COL)) {
  svg(`liquid-wordmark-${c}.svg`, `0 0 ${W} 186.69`, "Liquid", g(hex, WORD));
  svg(`liquid-q-mark-${c}.svg`, `0 0 ${QW} ${QH}`, "Liquid", g(hex, Q, `translate(${-QX} 0)`));
  svg(`liquid-q-mark-small-${c}.svg`, `0 0 ${QW} ${QH}`, "Liquid", g(hex, `<path d="${geo.qSmall}"/>`, `translate(${-QX} 0)`));
  // horizontal lockup: symbol, gap = ring width x 0.5 of the Q (≈ 1 cap of air), wordmark
  const gap = 96;
  svg(`liquid-lockup-${c}.svg`, `0 0 ${QW + gap + W} 186.69`, "Liquid",
    g(hex, `<g transform="translate(${-QX} 0)">${Q}</g><g transform="translate(${QW + gap} 0)">${WORD}</g>`));
  // stacked lockup: symbol centred over the wordmark
  const sc = 2.2, sw = QW * sc, sh = QH * sc, sg = 120;
  svg(`liquid-lockup-stacked-${c}.svg`, `0 0 ${W} ${sh + sg + 186.69}`, "Liquid",
    g(hex, `<g transform="translate(${(W - sw) / 2 + 2} 0) scale(${sc}) translate(${-QX} 0)">${Q}</g><g transform="translate(0 ${sh + sg})">${WORD}</g>`));
  svg(`liquid-assist-${c}.svg`, `0 0 ${(1383.23 + sD).toFixed(2)} 186.69`, "Liquid Assist",
    g(hex, WORD + `<path transform="translate(${919.08} 171.44)" d="${assistD}"/>`));
}

// app icons, favicon, avatar: the small-size cut of the Q, optically centred on the ring
const iconQ = (size, fill, d, pad) => {
  const s = (size * (1 - 2 * pad)) / 178.5; // ring width fills the safe area
  const tx = size / 2 - 290.5 * s, ty = size / 2 - 86.45 * s - size * 0.035;
  return g(fill, `<path d="${d}"/>`, `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${s.toFixed(5)})`);
};
const sq = (size, fill, r = 0.225) => `<rect width="${size}" height="${size}" rx="${size * r}" fill="${fill}"/>`;
svg("liquid-app-icon.svg", "0 0 1024 1024", "Liquid app icon", iconQ(1024, "#FFFFFF", geo.q, 0.24), sq(1024, "#004FFF"));
svg("liquid-app-icon-dark.svg", "0 0 1024 1024", "Liquid app icon, dark", iconQ(1024, "#004FFF", geo.q, 0.24), sq(1024, "#030B18"));
svg("liquid-app-icon-light.svg", "0 0 1024 1024", "Liquid app icon, light", iconQ(1024, "#004FFF", geo.q, 0.24), sq(1024, "#FFFFFF"));
svg("liquid-favicon.svg", "0 0 64 64", "Liquid", iconQ(64, "#FFFFFF", geo.qSmall, 0.17), sq(64, "#004FFF", 0.22));
svg("liquid-avatar.svg", "0 0 800 800", "Liquid", iconQ(800, "#FFFFFF", geo.q, 0.25), `<circle cx="400" cy="400" r="400" fill="#004FFF"/>`);

mkdirSync(out, { recursive: true });
for (const f of readdirSync(out)) unlinkSync(join(out, f));
for (const [n, s] of Object.entries(files)) writeFileSync(join(out, n), s);
console.log(`${Object.keys(files).length} SVGs → brand/logo/svg`);
