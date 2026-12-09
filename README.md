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
| `js/live.js` | Turns League's Live Client Data into "who am I" and the five enemies. No DOM access |
| `helper/rcp-helper.js` | Local helper: relays the game at `/api/live` and serves the site |
| `start-helper.bat` | Windows launcher for the helper |
| `js/app.js` | Drawing the page and wiring events |
| `sw.js`, `manifest.webmanifest`, `icons/` | Offline use and installing as an app |
| `tests/` | Unit tests (Node) and a browser smoke test (Playwright) |
| `scripts/check-data.js` | Compares champions and item names with Riot's Data Dragon |

## Fill in the enemy team automatically

League only shows the enemy team once the game loads, so the page fills it in at the loading screen. It reads the game through a small helper program that runs on the PC you play on.

1. Install Node.js (the LTS version) from nodejs.org. This is a one-time step.
2. Download this repository (Code, then Download ZIP) and unzip it.
3. **Windows:** double-click `start-helper.bat`. **Mac or Linux:** run `npm run helper` in the folder.
4. Your browser opens `http://localhost:3333`. Start a League game. At the loading screen the status line turns green, your champion and role are detected, and the five enemies fill in.

Good to know:

- The page fills the team once per game. If you edit a champion by hand, it keeps your edit. Tap **Fill in now** to load the game again.
- On a phone, start the helper with `--lan` (the `.bat` file already does) and open the address it prints, for example `http://192.168.1.20:3333`, while the phone is on the same Wi-Fi. Windows may ask to allow network access the first time.
- If this page is hosted on GitHub Pages, it still finds a helper running on the same PC at `localhost:3333`. Some browsers ask for permission to reach devices on your network, and Safari may block it. Opening the page from the helper's own address always works.
- Without the helper, nothing breaks. The status line says so and you pick the enemies by hand.
- The helper reads League's own local Live Client Data API (`https://127.0.0.1:2999`). It passes on champions, teams, roles and names only, and drops items and scores. It only reads from the game and never changes it.
- A champion that is too new for the planner is filled in with mixed damage and no tags. Set its tags by hand and add it to `RAW` in `js/data.js`.
- Add `?debug` to the address to see what the page found.

## Checks

```
npm test             # unit tests, no network needed
npm run check:data   # compares with Riot's current champions and items (needs internet)
npm run smoke        # clicks through the page in a headless browser
npm run smoke:live   # same, with a fake League game and the helper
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
