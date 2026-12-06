# Asset origins

| Asset | Origin | Licence |
|---|---|---|
| App icon (`web/icon.svg`, `assets/BL.ico`, `web/icon-256.png`) | Drawn for BL (SVG), rasterised by `scripts/make-resources.mjs` | MIT, part of BL |
| Interface icons (`src/ui/icons.ts`) | Original bold glyph set drawn for BL | MIT, part of BL |
| Character and pet portraits (`src/ui/avatar.ts`) | Original layered vector character system (faces, hair, outfits, ageing, expressions) | MIT, part of BL |
| Illustrations (`src/ui/art.ts`) | Original vector scenes: homes, vehicles, workplaces, life events, cities, items, medals, logo. Country flags are simplified drawings of public national symbols | MIT, part of BL |
| Sound effects and music (`src/ui/audio.ts`) | Synthesised at runtime with the Web Audio API — no audio files | MIT, part of BL |
| Fonts (`web/fonts/`) | Montserrat (The Montserrat Project Authors) and DM Sans (The DM Sans Project Authors), subset to Latin by `fontTools` | SIL Open Font License 1.1 — licence texts shipped alongside |
| Names of people and cities | Common given names, surnames and real city names (facts) | Not copyrightable |
| Companies, brands, vehicles, products, universities | Invented for BL | MIT, part of BL |
| Event and dialogue text | Written for BL | MIT, part of BL |

No third-party runtime code is bundled into the game; the two fonts are the only third-party assets. The launcher uses only the
Go standard library.
