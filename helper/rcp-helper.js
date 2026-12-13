#!/usr/bin/env node
/* Rift Counter Planner helper. Runs on the PC that plays League.
   It reads League's local Live Client Data API (https://127.0.0.1:2999, a self-signed certificate that Riot documents)
   and offers it to the page at /api/live. It also serves the site, so the page and the data share one address.
   No dependencies. Needs Node 18 or newer, or run the packed program (RCP-Helper.exe), which has Node and the site inside.

   node helper/rcp-helper.js                 opens http://localhost:3333
   node helper/rcp-helper.js --lan           also reachable from a phone on the same network (or press P while it runs)
   node helper/rcp-helper.js --port 4000
   node helper/rcp-helper.js --no-open       do not open the browser
   node helper/rcp-helper.js --game-url http://127.0.0.1:2999   (tests use this to point at a fake game) */
const http = require("http");
const https = require("https");
const fs = require("fs");
const os = require("os");
const path = require("path");
const readline = require("readline");
const { spawn } = require("child_process");

// When packed into a single program, the site files are inside it and are read through node:sea.
let sea = null;
try { const s = require("node:sea"); if (s.isSea()) sea = s; } catch (e) { sea = null; }

const ROOT = path.join(__dirname, "..");
const SITE = ["index.html", "styles.css", "sw.js", "manifest.webmanifest"];
const SITE_DIRS = ["js", "icons"];
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".webmanifest": "application/manifest+json", ".png": "image/png" };

function args(argv) {
  const o = { port: 3333, lan: false, open: true, gameUrl: "https://127.0.0.1:2999" };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--lan") o.lan = true;
    else if (argv[i] === "--no-open") o.open = false;
    else if (argv[i] === "--port") o.port = parseInt(argv[++i], 10);
    else if (argv[i] === "--game-url") o.gameUrl = argv[++i];
  }
  return o;
}

// One GET to the game. Certificate checks are skipped only for the game's own local address, because Riot signs it with its own root.
function gameGet(base, route) {
  return new Promise((resolve, reject) => {
    const u = new URL("/liveclientdata/" + route, base);
    const local = u.hostname === "127.0.0.1" || u.hostname === "localhost";
    const mod = u.protocol === "https:" ? https : http;
    const req = mod.get(u, { timeout: 2500, rejectUnauthorized: !(local && u.protocol === "https:") }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (c) => { body += c; if (body.length > 5e6) req.destroy(new Error("response too large")); });
      res.on("end", () => {
        if (res.statusCode !== 200) return reject(new Error("game answered " + res.statusCode));
        try { resolve(JSON.parse(body)); } catch (e) { reject(new Error("game sent something that is not JSON")); }
      });
    });
    req.on("timeout", () => req.destroy(new Error("game did not answer in time")));
    req.on("error", reject);
  });
}

async function readGame(base) {
  let players, active, stats = {};
  try {
    players = await gameGet(base, "playerlist");
  } catch (e) {
    return { ok: false, reason: "no-game", detail: e.code || e.message };
  }
  try { active = await gameGet(base, "activeplayername"); } catch (e) { active = ""; }
  try { stats = await gameGet(base, "gamestats"); } catch (e) { stats = {}; }
  // Only fields the page needs are passed on.
  const keep = ["championName", "rawChampionName", "team", "position", "riotId", "riotIdGameName", "riotIdTagLine", "summonerName", "isBot"];
  return {
    ok: true,
    active: typeof active === "string" ? active : "",
    mode: stats.gameMode || "",
    time: typeof stats.gameTime === "number" ? Math.round(stats.gameTime) : null,
    players: (Array.isArray(players) ? players : []).map((p) => { const o = {}; keep.forEach((k) => { if (p[k] !== undefined) o[k] = p[k]; }); return o; })
  };
}

// Returns the site file a request may read, as a path like "js/app.js", or null. Only the site's own files are allowed.
function siteRel(urlPath) {
  let p;
  try { p = decodeURIComponent(urlPath.split("?")[0]); } catch (e) { return null; }
  if (p === "/" || p === "") p = "/index.html";
  const rel = p.replace(/^\/+/, "");
  const ok = SITE.includes(rel) || SITE_DIRS.some((d) => rel.startsWith(d + "/"));
  if (!ok || rel.includes("..") || rel.includes("\\") || rel.includes("\0")) return null;
  return rel;
}

function readSite(rel) {
  return new Promise((resolve) => {
    if (sea) {
      try { resolve(Buffer.from(sea.getAsset(rel))); } catch (e) { resolve(null); }
      return;
    }
    const full = path.resolve(ROOT, rel);
    if (!full.startsWith(path.resolve(ROOT) + path.sep)) return resolve(null);
    fs.readFile(full, (err, buf) => resolve(err ? null : buf));
  });
}

function makeServer(opts) {
  return http.createServer(async (req, res) => {
    const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Private-Network": "true" };
    if (req.method === "OPTIONS") { res.writeHead(204, cors); return res.end(); }
    if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405, cors); return res.end(); }
    const route = req.url.split("?")[0];
    if (route === "/api/live") {
      const out = await readGame(opts.gameUrl);
      res.writeHead(200, Object.assign({ "Content-Type": "application/json", "Cache-Control": "no-store" }, cors));
      return res.end(JSON.stringify(out));
    }
    const rel = siteRel(req.url);
    const buf = rel ? await readSite(rel) : null;
    if (!buf) { res.writeHead(404, { "Content-Type": "text/plain" }); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(rel)] || "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(req.method === "HEAD" ? undefined : buf);
  });
}

function lanAddresses() {
  const out = [];
  Object.values(os.networkInterfaces()).forEach((list) => (list || []).forEach((i) => { if (i.family === "IPv4" && !i.internal) out.push(i.address); }));
  return out;
}

function start(opts) {
  const server = makeServer(opts);
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(opts.port, opts.lan ? "0.0.0.0" : "127.0.0.1", () => resolve(server));
  });
}

function openBrowser(url) {
  try {
    const p = process.platform;
    const c = p === "win32" ? spawn("cmd", ["/c", "start", "", url], { stdio: "ignore", detached: true })
      : p === "darwin" ? spawn("open", [url], { stdio: "ignore", detached: true })
        : spawn("xdg-open", [url], { stdio: "ignore", detached: true });
    c.on("error", () => {});
    c.unref();
  } catch (e) { /* no browser to open: the address is printed anyway */ }
}

function announce(opts, port) {
  console.log("");
  console.log("  Rift Counter Planner is running.");
  console.log("  On this PC:  http://localhost:" + port);
  if (opts.lan) lanAddresses().forEach((a) => console.log("  On your phone (same Wi-Fi): http://" + a + ":" + port));
  console.log("");
  console.log("  Start a League game and the enemy team fills in by itself.");
  console.log(opts.lan ? "  Press Ctrl+C to stop." : "  Press P to also allow your phone on the same Wi-Fi. Press Ctrl+C to stop.");
  console.log("");
}

async function run(argv) {
  const opts = args(argv);
  let server;
  try {
    server = await start(opts);
  } catch (e) {
    if (e.code === "EADDRINUSE") {
      console.log("Port " + opts.port + " is already in use, most likely by a copy of this helper that is already running. Opening it.");
      console.log("If it is something else, start this with --port 3334.");
      if (opts.open) openBrowser("http://localhost:" + opts.port);
    } else {
      console.error("Could not start: " + e.message);
      process.exitCode = 1;
    }
    return null;
  }
  announce(opts, server.address().port);
  if (opts.open) openBrowser("http://localhost:" + server.address().port);

  // P turns on phone access without restarting the program.
  if (process.stdin.isTTY && typeof process.stdin.setRawMode === "function") {
    readline.emitKeypressEvents(process.stdin);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.on("keypress", (str, key) => {
      if (key && key.ctrl && key.name === "c") process.exit(0);
      if (key && key.name === "p" && !opts.lan) {
        opts.lan = true;
        const port = server.address().port;
        server.close(() => start(Object.assign({}, opts, { port })).then((s) => { server = s; announce(opts, port); }, (e) => console.error("Could not allow your phone: " + e.message)));
        if (server.closeAllConnections) server.closeAllConnections();
      }
    });
  }
  return server;
}

if (require.main === module) run(process.argv.slice(2));

module.exports = { start, run, makeServer, readGame, siteRel, args };
