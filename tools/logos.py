import sys, os
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
R = sys.argv[1]  # repo root
OUT = f"{R}/brand/logo/svg"
import re as _re
_S=open(sys.argv[2]).read()
_els=_re.findall(r'<(polygon|rect|path)\s+class="cls-1"\s+([^/]*)/>',_S)
_m=[f'<{t} {a.strip()}/>' for t,a in _els]
L,I1,U,I2,D,Q=_m
QD=_re.search(r'd="([^"]+)"',Q).group(1)
WORD = L + I1 + Q + U + I2 + D
COL = {"blue": "#004FFF", "ink": "#071019", "white": "#FFFFFF"}
def svg(vb, body, fill, title, w=None, h=None):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="{title}">'
            f'<title>{title}</title><g fill="{fill}">{body}</g></svg>\n')
# "Assist" outlined from Mozilla Text Light (wght 300), cap height matched to the wordmark
f = TTFont(f"{R}/brand/fonts/MozillaText-Variable.woff2")
f = instantiateVariableFont(f, {"wght": 300})
gs, cmap, hmtx = f.getGlyphSet(), f.getBestCmap(), f["hmtx"]
cap = f["OS/2"].sCapHeight
def text_path(s, cap_px, x0, base, track=0):
    k = cap_px / cap; pen = SVGPathPen(gs); x = 0
    for ch in s:
        g = cmap[ord(ch)]
        gs[g].draw(TransformPen(pen, (k, 0, 0, -k, x0 + x * k, base)))
        x += hmtx[g][0] + track
    return pen.getCommands(), x * k
os.makedirs(OUT, exist_ok=True)
assist, aw = text_path("Assist", 169.98 * 0.62, 0, 0)
for name, c in COL.items():
    open(f"{OUT}/liquid-wordmark-{name}.svg", "w").write(svg("0 0 846 186.69", WORD, c, "Liquid"))
    open(f"{OUT}/liquid-q-mark-{name}.svg", "w").write(svg("201.3 0 183.36 186.69", Q, c, "Liquid Q mark"))
    # lockup: Q | wordmark, divider at 1x stem, gap 2x Q-counter (~72 = 4 stems)
    lock = (f'<g transform="translate(-201.3 0)">{Q}</g>'
            f'<rect x="{183.36+72}" y="1.46" width="4" height="169.98"/>'
            f'<g transform="translate({183.36+72+4+72} 0)">{WORD}</g>')
    open(f"{OUT}/liquid-lockup-{name}.svg", "w").write(svg(f"0 0 {183.36+148+846:.2f} 186.69", lock, c, "Liquid"))
    # Liquid Assist: wordmark + Assist set on the same baseline, 1 cap-height gap
    gap = 72
    sub = WORD + f'<path transform="translate({846+gap} 171.44)" d="{assist}"/>'
    open(f"{OUT}/liquid-assist-{name}.svg", "w").write(svg(f"0 0 {846+gap+aw:.2f} 186.69", sub, c, "Liquid Assist"))
# app icon + favicon: white Q on Liquid Blue, Q at 56% of tile
s = 1024; qh = s * 0.5; k = qh / 186.69; qw = 183.36 * k
icon = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s} {s}" role="img" aria-label="Liquid app icon"><title>Liquid</title>'
        f'<rect width="{s}" height="{s}" rx="{s*0.225}" fill="#004FFF"/>'
        f'<g fill="#FFFFFF" transform="translate({(s-qw)/2:.2f} {(s-qh)/2 + s*0.01:.2f}) scale({k:.5f}) translate(-201.3 0)">{Q}</g></svg>\n')
open(f"{OUT}/liquid-app-icon.svg", "w").write(icon)
open(f"{OUT}/liquid-favicon.svg", "w").write(icon.replace(f'rx="{s*0.225}"', f'rx="{s*0.18}"'))
print("assist width", aw); print(sorted(os.listdir(OUT)))
