# Liquid brand identity · v1.0

**Live site:** https://lupaleptic.github.io/Liquid/ · brand book: https://lupaleptic.github.io/Liquid/brandbook/

Brand identity for Liquid: access to money, without giving up control of it.

**The idea: contained flow.** The Q mark is a bowl that sets the limit, holding a level of liquid that moves freely inside it. You set the limits; Liquid runs the rest. Every device in the system grows from that sweep.

## What's here

| Path | Contents |
| --- | --- |
| `brandbook/index.html` | The brand book: 36 pages, self-contained, with live animations |
| `brandbook/Liquid-Brand-Identity.pdf` | The same book as a 1920 × 1080 PDF |
| `brand/logo/svg/` | Logo 2.0: wordmark, Q symbol (and small-size cut), horizontal and stacked lockups, Liquid Assist in blue, ink and white; app icons, avatar, favicon |
| `brand/logo/motion/` | Logo motion studies: 7 MP4s at 1920 × 1080 |
| `brand/logo/liquid-logo-kit.zip` | Everything above in one download |
| `brand/logo/png/` | Transparent PNGs of every logo, 2048 px on the long side |
| `brand/motion/` | Animation pack: 9 looping MP4s at 1920 × 1080 with poster frames |
| `brand/templates/` | 21 templates as PNG at real size: slides, social, digital, print, app store |
| `brand/tokens/` | Colour, sky, type, motion tokens as CSS variables and JSON |
| `brand/fonts/` | Mozilla Text (variable 200–700) and IBM Plex Mono 300/400/500 |
| `brand/source/` | The supplied Illustrator file |

## Core system

- **Colour:** Liquid Blue `#004FFF`, Ink `#071019`, Paper `#FFFFFF`, Mist `#F2F6FB`, Signal `#FF5A36` (rare highlight only).
- **The sky:** Morning `#FFFFFF`, Dawn `#E7F1FF`, Day `#77AFF2`, Dusk `#2165CD`, Deep `#102B55`, Night `#030B18`. Text is ink through Day, white from Dusk on.
- **Type:** Mozilla Text for everything we say, IBM Plex Mono for everything we measure.
- **Logo:** clear space 4x on every side, where x is the I stem. Minimum 80 px for the wordmark, 16 px for the Q.
- **Motion:** pour `cubic-bezier(.22,.8,.16,1)` 640 ms, settle `cubic-bezier(.3,1.3,.45,1)` 900 ms, ambient loops 6–12 s.

## Rebuilding

```bash
node tools/logo.mjs && node tools/logo-png.cjs                # logo SVGs and PNGs from brand/logo/geometry.json
node tools/logo-motion.cjs                                    # logo motion MP4s (serve the repo on :8765 first)
node brandbook/build.mjs                                      # rebuild the book
node brandbook/export.cjs                                     # PNG logos, template PNGs, PDF (needs Playwright)
node brandbook/motion.cjs                                     # MP4 animation pack (needs Playwright + ffmpeg)
```

Edit the book in `brandbook/src/` (`book.html` for chapters A–G, `more.*` for animation, infographics and templates); `build.mjs` inlines fonts and logo geometry into `brandbook/index.html`.
