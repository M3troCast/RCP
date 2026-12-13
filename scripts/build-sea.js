#!/usr/bin/env node
// Packs the helper and the whole site into one program: build/RCP-Helper.exe on Windows, build/RCP-Helper elsewhere.
// It uses Node's single executable support: the program is a copy of node with the bundled helper and the site files inside.
// The result runs on the same kind of system it was built on, so build the Windows program on Windows (the release workflow does).
const fs = require("fs");
const path = require("path");
const { execFileSync, execSync } = require("child_process");

const root = path.join(__dirname, "..");
const build = path.join(root, "build");
const win = process.platform === "win32";
const out = path.join(build, win ? "RCP-Helper.exe" : "RCP-Helper");
const FUSE = "NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2";
const ESBUILD = "esbuild@0.24.2";
const POSTJECT = "postject@1.0.0-alpha.6";

function run(cmd) { console.log("> " + cmd); execSync(cmd, { cwd: root, stdio: "inherit" }); }

function siteAssets() {
  const files = ["index.html", "styles.css", "sw.js", "manifest.webmanifest"];
  ["js", "icons"].forEach((d) => fs.readdirSync(path.join(root, d)).forEach((f) => files.push(d + "/" + f)));
  const assets = {};
  files.forEach((f) => { assets[f] = f; });
  return assets;
}

const major = parseInt(process.versions.node.split(".")[0], 10);
if (major < 20) { console.error("Node 20 or newer is needed to build the program. This is " + process.version + "."); process.exit(1); }

fs.rmSync(build, { recursive: true, force: true });
fs.mkdirSync(build, { recursive: true });

run("npx --yes " + ESBUILD + " helper/sea-main.js --bundle --platform=node --target=node20 --outfile=build/rcp-helper.js");
fs.writeFileSync(path.join(build, "sea-config.json"), JSON.stringify({
  main: "build/rcp-helper.js",
  output: "build/sea-prep.blob",
  disableExperimentalSEAWarning: true,
  assets: siteAssets()
}, null, 2));
run("node --experimental-sea-config build/sea-config.json");

fs.copyFileSync(process.execPath, out);
if (!win) fs.chmodSync(out, 0o755);
const mac = process.platform === "darwin" ? " --macho-segment-name NODE_SEA" : "";
run("npx --yes " + POSTJECT + ' "' + out + '" NODE_SEA_BLOB build/sea-prep.blob --sentinel-fuse ' + FUSE + mac);

console.log("\nBuilt " + path.relative(root, out) + " (" + Math.round(fs.statSync(out).size / 1048576) + " MB)");
