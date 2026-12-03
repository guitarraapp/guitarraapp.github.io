// Solfeo · Guitarra — service worker v3.0.0
// La página (HTML) se pide primero a la red, para tener siempre la última versión; sin conexión, la guardada.
// Sonidos e iconos: primero la copia guardada. Solo toca cachés con prefijo "solfeo-" y solo su carpeta.
const CACHE='solfeo-3.0.0';
const FILES=['./','./index.html','./manifest.json','./icon.svg','./icon-192.png','./icon-512.png','./sonidos/nylon.wav','./sonidos/nylon.json','./sonidos/LICENCIA.txt'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(FILES.map(u=>c.add(new Request(u,{cache:'reload'}))))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('solfeo-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);if(u.origin!==location.origin||!r.url.startsWith(self.registration.scope))return;
  const page=r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('.html');
  if(page){e.respondWith(fetch(r,{cache:'no-store'}).then(x=>{if(x.ok){const c=x.clone();caches.open(CACHE).then(ch=>ch.put(r,c));}return x;})
    .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('./index.html'))));return;}
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(m=>m||fetch(r).then(x=>{if(x.ok){const c=x.clone();caches.open(CACHE).then(ch=>ch.put(r,c));}return x;})));
});
