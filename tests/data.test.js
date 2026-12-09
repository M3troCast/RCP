const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { loadApp, root } = require("../scripts/lib/loadApp");

const TEAMS = [
  ["Malphite", "Sejuani", "Lissandra", "Ashe", "Leona"],
  ["Zed", "Talon", "Katarina", "Draven", "Pyke"],
  ["Soraka", "Vladimir", "Aatrox", "Warwick", "Sylas"],
  ["Ezreal", "Xerath", "Lux", "Jayce", "Brand"],
  ["Ornn", "Sion", "Maokai", "Poppy", "Zac"]
];

test("champion data is well formed", () => {
  const ctx = loadApp();
  const raw = ctx.RAW.map((l) => l.split(",")[0]);
  assert.equal(new Set(raw).size, raw.length, "duplicate champion names");
  assert.ok(raw.length >= 150, "expected at least 150 champions");
  Object.keys(ctx.CH).forEach((n) => {
    const c = ctx.CH[n];
    assert.ok(["A", "M", "P"].includes(c.d), n + " has an invalid damage type: " + c.d);
    c.t.split("").forEach((t) => assert.ok(ctx.TAGS[t], n + " has an unknown tag: " + t));
    assert.match(ctx.ddId(n), /^[A-Za-z0-9]+$/, n + " has an invalid icon id");
  });
});

test("every style has core items and a label", () => {
  const ctx = loadApp();
  Object.keys(ctx.STYLES).forEach((s) => {
    assert.ok(ctx.BASE[s] && ctx.BASE[s].length >= 2, "BASE is missing items for " + s);
  });
});

test("builds work for every style, role and enemy team", () => {
  const ctx = loadApp();
  TEAMS.forEach((team) => {
    Object.keys(ctx.STYLES).forEach((style) => {
      ctx.ROLES.forEach((role) => {
        ctx.S.en = team.map(ctx.fromName);
        ctx.S.style = style; ctx.S.role = role; ctx.S.lane = ctx.ROLES.indexOf(role);
        const where = style + "/" + role + " vs " + team.join(",");
        const A = ctx.analyze();
        const seq = ctx.build(A);
        assert.ok(seq.length >= 3, "build too short: " + where);
        const names = seq.map((x) => x.n);
        assert.equal(new Set(names).size, names.length, "duplicate items in build: " + where);
        seq.forEach((x) => assert.ok(typeof x.y === "string" && x.y.length > 5, "missing reason for " + x.n + ": " + where));
        assert.ok(ctx.startItems(A).length >= 1, "no starting items: " + where);
        assert.ok(ctx.firstBack(A).length >= 1, "no first back: " + where);
        assert.ok(ctx.tips(A).length >= 1, "no tips: " + where);
        const all = {}; ctx.REACT.forEach((r) => { all[r[0]] = true; });
        ctx.S.react = all;
        assert.ok(ctx.reactions().length >= 1, "no reactions: " + where);
      });
    });
  });
});

test("the damage split follows the team", () => {
  const ctx = loadApp();
  ctx.S.en = ["Zed", "Talon", "Draven", "Jinx", "Pyke"].map(ctx.fromName);
  assert.ok(ctx.analyze().adPct >= 90, "an all-AD team should read as mostly physical");
  ctx.S.en = ["Lux", "Brand", "Xerath", "Syndra", "Zyra"].map(ctx.fromName);
  assert.ok(ctx.analyze().adPct <= 10, "an all-AP team should read as mostly magic");
});

test("roulette stays inside each role", () => {
  const ctx = loadApp();
  ctx.ROLES.forEach((role) => {
    for (let i = 0; i < 200; i++) {
      const r = ctx.rollData(role);
      assert.equal(r.role, role);
      assert.ok(r.arch.r.includes(role), r.arch.n + " is not allowed in " + role);
      assert.notEqual(r.keyTree, r.tree2, "second tree equals the keystone tree");
      assert.equal(new Set(r.arch.it).size, r.arch.it.length, "duplicate items in " + r.arch.n);
    }
  });
  for (let i = 0; i < 100; i++) assert.ok(ctx.ROLES.includes(ctx.rollData("Any").role));
});

test("icon ids map to Data Dragon names", () => {
  const ctx = loadApp();
  const expect = { "Cho'Gath": "Chogath", Wukong: "MonkeyKing", LeBlanc: "Leblanc", "Dr. Mundo": "DrMundo", "Kai'Sa": "Kaisa", "Renata Glasc": "Renata", "Jarvan IV": "JarvanIV", "Nunu": "Nunu" };
  Object.keys(expect).forEach((n) => assert.equal(ctx.ddId(n), expect[n], n));
});

test("version numbers agree", () => {
  const ctx = loadApp();
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  assert.equal(pkg.version, ctx.APP_VERSION, "package.json and APP_VERSION in js/data.js differ");
});

test("the page only looks up elements that exist", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const app = fs.readFileSync(path.join(root, "js", "app.js"), "utf8");
  const ids = new Set(Array.from(html.matchAll(/id="([^"]+)"/g)).map((m) => m[1]));
  const madeInScript = new Set(["dbg", "rx"]);
  const wanted = new Set(Array.from(app.matchAll(/\$\("([A-Za-z0-9_-]+)"\)/g)).map((m) => m[1]));
  wanted.forEach((id) => assert.ok(ids.has(id) || madeInScript.has(id), 'app.js looks up "' + id + '" but index.html has no such id'));
});

test("the service worker caches every local file the page loads", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  const shell = JSON.parse(sw.match(/var SHELL = (\[[^\]]*\]);/)[1]);
  const local = Array.from(html.matchAll(/(?:src|href)="([^"#]+)"/g)).map((m) => m[1]).filter((u) => !/^(https?:|\/\/)/.test(u));
  local.forEach((u) => assert.ok(shell.includes(u), u + " is loaded by index.html but missing from SHELL in sw.js"));
  shell.filter((u) => u !== "./").forEach((u) => assert.ok(fs.existsSync(path.join(root, u)), "sw.js lists " + u + " but the file is missing"));
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8"));
  manifest.icons.forEach((i) => assert.ok(fs.existsSync(path.join(root, i.src)), "manifest icon missing: " + i.src));
});

test("the page keeps what a phone needs", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  assert.match(html, /<!doctype html>/i);
  assert.match(html, /name="viewport"/);
  assert.match(css, /\[hidden\]\s*\{\s*display:\s*none\s*!important/, "the [hidden] rule is needed so the picker stays closed");
});
