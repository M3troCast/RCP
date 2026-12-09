// A stand-in for League's Live Client Data API, for the browser test. Switch the game with GET /__set?scenario=none|a|b|c
const http = require("http");

function p(champ, raw, team, pos, id) {
  return { championName: champ, rawChampionName: "game_character_displayname_" + raw, team, position: pos, riotId: id, riotIdGameName: id.split("#")[0], riotIdTagLine: id.split("#")[1], summonerName: id, isBot: false };
}
const MINE = [p("Cho'Gath", "Chogath", "ORDER", "JUNGLE", "Metro#EUW"), p("Ahri", "Ahri", "ORDER", "MIDDLE", "B2#EUW"), p("Aatrox", "Aatrox", "ORDER", "TOP", "B3#EUW"), p("Jinx", "Jinx", "ORDER", "BOTTOM", "B4#EUW"), p("Lulu", "Lulu", "ORDER", "UTILITY", "B5#EUW")];
const THEM = {
  a: [["Wukong", "MonkeyKing", "TOP"], ["Nunu & Willump", "Nunu", "JUNGLE"], ["LeBlanc", "Leblanc", "MIDDLE"], ["Kai'Sa", "Kaisa", "BOTTOM"], ["Renata Glasc", "Renata", "UTILITY"]],
  b: [["Garen", "Garen", "TOP"], ["Zed", "Zed", "JUNGLE"], ["Lux", "Lux", "MIDDLE"], ["Ashe", "Ashe", "BOTTOM"], ["Thresh", "Thresh", "UTILITY"]],
  c: [["Ornn", "Ornn", "TOP"], ["Sejuani", "Sejuani", "JUNGLE"], ["Malphite", "Malphite", "MIDDLE"], ["Ezreal", "Ezreal", "BOTTOM"], ["Leona", "Leona", "UTILITY"]]
};
let scenario = "none";

const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (u.pathname === "/__set") { scenario = u.searchParams.get("scenario"); return res.end("ok"); }
  res.setHeader("Content-Type", "application/json");
  if (scenario === "none") { res.statusCode = 404; return res.end("{}"); }
  const r = u.pathname.replace("/liveclientdata/", "");
  if (r === "playerlist") return res.end(JSON.stringify(MINE.concat(THEM[scenario].map((t, i) => p(t[0], t[1], "CHAOS", t[2], "R" + i + "#EUW")))));
  if (r === "activeplayername") return res.end(JSON.stringify("Metro#EUW"));
  if (r === "gamestats") return res.end(JSON.stringify({ gameMode: "CLASSIC", gameTime: 63 }));
  res.statusCode = 404; res.end("{}");
});
server.listen(parseInt(process.argv[2], 10), "127.0.0.1");
