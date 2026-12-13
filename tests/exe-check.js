#!/usr/bin/env node
// Starts a packed program (RCP-Helper.exe) and checks that it serves the site and answers when no game is running.
// Usage: node tests/exe-check.js build/RCP-Helper.exe
const { spawn } = require("child_process");
const http = require("http");
const net = require("net");
const path = require("path");

const exe = path.resolve(process.argv[2] || "build/RCP-Helper");
const failures = [];
const check = (c, m) => { if (!c) { failures.push(m); console.log("FAIL: " + m); } };

function freePort() {
  return new Promise((res) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => res(p)); }); });
}
function get(port, p) {
  return new Promise((resolve, reject) => {
    http.get({ host: "127.0.0.1", port, path: p }, (r) => { let b = ""; r.on("data", (c) => (b += c)); r.on("end", () => resolve({ status: r.statusCode, type: r.headers["content-type"] || "", body: b })); }).on("error", reject);
  });
}
async function waitUp(port) {
  for (let i = 0; i < 60; i++) { try { await get(port, "/"); return true; } catch (e) { await new Promise((r) => setTimeout(r, 250)); } }
  return false;
}

(async () => {
  const port = await freePort();
  let log = "";
  const proc = spawn(exe, ["--no-open", "--port", String(port), "--game-url", "http://127.0.0.1:1"], { stdio: ["ignore", "pipe", "pipe"] });
  proc.stdout.on("data", (d) => (log += d));
  proc.stderr.on("data", (d) => (log += d));
  proc.on("error", (e) => { console.log("Could not start " + exe + ": " + e.message); process.exit(1); });
  try {
    check(await waitUp(port), "the program did not start. Output: " + log);
    const home = await get(port, "/");
    check(home.status === 200 && /Rift Counter Planner/.test(home.body), "home page is missing or wrong");
    check(/text\/html/.test(home.type), "home page has the wrong type: " + home.type);
    for (const f of ["/styles.css", "/js/data.js", "/js/logic.js", "/js/live.js", "/js/app.js", "/sw.js", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"]) {
      const r = await get(port, f);
      check(r.status === 200 && r.body.length > 50, f + " was not served (status " + r.status + ")");
    }
    const live = JSON.parse((await get(port, "/api/live")).body);
    check(live.ok === false && live.reason === "no-game", "with no game it should say so: " + JSON.stringify(live));
    for (const bad of ["/package.json", "/.git/config", "/helper/rcp-helper.js", "/js/../package.json", "/js/%2e%2e/package.json", "/CLAUDE.md"]) {
      check((await get(port, bad)).status === 404, bad + " must not be served");
    }
    check(/localhost:/.test(log), "the program should print its address. Output: " + log);
  } finally {
    proc.kill();
  }
  if (failures.length) { console.log("\n" + failures.length + " check(s) failed"); process.exit(1); }
  console.log("Packed program check passed");
})();
