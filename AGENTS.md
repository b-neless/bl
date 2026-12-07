# Notes for contributors and coding agents

* `src/engine` must stay DOM-free and deterministic. Use `R(s)` for randomness — never `Math.random()` in the engine.
* Money is integer minor units. Use `price()`/`wage()` to convert US-level amounts and `pay()` to move money for the player (it records the ledger).
* Every new action needs a lock function that returns a human-readable reason.
* New events: add to `src/content/events.ts` with a `when` guard; it is re-checked at resolve time.
* Before committing: `npm run typecheck`, `npm test`, `npm run simulate -- 500`, `cd launcher && go test ./...`.
* Build: `bash scripts/build.sh all` → `dist/win/*.exe`. UI tests: `node tests/ui/smoke.mjs` and `node tests/ui/lifecycle.mjs` (need the Linux launcher from the same build).
* The README's download button serves `download/BL.exe` from `main`. After changing the game, rebuild and copy `dist/win/*` into `download/` (after the tests pass) so the download stays current.
* UI: presentation lives in `src/ui` (design tokens in `web/styles.css`). Never put game rules in the UI. After visual changes run `node tests/ui/tour.mjs` and look at the screenshots at every size.
* Keep `docs/IMPLEMENTATION_STATUS.md` honest.
* Project Infinity: new items must be defined in `src/content/items.ts` (with `era`) and anything time-dependent registered in `src/engine/tech.ts`. Never create items except through `spawn()`, and move them with `move()`/`take()` so quantities are conserved.
* Medieval Life lives in `src/engine/medieval/`; modern systems must not run there (check `s.era`).
* Keep `docs/INFINITY_LEDGER.md` honest — a button is not a feature. Medieval tests: `npx tsx --test tests/medieval.test.ts` (slow: a few minutes).

