# Rift Counter Planner

A counter-item planner for League of Legends, with a Cho'Gath build roulette. Enter your champion and the enemy five, and it plans items from your first buy to your reaction once they finish their own builds. It runs in any browser and installs as an app on a phone or PC.

Not endorsed by Riot Games. League of Legends and its champion icons are trademarks or property of Riot Games, Inc.

## Run it

```
npm run serve        # then open http://localhost:8080
```

You can also open `index.html` directly. Open the page with `?debug` on the end of the address to see a diagnostics box (version, icon patch, icon load failures, unknown enemy names).

## Files

| File | What it holds |
| --- | --- |
| `index.html` | Page markup |
| `styles.css` | All styles. Colors are tokens in `:root`, with light and dark values |
| `js/data.js` | Champions, styles, roulette pools, app version, icon patch (`DD`) |
| `js/logic.js` | Enemy analysis and item rules. No DOM access, so tests can load it |
| `js/app.js` | Drawing the page and wiring events |
| `sw.js`, `manifest.webmanifest`, `icons/` | Offline use and installing as an app |
| `tests/` | Unit tests (Node) and a browser smoke test (Playwright) |
| `scripts/check-data.js` | Compares champions and item names with Riot's Data Dragon |

## Checks

```
npm test             # unit tests, no network needed
npm run check:data   # compares with Riot's current champions and items (needs internet)
npm run smoke        # clicks through the page in a headless browser
```

`check:data` exits 0 when everything matches, 1 when data needs an update, and 2 when Data Dragon cannot be reached.

## Publish on GitHub Pages

1. Create a repository and push this folder to the `main` branch.
2. In the repository, open Settings, then Pages, and set the source to GitHub Actions.
3. The `Deploy site` workflow runs the tests and publishes the site. The address appears in the workflow run.

Workflows:

- `ci.yml` runs the tests and the browser smoke test on every push.
- `pages.yml` publishes the site from `main` after the tests pass.
- `data-check.yml` runs every Wednesday and opens an issue when an item or champion no longer matches Riot's data.

## Update after a patch

1. Run `npm run check:data` and read the report.
2. Fix item names in `js/logic.js` (`BASE`, `RULES`, and the lists below them) and `js/data.js` (roulette builds).
3. Add new champions to `RAW` in `js/data.js`.
4. Set `DD` in `js/data.js` to the latest patch.
5. Raise the version in `js/data.js` (`APP_VERSION`) and `package.json`, then run `npm test`.
