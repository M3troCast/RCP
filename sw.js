var CACHE = "rift-counter-planner-v3";
var SHELL = ["./", "index.html", "styles.css", "js/data.js", "js/logic.js", "js/live.js", "js/app.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
/* Network first so updates arrive at once, cache as the offline fallback. Other sites (fonts, icons) are left to the browser. */
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  if (new URL(r.url).pathname.indexOf("/api/") > -1) return; // live game data must never come from the cache
  e.respondWith(fetch(r).then(function (res) {
    var cp = res.clone();
    caches.open(CACHE).then(function (c) { c.put(r, cp); });
    return res;
  }).catch(function () {
    return caches.match(r).then(function (h) { return h || caches.match("index.html"); });
  }));
});
