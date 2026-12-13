// Entry point of the packed program (RCP-Helper.exe). scripts/build-sea.js bundles this file with rcp-helper.js into one script.
const { run } = require("./rcp-helper");
run(process.argv.slice(2));
