// Imágenes de pantalla para los recortes de partitura (el PDF exportado los usa en vectorial)
import { getPdfDoc } from "./pdfjs.js";

// 11.27: las peticiones van de una en una. Antes se pedían a la vez las de todas las hojas;
// con recortes en 3 hojas o más, la hoja 3 echaba de la caché a la 1 antes de usarla
// y los recortes de la hoja 1 (líneas movidas con «Zona») no aparecían.
const MAX_PX = 12e6;          // tope de píxeles de la hoja en memoria (los móviles limitan el tamaño de los lienzos)
const urlCache = new Map();   // clave -> Promise<objectURL>
let pageMem = null;           // { k: "pdfId:index", c: canvas, K } — solo la última hoja
let queue = Promise.resolve();

function key(o) { return `${o.src.pdfId}:${o.src.index}:${o.sx.toFixed(2)}:${o.sy.toFixed(2)}:${o.sw.toFixed(2)}:${o.sh.toFixed(2)}`; }

async function pageCanvas(pdfId, index) {
  const k = `${pdfId}:${index}`;
  if (pageMem?.k === k) return pageMem;
  if (pageMem) { pageMem.c.width = pageMem.c.height = 0; pageMem = null; }
  const doc = await getPdfDoc(pdfId);
  const page = await doc.getPage(index + 1);
  const vp1 = page.getViewport({ scale: 1 });
  const K = Math.max(1, Math.min(4, Math.sqrt(MAX_PX / (vp1.width * vp1.height)))); // 4 px por punto si cabe
  const vp = page.getViewport({ scale: K });
  const c = document.createElement("canvas");
  c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
  await page.render({ canvas: c, canvasContext: ctx, viewport: vp }).promise;
  pageMem = { k, c, K };
  return pageMem;
}

async function makeUrl(o) {
  const { c: page, K } = await pageCanvas(o.src.pdfId, o.src.index);
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(o.sw * K)); c.height = Math.max(1, Math.round(o.sh * K));
  c.getContext("2d").drawImage(page, o.sx * K, o.sy * K, o.sw * K, o.sh * K, 0, 0, c.width, c.height);
  const blob = await new Promise(res => c.toBlob(res, "image/png"));
  c.width = c.height = 0;
  if (!blob) throw new Error("No se pudo preparar el recorte.");
  return URL.createObjectURL(blob);
}

export function clipUrl(o) {
  const k = key(o);
  if (!urlCache.has(k)) {
    const run = () => makeUrl(o).catch(() => { pageMem = null; return makeUrl(o); }); // un reintento
    const p = queue.then(run, run);
    queue = p.catch(() => {});
    urlCache.set(k, p);
    p.catch(() => urlCache.delete(k));
  }
  return urlCache.get(k);
}
// Para las pruebas y al cambiar de pieza: libera la hoja en memoria
export function freeClipPage() { queue = queue.then(() => { if (pageMem) { pageMem.c.width = pageMem.c.height = 0; pageMem = null; } }); }
