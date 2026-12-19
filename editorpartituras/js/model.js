// Modelo de datos: piezas -> páginas -> objetos. Todas las medidas en PUNTOS de página (1/72"),
// con origen arriba a la izquierda. No dependen del zoom ni de la resolución de pantalla.
import { uid, num, clamp } from "./util.js";
import { dbPut, dbPutMany, dbAll, dbDel, dbGet, dbTx } from "./db.js";
import { openPdfBytes, pageInfo, makeThumb, destroyDoc } from "./pdfjs.js";
import { TS_RE, sanitizeCh, sanitizeBoxesObj, sanitizeStrumObj } from "./music.js";
import { sanitizeNotesObj, repairNotesSplits } from "./notes.js";
export { TS_RE };

export const A4 = { w: 595.28, h: 841.89 };
export const A4H = { w: A4.h, h: A4.w }; // horizontal
export const OBJ_TYPES = ["text", "line", "rect", "chord", "finger", "loop", "path", "ellipse", "clip", "image", "staff", "neck", "meas", "boxes", "strum", "notes"];
// PDF del que sale el fondo de una hoja (desde la fase 2 cada hoja puede llevar el suyo)
export function pagePdfId(piece, pg) { return pg?.src?.kind === "pdf" ? (pg.src.pdfId || piece.pdfId || null) : null; }
export const isLandscape = (pg) => pg.w > pg.h;

export function newPiece(title) {
  const now = Date.now();
  return {
    id: uid("pz"), title: title || "Sin título", tags: [], favorite: false,
    createdAt: now, updatedAt: now, pdfId: null, thumb: "", videoUrl: "",
    pages: [], practice: {}, schema: 1,
  };
}
export function blankPage(w = A4.w, h = A4.h) {
  return { id: uid("pg"), src: { kind: "blank" }, w, h, objs: [] };
}
export function blankPageOriented(orient) { return orient === "h" ? blankPage(A4H.w, A4H.h) : blankPage(A4.w, A4.h); }

/* ---------- Importar PDF ---------- */
// 11.9.2: antes de abrirlo se comprueba que de verdad es un PDF (cabecera %PDF-) y de un tamaño razonable
export function checkPdfBytes(buf, name = "PDF") {
  if (!buf || buf.length < 64) throw new Error(`«${name}» está vacío o incompleto.`);
  if (buf.length > 400 * 1048576) throw new Error(`«${name}» es demasiado grande (más de 400 MB).`);
  const head = new TextDecoder("latin1").decode(buf.subarray(0, 1024));
  if (!head.includes("%PDF-")) throw new Error(`«${name}» no es un PDF válido.`);
}
export async function importPdfFile(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  checkPdfBytes(buf, file.name);
  const doc = await openPdfBytes(buf.slice());
  try {
    if (!doc.numPages) throw new Error(`«${file.name}» no tiene páginas.`);
    const pdfId = uid("pdf");
    const piece = newPiece((file.name || "partitura").replace(/\.pdf$/i, ""));
    piece.pdfId = pdfId;
    for (let i = 1; i <= doc.numPages; i++) {
      const p = await doc.getPage(i);
      const info = pageInfo(p);
      piece.pages.push({ id: uid("pg"), src: { kind: "pdf", pdfId, index: i - 1, view: info.view, rotate: info.rotate }, w: info.w, h: info.h, objs: [] });
      if (i === 1) { try { piece.thumb = await makeThumb(p); } catch { piece.thumb = ""; } }
    }
    const clean = sanitizePiece(piece);
    if (!clean || !clean.pages.length) throw new Error(`«${file.name}» no se pudo leer.`);
    await dbPutMany([
      { store: "pdfs", value: { id: pdfId, name: String(file.name || "partitura.pdf").slice(0, 200), size: buf.length, pageCount: doc.numPages, blob: new Blob([buf], { type: "application/pdf" }) } },
      { store: "pieces", value: clean },
    ]);
    return clean;
  } finally {
    destroyDoc(doc);
  }
}

export async function createBlankPiece(title, pages = 1, orient = "v") {
  const piece = newPiece(title || "Hoja en blanco");
  for (let i = 0; i < pages; i++) piece.pages.push(blankPageOriented(orient));
  await dbPut("pieces", piece);
  return piece;
}

export async function listPieces() {
  const all = await dbAll("pieces");
  return all.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

// PDFs que usa una pieza: el suyo, el de cada hoja y los de recortes pegados desde otras piezas
export function pdfIdsOf(piece) {
  const ids = new Set();
  if (piece.pdfId) ids.add(piece.pdfId);
  for (const pg of piece.pages) {
    const pid = pagePdfId(piece, pg); if (pid) ids.add(pid);
    for (const o of pg.objs) if (o.t === "clip" && o.src?.pdfId) ids.add(o.src.pdfId);
  }
  return [...ids];
}
// Imágenes pegadas que usa una pieza
export function imgIdsOf(piece) {
  const ids = new Set();
  for (const pg of piece.pages) for (const o of pg.objs) if (o.t === "image" && o.imgId) ids.add(o.imgId);
  return [...ids];
}

// Borra la pieza y los PDF e imágenes que ya no use ninguna otra pieza (todo en una transacción)
export async function deletePiece(piece) {
  const others = (await dbAll("pieces")).filter(p => p.id !== piece.id);
  const usedP = new Set(others.flatMap(pdfIdsOf)), usedI = new Set(others.flatMap(imgIdsOf));
  const ops = [{ store: "pieces", del: piece.id }];
  for (const id of pdfIdsOf(piece)) if (!usedP.has(id)) ops.push({ store: "pdfs", del: id });
  for (const id of imgIdsOf(piece)) if (!usedI.has(id)) ops.push({ store: "imgs", del: id });
  await dbTx(ops);
}

export async function duplicatePiece(piece) {
  const copy = JSON.parse(JSON.stringify(piece));
  copy.id = uid("pz");
  copy.title = `${piece.title} (copia)`;
  copy.createdAt = copy.updatedAt = Date.now();
  copy.pages.forEach(pg => { pg.id = uid("pg"); pg.objs.forEach(o => { o.id = uid("o"); }); });
  await dbPut("pieces", copy); // comparte el mismo PDF (no se duplica)
  return copy;
}

/* ---------- Saneado de datos (al restaurar copias) ---------- */
const COLOR_RE = /^#[0-9a-f]{6}$/i;
const color = (c, def) => (typeof c === "string" && COLOR_RE.test(c) ? c : def);
const str = (s, max = 200) => (typeof s === "string" ? s.slice(0, max) : "");
const fretArr = (a) => Array.isArray(a) ? a.map(Number).filter(v => Number.isInteger(v) && v >= -1 && v <= 30).slice(0, 12) : [];

export function sanitizeChordModel(m) {
  m = m || {};
  return {
    name: str(m.name, 16), label: str(m.label, 16),
    traste: clamp(Math.round(num(m.traste, 1)), 1, 24),
    frets: clamp(Math.round(num(m.frets, 5)), 1, 15),
    pos: Array.from({ length: 6 }, (_, i) => fretArr(m.pos?.[i])),
    hollowPos: Array.from({ length: 6 }, (_, i) => fretArr(m.hollowPos?.[i])),
    cejillas: (Array.isArray(m.cejillas) ? m.cejillas : []).slice(0, 8).map(c => ({
      traste: clamp(Math.round(num(c.traste, 1)), 1, 30), desde: clamp(Math.round(num(c.desde, 1)), 1, 6), hasta: clamp(Math.round(num(c.hasta, 6)), 1, 6),
    })),
  };
}

const holesArr = (a) => (Array.isArray(a) ? a : []).slice(0, 300).map(h => ({ x: num(h?.x), y: num(h?.y), w: clamp(num(h?.w), 0, 50000), h: clamp(num(h?.h), 0, 50000) })).filter(h => h.w > 0 && h.h > 0);
export function sanitizeObj(o) {
  const r = sanitizeObj0(o);
  if (r) { const hs = holesArr(o.holes); if (hs.length) r.holes = hs; }
  // trozo de pauta, mástil, acorde, texto… cortado con «Zona»
  if (r && !["image", "clip", "rect"].includes(r.t) && o.crop) { const c = holesArr([o.crop])[0]; if (c) r.crop = c; }
  return r;
}
function sanitizeObj0(o) {
  if (!o || !OBJ_TYPES.includes(o.t)) return null;
  const id = str(o.id, 60) || uid("o");
  const N = (v, d = 0) => clamp(num(v, d), -5000, 5000);
  switch (o.t) {
    case "text": return { id, t: "text", x: N(o.x), y: N(o.y), size: clamp(num(o.size, 12), 3, 200), text: str(o.text, 500), color: color(o.color, "#000000"), font: o.font === "mono" ? "mono" : "sans", bold: o.bold !== false, ...(o.tab ? { tab: 1 } : {}),
      ...(o.it ? { it: 1 } : {}), ...(o.ul ? { ul: 1 } : {}), ...(o.hl && /^#[0-9a-f]{6}$/i.test(o.hl) ? { hl: o.hl.toLowerCase() } : {}) }; // 11.20: cursiva, subrayado, fluorescente
    case "staff": return { id, t: "staff", x: N(o.x), y: N(o.y), w: clamp(num(o.w, 500), 20, 5000), kind: ["tab", "std", "both"].includes(o.kind) ? o.kind : "tab",
      systems: clamp(Math.round(num(o.systems, 1)), 1, 40), measures: clamp(Math.round(num(o.measures, 4)), 0, 16), gap: clamp(num(o.gap, 7), 2, 30), sysGap: clamp(num(o.sysGap, 30), 0, 400),
      clef: o.clef !== false && o.clef !== 0, chordRow: Boolean(o.chordRow), chordH: clamp(num(o.chordH, 78), 10, 300), lw: clamp(num(o.lw, 0.7), 0.2, 4), color: color(o.color, "#000000") };
    case "meas": { // fila de compases (fase 4): separadores relativos; por compás, cambios de compás/tempo y marcas de repetición (4b)
      const cuts = [...new Set((Array.isArray(o.cuts) ? o.cuts : []).map(v => Math.round(num(v, -1) * 10000) / 10000).filter(v => v > 0.002 && v < 0.998))].sort((a, b) => a - b).slice(0, 63);
      return { id, t: "meas", x: N(o.x), y: N(o.y), w: clamp(num(o.w, 100), 4, 5000), h: clamp(num(o.h, 40), 4, 2000), cuts, ch: sanitizeCh(o.ch, cuts.length + 1), ...(o.nomk ? { nomk: 1 } : {}) };
    }
    case "boxes": return sanitizeBoxesObj(o, id, N);
    case "notes": return sanitizeNotesObj(o, id); // fase 14: pentagrama editable
    case "strum": return sanitizeStrumObj(o, id, N);
    case "neck": return { id, t: "neck", x: N(o.x), y: N(o.y), w: clamp(num(o.w, 400), 20, 5000),
      from: clamp(Math.round(num(o.from, 0)), 0, 23), to: clamp(Math.round(num(o.to, 12)), 1, 24), sg: clamp(num(o.sg, 11), 4, 40),
      notes: Boolean(o.notes), names: Boolean(o.names), nums: o.nums !== false, noteStyle: o.noteStyle === "es" ? "es" : "en", title: str(o.title, 60),
      marks: (Array.isArray(o.marks) ? o.marks : []).slice(0, 400).map(m => ({ s: clamp(Math.round(num(m?.s, 1)), 1, 6), f: clamp(Math.round(num(m?.f, 0)), 0, 24), txt: str(m?.txt, 4), fill: ["black", "white", "red", "blue", "green", "gray", "orange"].includes(m?.fill) ? m.fill : "black" })) };
    case "line": return { id, t: "line", x1: N(o.x1), y1: N(o.y1), x2: N(o.x2), y2: N(o.y2), w: clamp(num(o.w, 1), 0.2, 20), color: color(o.color, "#000000"), arrow: o.arrow ? 1 : 0 };
    case "path": {
      const pts = (Array.isArray(o.pts) ? o.pts : []).slice(0, 5000).map(p => [N(p?.[0]), N(p?.[1])]);
      if (!pts.length) return null;
      return { id, t: "path", pts, w: clamp(num(o.w, 1.5), 0.2, 80), color: color(o.color, "#000000"), kind: o.kind === "eraser" ? "eraser" : o.kind === "hl" ? "hl" : "pen" };
    }
    case "ellipse": return { id, t: "ellipse", x: N(o.x), y: N(o.y), w: clamp(num(o.w, 10), 0.5, 5000), h: clamp(num(o.h, 10), 0.5, 5000), sw: clamp(num(o.sw, 1.5), 0.2, 20), color: color(o.color, "#000000") };
    case "clip": {
      if (!o.src || typeof o.src.pdfId !== "string") return null;
      return {
        id, t: "clip", x: N(o.x), y: N(o.y), scale: clamp(num(o.scale, 1), 0.05, 20),
        sx: N(o.sx), sy: N(o.sy), sw: clamp(num(o.sw, 10), 1, 5000), sh: clamp(num(o.sh, 10), 1, 5000),
        src: { pdfId: o.src.pdfId.slice(0, 60), index: clamp(Math.round(num(o.src.index, 0)), 0, 100000), view: (Array.isArray(o.src.view) ? o.src.view : [0, 0, A4.w, A4.h]).slice(0, 4).map(v => num(v)), rotate: [0, 90, 180, 270].includes(num(o.src.rotate)) ? num(o.src.rotate) : 0 },
      };
    }
    case "image": {
      if (typeof o.imgId !== "string") return null;
      const nw = clamp(num(o.nw, 1), 1, 20000), nh = clamp(num(o.nh, 1), 1, 20000);
      return { id, t: "image", imgId: o.imgId.slice(0, 60), x: N(o.x), y: N(o.y), w: clamp(num(o.w, 50), 0.5, 5000), h: clamp(num(o.h, 50), 0.5, 5000),
        nw, nh, cx: clamp(num(o.cx, 0), 0, nw), cy: clamp(num(o.cy, 0), 0, nh), cw: clamp(num(o.cw, nw), 0.5, nw), ch: clamp(num(o.ch, nh), 0.5, nh) };
    }
    case "rect": return { id, t: "rect", x: N(o.x), y: N(o.y), w: clamp(num(o.w, 10), 0.5, 5000), h: clamp(num(o.h, 10), 0.5, 5000), fill: color(o.fill, "#ffffff") };
    case "chord": return { id, t: "chord", x: N(o.x), y: N(o.y), size: clamp(num(o.size, 55), 10, 600), model: sanitizeChordModel(o.model) };
    case "finger": return { id, t: "finger", x: N(o.x), y: N(o.y), size: clamp(num(o.size, 14), 4, 200), n: clamp(Math.round(num(o.n, 1)), 0, 9) };
    case "loop": return { id, t: "loop", x: N(o.x), y: N(o.y), size: clamp(num(o.size, 30), 8, 300), text: str(o.text, 12) || "L1", url: str(o.url, 2000) };
  }
  return null;
}

// Colores pastel del cursor por pulsos (traslúcido: deja ver las notas)
export const CURSOR_COLORS = { amarillo: "#ffd84d", verde: "#7fe0a0", azul: "#8ec5ff", rosa: "#ffa3c8", naranja: "#ffb870", lila: "#c9a8ff" };
// Tempo de la obra escrito en la partitura o en un texto: «♩ = 90», «q=90», «negra = 90», «Tempo 90», «90 bpm», «M.M. 90»
export function findTempoInText(t) {
  if (!t) return 0;
  const s = String(t).replace(/\s+/g, " ");
  const pats = [
    /(?:[\u2669\u266A\u266B]|\uD834[\uDD5F-\uDD64]|[\uE1D0-\uE1EF\uECA0-\uECBF]|\bq\b|\bnegra\b|\bblanca\b|\btempo\b|\bbpm\b|\bm\.?\s?m\.?)\s*\.?\s*[=:]?\s*(?:c(?:a)?\.\s*)?(\d{2,3})\b/i,
    /\b(\d{2,3})\s*(?:bpm|ppm)\b/i,
  ];
  for (const re of pats) { const m = s.match(re); if (m) { const v = Number(m[1]); if (v >= 30 && v <= 300) return v; } }
  return 0;
}
// Fase 11 / 11.2: ajustes del acompañamiento de la pieza (los estilos están en styles.js; «» = según el compás)
const BACK_INS = ["acero", "nylon", "electrica", "jazz", "piano", "epiano", "organo", "cuerdas", "pad", "acordeon", "bajo_dedos", "bajo_pua", "bajo_acustico", "kit_estandar", "kit_escobillas", "kit_jazz", "kit_sala"];
export function sanitizeBack(b) {
  b = b && typeof b === "object" ? b : {};
  const v = (x, d) => clamp(num(x, d), 0, 1);
  const ins = (x) => (BACK_INS.includes(x) ? x : "");
  return { on: Boolean(b.on), style: /^[a-z0-9_]{1,40}$/.test(b.style || "") ? b.style : "",
    vari: ["A", "B", "AB"].includes(b.vari) ? b.vari : "A", fills: [0, 4, 8].includes(Number(b.fills)) ? Number(b.fills) : 4,
    ci: ins(b.ci), bi: ins(b.bi), kit: ins(b.kit), own: b.own === true,
    vb: v(b.vb, 0.8), vc: v(b.vc, 0.7), vd: v(b.vd, 0.6), mb: b.mb !== false, mc: b.mc !== false, md: b.md !== false, click: b.click === true };
}
// «Mis estilos» (se guardan en los ajustes y van en las copias); la comprobación fina la hace styles.js al usarlos
export function sanitizeUserStyles(a) {
  const line = (x) => String(x || "").replace(/[^XxogGRr5L83762abDUduKCcPB1-6\-._ |]/g, "").slice(0, 120);
  return (Array.isArray(a) ? a : []).filter(x => x && typeof x === "object" && /^u_[a-z0-9]{1,20}$/.test(x.id || "")).slice(0, 100).map(x => {
    const part = (p) => Object.fromEntries(Object.entries(p && typeof p === "object" ? p : {}).filter(([k]) => /^[a-z_]{2,20}$/.test(k)).slice(0, 30).map(([k, v]) => [k, line(v)]));
    return { id: x.id, name: String(x.name || "Mi estilo").slice(0, 50), group: "Mis estilos", beats: clamp(Math.round(num(x.beats, 4)), 1, 16), steps: clamp(Math.round(num(x.steps, 16)), 1, 48),
      ts: /^\d{1,2}\/\d{1,2}$/.test(x.ts || "") ? x.ts : "", swing: clamp(num(x.swing, 0), 0, 1), crash: Boolean(x.crash),
      chords: BACK_INS.includes(x.chords) ? x.chords : "acero", bass: x.bass === "" ? "" : BACK_INS.includes(x.bass) ? x.bass : "bajo_dedos", kit: BACK_INS.includes(x.kit) ? x.kit : "kit_estandar",
      A: part(x.A), B: part(x.B), R: part(x.R) };
  });
}
// Ajustes de práctica de la pieza (fase 4)
export function sanitizePractice(q) {
  q = q && typeof q === "object" ? q : {};
  const r = q.ramp && typeof q.ramp === "object" ? q.ramp : {};
  return {
    ts: typeof q.ts === "string" && TS_RE.test(q.ts) ? q.ts : "4/4",
    bpm: clamp(Math.round(num(q.bpm, 80)), 20, 400),
    // tempo de la obra (el de la partitura); 0 = sin poner. El «Tempo» del panel es al que practicas.
    orig: num(q.orig, 0) ? clamp(Math.round(num(q.orig)), 20, 400) : 0,
    bpmSet: Boolean(q.bpmSet), origTried: Boolean(q.origTried),
    countIn: clamp(Math.round(num(q.countIn, 2)), 0, 4),
    gap: clamp(Math.round(num(q.gap, 1)), 0, 4),
    rounds: clamp(Math.round(num(q.rounds, 1)), 0, 99), // 11.20: vueltas a la pieza entera (0 = hasta que pares)
    vol: clamp(num(q.vol, 0.8), 0, 1),
    mode: ["loop", "full", "norep"].includes(q.mode) ? q.mode : (q.loop === false ? "full" : "loop"),
    cursor: q.cursor === "beat" ? "beat" : "line", ccol: CURSOR_COLORS[q.ccol] ? q.ccol : "amarillo", repJump: Boolean(q.repJump),
    loop: q.loop !== false, loopLen: clamp(Math.round(num(q.loopLen, 2)), 1, 64), start: clamp(Math.round(num(q.start, 1)), 1, 5000),
    back: sanitizeBack(q.back),
    // 11.24: el pentagrama editable como pista: qué voz suena y su volumen
    nt: { v: ["both", "0", "1", "off"].includes(q.nt?.v) ? q.nt.v : "both", vol: clamp(num(q.nt?.vol, 0.8), 0, 1) },
    // 12a: preajustes de práctica de la pieza
    ...(Array.isArray(q.presets) && q.presets.length ? { presets: sanitizePresets(q.presets) } : {}),
    ...(typeof q.preset === "string" && q.preset ? { preset: q.preset.slice(0, 30) } : {}),
    ramp: { on: Boolean(r.on), start: clamp(Math.round(num(r.start, 70)), 20, 100), step: clamp(Math.round(num(r.step, 5)), 1, 50), every: clamp(Math.round(num(r.every, 2)), 1, 50), max: clamp(Math.round(num(r.max, 100)), 30, 200) },
  };
}
// 12a: preajustes de práctica (lo que se guarda de cada uno)
export const PRESET_KEYS = ["start", "mode", "loop", "loopLen", "rounds", "bpm", "countIn", "gap", "vol", "cursor", "ccol", "repJump", "ramp", "back", "nt"];
export function presetPick(q) { const s = sanitizePractice(q); const o = {}; for (const k of PRESET_KEYS) o[k] = s[k]; return o; }
function sanitizePresets(a) {
  return a.filter(x => x && typeof x === "object" && typeof x.id === "string").slice(0, 30).map(x => ({
    id: str(x.id, 30), name: str(x.name, 40) || "Preajuste", P: presetPick(x.P && typeof x.P === "object" ? x.P : {}),
    tr: x.tr && typeof x.tr === "object" ? { k: clamp(Math.round(num(x.tr.k, 0)), -6, 6), capo: clamp(Math.round(num(x.tr.capo, 0)), 0, 11) } : null,
  }));
}
// Fase 9: «Mis tomas» — solo los datos de cada vídeo grabado (el vídeo va a la galería o a Descargas)
export function sanitizeTakes(a) {
  return (Array.isArray(a) ? a : []).filter(t => t && typeof t === "object").slice(-200).map(t => ({
    at: num(t.at, 0), bpm: clamp(Math.round(num(t.bpm, 0)), 0, 400), pct: clamp(Math.round(num(t.pct, 0)), 0, 300),
    dur: clamp(Math.round(num(t.dur, 0)), 0, 36000), what: str(t.what, 80), snd: ["clic", "auric", "altavoz"].includes(t.snd) ? t.snd : "clic",
    name: str(t.name, 160), note: str(t.note, 500), ...(t.kind === "audio" ? { kind: "audio" } : {}), // 11.26: toma solo de audio
  })).filter(t => t.at > 0);
}
export function sanitizePiece(p) {
  if (!p || typeof p !== "object" || typeof p.id !== "string") return null;
  const pages = (Array.isArray(p.pages) ? p.pages : []).slice(0, 2000).map(pg => {
    const src = pg?.src?.kind === "pdf"
      ? { kind: "pdf", ...(typeof pg.src.pdfId === "string" ? { pdfId: pg.src.pdfId.slice(0, 60) } : {}), index: clamp(Math.round(num(pg.src.index, 0)), 0, 100000), view: (Array.isArray(pg.src.view) ? pg.src.view : [0, 0, A4.w, A4.h]).slice(0, 4).map(v => num(v)), rotate: [0, 90, 180, 270].includes(num(pg.src.rotate)) ? num(pg.src.rotate) : 0 }
      : { kind: "blank" };
    return {
      id: str(pg?.id, 60) || uid("pg"), src,
      w: clamp(num(pg?.w, A4.w), 20, 5000), h: clamp(num(pg?.h, A4.h), 20, 5000),
      objs: repairNotesSplits((Array.isArray(pg?.objs) ? pg.objs : []).slice(0, 5000).map(sanitizeObj).filter(Boolean)), // 11.22: pentagramas partidos con Zona → enteros
      ...(holesArr(pg?.holes).length ? { holes: holesArr(pg.holes) } : {}),
    };
  });
  return {
    id: str(p.id, 60), title: str(p.title, 200) || "Sin título",
    tags: (Array.isArray(p.tags) ? p.tags : []).map(t => str(t, 40)).filter(Boolean).slice(0, 30),
    favorite: Boolean(p.favorite), createdAt: num(p.createdAt, Date.now()), updatedAt: num(p.updatedAt, Date.now()),
    ...(p.archived ? { archived: 1 } : {}), // 11.23: archivada (no sale en la biblioteca normal)
    ...(num(p.trashedAt, 0) > 0 ? { trashedAt: num(p.trashedAt, 0) } : {}), // 11.23: en la papelera desde…
    pdfId: typeof p.pdfId === "string" ? p.pdfId.slice(0, 60) : null,
    thumb: typeof p.thumb === "string" && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(p.thumb) && p.thumb.length < 400000 ? p.thumb : "",
    videoUrl: str(p.videoUrl, 2000), pages, practice: sanitizePractice(p.practice), schema: 1,
    ...(Number(p.capo) >= 1 && Number(p.capo) <= 11 ? { capo: Math.round(Number(p.capo)) } : {}), // 11.3: cejilla de la pieza
    ...(Array.isArray(p.takes) && p.takes.length ? { takes: sanitizeTakes(p.takes) } : {}),
    ...(typeof p.chkOk === "string" && p.chkOk ? { chkOk: p.chkOk.slice(0, 2000) } : {}), // 11.20: avisos de «Revisar» que no quieres ver
  };
}

export async function getPiece(id) { return dbGet("pieces", id); }
