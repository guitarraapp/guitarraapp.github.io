// Service worker: guarda la app y sus sonidos para usarla sin conexión.
// Código (html, js, css): primero la red, para no mezclar versiones al actualizar; sin conexión, lo guardado.
// Sonidos, iconos y manual: primero lo guardado (no cambian).
// Solo toca sus propias cachés (prefijo «bateria-»), nunca las de otras apps del mismo dominio.
const VER = "1.1.1";
const CACHE = "bateria-" + VER;
const FILES = [
"./",
"index.html",
"manifest.webmanifest",
"css/app.css",
"js/app.js",
"js/audio.js",
"js/boot.js",
"js/db.js",
"js/edit.js",
"js/export.js",
"js/model.js",
"js/more.js",
"js/play.js",
"js/songs.js",
"js/state.js",
"js/styles.js",
"js/timer.js",
"js/util.js",
"vendor/lamejs.js",
"icons/icon-192.png",
"icons/icon-512.png",
"icons/icon-maskable-512.png",
"sounds/sonidos.bin",
"manual/Manual_Caja_de_ritmos.pdf"
];
self.addEventListener("install", (e) => {
  // si algún archivo falla no se rompe la instalación: se guardará la próxima vez que se pida
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(FILES.map(u => c.add(new Request(u, { cache: "reload" }))))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("bateria-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const STATIC = /\/(sounds|icons|manual|vendor)\//;
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || !u.pathname.startsWith(new URL("./", self.location).pathname)) return;
  if (STATIC.test(u.pathname)) {
    e.respondWith(caches.match(r, { cacheName: CACHE, ignoreSearch: true }).then(m => m || fetch(r).then(x => { if (x.ok) { const c = x.clone(); caches.open(CACHE).then(ch => ch.put(r, c)); } return x; })));
    return;
  }
  e.respondWith(fetch(r).then(x => { if (x.ok && x.type === "basic") { const c = x.clone(); caches.open(CACHE).then(ch => ch.put(r, c)); } return x; })
    .catch(() => caches.match(r, { cacheName: CACHE, ignoreSearch: true }).then(m => m || (r.mode === "navigate" ? caches.match("index.html", { cacheName: CACHE }) : Response.error()))));
});
