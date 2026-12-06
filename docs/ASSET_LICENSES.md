# Asset origins

| Asset | Origin | Licence |
|---|---|---|
| App icon (`web/icon.svg`, `assets/BL.ico`, `web/icon-256.png`) | Drawn for BL (SVG), rasterised by `scripts/make-resources.mjs` | MIT, part of BL |
| Interface icons (`src/ui/icons.ts`) | Original line icons written for BL | MIT, part of BL |
| Character and pet portraits (`src/ui/avatar.ts`) | Procedurally generated vector art | MIT, part of BL |
| Sound effects and music (`src/ui/audio.ts`) | Synthesised at runtime with the Web Audio API — no audio files | MIT, part of BL |
| Fonts | None shipped — uses Windows system fonts (Segoe UI, Georgia) | System fonts |
| Names of people and cities | Common given names, surnames and real city names (facts) | Not copyrightable |
| Companies, brands, vehicles, products, universities | Invented for BL | MIT, part of BL |
| Event and dialogue text | Written for BL | MIT, part of BL |

No third-party runtime code is bundled into the game. The launcher uses only the
Go standard library.
