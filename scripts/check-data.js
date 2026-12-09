#!/usr/bin/env node
// Compares the app's data with Riot's Data Dragon (champions, items, patch).
// Prints a Markdown report to stdout. Exit code: 0 = all good, 1 = data needs an update, 2 = could not reach Data Dragon.
// Offline use: set DDRAGON_FIXTURE_DIR to a folder with versions.json, champion.json and item.json.
const fs = require("fs");
const path = require("path");
const { loadApp } = require("./lib/loadApp");
const { collectItemNames, norm } = require("./lib/items");

function analyzeData(ctx, dd) {
  const findings = [];
  const latest = dd.versions[0];

  const champIds = new Set(Object.keys(dd.champions.data));
  const used = new Map();
  Object.keys(ctx.CH).forEach((n) => used.set(ctx.ddId(n), n));
  used.forEach((name, id) => {
    if (!champIds.has(id)) findings.push({ level: "error", kind: "champion-missing", text: name + ': icon id "' + id + '" is not in Data Dragon ' + latest + ". The champion was renamed or removed, or needs an entry in IDMAP (js/data.js)." });
  });
  champIds.forEach((id) => {
    if (!used.has(id)) findings.push({ level: "error", kind: "champion-new", text: "New champion in Data Dragon: " + dd.champions.data[id].name + " (" + id + "). Add a line for it in js/data.js with damage type and tags." });
  });

  const itemNames = new Set(Object.values(dd.items.data).map((i) => norm(i.name)));
  collectItemNames(ctx).forEach((where, name) => {
    if (!itemNames.has(norm(name))) {
      findings.push({ level: "error", kind: "item-missing", text: '"' + name + '" is not an item name in patch ' + latest + ". Used in: " + Array.from(where).slice(0, 4).join("; ") + "." });
    }
  });

  if (latest !== ctx.DD) findings.push({ level: "info", kind: "patch", text: "Icons use Data Dragon " + ctx.DD + " and the latest is " + latest + ". Update DD in js/data.js." });
  return { latest, findings };
}

function report(result) {
  const errors = result.findings.filter((f) => f.level === "error");
  const infos = result.findings.filter((f) => f.level === "info");
  let md = "## Patch data check (Data Dragon " + result.latest + ")\n\n";
  if (!result.findings.length) return md + "Everything matches.\n";
  if (errors.length) md += "### Needs an update\n\n" + errors.map((f) => "- " + f.text).join("\n") + "\n\n";
  if (infos.length) md += "### Notes\n\n" + infos.map((f) => "- " + f.text).join("\n") + "\n";
  return md;
}

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(url + " returned " + res.status);
  return res.json();
}

async function load() {
  const dir = process.env.DDRAGON_FIXTURE_DIR;
  if (dir) {
    const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    return { versions: read("versions.json"), champions: read("champion.json"), items: read("item.json") };
  }
  const versions = await getJson("https://ddragon.leagueoflegends.com/api/versions.json");
  const v = versions[0];
  const base = "https://ddragon.leagueoflegends.com/cdn/" + v + "/data/en_US/";
  return { versions, champions: await getJson(base + "champion.json"), items: await getJson(base + "item.json") };
}

async function main() {
  let dd;
  try { dd = await load(); } catch (e) {
    console.error("Could not read Data Dragon: " + e.message);
    process.exit(2);
  }
  const result = analyzeData(loadApp(), dd);
  process.stdout.write(report(result));
  process.exit(result.findings.some((f) => f.level === "error") ? 1 : 0);
}

if (require.main === module) main();
module.exports = { analyzeData, report };
