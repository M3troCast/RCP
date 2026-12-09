/* Live game: turns League's Live Client Data into "who am I" and "who are the five enemies". No DOM access.
   Input is what the helper relays: { players: [...], active: "Name#TAG", mode: "CLASSIC" }.
   Player fields used: championName, rawChampionName, team (ORDER or CHAOS), position, riotId, riotIdGameName, summonerName, isBot. */

var LIVE_POS = { TOP: "Top", JUNGLE: "Jungle", MIDDLE: "Mid", MID: "Mid", BOTTOM: "Bot", BOT: "Bot", UTILITY: "Support", SUPPORT: "Support" };

function liveKey(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }

// Maps a name from the game to a name in CH. Tries the raw name (an icon id such as MonkeyKing), then the display name.
// Returns { name, known }. An unknown champion keeps its display name so it can still be shown.
function liveChampion(p) {
  if (!liveChampion.map) {
    liveChampion.map = {};
    Object.keys(CH).forEach(function (n) { liveChampion.map[liveKey(n)] = n; liveChampion.map[liveKey(ddId(n))] = n; });
  }
  var raw = String(p.rawChampionName || "").replace(/^game_character_displayname_/i, "");
  var hit = liveChampion.map[liveKey(raw)] || liveChampion.map[liveKey(p.championName)];
  if (hit) return { name: hit, known: true };
  // "Nunu & Willump" style names: try the first word
  var first = liveChampion.map[liveKey(String(p.championName || "").split(/\s|&/)[0])];
  if (first) return { name: first, known: true };
  return { name: p.championName || raw || "", known: false };
}

// An ID with a tag (Name#TAG) must match in full. An ID without a tag matches on the name alone.
function liveIsMe(p, active) {
  var a = String(active || "").trim().toLowerCase();
  if (!a) return false;
  var ids = [p.riotId, p.summonerName];
  if (p.riotIdGameName) ids.push(p.riotIdTagLine ? p.riotIdGameName + "#" + p.riotIdTagLine : p.riotIdGameName);
  return ids.some(function (v) {
    v = String(v || "").trim().toLowerCase();
    if (!v) return false;
    if (v === a) return true;
    var vTag = v.indexOf("#") > -1, aTag = a.indexOf("#") > -1;
    return (!vTag || !aTag) && v.split("#")[0] === a.split("#")[0];
  });
}

// Puts the enemies into five slots in role order (Top, Jungle, Mid, Bot, Support). Players without a clear role fill the gaps.
function liveFillSlots(list) {
  var slots = [null, null, null, null, null], rest = [];
  list.forEach(function (e) {
    var i = ROLES.indexOf(LIVE_POS[String(e.position || "").toUpperCase()]);
    if (i > -1 && !slots[i]) slots[i] = e; else rest.push(e);
  });
  for (var i = 0; i < 5 && rest.length; i++) if (!slots[i]) slots[i] = rest.shift();
  return slots;
}

// Returns { state, ... }. state is one of:
//   "none"     no players yet
//   "unknown"  players found but none of them is the active player (spectating, or the name did not match)
//   "ok"       me, role, enemies (five slots, each { name, known, position, bot } or null), key (stable id of this game)
function liveParse(data) {
  var players = (data && data.players) || [];
  if (!players.length) return { state: "none" };
  var me = null;
  players.forEach(function (p) { if (!me && liveIsMe(p, data.active)) me = p; });
  if (!me) return { state: "unknown", count: players.length };
  var enemies = players.filter(function (p) { return p.team && p.team !== me.team; }).map(function (p) {
    var c = liveChampion(p);
    return { name: c.name, known: c.known, position: p.position || "", bot: !!p.isBot };
  });
  var mine = liveChampion(me);
  var role = LIVE_POS[String(me.position || "").toUpperCase()] || "";
  var slots = liveFillSlots(enemies);
  var key = [mine.name, slots.map(function (e) { return e ? e.name : "-"; }).join(",")].join("|");
  return { state: "ok", me: mine, role: role, enemies: slots, key: key, mode: data.mode || "" };
}
