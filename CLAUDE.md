# Rift Counter Planner: notes for Claude

A static site (no build step, no dependencies). Plain HTML, CSS and classic scripts.

## Who it is for

The owner mostly plays Cho'Gath in every role and wants quick counter-item advice while playing on a phone or PC, plus a fun random-build roulette. Keep the copy plain and short. The owner is in Norway.

## File map

- `index.html`: markup only.
- `styles.css`: styles and theme tokens.
- `js/data.js`: data (champions, styles, roulette pools, `APP_VERSION`, `DD`). Uses `var` globals, no DOM.
- `js/logic.js`: state `S`, `analyze`, `BASE`, `RULES`, `build`, `bootsFor`, `startItems`, `firstBack`, `reactions`, `tips`, `rollData`. No DOM.
- `js/app.js`: rendering and events. Everything that touches `document` lives here.
- `sw.js`: network first, cache as the offline fallback. `SHELL` must list every local file the page loads (a test enforces this). Bump `CACHE` when `SHELL` changes.
- `scripts/check-data.js` and `scripts/lib/`: compare data with Riot's Data Dragon.
- `tests/`: unit tests plus `smoke.py` (browser).

## Rules

- Never invent item names. Item names change every patch. Run `npm run check:data` after editing any item, and fix every finding.
- Keep `data.js` and `logic.js` free of `document` and `window`, because tests load them in a Node sandbox.
- Keep `var` and function declarations at the top level of those two files. `const` and `let` would not be visible to the tests.
- A damage or tag change for a champion goes in its line in `RAW`. The format is documented at the top of `js/data.js`.
- Style keys `chotank` and `choap` map to `tank` and `mage` rules through `ST()`. Cho'Gath-specific items live in `BASE`.
- The `[hidden]` rule in `styles.css` must stay, or the champion picker shows at load.
- Keep the viewport meta tag in `index.html`.
- Raise `APP_VERSION` in `js/data.js` and `version` in `package.json` together. A test checks they match.
- Colors are tokens in `:root`, with both themes defined. Do not hard-code colors in components.
- Icons come from Riot's Data Dragon at runtime and fall back to a colored initials badge. Never copy champion art into the repository.

## Commands

```
npm test              # unit tests, offline
npm run check:data    # live Data Dragon comparison. Exit 1 means data needs an update, 2 means unreachable
npm run smoke         # headless browser test (needs: pip install playwright && playwright install chromium)
npm run serve         # http://localhost:8080
```

## Spotting problems

1. Open the site with `?debug` on the address. It shows the version, icon patch, icon load failures and unknown enemy names.
2. The weekly `data-check` workflow opens a GitHub issue labelled `data-check` when items or champions drift. Start there after a patch.
3. CI runs the unit tests and the smoke test on every push. Read a failing test's message first, since each one names the file and the thing that is wrong.

## After a patch

Follow "Update after a patch" in `README.md`.
