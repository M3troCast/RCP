const test = require("node:test");
const assert = require("node:assert/strict");
const { loadApp } = require("../scripts/lib/loadApp");
const { collectItemNames, norm } = require("../scripts/lib/items");
const { analyzeData, report } = require("../scripts/check-data");

// Builds a Data Dragon stand-in that matches the app exactly, then lets each test break one thing.
function fixture(ctx) {
  const champions = { data: {} };
  Object.keys(ctx.CH).forEach((n) => { const id = ctx.ddId(n); champions.data[id] = { id, name: n }; });
  const items = { data: {} };
  let k = 1000;
  collectItemNames(ctx).forEach((_, name) => { items.data[String(k++)] = { name }; });
  return { versions: [ctx.DD, "0.0.1"], champions, items };
}

test("a matching Data Dragon gives no findings", () => {
  const ctx = loadApp();
  const r = analyzeData(ctx, fixture(ctx));
  assert.deepEqual(r.findings, []);
  assert.match(report(r), /Everything matches/);
});

test("a removed champion, a new champion and a renamed item are all reported", () => {
  const ctx = loadApp();
  const dd = fixture(ctx);
  delete dd.champions.data.Chogath;
  dd.champions.data.Brandnew = { id: "Brandnew", name: "Brand New" };
  const victim = Object.keys(dd.items.data).find((k) => norm(dd.items.data[k].name) === norm("Heartsteel"));
  dd.items.data[victim].name = "Heartsteel Reforged";
  const kinds = analyzeData(ctx, dd).findings.map((f) => f.kind).sort();
  assert.deepEqual(kinds, ["champion-missing", "champion-new", "item-missing"]);
});

test("a newer patch is noted but is not an error", () => {
  const ctx = loadApp();
  const dd = fixture(ctx);
  dd.versions = ["99.1.1"];
  const f = analyzeData(ctx, dd).findings;
  assert.equal(f.length, 1);
  assert.equal(f[0].level, "info");
});

test("item names are found in compound text", () => {
  const ctx = loadApp();
  const names = Array.from(collectItemNames(ctx).keys());
  assert.ok(names.includes("Jak'Sho, The Protean"));
  assert.ok(names.includes("Morellonomicon"), "from 'Oblivion Orb, then Morellonomicon'");
  assert.ok(names.includes("Oblivion Orb"));
  assert.ok(!names.some((n) => /health potion|control ward/i.test(n)), "generic items must be skipped");
});
