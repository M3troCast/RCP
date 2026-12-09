const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("http");
const { start } = require("../helper/rcp-helper");

// A fake League game: serves the three Live Client Data routes the helper reads.
function fakeGame(state) {
  const server = http.createServer((req, res) => {
    const route = req.url.replace("/liveclientdata/", "");
    res.setHeader("Content-Type", "application/json");
    if (state.down) { res.statusCode = 404; return res.end("{}"); }
    if (route === "playerlist") return res.end(JSON.stringify(state.players));
    if (route === "activeplayername") return res.end(JSON.stringify(state.active));
    if (route === "gamestats") return res.end(JSON.stringify({ gameMode: "CLASSIC", gameTime: 12.4 }));
    res.statusCode = 404; res.end("{}");
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

function get(port, path) {
  return new Promise((resolve, reject) => {
    http.get({ host: "127.0.0.1", port, path }, (res) => {
      let b = ""; res.on("data", (c) => (b += c)); res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body: b }));
    }).on("error", reject);
  });
}

test("the helper relays the game and strips fields the page does not need", async () => {
  const state = { active: "Metro#EUW", players: [{ championName: "Ahri", rawChampionName: "game_character_displayname_Ahri", team: "ORDER", position: "MIDDLE", riotId: "Metro#EUW", summonerName: "Metro#EUW", isBot: false, items: [{ itemID: 1 }], scores: { kills: 3 }, runes: {} }] };
  const game = await fakeGame(state);
  const helper = await start({ port: 0, lan: false, gameUrl: "http://127.0.0.1:" + game.address().port });
  try {
    const port = helper.address().port;
    const r = await get(port, "/api/live");
    const d = JSON.parse(r.body);
    assert.equal(d.ok, true);
    assert.equal(d.active, "Metro#EUW");
    assert.equal(d.mode, "CLASSIC");
    assert.equal(d.players.length, 1);
    assert.equal(d.players[0].championName, "Ahri");
    assert.equal(d.players[0].items, undefined, "items are not passed on");
    assert.equal(d.players[0].scores, undefined, "scores are not passed on");
    assert.equal(r.headers["cache-control"], "no-store");
    assert.equal(r.headers["access-control-allow-private-network"], "true");
  } finally { helper.close(); game.close(); }
});

test("with no game running the helper says so instead of failing", async () => {
  const helper = await start({ port: 0, lan: false, gameUrl: "http://127.0.0.1:1" });
  try {
    const d = JSON.parse((await get(helper.address().port, "/api/live")).body);
    assert.equal(d.ok, false);
    assert.equal(d.reason, "no-game");
  } finally { helper.close(); }
});

test("a game that answers with an error counts as no game", async () => {
  const game = await fakeGame({ down: true });
  const helper = await start({ port: 0, lan: false, gameUrl: "http://127.0.0.1:" + game.address().port });
  try {
    assert.equal(JSON.parse((await get(helper.address().port, "/api/live")).body).ok, false);
  } finally { helper.close(); game.close(); }
});

test("the helper serves the site files and nothing else", async () => {
  const helper = await start({ port: 0, lan: false, gameUrl: "http://127.0.0.1:1" });
  try {
    const port = helper.address().port;
    for (const ok of ["/", "/index.html", "/styles.css", "/js/app.js", "/js/live.js", "/sw.js", "/manifest.webmanifest", "/icons/icon-192.png"]) {
      assert.equal((await get(port, ok)).status, 200, ok + " should be served");
    }
    const home = await get(port, "/");
    assert.match(home.headers["content-type"], /text\/html/);
    for (const bad of ["/package.json", "/.git/config", "/helper/rcp-helper.js", "/CLAUDE.md", "/js/../package.json", "/js/%2e%2e/package.json", "/%2e%2e/%2e%2e/etc/passwd", "/js/", "/tests/data.test.js", "/scripts/check-data.js"]) {
      assert.equal((await get(port, bad)).status, 404, bad + " must not be served");
    }
  } finally { helper.close(); }
});

test("by default the helper listens on this PC only", async () => {
  const helper = await start({ port: 0, lan: false, gameUrl: "http://127.0.0.1:1" });
  try { assert.equal(helper.address().address, "127.0.0.1"); } finally { helper.close(); }
});
