// Copias de seguridad locales (.ptbak): JSON + PDFs en binario, sin convertir a texto
import { dbAll, dbGet, dbPutMany, getBackupState, saveBackupState, getSettings, getCustomChords, saveCustomChords, saveSettings, DEFAULT_SETTINGS } from "./db.js";
import { sanitizePiece, sanitizeChordModel, pdfIdsOf, imgIdsOf, sanitizeUserStyles } from "./model.js";
import { downloadBlob, safeFileName, APP_VERSION, clamp, num } from "./util.js";
import { getAi, sanitizeAi, mergeAiFromBackup } from "./ai.js";
import { booksForBackup, sanitizeBooksBackup, mergeBooksFromBackup } from "./songbooks.js";

const MAGIC = "PTBAK1\n";
const enc = new TextEncoder(), dec = new TextDecoder();

// light: los PDF no van dentro; solo su referencia (pdfRefs). Para Drive, donde cada PDF se sube una sola vez.
export async function buildBackup(pieces, { includeMeta, light = false }) {
  const pdfIds = [...new Set(pieces.flatMap(pdfIdsOf))];
  const pdfRecs = [];
  for (const id of pdfIds) { const r = await dbGet("pdfs", id); if (r) pdfRecs.push(r); }
  const imgIds = [...new Set(pieces.flatMap(imgIdsOf))];
  const imgRecs = [];
  for (const id of imgIds) { const r = await dbGet("imgs", id); if (r) imgRecs.push(r); }
  let offset = 0;
  const pdfIndex = light ? [] : pdfRecs.map(r => { const e = { id: r.id, name: r.name, pageCount: r.pageCount, offset, length: r.blob.size }; offset += r.blob.size; return e; });
  const imgIndex = imgRecs.map(r => { const e = { id: r.id, name: r.name, type: r.blob.type, w: r.w, h: r.h, offset, length: r.blob.size }; offset += r.blob.size; return e; });
  const header = {
    format: "partituras-backup", version: light ? 3 : 2, app: APP_VERSION, createdAt: Date.now(),
    pieces, pdfs: pdfIndex, imgs: imgIndex,
    ...(light ? { pdfRefs: pdfRecs.map(r => ({ id: r.id, name: r.name, pageCount: r.pageCount, size: r.blob.size })) } : {}),
  };
  if (includeMeta) {
    header.ideas = await dbAll("ideas");
    header.settings = await getSettings();
    header.customChords = await getCustomChords();
    header.ai = await getAi(); // prompts de la IA y sus ajustes (fase 6)
    header.books = await booksForBackup(); // índices de los cancioneros (fase 7; sin el PDF ni el texto)
  }
  const json = enc.encode(JSON.stringify(header));
  const len = enc.encode(String(json.length).padStart(12, "0") + "\n");
  const blob = new Blob([MAGIC, len, json, ...(light ? [] : pdfRecs.map(r => r.blob)), ...imgRecs.map(r => r.blob)], { type: "application/octet-stream" });
  return light ? { blob, pdfRecs } : blob;
}

export async function exportFullBackup() {
  const pieces = await dbAll("pieces");
  const blob = await buildBackup(pieces, { includeMeta: true });
  const d = new Date();
  const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}_${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}`;
  downloadBlob(blob, `partituras_copia_${stamp}.ptbak`);
  await saveBackupState({ ...(await getBackupState()), lastBackup: Date.now(), changes: 0 });
  return { pieces: pieces.length, size: blob.size };
}

export async function exportPieceFile(piece) {
  const blob = await buildBackup([piece], { includeMeta: false });
  downloadBlob(blob, `${safeFileName(piece.title)}.ptbak`);
  return blob.size;
}

// 11.23: varias piezas en un solo archivo (se importa igual que una pieza suelta)
export async function exportPiecesFile(pieces, name) {
  const blob = await buildBackup(pieces, { includeMeta: false });
  downloadBlob(blob, `${safeFileName(name)}.ptbak`);
  return blob.size;
}

// Cabecera de una copia (sin validar el contenido): para saber qué PDF le faltan a una copia ligera
export async function readBackupHeader(file) {
  const buf = new Uint8Array(await file.slice(0, MAGIC.length + 13).arrayBuffer());
  if (dec.decode(buf.subarray(0, MAGIC.length)) !== MAGIC) throw new Error("No es una copia de Partituras (.ptbak).");
  const jsonLen = parseInt(dec.decode(buf.subarray(MAGIC.length, MAGIC.length + 12)), 10);
  if (!Number.isFinite(jsonLen) || jsonLen <= 0 || MAGIC.length + 13 + jsonLen > file.size) throw new Error("La copia está dañada (cabecera).");
  try { return JSON.parse(dec.decode(new Uint8Array(await file.slice(MAGIC.length + 13, MAGIC.length + 13 + jsonLen).arrayBuffer()))); }
  catch { throw new Error("La copia está dañada (datos)."); }
}
// PDF descargado aparte (copia ligera de Drive): mismo control que los PDF de dentro de una copia
export async function checkPdfRecord(ref, blob) {
  const head = dec.decode(new Uint8Array(await blob.slice(0, 5).arrayBuffer()));
  if (head !== "%PDF-") throw new Error(`«${ref.name || "PDF"}» no es un PDF válido.`);
  if (num(ref.size, -1) >= 0 && blob.size !== num(ref.size)) throw new Error(`«${ref.name || "PDF"}» llegó incompleto.`);
  return { id: String(ref.id).slice(0, 60), name: String(ref.name || "partitura.pdf").slice(0, 200), pageCount: num(ref.pageCount, 0), size: blob.size, blob: new Blob([blob], { type: "application/pdf" }) };
}

// Lee y valida un archivo .ptbak; no escribe nada. opts.extraPdfs: PDF traídos aparte (copia ligera)
// Cabeceras reales de PNG, JPEG, GIF y WebP
function imgSignatureOk(b) {
  const h = (i) => b[i];
  return (h(0) === 0x89 && h(1) === 0x50 && h(2) === 0x4e && h(3) === 0x47) || (h(0) === 0xff && h(1) === 0xd8)
    || (h(0) === 0x47 && h(1) === 0x49 && h(2) === 0x46) || (h(0) === 0x52 && h(1) === 0x49 && h(2) === 0x46 && h(3) === 0x46 && h(8) === 0x57 && h(9) === 0x45);
}
export async function readBackupFile(file, opts = {}) {
  const buf = new Uint8Array(await file.arrayBuffer());
  if (dec.decode(buf.subarray(0, MAGIC.length)) !== MAGIC) throw new Error("No es una copia de Partituras (.ptbak).");
  const lenStr = dec.decode(buf.subarray(MAGIC.length, MAGIC.length + 12));
  const jsonLen = parseInt(lenStr, 10);
  const jsonStart = MAGIC.length + 13;
  if (!Number.isFinite(jsonLen) || jsonLen <= 0 || jsonStart + jsonLen > buf.length) throw new Error("La copia está dañada (cabecera).");
  let header;
  try { header = JSON.parse(dec.decode(buf.subarray(jsonStart, jsonStart + jsonLen))); } catch { throw new Error("La copia está dañada (datos)."); }
  if (header.format !== "partituras-backup" || ![1, 2, 3].includes(header.version) || !Array.isArray(header.pieces)) throw new Error("Formato de copia no compatible.");
  const dataStart = jsonStart + jsonLen;
  const pdfs = [];
  for (const p of header.pdfs || []) {
    const off = num(p.offset, -1), len = num(p.length, -1);
    if (typeof p.id !== "string" || off < 0 || len <= 0 || dataStart + off + len > buf.length) throw new Error("La copia está dañada (PDF incompleto).");
    const bytes = buf.slice(dataStart + off, dataStart + off + len);
    if (dec.decode(bytes.subarray(0, 5)) !== "%PDF-") throw new Error("La copia contiene un PDF no válido.");
    pdfs.push({ id: p.id.slice(0, 60), name: String(p.name || "partitura.pdf").slice(0, 200), pageCount: num(p.pageCount, 0), size: len, blob: new Blob([bytes], { type: "application/pdf" }) });
  }
  const imgs = [];
  for (const p of header.imgs || []) {
    const off = num(p.offset, -1), len = num(p.length, -1), type = String(p.type || "");
    if (typeof p.id !== "string" || off < 0 || len <= 0 || dataStart + off + len > buf.length || !/^image\/(png|jpeg|gif|webp)$/.test(type)) throw new Error("La copia está dañada (imagen incompleta).");
    const ib = buf.subarray(dataStart + off, dataStart + off + Math.min(len, 16));
    if (!imgSignatureOk(ib)) throw new Error("La copia contiene una imagen no válida.");
    imgs.push({ id: p.id.slice(0, 60), name: String(p.name || "imagen").slice(0, 120), type, w: num(p.w, 1), h: num(p.h, 1), size: len, blob: new Blob([buf.slice(dataStart + off, dataStart + off + len)], { type }) });
  }
  for (const x of opts.extraPdfs || []) if (!pdfs.some(p => p.id === x.id)) pdfs.push(x);
  const pieces = header.pieces.map(sanitizePiece).filter(Boolean);
  const pdfIds = new Set(pdfs.map(p => p.id));
  for (const p of pieces) for (const id of pdfIdsOf(p)) if (!pdfIds.has(id) && !(await dbGet("pdfs", id))) throw new Error(`Falta un PDF de «${p.title}».`);
  const imgIds = new Set(imgs.map(i => i.id)); // 11.9.2: también las imágenes que usan las piezas
  for (const p of pieces) for (const id of imgIdsOf(p)) if (!imgIds.has(id) && !(await dbGet("imgs", id))) throw new Error(`Falta una imagen de «${p.title}».`);
  const ideas = Array.isArray(header.ideas) ? header.ideas.filter(i => i && typeof i.id === "string").map(i => ({
    id: i.id.slice(0, 60), text: String(i.text || "").slice(0, 5000), done: Boolean(i.done), createdAt: num(i.createdAt, Date.now()), updatedAt: num(i.updatedAt, Date.now()),
  })) : null;
  let customChords = null;
  if (header.customChords && typeof header.customChords === "object") {
    customChords = {};
    for (const [k, v] of Object.entries(header.customChords)) customChords[String(k).slice(0, 16)] = sanitizeChordModel({ ...v, name: k });
  }
  let settings = null;
  if (header.settings && typeof header.settings === "object") {
    settings = {};
    for (const k of Object.keys(DEFAULT_SETTINGS)) {
      const v = header.settings[k];
      if (typeof DEFAULT_SETTINGS[k] === "number") settings[k] = clamp(num(v, DEFAULT_SETTINGS[k]), 0, 10000);
      else settings[k] = /^#[0-9a-f]{6}$/i.test(v || "") ? v : DEFAULT_SETTINGS[k];
    }
    // «Mis rasgueos» (fase 4b): no estaban en los ajustes por defecto y no se restauraban
    if (Array.isArray(header.settings.userStyles)) settings.userStyles = sanitizeUserStyles(header.settings.userStyles); // fase 11.2: «Mis estilos»
    if (Array.isArray(header.settings.strumLib)) settings.strumLib = header.settings.strumLib.filter(x => x && typeof x.t === "string").slice(0, 100)
      .map(x => ({ name: String(x.name || "Rasgueo").slice(0, 40), t: x.t.slice(0, 40), ...(typeof x.ts === "string" && /^\d{1,2}\/\d{1,2}$/.test(x.ts) ? { ts: x.ts } : {}), ...(Number.isFinite(Number(x.sub)) ? { sub: clamp(Math.round(Number(x.sub)), 1, 4) } : {}) }));
  }
  const ai = header.ai && typeof header.ai === "object" ? sanitizeAi(header.ai) : null;
  const books = Array.isArray(header.books) ? sanitizeBooksBackup(header.books) : null;
  return { createdAt: num(header.createdAt, 0), pieces, pdfs, imgs, ideas, customChords, settings, ai, books };
}

// Añade o actualiza (por id). Antes, el llamador hace una copia previa de seguridad.
export async function applyBackup(data, { withMeta }) {
  const entries = [];
  for (const p of data.pdfs) entries.push({ store: "pdfs", value: p });
  for (const i of data.imgs || []) entries.push({ store: "imgs", value: i });
  for (const p of data.pieces) entries.push({ store: "pieces", value: p });
  if (withMeta && data.ideas) for (const i of data.ideas) entries.push({ store: "ideas", value: i });
  await dbPutMany(entries);
  if (withMeta && data.customChords) await saveCustomChords({ ...(await getCustomChords()), ...data.customChords });
  if (withMeta && data.settings) await saveSettings({ ...(await getSettings()), ...data.settings });
  if (withMeta && data.ai) await mergeAiFromBackup(data.ai);
  if (withMeta && data.books) await mergeBooksFromBackup(data.books);
}

export async function backupNeeded() {
  const st = await getBackupState();
  const s = await getSettings();
  const pieces = await dbAll("pieces");
  if (!pieces.length) return null;
  const days = st.lastBackup ? (Date.now() - st.lastBackup) / 86400000 : Infinity;
  const byDays = s.backupDays > 0 && days > s.backupDays;
  const byChanges = s.backupChanges > 0 && st.changes >= s.backupChanges;
  if (!byDays && !byChanges) return null;
  return { days: Number.isFinite(days) ? Math.floor(days) : null, changes: st.changes, lastBackup: st.lastBackup };
}
