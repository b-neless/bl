# Notes for contributors and coding agents

* `src/engine` must stay DOM-free and deterministic. Use `R(s)` for randomness — never `Math.random()` in the engine.
* Money is integer minor units. Use `price()`/`wage()` to convert US-level amounts and `pay()` to move money for the player (it records the ledger).
* Every new action needs a lock function that returns a human-readable reason.
* New events: add to `src/content/events.ts` with a `when` guard; it is re-checked at resolve time.
* Before committing: `npm run typecheck`, `npm test`, `npm run simulate -- 500`, `cd launcher && go test ./...`.
* Build: `bash scripts/build.sh all` → `dist/win/*.exe`. UI tests: `node tests/ui/smoke.mjs` and `node tests/ui/lifecycle.mjs` (need the Linux launcher from the same build).
* Keep `docs/IMPLEMENTATION_STATUS.md` honest.
