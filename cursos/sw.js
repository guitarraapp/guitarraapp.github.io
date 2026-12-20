/* Cursos de guitarra · service worker (v6.3.0). Guarda la app, los cursos y los sonidos para usarla sin conexión.
   Primero la red (siempre la última versión) y, sin conexión, la copia guardada.
   Solo atiende archivos de SU carpeta y solo borra SUS cachés (prefijo «cursos-»). */
const P='cursos-',V=P+'v6-3-0';
const BASE=new URL('./',self.location).href;
const SHELL=['./','index.html','style.css','app.js','lib/gen.js','lib/sonido.js','lib/partitura.js','lib/diagramas.js','lib/puente.js','cursos/c01-tecnica.json','cursos/c02-ritmo.json','cursos/c03-pieza.json','cursos/c09-armonia.json','cursos/c10-oido.json','lib/pentagrama.js','lib/oido.js','lib/quiz.js','lib/aprende.js','lib/rasgueo.js','lib/c04quiz.js','lib/c56quiz.js','lib/c711quiz.js','cursos/c07-bossa-bolero.json','cursos/c08-rock.json','cursos/c11-blues.json','cursos/c05-fingerstyle.json','cursos/c06-flamenco.json','canciones.js','cursos/c04-acompanar.json','lib/tablatura.js','lib/edlector.js','lib/editor/util.js','lib/editor/pdfjs.js','lib/editor/objects.js','lib/editor/vector.js','lib/editor/music.js','lib/editor/chords.js','lib/editor/db.js','lib/editor/model.js','vendor/pdfjs/pdf.min.js','vendor/pdfjs/pdf.worker.min.js','manifest.webmanifest','icons/icon.svg','icons/icon-192.png','icons/icon-512.png','media/ritmos.json','media/ritmos.wav','media/sonidos.json','media/nylon.wav'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.allSettled(SHELL.map(u=>c.add(new Request(u,{cache:'reload'}))))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(P)&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;
 if(r.method!=='GET'||new URL(r.url).origin!==location.origin||!r.url.startsWith(BASE))return;
 if(/\/media\//.test(r.url)){e.respondWith(caches.match(r,{cacheName:V,ignoreSearch:true}).then(h=>h||fetch(r).then(x=>{if(x.ok){const c=x.clone();caches.open(V).then(ch=>ch.put(r,c))}return x})));return}
 e.respondWith(fetch(r).then(x=>{if(x.ok&&x.type==='basic'){const c=x.clone();caches.open(V).then(ch=>ch.put(r,c))}return x})
  .catch(()=>caches.match(r,{cacheName:V,ignoreSearch:true}).then(m=>m||caches.match('index.html',{cacheName:V}))));
});
