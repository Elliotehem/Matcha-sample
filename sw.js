// Service worker: caches the app so it opens instantly and works OFFLINE
// (important for a POS if the shop's Wi-Fi drops).
// Bump VERSION whenever you deploy changes so phones fetch the new files.
const VERSION = "midori-v1";
const FILES = [
  "./", "index.html", "pos.html", "manifest.webmanifest",
  "assets/style.css", "assets/pos.css", "assets/menu.js", "assets/site.js", "assets/pos.js",
  "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png",
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))));
  self.clients.claim();
});
// Network first (get latest when online), fall back to cache when offline
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request)
      .then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
