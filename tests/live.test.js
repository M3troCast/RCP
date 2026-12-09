const test = require("node:test");
const assert = require("node:assert/strict");
const { loadApp } = require("../scripts/lib/loadApp");

// Shaped like League's Live Client Data playerlist: display name, raw name, team, position and a Riot ID.
function p(champ, raw, team, pos, id, extra) {
  return Object.assign({ championName: champ, rawChampionName: "game_character_displayname_" + raw, team, position: pos, riotId: id, riotIdGameName: id.split("#")[0], riotIdTagLine: id.split("#")[1], summonerName: id, isBot: false }, extra || {});
}
function game(active) {
  return {
    active,
    mode: "CLASSIC",
    players: [
      p("Cho'Gath", "Chogath", "ORDER", "JUNGLE", "Metro#EUW"),
      p("Ahri", "Ahri", "ORDER", "MIDDLE", "Blue2#EUW"),
      p("Aatrox", "Aatrox", "ORDER", "TOP", "Blue3#EUW"),
      p("Jinx", "Jinx", "ORDER", "BOTTOM", "Blue4#EUW"),
      p("Lulu", "Lulu", "ORDER", "UTILITY", "Blue5#EUW"),
      p("Wukong", "MonkeyKing", "CHAOS", "TOP", "Red1#EUW"),
      p("Nunu & Willump", "Nunu", "CHAOS", "JUNGLE", "Red2#EUW"),
      p("LeBlanc", "Leblanc", "CHAOS", "MIDDLE", "Red3#EUW"),
      p("Kai'Sa", "Kaisa", "CHAOS", "BOTTOM", "Red4#EUW"),
      p("Renata Glasc", "Renata", "CHAOS", "UTILITY", "Red5#EUW")
    ]
  };
}

test("finds me and the five enemies, with names the planner knows", () => {
  const ctx = loadApp();
  const r = ctx.liveParse(game("Metro#EUW"));
  assert.equal(r.state, "ok");
  assert.equal(r.me.name, "Cho'Gath");
  assert.equal(r.role, "Jungle");
  assert.deepEqual(Array.from(r.enemies.map((e) => e.name)), ["Wukong", "Nunu", "LeBlanc", "Kai'Sa", "Renata Glasc"]);
  assert.ok(r.enemies.every((e) => e.known), "every enemy should be in the planner's list");
});

test("works from the other team too", () => {
  const ctx = loadApp();
  const r = ctx.liveParse(game("Red4#EUW"));
  assert.equal(r.me.name, "Kai'Sa");
  assert.equal(r.role, "Bot");
  assert.deepEqual(Array.from(r.enemies.map((e) => e.name)), ["Aatrox", "Cho'Gath", "Ahri", "Jinx", "Lulu"]);
});

test("enemies land in role order whatever the list order", () => {
  const ctx = loadApp();
  const g = game("Metro#EUW");
  g.players.reverse();
  const r = ctx.liveParse(g);
  assert.deepEqual(Array.from(r.enemies.map((e) => e.position)), ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"]);
});

test("a name without the tag still matches me", () => {
  const ctx = loadApp();
  assert.equal(ctx.liveParse(game("Metro")).me.name, "Cho'Gath");
  assert.equal(ctx.liveParse(game("metro#euw")).me.name, "Cho'Gath");
});

test("a different tag does not match me", () => {
  const ctx = loadApp();
  assert.equal(ctx.liveParse(game("Metro#NA1")).state, "unknown");
});

test("without roles (ARAM) players fill the slots in order", () => {
  const ctx = loadApp();
  const g = game("Metro#EUW");
  g.mode = "ARAM";
  g.players.forEach((x) => { x.position = ""; });
  const r = ctx.liveParse(g);
  assert.equal(r.state, "ok");
  assert.equal(r.role, "", "no role should be reported");
  assert.equal(r.enemies.filter(Boolean).length, 5);
});

test("a champion the planner does not know keeps its game name and is flagged", () => {
  const ctx = loadApp();
  const g = game("Metro#EUW");
  g.players[5] = p("Zorbo the New", "Zorbo", "CHAOS", "TOP", "Red1#EUW");
  const r = ctx.liveParse(g);
  assert.equal(r.enemies[0].name, "Zorbo the New");
  assert.equal(r.enemies[0].known, false);
  assert.equal(ctx.fromName("Zorbo the New").d, "M", "unknown champions start as mixed damage with no tags");
});

test("spectating or an empty list does not guess", () => {
  const ctx = loadApp();
  assert.equal(ctx.liveParse(game("")).state, "unknown");
  assert.equal(ctx.liveParse({ players: [], active: "x" }).state, "none");
  assert.equal(ctx.liveParse(null).state, "none");
});

test("the game key changes with the draft, not with the clock", () => {
  const ctx = loadApp();
  const a = ctx.liveParse(game("Metro#EUW")).key;
  assert.equal(ctx.liveParse(game("Metro#EUW")).key, a);
  const g = game("Metro#EUW");
  g.players[7] = p("Zed", "Zed", "CHAOS", "MIDDLE", "Red3#EUW");
  assert.notEqual(ctx.liveParse(g).key, a);
});

test("every champion in the planner maps back to itself from its raw game name", () => {
  const ctx = loadApp();
  Object.keys(ctx.CH).forEach((n) => {
    const r = ctx.liveChampion({ championName: n, rawChampionName: "game_character_displayname_" + ctx.ddId(n) });
    assert.equal(r.name, n);
    assert.equal(r.known, true);
  });
});
