/* Mi guitarra (home) · service worker v3.2.1. Guarda la portada para abrirla sin conexión.
   Primero la red (siempre la última versión) y, sin conexión, la copia guardada.
   Solo atiende archivos de SU carpeta (/home/) y solo borra SUS cachés (prefijo «home-»).
   Nunca intercepta las demás apps: cada una tiene su propio service worker. */
const P='home-',V=P+'v3-2-1';
const BASE=new URL('./',self.location).href;
const SHELL=['./','index.html','manifest.webmanifest','icons/icon.svg','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.allSettled(SHELL.map(u=>c.add(new Request(u,{cache:'reload'}))))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(P)&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;
 if(r.method!=='GET'||!r.url.startsWith(BASE))return;
 e.respondWith(fetch(r).then(x=>{if(x.ok&&x.type==='basic'){const c=x.clone();caches.open(V).then(ch=>ch.put(r,c))}return x})
  .catch(()=>caches.match(r,{cacheName:V,ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('index.html',{cacheName:V}):Response.error()))));
});
