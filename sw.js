const CACHE = "ra-mobile-72";
const FILES = ["./", "index.html", "style.css", "app.js", "logo.png", "icon-192.png", "icon-512.png", "icon-maskable-192.png", "icon-maskable-512.png", "manifest.webmanifest", "fonts/Heebo-Regular.ttf", "fonts/Rubik-Regular.ttf", "fonts/FrankRuhlLibre-Regular.ttf", "fonts/DavidLibre-Regular.ttf", "fonts/AmaticSC-Bold.ttf", "fonts/Karantina-Bold.ttf", "textures/t01.png", "textures/t02.png", "textures/t03.png", "textures/t04.png", "textures/t05.png", "textures/t06.png", "textures/t07.png", "textures/t08.png", "textures/t09.png", "textures/t10.png", "textures/t11.png", "textures/t12.png", "textures/t13.png", "textures/t14.png"];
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
