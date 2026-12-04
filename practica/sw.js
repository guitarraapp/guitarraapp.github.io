// Service worker del Gimnasio de guitarra: solo su carpeta y solo cachés con prefijo «gimnasio-»
const VER = "6.4.0"; // debe coincidir con APP_VERSION de js/util.js
const CACHE = "gimnasio-" + VER;
const CORE = ["./", "index.html", "manifest.webmanifest", "css/app.css", "icons/icon-192.png", "icons/icon-512.png",
  "js/app.js", "js/util.js", "js/db.js", "js/audio.js", "js/exercises.js", "js/render.js", "js/player.js", "js/warmup.js", "js/progress.js", "js/more.js", "js/chords.js", "js/minute.js", "js/routine.js", "js/drive.js", "js/bridgecode.js", "js/helpzones.js"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE))); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("gimnasio-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("message", (e) => { if (e.data === "skip") self.skipWaiting(); });
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || !url.pathname.includes("/practica/")) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(res => {
    if (res.ok && url.pathname.includes("/manual/")) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); }
    return res;
  })));
});
