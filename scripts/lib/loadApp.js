// Loads the DOM-free files (js/data.js and js/logic.js) into a sandbox so tests and scripts can call them.
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..", "..");

function loadApp() {
  const ctx = vm.createContext({ console, Math });
  for (const f of ["js/data.js", "js/logic.js", "js/live.js"]) {
    vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx, { filename: f });
  }
  return ctx;
}

module.exports = { loadApp, root };
