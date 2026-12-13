/* Interface: reads state from logic.js, draws the page and wires events. */
var RCP_FAILS = [];

function load() {
  try {
    var raw = localStorage.getItem("rcp-setup");
    if (!raw) return;
    var o = JSON.parse(raw);
    if (o.role) S.role = o.role;
    if (o.style && STYLES[o.style]) S.style = o.style;
    if (typeof o.me === "string") S.me = o.me;
  } catch (e) {}
}
function save() {
  try { localStorage.setItem("rcp-setup", JSON.stringify({ role: S.role, style: S.style, me: S.me })); } catch (e) {}
}
function $(id) { return document.getElementById(id); }
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

/* ---------- rendering ---------- */
function renderSetup() {
  var r = $("role"); r.innerHTML = ROLES.map(function (x) { return '<option>' + x + '</option>'; }).join("");
  r.value = S.role;
  var s = $("style"); s.innerHTML = Object.keys(STYLES).map(function (k) { return '<option value="' + k + '">' + STYLES[k] + '</option>'; }).join("");
  s.value = S.style;
  $("me").value = S.me;
  renderMeBtn();
  $("champs").innerHTML = Object.keys(CH).sort().map(function (n) { return '<option value="' + esc(n) + '">'; }).join("");
  renderLane();
}
function renderLane() {
  var l = $("lane");
  l.innerHTML = S.en.map(function (e, i) { return '<option value="' + i + '">' + ROLES[i] + (e.name ? " - " + esc(e.name) : "") + '</option>'; }).join("");
  l.value = String(S.lane);
}
function renderSlots() {
  var box = $("slots"); box.innerHTML = "";
  S.en.forEach(function (e, i) {
    var w = document.createElement("div"); w.className = "slotwrap";
    var chips = Object.keys(TAGS).map(function (k) { return '<button type="button" class="chip" data-k="' + k + '" aria-pressed="false">' + TAGS[k] + '</button>'; }).join("");
    w.innerHTML = '<div class="slot"><button type="button" class="pickbtn" aria-label="Choose ' + ROLES[i] + ' enemy"></button>' +
      '<div class="who"><span class="role">' + ROLES[i] + '</span><input id="en' + i + '" list="champs" autocomplete="off" aria-label="' + ROLES[i] + ' enemy champion" placeholder="Champion"></div>' +
      '<select id="dm' + i + '" aria-label="' + ROLES[i] + ' damage type">' + Object.keys(DMG).map(function (k) { return '<option value="' + k + '">' + DMG[k] + '</option>'; }).join("") + '</select>' +
      '<div class="chips">' + chips + '</div></div>';
    box.appendChild(w);
    var inp = w.querySelector("input"), sel = w.querySelector("select");
    inp.value = e.name; sel.value = e.d;
    w.querySelector(".pickbtn").addEventListener("click", function () { openPicker(i); });
    inp.addEventListener("input", function () {
      var v = inp.value.trim();
      if (CH[v]) { S.en[i] = fromName(v); sync(i); }
      else { S.en[i].name = v; renderLane(); update(); }
    });
    sel.addEventListener("change", function () { S.en[i].d = sel.value; update(); });
    w.querySelectorAll(".chip").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-k"), idx = S.en[i].t.indexOf(k);
        if (idx > -1) S.en[i].t.splice(idx, 1); else S.en[i].t.push(k);
        sync(i);
      });
    });
    sync(i, true);
  });
}
function sync(i, quiet) {
  var w = $("slots").children[i], e = S.en[i];
  w.querySelector("select").value = e.d;
  w.querySelector("input").value = e.name;
  var pb = w.querySelector(".pickbtn"); pb.innerHTML = ""; pb.appendChild(avatar(e.name));
  w.querySelectorAll(".chip").forEach(function (b) { b.setAttribute("aria-pressed", e.t.indexOf(b.getAttribute("data-k")) > -1 ? "true" : "false"); });
  if (!quiet) { renderLane(); update(); }
}

function renderRead() {
  var A = analyze();
  var ap = 100 - A.adPct;
  var h = '<div class="bar" role="img" aria-label="Enemy damage split: ' + A.adPct + ' percent physical, ' + ap + ' percent magic">' +
    (A.adPct ? '<span class="ad" style="flex:' + A.adPct + '">' + A.adPct + '% physical</span>' : '') +
    (ap ? '<span class="ap" style="flex:' + ap + '">' + ap + '% magic</span>' : '') + '</div>';
  var stat = function (n, l, hot) { return '<div class="stat' + (hot ? ' hot' : '') + '"><b>' + n + '</b><span>' + l + '</span></div>'; };
  h += '<div class="stats">' + stat(A.C, "Hard CC", A.C >= 3) + stat(A.B, "Burst", A.B >= 2) + stat(A.T, "Frontline", A.T >= 2) + stat(A.K, "Auto-attack carries", A.K >= 2) + stat(A.H, "Sustain", A.H >= 1) + stat(A.R, "Poke", A.R >= 2) + '</div>';
  h += '<p class="note">Damage is weighted toward carries, since supports and tanks deal less. Highlighted figures mark the threats that change your build.</p>';
  $("read").innerHTML = h;
  var team = document.createElement("div"); team.className = "team";
  S.en.forEach(function (e, i) {
    var it = document.createElement("div"); it.className = "tm";
    it.appendChild(avatar(e.name));
    var c = document.createElement("span"); c.textContent = e.name || ROLES[i]; it.appendChild(c);
    team.appendChild(it);
  });
  $("read").insertBefore(team, $("read").firstChild);
  return A;
}

function li(n, name, why, tag) {
  return '<li><span class="n">' + n + '</span><div><div class="nm">' + esc(name) + (tag ? '<span class="tag">' + tag + '</span>' : '') + '</div><div class="why">' + esc(why) + '</div></div></li>';
}
var TABS = ["Start", "First back", "Build order", "After they build"];
function renderPlan(A) {
  var tb = $("tabs");
  tb.innerHTML = TABS.map(function (t, i) { return '<button class="tab" type="button" role="tab" aria-selected="' + (S.tab === i) + '" data-i="' + i + '">' + t + '</button>'; }).join("");
  tb.querySelectorAll(".tab").forEach(function (b) { b.addEventListener("click", function () { S.tab = +b.getAttribute("data-i"); renderPlan(A); }); });
  var p = $("plan"), h = "";
  if (S.tab === 0) {
    var lane = S.en[S.lane];
    h += '<p class="note">Your first purchase, against ' + (lane && lane.name ? esc(lane.name) : "your lane opponent") + '.</p><ul class="items">';
    startItems(A).forEach(function (x, i) { h += li(i + 1, x[0], x[1]); });
    h += '</ul>';
  } else if (S.tab === 1) {
    h += '<p class="note">Your first back, around 1100 to 1400 gold. Buy components that build into your core.</p><ul class="items">';
    firstBack(A).forEach(function (x, i) { h += li(i + 1, x[0], x[1]); });
    h += '</ul>';
  } else if (S.tab === 2) {
    var seq = build(A);
    h += '<p class="note">Buy in this order. Counter items appear only when the enemy team triggers them.</p><ul class="items">';
    seq.forEach(function (x, i) { h += li(i + 1, x.n, x.y, x.tag); });
    h += '</ul><div class="sub">How to play it</div><ul class="tips">' + tips(A).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ul>';
  } else {
    h += '<p class="note">After enemy items appear, tick what you see.</p><div class="chips" id="rx">' +
      REACT.map(function (r) { return '<button type="button" class="chip" data-k="' + r[0] + '" aria-pressed="' + (!!S.react[r[0]]) + '">' + r[1] + '</button>'; }).join("") + '</div>';
    var rs = reactions();
    if (rs.length) {
      h += '<ul class="items">'; rs.forEach(function (x, i) { h += li(i + 1, x[1], x[0] + ". " + x[2]); }); h += '</ul>';
    } else {
      h += '<p class="note">Nothing ticked. Keep to your build order until you see their first finished items.</p>';
    }
  }
  p.innerHTML = h;
  var rx = $("rx");
  if (rx) rx.querySelectorAll(".chip").forEach(function (b) {
    b.addEventListener("click", function () { var k = b.getAttribute("data-k"); S.react[k] = !S.react[k]; renderPlan(A); });
  });
}
function update() { var A = renderRead(); renderPlan(A); renderMe(); }

function avatar(name) {
  var s = document.createElement("span"); s.className = "av";
  var hue = 0; for (var i = 0; i < name.length; i++) hue = (hue * 31 + name.charCodeAt(i)) % 360;
  s.style.setProperty("--h", hue);
  var words = name.replace(/[^A-Za-z ]/g, " ").trim().split(/\s+/);
  var b = document.createElement("b");
  b.textContent = name ? (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase() : "?";
  s.appendChild(b);
  if (name && CH[name]) {
    var im = new Image(); im.alt = ""; im.className = "ic"; im.loading = "lazy";
    im.addEventListener("error", function () { RCP_FAILS.push(name); im.remove(); });
    im.src = "https://ddragon.leagueoflegends.com/cdn/" + DD + "/img/champion/" + ddId(name) + ".png";
    s.appendChild(im);
  }
  return s;
}
function renderMeBtn() { var b = $("mepick"); b.innerHTML = ""; b.appendChild(avatar(S.me)); }
function renderMe() {
  var h = $("mehead"); h.innerHTML = "";
  h.appendChild(avatar(S.me));
  var d = document.createElement("div");
  var t = document.createElement("div"); t.className = "nm"; t.style.fontWeight = "600"; t.textContent = (S.me || "Your champion") + " - " + S.role;
  var u = document.createElement("div"); u.className = "note"; u.textContent = STYLES[S.style];
  d.appendChild(t); d.appendChild(u); h.appendChild(d);
}
var pkTarget = null;
function openPicker(t) {
  pkTarget = t; $("pks").value = ""; fillPicker(""); $("picker").hidden = false;
  if (window.matchMedia && matchMedia("(pointer:fine)").matches) $("pks").focus();
}
function closePicker() { $("picker").hidden = true; pkTarget = null; }
function fillPicker(q) {
  var g = $("pkg"); g.innerHTML = "";
  var names = Object.keys(CH).sort().filter(function (n) { return n.toLowerCase().indexOf(q.toLowerCase()) > -1; });
  if (!names.length) { g.textContent = "No champion found. Type the name in the field instead."; return; }
  names.forEach(function (n) {
    var b = document.createElement("button"); b.type = "button"; b.className = "pk-item"; b.setAttribute("aria-label", n);
    b.appendChild(avatar(n));
    var c = document.createElement("span"); c.textContent = n; b.appendChild(c);
    b.addEventListener("click", function () { choose(n); });
    g.appendChild(b);
  });
}
function choose(n) {
  var t = pkTarget;
  closePicker();
  if (t === -1) { S.me = n; $("me").value = n; save(); renderMeBtn(); renderMe(); }
  else if (t !== null) { S.en[t] = fromName(n); sync(t); }
}

/* ---------- roulette view ---------- */
function renderRoll() {
  var r = rollData($("froll").value);
  var a = r.arch;
  var out = $("rollout"); out.innerHTML = "";
  var head = document.createElement("div"); head.className = "rollhead";
  head.appendChild(avatar("Cho'Gath"));
  var hd = document.createElement("div");
  var t1 = document.createElement("div"); t1.style.fontWeight = "600"; t1.textContent = a.n + " - " + r.role;
  var t2 = document.createElement("div"); t2.className = "note"; t2.textContent = a.d;
  hd.appendChild(t1); hd.appendChild(t2); head.appendChild(hd); out.appendChild(head);
  var kv = function (l, v) {
    var row = document.createElement("div"); row.className = "kv";
    var s = document.createElement("span"); s.textContent = l;
    var b = document.createElement("b"); b.textContent = v;
    row.appendChild(s); row.appendChild(b); out.appendChild(row);
  };
  kv("Summoners", r.summoners[0] + " and " + r.summoners[1]);
  kv("Runes", r.key + " (" + r.keyTree + "), with " + r.tree2 + " as your second tree");
  kv("Start", r.start);
  kv("Skill order", r.skill + ". Take Feast at 6, 11 and 16.");
  kv("Boots", a.b);
  kv("House rule", r.rule);
  var h = '<div class="sub">Items, in order</div><ul class="items">';
  a.it.forEach(function (x, i) { h += li(i + 1, x, "", ""); });
  h += "</ul>";
  var d = document.createElement("div"); d.innerHTML = h; out.appendChild(d);
}

/* ---------- diagnostics: add ?debug to the address to see them ---------- */
function refreshDebug() {
  var p = $("dbg"); if (!p) return;
  var unknown = S.en.map(function (e) { return e.name; }).filter(function (n) { return n && !CH[n]; });
  p.textContent = JSON.stringify({
    version: APP_VERSION, dataDragonPatch: DD, champions: Object.keys(CH).length, role: S.role, style: S.style,
    unknownEnemyNames: unknown, live: { auto: LIVE.on, helper: LIVE.base === null ? "not found" : (LIVE.base || "same address"), gameKey: LIVE.applied }, iconLoadFailures: RCP_FAILS.length, failedIcons: RCP_FAILS.slice(0, 20),
    serviceWorker: (navigator.serviceWorker && navigator.serviceWorker.controller) ? "active" : "none"
  }, null, 2);
}
function initDebug() {
  if (!/[?&]debug\b/.test(location.search)) return;
  var p = document.createElement("pre"); p.id = "dbg"; p.className = "dbg"; document.body.appendChild(p);
  refreshDebug(); setInterval(refreshDebug, 3000);
}

/* ---------- live game ---------- */
var LIVE = { on: true, base: null, parsed: null, applied: "", misses: 0, timer: null, fallback: "http://localhost:3333/" };
try { if (localStorage.getItem("rcp-live") === "off") LIVE.on = false; } catch (e) {}
// Developer switches: ?livems=500 polls faster, ?helper=http://192.168.1.5:3333 points a hosted page at a helper elsewhere.
(function () {
  var m = /[?&]livems=(\d{2,5})/.exec(location.search); LIVE.fast = m ? +m[1] : 0;
  var h = /[?&]helper=([^&]+)/.exec(location.search);
  if (h) { try { var u = decodeURIComponent(h[1]); if (/^https?:\/\//.test(u)) LIVE.fallback = u.replace(/\/?$/, "/"); } catch (e) {} }
})();

function liveSay(kind, state, msg) {
  $("livedot").className = "dot" + (kind ? " " + kind : "");
  $("livestate").textContent = state;
  $("livemsg").textContent = msg;
}
function liveGet(base) {
  return fetch(base + "api/live", { cache: "no-store" }).then(function (r) {
    if (!r.ok) throw new Error("status " + r.status);
    return r.json();
  });
}
// The page can be served by the helper (same address) or hosted elsewhere, in which case it asks the helper on this PC.
function liveFetch() {
  var order = LIVE.base !== null ? [LIVE.base] : ["", LIVE.fallback];
  var i = 0;
  function next() {
    return liveGet(order[i]).then(function (d) { LIVE.base = order[i]; return d; }, function (e) {
      i++; if (i < order.length) return next();
      LIVE.base = null; throw e;
    });
  }
  return next();
}
function liveApply(p) {
  S.en = p.enemies.map(function (e) { return e ? fromName(e.name) : { name: "", d: "M", t: [] }; });
  if (p.me.name) S.me = p.me.name;
  if (p.role) { S.role = p.role; S.lane = Math.max(0, ROLES.indexOf(p.role)); }
  if (S.me === "Cho'Gath" && !isCho()) S.style = "chotank";
  S.react = {};
  LIVE.applied = p.key;
  save(); renderSetup(); renderSlots(); update();
  $("exnote").hidden = true;
}
function liveStatus(p) {
  var newOnes = p.enemies.filter(function (e) { return e && !e.known; }).map(function (e) { return e.name; });
  var who = p.me.name + (p.role ? " (" + p.role + ")" : "");
  var msg = (LIVE.applied === p.key ? "Filled in from your game. You are " + who + "." : "Game found. You are " + who + ". Tap Fill in now to load the enemy team.");
  if (newOnes.length) msg += " " + newOnes.join(", ") + (newOnes.length === 1 ? " is" : " are") + " new to the planner, so set the damage type and tags by hand.";
  if (isCho() && S.me !== "Cho'Gath") msg += " Your champion type is still set to Cho'Gath. Change it if you are playing something else.";
  liveSay("on", "Game found", msg);
}
function livePoll() {
  clearTimeout(LIVE.timer);
  var delay = LIVE.fast || 8000;
  liveFetch().then(function (d) {
    $("livedl").hidden = true;
    if (!d.ok) {
      LIVE.parsed = null; $("livenow").hidden = true;
      if (++LIVE.misses >= 3) LIVE.applied = "";
      liveSay("wait", "Waiting for a game", "Connected to the helper. Start a game and the enemy team fills in at the loading screen.");
      return;
    }
    var p = liveParse(d);
    if (p.state === "none") { liveSay("wait", "Waiting for a game", "The game is open but has no players yet."); return; }
    if (p.state === "unknown") { LIVE.parsed = null; $("livenow").hidden = true; liveSay("wait", "Game found", "I cannot tell which team is yours. Are you spectating? Enter the enemy team by hand."); return; }
    LIVE.misses = 0; LIVE.parsed = p; delay = LIVE.fast || 5000;
    if (LIVE.on && LIVE.applied !== p.key) liveApply(p);
    $("livenow").hidden = false;
    liveStatus(p);
  }).catch(function () {
    LIVE.parsed = null; $("livenow").hidden = true;
    $("livedl").hidden = false;
    liveSay("", "Helper not found", "To fill in the enemy team from your game, download the helper, run it, and this page opens. Nothing to install first.");
  }).then(function () {
    if (!document.hidden) LIVE.timer = setTimeout(livePoll, delay);
  });
}
/* ---------- install as an app ---------- */
var INSTALL = null;
function initInstall() {
  var btn = $("installbtn");
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); INSTALL = e; btn.hidden = false; });
  window.addEventListener("appinstalled", function () { INSTALL = null; btn.hidden = true; });
  btn.addEventListener("click", function () {
    if (!INSTALL) return;
    var ev = INSTALL; INSTALL = null; btn.hidden = true;
    ev.prompt();
  });
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !navigator.standalone;
  $("iosnote").hidden = !ios;
}

function initLive() {
  $("liveauto").checked = LIVE.on;
  $("liveauto").addEventListener("change", function () {
    LIVE.on = $("liveauto").checked;
    try { localStorage.setItem("rcp-live", LIVE.on ? "on" : "off"); } catch (e) {}
    if (LIVE.on) livePoll();
  });
  $("livenow").addEventListener("click", function () { if (LIVE.parsed) { liveApply(LIVE.parsed); liveStatus(LIVE.parsed); } });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) livePoll(); else clearTimeout(LIVE.timer); });
  livePoll();
}

/* ---------- wiring ---------- */
load();
renderSetup();
renderSlots();
$("role").addEventListener("change", function () {
  S.role = $("role").value; S.lane = Math.max(0, ROLES.indexOf(S.role)); renderLane(); save(); update();
});
$("style").addEventListener("change", function () { S.style = $("style").value; save(); update(); });
$("me").addEventListener("input", function () { S.me = $("me").value.trim(); save(); renderMeBtn(); renderMe(); });
$("mepick").addEventListener("click", function () { openPicker(-1); });
$("pks").addEventListener("input", function () { fillPicker($("pks").value); });
$("pkx").addEventListener("click", closePicker);
$("picker").addEventListener("click", function (e) { if (e.target === $("picker")) closePicker(); });
document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("picker").hidden) closePicker(); });
$("lane").addEventListener("change", function () { S.lane = +$("lane").value; update(); });
S.lane = Math.max(0, ROLES.indexOf(S.role));
renderLane();
update();
$("froll").innerHTML = '<option value="Any">Any role (surprise me)</option>' + ROLES.map(function (x) { return '<option>' + x + '</option>'; }).join("");
$("roll").addEventListener("click", renderRoll);
renderRoll();

$("ver").textContent = "Version " + APP_VERSION + ", icons from patch " + DD;
initDebug();
initInstall();
initLive();
if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
  window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
}
