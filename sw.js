const CACHE = "ra-mobile-35";
const FILES = ["./", "index.html", "style.css", "app.js", "logo.png", "icon-192.png", "icon-512.png", "icon-maskable-192.png", "icon-maskable-512.png", "manifest.webmanifest"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  // ׳×׳׳™׳“ ׳׳”׳¨׳©׳× (׳‘׳׳™ ׳׳˜׳׳•׳ ׳©׳ ׳”׳“׳₪׳“׳₪׳), ׳•׳׳”׳׳˜׳׳•׳ ׳¨׳§ ׳›׳©׳׳™׳ ׳—׳™׳‘׳•׳¨
  e.respondWith(fetch(e.request, { cache: "no-store" }).catch(() => caches.match(e.request)));
});
