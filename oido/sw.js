/* Entrenador auditivo · service worker (v2.0.0). Guarda la app para usarla sin conexión.
   App: primero la red (siempre la última versión) y, sin conexión, la copia guardada.
   Sonidos: usa la biblioteca común «../sonidos/» de la web. El índice (sonidos.json) se mira
   cuando hay conexión; los .wav se guardan la primera vez y después se usan sin conexión.
   Solo atiende SU carpeta y esos sonidos, y solo borra SUS cachés (prefijo «oido-»). */
const P='oido-',V=P+'v2-0-0',SND=P+'sonidos';
const BASE=new URL('./',self.location).href,SBASE=new URL('../sonidos/',self.location).href;
const SHELL=['./','index.html','manifest.webmanifest','icons/icon.svg','icons/icon-192.png','icons/icon-512.png'];
const SOUNDS=['sonidos.json','nylon.wav','piano.wav'].map(f=>SBASE+f);
self.addEventListener('install',e=>{e.waitUntil(Promise.all([
 caches.open(V).then(c=>Promise.allSettled(SHELL.map(u=>c.add(new Request(u,{cache:'reload'}))))),
 caches.open(SND).then(c=>Promise.allSettled(SOUNDS.map(async u=>{if(!(await c.match(u,{ignoreSearch:true})))await c.add(u)})))]).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(P)&&x!==V&&x!==SND).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 if(r.url.startsWith(SBASE)){const isJson=/sonidos\.json/.test(r.url);
  e.respondWith(isJson?fetch(r).then(x=>{if(x.ok){const c=x.clone();caches.open(SND).then(ch=>ch.put(SBASE+'sonidos.json',c))}return x}).catch(()=>caches.match(SBASE+'sonidos.json',{cacheName:SND}))
   :caches.match(r,{cacheName:SND,ignoreSearch:true}).then(h=>h||fetch(r).then(x=>{if(x.ok){const c=x.clone();caches.open(SND).then(ch=>ch.put(r.url.split('?')[0],c))}return x})));return}
 if(!r.url.startsWith(BASE))return;
 e.respondWith(fetch(r).then(x=>{if(x.ok&&x.type==='basic'){const c=x.clone();caches.open(V).then(ch=>ch.put(r,c))}return x})
  .catch(()=>caches.match(r,{cacheName:V,ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('index.html',{cacheName:V}):Response.error()))));
});
