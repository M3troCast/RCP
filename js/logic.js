/* Logic: state, enemy analysis and item rules. No DOM access here, so Node tests can load this file. */
var S = { role: "Jungle", style: "chotank", me: "Cho'Gath", lane: 1, tab: 0, react: {}, en: [] };
["Malphite", "Sejuani", "Lissandra", "Ashe", "Leona"].forEach(function (n) { S.en.push(fromName(n)); });

function fromName(n) {
  var c = CH[n];
  return { name: n, d: c ? c.d : "M", t: c ? c.t.split("") : [] };
}

/* ---------- analysis ---------- */
function analyze() {
  var f = S.en.filter(function (e) { return e.name; });
  var A = { n: f.length, C: 0, H: 0, B: 0, T: 0, K: 0, S: 0, V: 0, R: 0, adPct: 50 };
  var w = 0, ad = 0;
  f.forEach(function (e) {
    var wt = 1;
    if (e.t.indexOf("K") > -1 || e.t.indexOf("B") > -1) wt = 1.5;
    else if (e.t.indexOf("T") > -1 || e.t.indexOf("S") > -1) wt = 0.6;
    var v = e.d === "A" ? 100 : e.d === "M" ? 50 : 0;
    ad += v * wt; w += wt;
    e.t.forEach(function (x) { if (A[x] !== undefined) A[x]++; });
  });
  if (w) A.adPct = Math.round(ad / w);
  return A;
}

/* ---------- item rules ---------- */
var BASE = {
  chotank: [["Heartsteel", "Feast stacks and Heartsteel both grow your health, and the bigger you are the harder Heartsteel hits."], ["Dead Man's Plate", "Cho'Gath has no dash. Speed and a heavy first hit help you reach a target to Rupture and Feast."]],
  choap: [["Hextech Rocketbelt", "Burst plus a short dash so Cho'Gath can close the gap and land Rupture."], ["Liandry's Torment", "A percent-health burn that scales with the health you gain from Feast. Strong against tanks."]],
  tank: [["Heartsteel", "Stacks permanent health from fights, and the more health you have the harder it hits."], ["Sunfire Aegis", "Constant area damage while you stand in the fight, plus resistances and health."]],
  bruiser: [["Trinity Force", "Damage, haste and a strong first hit after each ability for short trades."], ["Sterak's Gage", "Bonus health and a shield when low, so one burst does not end you."]],
  mage: [["Luden's Companion", "Burst and poke that lets you pick off targets before a fight starts."], ["Cosmic Drive", "Ability power, haste and movement speed for kiting and repositioning."]],
  marksman: [["Kraken Slayer", "Bonus damage every third attack, strong against tanks and in short fights."], ["Infinity Edge", "Critical damage that makes your carry window count once you hit two items."]],
  assassin: [["Voltaic Cyclosword", "Burst and a slow so you can reach and finish your target."], ["Edge of Night", "A spell shield that blocks the first thing meant to stop your dive."]],
  enchanter: [["Moonstone Renewer", "Heals and shields chain between allies and grow as the fight goes on."], ["Ardent Censer", "Gives your carry attack speed and extra on-hit damage when you heal or shield."]]
};
var ALL = ["tank", "bruiser", "mage", "marksman", "assassin", "enchanter"];
var AD_S = ["bruiser", "marksman", "assassin"];
function ST() { return S.style === "chotank" ? "tank" : S.style === "choap" ? "mage" : S.style; }
function isCho() { return S.style === "chotank" || S.style === "choap"; }
function isAD(A) { return A.adPct >= 50; }
function pl(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }

var RULES = [
  // sustain
  { s: ["tank"], p: 70, w: function (A) { return A.H >= 1 && isAD(A); }, i: "Thornmail", y: function (A) { return "Cuts healing on anyone who hits you. " + pl(A.H, "enemy") + " bring sustain and their damage is mostly physical."; } },
  { s: ["tank", "enchanter"], p: 70, w: function (A) { return A.H >= 1 && !isAD(A); }, i: "Oblivion Orb, then Morellonomicon", y: function (A) { return "Cheap anti-heal first, upgrade later. " + pl(A.H, "enemy") + " bring sustain and their damage is mostly magic."; } },
  { s: ["bruiser", "assassin"], p: 70, w: function (A) { return A.H >= 1; }, i: "Chempunk Chainsword", y: function (A) { return "Early anti-heal on an AD item. " + pl(A.H, "enemy") + " bring sustain."; } },
  { s: ["marksman"], p: 70, w: function (A) { return A.H >= 1; }, i: "Mortal Reminder", y: function (A) { return "Anti-heal with armor penetration. Buy Executioner's Calling early if they lane against a healer."; } },
  { s: ["mage"], p: 70, w: function (A) { return A.H >= 1; }, i: "Morellonomicon", y: function (A) { return "Anti-heal on a mage item. " + pl(A.H, "enemy") + " bring sustain."; } },
  // burst
  { s: ["tank"], p: 66, w: function (A) { return A.B >= 2; }, i: "Gargoyle Stoneplate", y: function (A) { return pl(A.B, "enemy") + " can dive for burst. Resistances plus a shield keep you in the fight."; } },
  { s: ["bruiser"], p: 66, w: function (A) { return A.B >= 2; }, i: function (A) { return isAD(A) ? "Death's Dance" : "Maw of Malmortius"; }, y: function (A) { return "Burst is the main threat. " + (isAD(A) ? "Death's Dance spreads their physical damage out over time." : "Maw gives a shield against magic burst."); } },
  { s: ["mage"], p: 66, w: function (A) { return A.B >= 2; }, i: "Zhonya's Hourglass", y: function (A) { return "Stasis beats " + pl(A.B, "burst threat") + " and resets their dive."; } },
  { s: ["marksman"], p: 66, w: function (A) { return A.B >= 2; }, i: "Guardian Angel", y: function (A) { return pl(A.B, "enemy") + " will dive you. A revive keeps you in the fight."; } },
  { s: ["assassin"], p: 66, w: function (A) { return A.B >= 2; }, i: "Maw of Malmortius", y: function (A) { return "Enemy burst can kill you after your dive. Maw gives a shield at low health."; } },
  { s: ["enchanter"], p: 66, w: function (A) { return A.B >= 2; }, i: "Locket of the Iron Solari", y: function (A) { return "A team-wide shield blunts " + pl(A.B, "burst threat") + "."; } },
  // crowd control
  { s: ["tank"], p: 80, w: function (A) { return A.C >= 3; }, i: "Force of Nature", y: function (A) { return pl(A.C, "enemy") + " bring hard CC. Slow resistance and magic resistance blunt chained slows and magic damage."; } },
  { s: ["bruiser"], p: 78, w: function (A) { return A.C >= 3; }, i: "Quicksilver Sash", y: function (A) { return "Cleanse a stun or root once. " + pl(A.C, "enemy") + " bring hard CC."; } },
  { s: ["mage"], p: 78, w: function (A) { return A.C >= 3; }, i: "Banshee's Veil", y: function (A) { return "Blocks the first spell that would stun or root you. " + pl(A.C, "enemy") + " bring hard CC."; } },
  { s: ["marksman"], p: 78, w: function (A) { return A.C >= 3; }, i: "Quicksilver Sash", y: function (A) { return "Cleanse lets you keep attacking out of the first stun. " + pl(A.C, "enemy") + " bring hard CC."; } },
  { s: ["assassin"], p: 78, w: function (A) { return A.C >= 3; }, i: "Quicksilver Sash", y: function (A) { return "Cleanse keeps your dive alive after the first hard CC."; } },
  { s: ["enchanter"], p: 78, w: function (A) { return A.C >= 3; }, i: "Mikael's Blessing", y: function (A) { return "Cleanse your carry from a stun or root. " + pl(A.C, "enemy") + " bring hard CC."; } },
  // frontline
  { s: ["tank"], p: 60, w: function (A) { return A.T >= 2; }, i: "Liandry's Torment", y: function (A) { return "Percent-health burn ignores " + pl(A.T, "frontline") + " stacking resistances."; } },
  { s: ["bruiser"], p: 64, w: function (A) { return A.T >= 2; }, i: "Black Cleaver", y: function (A) { return "Shreds armor and keeps stacking on " + pl(A.T, "frontline") + "."; } },
  { s: ["mage"], p: 64, w: function (A) { return A.T >= 2; }, i: "Void Staff", y: function (A) { return "Magic penetration so your damage does not bounce off " + pl(A.T, "frontline") + "."; } },
  { s: ["marksman"], p: 64, w: function (A) { return A.T >= 2; }, i: "Lord Dominik's Regards", y: function (A) { return "Armor penetration and extra damage against " + pl(A.T, "frontline") + "."; } },
  { s: ["assassin"], p: 64, w: function (A) { return A.T >= 2; }, i: "Serylda's Grudge", y: function (A) { return "Armor penetration and a slow so frontliners cannot just walk away."; } },
  // auto-attack carries
  { s: ["tank"], p: 72, w: function (A) { return A.K >= 2 && isAD(A); }, i: "Randuin's Omen", y: function (A) { return pl(A.K, "enemy") + " rely on auto attacks. It reduces crit damage and slows their approach."; } },
  { s: ["bruiser"], p: 60, w: function (A) { return A.K >= 2 && isAD(A); }, i: "Frozen Heart", y: function (A) { return "Armor and an attack speed slow against " + pl(A.K, "auto-attack carry") + "."; } },
  { s: ["mage", "enchanter"], p: 60, w: function (A) { return A.K >= 2 && isAD(A); }, i: "Zhonya's Hourglass", y: function (A) { return "Armor and stasis against physical auto-attack carries."; } },
  // damage type
  { s: ["tank"], p: 74, w: function (A) { return A.adPct >= 62; }, i: "Frozen Heart", y: function (A) { return "Their damage is about " + A.adPct + "% physical, so armor and an attack speed aura carry the most value."; } },
  { s: ["tank"], p: 74, w: function (A) { return A.adPct <= 38; }, i: "Kaenic Rookern", y: function (A) { return "Their damage is about " + (100 - A.adPct) + "% magic. Magic resistance and a shield absorb the opening burst."; } },
  { s: ["bruiser", "marksman", "assassin"], p: 62, w: function (A) { return A.adPct <= 38; }, i: "Maw of Malmortius", y: function (A) { return "Their damage is about " + (100 - A.adPct) + "% magic. Magic resistance and a shield help you survive."; } },
  { s: ["mage"], p: 62, w: function (A) { return A.adPct <= 38 && A.C < 3; }, i: "Banshee's Veil", y: function (A) { return "Their damage is mostly magic. It blocks a key spell and adds resistance."; } },
  { s: ["enchanter"], p: 62, w: function (A) { return A.adPct <= 38; }, i: "Banshee's Veil", y: function (A) { return "Their damage is mostly magic. It blocks a key spell."; } },
  { s: ["tank"], p: 58, w: function (A) { return A.adPct > 38 && A.adPct < 62; }, i: "Jak'Sho, The Protean", y: function (A) { return "Their damage is mixed (" + A.adPct + "% physical). It gives both resistances and grows the longer you stay in the fight."; } },
  // shields and mobility
  { s: AD_S, p: 50, w: function (A) { return A.S >= 2; }, i: "Serpent's Fang", y: function (A) { return pl(A.S, "enemy") + " bring shields. It reduces them so your burst still lands."; } },
  { s: ["tank", "mage"], p: 48, w: function (A) { return A.V >= 3; }, i: "Rylai's Crystal Scepter", y: function (A) { return pl(A.V, "mobile enemy") + ". The slow keeps them in your range."; } },
  { s: ["marksman"], p: 55, w: function (A) { return A.R >= 2; }, i: "Immortal Shieldbow", y: function (A) { return "A poke team wears you down. A shield and lifesteal keep you healthy."; } },
  { s: ["bruiser"], p: 55, w: function (A) { return A.R >= 2; }, i: "Spirit Visage", y: function (A) { return "A poke team wears you down. Health and boosted healing help you outlast them."; } },
  { s: ["tank"], p: 52, w: function (A) { return A.R >= 2; }, i: "Warmog's Armor", y: function (A) { return "A poke team wears you down. Health regeneration pulls you back to full."; } },
  { s: ["enchanter"], p: 52, w: function (A) { return A.R >= 2; }, i: "Staff of Flowing Water", y: function (A) { return "A poke team wears your allies down. Sustained healing helps keep them up."; } }
];
function resolve(v, A) { return typeof v === "function" ? v(A) : v; }

function bootsFor(A) {
  var st = ST();
  if (A.C >= 3) return ["Mercury's Treads", "Tenacity cuts the chain. " + pl(A.C, "enemy") + " bring hard CC."];
  if (A.adPct >= 62 && A.K >= 1) return ["Plated Steelcaps", "Cuts basic attack damage. Their damage is mostly physical and they have auto-attack carries."];
  if (A.adPct <= 38) return ["Mercury's Treads", "Magic resistance and tenacity. Their damage is mostly magic."];
  if (st === "mage") return ["Sorcerer's Shoes", "Magic penetration for your burst."];
  if (st === "marksman") return ["Berserker's Greaves", "Attack speed for your carry damage."];
  if (st === "enchanter" || st === "assassin") return ["Ionian Boots of Lucidity", "Ability haste for more casts."];
  if (st === "tank") return ["Plated Steelcaps", "A safe default boot for a frontliner."];
  return ["Boots of Swiftness", "Movement speed to reach fights and chase."];
}

function build(A) {
  var st = ST();
  var out = BASE[S.style].map(function (b) { return { n: b[0], y: b[1], tag: "core" }; });
  var seen = {};
  out.forEach(function (o) { seen[o.n] = 1; });
  var hits = RULES.filter(function (r) { return r.s.indexOf(st) > -1 && r.w(A); }).sort(function (a, b) { return b.p - a.p; });
  var counters = [];
  hits.forEach(function (r) {
    var name = resolve(r.i, A);
    if (seen[name] || counters.length >= 3) return;
    seen[name] = 1;
    counters.push({ n: name, y: r.y(A), tag: "counter" });
  });
  var boots = bootsFor(A);
  var seq = [out[0]];
  seq.push({ n: boots[0], y: boots[1], tag: "boots" });
  seq.push(out[1]);
  counters.forEach(function (c) { seq.push(c); });
  return seq;
}

/* ---------- early game ---------- */
function startItems(A) {
  var lane = S.en[S.lane] || {};
  var role = S.role, st = ST();
  var t = lane.t || [];
  var laneAD = lane.d === "A";
  var res = [];
  if (role === "Jungle") {
    var pet = (st === "tank" || st === "bruiser") ? "Mosstomper" : (st === "mage" || st === "assassin") ? "Scorchclaw" : "Gustwalker";
    var why = pet === "Mosstomper" ? "Extra durability for a fighter or tank that takes early camp damage." : pet === "Scorchclaw" ? "Faster full clears and a quicker first gank for a damage dealer." : "Mobility so you reach lanes before the first wave crashes.";
    res.push([pet + " (jungle pet)", why]);
    res.push(["Health Potion and a Stealth Ward", "The jungle reward quest and counter-jungling depend on early vision."]);
  } else if (role === "Support") {
    res.push(["Support item, Health Potion, Stealth Ward", "Your quest item pays for itself. Buy a Control Ward on the first back."]);
    if (t.indexOf("R") > -1 || t.indexOf("B") > -1) res.push(["Extra Health Potion", "Your lane opponent can poke or burst. Sustain keeps you from recalling early."]);
  } else if (st === "mage") {
    res.push(["Doran's Ring and a Health Potion", "Mana and sustain through abilities in the early waves."]);
  } else if (st === "marksman") {
    res.push([laneAD || t.indexOf("R") > -1 ? "Doran's Blade and a Health Potion" : "Cull and a Health Potion", laneAD || t.indexOf("R") > -1 ? "Your lane opponent can trade hard early. Health and lifesteal win trades." : "A weak early lane opponent lets you farm for gold."]);
  } else if (st === "tank" || laneAD) {
    res.push(["Doran's Shield and a Health Potion", "Cuts poke and early basic attack damage while you farm."]);
  } else {
    res.push(["Doran's Blade and a Health Potion", "Damage and lifesteal for early trades."]);
  }
  if (A.R >= 2 && role !== "Jungle") res.push(["Second Health Potion", pl(A.R, "enemy") + " bring poke. Sustain keeps you in lane."]);
  return res;
}

function firstBack(A) {
  var st = ST(), r = [], ad = isAD(A);
  if (st === "tank") {
    r.push(["Bami's Cinder", "Component for Sunfire Aegis. It clears waves and camps and adds area damage."]);
    r.push([ad ? "Cloth Armor" : "Null-Magic Mantle", "The cheapest resistance for the damage type you face most."]);
  } else if (st === "bruiser") {
    r.push(["Phage or Caulfield's Warhammer", "The first component of your core item, bought as soon as you have the gold."]);
    r.push([ad ? "Cloth Armor" : "Null-Magic Mantle", "A small resistance purchase helps in the first fights."]);
  } else if (st === "mage") {
    r.push(["Lost Chapter or Blasting Wand", "Mana and ability power for your first core item."]);
    if (A.B >= 2 && ad) r.push(["Seeker's Armguard", "Armor and ability power. Strong against an AD assassin dive."]);
    else r.push(["Amplifying Tome", "Cheap ability power for your next component."]);
  } else if (st === "marksman") {
    r.push(["Long Sword and Pickaxe", "Components for your first core item."]);
    r.push([A.B >= 2 ? "Cloth Armor" : "Boots", "Early boots help you in lane. Armor only if their assassins threaten you."]);
  } else if (st === "assassin") {
    r.push(["Serrated Dirk or Caulfield's Warhammer", "Damage and lethality for your first kill."]);
    r.push(["Boots", "Early boots help you roam and reach lanes."]);
  } else {
    r.push(["Control Ward", "Vision decides your fights more than any item."]);
    r.push(["Faerie Charm or Amplifying Tome", "Mana regeneration and ability power for your first support item."]);
  }
  if (A.H >= 1) r.push([isAD(A) ? "Executioner's Calling" : "Oblivion Orb", "A cheap anti-heal component. Their healing will matter early."]);
  return r;
}

/* ---------- reactions ---------- */
function reactions() {
  var st = ST(), o = [];
  var a = S.react;
  if (a.armor) {
    var m = { tank: ["Liandry's Torment", "Percent-health burn ignores armor stacks."], bruiser: ["Black Cleaver", "Shreds armor and keeps stacking."], mage: ["Keep your build", "Armor does nothing against magic damage."], marksman: ["Lord Dominik's Regards", "Armor penetration scales with their bonus health."], assassin: ["Serylda's Grudge", "Armor penetration and a slow."], enchanter: ["Keep your build", "Keep healing and shielding. Your carry buys penetration."] };
    o.push(["They stacked armor", m[st][0], m[st][1]]);
  }
  if (a.mr) {
    var m2 = { tank: ["Liandry's Torment", "Percent-health burn ignores magic resistance stacks."], bruiser: ["Keep your build", "Magic resist does not matter for physical damage."], mage: ["Void Staff", "Magic penetration against stacked resistance."], marksman: ["Keep your build", "Magic resist does not matter for physical damage."], assassin: ["Keep your build", "Magic resist does not matter for physical damage."], enchanter: ["Keep your build", "Keep healing and shielding. Your carry buys penetration."] };
    o.push(["They stacked magic resist", m2[st][0], m2[st][1]]);
  }
  if (a.heal) {
    var m3 = { tank: ["Thornmail or Morellonomicon", "Pick Thornmail if their damage is physical, Morellonomicon if it is magic."], bruiser: ["Mortal Reminder", "Anti-heal and armor penetration."], mage: ["Morellonomicon", "Anti-heal on a mage item."], marksman: ["Mortal Reminder", "Anti-heal and armor penetration."], assassin: ["Mortal Reminder", "Anti-heal and armor penetration."], enchanter: ["Oblivion Orb, then Morellonomicon", "Anti-heal plus ability power for your own damage."] };
    o.push(["They heal a lot", m3[st][0], m3[st][1]]);
  }
  if (a.shield) {
    var ad = AD_S.indexOf(st) > -1;
    o.push(["They stack shields", ad ? "Serpent's Fang" : "Burst through the shield first", ad ? "Reduces their shields so your burst still lands." : "Hit the shield with your longest cooldown first, then commit your key spell."]);
  }
  if (a.fed) {
    var m4 = { tank: ["Frozen Heart or Gargoyle Stoneplate", "Reduce their damage and absorb the burst."], bruiser: ["Death's Dance or Maw of Malmortius", "Pick by their damage type. Both help you survive the carry."], mage: ["Zhonya's Hourglass", "Stasis lets you survive their burst and reset the fight."], marksman: ["Guardian Angel", "A revive lets you outlast their carry."], assassin: ["Edge of Night", "Blocks their first spell so you can finish them."], enchanter: ["Knight's Vow or Locket of the Iron Solari", "Protect your carry or the team from their carry's burst."] };
    o.push(["A carry is fed", m4[st][0], m4[st][1]]);
  }
  if (a.wall) {
    var m5 = { tank: ["Liandry's Torment", "Percent-health burn scales with their frontline's health."], bruiser: ["Black Cleaver", "Armor shred and bonus damage on tanks."], mage: ["Void Staff", "Penetration against stacked resistance."], marksman: ["Lord Dominik's Regards", "Armor penetration and extra damage against tanks."], assassin: ["Serylda's Grudge", "Armor penetration and a slow."], enchanter: ["Keep your build", "Keep healing and shielding. Your carry buys penetration."] };
    o.push(["They have a big frontline", m5[st][0], m5[st][1]]);
  }
  return o;
}

function tips(A) {
  var t = [];
  if (isCho()) {
    t.push("Use Feast on kills to stack your health. Dying costs you half your stacks, so stay alive.");
    t.push("In a group fight, open with Feral Scream to silence them, then Rupture the cluster, then Feast the weakest target.");
  }
  if (A.C >= 3) t.push("Wait for them to use their first hard CC on someone else, then commit. Chained crowd control is their plan.");
  if (A.B >= 2) t.push("Stay near allies. Burst champions look for the first target out of position.");
  if (A.K >= 1) t.push("Their auto-attack carry decides the fight. Peel for it, or kill it.");
  if (A.T >= 2) t.push("Do not hit the frontline first. Wait for their carry to show up, then damage it.");
  if (A.H >= 1) t.push("Buy anti-heal on your first or second item if they hold a lead through sustain.");
  if (A.R >= 2) t.push("They want to poke you down. Take fights while their ultimates are on cooldown, or siege first.");
  if (A.V >= 3) t.push("They are mobile. Pick items that slow or snare, and use objective timers to force them into fights.");
  if (!t.length) t.push("Their team has no strong pattern. Follow the plan and adjust once enemy items appear.");
  return t;
}

function ddId(n) { return IDMAP[n] || n.replace(/[^A-Za-z0-9]/g, ""); }

function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

function rollData(sel) {
  var role = sel === "Any" ? pick(ROLES) : sel;
  var a = pick(ARCH.filter(function (x) { return x.r.indexOf(role) > -1; }));
  var k = pick(KEYS);
  var sec = pick(TREES.filter(function (t) { return t !== k[1]; }));
  var sm = pick(SUMS[role]);
  var start = pick(STARTS[role]);
  var startTxt = role === "Jungle" ? start + " pet, a Health Potion and a Stealth Ward" : start + (role === "Support" ? " and a Stealth Ward" : " and a Health Potion");
  return { role: role, arch: a, key: k[0], keyTree: k[1], tree2: sec, summoners: sm, start: startTxt, skill: pick(SKILLS), rule: pick(RULESX) };
}
