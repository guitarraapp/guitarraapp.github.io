// Fase 7: cancioneros. El PDF del cancionero NO se guarda en la app: se abre, se usa y se libera.
// Lo que sí se guarda (almacén «books») es un índice ligero (título → página) y el texto de cada
// página, ya normalizado, para buscar al instante por título o por una frase de la letra sin abrir el PDF.
import { el, uid, toast, dialog, confirmDialog, clamp, num, fmtDate, downloadBlob } from "./util.js";
import { dbAll, dbGet, dbPut, dbDel, dbTx, bumpChanges } from "./db.js";
import { newPiece, sanitizePiece, checkPdfBytes } from "./model.js";
import { openPdfBytes, pageInfo, makeThumb, destroyDoc, renderToCanvas } from "./pdfjs.js";

const str = (s, max = 200) => (typeof s === "string" ? s.slice(0, max) : typeof s === "number" ? String(s).slice(0, max) : "");
export const normText = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
  .replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
const MAX_PAGES = 3000, MAX_PAGE_TEXT = 4000;
const SRC_LABEL = { outline: "marcadores del PDF", index: "índice impreso", titles: "títulos de las páginas", manual: "a mano", none: "sin índice" };

/* ================= Registro de un cancionero ================= */
export function sanitizeBook(b) {
  if (!b || typeof b !== "object" || typeof b.id !== "string") return null;
  const pages = clamp(Math.round(num(b.pages, 0)), 0, MAX_PAGES);
  const entries = (Array.isArray(b.entries) ? b.entries : []).slice(0, 5000)
    .map(e => ({ t: str(e?.t, 120).replace(/\s+/g, " ").trim(), p: clamp(Math.round(num(e?.p, 1)), 1, Math.max(1, pages)) }))
    .filter(e => e.t).sort((a, c) => a.p - c.p || a.t.localeCompare(c.t));
  const text = Array.isArray(b.text) ? b.text.slice(0, pages).map(t => str(t, MAX_PAGE_TEXT)) : [];
  return {
    id: b.id.slice(0, 60), name: str(b.name, 200) || "Cancionero", size: Math.max(0, Math.round(num(b.size, 0))), hash: str(b.hash, 80),
    pages, entries, text, hasText: text.some(Boolean), src: SRC_LABEL[b.src] ? b.src : "none",
    createdAt: num(b.createdAt, Date.now()), updatedAt: num(b.updatedAt, Date.now()),
    ...(b.handle && typeof b.handle === "object" && typeof b.handle.getFile === "function" ? { handle: b.handle } : {}),
  };
}
export async function getBooks() { return (await dbAll("books")).map(sanitizeBook).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name)); }
async function saveBook(b) { const c = sanitizeBook({ ...b, updatedAt: Date.now() }); await dbPut("books", c); return c; }

// Para las copias: solo el índice (el texto se rehace al volver a abrir el PDF; el archivo nunca va)
export async function booksForBackup() {
  return (await getBooks()).map(({ id, name, size, hash, pages, entries, src, createdAt, updatedAt }) => ({ id, name, size, hash, pages, entries, src, createdAt, updatedAt }));
}
export function sanitizeBooksBackup(v) { return (Array.isArray(v) ? v : []).slice(0, 500).map(b => sanitizeBook({ ...b, text: [], handle: null })).filter(Boolean); }
export async function mergeBooksFromBackup(list) {
  for (const b of sanitizeBooksBackup(list)) {
    const cur = sanitizeBook(await dbGet("books", b.id));
    if (!cur) { await dbPut("books", b); continue; }
    if ((b.updatedAt || 0) > (cur.updatedAt || 0)) await dbPut("books", { ...cur, entries: b.entries, name: b.name, src: b.src, updatedAt: b.updatedAt });
  }
}

/* ================= Huella del archivo (para reconocerlo al volver a abrirlo) ================= */
async function fileHash(file) {
  const head = new Uint8Array(await file.slice(0, 262144).arrayBuffer());
  try {
    const d = new Uint8Array(await crypto.subtle.digest("SHA-256", head));
    return [...d.slice(0, 12)].map(x => x.toString(16).padStart(2, "0")).join("");
  } catch { // sin crypto.subtle (http): suma sencilla
    let h = 0; for (let i = 0; i < head.length; i++) h = (h * 31 + head[i]) >>> 0;
    return "s" + h.toString(16);
  }
}

/* ================= Ventana de progreso (se puede cancelar) ================= */
function progressModal(title) {
  const txt = el("p", { class: "small", text: "Empezando…" });
  const bar = el("div", { class: "sb-bar" }, el("div", { class: "sb-bar-in" }));
  const st = { cancelled: false };
  const back = el("div", { class: "modal-backdrop open" }, el("div", { class: "modal-card" },
    el("div", { class: "modal-header" }, el("h3", { text: title })),
    el("div", { class: "modal-body" }, txt, bar),
    el("div", { class: "modal-footer" }, el("button", { class: "btn", type: "button", text: "Cancelar", onclick: () => { st.cancelled = true; txt.textContent = "Cancelando…"; } }))));
  document.body.append(back);
  return {
    get cancelled() { return st.cancelled; },
    set(t, frac) { txt.textContent = t; if (frac !== undefined) bar.firstChild.style.width = `${Math.round(clamp(frac, 0, 1) * 100)}%`; },
    close() { back.remove(); },
  };
}

/* ================= Analizar el PDF: texto de cada página e índice ================= */
// Líneas de una página: [{ y, size, text }] (de arriba abajo), con el tamaño de letra de cada una
function pageLines(tc) {
  const rows = new Map();
  for (const it of tc.items || []) {
    const s = String(it.str || "");
    if (!s.trim()) continue;
    const t = it.transform || [1, 0, 0, 1, 0, 0];
    const size = Math.hypot(t[2], t[3]) || it.height || 0;
    const y = Math.round(t[5] / 2) * 2;
    if (!rows.has(y)) rows.set(y, { y, size: 0, parts: [] });
    const r = rows.get(y);
    r.size = Math.max(r.size, size);
    r.parts.push({ x: t[4], s });
  }
  return [...rows.values()].sort((a, b) => b.y - a.y)
    .map(r => ({ y: r.y, size: r.size, text: r.parts.sort((a, b) => a.x - b.x).map(p => p.s).join(" ").replace(/\s+/g, " ").trim() }))
    .filter(l => l.text);
}
const cleanTitle = (t) => t.replace(/^\s*(n[ºo°.]?\s*)?\d{1,4}\s*[-.)·:]\s*/i, "").replace(/\s+/g, " ").trim().slice(0, 120);

// Índice impreso: líneas «Título ....... 23» (o «Título 23»), con al menos 8 en una misma página
function printedIndex(linesByPage, texts, nPages) {
  const cands = [];
  linesByPage.forEach((lines, pi) => {
    const hits = lines.map(l => l.text.match(/^(.{3,80}?)[\s.·…_-]{2,}(\d{1,4})$/)).filter(Boolean);
    if (hits.length >= 8) for (const m of hits) cands.push({ t: cleanTitle(m[1].replace(/[.·…_-]+$/, "")), n: Number(m[2]), from: pi });
  });
  if (cands.length < 8) return null;
  // la página impresa no siempre coincide con la del PDF (portadas…): se busca el desplazamiento que más acierta
  let best = { off: 0, score: -1 };
  for (let off = -10; off <= 40; off++) {
    let score = 0;
    for (const c of cands.slice(0, 120)) {
      const i = c.n + off - 1;
      if (i >= 0 && i < nPages && texts[i] && texts[i].includes(normText(c.t).slice(0, 14))) score++;
    }
    if (score > best.score) best = { off, score };
  }
  if (best.score < Math.min(cands.length, 120) * 0.3) return null;
  return cands.map(c => ({ t: c.t, p: c.n + best.off })).filter(e => e.p >= 1 && e.p <= nPages);
}

// Títulos de las páginas: la línea de letra más grande, si destaca y está en la parte de arriba
function titlesByFont(linesByPage, heights) {
  const out = [];
  linesByPage.forEach((lines, pi) => {
    if (!lines.length) return;
    const sizes = lines.map(l => l.size).sort((a, b) => a - b), med = sizes[Math.floor(sizes.length / 2)] || 0;
    const top = lines.filter(l => l.y > heights[pi] * 0.45);
    if (!top.length) return;
    const big = top.reduce((a, b) => (b.size > a.size ? b : a));
    if (big.size >= med * 1.2 && big.text.length >= 2 && big.text.length <= 90 && /[a-záéíóúñ]/i.test(big.text)) out.push({ t: cleanTitle(big.text), p: pi + 1 });
  });
  return out;
}

async function outlineEntries(doc) {
  let ol = null;
  try { ol = await doc.getOutline(); } catch { return []; }
  if (!ol || !ol.length) return [];
  const out = [];
  const walk = async (items, depth) => {
    for (const it of items) {
      if (out.length > 5000) return;
      try {
        let dest = it.dest;
        if (typeof dest === "string") dest = await doc.getDestination(dest);
        if (Array.isArray(dest) && dest[0]) {
          const pi = typeof dest[0] === "number" ? dest[0] : await doc.getPageIndex(dest[0]);
          if (it.title && Number.isFinite(pi)) out.push({ t: cleanTitle(String(it.title)), p: pi + 1, depth });
        }
      } catch { /* marcador roto */ }
      if (it.items?.length) await walk(it.items, depth + 1);
    }
  };
  await walk(ol, 0);
  // si hay apartados (A, B, C… o «Boleros») y dentro las canciones, se quedan las hojas más profundas
  const maxD = Math.max(0, ...out.map(e => e.depth));
  const deep = out.filter(e => e.depth === maxD);
  return (deep.length >= out.length * 0.5 ? deep : out).map(({ t, p }) => ({ t, p }));
}

export async function analyzePdf(bytes, prog) {
  const doc = await openPdfBytes(bytes.slice());
  try {
    const n = Math.min(doc.numPages, MAX_PAGES);
    const texts = [], linesByPage = [], heights = [];
    for (let i = 1; i <= n; i++) {
      if (prog?.cancelled) throw new Error("Cancelado.");
      const page = await doc.getPage(i);
      heights.push(page.getViewport({ scale: 1 }).height);
      let lines = [];
      try { lines = pageLines(await page.getTextContent()); } catch { lines = []; }
      linesByPage.push(lines);
      texts.push(normText(lines.map(l => l.text).join(" ")).slice(0, MAX_PAGE_TEXT));
      page.cleanup?.();
      if (i % 5 === 0 || i === n) prog?.set(`Leyendo página ${i} de ${n}…`, i / n);
      if (i % 20 === 0) await new Promise(r => setTimeout(r, 0)); // que la pantalla respire
    }
    const hasText = texts.filter(Boolean).length >= Math.max(1, n * 0.2);
    let entries = [], src = "none";
    const ol = await outlineEntries(doc);
    if (ol.length >= 5) { entries = ol; src = "outline"; }
    else if (hasText) {
      const pi = printedIndex(linesByPage, texts, n);
      if (pi && pi.length >= 8) { entries = pi; src = "index"; }
      else { const tf = titlesByFont(linesByPage, heights); if (tf.length >= 3) { entries = tf; src = "titles"; } }
    }
    return { pages: n, texts: hasText ? texts : [], entries, src };
  } finally { destroyDoc(doc); }
}

/* ================= Abrir el archivo (el PDF no se guarda) ================= */
function pickWithInput() {
  return new Promise(res => {
    const inp = el("input", { type: "file", accept: "application/pdf,.pdf", hidden: true });
    inp.addEventListener("change", () => { res(inp.files[0] || null); inp.remove(); });
    inp.addEventListener("cancel", () => { res(null); inp.remove(); });
    document.body.append(inp); inp.click();
  });
}
// En Chrome de ordenador se usa el selector que deja recordar el archivo; en el resto, el normal
async function pickPdf() {
  if (window.showOpenFilePicker) {
    try {
      const [handle] = await window.showOpenFilePicker({ types: [{ description: "PDF", accept: { "application/pdf": [".pdf"] } }], multiple: false });
      return { file: await handle.getFile(), handle };
    } catch (e) { if (e?.name === "AbortError") return null; /* si falla, el selector normal */ }
  }
  const file = await pickWithInput();
  return file ? { file, handle: null } : null;
}
async function readPdfFile(file) {
  if (!/\.pdf$/i.test(file.name || "") && file.type !== "application/pdf") throw new Error(`«${file.name}» no es un PDF.`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  checkPdfBytes(bytes, file.name);
  return bytes;
}

// Sesión: el cancionero abierto mientras está la ventana de cancioneros (y se libera al cerrarla)
let session = null;
export function releaseSession() {
  if (session?.doc) destroyDoc(session.doc);
  session = null;
}
async function openSession(book) {
  if (session?.book.id === book.id) return session;
  releaseSession();
  let file = null, handle = book.handle || null;
  if (handle) {
    try {
      let perm = await handle.queryPermission?.({ mode: "read" });
      if (perm !== "granted") perm = await handle.requestPermission?.({ mode: "read" });
      if (perm === "granted") file = await handle.getFile();
    } catch { file = null; }
  }
  if (!file) {
    toast(`Elige el archivo del cancionero «${book.name}» (no se guarda en la app).`, 5000);
    const r = await pickPdf();
    if (!r) return null;
    file = r.file; handle = r.handle || handle;
  }
  const bytes = await readPdfFile(file);
  const hash = await fileHash(file);
  if (book.hash && (hash !== book.hash || (book.size && file.size !== book.size))) {
    const go = await confirmDialog("¿Es el mismo cancionero?", `«${file.name}» no parece el mismo archivo con el que se hizo el índice de «${book.name}» (cambia el tamaño o el contenido). Las páginas podrían no coincidir. ¿Usarlo igualmente?`, "Usarlo");
    if (!go) return null;
  }
  const doc = await openPdfBytes(bytes.slice());
  session = { book, bytes, doc, lib: null, thumbs: new Map() };
  // si el texto se perdió (al restaurar una copia) o el archivo se puede recordar ahora, se actualiza el registro
  if (handle && handle !== book.handle) { try { book.handle = handle; await dbPut("books", { ...book }); } catch { /* algunos navegadores no guardan el permiso */ } }
  return session;
}

/* ================= Añadir un cancionero ================= */
async function addBook(refresh) {
  const r = await pickPdf();
  if (!r) return;
  const prog = progressModal("Analizando el cancionero");
  try {
    const bytes = await readPdfFile(r.file);
    prog.set("Abriendo el PDF…", 0);
    const a = await analyzePdf(bytes, prog);
    const book = sanitizeBook({ id: uid("bk"), name: r.file.name.replace(/\.pdf$/i, ""), size: r.file.size, hash: await fileHash(r.file), pages: a.pages, entries: a.entries, text: a.texts, src: a.src, handle: r.handle });
    try { await dbPut("books", book); } catch { const { handle, ...rest } = book; await dbPut("books", rest); } // por si el navegador no deja guardar el permiso
    await bumpChanges(1);
    prog.close();
    const msg = a.entries.length
      ? `«${book.name}»: ${a.pages} páginas y ${a.entries.length} canciones (índice sacado de los ${SRC_LABEL[a.src]}). Revisa el índice si algo no cuadra.`
      : a.texts.length ? `«${book.name}»: ${a.pages} páginas. No se ha encontrado un índice: busca por la letra o ve por páginas, y añade las canciones al índice.`
        : `«${book.name}»: ${a.pages} páginas, sin texto (parece escaneado). Ve por páginas y apunta las canciones en el índice.`;
    toast(msg, 8000);
    refresh();
  } catch (e) { prog.close(); if (e.message !== "Cancelado.") toast("No se pudo analizar: " + e.message, 6000); }
}

/* ================= Buscar ================= */
export function searchBooks(books, q0, limit = 60) {
  const q = normText(q0);
  if (q.length < 2) return [];
  const words = q.split(" ");
  const out = [];
  for (const b of books) {
    b.entries.forEach((e, i) => {
      const t = normText(e.t);
      if (words.every(w => t.includes(w))) out.push({ kind: "title", book: b, entry: e, start: e.p, end: endOf(b, i), score: t.startsWith(q) ? 0 : 1 });
    });
  }
  out.sort((a, b) => a.score - b.score || a.entry.t.localeCompare(b.entry.t));
  if (q.length >= 4) {
    for (const b of books) {
      if (!b.hasText) continue;
      const first = b.entries.length ? b.entries[0].p : 1; // portada e índice impreso: no son letra
      b.text.forEach((t, pi) => {
        if (pi + 1 < first) return;
        const k = t.indexOf(q);
        if (k < 0 || out.length >= limit) return;
        const ei = entryAt(b, pi + 1);
        if (ei >= 0 && out.some(r => r.kind === "title" && r.book === b && r.entry === b.entries[ei])) return;
        out.push({ kind: "text", book: b, entry: ei >= 0 ? b.entries[ei] : null, start: ei >= 0 ? b.entries[ei].p : pi + 1, end: ei >= 0 ? endOf(b, ei) : pi + 1, page: pi + 1, snippet: t.slice(Math.max(0, k - 30), k + q.length + 30) });
      });
    }
  }
  return out.slice(0, limit);
}
const entryAt = (b, page) => { let r = -1; b.entries.forEach((e, i) => { if (e.p <= page) r = i; }); return r; };
function endOf(b, i) {
  const e = b.entries[i];
  const next = b.entries.slice(i + 1).find(x => x.p > e.p);
  return next ? Math.max(e.p, Math.min(next.p - 1, e.p + 9)) : Math.min(b.pages, e.p + 3);
}

/* ================= Sacar la canción ================= */
async function thumbOf(ses, n) {
  if (!ses.thumbs.has(n)) ses.thumbs.set(n, ses.doc.getPage(n).then(p => makeThumb(p, 120)));
  return ses.thumbs.get(n);
}
async function extractDialog(ses, { title = "", start = 1, end = start, tags = [], fromEntry = false } = {}, hooks = {}) {
  const N = ses.book.pages || ses.doc.numPages;
  const sel = new Set();
  for (let p = start; p <= end; p++) sel.add(p);
  let from = Math.max(1, start - 1);
  const titleIn = el("input", { type: "text", class: "full", value: title, placeholder: "Título de la canción" });
  const tagsIn = el("input", { type: "text", class: "full", value: [ses.book.name, ...tags].join(", ") });
  const goIn = el("input", { type: "number", min: 1, max: N, value: start, style: { width: "80px" } });
  const aiC = el("input", { type: "checkbox", checked: true });
  const addC = el("input", { type: "checkbox", checked: !fromEntry });
  const strip = el("div", { class: "sb-strip" });
  const info = el("div", { class: "muted small" });
  // 11.11: tocar una miniatura la enseña en grande (para leerla); debajo, el botón para incluirla o quitarla
  let shown = start;
  const bigCv = el("canvas", { class: "sb-big-cv" });
  const bigTitle = el("b");
  const bigBtn = el("button", { class: "btn", type: "button" });
  const big = el("div", { class: "sb-big" }, el("div", { class: "row sb-big-bar" }, bigTitle, bigBtn), el("div", { class: "sb-big-wrap" }, bigCv));
  let bigTok = 0;
  const showBig = async (p) => {
    shown = p;
    bigTitle.textContent = `Página ${p}`;
    bigBtn.textContent = sel.has(p) ? "✓ Incluida (tocar para quitarla)" : "+ Incluir esta página";
    bigBtn.classList.toggle("primary", !sel.has(p));
    const my = ++bigTok;
    try {
      const pg = await ses.doc.getPage(p);
      if (my !== bigTok) return;
      const w = Math.min(820, Math.max(320, (big.clientWidth || 700) - 4));
      const vp = pg.getViewport({ scale: 1 });
      const task = await renderToCanvas(pg, bigCv, (w / vp.width) * Math.min(2, window.devicePixelRatio || 1));
      await task.promise;
      bigCv.style.width = `${w}px`;
    } catch { /* sin vista */ }
  };
  bigBtn.addEventListener("click", () => { if (sel.has(shown)) sel.delete(shown); else sel.add(shown); draw(); showBig(shown); });
  const span = 10;
  const draw = () => {
    strip.innerHTML = "";
    const to = Math.min(N, from + span - 1);
    for (let p = from; p <= to; p++) {
      const img = el("img", { alt: `Página ${p}` });
      const cell = el("button", { class: "sb-thumb" + (sel.has(p) ? " on" : "") + (p === shown ? " shown" : ""), type: "button", title: "Ver en grande" }, img, el("span", { text: `${sel.has(p) ? "✓ " : ""}${p}` }));
      cell.addEventListener("click", () => { showBig(p); draw(); });
      strip.append(cell);
      thumbOf(ses, p).then(u => { img.src = u; }).catch(() => { img.alt = "sin vista previa"; });
    }
    const ps = [...sel].sort((a, b) => a - b);
    info.textContent = ps.length ? `Páginas elegidas: ${ps.join(", ")}. Toca una miniatura para verla en grande; debajo puedes incluirla o quitarla.` : "Toca una miniatura para verla en grande e inclúyela con el botón.";
  };
  const nav = (d) => { from = clamp(from + d, 1, Math.max(1, N - span + 1)); draw(); };
  goIn.addEventListener("change", () => { const p = clamp(Math.round(num(goIn.value, 1)), 1, N); from = Math.max(1, p - 1); draw(); showBig(p); });
  const body = el("div", { class: "f3-form" },
    el("div", { class: "field" }, el("label", { text: "Título" }), titleIn),
    el("div", { class: "row sb-nav" },
      el("button", { class: "btn small", type: "button", text: "◀◀", title: "10 páginas antes", onclick: () => nav(-span) }),
      el("button", { class: "btn small", type: "button", text: "◀", title: "Una página antes", onclick: () => nav(-1) }),
      el("label", { class: "inline" }, "Ir a la página ", goIn, ` de ${N}`),
      el("button", { class: "btn small", type: "button", text: "▶", title: "Una página después", onclick: () => nav(1) }),
      el("button", { class: "btn small", type: "button", text: "▶▶", title: "10 páginas después", onclick: () => nav(span) })),
    strip, info, big,
    el("div", { class: "field" }, el("label", { text: "Etiquetas (separadas por comas)" }), tagsIn),
    el("label", { class: "check" }, addC, " Apuntarla en el índice del cancionero"),
    el("label", { class: "check" }, aiC, " Después, preparar para la IA (instrucciones y hojas)"));
  draw();
  setTimeout(() => showBig(start), 60);
  const r = await dialog({ title: `Sacar canción · ${ses.book.name}`, help: "cancioneros", wide: true, body,
    buttons: [{ label: "Cancelar", value: null }, { label: "Crear pieza", primary: true, validate: () => { if (!sel.size) { toast("Elige al menos una página."); return false; } if (!titleIn.value.trim()) { toast("Escribe el título."); titleIn.focus(); return false; } return true; }, value: () => true }] });
  if (!r) return null;
  const pages = [...sel].sort((a, b) => a - b);
  const prog = progressModal("Creando la pieza");
  try {
    prog.set("Copiando las páginas…", 0.3);
    const piece = await pieceFromPages(ses, pages, titleIn.value.trim(), tagsIn.value.split(",").map(t => t.trim()).filter(Boolean));
    prog.close();
    if (addC.checked) { ses.book.entries.push({ t: titleIn.value.trim(), p: pages[0] }); ses.book = await saveBook(ses.book); session && (session.book = ses.book); }
    toast(`«${piece.title}» creada con ${pages.length} página(s).`, 4000);
    await hooks.refresh?.();
    return { piece, ai: aiC.checked };
  } catch (e) { prog.close(); console.error(e); toast("No se pudo crear: " + e.message, 6000); return null; }
}

// PDF nuevo con solo esas páginas (vectorial, como el original), comprobado antes de guardarlo
async function pieceFromPages(ses, pages, title, tags) {
  const { PDFDocument } = window.PDFLib;
  if (!ses.lib) ses.lib = await PDFDocument.load(ses.bytes, { ignoreEncryption: true });
  const out = await PDFDocument.create();
  const copied = await out.copyPages(ses.lib, pages.map(p => p - 1));
  copied.forEach(p => out.addPage(p));
  const bytes = await out.save();
  checkPdfBytes(bytes, title);
  const doc = await openPdfBytes(bytes.slice());
  const pdfId = uid("pdf");
  const piece = newPiece(title);
  piece.pdfId = pdfId;
  piece.tags = tags.slice(0, 30);
  try {
    if (doc.numPages !== pages.length) throw new Error("El PDF nuevo no tiene las páginas esperadas.");
    for (let i = 1; i <= doc.numPages; i++) {
      const pg = await doc.getPage(i), info = pageInfo(pg);
      piece.pages.push({ id: uid("pg"), src: { kind: "pdf", pdfId, index: i - 1, view: info.view, rotate: info.rotate }, w: info.w, h: info.h, objs: [] });
      if (i === 1) { try { piece.thumb = await makeThumb(pg); } catch { piece.thumb = ""; } }
    }
  } finally { destroyDoc(doc); }
  const clean = sanitizePiece(piece);
  if (!clean) throw new Error("No se pudo preparar la pieza.");
  await dbTx([{ store: "pdfs", value: { id: pdfId, name: `${title.slice(0, 120)}.pdf`, size: bytes.length, pageCount: pages.length, blob: new Blob([bytes], { type: "application/pdf" }) } }, { store: "pieces", value: clean }]);
  await bumpChanges(1);
  return clean;
}

/* ================= Editar el índice ================= */
async function editIndex(book) {
  const rows = el("div", { class: "sb-index" });
  const add = (e = { t: "", p: 1 }) => {
    const t = el("input", { type: "text", value: e.t, maxlength: 120, class: "full", placeholder: "Título" });
    const p = el("input", { type: "number", min: 1, max: book.pages || 9999, value: e.p, style: { width: "80px" } });
    const row = el("div", { class: "sb-irow" }, t, p, el("button", { class: "btn small danger", type: "button", text: "✕", title: "Quitar", onclick: () => row.remove() }));
    rows.append(row);
    return t;
  };
  book.entries.forEach(e => add(e));
  const filter = el("input", { type: "search", class: "full", placeholder: "Filtrar…" });
  filter.addEventListener("input", () => { const q = normText(filter.value); for (const r of rows.children) r.hidden = q && !normText(r.firstChild.value).includes(q); });
  const v = await dialog({ title: `Índice · ${book.name}`, help: "cancioneros", wide: true,
    body: el("div", {}, el("p", { class: "muted small", text: `${book.entries.length} canciones · sacado de los ${SRC_LABEL[book.src]}. Página = la del PDF (1 a ${book.pages}). Las canciones se ordenan por página al guardar.` }),
      el("div", { class: "row" }, filter, el("button", { class: "btn", type: "button", text: "+ Añadir canción", onclick: () => { add().focus(); rows.lastChild.scrollIntoView({ block: "nearest" }); } })), rows),
    buttons: [{ label: "Cancelar", value: null }, { label: "Guardar", primary: true, value: () => [...rows.children].map(r => ({ t: r.children[0].value, p: r.children[1].value })) }] });
  if (!v) return false;
  await saveBook({ ...book, entries: v, src: book.src === "none" ? "manual" : book.src });
  await bumpChanges(1);
  return true;
}

/* ================= Listado de canciones (11.11) ================= */
const collator = new Intl.Collator("es", { sensitivity: "base", numeric: true });
const firstLetter = (t) => { const c = normText(t).charAt(0); return /[a-z]/.test(c) ? c.toUpperCase() : "#"; };
// Canciones de los cancioneros elegidos: por cancionero (A-Z dentro de cada uno) o todas juntas A-Z
export function songList(books, { bookId = "", order = "book" } = {}) {
  const bs = books.filter(b => !bookId || b.id === bookId);
  const rows = [];
  for (const b of bs) b.entries.forEach((e, i) => rows.push({ book: b, entry: e, start: e.p, end: endOf(b, i) }));
  if (order === "az") return [...rows].sort((x, y) => collator.compare(x.entry.t, y.entry.t) || collator.compare(x.book.name, y.book.name));
  return [...rows].sort((x, y) => collator.compare(x.book.name, y.book.name) || collator.compare(x.entry.t, y.entry.t));
}
// Canciones ya sacadas a la biblioteca: mismo título y la etiqueta del cancionero
async function libraryKeys() {
  const keys = new Set();
  for (const p of await dbAll("pieces")) for (const t of p.tags || []) keys.add(`${normText(t)}|${normText(p.title)}`);
  return keys;
}
const inLib = (keys, r) => keys.has(`${normText(r.book.name)}|${normText(r.entry.t)}`);

// PDF para imprimir o compartir: dos columnas, con el cancionero y la página
async function listPdf(rows, order, keys) {
  const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
  const doc = await PDFDocument.create();
  const F = await doc.embedFont(StandardFonts.Helvetica), FB = await doc.embedFont(StandardFonts.HelveticaBold);
  const safe = (f, t) => { const s = String(t || ""); try { f.encodeText(s); return s; } catch { return [...s].map(ch => { try { f.encodeText(ch); return ch; } catch { return "?"; } }).join(""); } };
  const W = 595.28, H = 841.89, M = 40, GAP = 20, CW = (W - 2 * M - GAP) / 2, LH = 12.5, FS = 9;
  const fit = (f, t, size, max) => { let x = safe(f, t); while (x.length > 1 && f.widthOfTextAtSize(x, size) > max) x = x.slice(0, -2) + "…"; return x; };
  let page = null, col = 0, y = 0, pageNo = 0;
  const date = new Date().toLocaleDateString("es-ES");
  const newPage = () => {
    page = doc.addPage([W, H]); pageNo++; col = 0; y = H - M - 26;
    page.drawText(safe(FB, "Canciones de mis cancioneros"), { x: M, y: H - M, size: 13, font: FB });
    page.drawText(safe(F, `${rows.length} canciones · ${order === "az" ? "A-Z" : "por cancionero"} · ${date}`), { x: M, y: H - M - 13, size: 8.5, font: F, color: rgb(0.4, 0.4, 0.4) });
    page.drawText(String(pageNo), { x: W / 2 - 3, y: 22, size: 8, font: F, color: rgb(0.5, 0.5, 0.5) });
  };
  const nextLine = (h = LH) => { y -= h; if (y < M + 10) { if (col === 0) { col = 1; y = H - M - 26 - h; } else { newPage(); y -= h; } } };
  newPage();
  let last = null;
  for (const r of rows) {
    const head = order === "az" ? firstLetter(r.entry.t) : r.book.name;
    if (head !== last) {
      if (last !== null) nextLine(6);
      nextLine(order === "az" ? LH + 2 : LH + 4);
      const x = M + col * (CW + GAP);
      page.drawText(fit(FB, head + (order === "az" ? "" : `  (${r.book.entries.length})`), order === "az" ? 11 : 10.5, CW), { x, y, size: order === "az" ? 11 : 10.5, font: FB, color: rgb(0.08, 0.49, 0.41) });
      last = head;
    }
    nextLine();
    const x = M + col * (CW + GAP);
    const right = order === "az" ? `${r.book.name} · ${r.start}` : `${r.start}`;
    const rw = Math.min(CW * 0.45, F.widthOfTextAtSize(safe(F, right), FS));
    const rt = fit(F, right, FS, CW * 0.45);
    page.drawText(fit(F, r.entry.t, FS, CW - rw - 10), { x, y, size: FS, font: F });
    page.drawText(rt, { x: x + CW - F.widthOfTextAtSize(rt, FS), y, size: FS, font: F, color: rgb(0.35, 0.35, 0.35) });
  }
  return new Blob([await doc.save()], { type: "application/pdf" });
}

/* ================= Ventana principal ================= */
let VIEW = { bookId: "", order: "book" }; // se recuerda mientras la app esté abierta
// hooks: { openPiece(id), refresh(), prepare(piece) }
export async function songbooksDialog(hooks = {}) {
  let books = await getBooks();
  let keys = await libraryKeys();
  const q = el("input", { type: "search", class: "full", placeholder: "Busca por título o por una frase de la letra (sin acentos ni mayúsculas)…" });
  const results = el("div", { class: "sb-results" });
  const list = el("div", { class: "sb-books" });
  const showSel = el("select", { title: "Qué cancioneros" });
  const orderSel = el("select", { title: "Orden del listado" },
    el("option", { value: "book", text: "Por cancionero (A-Z)" }), el("option", { value: "az", text: "Todas A-Z" }));
  orderSel.value = VIEW.order;
  const count = el("span", { class: "muted small" });
  const pdfBtn = el("button", { class: "btn small", type: "button", text: "🖨 Listado en PDF", title: "PDF con el listado, para imprimirlo o compartirlo" });
  const listBar = el("div", { class: "row sb-listbar" }, el("label", { class: "inline" }, "Mostrar ", showSel), el("label", { class: "inline" }, "Orden ", orderSel), pdfBtn, count);
  const booksBox = el("details", { class: "sb-booksbox" }, el("summary"), list);
  let closeMain = null;
  const run = async (fn) => { try { await fn(); } catch (e) { console.error(e); toast(e.message, 6000); } };
  const open = async (book, opts) => run(async () => {
    const ses = await openSession(book);
    if (!ses) return;
    const r = await extractDialog(ses, opts, hooks);
    if (r?.piece) {
      if (r.ai && hooks.prepare) { closeMain?.(); await hooks.prepare(r.piece); }
      else { closeMain?.(); hooks.openPiece?.(r.piece.id); }
    }
  });
  // fila de una canción: título (✓ si ya está en la biblioteca) y, a la derecha, cancionero y página
  const rowBtn = (r, { snippet = "", showBook = true } = {}) => {
    const pages = `pág. ${r.start}${r.end > r.start ? `–${r.end}` : ""}`;
    return el("button", { class: "sb-res", type: "button", onclick: () => open(r.book, { title: r.entry?.t || "", start: r.start, end: r.end, fromEntry: Boolean(r.entry) }) },
      el("span", { class: "sb-res-t" }, r.entry && inLib(keys, r) ? el("span", { class: "sb-ok", title: "Ya está en la biblioteca", text: "✓ " }) : null, el("b", { text: r.entry ? r.entry.t : `Página ${r.page}` })),
      el("span", { class: "sb-res-w muted small", text: showBook ? `${r.book.name} · ${pages}` : pages }),
      snippet ? el("span", { class: "sb-res-snip muted small", text: `En la letra: «…${snippet}…»` }) : null);
  };
  // Con el buscador vacío: el listado completo; al escribir: los resultados
  const render = () => {
    results.innerHTML = "";
    const typing = q.value.trim().length >= 2;
    listBar.hidden = typing || !books.some(b => b.entries.length);
    results.classList.toggle("sb-listing", !typing);
    if (typing) {
      const res = searchBooks(books, q.value);
      if (!res.length) results.append(el("p", { class: "muted small", text: "Nada encontrado. Prueba con otra palabra del título o de la letra." }));
      for (const r of res) results.append(rowBtn(r, { snippet: r.kind === "text" ? r.snippet : "" }));
      return;
    }
    const rows = songList(books, VIEW);
    count.textContent = `${rows.length} canciones`;
    if (!rows.length) { if (books.length) results.append(el("p", { class: "muted small", text: "Los cancioneros aún no tienen canciones en su índice. Usa «Ver páginas» o «Índice» en «Mis cancioneros»." })); return; }
    let last = null;
    const frag = document.createDocumentFragment();
    for (const r of rows) {
      const head = VIEW.order === "az" ? firstLetter(r.entry.t) : r.book.name;
      if (head !== last) { frag.append(el("div", { class: "sb-head", text: VIEW.order === "az" ? head : `${head} (${r.book.entries.length})` })); last = head; }
      frag.append(rowBtn(r, { showBook: VIEW.order === "az" }));
    }
    results.append(frag);
  };
  const fillShow = () => {
    showSel.innerHTML = "";
    showSel.append(el("option", { value: "", text: "Todos los cancioneros" }), ...books.map(b => el("option", { value: b.id, text: b.name })));
    if (!books.some(b => b.id === VIEW.bookId)) VIEW.bookId = "";
    showSel.value = VIEW.bookId;
  };
  showSel.addEventListener("change", () => { VIEW.bookId = showSel.value; render(); });
  orderSel.addEventListener("change", () => { VIEW.order = orderSel.value; render(); });
  pdfBtn.addEventListener("click", () => run(async () => {
    const rows = songList(books, VIEW);
    if (!rows.length) { toast("No hay canciones en el listado."); return; }
    const blob = await listPdf(rows, VIEW.order, keys);
    const b = VIEW.bookId ? books.find(x => x.id === VIEW.bookId) : null;
    downloadBlob(blob, `Canciones${b ? " - " + b.name : ""}.pdf`);
    toast("Listado en PDF descargado");
  }));
  let tmr = null;
  q.addEventListener("input", () => { clearTimeout(tmr); tmr = setTimeout(render, 200); });
  const refresh = async () => {
    books = await getBooks();
    keys = await libraryKeys();
    fillShow();
    booksBox.querySelector("summary").textContent = `Mis cancioneros (${books.length})`;
    if (!books.length) booksBox.open = true;
    list.innerHTML = "";
    if (!books.length) list.append(el("p", { class: "muted small", text: "Aún no hay cancioneros. Añade uno: la app lee el PDF una vez, guarda su índice y lo suelta." }));
    for (const b of books) {
      list.append(el("div", { class: "sb-book" },
        el("div", {}, el("b", { text: b.name }), el("div", { class: "muted small", text: `${b.pages} páginas · ${b.entries.length} canciones (${SRC_LABEL[b.src]})${b.hasText ? "" : " · sin texto: búsqueda solo por título"}${b.handle ? " · el navegador recuerda el archivo" : ""} · ${fmtDate(b.updatedAt)}` })),
        el("div", { class: "row" },
          el("button", { class: "btn small", type: "button", text: "Ver páginas", onclick: () => open(b, { start: 1, end: 0 }) }),
          el("button", { class: "btn small", type: "button", text: "Índice", onclick: () => run(async () => { if (await editIndex(b)) await refresh(); }) }),
          el("button", { class: "btn small", type: "button", text: "Volver a leer", title: "Vuelve a leer el PDF (texto e índice). Tus cambios en el índice se pierden.", onclick: () => run(async () => {
            if (b.entries.length && !(await confirmDialog("Volver a leer", `Se rehará el índice de «${b.name}» y se perderán los cambios que hayas hecho a mano. ¿Seguir?`, "Volver a leer"))) return;
            const ses = await openSession(b); if (!ses) return;
            const prog = progressModal("Leyendo el cancionero");
            try { const a = await analyzePdf(ses.bytes, prog); await saveBook({ ...b, pages: a.pages, entries: a.entries, text: a.texts, src: a.src }); prog.close(); await refresh(); toast(`${a.entries.length} canciones en el índice.`); }
            catch (e) { prog.close(); if (e.message !== "Cancelado.") throw e; }
          }) }),
          el("button", { class: "btn small danger", type: "button", text: "Quitar", onclick: () => run(async () => {
            if (!(await confirmDialog("Quitar cancionero", `¿Quitar «${b.name}» de la app? Se borra su índice; el PDF sigue en tu equipo y las piezas que sacaste no se tocan.`, "Quitar", true))) return;
            if (session?.book.id === b.id) releaseSession();
            await dbDel("books", b.id); await bumpChanges(1); await refresh();
          }) }))));
    }
    list.append(el("div", { class: "row" }, el("button", { class: "btn primary", type: "button", text: "+ Añadir cancionero (PDF)", onclick: () => run(() => addBook(refresh)) })),
      el("p", { class: "muted small", text: "El PDF del cancionero no se guarda en la app: solo su índice y su texto para buscar. Para sacar una canción se vuelve a abrir el archivo (en Chrome de ordenador, la app lo recuerda y solo pide permiso) y al cerrar esta ventana se libera la memoria." }));
    render();
  };
  await refresh();
  const body = el("div", { class: "f3-form sb-main" }, q, listBar, results, booksBox);
  try {
    await dialog({ title: "📚 Cancioneros", help: "cancioneros", wide: true, body, onOpen: (content) => { closeMain = () => content.closest(".modal-backdrop")?.querySelector(".modal-header .modal-close")?.click(); } });
  } finally { releaseSession(); }
}
