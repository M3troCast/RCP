// Finds every item name the app can recommend, so the data checker can compare them with the live item list.

const GENERIC = new Set([
  "boots", "control ward", "health potion", "stealth ward", "support item", "your support item",
  "second health potion", "extra health potion", "gustwalker", "mosstomper", "scorchclaw",
  "keep your build", "burst through the shield first"
]);
const PROTECT = [["Jak'Sho, The Protean", "Jak'Sho The Protean"]];

function norm(s) {
  return s.replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim().toLowerCase();
}

function splitNames(str) {
  let s = String(str);
  PROTECT.forEach(([a, b]) => { s = s.split(a).join(b); });
  return s
    .replace(/\s*\(.*?\)\s*/g, " ")
    .split(/,\s*then\s+|,\s*|\s+or\s+|\s+and\s+|\s+then\s+|\s\+\s/)
    .map((x) => x.trim().replace(/^(a|an|the)\s+/i, ""))
    .map((x) => x.split("Jak'Sho The Protean").join("Jak'Sho, The Protean"))
    .filter(Boolean);
}

// Returns Map<name, Set<where>> for all non-generic item names the app can show.
function collectItemNames(ctx) {
  const found = new Map();
  const add = (str, where) => {
    splitNames(str).forEach((n) => {
      if (GENERIC.has(norm(n))) return;
      if (!found.has(n)) found.set(n, new Set());
      found.get(n).add(where);
    });
  };
  const flags = ["C", "H", "B", "T", "K", "S", "V", "R"];
  const mk = (ad, n) => { const A = { n: 5, adPct: ad }; flags.forEach((f) => { A[f] = n; }); return A; };
  const As = [];
  [0, 50, 100].forEach((ad) => [0, 1, 3].forEach((n) => As.push(mk(ad, n))));

  Object.keys(ctx.BASE).forEach((s) => ctx.BASE[s].forEach((b) => add(b[0], "core items for " + s)));
  ctx.RULES.forEach((r) => As.forEach((A) => add(ctx.resolve(r.i, A), "counter rule for " + r.s.join("/"))));

  const allReact = {};
  ctx.REACT.forEach((r) => { allReact[r[0]] = true; });
  Object.keys(ctx.STYLES).forEach((st) => {
    ctx.ROLES.forEach((role) => {
      ctx.S.style = st; ctx.S.role = role; ctx.S.lane = 0; ctx.S.react = allReact;
      As.forEach((A) => {
        add(ctx.bootsFor(A)[0], "boots for " + st);
        ctx.firstBack(A).forEach((x) => add(x[0], "first back for " + st));
        ctx.startItems(A).forEach((x) => add(x[0], "starting items for " + role));
      });
      ctx.reactions().forEach((x) => add(x[1], "reaction for " + st));
    });
  });
  ctx.ARCH.forEach((a) => { a.it.forEach((i) => add(i, "roulette build " + a.n)); add(a.b, "roulette boots " + a.n); });
  return found;
}

module.exports = { collectItemNames, splitNames, norm, GENERIC };
