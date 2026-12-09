/* Data: champions, styles and roulette pools. Edit here when a patch or a new champion changes things.
   Champion line format: Name,damage,tags   damage: A = mostly AD, M = mixed, P = mostly AP
   Tags: C hard CC, H sustain, B burst, T frontline, K auto-attack DPS, S shields or peel, V mobile, R poke. */
var APP_VERSION = "1.0.0";
var RAW = [
"Aatrox,A,HC","Ahri,P,BV","Akali,P,BV","Akshan,A,KV","Alistar,P,CTS","Ambessa,A,BV","Amumu,P,CT","Anivia,P,CR","Annie,P,CB","Aphelios,A,K","Ashe,A,CK","Aurelion Sol,P,R","Aurora,P,BV","Azir,P,KR","Bard,P,C","Bel'Veth,A,KV","Blitzcrank,P,CB","Brand,P,BR","Braum,P,CTS","Briar,A,HB","Caitlyn,A,KR","Camille,A,CBV","Cassiopeia,P,CK","Cho'Gath,P,CT","Corki,M,KR","Darius,A,HB","Diana,P,BV","Dr. Mundo,A,HT","Draven,A,KB","Ekko,P,BV","Elise,P,CB","Evelynn,P,BV","Ezreal,M,KR","Fiddlesticks,P,CB","Fiora,A,V","Fizz,P,BV","Galio,P,CT","Gangplank,A,R","Garen,A,H","Gnar,A,CT","Gragas,P,CT","Graves,A,KB","Gwen,P,HK","Hecarim,A,CBV","Heimerdinger,P,R","Hwei,P,CR","Illaoi,A,HT","Irelia,A,HV","Ivern,P,S","Janna,P,CS","Jarvan IV,A,CB","Jax,A,K","Jayce,A,R","Jhin,A,KR","Jinx,A,K","K'Sante,A,T","Kai'Sa,M,KB","Kalista,A,K","Karma,P,S","Karthus,P,R","Kassadin,P,V","Katarina,P,BV","Kayle,M,K","Kayn,A,BV","Kennen,P,C","Kha'Zix,A,BV","Kindred,A,K","Kled,A,CV","Kog'Maw,M,KR","LeBlanc,P,BV","Lee Sin,A,BV","Leona,P,CT","Lillia,P,CV","Lissandra,P,C","Lucian,A,K","Lulu,P,CS","Lux,P,CBR","Malphite,P,CT","Malzahar,P,C","Maokai,P,CTH","Master Yi,A,KV","Mel,P,R","Milio,P,SH","Miss Fortune,A,K","Mordekaiser,P,HT","Morgana,P,CS","Naafiri,A,BV","Nami,P,CSH","Nasus,A,H","Nautilus,P,CT","Neeko,P,C","Nidalee,P,BR","Nilah,A,HK","Nocturne,A,BV","Nunu,P,C","Olaf,A,H","Orianna,P,C","Ornn,M,CT","Pantheon,A,B","Poppy,A,CT","Pyke,A,CB","Qiyana,A,CBV","Quinn,A,V","Rakan,P,CSV","Rammus,P,CT","Rek'Sai,A,B","Rell,P,CT","Renata Glasc,P,CS","Renekton,A,HC","Rengar,A,BV","Riven,A,CV","Rumble,P,R","Ryze,P,C","Samira,A,K","Sejuani,P,CT","Senna,A,KR","Seraphine,P,CS","Sett,A,CT","Shaco,A,B","Shen,M,TS","Shyvana,M,T","Singed,P,CT","Sion,A,CT","Sivir,A,KS","Skarner,P,CT","Smolder,A,K","Sona,P,SH","Soraka,P,CSH","Swain,P,CH","Sylas,P,HB","Syndra,P,CB","Tahm Kench,P,TS","Taliyah,P,C","Talon,A,BV","Taric,P,CST","Teemo,P,R","Thresh,P,CS","Tristana,A,KV","Trundle,A,CT","Tryndamere,A,KV","Twisted Fate,P,C","Twitch,A,K","Udyr,M,T","Urgot,A,CT","Varus,A,CR","Vayne,A,K","Veigar,P,CB","Vel'Koz,P,R","Vex,P,B","Vi,A,CB","Viego,A,BH","Viktor,P,R","Vladimir,P,H","Volibear,A,CT","Warwick,M,HC","Wukong,A,CB","Xayah,A,KS","Xerath,P,R","Xin Zhao,A,C","Yasuo,A,KV","Yone,A,KV","Yorick,A,T","Yunara,A,K","Yuumi,P,SH","Zac,P,CT","Zed,A,BV","Zeri,A,KV","Ziggs,P,R","Zilean,P,CS","Zoe,P,BR","Zyra,P,C"
];
var CH = {};
RAW.forEach(function (l) { var p = l.split(","); CH[p[0]] = { d: p[1], t: p[2] || "" }; });
var TAGS = { C: "Hard CC", H: "Sustain", B: "Burst", T: "Frontline", K: "Auto-attack DPS", S: "Shields / peel", V: "Mobile", R: "Poke" };
var ROLES = ["Top", "Jungle", "Mid", "Bot", "Support"];
var STYLES = { chotank: "Cho'Gath: tank build", choap: "Cho'Gath: AP burst build", tank: "Tank / frontline", bruiser: "Bruiser / fighter", mage: "Mage (AP)", marksman: "Marksman (AD carry)", assassin: "Assassin / burst", enchanter: "Enchanter / support" };
var DMG = { A: "Mostly AD", M: "Mixed", P: "Mostly AP" };
var REACT = [
  ["armor", "Stacked armor"], ["mr", "Stacked magic resist"], ["heal", "Heavy healing or lifesteal"],
  ["shield", "Lots of shields"], ["fed", "A fed carry"], ["wall", "Big health frontline"]
];

/* ---------- icons (Riot Data Dragon) ---------- */
var DD = "16.21.1";
var IDMAP = { "Cho'Gath": "Chogath", "Kai'Sa": "Kaisa", "Kha'Zix": "Khazix", "Vel'Koz": "Velkoz", "Bel'Veth": "Belveth", "Rek'Sai": "RekSai", "K'Sante": "KSante", "Kog'Maw": "KogMaw", "LeBlanc": "Leblanc", "Wukong": "MonkeyKing", "Renata Glasc": "Renata" };

/* ---------- roulette ---------- */
var KEYS = [["Electrocute", "Domination"], ["Dark Harvest", "Domination"], ["Hail of Blades", "Domination"], ["Grasp of the Undying", "Resolve"], ["Aftershock", "Resolve"], ["Guardian", "Resolve"], ["Arcane Comet", "Sorcery"], ["Phase Rush", "Sorcery"], ["Summon Aery", "Sorcery"], ["Glacial Augment", "Inspiration"], ["First Strike", "Inspiration"]];
var TREES = ["Domination", "Resolve", "Sorcery", "Inspiration", "Precision"];
var ALLR = ["Top", "Jungle", "Mid", "Bot", "Support"];
var ARCH = [
  { n: "The Walking Mountain", d: "Stack health and stand in the middle of everything.", r: ALLR, b: "Plated Steelcaps", it: ["Heartsteel", "Sunfire Aegis", "Thornmail", "Jak'Sho, The Protean", "Warmog's Armor", "Randuin's Omen"] },
  { n: "Glass Cannon Cho", d: "All ability power. One Feast ends the argument.", r: ["Top", "Jungle", "Mid", "Bot"], b: "Sorcerer's Shoes", it: ["Luden's Companion", "Shadowflame", "Rabadon's Deathcap", "Void Staff", "Zhonya's Hourglass", "Cosmic Drive"] },
  { n: "Burn Everything", d: "Percent-health burn on a huge body of health.", r: ["Top", "Jungle", "Mid"], b: "Mercury's Treads", it: ["Liandry's Torment", "Rylai's Crystal Scepter", "Sunfire Aegis", "Banshee's Veil", "Void Staff", "Heartsteel"] },
  { n: "Titanic Cho", d: "Hit with your health bar instead of your abilities.", r: ["Top", "Jungle"], b: "Plated Steelcaps", it: ["Titanic Hydra", "Heartsteel", "Sterak's Gage", "Warmog's Armor", "Thornmail", "Spirit Visage"] },
  { n: "The Anti-Mage Wall", d: "Magic damage bounces off. Spells do nothing.", r: ALLR, b: "Mercury's Treads", it: ["Kaenic Rookern", "Force of Nature", "Spirit Visage", "Banshee's Veil", "Abyssal Mask", "Heartsteel"] },
  { n: "Rocket Assassin", d: "Dash in, Feast the carry, leave.", r: ["Top", "Jungle", "Mid"], b: "Sorcerer's Shoes", it: ["Hextech Rocketbelt", "Lich Bane", "Shadowflame", "Void Staff", "Zhonya's Hourglass", "Rabadon's Deathcap"] },
  { n: "Spiky Bruiser", d: "Attack damage Cho'Gath. Vorpal Spikes do the work.", r: ["Top", "Jungle"], b: "Plated Steelcaps", it: ["Trinity Force", "Black Cleaver", "Sterak's Gage", "Heartsteel", "Death's Dance", "Guardian Angel"] },
  { n: "Spike Marksman", d: "Auto attacks with a mouth full of spikes.", r: ["Bot"], b: "Berserker's Greaves", it: ["Kraken Slayer", "Runaan's Hurricane", "Infinity Edge", "Phantom Dancer", "Lord Dominik's Regards", "Guardian Angel"] },
  { n: "Shield Support", d: "The biggest peel in the game.", r: ["Support"], b: "Ionian Boots of Lucidity", it: ["Locket of the Iron Solari", "Knight's Vow", "Redemption", "Mikael's Blessing", "Staff of Flowing Water", "Zhonya's Hourglass"] }
];
var STARTS = {
  Jungle: ["Gustwalker", "Mosstomper", "Scorchclaw"],
  Top: ["Doran's Shield", "Doran's Blade", "Doran's Ring"],
  Mid: ["Doran's Ring", "Doran's Shield", "Doran's Blade"],
  Bot: ["Doran's Blade", "Doran's Ring", "Cull", "Doran's Shield"],
  Support: ["Your support item"]
};
var SUMS = {
  Jungle: [["Flash", "Smite"]],
  Top: [["Flash", "Teleport"], ["Flash", "Ignite"], ["Flash", "Ghost"], ["Flash", "Barrier"]],
  Mid: [["Flash", "Ignite"], ["Flash", "Teleport"], ["Flash", "Barrier"], ["Flash", "Ghost"]],
  Bot: [["Flash", "Heal"], ["Flash", "Barrier"], ["Flash", "Ignite"], ["Flash", "Cleanse"]],
  Support: [["Flash", "Ignite"], ["Flash", "Exhaust"], ["Flash", "Heal"], ["Flash", "Cleanse"]]
};
var SKILLS = ["E first, then Q, then W (the safe order)", "Q first, then W, then E (more damage and poke)", "W first, then Q, then E (more silence and control)"];
var RULESX = [
  "Only Feast champions or large monsters.",
  "Open every fight with Feral Scream.",
  "Land a Rupture on a champion before every recall.",
  "Buy your boots last.",
  "Flash only to reach a Feast.",
  "Ping every Rupture on a wall before you cast it.",
  "No fighting until you hit level 6.",
  "Never buy a defensive item before your second item."
];
