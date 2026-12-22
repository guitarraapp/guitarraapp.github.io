// Service worker de Partituras. Solo toca sus propias cachés (prefijo + carpeta).
const VER = "11.27.0"; // debe coincidir con APP_VERSION de js/util.js
const SCOPE_KEY = new URL(self.registration.scope).pathname.replace(/[^a-z0-9]+/gi, "_");
const PREFIX = `partituras-app-${SCOPE_KEY}-`;
const CACHE = PREFIX + VER;
const INBOX = PREFIX + "bandeja";
const SOUNDS = PREFIX + "sonidos"; // fase 11.2: sonidos del acompañamiento (carpeta «sonidos» de la misma web; no se borran al actualizar) // fase 8: lo que llega con «Compartir» (WhatsApp…) hasta que la app lo recoge
const CORE = [
  "./", "index.html", "manifest.webmanifest", "css/app.css",
  "js/theme.js", "js/checks.js", "js/tags.js", "js/app.js", "js/util.js", "js/db.js", "js/pdfjs.js", "js/model.js", "js/chords.js", "js/objects.js", "js/clips.js",
  "js/editor.js", "js/exportpdf.js", "js/backup.js", "js/ideas.js", "js/help.js", "js/helpzones.js",
  "js/images.js", "js/thumbs.js", "js/split.js", "js/organizer.js", "js/vector.js", "js/tools3.js", "js/practice.js", "js/music.js", "js/tools4.js", "js/tempo.js", "js/drive.js", "js/bridgecode.js", "js/ai.js", "js/songbooks.js", "js/photo.js", "js/video.js", "js/micworklet.js", "js/backing.js", "js/styles.js", "js/mystyles.js", "js/soundhelp.js", "js/transpose.js", "js/capo.js", "js/notes.js", "js/notesedit.js", "js/notesplay.js",
  "vendor/pdf-lib.min.js", "vendor/pdfjs/pdf.min.js", "vendor/pdfjs/pdf.worker.min.js", "vendor/vexflow/vexflow-bravura.js",
  "icons/icon-192.png", "icons/icon-512.png",
  // 11.27: fuentes y wasm de pdf.js también desde el principio. Antes se guardaban la primera vez que hacían falta
  // y se perdían con cada actualización: sin conexión, algunos PDF podían verse con letras raras o sin imágenes.
  "vendor/pdfjs/standard_fonts/FoxitDingbats.pfb", "vendor/pdfjs/standard_fonts/FoxitFixed.pfb", "vendor/pdfjs/standard_fonts/FoxitFixedBold.pfb", "vendor/pdfjs/standard_fonts/FoxitFixedBoldItalic.pfb", "vendor/pdfjs/standard_fonts/FoxitFixedItalic.pfb", "vendor/pdfjs/standard_fonts/FoxitSerif.pfb", "vendor/pdfjs/standard_fonts/FoxitSerifBold.pfb", "vendor/pdfjs/standard_fonts/FoxitSerifBoldItalic.pfb", "vendor/pdfjs/standard_fonts/FoxitSerifItalic.pfb", "vendor/pdfjs/standard_fonts/FoxitSymbol.pfb", "vendor/pdfjs/standard_fonts/LiberationSans-Bold.ttf", "vendor/pdfjs/standard_fonts/LiberationSans-BoldItalic.ttf", "vendor/pdfjs/standard_fonts/LiberationSans-Italic.ttf", "vendor/pdfjs/standard_fonts/LiberationSans-Regular.ttf",
  "vendor/pdfjs/wasm/jbig2.wasm", "vendor/pdfjs/wasm/openjpeg.wasm", "vendor/pdfjs/wasm/qcms_bg.wasm",
];

self.addEventListener("install", (e) => {
  // cache:"reload" = pedir cada archivo al servidor, sin pasar por la caché del navegador.
  // Sin esto, GitHub Pages (que deja cada archivo 10 min en esa caché) podía colar archivos
  // de la versión anterior en la nueva: versión antigua, botones sin funcionar, pegar que no pega…
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(CORE.map(async (u) => {
      const res = await fetch(new Request(u, { cache: "reload" }));
      if (!res.ok) throw new Error(`${u}: ${res.status}`);
      await c.put(u, res);
    }));
  })());
});
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE && k !== INBOX && k !== SOUNDS).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener("message", (e) => {
  if (e.data === "skipWaiting") self.skipWaiting();
  if (e.data === "version") e.source?.postMessage({ swVersion: VER });
});

// Seguridad: GitHub Pages no deja poner cabeceras, así que las pone el service worker.
// - La página recibe su política de contenido como cabecera (más fuerte que la del <meta>).
// - El «worker» de pdf.js NO hereda la política del <meta>: se la damos aquí, para que, aunque
//   un PDF malicioso aprovechara un fallo de pdf.js, no pudiera enviar nada fuera de este sitio.
const CSP_PAGE = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob: https://script.google.com https://*.googleusercontent.com; worker-src 'self' blob:; media-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'none'; frame-src 'none'; frame-ancestors 'self'";
const CSP_WORKER = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self' data: blob:; font-src 'self' data:; img-src 'self' data: blob:";
function secure(res, csp) {
  if (!res || res.type === "opaque" || !res.ok) return res;
  const h = new Headers(res.headers);
  h.set("Content-Security-Policy", csp);
  h.set("X-Content-Type-Options", "nosniff");
  h.set("Referrer-Policy", "no-referrer");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}
function wrapFor(req, url, res) {
  if (req.mode === "navigate" || /\/index\.html$/.test(url.pathname)) return secure(res, CSP_PAGE);
  if (/\/vendor\/pdfjs\/pdf\.worker\.min\.js$/.test(url.pathname)) return secure(res, CSP_WORKER);
  return res;
}

async function soundFetch(req, url) {
  const box = await caches.open(SOUNDS);
  if (url.pathname.endsWith(".json")) {
    try { const res = await fetch(req, { cache: "no-cache" }); if (res.ok) box.put(url.pathname, res.clone()); return res; }
    catch { return (await box.match(url.pathname)) || new Response("", { status: 504 }); }
  }
  const hit = await box.match(req); // con ?v=…: una versión nueva se vuelve a descargar
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok && /\.wav$/.test(url.pathname)) {
    // se quitan las versiones anteriores del mismo archivo
    for (const k of await box.keys()) if (new URL(k.url).pathname === url.pathname && k.url !== req.url) box.delete(k);
    box.put(req, res.clone());
  }
  return res;
}

// Fase 8: «Compartir → Partituras» desde otra app (Android). Los archivos se dejan en la bandeja
// y se abre la app, que los recoge, los comprueba y los borra de la bandeja.
async function receiveShare(req) {
  const scope = new URL(self.registration.scope).pathname;
  try {
    const fd = await req.formData();
    const files = fd.getAll("files").filter(f => f && typeof f === "object" && typeof f.arrayBuffer === "function").slice(0, 30);
    const box = await caches.open(INBOX);
    let n = 0;
    for (const f of files) {
      if (!f.size || f.size > 80 * 1048576) continue; // vacío o demasiado grande
      const name = String(f.name || "archivo").slice(0, 150);
      await box.put(`${scope}__bandeja__/${Date.now()}-${n++}`, new Response(f, { headers: { "Content-Type": f.type || "application/octet-stream", "X-Nombre": encodeURIComponent(name) } }));
    }
    return Response.redirect(`${scope}?compartido=${n}`, 303);
  } catch {
    return Response.redirect(`${scope}?compartido=error`, 303);
  }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method === "POST" && new URL(req.url).pathname === new URL("compartir", self.registration.scope).pathname) { e.respondWith(receiveShare(req)); return; }
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // fase 11.2: los sonidos están en la carpeta hermana «sonidos» de tu web. El índice se mira siempre que hay conexión;
  // los .wav (con su versión en la dirección) se guardan la primera vez y después se usan sin conexión
  const soundsPath = new URL("../sonidos/", self.registration.scope).pathname;
  if (url.origin === location.origin && url.pathname.startsWith(soundsPath)) { e.respondWith(soundFetch(req, url)); return; }
  if (url.origin !== location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return wrapFor(req, url, hit);
    try {
      const res = await fetch(req);
      // fuentes y wasm de pdf.js, y el manual (11.18), se guardan la primera vez que se usan
      if (res.ok && (url.pathname.includes("/vendor/") || url.pathname.includes("/manual/"))) cache.put(req, res.clone());
      return wrapFor(req, url, res);
    } catch (err) {
      if (req.mode === "navigate") { const idx = await cache.match("index.html"); if (idx) return secure(idx, CSP_PAGE); }
      throw err;
    }
  })());
});
