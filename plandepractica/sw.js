/* Plan de práctica · service worker (v2.0.0). Guarda la app para usarla sin conexión.
   Primero la red (siempre la última versión) y, sin conexión, la copia guardada.
   Solo atiende archivos de SU carpeta y solo borra SUS cachés (prefijo «planpractica-»).
   No toca las peticiones al puente de Drive (son POST a otro dominio). */
const P='planpractica-',V=P+'v2-0-0';
const BASE=new URL('./',self.location).href;
const SHELL=['./','index.html','manifest.json','icon-192.png','icon-512.png','icon-512-maskable.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.allSettled(SHELL.map(u=>c.add(new Request(u,{cache:'reload'}))))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(P)&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;
 if(r.method!=='GET'||new URL(r.url).origin!==location.origin||!r.url.startsWith(BASE))return;
 e.respondWith(fetch(r).then(x=>{if(x.ok&&x.type==='basic'){const c=x.clone();caches.open(V).then(ch=>ch.put(r,c))}return x})
  .catch(()=>caches.match(r,{cacheName:V,ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('index.html',{cacheName:V}):Response.error()))));
});
