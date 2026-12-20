// Cursos de guitarra · lector de ARCHIVOS del editor de Partituras (.ptbak). Fase 4.
// Cursos NO abre la base de datos del editor ni ninguna otra que no sea la suya: solo lee el archivo
// que tú exportas desde el editor (menú de la pieza › archivo de la pieza, o la copia completa) y eliges aquí.
// La comprobación del archivo sigue a readBackupFile() de backup.js del editor 11.20.0, y las piezas pasan
// por sanitizePiece() de su model.js. El dibujo de las anotaciones usa objects.js, chords.js, vector.js,
// music.js, util.js y model.js del editor copiados TAL CUAL en lib/editor/ (db.js y pdfjs.js de esa
// carpeta son sustitutos que no abren nada).
import { renderObj, setClipResolver, setImageResolver } from "./editor/objects.js";
import { loadChordLibrary } from "./editor/chords.js";
import { boxesLayout } from "./editor/music.js";
import { sanitizePiece, sanitizeChordModel, pdfIdsOf, imgIdsOf } from "./editor/model.js";
import { num } from "./editor/util.js";

const MAGIC = "PTBAK1\n", MAXB = 300 * 1048576;
const dec = new TextDecoder();
function imgSignatureOk(b) {
  const h = (i) => b[i];
  return (h(0) === 0x89 && h(1) === 0x50 && h(2) === 0x4e && h(3) === 0x47) || (h(0) === 0xff && h(1) === 0xd8)
    || (h(0) === 0x47 && h(1) === 0x49 && h(2) === 0x46) || (h(0) === 0x52 && h(1) === 0x49 && h(2) === 0x46 && h(3) === 0x46 && h(8) === 0x57 && h(9) === 0x45);
}
/* Lee y comprueba un .ptbak; no escribe nada. Devuelve las piezas completas (con sus PDF e imágenes) */
export async function leerArchivo(file) {
  if (!file || !file.size) throw new Error("El archivo está vacío.");
  if (file.size > MAXB) throw new Error("El archivo es demasiado grande (más de 300 MB).");
  const buf = new Uint8Array(await file.arrayBuffer());
  if (dec.decode(buf.subarray(0, MAGIC.length)) !== MAGIC) throw new Error("No es un archivo del editor de Partituras (.ptbak).");
  const jsonLen = parseInt(dec.decode(buf.subarray(MAGIC.length, MAGIC.length + 12)), 10);
  const jsonStart = MAGIC.length + 13;
  if (!Number.isFinite(jsonLen) || jsonLen <= 0 || jsonStart + jsonLen > buf.length) throw new Error("El archivo está dañado (cabecera).");
  let header;
  try { header = JSON.parse(dec.decode(buf.subarray(jsonStart, jsonStart + jsonLen))); } catch { throw new Error("El archivo está dañado (datos)."); }
  if (header.format !== "partituras-backup" || ![1, 2, 3].includes(header.version) || !Array.isArray(header.pieces)) throw new Error("Formato no compatible.");
  const dataStart = jsonStart + jsonLen;
  const pdfs = new Map(), imgs = new Map();
  for (const p of header.pdfs || []) {
    const off = num(p.offset, -1), len = num(p.length, -1);
    if (typeof p.id !== "string" || off < 0 || len <= 0 || dataStart + off + len > buf.length) throw new Error("El archivo está dañado (PDF incompleto).");
    const bytes = buf.slice(dataStart + off, dataStart + off + len);
    if (dec.decode(bytes.subarray(0, 5)) !== "%PDF-") throw new Error("El archivo contiene un PDF no válido.");
    pdfs.set(p.id.slice(0, 60), { id: p.id.slice(0, 60), nombre: String(p.name || "partitura.pdf").slice(0, 200), blob: new Blob([bytes], { type: "application/pdf" }) });
  }
  for (const p of header.imgs || []) {
    const off = num(p.offset, -1), len = num(p.length, -1), type = String(p.type || "");
    if (typeof p.id !== "string" || off < 0 || len <= 0 || dataStart + off + len > buf.length || !/^image\/(png|jpeg|gif|webp)$/.test(type)) throw new Error("El archivo está dañado (imagen incompleta).");
    if (!imgSignatureOk(buf.subarray(dataStart + off, dataStart + off + Math.min(len, 16)))) throw new Error("El archivo contiene una imagen no válida.");
    imgs.set(p.id.slice(0, 60), { id: p.id.slice(0, 60), blob: new Blob([buf.slice(dataStart + off, dataStart + off + len)], { type }) });
  }
  let chords = {};
  if (header.customChords && typeof header.customChords === "object") for (const [k, v] of Object.entries(header.customChords)) chords[String(k).slice(0, 16)] = sanitizeChordModel({ ...v, name: k });
  const out = [];
  for (const piece of header.pieces.map(sanitizePiece).filter(Boolean)) {
    const pi = pdfIdsOf(piece), ii = imgIdsOf(piece);
    const falta = pi.some(id => !pdfs.has(id)) || ii.some(id => !imgs.has(id));
    out.push({
      piece, falta,
      pdfs: pi.filter(id => pdfs.has(id)).map(id => pdfs.get(id)), imgs: ii.filter(id => imgs.has(id)).map(id => imgs.get(id)),
      chords, compases: compases(piece).length,
    });
  }
  if (!out.length) throw new Error("El archivo no tiene piezas.");
  return { creado: num(header.createdAt, 0), piezas: out };
}

/* ---- compases en orden (copiado de practice.js del editor: rowXs, rowGeo, isMeasRow, orderedRows) ---- */
function rowXs(o) { if (o.t === "boxes") return boxesLayout(o).xs; return [o.x, ...o.cuts.map(f => o.x + f * o.w), o.x + o.w]; }
function rowGeo(o) { if (o.t === "boxes") { const L = boxesLayout(o); return { xs: L.xs, y: L.top, h: L.boxH }; } return { xs: rowXs(o), y: o.y, h: o.h }; }
const isMeasRow = (o) => o.t === "meas" || (o.t === "boxes" && o.meas !== false && !o.crop);
function orderedRows(piece) {
  const rows = [];
  piece.pages.forEach((pg, pi) => pg.objs.forEach(o => { if (isMeasRow(o)) rows.push({ o, pageId: pg.id, pi, g: rowGeo(o) }); }));
  rows.sort((a, b) => {
    if (a.pi !== b.pi) return a.pi - b.pi;
    const ov = Math.min(a.g.y + a.g.h, b.g.y + b.g.h) - Math.max(a.g.y, b.g.y);
    if (ov > 0.5 * Math.min(a.g.h, b.g.h)) return a.g.xs[0] - b.g.xs[0];
    return a.g.y - b.g.y;
  });
  return rows;
}
/* compases numerados del 1 en adelante, con su hoja y su rectángulo (puntos de página) */
export function compases(piece) {
  const out = [];
  for (const r of orderedRows(piece)) { const xs = r.g.xs; for (let i = 0; i < xs.length - 1; i++) out.push({ pi: r.pi, x: xs[i], y: r.g.y, w: xs[i + 1] - xs[i], h: r.g.h }); }
  return out;
}

/* ---- dibujo de las anotaciones de una hoja encima del PDF ---- */
let resolverImg = null, resolverClip = null;
export function fuentes({ img, clip }) { resolverImg = img; resolverClip = clip; setImageResolver(id => resolverImg ? resolverImg(id) : Promise.resolve(null)); setClipResolver(o => resolverClip ? resolverClip(o) : Promise.resolve(null)); }
export async function acordes(ch) { globalThis.CG_ED_CHORDS = ch || {}; try { await loadChordLibrary(); } catch (e) { } }
export function pintar(svgEl, pg) {
  const NS = "http://www.w3.org/2000/svg";
  const base = document.createElementNS(NS, "g");
  for (const h of pg.holes || []) { const r = document.createElementNS(NS, "rect"); r.setAttribute("x", h.x); r.setAttribute("y", h.y); r.setAttribute("width", h.w); r.setAttribute("height", h.h); r.setAttribute("fill", "#fff"); base.append(r); }
  svgEl.append(base);
  for (const o of pg.objs || []) { try { svgEl.append(renderObj(o)); } catch (e) { /* un objeto raro no impide ver la hoja */ } }
}
