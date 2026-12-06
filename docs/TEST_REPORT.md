# Test report — BL 0.2.0 (6 December 2026)

All results below come from real runs on the build machine (Linux, cross-compiling for Windows). CI repeats the engine, stress and launcher tests on a Windows runner and launch-tests `BL.exe` there.

## Engine (`npm test` → `tests/engine.test.ts`) — 17/17 passed
* RNG determinism and serialisation; same seed → byte-identical life.
* Save → JSON → migrate → continue is identical to never saving.
* Education requirement grammar; progressive tax; loan amortisation; every career track well-formed.
* Every event × every choice resolved on 56 varied lives (ages 3–72), invariants checked after each.
* Every activity and every relationship interaction run on 12 varied lives.
* **400 full lives** with a random player taking 2–6 actions a year (including founding and running businesses), all invariants checked every year.
* **60 more lives** in supernatural and royal worlds.
* Dynasties continue through heirs to at least generation 3.
* Businesses: found, hire, market, ten trading years, inheritance by an heir.
* Royal succession when the monarch dies.
* Challenges: deterministic daily/weekly generation, completion detection, every goal check runs.
* Mods: validation rejects bad ids, out-of-range effects and missing dependencies; the example mod loads and plays.
* Vampires stop ageing; supernatural events never fire unless the mode is on.
* Dead players cannot act; saves from a newer format are rejected.

Invariants: integer & finite money, no negative savings/loans/assets, stats 0–100, birth/death years consistent, no self-relationships or relationships to missing people, mirrored parent and spouse links, parents at least 12 years older than children, acyclic ancestry, no dead people employed or owning open businesses, no negative player cash after year end, valid market and business state, journal ages monotonic.

## Stress run (`npm run simulate -- 2000`)
| Metric | Result |
|---|---|
| Lives simulated | 2,000 complete lives |
| Simulated years | 140,191 |
| Failures / invariant violations | **0** |
| Speed | ~1,500 simulated years per second |
| Lifespan (random, erratic player) | p10 51 · median 72 · p90 87 · max 105 |
| Net worth at death (USD-equivalent) | p10 −$25k · median $19k · p90 $943k |
| Achievements reached by random play | 83 / 122 (the rest need deliberate play) |
| Career tracks entered | 78 |
| Largest save file | ~145 KB |

Bugs found by these tests and fixed: dead NPCs keeping jobs; negative cash after year end; negative savings from two events; stale events acting on ended relationships or jobs; unbounded debt spirals; fractional business cash from capital injections.

## Launcher (`cd launcher && go test ./...`) — 5/5 passed
Token auth and DNS-rebinding guard; save/load; rolling backups (max 6); recovery from a corrupted save; invalid JSON and path-traversal names rejected; deletes kept as backups; atomic writes leave no temp files.

## Interface (Playwright + Chromium against the real launcher binary) — 0 console errors
* `tests/ui/smoke.mjs`: title → new life → 24 years with 23 events → all screens → activity, job board, profile, memory mini-game, dark theme → save → reload → continue.
* `tests/ui/lifecycle.mjs`: start at 18 → university with student loan → interview → buy a car and a house → shares → death screen → continue as heir (generation 2).
* `tests/ui/features.mjs`: challenges from the title screen → royal life with a challenge → found and run a café → **all 23 mini-games open and resolve** → install the example mod → restart → mod active.

## Windows build verification
* `BL.exe` (x64) and `BL-arm64.exe` are PE32+ GUI executables; `scripts/inspect-pe.py` confirms icons (16–256 px), version info (0.2.0) and an `asInvoker` manifest.
* CI on `windows-latest` starts `BL.exe` and checks it serves the game.
* The interactive window (Edge app mode), the installer dialogs and Start Menu shortcut have not been exercised on a real Windows desktop by the developer.
