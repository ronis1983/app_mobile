const CACHE = "ra-mobile-104";
const FILES = ["./", "index.html", "style.css", "app.js", "logo.png", "icon-192.png", "icon-512.png", "icon-maskable-192.png", "icon-maskable-512.png", "manifest.webmanifest", "fonts/Heebo-Regular.ttf", "fonts/Rubik-Regular.ttf", "fonts/FrankRuhlLibre-Regular.ttf", "fonts/DavidLibre-Regular.ttf", "fonts/AmaticSC-Bold.ttf", "fonts/Karantina-Bold.ttf", "fonts/GveretLevin-Regular.ttf", "fonts/PlaypenSansHebrew-Regular.ttf", "textures/t01.png", "textures/t02.png", "textures/t09.png", "textures/t11.png", "textures/t12.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  // ׳³ֳ—׳³ֲ׳³ג„¢׳³ג€ ׳³ֲ׳³ג€׳³ֲ¨׳³ֲ©׳³ֳ— (׳³ג€˜׳³ֲ׳³ג„¢ ׳³ֲ׳³ֻ׳³ֲ׳³ג€¢׳³ֲ ׳³ֲ©׳³ֲ ׳³ג€׳³ג€׳³ג‚×׳³ג€׳³ג‚×׳³ֲ), ׳³ג€¢׳³ֲ׳³ג€׳³ֲ׳³ֻ׳³ֲ׳³ג€¢׳³ֲ ׳³ֲ¨׳³ֲ§ ׳³ג€÷׳³ֲ©׳³ֲ׳³ג„¢׳³ֲ ׳³ג€”׳³ג„¢׳³ג€˜׳³ג€¢׳³ֲ¨
  e.respondWith(fetch(e.request, { cache: "no-store" }).catch(() => caches.match(e.request)));
});
