# Rift Counter Planner: notes for Claude

A static site (no build step, no dependencies). Plain HTML, CSS and classic scripts.

## Who it is for

The owner mostly plays Cho'Gath in every role and wants quick counter-item advice while playing on a phone or PC, plus a fun random-build roulette. Keep the copy plain and short. The owner is in Norway.

## File map

- `index.html`: markup only.
- `styles.css`: styles and theme tokens.
- `js/data.js`: data (champions, styles, roulette pools, `APP_VERSION`, `DD`). Uses `var` globals, no DOM.
- `js/logic.js`: state `S`, `analyze`, `BASE`, `RULES`, `build`, `bootsFor`, `startItems`, `firstBack`, `reactions`, `tips`, `rollData`. No DOM.
- `js/live.js`: `liveParse` turns the helper's data into me, my role and the enemy slots. No DOM. Loads after `logic.js`.
- `js/app.js`: rendering and events. Everything that touches `document` lives here, including the live-game polling.
- `helper/rcp-helper.js`: zero-dependency Node program that runs on the player's PC. `/api/live` relays League's Live Client Data API (`https://127.0.0.1:2999/liveclientdata/`: `playerlist`, `activeplayername`, `gamestats`). It also serves the site, opens the browser, and turns on phone access when P is pressed. `sea-main.js` is the entry of the packed program. `start-helper.bat` launches it from source on Windows.
- `scripts/build-sea.js`: packs `helper/sea-main.js` and every site file into `build/RCP-Helper(.exe)` with Node single executable support (esbuild, then `node --experimental-sea-config`, then postject; versions are pinned). The site files are listed from the `js/` and `icons/` folders automatically. `tests/exe-check.js` starts a packed program and checks it. The `Release` workflow builds the Windows program when program files change on `main` and publishes it to the release `v<package.json version>`. Raise the version to start a new release. Tags cannot be pushed from Claude sessions (the git proxy refuses them), so the workflow creates the release itself.
- `sw.js`: network first, cache as the offline fallback. `SHELL` must list every local file the page loads (a test enforces this). Bump `CACHE` when `SHELL` changes.
- `scripts/check-data.js` and `scripts/lib/`: compare data with Riot's Data Dragon.
- `tests/`: unit tests, `smoke.py` (browser) and `smoke-live.py` (browser plus a fake game from `fake-game.js` and the helper).

## Rules

- Never invent item names. Item names change every patch. Run `npm run check:data` after editing any item, and fix every finding.
- Keep `data.js` and `logic.js` free of `document` and `window`, because tests load them in a Node sandbox.
- Keep `var` and function declarations at the top level of those two files. `const` and `let` would not be visible to the tests.
- A damage or tag change for a champion goes in its line in `RAW`. The format is documented at the top of `js/data.js`.
- Style keys `chotank` and `choap` map to `tank` and `mage` rules through `ST()`. Cho'Gath-specific items live in `BASE`.
- The `[hidden]` rule in `styles.css` must stay, or the champion picker shows at load.
- Keep the viewport meta tag in `index.html`.
- Live game: the enemy team is only knowable at the loading screen, so there is no champ-select detection. Fields used from the game are `championName`, `rawChampionName`, `team`, `position`, `riotId`, `riotIdGameName`, `riotIdTagLine`, `summonerName`, `isBot` (confirmed against Riot's developer docs). Do not pass more than that through the helper.
- The helper serves an allowlist of site files only and listens on `127.0.0.1` unless started with `--lan`. Keep it that way, and keep `tests/helper.test.js` passing, since it checks path traversal.
- A new top-level site file must be added to `SITE` in `helper/rcp-helper.js` and to `siteAssets()` in `scripts/build-sea.js`, or the helper and the packed program will not serve it. A new file inside `js/` or `icons/` is picked up by itself.
- The helper must keep working as a packed program: no `require` of local files other than in `sea-main.js`, and no reading of site files except through `readSite`.
- `sw.js` must never cache `/api/` requests, or the page would show an old game.
- The page fills the enemy team once per game (`LIVE.applied` holds the game key) and must not overwrite manual edits after that.
- Raise `APP_VERSION` in `js/data.js` and `version` in `package.json` together. A test checks they match.
- Colors are tokens in `:root`, with both themes defined. Do not hard-code colors in components.
- Icons come from Riot's Data Dragon at runtime and fall back to a colored initials badge. Never copy champion art into the repository.

## Commands

```
npm test              # unit tests, offline
npm run check:data    # live Data Dragon comparison. Exit 1 means data needs an update, 2 means unreachable
npm run smoke         # headless browser test (needs: pip install playwright && playwright install chromium)
npm run smoke:live    # browser test of automatic enemy detection against a fake game
npm run smoke:phone   # the helper's P key, using a pseudo terminal
npm run helper        # the local helper, http://localhost:3333
npm run build:exe     # pack the helper into one program in build/
npm run serve         # http://localhost:8080
```

## Spotting problems

1. Open the site with `?debug` on the address. It shows the version, icon patch, icon load failures, unknown enemy names and the live-game state (helper found or not, game key).
2. The weekly `data-check` workflow opens a GitHub issue labelled `data-check` when items or champions drift. Start there after a patch.
3. CI runs the unit tests and the smoke test on every push. Read a failing test's message first, since each one names the file and the thing that is wrong.

## After a patch

Follow "Update after a patch" in `README.md`.
