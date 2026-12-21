// Editor de una pieza: vista continua de páginas, objetos, selección múltiple, portapapeles e historial
import { $, $$, el, svg, uid, clone, debounce, clamp, toast, dialog, promptDialog, openUrl, normalizeUrl, isHttpUrl, wireDropdown } from "./util.js";
import { dbPut, bumpChanges, getSettings, saveSettings } from "./db.js";
import { getPdfDoc, renderToCanvas } from "./pdfjs.js";
import { HL_COLORS, TEXT_COLORS } from "./objects.js";
import { renderObj, objBox, moveObj, resizeObj, simplify, styleOf, setClipResolver, setImageResolver, cropToZone, boxInside, boxesTouch, pageToHole, interBox, isVcut } from "./objects.js";
import { storeImage, imageUrl, imageObj, prepareImage } from "./images.js";
import { cropDialog, processImage, visibleCrop } from "./photo.js";
import { dbGet } from "./db.js";
import { A4 } from "./model.js";
import { openOrganizer, closeOrganizer, organizerOpen } from "./organizer.js";
import { pieceThumb } from "./thumbs.js";
import { clipUrl } from "./clips.js";
import { chordLibrary, chordPreviewSvg, openChordEditor, saveChordToLibrary, isCustomChord, deleteChordFromLibrary, loadChordLibrary } from "./chords.js";
import { blankPage, blankPageOriented, pagePdfId, findTempoInText } from "./model.js";
import { exportPiecePdf } from "./exportpdf.js";
import { nearestTabLine } from "./vector.js";
import { measureList, rowXs, rowGeo, detectBars, rowFromBox, buildPracticePanel } from "./practice.js";
import { marksForm, strumDialog, boxesRowDialog, boxCellDialog } from "./tools4.js";
import { boxesLayout, sanitizeBoxesObj, sanitizeStrumObj } from "./music.js";
import { defaultNotes, loadVex, notesFretSlot, notesSlotAt, notesNextCol, setFret, absorbLooseFrets, KEYS as NOTE_KEYS } from "./notes.js";
import { openNotesEditor } from "./notesedit.js";
import { sanitizePractice, duplicatePiece } from "./model.js";
import { transposeObj, transposePiece, guessKey, keyName, useFlats, missingDiagrams } from "./transpose.js";
import { tempoFields, readTempo, applyTempo } from "./tempo.js";
import { pieceIssues, issuesSig } from "./checks.js";
import { wireTagInput } from "./tags.js";
import { driveConnected, uploadPdf } from "./drive.js";
import { staffDialog, emptyChordsFor, defaultStaff, neckDialog, defaultNeck, chordRowDialog, buildChordRow, templateDialog, templateObjs, buildNeckPanel } from "./tools3.js";

setClipResolver(clipUrl);
setImageResolver(imageUrl);
const MARK = "⟦partituras⟧"; // marca que se deja en el portapapeles del sistema al copiar dentro de la app

const S = {
  piece: null, settings: null, zoom: 1, fitMode: true, tool: "select", pending: null,
  sel: null,            // { pageId, ids: Set }
  zone: null,           // { pageId, x, y, w, h } — zona marcada con la herramienta «Zona»
  drag: null, draw: null, lastPress: null, inline: null,
  undo: [], redo: [], locked: false,
  pageEls: new Map(),   // pageId -> { div, canvas, svgEl, objLayer, tmpLayer, selLayer, ... }
  observer: null, onClose: null, opts: {}, noSave: false, pastedAt: 0,
};
let clipboard = null;   // { objs, pageId, pieceId } — se conserva al cambiar de pieza
const HISTORY_MAX = 120;
const TOOLS_DRAW = ["line", "arrow", "rect", "ellipse"];

/* ================= Apertura / cierre ================= */
export async function openEditor(piece, onClose, opts = {}) {
  S.piece = piece; S.onClose = onClose; S.opts = opts; S.noSave = false;
  S.tr = { k: 0, capo: piece.capo || 0 }; trCache = null; // 11.3: tono de la vista (no se guarda)
  S.settings = await getSettings();
  S.undo = []; S.redo = []; S.sel = null; S.zone = null; S.pending = null; S.locked = false;
  await loadChordLibrary();
  $("#hlRow")?._sync?.();
  syncToolInputs();
  setTool("select");
  setLocked(false);
  $("#edTitle").textContent = piece.title;
  setSaveState("");
  buildPages();
  requestAnimationFrame(() => fitZoom());
  updateHistoryButtons();
  updateSelUi();
  if (opts.organizer && !noEdit()) setTimeout(() => openPagesOrganizer(opts.organizer), 50);
  // fase 10: las piezas se abren en modo ver (tocar no edita) salvo que se pida editar; ✏️ Editar muestra las herramientas
  const mode = S.settings.openMode ?? (S.settings.readOnTouch === 0 ? 0 : 2); // 0 = editar, 1 = ver solo en tablet y móvil, 2 = ver siempre
  const view = noEdit() || (!opts.organizer && !opts.edit && (mode === 2 || (mode === 1 && isTouchDevice())));
  document.body.classList.toggle("no-edit", noEdit());
  applyToolLast();
  setLocked(view);
  if (view && isTouchDevice() && !S.viewHintShown) { S.viewHintShown = true; toast(noEdit() ? "En el móvil y la tablet se ve, se escucha y se practica (para editar, el ordenador). Toca un pentagrama escrito para escucharlo." : "Modo ver: tocar no edita. «✏️ Editar» para cambiar algo; «📖 Atril» para tocar con el pedal.", 5000); }
  if (!opts.organizer) setTimeout(() => { if (S.piece === piece) reviewPiece({ auto: true }); }, 450); // 11.20: avisar de cosas raras al abrir
  if (opts.practice) setTimeout(() => openPractice(), 200);
  if (opts.atril) setTimeout(() => setAtril(true), 200);
  if (opts.notes && !noEdit()) setTimeout(() => { if (S.piece === piece) openNotesOf(0); }, 250); // fase 14: hoja nueva «Pentagrama editable»
}
const isTouchDevice = () => matchMedia("(pointer: coarse)").matches && !matchMedia("(pointer: fine)").matches;
// 11.25: en móvil y tablet solo se ve, se escucha y se practica (editar con el dedo movía cosas sin querer).
// Ajustes → «Permitir editar en este móvil o tablet» lo quita.
const noEdit = () => isTouchDevice() && !S.settings?.touchEdit;

export async function closeEditor() {
  if (S.atril) setAtril(false);
  closePractice();
  await closeOrganizer();
  finishInline(true);
  saveDeb.flush();
  await saving;
  // portada actualizada si se ha cambiado algo (también en piezas en blanco con plantilla)
  if (S.piece && S.undo.length && !S.noSave) {
    try { S.piece.thumb = await pieceThumb(S.piece); await dbPut("pieces", S.piece); } catch (e) { console.warn("portada", e); }
  }
  if (S.observer) S.observer.disconnect();
  for (const pe of S.pageEls.values()) { try { pe.task?.cancel(); } catch { /* nada */ } }
  S.pageEls.clear();
  $("#pages").innerHTML = "";
  $("#chordPanel").hidden = true;
  const p = S.piece; S.piece = null;
  return p;
}
export function editorActive() { return Boolean(S.piece); }

/* ================= Guardado automático ================= */
function setSaveState(t) { $("#edSave").textContent = t; }
let saving = Promise.resolve();
function doSave() {
  if (!S.piece || S.noSave) return saving;
  const piece = S.piece;
  piece.updatedAt = Date.now();
  saving = saving.then(async () => {
    try {
      await dbPut("pieces", piece);
      await bumpChanges(1);
      setSaveState("Guardado ✓");
    } catch (e) {
      console.error(e);
      setSaveState("⚠ No se pudo guardar");
      toast("No se pudo guardar: " + (e?.message || e));
    }
  });
  return saving;
}
const saveDeb = debounce(doSave, 700);
function changed() { setSaveState("Guardando…"); saveDeb(); }

/* ================= Páginas ================= */
function pageById(id) { return S.piece.pages.find(p => p.id === id); }
function pageIndex(id) { return S.piece.pages.findIndex(p => p.id === id); }

function buildPages() {
  const host = $("#pages");
  host.innerHTML = "";
  if (S.observer) S.observer.disconnect();
  S.pageEls.clear();
  S.observer = new IntersectionObserver(entries => {
    for (const e of entries) {
      const pe = [...S.pageEls.values()].find(x => x.div === e.target);
      if (!pe) continue;
      pe.visible = e.isIntersecting;
      if (e.isIntersecting) scheduleRender(pe);
    }
  }, { rootMargin: "900px 0px" });

  const n = S.piece.pages.length;
  S.piece.pages.forEach((pg, i) => {
    const div = el("div", { class: "page", "data-page": pg.id });
    const canvas = el("canvas", { class: "page-canvas" });
    const svgEl = svg("svg", { class: "page-svg", viewBox: `0 0 ${pg.w} ${pg.h}`, preserveAspectRatio: "none" });
    const objLayer = svg("g", { class: "obj-layer" });
    const tmpLayer = svg("g", { class: "tmp-layer" });
    const selLayer = svg("g", { class: "sel-layer" });
    const baseLayer = svg("g", { class: "base-holes" }); // huecos cortados del fondo PDF
    const zoneLayer = svg("g", { class: "zone-layer" });
    const playLayer = svg("g", { class: "play-layer" }); // bucle resaltado y cursor de la práctica
    svgEl.append(baseLayer, objLayer, playLayer, selLayer, zoneLayer, tmpLayer);
    if (pg.src.kind === "pdf") div.append(canvas);
    const foot = el("div", { class: "page-foot" },
      el("span", { class: "muted small", text: `Hoja ${i + 1} de ${n}` }),
      el("button", { class: "btn small edit-only", type: "button", text: "", title: "Añadir una hoja en blanco vertical debajo", onclick: () => addBlankAfter(pg.id, "v") }, "+ ", el("span", { class: "lbl", text: "Hoja " }), "vertical"),
      el("button", { class: "btn small edit-only", type: "button", text: "", title: "Añadir una hoja en blanco horizontal debajo", onclick: () => addBlankAfter(pg.id, "h") }, "+ ", el("span", { class: "lbl", text: "Hoja " }), "horizontal"),
      el("button", { class: "btn small edit-only", type: "button", text: "+ Plantilla…", title: "Añadir debajo una hoja con tablatura, pentagrama, diagramas o mástiles en blanco", onclick: () => addTemplateAfter(pg.id) }),
      el("button", { class: "btn small danger edit-only", type: "button", text: "", title: "Eliminar esta hoja", onclick: () => deletePage(pg.id) }, "Eliminar", el("span", { class: "lbl", text: " hoja" })));
    div.append(svgEl, foot);
    host.append(div);
    const pe = { pageId: pg.id, div, canvas, svgEl, baseLayer, objLayer, tmpLayer, selLayer, zoneLayer, playLayer, renderedZoom: 0, task: null, visible: false };
    S.pageEls.set(pg.id, pe);
    attachPageEvents(pe);
    renderPageObjs(pg.id);
    S.observer.observe(div);
  });
  applyZoomSizes();
}

function addBlankAfter(pageId, orient = "v") {
  closePractice();
  const i = pageIndex(pageId);
  const np = blankPageOriented(orient);
  commitPages(pages => pages.splice(i + 1, 0, np));
  requestAnimationFrame(() => S.pageEls.get(np.id)?.div.scrollIntoView({ behavior: "smooth", block: "start" }));
  toast(`Hoja ${orient === "h" ? "horizontal" : "vertical"} añadida (Ctrl+Z para deshacer)`);
}
async function addTemplateAfter(pageId) {
  closePractice();
  const r = await templateDialog();
  if (!r) return;
  const i = pageIndex(pageId);
  const np = blankPageOriented(r.orient);
  np.objs = templateObjs(r.kind, np, { title: r.head });
  commitPages(pages => pages.splice(i + 1, 0, np));
  requestAnimationFrame(() => S.pageEls.get(np.id)?.div.scrollIntoView({ behavior: "smooth", block: "start" }));
  toast("Hoja con plantilla añadida (Ctrl+Z para deshacer)");
}
function deletePage(pageId) {
  if (S.piece.pages.length <= 1) { toast("Una pieza necesita al menos una hoja."); return; }
  const i = pageIndex(pageId);
  commitPages(pages => pages.splice(i, 1));
  toast(`Hoja ${i + 1} eliminada (Ctrl+Z para deshacer)`);
}

function applyZoomSizes() {
  for (const pe of S.pageEls.values()) {
    const pg = pageById(pe.pageId);
    pe.div.style.width = `${pg.w * S.zoom}px`;
    pe.div.style.height = `${pg.h * S.zoom}px`;
  }
  $("#zoomLabel").textContent = `${Math.round(S.zoom * 100 / (96 / 72))}%`;
  refreshSelection(); drawZone();
  rerenderVisibleDeb();
}

const rerenderVisibleDeb = debounce(() => {
  for (const pe of S.pageEls.values()) if (pe.visible) scheduleRender(pe);
}, 180);

let renderChain = Promise.resolve();
function scheduleRender(pe) {
  const pg = pageById(pe.pageId);
  if (!pg || pg.src.kind !== "pdf") return;
  if (Math.abs(pe.renderedZoom - S.zoom) < 0.001 || pe.pendingZoom === S.zoom) return;
  pe.pendingZoom = S.zoom;
  renderChain = renderChain.then(() => renderPageCanvas(pe)).catch(err => console.error("Render", err));
}
async function renderPageCanvas(pe) {
  if (!S.piece || !S.pageEls.has(pe.pageId) || S.pageEls.get(pe.pageId) !== pe) return;
  const pg = pageById(pe.pageId);
  const zoom = S.zoom;
  const dpr = window.devicePixelRatio || 1;
  let scale = zoom * dpr;
  scale = Math.min(scale, 5000 / pg.w, Math.sqrt(22e6 / (pg.w * pg.h)));
  const doc = await getPdfDoc(pagePdfId(S.piece, pg));
  const page = await doc.getPage(pg.src.index + 1);
  const off = document.createElement("canvas");
  const task = await renderToCanvas(page, off, scale);
  pe.task = task;
  try { await task.promise; } catch (e) { if (e?.name === "RenderingCancelledException") return; throw e; }
  pe.task = null;
  if (S.pageEls.get(pe.pageId) !== pe) return;
  pe.canvas.width = off.width; pe.canvas.height = off.height;
  pe.canvas.getContext("2d").drawImage(off, 0, 0);
  pe.renderedZoom = zoom;
  pe.pendingZoom = null;
  off.width = off.height = 0;
}

/* ================= Zoom ================= */
function fitZoom() {
  if (!S.piece) return;
  const host = $("#pages");
  const maxW = Math.max(...S.piece.pages.map(p => p.w), 100);
  const avail = Math.max(200, host.clientWidth - 32);
  S.zoom = clamp(avail / maxW, 0.3, 1.7); // en pantallas anchas no se hace gigante
  S.fitMode = true;
  applyZoomSizes();
}
function setZoom(z, anchorEvt) {
  const old = S.zoom;
  const nz = clamp(z, 0.3, 6);
  if (Math.abs(nz - old) < 0.0001) return;
  const cy = anchorEvt ? anchorEvt.clientY : window.innerHeight / 2;
  const docY = window.scrollY + cy;
  const topOfPages = $("#pages").getBoundingClientRect().top + window.scrollY;
  S.zoom = nz; S.fitMode = false;
  applyZoomSizes();
  window.scrollTo({ top: topOfPages + (docY - topOfPages) * (nz / old) - cy });
}
window.addEventListener("resize", debounce(() => { if (S.piece && S.fitMode) fitZoom(); }, 150));

/* ================= Objetos ================= */
function renderPageObjs(pageId) {
  const pe = S.pageEls.get(pageId), pg = pageById(pageId);
  if (!pe || !pg) return;
  pe.objLayer.innerHTML = "";
  for (const o of pg.objs) pe.objLayer.append(renderObj(trView(o)));
  pe.baseLayer.innerHTML = "";
  for (const h of pg.holes || []) pe.baseLayer.append(svg("rect", { x: h.x, y: h.y, width: h.w, height: h.h, fill: "#fff" }));
  if (S.sel?.pageId === pageId) refreshSelection();
  numberMeasures();
}
function gOf(pageId, oid) { return S.pageEls.get(pageId)?.objLayer.querySelector(`[data-oid="${oid}"]`); }
function rerenderObj(pageId, o) {
  const pe = S.pageEls.get(pageId);
  const old = gOf(pageId, o.id);
  const n = renderObj(trView(o));
  if (old) old.replaceWith(n); else pe.objLayer.append(n);
}
/* ---------- 11.3: cambio de tono de la vista (la pieza guardada no cambia) ---------- */
let trCache = null;
function trInfo() {
  const key = S.piece ? guessKey(S.piece) : null;
  const k = S.tr?.k || 0, capo = S.tr?.capo || 0;
  if (!key) return { has: false, k: 0, capo };
  const shown = (key.pc + k + 120) % 12, sounds = (shown + capo) % 12;
  return { has: true, k, capo, key, flats: useFlats(shown, key.minor), soundFlats: useFlats(sounds, key.minor),
    orig: keyName(key.pc, key.minor, key.es), shown: keyName(shown, key.minor, key.es), sounds: keyName(sounds, key.minor, key.es) };
}
// Objeto tal y como se ve (con el tono cambiado)
function trView(o) { const t = trInfo(); return t.k ? transposeObj(o, t.k, t.flats, chordLibrary()) : o; }
// Pieza como se ve (para el vídeo) y como suena (para el acompañamiento: con la cejilla)
function trPieces() {
  const t = trInfo();
  const sig = `${t.k}|${t.capo}`;
  if (!trCache || trCache.piece !== S.piece || trCache.sig !== sig) {
    const lib = chordLibrary();
    trCache = { piece: S.piece, sig, view: t.k ? transposePiece(S.piece, t.k, t.flats, lib) : S.piece,
      sound: t.k + t.capo ? transposePiece(S.piece, t.k + t.capo, t.soundFlats, lib) : S.piece };
  }
  return trCache;
}
function setTr(k, capo = S.tr.capo) {
  k = ((Math.round(k) % 12) + 18) % 12 - 6; // de −5 a +6
  S.tr = { k, capo: clamp(Math.round(capo), 0, 11) };
  trCache = null;
  document.body.classList.toggle("tr-on", Boolean(S.tr.k || S.tr.capo));
  for (const pg of S.piece.pages) renderPageObjs(pg.id);
  const t = trInfo();
  const miss = t.k ? missingDiagrams(S.piece, t.k, t.flats, chordLibrary()) : [];
  if (miss.length) toast(`Sin diagrama en tu biblioteca para ${miss.slice(0, 4).join(", ")}${miss.length > 4 ? "…" : ""}: he movido la forma por el mástil (revísala).`, 6000);
  S.practice?.refresh?.();
}
async function saveTrCopy() {
  const t = trInfo();
  if (!t.k && !t.capo) { toast("Estás en el tono original: no hay nada que copiar."); return; }
  const suffix = t.capo ? `posiciones de ${t.shown}, cejilla ${t.capo}` : `en ${t.shown}`;
  const view = transposePiece(S.piece, t.k, t.flats, chordLibrary());
  const copy = await duplicatePiece({ ...view, title: `${S.piece.title} (${suffix})`, capo: t.capo || undefined });
  copy.title = `${S.piece.title} (${suffix})`;
  if (t.capo) copy.capo = t.capo; else delete copy.capo;
  await dbPut("pieces", copy);
  await bumpChanges(1);
  toast(`Guardada en la biblioteca: «${copy.title}». La original no cambia.`, 5000);
}
async function saveCapo(capo) { S.piece.capo = capo || undefined; if (!capo) delete S.piece.capo; changed(); }
function findObj(pageId, oid) { return pageById(pageId)?.objs.find(o => o.id === oid); }
function boxOf(pageId, o) { return objBox(o, gOf(pageId, o.id)); }
function unionBox(boxes) {
  const x = Math.min(...boxes.map(b => b.x)), y = Math.min(...boxes.map(b => b.y));
  return { x, y, w: Math.max(...boxes.map(b => b.x + b.w)) - x, h: Math.max(...boxes.map(b => b.y + b.h)) - y };
}

/* ---------- Historial (por pieza; una acción puede tocar varias hojas) ---------- */
function commit(pageIds, mutate, { key = null } = {}) {
  const ids = Array.isArray(pageIds) ? pageIds : [pageIds];
  const snap = (id) => { const pg = pageById(id); return clone({ objs: pg.objs, holes: pg.holes || [] }); };
  const before = {};
  for (const id of ids) before[id] = snap(id);
  mutate(...ids.map(id => pageById(id).objs));
  for (const id of ids) { const pg = pageById(id); if (pg.holes && !pg.holes.length) delete pg.holes; }
  const after = {};
  let same = true;
  for (const id of ids) { after[id] = snap(id); if (JSON.stringify(after[id]) !== JSON.stringify(before[id])) same = false; }
  if (same) return;
  const last = S.undo[S.undo.length - 1];
  const now = Date.now();
  if (key && last && last.key === key && now - last.time < 1500) {
    // cambios seguidos de estilo se agrupan en un solo paso de deshacer
    Object.assign(last.after, after); last.time = now;
  } else {
    S.undo.push({ kind: "objs", before, after, key, time: now });
    if (S.undo.length > HISTORY_MAX) S.undo.shift();
  }
  S.redo = [];
  for (const id of ids) renderPageObjs(id);
  updateHistoryButtons();
  changed();
}
function commitPages(mutate) {
  const before = clone(S.piece.pages);
  mutate(S.piece.pages);
  S.undo.push({ kind: "pages", before, after: clone(S.piece.pages), time: Date.now() });
  if (S.undo.length > HISTORY_MAX) S.undo.shift();
  S.redo = [];
  clearSel();
  buildPages();
  updateHistoryButtons();
  changed();
}
function applyHistory(entry, dir) {
  const state = dir === "undo" ? entry.before : entry.after;
  if (entry.kind === "objs") {
    let first = null;
    for (const [pid, objs] of Object.entries(state)) {
      const pg = pageById(pid); if (!pg) continue;
      pg.objs = clone(objs.objs);
      if (objs.holes?.length) pg.holes = clone(objs.holes); else delete pg.holes;
      renderPageObjs(pid);
      first = first || pid;
    }
    if (S.sel) { S.sel.ids = new Set([...S.sel.ids].filter(id => findObj(S.sel.pageId, id))); if (!S.sel.ids.size) clearSel(); else refreshSelection(); }
    if (first) scrollToPageIfHidden(first);
  } else {
    S.piece.pages = clone(state);
    clearSel();
    buildPages();
  }
  updateSelUi();
  changed();
}
function undo() { const e = S.undo.pop(); if (!e) return; applyHistory(e, "undo"); S.redo.push(e); updateHistoryButtons(); }
function redo() { const e = S.redo.pop(); if (!e) return; applyHistory(e, "redo"); S.undo.push(e); updateHistoryButtons(); }
function updateHistoryButtons() { $("#undoBtn").disabled = !S.undo.length; $("#redoBtn").disabled = !S.redo.length; }
function scrollToPageIfHidden(pageId) {
  const pe = S.pageEls.get(pageId); if (!pe) return;
  const r = pe.div.getBoundingClientRect();
  if (r.bottom < 60 || r.top > window.innerHeight) pe.div.scrollIntoView({ block: "center" });
}

/* ---------- Selección ---------- */
function selObjs() { return S.sel ? [...S.sel.ids].map(id => findObj(S.sel.pageId, id)).filter(Boolean) : []; }
function single() { const a = selObjs(); return a.length === 1 ? a[0] : null; }
function select(pageId, ids, add = false) {
  if (S.zone) clearZone(false);
  const arr = Array.isArray(ids) ? ids : [ids];
  if (add && S.sel && S.sel.pageId === pageId) arr.forEach(id => S.sel.ids.add(id));
  else S.sel = { pageId, ids: new Set(arr) };
  if (!S.sel.ids.size) S.sel = null;
  refreshSelection(); updateSelUi();
}
function toggleSel(pageId, id) {
  if (!S.sel || S.sel.pageId !== pageId) { select(pageId, id); return; }
  if (S.sel.ids.has(id)) S.sel.ids.delete(id); else S.sel.ids.add(id);
  if (!S.sel.ids.size) S.sel = null;
  refreshSelection(); updateSelUi();
}
function clearSel() {
  for (const pe of S.pageEls.values()) pe.selLayer.innerHTML = "";
  S.sel = null; updateSelUi();
}
function refreshSelection() {
  for (const pe of S.pageEls.values()) pe.selLayer.innerHTML = "";
  const objs = selObjs();
  if (!objs.length) return;
  const pe = S.pageEls.get(S.sel.pageId);
  if (!pe) return;
  const z = S.zoom, pad = 3 / z;
  const dash = `${5 / z} ${4 / z}`;
  for (const o of objs) {
    const b = boxOf(S.sel.pageId, o);
    pe.selLayer.append(svg("rect", { class: "sel-rect", x: b.x - pad, y: b.y - pad, width: b.w + pad * 2, height: b.h + pad * 2, "stroke-width": 1.5 / z, "stroke-dasharray": dash }));
  }
  const o = single();
  if (o && !(o.crop && isVcut(o))) { // un trozo de pauta o mástil no se redimensiona (se descuadraría)
    const b = boxOf(S.sel.pageId, o);
    const hx = o.t === "line" ? o.x2 : b.x + b.w + pad, hy = o.t === "line" ? o.y2 : b.y + b.h + pad;
    pe.selLayer.append(svg("circle", { class: "sel-handle", cx: hx, cy: hy, r: 7 / z, "stroke-width": 1.5 / z, "data-handle": "1" }));
  }
}
function updateSelUi() {
  const objs = selObjs(), o = objs.length === 1 ? objs[0] : null;
  $("#ctxBar .sel-actions").hidden = !objs.length;
  $("#zoneActions").hidden = !S.zone;
  $("#ctxBar").hidden = !objs.length && !clipboard && !S.zone;
  $("#selCount").textContent = objs.length > 1 ? `${objs.length} elementos` : "";
  $("#selEdit").hidden = !o || !["text", "chord", "loop", "finger", "staff", "neck", "boxes", "strum", "notes"].includes(o.t);
  $("#selCrop").hidden = $("#selFitW").hidden = o?.t !== "image";
  $("#btnPaste").hidden = !clipboard || !!S.zone;
  // los controles de estilo muestran los valores del elemento seleccionado
  const st = o ? styleOf(o) : null;
  $("#setFont").value = st?.font ?? S.settings.fontSize;
  $("#setLine").value = st?.width ?? S.settings.lineWidth;
  $("#setColor").value = st?.color ?? S.settings.color;
  $("#setPatch").value = st?.fill ?? S.settings.patchColor;
  $("#setEraser").value = st?.eraser ?? S.settings.eraserSize;
  syncTextStyle(objs);
}
/* ---------- 11.20: estilo del texto (negrita, cursiva, subrayado, color, fluorescente) en la barra de selección ---------- */
function syncTextStyle(objs) {
  const box = $("#txtStyle"); if (!box) return;
  const texts = objs.filter(o => o.t === "text" && !o.tab);
  box.hidden = !texts.length;
  if (!texts.length) return;
  const f = texts[0];
  box.querySelector('[data-ts="bold"]').classList.toggle("active", Boolean(f.bold));
  box.querySelector('[data-ts="it"]').classList.toggle("active", Boolean(f.it));
  box.querySelector('[data-ts="ul"]').classList.toggle("active", Boolean(f.ul));
  box.querySelector('[data-ts="hl"]').classList.toggle("active", Boolean(f.hl));
  box.querySelectorAll("[data-tc]").forEach(b => b.classList.toggle("on", b.dataset.tc === (f.color || "").toLowerCase()));
}
function applyTextStyle(kind, value) {
  if (!S.sel) return;
  const texts = selObjs().filter(o => o.t === "text" && !o.tab);
  if (!texts.length) return;
  const first = texts[0], ids = new Set(texts.map(o => o.id));
  const on = kind === "color" ? value : kind === "hl" ? (first.hl ? null : (S.settings.hlColor || "#fff200")) : !first[kind];
  commit(S.sel.pageId, objs => {
    for (const t of objs) {
      if (!ids.has(t.id)) continue;
      if (kind === "color") t.color = value;
      else if (kind === "bold") t.bold = Boolean(on);
      else if (kind === "hl") { if (on) t.hl = on; else delete t.hl; }
      else if (on) t[kind] = 1; else delete t[kind];
    }
  });
  if (kind === "color") { S.settings.color = value; persistSettings(); }
  refreshSelection(); updateSelUi();
}
function buildTextStyleBar() {
  const box = $("#txtStyle"); if (!box) return;
  const b = (ts, html, title) => { const x = el("button", { class: "btn small ts-btn", type: "button", "data-ts": ts, title }); x.innerHTML = html; return x; };
  box.append(b("bold", "<b>N</b>", "Negrita"), b("it", "<i>C</i>", "Cursiva"), b("ul", "<u>S</u>", "Subrayado"),
    ...TEXT_COLORS.map(c => el("button", { class: "ts-col", type: "button", "data-tc": c, title: "Color del texto", style: { background: c } })),
    b("hl", "🖍", "Fluorescente detrás del texto (el color es el del rotulador: Dibujar → 🖍)"));
  box.addEventListener("click", (e) => {
    const t = e.target.closest("[data-ts], [data-tc]"); if (!t) return;
    if (t.dataset.tc) applyTextStyle("color", t.dataset.tc); else applyTextStyle(t.dataset.ts);
  });
}
// colores y ancho del rotulador, junto a su botón en «Dibujar»
function buildHlRow() {
  const row = $("#hlRow"); if (!row) return;
  const size = el("input", { type: "number", min: 4, max: 40, step: 1, value: S.settings?.hlSize || 12, title: "Ancho del rotulador (pt)", style: { width: "56px" } });
  const sync = () => row.querySelectorAll("[data-hc]").forEach(b => b.classList.toggle("on", b.dataset.hc === (S.settings?.hlColor || "#fff200")));
  row.append(...Object.entries(HL_COLORS).map(([n, c]) => el("button", { class: "ts-col hl-col", type: "button", "data-hc": c, title: `Rotulador ${n}`, style: { background: c } })), size);
  row.addEventListener("click", (e) => {
    const t = e.target.closest("[data-hc]"); if (!t || !S.settings) return;
    S.settings.hlColor = t.dataset.hc; persistSettings(); sync();
    if (S.tool !== "hl") setTool("hl");
  });
  size.addEventListener("change", () => { if (!S.settings) return; S.settings.hlSize = clamp(Math.round(Number(size.value) || 12), 4, 40); size.value = S.settings.hlSize; persistSettings(); });
  row._sync = () => { size.value = S.settings?.hlSize || 12; sync(); };
}

/* ================= Herramientas ================= */
function setTool(t) {
  S.tool = t;
  $$("#edTools [data-tool], #subTools [data-tool]").forEach(b => b.classList.toggle("active", b.dataset.tool === t));
  $("#pages").dataset.tool = t;
  showMeasures();
  for (const pe of S.pageEls.values()) pe.tmpLayer.innerHTML = "";
  if (t !== "zone" && S.zone) clearZone();
  if (t !== "select" && t !== "measures") closePractice(); // al ponerse a editar se cierra la barra de práctica
  if (t !== "select") clearSel(); // al entrar en «Zona» se suelta lo seleccionado: así el primer arrastre marca la zona
  if (t === "zone") toast("Zona: marca un rectángulo y arrástralo para moverlo (Ctrl = copia). Ctrl+C, Ctrl+X o Supr también valen.", 4500);
  if (t === "measures") toast("Compases: arrastra sobre una línea de la partitura. Arrastra los separadores para ajustarlos y toca un compás para sus opciones.", 5000);
  syncToolGroups();
}
function setPending(p, msg) {
  S.pending = p;
  $("#pages").dataset.tool = "place";
  if (msg) toast(msg);
}
function clearPending() { S.pending = null; $("#pages").dataset.tool = S.tool; }

// Modo ver (S.locked) / editar. Al editar aparecen las herramientas y «✓ Hecho»; en modo ver, «✏️ Editar».
function setLocked(v) {
  if (!v && noEdit()) { v = true; toast("En el móvil y la tablet no se edita (para evitar mover cosas sin querer). Usa el ordenador, o Más → Ajustes → «Permitir editar en este móvil o tablet».", 5000); }
  // 11.3: para editar se vuelve al tono original (si no, se editaría lo que no está guardado)
  if (!v && S.piece && S.tr?.k) { setTr(0); toast("Vuelves al tono original para editar. Para guardar otro tono: Practicar → Tono → Guardar copia."); }
  S.locked = v;
  document.body.classList.toggle("locked", v);
  requestAnimationFrame(measureToolBars);
  if (v) { finishInline(true); clearSel(); clearPending(); $("#chordPanel").hidden = true; closeToolPops(); if (S.tool && S.tool !== "select" && S.tool !== "measures") setTool("select"); }
  else absorbAllLoose();
}
// 11.22: al abrir la pieza (o pasar a editar), los números de traste sueltos que estén sobre la TAB de un pentagrama editable pasan a sus notas
async function absorbAllLoose() {
  const piece = S.piece; if (!piece) return;
  const todo = piece.pages.filter(pg => pg.objs.some(o => o.t === "text" && o.tab) && pg.objs.some(o => o.t === "notes" && o.tab));
  if (!todo.length) return;
  try { await loadVex(); } catch { return; }
  if (S.piece !== piece) return;
  for (const pg of todo) for (const o of pg.objs.filter(x => x.t === "notes" && x.tab)) absorbFor(pg.id, o.id);
}
/* ---------- Fase 10: herramientas en grupos (Dibujar, Música, Acordes, Insertar, Estilo) ----------
   11.12.1: cada grupo es un botón con su nombre. Al tocarlo se abre debajo (en tablet y móvil, encima de la
   barra) una fila flotante con sus herramientas, que se queda abierta mientras la usas. Se cierra tocando otra
   vez el grupo, con ✕, abriendo otro grupo o con Esc. La fila es hija directa de <body> en tablet y móvil:
   así Safari no la recorta ni la pinta detrás de la partitura ni la desplaza con el scroll de la barra. */
const TOUCH_MQ = window.matchMedia("(pointer: coarse), (max-width: 760px)");
const popOf = (g) => g._pop || g.querySelector(".tg-pop");
function closeToolPops() {
  $$(".tg").forEach(g => { const p = popOf(g); if (p) p.hidden = true; g.classList.remove("open"); g.querySelector(".tg-btn")?.setAttribute("aria-expanded", "false"); });
  const sb = $("#subTools"); if (sb) sb.hidden = true;
  document.body.classList.remove("tsub-open");
}
function openToolGroup(g) {
  closeToolPops();
  const sb = $("#subTools"), pop = popOf(g);
  if (!sb || !pop) return;
  pop.hidden = false; g.classList.add("open"); g.querySelector(".tg-btn")?.setAttribute("aria-expanded", "true");
  sb.hidden = false; document.body.classList.add("tsub-open");
  sb.querySelector(".tsub-scroll").scrollLeft = 0;
  measureToolBars();
}
function syncToolGroups() {
  $$(".tg[data-group]").forEach(g => {
    const act = popOf(g)?.querySelector(".btn.tool.active");
    g.querySelector(".tg-btn")?.classList.toggle("has-active", Boolean(act));
  });
}
function applyToolLast() { syncToolGroups(); } // ya no se repite la última herramienta: el grupo enseña su nombre
// alturas de la barra de abajo y de la fila del grupo, para colocar encima la barra de selección y los paneles
function measureToolBars() {
  const root = document.documentElement.style;
  const t = $("#edTools"), sb = $("#subTools");
  root.setProperty("--tools-h", `${(TOUCH_MQ.matches && t && !document.body.classList.contains("locked") ? t.offsetHeight : 0)}px`);
  root.setProperty("--tsub-h", `${(TOUCH_MQ.matches && sb && !sb.hidden ? sb.offsetHeight : 0)}px`);
}
let subToolsEl = null;
function placeSubTools() {
  const sb = subToolsEl; if (!sb) return;
  const host = TOUCH_MQ.matches ? document.body : $("#view-editor .ed-head");
  if (sb.parentElement !== host) host.append(sb);
  measureToolBars();
}
function wireToolGroups() {
  const sb = el("div", { id: "subTools", class: "tsub edit-only", hidden: true });
  const scroll = el("div", { class: "tsub-scroll" });
  const x = el("button", { class: "btn icon tsub-x", type: "button", text: "✕", title: "Cerrar este grupo (Esc o toca otra vez su botón)", "aria-label": "Cerrar el grupo" });
  sb.append(scroll, x);
  subToolsEl = sb;
  $$(".tg[data-group]").forEach(g => {
    const pop = g.querySelector(".tg-pop"), btn = g.querySelector(".tg-btn");
    g._pop = pop;
    pop.dataset.group = g.dataset.group;
    scroll.append(pop); // las herramientas viven en la fila flotante
    btn.addEventListener("click", (e) => { e.stopPropagation(); if (g.classList.contains("open")) closeToolPops(); else openToolGroup(g); });
  });
  x.addEventListener("click", () => closeToolPops());
  placeSubTools();
  TOUCH_MQ.addEventListener?.("change", placeSubTools);
  window.addEventListener("resize", () => requestAnimationFrame(measureToolBars));
  // Esc cierra la fila (salvo con una ventana abierta); no se corta el Esc: también quita la selección
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && $$(".tg.open").length && !document.querySelector(".modal-backdrop")) closeToolPops(); }, true);
}

function syncToolInputs() { updateSelUi(); }
const persistSettings = debounce(() => saveSettings(S.settings), 400);

/* ================= Eventos de página ================= */
function svgPoint(svgEl, evt) {
  const p = svgEl.createSVGPoint(); p.x = evt.clientX; p.y = evt.clientY;
  const m = svgEl.getScreenCTM();
  return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 };
}
function objIdFromTarget(t) {
  const g = t?.closest?.("[data-oid]");
  return g ? g.dataset.oid : null;
}
function pageElAt(clientX, clientY) {
  for (const n of document.elementsFromPoint(clientX, clientY)) {
    const d = n.closest?.(".page");
    if (d) return [...S.pageEls.values()].find(pe => pe.div === d) || null;
  }
  return null;
}

function attachPageEvents(pe) {
  const s = pe.svgEl;
  s.addEventListener("pointerdown", (evt) => onDown(pe, evt));
  s.addEventListener("pointermove", (evt) => onMove(pe, evt));
  s.addEventListener("pointerup", (evt) => onUp(pe, evt));
  s.addEventListener("pointercancel", () => cancelDrag());
  s.addEventListener("pointerleave", () => { if (S.tool === "eraser" && !S.draw) pe.tmpLayer.innerHTML = ""; });
}

function onDown(pe, evt) {
  if (!S.piece || evt.button > 0) return;
  const p = svgPoint(pe.svgEl, evt);
  const oid = objIdFromTarget(evt.target);

  // «✎ Signos» en la práctica: tocar un compás abre sus repeticiones, casillas y saltos
  if (S.signMode && S.practice?.isOpen() && !S.locked && !evt.shiftKey) {
    const m = measureAt(pe.pageId, p);
    if (m) { evt.preventDefault(); measureDialog(pe.pageId, m.rowId, p); return; }
  }
  // con la práctica abierta, tocar un compás lo elige como inicio (también en «Solo ver»)
  if (S.practice?.isOpen() && (S.locked || S.tool !== "measures") && !evt.shiftKey) {
    const m = measureAt(pe.pageId, p);
    if (m) { evt.preventDefault(); S.practice.setStart(m.n); return; }
  }
  if (S.locked) {
    if (oid) {
      const o = findObj(pe.pageId, oid);
      if (o?.t === "loop") { openLoop(o); evt.preventDefault(); }
      else if (o?.t === "notes" && !S.atril) { // 11.25: tocar un pentagrama escrito lo abre para escucharlo (un toque, no al deslizar)
        const x0 = evt.clientX, y0 = evt.clientY, t0 = Date.now(), pid = pe.pageId;
        const up = (ev) => { document.removeEventListener("pointerup", up); if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 10 && Date.now() - t0 < 600) listenNotes(pid, o.id); };
        document.addEventListener("pointerup", up);
      }
    }
    return;
  }
  if (S.inline) finishInline(true);
  evt.preventDefault();

  if (S.pending) { placePending(pe.pageId, p); return; }

  if (S.tool === "select") {
    if (evt.target.dataset?.handle && single()) {
      const o = single();
      S.drag = { type: "resize", pageId: pe.pageId, start: p, orig: clone(o), box0: boxOf(pe.pageId, o) };
      pe.svgEl.setPointerCapture(evt.pointerId);
      return;
    }
    // Alt+clic: selecciona lo que hay DEBAJO (cada Alt+clic baja una capa); útil con trozos superpuestos
    if (evt.altKey && oid) {
      const stack = [];
      for (const n of document.elementsFromPoint(evt.clientX, evt.clientY)) {
        const id = objIdFromTarget(n);
        if (id && !stack.includes(id) && n.closest(".page") === pe.div) stack.push(id);
      }
      const cur = S.sel?.pageId === pe.pageId && S.sel.ids.size === 1 ? [...S.sel.ids][0] : null;
      const i = stack.indexOf(cur);
      const next = stack[(i + 1) % stack.length];
      select(pe.pageId, next);
      toast(stack.length > 1 ? `Capa ${stack.indexOf(next) + 1} de ${stack.length} en ese punto (Alt+clic otra vez para la siguiente)` : "Ahí solo hay un elemento");
      return;
    }
    if (oid) {
      const o = findObj(pe.pageId, oid);
      if ((evt.ctrlKey || evt.metaKey) && o.t === "loop") { openLoop(o); return; }
      if (evt.shiftKey) { toggleSel(pe.pageId, oid); if (!S.sel?.ids.has(oid)) return; }
      else {
        const lp = S.lastPress;
        const dbl = lp && lp.oid === oid && performance.now() - lp.time < 450 && Math.hypot(evt.clientX - lp.x, evt.clientY - lp.y) < 8;
        if (dbl) { S.lastPress = null; select(pe.pageId, oid); editObject(pe.pageId, o, p); return; }
        if (!(S.sel && S.sel.pageId === pe.pageId && S.sel.ids.has(oid))) select(pe.pageId, oid);
        S.lastPress = { oid, time: performance.now(), x: evt.clientX, y: evt.clientY };
      }
      startMove(pe, p, evt);
      return;
    }
    // vacío: recuadro de selección
    if (!evt.shiftKey) clearSel();
    S.draw = { type: "marquee", pageId: pe.pageId, start: p, add: evt.shiftKey };
    pe.svgEl.setPointerCapture(evt.pointerId);
    return;
  }

  if (S.tool === "measures") {
    const o = oid ? findObj(pe.pageId, oid) : null;
    if (o?.t === "boxes") {
      if (o.meas === false) { toast("Esta fila de cajas no cuenta como compases (doble clic con «Selec.» → «Las cajas cuentan como compases»)."); return; }
      measureDialog(pe.pageId, o.id, p); return;
    }
    if (o?.t === "meas") {
      const sep = evt.target.dataset?.sep;
      if (sep !== undefined) S.drag = { type: "sep", pageId: pe.pageId, id: o.id, k: Number(sep), orig: clone(o), start: p, moved: false, client0: { x: evt.clientX, y: evt.clientY } };
      else S.drag = { type: "measmove", pageId: pe.pageId, id: o.id, orig: clone(o), start: p, moved: false, client0: { x: evt.clientX, y: evt.clientY } };
      pe.svgEl.setPointerCapture(evt.pointerId);
      return;
    }
    S.draw = { type: "measbox", pageId: pe.pageId, start: p };
    pe.svgEl.setPointerCapture(evt.pointerId);
    return;
  }
  if (S.tool === "zone") {
    const z = S.zone;
    const hh = evt.target?.dataset?.h;
    if (z && hh && z.pageId === pe.pageId) {
      S.drag = { type: "zoneresize", pageId: pe.pageId, h: hh, z0: { x: z.x, y: z.y, w: z.w, h: z.h }, start: p };
      pe.svgEl.setPointerCapture(evt.pointerId);
      return;
    }
    if (z && z.pageId === pe.pageId && p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h) { startZoneMove(pe, p, evt); return; }
    // lo que acabas de mover sigue seleccionado: se puede reajustar sin cambiar de herramienta
    if (oid && S.sel?.pageId === pe.pageId && S.sel.ids.has(oid)) { startMove(pe, p, evt); return; }
    clearZone(); if (S.sel) clearSel();
    S.draw = { type: "zonebox", pageId: pe.pageId, start: p };
    pe.svgEl.setPointerCapture(evt.pointerId);
    return;
  }
  if (S.tool === "tabnum") {
    const hitO = oid ? findObj(pe.pageId, oid) : null;
    if (hitO?.t === "text" && hitO.tab) { select(pe.pageId, hitO.id); startMove(pe, p, evt); S.drag.tabEdit = hitO; return; }
    const pg = pageById(pe.pageId);
    // 11.22: en la TAB de un pentagrama editable el número se guarda en la nota (va con ella y se realinea solo)
    for (let i = pg.objs.length - 1; i >= 0; i--) {
      const n0 = pg.objs[i]; if (n0.t !== "notes" || !n0.tab || !nearestTabLine(n0, p, 1.2)) continue;
      absorbFor(pe.pageId, n0.id);
      const n = findObj(pe.pageId, n0.id); if (!n) break;
      const sl = notesFretSlot(n, p);
      if (sl) { startNotesFret(pe.pageId, n.id, sl); return; }
      if (nearestTabLine(n, p)) { toast("Escribe antes la nota en el pentagrama (doble clic en él); luego toca su cuerda aquí."); return; }
    }
    let line = null;
    for (let i = pg.objs.length - 1; i >= 0 && !line; i--) line = nearestTabLine(pg.objs[i], p);
    if (!line) { toast("Toca sobre una línea de tablatura (si no hay, ponla con «Pauta»)."); return; }
    const o = { id: uid("o"), t: "text", tab: 1, x: r2(p.x), y: r2(line.y), size: Math.round(line.gap * 1.25 * 10) / 10, text: "", color: S.settings.color, font: "sans", bold: false };
    startInline(pe.pageId, o, true);
    return;
  }
  if (S.tool === "text") {
    const o = { id: uid("o"), t: "text", x: p.x, y: p.y + S.settings.fontSize * 0.35, size: S.settings.fontSize, text: "", color: S.settings.color, font: "sans", bold: true };
    startInline(pe.pageId, o, true);
    return;
  }
  if (S.tool === "pen" || S.tool === "eraser" || S.tool === "hl") {
    const eraser = S.tool === "eraser", hl = S.tool === "hl";
    const o = { id: uid("o"), t: "path", pts: [[r2(p.x), r2(p.y)]], w: eraser ? S.settings.eraserSize : hl ? (S.settings.hlSize || 12) : S.settings.lineWidth,
      color: eraser ? S.settings.patchColor : hl ? (S.settings.hlColor || "#fff200") : S.settings.color, kind: eraser ? "eraser" : hl ? "hl" : "pen" };
    S.draw = { type: "path", pageId: pe.pageId, o };
    pe.tmpLayer.innerHTML = ""; pe.tmpLayer.append(renderObj(o));
    pe.svgEl.setPointerCapture(evt.pointerId);
    return;
  }
  if (TOOLS_DRAW.includes(S.tool)) {
    let o;
    const st = S.settings;
    if (S.tool === "line" || S.tool === "arrow") o = { id: uid("o"), t: "line", x1: p.x, y1: p.y, x2: p.x, y2: p.y, w: st.lineWidth, color: st.color, arrow: S.tool === "arrow" ? 1 : 0 };
    else if (S.tool === "rect") o = { id: uid("o"), t: "rect", x: p.x, y: p.y, w: 0.5, h: 0.5, fill: st.patchColor };
    else o = { id: uid("o"), t: "ellipse", x: p.x, y: p.y, w: 0.5, h: 0.5, sw: st.lineWidth, color: st.color };
    S.draw = { type: "shape", pageId: pe.pageId, o, start: p };
    drawTmp(pe, o);
    pe.svgEl.setPointerCapture(evt.pointerId);
  }
}
const r2 = v => Math.round(v * 100) / 100;

function drawTmp(pe, o) {
  pe.tmpLayer.innerHTML = "";
  if (o.t === "zone") {
    pe.tmpLayer.append(svg("rect", { class: "zone-rect", x: o.x, y: o.y, width: o.w, height: o.h, "stroke-width": 1.5 / S.zoom, "stroke-dasharray": `${6 / S.zoom} ${4 / S.zoom}` }));
  } else pe.tmpLayer.append(renderObj(o));
}

/* ---------- Mover (con guías y paso a otra hoja) ---------- */
// 11.20: el rotulador casi recto queda recto (como al subrayar en papel con regla); Mayús lo fuerza
function straightHl(pts, w, force) {
  if (pts.length < 3) return pts;
  const [ax, ay] = pts[0], [bx, by] = pts[pts.length - 1], L = Math.hypot(bx - ax, by - ay);
  if (L < 4) return pts;
  const dev = Math.max(...pts.map(([x, y]) => Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / L));
  if (!force && dev > Math.max(2.5, w * 0.45)) return pts;
  if (Math.abs(by - ay) < L * 0.12) return [[ax, ay], [bx, ay]]; // casi horizontal: horizontal del todo
  return [pts[0], pts[pts.length - 1]];
}
function startMove(pe, p, evt) {
  const objs = selObjs();
  const box0 = unionBox(objs.map(o => boxOf(pe.pageId, o)));
  // líneas de referencia: bordes y centros de los demás elementos y de la hoja
  const pg = pageById(pe.pageId);
  const others = pg.objs.filter(o => !S.sel.ids.has(o.id)).map(o => boxOf(pe.pageId, o));
  const vx = [0, pg.w / 2, pg.w], vy = [0, pg.h / 2, pg.h];
  for (const b of others) { vx.push(b.x, b.x + b.w / 2, b.x + b.w); vy.push(b.y, b.y + b.h / 2, b.y + b.h); }
  S.drag = { type: "move", pageId: pe.pageId, start: p, box0, vx, vy, moved: false, dx: 0, dy: 0, client0: { x: evt.clientX, y: evt.clientY } };
  pe.svgEl.setPointerCapture(evt.pointerId);
}
function snapDelta(vals, cands, tol) {
  let best = null;
  for (const v of vals) for (const c of cands) {
    const d = c - v;
    if (Math.abs(d) <= tol && (best === null || Math.abs(d) < Math.abs(best.d))) best = { d, at: c };
  }
  return best;
}

function onMove(pe, evt, fromAuto = false) {
  if (!fromAuto && ((S.draw && /box|marquee/.test(S.draw.type)) || (S.drag && /^zone/.test(S.drag.type)))) autoScroll(pe, evt);
  if (S.drag && S.drag.pageId === pe.pageId) {
    const d = S.drag;
    const p = svgPoint(pe.svgEl, evt);
    let dx = p.x - d.start.x, dy = p.y - d.start.y;
    if (d.type === "zoneresize") {
      const z = zoneOn(d.pageId, zoneResized(d.z0, d.h, dx, dy));
      if (z) { S.zone = { pageId: d.pageId, ...z }; drawZone(); }
      return;
    }
    if (d.type === "sep" || d.type === "measmove") {
      if (!d.moved && Math.hypot(evt.clientX - d.client0.x, evt.clientY - d.client0.y) < 3) return;
      d.moved = true;
      d.now = d.type === "sep" ? dragSep(d.orig, d.k, p.x) : { ...clone(d.orig) };
      if (d.type === "measmove") moveObj(d.now, dx, dy);
      gOf(pe.pageId, d.id)?.replaceWith(renderObj(d.now));
      numberMeasures();
      return;
    }
    if (d.type === "zone") {
      if (!d.moved && Math.hypot(evt.clientX - d.client0.x, evt.clientY - d.client0.y) < 3) return;
      d.moved = true;
      if (evt.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      d.copy = d.copy || evt.ctrlKey || evt.metaKey || evt.altKey;
      d.dx = dx; d.dy = dy;
      pe.div.classList.add("dragging");
      zoneDragPreview(pe, d);
      return;
    }
    if (d.type === "move") {
      if (!d.moved && Math.hypot(evt.clientX - d.client0.x, evt.clientY - d.client0.y) < 3) return;
      d.moved = true;
      if (evt.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      pe.tmpLayer.innerHTML = "";
      if (!evt.altKey) {
        const tol = 6 / S.zoom, b = d.box0;
        const sx = snapDelta([b.x + dx, b.x + b.w / 2 + dx, b.x + b.w + dx], d.vx, tol);
        const sy = snapDelta([b.y + dy, b.y + b.h / 2 + dy, b.y + b.h + dy], d.vy, tol);
        const pg = pageById(pe.pageId);
        const guide = (x1, y1, x2, y2) => pe.tmpLayer.append(svg("line", { class: "guide", x1, y1, x2, y2, "stroke-width": 1 / S.zoom }));
        if (sx && !(evt.shiftKey && dx === 0)) { dx += sx.d; guide(sx.at, 0, sx.at, pg.h); }
        if (sy && !(evt.shiftKey && dy === 0)) { dy += sy.d; guide(0, sy.at, pg.w, sy.at); }
      }
      for (const id of S.sel.ids) gOf(pe.pageId, id)?.setAttribute("transform", `translate(${dx},${dy})`);
      pe.selLayer.setAttribute("transform", `translate(${dx},${dy})`);
      pe.div.classList.add("dragging");
      d.dx = dx; d.dy = dy;
    } else {
      const o = single(); if (!o) return;
      const tmp = clone(d.orig);
      resizeObj(tmp, d.orig, dx, dy, d.box0);
      Object.assign(o, tmp);
      rerenderObj(pe.pageId, o);
      refreshSelection();
      d.changed = true;
    }
    return;
  }
  if (S.draw && S.draw.pageId === pe.pageId) {
    const p = svgPoint(pe.svgEl, evt);
    const dr = S.draw;
    if (dr.type === "path") {
      const last = dr.o.pts[dr.o.pts.length - 1];
      if (Math.hypot(p.x - last[0], p.y - last[1]) * S.zoom >= 1.5) {
        dr.o.pts.push([r2(p.x), r2(p.y)]);
        pe.tmpLayer.innerHTML = ""; pe.tmpLayer.append(renderObj(dr.o));
      }
    } else if (dr.type === "marquee" || dr.type === "zonebox" || dr.type === "measbox") {
      const x = Math.min(dr.start.x, p.x), y = Math.min(dr.start.y, p.y);
      dr.box = { x, y, w: Math.abs(p.x - dr.start.x), h: Math.abs(p.y - dr.start.y) };
      pe.tmpLayer.innerHTML = "";
      pe.tmpLayer.append(svg("rect", { class: dr.type === "zonebox" ? "zone-sel" : "marquee", x, y, width: dr.box.w, height: dr.box.h, "stroke-width": 1.5 / S.zoom, "stroke-dasharray": dr.type === "zonebox" ? `${6 / S.zoom} ${4 / S.zoom}` : null }));
    } else {
      const o = dr.o, a = dr.start;
      if (o.t === "line") {
        let x2 = p.x, y2 = p.y;
        if (evt.shiftKey) { if (Math.abs(x2 - a.x) > Math.abs(y2 - a.y)) y2 = a.y; else x2 = a.x; }
        o.x2 = x2; o.y2 = y2;
      } else {
        let w = Math.abs(p.x - a.x), h = Math.abs(p.y - a.y);
        if (evt.shiftKey && o.t === "ellipse") w = h = Math.max(w, h);
        o.x = p.x < a.x ? a.x - w : a.x; o.y = p.y < a.y ? a.y - h : a.y;
        o.w = Math.max(0.5, w); o.h = Math.max(0.5, h);
      }
      drawTmp(pe, o);
    }
    return;
  }
  // indicador del tamaño del borrador
  if (S.tool === "eraser" && !S.locked) {
    const p = svgPoint(pe.svgEl, evt);
    pe.tmpLayer.innerHTML = "";
    pe.tmpLayer.append(svg("circle", { class: "eraser-cursor", cx: p.x, cy: p.y, r: S.settings.eraserSize / 2, "stroke-width": 1 / S.zoom }));
  }
}

function onUp(pe, evt) {
  stopAutoScroll();
  if (S.drag && S.drag.pageId === pe.pageId) {
    const d = S.drag; S.drag = null;
    if (d.type === "zoneresize") { drawZone(); updateSelUi(); return; }
    pe.selLayer.removeAttribute("transform");
    pe.tmpLayer.innerHTML = "";
    pe.div.classList.remove("dragging");
    const objs = selObjs();
    for (const o of objs) gOf(pe.pageId, o.id)?.removeAttribute("transform");
    if (d.type === "zone") { finishZoneMove(pe, d, evt); return; }
    if (d.type === "sep" || d.type === "measmove") {
      if (!d.moved) { measureDialog(pe.pageId, d.id, svgPoint(pe.svgEl, evt)); return; }
      const now = d.now;
      commit(pe.pageId, arr => { const i = arr.findIndex(x => x.id === d.id); if (i >= 0) arr[i] = now; });
      return;
    }
    if (d.type === "move") {
      if (!d.moved) { if (d.tabEdit) startInline(pe.pageId, d.tabEdit, false); refreshSelection(); return; }
      S.lastPress = null;
      const target = pageElAt(evt.clientX, evt.clientY);
      if (target && target.pageId !== pe.pageId) { moveSelectionToPage(pe, target, d, evt); return; }
      if (d.dx || d.dy) {
        const ids = new Set(S.sel.ids);
        // los compases que están sobre un trozo de partitura (o captura) se mueven con él
        const boxes = selObjs().filter(o => ["clip", "image", "staff"].includes(o.t)).map(o => boxOf(pe.pageId, o));
        for (const o of pageById(pe.pageId).objs) if (o.t === "meas" && !ids.has(o.id) && boxes.some(b => o.x + o.w / 2 >= b.x && o.x + o.w / 2 <= b.x + b.w && o.y + o.h / 2 >= b.y && o.y + o.h / 2 <= b.y + b.h)) ids.add(o.id);
        commit(pe.pageId, objsArr => objsArr.filter(o => ids.has(o.id)).forEach(o => { moveObj(o, d.dx, d.dy); if (o.tab) snapTab(pe.pageId, o); }));
      }
    } else if (d.changed) {
      const o = single();
      const final = clone(o);
      Object.assign(o, d.orig); // el historial guarda el «antes»
      commit(pe.pageId, arr => { const i = arr.findIndex(x => x.id === o.id); arr[i] = final; });
      rememberSize(final);
    }
    refreshSelection();
    return;
  }
  if (S.draw && S.draw.pageId === pe.pageId) {
    const dr = S.draw; S.draw = null;
    pe.tmpLayer.innerHTML = "";
    if (dr.type === "measbox") {
      if (!dr.box || dr.box.w * S.zoom < 12 || dr.box.h * S.zoom < 8) return;
      newMeasureRow(pe, dr.box);
      return;
    }
    if (dr.type === "zonebox") {
      if (!dr.box || dr.box.w * S.zoom < 6 || dr.box.h * S.zoom < 6) return;
      const z = zoneOn(pe.pageId, dr.box);
      if (z) setZone(pe.pageId, z);
      return;
    }
    if (dr.type === "marquee") {
      if (!dr.box || dr.box.w * S.zoom < 4 || dr.box.h * S.zoom < 4) return;
      const b = dr.box;
      const hit = pageById(pe.pageId).objs.filter(o => {
        const ob = boxOf(pe.pageId, o);
        return ob.x < b.x + b.w && ob.x + ob.w > b.x && ob.y < b.y + b.h && ob.y + ob.h > b.y;
      }).map(o => o.id);
      if (hit.length) { select(pe.pageId, hit, dr.add); return; }
      // sobre la partitura sin elementos: el recuadro se convierte en una zona (para mover o recortar trozos)
      const pg = pageById(pe.pageId), z = zoneOn(pe.pageId, b);
      if (z && pagePdfId(S.piece, pg) && !dr.add) {
        setTool("zone"); setZone(pe.pageId, z);
        toast("Zona marcada: arrástrala para moverla · Ctrl+arrastrar copia · Ctrl+C / Ctrl+X / Supr");
      }
      return;
    }
    if (dr.type === "path") {
      const o = dr.o;
      o.pts = simplify(o.pts, 0.35 / Math.max(0.5, S.zoom / 1.33));
      if (o.kind === "hl") o.pts = straightHl(o.pts, o.w, evt.shiftKey);
      commit(pe.pageId, arr => arr.push(o));
      return; // se puede seguir dibujando sin cambiar de herramienta
    }
    const o = dr.o;
    const big = o.t === "line" ? Math.hypot(o.x2 - o.x1, o.y2 - o.y1) > 2 : (o.w > 2 && o.h > 2);
    if (!big) return;
    commit(pe.pageId, arr => arr.push(o));
    if (o.t === "rect") select(pe.pageId, o.id);
  }
}
function cancelDrag() {
  if (S.drag) {
    const pe = S.pageEls.get(S.drag.pageId);
    const o = single();
    if (o && S.drag.type === "resize") { Object.assign(o, S.drag.orig); rerenderObj(S.drag.pageId, o); }
    for (const x of selObjs()) gOf(S.drag.pageId, x.id)?.removeAttribute("transform");
    pe?.selLayer.removeAttribute("transform");
    pe?.div.classList.remove("dragging");
    if (pe) pe.tmpLayer.innerHTML = "";
    if (S.drag.type === "zoneresize") { S.zone = { pageId: S.drag.pageId, ...S.drag.z0 }; drawZone(); S.drag = null; return; }
    if (S.drag.type === "zone") { for (const id of S.drag.ct.take) gOf(S.drag.pageId, id)?.removeAttribute("visibility"); drawZone(); }
    S.drag = null; refreshSelection();
  }
  if (S.draw) { S.pageEls.get(S.draw.pageId)?.tmpLayer.replaceChildren(); S.draw = null; }
}

function moveSelectionToPage(fromPe, toPe, d, evt) {
  const pt = svgPoint(toPe.svgEl, evt);
  const dx = pt.x - d.start.x, dy = pt.y - d.start.y;
  const ids = new Set(S.sel.ids);
  const moved = [];
  commit([fromPe.pageId, toPe.pageId], (src, dst) => {
    for (let i = src.length - 1; i >= 0; i--) if (ids.has(src[i].id)) moved.unshift(src.splice(i, 1)[0]);
    for (const o of moved) { moveObj(o, dx, dy); dst.push(o); }
  });
  select(toPe.pageId, moved.map(o => o.id));
  toast(`Movido a la hoja ${pageIndex(toPe.pageId) + 1}`);
}

function rememberSize(o) {
  const map = { chord: "chordSize", finger: "fingerSize", loop: "loopSize" };
  if (map[o.t]) { S.settings[map[o.t]] = Math.round(o.size * 10) / 10; persistSettings(); }
  if (o.t === "text") { S.settings.fontSize = Math.round(o.size); persistSettings(); updateSelUi(); }
}

/* ---------- Fase 7: recortar, girar y ajustar imágenes (capturas y fotos) ----------
   Recortar sin girar ni mejorar NO cambia la imagen guardada: solo cuánto se ve (se puede volver a ampliar).
   Girar o «mejorar para leer» crea una imagen nueva con el recorte ya aplicado. */
async function cropSelectedImage() {
  const o = single();
  if (!o || o.t !== "image" || S.locked) return;
  const pageId = S.sel.pageId, rec = await dbGet("imgs", o.imgId);
  if (!rec?.blob) throw new Error("No se encuentra la imagen.");
  const r = await cropDialog(rec.blob, { title: "Recortar, girar y mejorar", initial: visibleCrop(o) });
  if (!r) return;
  const kx = o.w / o.cw, ky = o.h / o.ch;
  if (!r.rot && !r.enhance) {
    const c = r.crop || { x: 0, y: 0, w: o.nw, h: o.nh };
    commit(pageId, objs => {
      const t = objs.find(x => x.id === o.id); if (!t) return;
      Object.assign(t, { x: t.x + (c.x - t.cx) * kx, y: t.y + (c.y - t.cy) * ky, w: c.w * kx, h: c.h * ky, cx: c.x, cy: c.y, cw: c.w, ch: c.h });
    });
  } else {
    const blob = await processImage(rec.blob, r);
    const nr = await prepareImage(blob, rec.name || "imagen");
    await dbPut("imgs", nr);
    const k = (kx + ky) / 2;
    commit(pageId, objs => {
      const t = objs.find(x => x.id === o.id); if (!t) return;
      Object.assign(t, { imgId: nr.id, nw: nr.w, nh: nr.h, cx: 0, cy: 0, cw: nr.w, ch: nr.h, w: nr.w * k, h: nr.h * k });
      keepInside(pageById(pageId), [t]);
    });
  }
  select(pageId, o.id);
  toast("Imagen cambiada (Ctrl+Z para deshacer)");
}
// Ajusta la imagen al ancho de la hoja (arriba). Si la hoja es una hoja en blanco horizontal, pasa a vertical A4.
function fitSelectedImageWidth() {
  const o = single();
  if (!o || o.t !== "image" || S.locked) return;
  const pageId = S.sel.pageId, pg = pageById(pageId), M = 24;
  const toVertical = pg.src.kind === "blank" && pg.w > pg.h;
  const apply = (page, t) => {
    let w = page.w - 2 * M, h = w * t.h / t.w;
    if (h > page.h - 2 * M) { h = page.h - 2 * M; w = h * t.w / t.h; }
    Object.assign(t, { x: (page.w - w) / 2, y: M, w, h });
  };
  if (toVertical) {
    commitPages(pages => {
      const p = pages.find(x => x.id === pageId); if (!p) return;
      p.w = A4.w; p.h = A4.h;
      const t = p.objs.find(x => x.id === o.id); if (t) apply(p, t);
      keepInside(p, p.objs.filter(x => x.id !== o.id));
    });
    toast("Hoja pasada a vertical y la imagen ajustada al ancho (Ctrl+Z para deshacer)");
  } else {
    commit(pageId, objs => { const t = objs.find(x => x.id === o.id); if (t) apply(pg, t); });
    toast("Imagen ajustada al ancho de la hoja (Ctrl+Z para deshacer)");
  }
  requestAnimationFrame(() => { try { select(pageId, o.id); } catch { /* nada */ } });
}

/* ---------- Herramienta «Zona» (como la selección rectangular de Paint) ----------
   Marca un rectángulo sobre lo que se VE (fondo PDF, capturas, recortes y anotaciones) y luego:
   arrastrar = cortar y mover · Ctrl+arrastrar = copiar y mover · Ctrl+C / Ctrl+X · Supr = borrar.
   Cortar QUITA de verdad: deja un hueco en el original (antes se tapaba con un rectángulo blanco
   y se acumulaban copias superpuestas). */
function zoneOn(pageId, zone) {
  const pg = pageById(pageId);
  const x = clamp(zone.x, 0, pg.w), y = clamp(zone.y, 0, pg.h);
  const z = { x, y, w: clamp(zone.x + zone.w, 0, pg.w) - x, h: clamp(zone.y + zone.h, 0, pg.h) - y };
  return z.w >= 1 && z.h >= 1 ? z : null;
}
// Lo que contiene la zona: pieces (copias colocadas en el mismo sitio), take (ids que se llevan enteros
// al cortar), holes (huecos a abrir en objetos partidos) y base (hueco en el fondo PDF)
function zoneContent(pageId, z) {
  const pg = pageById(pageId);
  const pieces = [], take = new Set(), holes = [];
  let base = null;
  const pid = pagePdfId(S.piece, pg);
  if (pid) {
    const c = { id: uid("o"), t: "clip", x: z.x, y: z.y, scale: 1, sx: z.x, sy: z.y, sw: z.w, sh: z.h, src: { pdfId: pid, index: pg.src.index, view: pg.src.view, rotate: pg.src.rotate || 0 } };
    const hs = (pg.holes || []).map(h => interBox(h, z)).filter(h => h && h.w > 0 && h.h > 0).map(({ x, y, w, h }) => ({ x, y, w, h })); // lo ya cortado del fondo no reaparece (11.27: solo la parte dentro de la zona)
    if (hs.length) c.holes = hs;
    pieces.push(c); base = { ...z };
  }
  for (const o of pg.objs) {
    const b = boxOf(pageId, o);
    if (!boxesTouch(b, z)) continue;
    if (o.t === "meas" || o.t === "boxes" || o.t === "notes") { // los compases, las filas de cajas y los pentagramas editables (11.22) nunca se parten: van con el trozo si su centro está dentro (11.20: un trozo de cajas sonaba como compases fantasma)
      if (b.x + b.w / 2 >= z.x && b.x + b.w / 2 <= z.x + z.w && b.y + b.h / 2 >= z.y && b.y + b.h / 2 <= z.y + z.h) { pieces.push(clone(o)); take.add(o.id); }
      continue;
    }
    if (!boxInside(b, z)) { // partido por la zona: se corta lo que queda dentro (sea lo que sea)
      const c = cropToZone(o, z);
      if (c) { c.id = uid("o"); pieces.push(c); holes.push({ id: o.id, hole: pageToHole(o, interBox(b, z)) }); }
      continue;
    }
    pieces.push(clone(o)); take.add(o.id);
  }
  return { pieces, take, holes, base };
}
// Quita del original lo que hay en la zona (dentro de un commit)
function applyCut(pageId, arr, ct) {
  for (let i = arr.length - 1; i >= 0; i--) if (ct.take.has(arr[i].id)) arr.splice(i, 1);
  for (const h of ct.holes) { const o = arr.find(x => x.id === h.id); if (o) (o.holes ||= []).push(h.hole); }
  if (ct.base) { const pg = pageById(pageId); (pg.holes ||= []).push(ct.base); }
}
const freshIds = (objs) => objs.map(o => { const c = clone(o); c.id = uid("o"); return c; });

function setZone(pageId, z) {
  clearZone(false);
  if (S.sel) clearSel();
  S.zone = { pageId, ...z };
  drawZone();
  updateSelUi();
}
function clearZone(ui = true) {
  for (const pe of S.pageEls.values()) pe.zoneLayer.innerHTML = "";
  S.zone = null;
  if (ui) updateSelUi();
}
function drawZone(dx = 0, dy = 0) {
  for (const pe of S.pageEls.values()) pe.zoneLayer.innerHTML = "";
  const z = S.zone; if (!z) return;
  const pe = S.pageEls.get(z.pageId); if (!pe) return;
  const sw = 1.5 / S.zoom, d = `${6 / S.zoom} ${4 / S.zoom}`;
  pe.zoneLayer.append(
    svg("rect", { class: "zone-sel-bg", x: z.x + dx, y: z.y + dy, width: z.w, height: z.h, "stroke-width": sw * 2 }),
    svg("rect", { class: "zone-sel", x: z.x + dx, y: z.y + dy, width: z.w, height: z.h, "stroke-width": sw, "stroke-dasharray": d }));
  if (dx || dy || S.tool !== "zone") return;
  // 11.9.2: tiradores para estirar la zona (esquinas y lados)
  const r = 5 / S.zoom;
  for (const [h, fx, fy] of ZONE_HANDLES) {
    pe.zoneLayer.append(svg("rect", { class: `zone-h zone-h-${h}`, "data-h": h, x: z.x + fx * z.w - r, y: z.y + fy * z.h - r, width: 2 * r, height: 2 * r, "stroke-width": 1.2 / S.zoom }));
  }
}
const ZONE_HANDLES = [["nw", 0, 0], ["n", 0.5, 0], ["ne", 1, 0], ["e", 1, 0.5], ["se", 1, 1], ["s", 0.5, 1], ["sw", 0, 1], ["w", 0, 0.5]];
// Estira la zona desde un tirador (h = nw, n, ne…) con el desplazamiento (dx, dy)
function zoneResized(z0, h, dx, dy) {
  let x1 = z0.x, y1 = z0.y, x2 = z0.x + z0.w, y2 = z0.y + z0.h;
  if (h.includes("w")) x1 += dx;
  if (h.includes("e")) x2 += dx;
  if (h.includes("n")) y1 += dy;
  if (h.includes("s")) y2 += dy;
  return { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) };
}
/* ---------- Desplazamiento automático al arrastrar cerca del borde de la ventana ----------
   Al marcar o estirar una zona (o un recuadro) más grande que lo que se ve, la hoja sube o baja sola. */
const AUTO = { raf: 0, pe: null, evt: null };
function autoScroll(pe, evt) {
  AUTO.pe = pe; AUTO.evt = evt;
  if (AUTO.raf) return;
  const step = () => {
    AUTO.raf = 0;
    if (!AUTO.evt || (!S.draw && !S.drag)) return;
    const y = AUTO.evt.clientY, edge = 56, top = document.querySelector("#view-editor .ed-head")?.getBoundingClientRect().bottom || 0;
    let v = 0;
    if (y > innerHeight - edge) v = Math.min(24, (y - (innerHeight - edge)) / 2 + 4);
    else if (y < Math.max(edge, top + edge)) v = -Math.min(24, (Math.max(edge, top + edge) - y) / 2 + 4);
    if (!v) return;
    window.scrollBy(0, v);
    onMove(AUTO.pe, AUTO.evt, true);
    AUTO.raf = requestAnimationFrame(step);
  };
  AUTO.raf = requestAnimationFrame(step);
}
function stopAutoScroll() { if (AUTO.raf) cancelAnimationFrame(AUTO.raf); AUTO.raf = 0; AUTO.evt = null; }
function zoneCopy() {
  const z = S.zone; if (!z) return;
  const ct = zoneContent(z.pageId, z);
  if (!ct.pieces.length) { toast("En esa zona no hay nada."); return; }
  setClipboard(freshIds(ct.pieces), z.pageId);
  toast("Zona copiada. Pega con Ctrl+V en cualquier hoja o pieza.");
}
function zoneCut(toClipboard = true) {
  const z = S.zone; if (!z) return;
  const ct = zoneContent(z.pageId, z);
  if (!ct.pieces.length) { toast("En esa zona no hay nada."); return; }
  if (toClipboard) setClipboard(freshIds(ct.pieces), z.pageId);
  commit(z.pageId, arr => applyCut(z.pageId, arr, ct));
  clearZone();
  toast(toClipboard ? "Zona cortada. Pega con Ctrl+V donde quieras." : "Zona borrada (Ctrl+Z para deshacer)");
}
function zoneDuplicate() {
  const z = S.zone; if (!z) return;
  const ct = zoneContent(z.pageId, z);
  if (!ct.pieces.length) { toast("En esa zona no hay nada."); return; }
  const copies = freshIds(ct.pieces);
  copies.forEach(c => moveObj(c, 12, 12));
  commit(z.pageId, arr => arr.push(...copies));
  clearZone(false);
  select(z.pageId, copies.map(c => c.id));
  toast("Copia de la zona creada encima: arrástrala a su sitio");
}
// Arrastrar la zona: mueve (o copia con Ctrl) lo que contiene, también a otra hoja
function startZoneMove(pe, p, evt) {
  const z = S.zone;
  const ct = zoneContent(z.pageId, z);
  if (!ct.pieces.length) { toast("En esa zona no hay nada que mover."); return; }
  S.drag = { type: "zone", pageId: pe.pageId, start: p, ct, copy: evt.ctrlKey || evt.metaKey || evt.altKey, moved: false, dx: 0, dy: 0, client0: { x: evt.clientX, y: evt.clientY } };
  pe.svgEl.setPointerCapture(evt.pointerId);
}
function zoneDragPreview(pe, d) {
  pe.tmpLayer.innerHTML = "";
  const z = S.zone;
  if (!d.copy) {
    pe.tmpLayer.append(svg("rect", { x: z.x, y: z.y, width: z.w, height: z.h, fill: "#fff" }));
    for (const id of d.ct.take) gOf(pe.pageId, id)?.setAttribute("visibility", "hidden");
  }
  const g = svg("g", { transform: `translate(${d.dx},${d.dy})`, opacity: "0.92" });
  for (const o of d.ct.pieces) g.append(renderObj(o));
  pe.tmpLayer.append(g);
  drawZone(d.dx, d.dy);
}
function finishZoneMove(pe, d, evt) {
  for (const id of d.ct.take) gOf(pe.pageId, id)?.removeAttribute("visibility");
  pe.tmpLayer.innerHTML = "";
  if (!d.moved) { drawZone(); return; }
  const target = pageElAt(evt.clientX, evt.clientY);
  const from = pe.pageId;
  let to = from, dx = d.dx, dy = d.dy;
  if (target && target.pageId !== from) { const pt = svgPoint(target.svgEl, evt); to = target.pageId; dx = pt.x - d.start.x; dy = pt.y - d.start.y; }
  // al copiar todo lleva id nuevo; al mover, lo que se lleva entero conserva el suyo
  const pieces = d.copy ? freshIds(d.ct.pieces) : d.ct.pieces.map(o => (d.ct.take.has(o.id) ? clone(o) : o));
  pieces.forEach(o => moveObj(o, dx, dy));
  if (to === from) {
    commit(from, arr => { if (!d.copy) applyCut(from, arr, d.ct); arr.push(...pieces); });
  } else {
    commit([from, to], (src, dst) => { if (!d.copy) applyCut(from, src, d.ct); dst.push(...pieces); });
  }
  clearZone(false);
  select(to, pieces.map(o => o.id));
  if (to !== from) toast(`Llevado a la hoja ${pageIndex(to) + 1}`);
}

/* ---------- Colocar objetos pendientes ---------- */
function placePending(pageId, p) {
  const pend = S.pending; clearPending();
  let o = null;
  const st = S.settings;
  if (pend.kind === "chord") o = { id: uid("o"), t: "chord", x: p.x - st.chordSize / 2, y: p.y - 10, size: st.chordSize, model: clone(pend.model) };
  else if (pend.kind === "finger") o = { id: uid("o"), t: "finger", x: p.x - st.fingerSize / 2, y: p.y - st.fingerSize / 2, size: st.fingerSize, n: pend.n };
  else if (pend.kind === "loop") o = { id: uid("o"), t: "loop", x: p.x - st.loopSize / 2, y: p.y - st.loopSize * 0.3, size: st.loopSize, text: pend.text, url: pend.url || "" };
  else if (pend.kind === "strum") o = sanitizeStrumObj({ ...pend.st, x: p.x - pend.w / 2, y: p.y - pend.h / 2, w: pend.w, h: pend.h }, uid("o"), v => v);
  else if (pend.kind === "text") o = { id: uid("o"), t: "text", x: p.x, y: p.y + st.fontSize * 0.35, size: st.fontSize, text: pend.text, color: st.color, font: "sans", bold: true };
  if (!o) return;
  commit(pageId, objs => objs.push(o));
  setTool("select");
  select(pageId, o.id);
}

/* ---------- Texto en línea ---------- */
function startInline(pageId, o, isNew) {
  finishInline(true);
  const pe = S.pageEls.get(pageId);
  const input = el("input", { type: "text", class: o.tab ? "inline-text inline-tab" : "inline-text", value: o.text || "", placeholder: isNew ? (o.tab ? "" : "Escribe aquí") : "", maxlength: o.tab ? 8 : null });
  const z = S.zoom;
  // número de traste: una cajita del tamaño del número, centrada en el traste (no tapa los de al lado)
  const fitTab = () => {
    const w = Math.max(1, input.value.length) * o.size * 0.62 * z + 6, h = o.size * 1.15 * z + 2;
    Object.assign(input.style, { width: `${w}px`, height: `${h}px`, left: `${o.x * z - w / 2}px`, top: `${o.y * z - h / 2}px` });
  };
  if (o.tab) { Object.assign(input.style, { fontSize: `${o.size * z}px`, color: o.color, fontFamily: "Helvetica, Arial, sans-serif" }); fitTab(); input.addEventListener("input", fitTab); }
  else Object.assign(input.style, {
    left: `${o.x * z - 4}px`, top: `${(o.y - o.size * 1.05) * z - 3}px`,
    fontSize: `${o.size * z}px`, color: o.color, fontWeight: o.bold ? "bold" : "normal",
    fontFamily: o.font === "mono" ? "Courier New, monospace" : "Helvetica, Arial, sans-serif",
    minWidth: `${Math.max(120, (boxOf(pageId, o).w + 40) * z)}px`,
  });
  pe.div.append(input);
  if (!isNew) gOf(pageId, o.id)?.setAttribute("opacity", "0");
  S.inline = { pageId, o, isNew, input };
  input.addEventListener("keydown", e => {
    e.stopPropagation();
    if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); finishInline(true); }
    else if (e.key === "Escape") { e.preventDefault(); finishInline(false); }
  });
  input.addEventListener("blur", () => { if (S.inline?.input === input) finishInline(true); });
  input.focus(); input.select();
  setTimeout(() => { if (document.activeElement !== input && S.inline?.input === input) input.focus(); }, 0);
}
function finishInline(ok) {
  const st = S.inline; if (!st) return;
  S.inline = null;
  const value = st.input.value;
  st.input.remove();
  gOf(st.pageId, st.o.id)?.removeAttribute("opacity");
  if (st.isNew) {
    if (ok && value.trim()) {
      const o = { ...st.o, text: st.o.tab ? value.trim() : value };
      commit(st.pageId, objs => objs.push(o));
      if (!st.o.tab) { setTool("select"); select(st.pageId, o.id); } // con «Traste» se sigue escribiendo números
    }
  } else if (ok && value !== st.o.text) {
    if (!value.trim()) commit(st.pageId, objs => { const i = objs.findIndex(x => x.id === st.o.id); if (i >= 0) objs.splice(i, 1); });
    else commit(st.pageId, objs => { const t = objs.find(x => x.id === st.o.id); if (t) t.text = value; });
  }
}

/* ---------- 11.22: número de traste dentro de un pentagrama editable ---------- */
function startNotesFret(pageId, oid, sl) {
  finishInline(true);
  const pe = S.pageEls.get(pageId); if (!pe) return;
  const z = S.zoom;
  const input = el("input", { type: "text", class: "inline-text inline-tab", value: sl.text || sl.suggest || "", maxlength: 4, inputmode: "numeric",
    title: "Traste. Intro o Tab: siguiente nota · ↑ ↓: otra cuerda · vacío: lo quita · Esc: cancelar" });
  const w = Math.max(3, input.value.length + 1) * sl.size * 0.62 * z + 8, h = sl.size * 1.2 * z + 4;
  Object.assign(input.style, { fontSize: `${sl.size * z}px`, fontFamily: "Helvetica, Arial, sans-serif", width: `${w}px`, height: `${h}px`, left: `${sl.x * z - w / 2}px`, top: `${sl.y * z - h / 2}px` });
  pe.div.append(input);
  let closed = false;
  const save = () => {
    const o = findObj(pageId, oid); if (!o) return null;
    const v = input.value.trim();
    if (v === (sl.text || "")) return o;
    const n = setFret(o, sl.v, sl.i, sl.s, v);
    if (v && !(n.ev2 && sl.v ? n.ev2 : n.ev)[sl.i]?.f?.some(f => f[0] === sl.s)) toast("Traste no válido: usa números (0-24), x, (5), <12> o 5h7.", 3000);
    commit(pageId, objs => { const i = objs.findIndex(x => x.id === oid); if (i >= 0) objs[i] = n; });
    return n;
  };
  const close = (ok, go = 0, ds = 0) => {
    if (closed) return; closed = true;
    const n = ok ? save() : findObj(pageId, oid);
    input.remove();
    if (!n || (!go && !ds)) return;
    const nx = go ? notesNextCol(n, sl.v, sl.i, go) : { v: sl.v, i: sl.i };
    const s2 = clamp(sl.s + ds, 1, 6);
    const sl2 = nx && notesSlotAt(n, nx.v, nx.i, s2);
    if (sl2) startNotesFret(pageId, oid, sl2);
  };
  input.addEventListener("keydown", e => {
    e.stopPropagation();
    if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); close(true, e.shiftKey ? -1 : 1); }
    else if (e.key === "Escape") { e.preventDefault(); close(false); }
    else if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); close(true, 0, e.key === "ArrowUp" ? -1 : 1); }
  });
  input.addEventListener("blur", () => setTimeout(() => close(true), 0));
  input.focus(); input.select();
}
// Números de traste sueltos (11.21) sobre la TAB de un pentagrama editable: pasan a sus notas (un paso de deshacer)
function absorbFor(pageId, oid) {
  const pg = pageById(pageId), o = findObj(pageId, oid);
  if (!pg || !o?.tab) return false;
  const texts = pg.objs.filter(x => x.t === "text" && x.tab && x.text);
  if (!texts.length) return false;
  const r = absorbLooseFrets(o, texts);
  if (!r.used.length) return false;
  const used = new Set(r.used);
  commit(pageId, objs => { const i = objs.findIndex(x => x.id === oid); if (i >= 0) objs[i] = r.o; for (let j = objs.length - 1; j >= 0; j--) if (used.has(objs[j].id)) objs.splice(j, 1); });
  toast(`${used.size} número${used.size > 1 ? "s" : ""} de traste unido${used.size > 1 ? "s" : ""} a sus notas: ahora se mueven y se alinean con el pentagrama. ↶ lo deshace.`, 6000);
  return true;
}

/* ---------- Editar objeto ---------- */
async function editObject(pageId, o, p) {
  if (!o) return;
  if (o.t === "boxes") { await editBoxes(pageId, o, p); return; }
  if (o.t === "notes") { await editNotes(pageId, o.id); return; }
  if (o.t === "strum") {
    const r = await strumDialog(o, strumCtx());
    if (r) commit(pageId, objs => { const t = objs.find(x => x.id === o.id); if (t) Object.assign(t, { slots: r.slots, sub: r.sub, b: r.b, ts: r.ts, count: r.count }); });
    return;
  }
  if (o.t === "text") { startInline(pageId, o, false); return; }
  if (o.t === "chord") {
    const r = await openChordEditor(o.model, "edit");
    if (r?.action === "apply") commit(pageId, objs => { const t = objs.find(x => x.id === o.id); if (t) t.model = clone(r.model); });
    return;
  }
  if (o.t === "loop") {
    const r = await loopDialog(o.text, o.url);
    if (r) commit(pageId, objs => { const t = objs.find(x => x.id === o.id); if (t) { t.text = r.text; t.url = r.url; } });
    return;
  }
  if (o.t === "staff") {
    const r = await staffDialog(o, { edit: true, page: pageById(pageId) });
    if (!r) return;
    const st = { ...r.staff, id: o.id, x: o.x, y: o.y, ...(o.crop ? { crop: o.crop } : {}), ...(o.holes ? { holes: o.holes } : {}) };
    const chords = r.emptyChords ? emptyChordsFor(st, S.settings.chordSize) : [];
    commit(pageId, objs => { const i = objs.findIndex(x => x.id === o.id); if (i >= 0) objs[i] = st; objs.push(...chords); });
    return;
  }
  if (o.t === "neck") {
    const r = await neckDialog(o, { edit: true });
    if (r) commit(pageId, objs => { const i = objs.findIndex(x => x.id === o.id); if (i >= 0) objs[i] = { ...r, id: o.id, x: o.x, y: o.y, w: o.w, sg: o.sg }; });
    return;
  }
  if (o.t === "finger") {
    const v = await promptDialog("Número de dedo", "Dedo (0-9)", String(o.n));
    const n = parseInt(v, 10);
    if (Number.isInteger(n) && n >= 0 && n <= 9) commit(pageId, objs => { const t = objs.find(x => x.id === o.id); if (t) t.n = n; });
  }
}

function formatLoop(raw) {
  const c = (raw || "").trim().toUpperCase();
  if (!c) return "";
  return /^\d+$/.test(c) ? "L" + c : c.slice(0, 12);
}
async function loopDialog(text = "", url = "") {
  const box = el("div", {},
    el("div", { class: "field" }, el("label", { text: "Número o etiqueta (23 → L23)" }), el("input", { type: "text", id: "lpText", value: text, maxlength: 12, class: "full" })),
    el("div", { class: "field" }, el("label", { text: "Otro vídeo solo para esta etiqueta (opcional)" }),
      el("input", { type: "url", id: "lpUrl", value: url, placeholder: S.piece.videoUrl ? "Vacío = vídeo de la pieza" : "Vacío = sin enlace", class: "full" })),
    el("p", { class: "muted small", text: S.piece.videoUrl ? `Vídeo de la pieza: ${S.piece.videoUrl}` : "Esta pieza aún no tiene vídeo (⋯ → «Vídeo de YouTube de la pieza»)." }));
  return dialog({
    title: "Etiqueta de bucle", body: box,
    buttons: [{ label: "Cancelar", value: null }, {
      label: "Aceptar", primary: true,
      validate: c => {
        if (!formatLoop(c.querySelector("#lpText").value)) { toast("Escribe un número o texto."); return false; }
        const u = c.querySelector("#lpUrl").value.trim();
        if (u && !isHttpUrl(normalizeUrl(u))) { toast("La dirección del vídeo no es válida."); return false; }
        return true;
      },
      value: c => ({ text: formatLoop(c.querySelector("#lpText").value), url: normalizeUrl(c.querySelector("#lpUrl").value) }),
    }],
  });
}
function openLoop(o) {
  const url = o.url || S.piece.videoUrl;
  if (!url) { toast("Esta pieza no tiene vídeo asignado (botón «Vídeo»)."); return; }
  openUrl(url);
}

/* ---------- Acciones sobre la selección ---------- */
function deleteSelected() {
  if (!S.sel) return;
  const pid = S.sel.pageId, ids = new Set(S.sel.ids);
  clearSel();
  commit(pid, objs => { for (let i = objs.length - 1; i >= 0; i--) if (ids.has(objs[i].id)) objs.splice(i, 1); });
}
function duplicateSelected() {
  const objs = selObjs(); if (!objs.length) return;
  const pid = S.sel.pageId;
  const copies = objs.map(o => { const c = clone(o); c.id = uid("o"); moveObj(c, 12, 12); return c; });
  commit(pid, arr => arr.push(...copies));
  select(pid, copies.map(c => c.id));
}
function setClipboard(objs, pageId) {
  clipboard = { objs: clone(objs), pageId, pieceId: S.piece.id, mark: `${MARK}${uid("c")}` };
  // así, si luego copias algo fuera de la app, Ctrl+V pegará eso y no esto
  // Con Ctrl+C / Ctrl+X la marca la escribe el evento «copy» (más fiable); con los botones, writeText.
  const cb = clipboard; cb.at = Date.now();
  const writeMark = () => {
    if (cb.markWritten || clipboard !== cb) return;
    try { navigator.clipboard?.writeText?.(cb.mark).then(() => { cb.markWritten = true; }, () => { cb.noMark = true; }); } catch { cb.noMark = true; }
  };
  if (S.keyCopy) setTimeout(writeMark, 0); // por si el navegador no lanza el evento «copy»
  else writeMark();
  updateSelUi();
}
function copySelected(cut = false) {
  const objs = selObjs(); if (!objs.length) return;
  setClipboard(objs, S.sel.pageId);
  if (cut) deleteSelected();
  updateSelUi();
  toast(`${objs.length} elemento(s) ${cut ? "cortado(s)" : "copiado(s)"}. Pega con Ctrl+V en cualquier hoja o pieza.`);
}
function visiblePageId() {
  let best = null, bestArea = -1;
  for (const pe of S.pageEls.values()) {
    const r = pe.div.getBoundingClientRect();
    const area = Math.max(0, Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0));
    if (area > bestArea) { bestArea = area; best = pe.pageId; }
  }
  return best;
}
function paste() {
  if (!clipboard) return;
  const pid = S.sel?.pageId || visiblePageId();
  const pg = pageById(pid); if (!pg) return;
  const copies = clipboard.objs.map(o => { const c = clone(o); c.id = uid("o"); return c; });
  const samePlace = clipboard.pieceId === S.piece.id && clipboard.pageId === pid;
  const b = unionBox(copies.map(o => objBox(o)));
  let dx = samePlace ? 12 : 0, dy = samePlace ? 12 : 0;
  // que quede dentro de la hoja
  if (b.x + dx + b.w > pg.w) dx = pg.w - b.w - b.x - 4;
  if (b.y + dy + b.h > pg.h) dy = pg.h - b.h - b.y - 4;
  if (b.x + dx < 0) dx = -b.x + 4;
  if (b.y + dy < 0) dy = -b.y + 4;
  copies.forEach(c => moveObj(c, dx, dy));
  commit(pid, arr => arr.push(...copies));
  setTool("select");
  select(pid, copies.map(c => c.id));
  if (samePlace) { clipboard.objs = clone(copies); } // pegados sucesivos en escalera
  scrollToPageIfHidden(pid);
}
/* ---------- Pegar desde fuera de la app: imágenes y texto ---------- */
function clientToPage(pe, cx, cy) {
  const m = pe.svgEl.getScreenCTM();
  if (!m) return { x: 0, y: 0 };
  const p = pe.svgEl.createSVGPoint(); p.x = cx; p.y = cy;
  return p.matrixTransform(m.inverse());
}
// centro de la parte visible de una hoja (en puntos)
function visibleCenter(pageId) {
  const pe = S.pageEls.get(pageId), pg = pageById(pageId);
  const r = pe.div.getBoundingClientRect();
  const top = Math.max(r.top, 0), bot = Math.min(r.bottom, window.innerHeight);
  if (bot <= top) return { x: pg.w / 2, y: pg.h / 2 };
  return clientToPage(pe, r.left + r.width / 2, (top + bot) / 2);
}
function keepInside(pg, objs) {
  const b = unionBox(objs.map(o => objBox(o)));
  let dx = 0, dy = 0;
  if (b.x + b.w > pg.w) dx = pg.w - b.w - b.x - 4;
  if (b.y + b.h > pg.h) dy = pg.h - b.h - b.y - 4;
  if (b.x + dx < 0) dx = -b.x + 4;
  if (b.y + dy < 0) dy = -b.y + 4;
  if (dx || dy) objs.forEach(o => moveObj(o, dx, dy));
}
async function insertImageBlob(blob, pageId, at) {
  if (S.locked) return;
  const pid = pageId || S.sel?.pageId || visiblePageId();
  const pg = pageById(pid); if (!pg) return;
  try {
    toast("Añadiendo imagen…", 8000);
    const info = await storeImage(blob, blob.name || "imagen");
    const c = at || visibleCenter(pid);
    const o = imageObj(info, c.x, c.y, pg.w * 0.8, pg.h * 0.6);
    keepInside(pg, [o]);
    commit(pid, arr => arr.push(o));
    setTool("select"); select(pid, o.id);
    toast("Imagen añadida: muévela o cambia su tamaño desde la esquina");
  } catch (e) { console.error(e); toast("No se pudo añadir la imagen: " + (e?.message || e)); }
}
function insertText(text) {
  const pid = S.sel?.pageId || visiblePageId();
  const pg = pageById(pid); if (!pg) return;
  const lines = String(text).replace(/\r/g, "").split("\n").map(l => l.replace(/\t/g, "    ")).filter((l, i, a) => l.trim() || (i > 0 && i < a.length - 1)).slice(0, 40);
  if (!lines.length) return;
  const st = S.settings, c = visibleCenter(pid);
  const objs = lines.map((l, i) => ({ id: uid("o"), t: "text", x: c.x - 120, y: c.y + i * st.fontSize * 1.3, size: st.fontSize, text: l.slice(0, 500), color: st.color, font: "sans", bold: false }));
  keepInside(pg, objs);
  commit(pid, arr => arr.push(...objs));
  setTool("select"); select(pid, objs.map(o => o.id));
  toast(lines.length > 1 ? `${lines.length} líneas de texto pegadas` : "Texto pegado");
}
// Decide qué pegar: lo copiado DENTRO de la app (si es lo último que copiaste) o lo de fuera (imagen o texto)
async function pasteFrom(files, text) {
  // ¿Lo último que copiaste fue de la app? Sí si el portapapeles trae nuestra marca.
  // Si no se pudo dejar la marca, una imagen o un texto de fuera ganan siempre (antes ganaba lo de la app y no se podían pegar capturas).
  const mine = !!clipboard && (text === clipboard.mark || (clipboard.noMark && !files.length && (!text.trim() || text.startsWith(MARK))));
  if (mine) { paste(); return; }
  if (files.length) { for (const f of files) await insertImageBlob(f); return; }
  if (text.trim() && !text.startsWith(MARK)) { insertText(text); return; }
  if (clipboard) paste();
  else toast("No hay nada para pegar: copia una imagen o un texto y vuelve a intentarlo.");
}
function onPasteEvent(e) {
  if (!S.piece || S.locked || organizerOpen() || document.querySelector(".modal-backdrop")) return;
  const t = e.target;
  if (t instanceof HTMLElement && (t.isContentEditable || ["INPUT", "TEXTAREA"].includes(t.tagName))) return;
  e.preventDefault();
  S.pastedAt = Date.now();
  const dt = e.clipboardData;
  const files = [...(dt?.items || [])].filter(i => i.kind === "file" && /^image\//.test(i.type)).map(i => i.getAsFile()).filter(Boolean);
  pasteFrom(files, dt?.getData("text/plain") || "");
}
// Botón «Pegar»: lee el portapapeles del sistema (el navegador puede pedir permiso la primera vez)
async function pasteButton() {
  try {
    if (navigator.clipboard?.read) {
      const items = await navigator.clipboard.read();
      const files = []; let text = "";
      for (const it of items) {
        const im = it.types.find(t => t.startsWith("image/"));
        if (im) files.push(await it.getType(im));
        if (it.types.includes("text/plain")) text = await (await it.getType("text/plain")).text();
      }
      await pasteFrom(files, text);
      return;
    }
  } catch (e) { console.warn("portapapeles", e); }
  if (clipboard) paste();
  else toast("No se puede leer el portapapeles. Prueba con Ctrl+V, o usa «🖼 Imagen» para elegir un archivo.", 5000);
}

/* ---------- Fase 3: insertar pauta, mástil y fila de acordes ---------- */
// Dónde colocar algo nuevo: debajo de lo seleccionado (con su mismo ancho) o en la parte visible
function placement(pageId) {
  const pg = pageById(pageId);
  const sel = S.sel?.pageId === pageId ? selObjs() : [];
  if (sel.length) { const b = unionBox(sel.map(o => boxOf(pageId, o))); return { x: b.x, y: b.y + b.h + 10, w: b.w, under: true }; }
  const c = visibleCenter(pageId);
  return { x: 40, y: clamp(c.y - 140, 30, pg.h - 120), w: pg.w - 80, under: false };
}
// Número de traste soltado cerca de una cuerda: se coloca justo en ella
function snapTab(pageId, o) {
  const pg = pageById(pageId);
  let best = null;
  for (const st of pg.objs) {
    if (st.t !== "staff" && st.t !== "notes") continue;
    const l = nearestTabLine(st, { x: o.x, y: o.y }, 1.6);
    if (l && (!best || l.d < best.d)) best = l;
  }
  if (best) o.y = r2(best.y);
}
// Busca hueco libre (sin tapar nada) bajando desde donde iba a ir; si no hay, lo deja donde estaba
function freeSpot(pageId, o) {
  const pg = pageById(pageId);
  const others = pg.objs.filter(x => x.id !== o.id).map(x => boxOf(pageId, x));
  const b0 = objBox(o), y0 = b0.y;
  const fits = (dy) => { const b = { ...b0, y: b0.y + dy }; return b.y + b.h <= pg.h - 10 && !others.some(ob => boxesTouch(b, ob)); };
  for (let dy = 0; y0 + dy + b0.h <= pg.h - 10; dy += 6) if (fits(dy)) { moveObj(o, 0, dy); return; }
  for (let y = 20; y < y0; y += 6) if (fits(y - y0)) { moveObj(o, 0, y - y0); return; }
}
async function insertStaff() {
  finishInline(true);
  const pid = S.sel?.pageId || visiblePageId(); const pg = pageById(pid); if (!pg) return;
  const at = placement(pid);
  const res = await staffDialog(defaultStaff("tab", at.x, at.y, Math.max(120, at.w)), { page: pg });
  if (!res) return;
  const r = res.staff;
  r.x = at.x; r.y = at.y;
  if (!at.under) freeSpot(pid, r);
  const chords = res.emptyChords ? emptyChordsFor(r, S.settings.chordSize) : [];
  commit(pid, arr => arr.push(r, ...chords));
  setTool("select"); select(pid, [r.id, ...chords.map(c => c.id)]);
  toast("Pauta colocada. Arrastra la esquina para cuadrarla; con «Traste» (N) escribes los números.", 5000);
}
async function insertNeck(preset) {
  finishInline(true);
  const pid = S.sel?.pageId || visiblePageId(); const pg = pageById(pid); if (!pg) return;
  const at = placement(pid);
  const r = preset ? { ...preset } : await neckDialog(defaultNeck(at.x, at.y, Math.min(Math.max(120, at.w), 515)));
  if (!r) return;
  const o = { ...defaultNeck(at.x, at.y, Math.min(Math.max(120, at.w), 515)), ...r, id: uid("o"), x: at.x, y: at.y };
  // ancho según los trastes que se ven (un mástil de 4 trastes no se estira a toda la hoja)
  o.w = Math.min(Math.max(120, at.w), 515, 40 + (o.to - o.from) * 46);
  keepInside(pg, [o]);
  if (!at.under) freeSpot(pid, o);
  commit(pid, arr => arr.push(o));
  setTool("select"); select(pid, o.id);
  toast("Mástil colocado: doble clic para editarlo; la esquina cambia ancho y alto.");
}
async function insertChordRow() {
  finishInline(true);
  const pid = S.sel?.pageId || visiblePageId(); const pg = pageById(pid); if (!pg) return;
  const staffs = (S.sel?.pageId === pid ? selObjs() : []).filter(o => o.t === "staff").sort((a, b) => a.y - b.y);
  const r = await chordRowDialog({ library: chordLibrary(), staffCount: staffs.length, defaultSize: S.settings.chordSize });
  if (!r) return;
  let objs = [], missing = [];
  if (r.where === "staff" && staffs.length) {
    // uno por compás en cada pauta; los nombres (si hay) se reparten en orden
    let k = 0;
    for (const st of staffs) {
      const slots = emptyChordsFor(st, r.size);
      const res = r.list.length
        ? buildChordRow({ ...r, list: slots.map((_, i) => r.list[k + i]).filter(Boolean) }, chordLibrary(), { staff: st, page: pg })
        : { objs: slots, missing: [] };
      k += slots.length;
      objs.push(...res.objs); missing.push(...res.missing);
      if (r.list.length && k >= r.list.length) break;
    }
  } else {
    ({ objs, missing } = buildChordRow(r, chordLibrary(), { page: pg, y: placement(pid).y }));
  }
  if (!objs.length) return;
  commit(pid, arr => arr.push(...objs));
  setTool("select"); select(pid, objs.map(o => o.id));
  S.settings.chordSize = r.size; persistSettings();
  toast(missing.length ? `Colocados. Vacíos para rellenar (doble clic): ${missing.join(", ")}` : `${objs.length} diagramas colocados: doble clic en cada uno para rellenarlo`, 5000);
}

/* ---------- Fase 4: compases y práctica ---------- */
function showMeasures() {
  $("#pages").classList.toggle("show-measures", S.tool === "measures" || !!S.practice?.isOpen());
}
// Numeración global de los compases (en el orden de la pieza)
function numberMeasures() {
  if (!S.piece) return;
  const M = measureList(S.piece);
  const byRow = new Map();
  for (const m of M) { if (!byRow.has(m.rowId)) byRow.set(m.rowId, []); byRow.get(m.rowId).push(m); }
  for (const pe of S.pageEls.values()) for (const t of pe.objLayer.querySelectorAll(".obj-meas .mnum, .obj-boxes .mnum")) {
    const rowId = t.closest("[data-oid]").dataset.oid, list = byRow.get(rowId);
    const m = list?.[Number(t.dataset.i)];
    t.textContent = m ? String(m.n) : "";
  }
  S.practice?.refresh();
}
function measureAt(pageId, p) {
  return measureList(S.piece).find(m => m.pageId === pageId && p.x >= m.x0 && p.x <= m.x1 && p.y >= m.y && p.y <= m.y + m.h) || null;
}
// Mover un separador k (0 = borde izquierdo, n = borde derecho) sin cruzar a sus vecinos
function dragSep(o, k, x) {
  const A = rowXs(o);
  const lo = k > 0 ? A[k - 1] + 3 : -1e9, hi = k < A.length - 1 ? A[k + 1] - 3 : 1e9;
  A[k] = clamp(x, lo, hi);
  const w = A[A.length - 1] - A[0];
  return { ...clone(o), x: r2(A[0]), w: r2(w), cuts: A.slice(1, -1).map(v => Math.round((v - A[0]) / w * 10000) / 10000) };
}
async function newMeasureRow(pe, box) {
  const pg = pageById(pe.pageId);
  const found = detectBars(box, pg, pe.canvas);
  const geo = rowFromBox(box, found);
  const detected = found && geo.inner.length >= 1 ? geo.inner.length + 1 : 0;
  const input = el("input", { type: "number", min: 1, max: 64, value: detected || S.lastMeasCount || 4, style: { width: "80px" } });
  const body = el("div", {},
    el("p", { text: detected ? `He encontrado ${detected} compases en las barras de ${found.how === "pauta" ? "la pauta" : "la partitura"}. Si son esos, acepta; luego puedes ajustar cada separador.` : "Se reparten a partes iguales; después arrastra cada separador a su barra de compás." }),
    el("label", {}, "Compases en esta línea: ", input));
  setTimeout(() => input.select(), 50);
  const n = await dialog({ title: "Compases", help: "compases", body, buttons: [{ label: "Cancelar", value: null }, { label: "Crear", primary: true, value: () => clamp(Math.round(Number(input.value) || 4), 1, 64) }] });
  if (!n) return;
  S.lastMeasCount = n;
  const cuts = n === detected ? geo.inner.map(x => Math.round((x - geo.x) / geo.w * 10000) / 10000) : Array.from({ length: n - 1 }, (_, i) => Math.round((i + 1) / n * 10000) / 10000);
  const o = { id: uid("o"), t: "meas", x: r2(geo.x), y: r2(box.y), w: r2(geo.w), h: r2(box.h), cuts, ch: {} };
  commit(pe.pageId, arr => arr.push(o));
  const M = measureList(S.piece), first = M.find(m => m.rowId === o.id);
  toast(`Compases ${first?.n}–${(first?.n || 1) + n - 1} creados. Sigue con la línea siguiente.`);
}
// Opciones de un compás: cambio de compás o de tempo, repeticiones y saltos; partir, unir, borrar la fila, practicar
async function measureDialog(pageId, rowId, p) {
  const o = findObj(pageId, rowId); if (!o) return;
  if (o.t === "notes") { await notesMeasureDialog(pageId, o, p); return; }
  const isBox = o.t === "boxes";
  const A = rowGeo(o).xs;
  let i = A.findIndex((x, k) => k < A.length - 1 && p.x >= x && p.x <= A[k + 1]); if (i < 0) i = 0;
  const m = measureList(S.piece).find(x => x.rowId === rowId && x.i === i);
  const form = marksForm(o.ch?.[i], { ts: m?.ts, bpm: m?.wbpm });
  const nomk = el("input", { type: "checkbox" }); nomk.checked = !o.nomk;
  const body = el("div", { class: "f3-form" }, form.el,
    el("label", { class: "check f3-field" }, nomk, isBox ? " Dibujar los símbolos de repetición y salto en esta fila" : " Dibujar los símbolos de esta fila sobre la partitura (desmárcalo si ya vienen impresos: seguirán valiendo para tocar)"));
  const r = await dialog({ title: `Compás ${m?.n ?? ""}`, help: "compases", body, wide: true, buttons: [
    ...(isBox ? [] : [{ label: "Borrar la fila", value: "del" }, { label: "Partir en dos", value: "split" }]),
    ...(!isBox && i < A.length - 2 ? [{ label: "Unir con el siguiente", value: "join" }] : []),
    { label: "Practicar desde aquí", value: "practice" },
    { label: "Guardar", primary: true, value: "save" }] });
  if (!r) return;
  if (r === "del") { commit(pageId, arr => { const k = arr.findIndex(x => x.id === rowId); if (k >= 0) arr.splice(k, 1); }); return; }
  const e = form.read();
  commit(pageId, arr => {
    const x = arr.find(q => q.id === rowId); if (!x) return;
    const ch = { ...(x.ch || {}) };
    if (Object.keys(e).length) ch[i] = e; else delete ch[i];
    if (nomk.checked) delete x.nomk; else x.nomk = 1;
    const shift = (from, d) => Object.fromEntries(Object.entries(ch).map(([k, v]) => [Number(k) > from ? Number(k) + d : Number(k), v]).filter(([k]) => k >= 0));
    if (r === "split") {
      const B = rowXs(x); B.splice(i + 1, 0, (B[i] + B[i + 1]) / 2);
      x.cuts = B.slice(1, -1).map(v => Math.round((v - x.x) / x.w * 10000) / 10000); x.ch = shift(i, 1);
    } else if (r === "join") {
      x.cuts = x.cuts.filter((_, k) => k !== i); const s2 = { ...ch }; delete s2[i + 1]; x.ch = Object.fromEntries(Object.entries(s2).map(([k, v]) => [Number(k) > i + 1 ? Number(k) - 1 : Number(k), v]));
    } else x.ch = ch;
  });
  if (form.badTs()) toast("El compás debe escribirse como 3/4, 6/8, 12/8…");
  if (r === "practice") { openPractice(); S.practice.setStart(m.n); }
  else if (S.practice?.isOpen()) S.practice.refresh();
}
// 11.24: compás de un pentagrama editable (desde ▶ Practicar → ✎ Signos): mismas marcas que el panel de notas
async function notesMeasureDialog(pageId, o, p) {
  const m = measureList(S.piece).find(x => x.rowId === o.id && x.pageId === pageId && p.x >= x.x0 && p.x <= x.x1 && p.y >= x.y && p.y <= x.y + x.h);
  if (!m) return;
  const mi = m.i, entry = o.ch?.[mi] || {};
  const form = marksForm(entry, { ts: m.ts, bpm: m.wbpm });
  const keySel = el("select", {}, el("option", { value: "", text: "Sin cambio" }), ...NOTE_KEYS.map(([k, t]) => el("option", { value: k, text: t, selected: entry.key === k })));
  const body = el("div", { class: "f3-form" }, el("p", { class: "muted small", text: "Compás del pentagrama editable: lo que pongas se dibuja en el pentagrama y suena (también en el panel ♫ Notas)." }),
    el("label", { class: "f3-field" }, "Armadura desde aquí ", keySel), form.el);
  const r = await dialog({ title: `Compás ${m.n}`, help: "notas", body, wide: true, buttons: [{ label: "Practicar desde aquí", value: "practice" }, { label: "Cancelar", value: null }, { label: "Guardar", primary: true, value: "save" }] });
  if (!r) return;
  if (r === "save") {
    const e = form.read(); if (keySel.value) e.key = keySel.value;
    commit(pageId, arr => {
      const x = arr.find(q => q.id === o.id); if (!x) return;
      const ch = { ...(x.ch || {}) };
      if (Object.keys(e).length) ch[mi] = e; else delete ch[mi];
      if (Object.keys(ch).length) x.ch = ch; else delete x.ch;
    });
    if (form.badTs()) toast("El compás debe escribirse como 3/4, 6/8, 12/8…");
  }
  if (r === "practice") { openPractice(); S.practice.setStart(m.n); }
  else if (S.practice?.isOpen()) S.practice.refresh();
}
// Bucle resaltado, compás de inicio y cursor
function drawPracticeOverlay(st) {
  for (const pe of S.pageEls.values()) pe.playLayer.innerHTML = "";
  if (!st || !S.practice?.isOpen()) return;
  const { M, a, b, cursor, prep, style } = st;
  for (let k = a; k <= b && k < M.length; k++) {
    const m = M[k], pe = S.pageEls.get(m.pageId); if (!pe) continue;
    pe.playLayer.append(svg("rect", { class: k === a ? "pr-range pr-first" : "pr-range", x: m.x0, y: m.y, width: m.x1 - m.x0, height: m.h }));
  }
  if (prep?.m) {
    const pe = S.pageEls.get(prep.m.pageId);
    if (pe) pe.playLayer.append(svg("rect", { class: "pr-prep", x: prep.m.x0, y: prep.m.y, width: prep.m.x1 - prep.m.x0, height: prep.m.h, opacity: 0.25 + 0.15 * (prep.beat % 2) }));
    followRow(prep.m);
  }
  if (cursor?.m) {
    const m = cursor.m, pe = S.pageEls.get(m.pageId);
    if (pe && style?.cursor === "beat") { // por pulsos: la parte del compás que suena, en color pastel traslúcido
      const n = Math.max(1, cursor.beats || 1), w = (m.x1 - m.x0) / n;
      pe.playLayer.append(svg("rect", { class: "pr-beat", x: m.x0 + w * clamp(cursor.beat, 0, n - 1), y: m.y, width: w, height: m.h, fill: style.color || "#ffd84d" }));
    } else if (pe) {
      const x = m.x0 + (m.x1 - m.x0) * cursor.frac;
      pe.playLayer.append(svg("line", { class: "pr-cursor", x1: x, y1: m.y - 3, x2: x, y2: m.y + m.h + 3, "stroke-width": Math.max(1.5, 2.5 / S.zoom) }));
    }
    followRow(m);
  }
}
// Pasa de línea y de hoja sola: si la línea que suena no se ve bien, la centra
function followRow(m) {
  if (S.followKey === m.rowId) return;
  S.followKey = m.rowId;
  const pe = S.pageEls.get(m.pageId); if (!pe) return;
  const r = pe.svgEl.getBoundingClientRect(), k = r.height / pageById(m.pageId).h;
  const top = r.top + m.y * k, bot = top + m.h * k;
  const barsBottom = Math.max(0, $(".ed-head")?.getBoundingClientRect().bottom || 0);
  const panelTop = S.practice.el.getBoundingClientRect().top || innerHeight;
  const vTop = barsBottom + 10, vBot = Math.min(innerHeight, panelTop) - 10;
  if (top < vTop || bot > vBot) window.scrollBy({ top: (top + bot) / 2 - (vTop + (vBot - vTop) * 0.4), behavior: "smooth" });
}
/* ---------- 11.20: revisar la pieza (cosas que no se ven pero cambian lo que suena) ---------- */
function liveIssues() { return S.piece ? pieceIssues(S.piece) : []; }
async function reviewPiece({ auto = false } = {}) {
  const list = liveIssues();
  if (!list.length) { if (S.piece.chkOk) { delete S.piece.chkOk; changed(); } if (!auto) toast("Revisada: todo en orden ✓"); return; }
  const sig = issuesSig(list);
  if (auto && S.piece.chkOk === sig) return; // ya dijiste que no avisara de esto
  const fixable = list.filter(x => x.fix.length);
  const quiet = el("input", { type: "checkbox" });
  const body = el("div", {},
    el("p", { text: list.length === 1 ? "He encontrado algo raro en esta pieza:" : `He encontrado ${list.length} cosas raras en esta pieza:` }),
    el("ul", { class: "chk-list" }, list.map(x => el("li", { class: x.fix.length ? "" : "chk-hand", text: x.msg }))),
    fixable.length ? el("p", { class: "muted small", text: `«Arreglar» resuelve ${fixable.length === list.length ? "todo" : `${fixable.length} de ${list.length}`} y se puede deshacer con ↶.` }) : el("p", { class: "muted small", text: "Esto hay que mirarlo a mano: «Ver dónde» lo selecciona en la hoja." }),
    auto ? el("label", { class: "check small" }, quiet, " No volver a avisar de esto en esta pieza") : null);
  const r = await dialog({ title: "🩺 Revisar la pieza", body, buttons: [
    { label: "Ahora no", value: "no" }, { label: "Ver dónde", value: "see" },
    ...(fixable.length ? [{ label: "Arreglar", primary: true, value: "fix" }] : []),
  ] });
  if (!S.piece) return;
  if (r === "no" || r === null) { if (quiet.checked) { S.piece.chkOk = sig; changed(); } return; }
  if (r === "see") {
    const first = list[0];
    if (S.locked) setLocked(false);
    setTool("select");
    select(first.pageId, list.filter(x => x.pageId === first.pageId).flatMap(x => x.ids).filter(id => findObj(first.pageId, id)));
    const b = S.sel ? unionBox(selObjs().map(o => boxOf(first.pageId, o))) : null;
    const pe = S.pageEls.get(first.pageId);
    if (pe && b) { const rr = pe.svgEl.getBoundingClientRect(), k = rr.height / pageById(first.pageId).h; window.scrollBy({ top: rr.top + (b.y + b.h / 2) * k - innerHeight * 0.45, behavior: "smooth" }); }
    toast(list.length > 1 ? `Seleccionado lo de la hoja ${first.pageNo}. Vuelve a «⋯ → 🩺 Revisar la pieza» para el resto.` : "Seleccionado: bórralo con Supr o muévelo.", 5000);
    return;
  }
  if (r === "fix") {
    const byPage = new Map();
    for (const x of fixable) { if (!byPage.has(x.pageId)) byPage.set(x.pageId, new Set()); x.fix.forEach(id => byPage.get(x.pageId).add(id)); }
    const ids = [...byPage.keys()];
    commit(ids, (...arrs) => arrs.forEach((arr, i) => { const del = byPage.get(ids[i]); for (let k = arr.length - 1; k >= 0; k--) if (del.has(arr[k].id)) arr.splice(k, 1); }));
    clearSel(); numberMeasures();
    const left = liveIssues().length;
    toast(left ? `Arreglado. Queda ${left === 1 ? "1 cosa" : `${left} cosas`} para mirar a mano (⋯ → 🩺 Revisar la pieza).` : "Arreglado ✓ (↶ para deshacer)", 5000);
  }
}
function openPractice() {
  if (!S.practice) return;
  if (!S.practice.isOpen()) { S.practice.open(); S.followKey = null; }
  document.body.classList.add("practicing"); // en práctica se ocultan las barras de herramientas: más sitio para la partitura
  if (S.atril && !S.practice.isFull()) S.practice.setFull(true); // en el atril, la ventanita mínima
  showMeasures();
  $("#btnPractice").classList.add("active");
  if (!measureList(S.piece).length) toast("Para practicar, marca primero los compases: herramienta «Compases» y arrastra sobre cada línea de la partitura.", 6000);
  else { const n = liveIssues().length; if (n && S.piece.chkOk !== issuesSig(liveIssues())) toast(`⚠ ${n === 1 ? "Hay algo raro" : `Hay ${n} cosas raras`} en los compases de esta pieza: ⋯ → 🩺 Revisar la pieza.`, 5000); }
}
function closePractice() {
  if (!S.practice?.isOpen()) return;
  S.practice.close();
  document.body.classList.remove("practicing");
  for (const pe of S.pageEls.values()) pe.playLayer.innerHTML = "";
  $("#btnPractice").classList.remove("active");
  showMeasures();
}

// Fase 9: grabar un vídeo de la partitura (el módulo se carga solo al usarlo)
async function startRecording() {
  if (!S.piece || !S.practice) return;
  if (!S.practice.isOpen()) openPractice();
  if (S.practice.playing()) S.practice.stop();
  if (S.practice.isFull()) S.practice.setFull(false);
  let mod;
  try { mod = await import("./video.js"); } catch (e) { console.error(e); toast("No se pudo cargar la grabación de vídeo."); return; }
  await mod.openRecorder({ piece: () => S.piece, view: () => trPieces().view, sound: () => trPieces().sound, tr: trInfo, changed, plan: () => S.practice.plan() });
  S.practice.refresh();
}

// Pantalla completa de práctica: solo la partitura y una ventanita con lo mínimo
function setPracticeFull(on) {
  document.body.classList.toggle("pr-full", on);
  if (on) {
    S.zoomBeforeFull = { zoom: S.zoom, fit: S.fitMode };
    try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch { /* sin pantalla completa del navegador: basta con ocultar las barras */ }
    setTimeout(() => { fitZoom(); S.followKey = null; }, 300);
  } else {
    if (document.fullscreenElement && !S.atril) document.exitFullscreen?.().catch(() => {}); // en el atril se sigue en pantalla completa
    const z = S.zoomBeforeFull;
    setTimeout(() => { if (!z || z.fit) fitZoom(); else { S.zoom = z.zoom; S.fitMode = false; applyZoomSizes(); } S.followKey = null; }, 300);
  }
}

/* ---------- Fase 8: atril (tablet y móvil con pedal) ----------
   Pantalla completa, solo la partitura, modo lectura, la pantalla no se apaga y se pasa de página con el pedal
   (flechas o AvPág/RePág, que es lo que envían casi todos) o tocando los bordes de la pantalla. */
let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && !wakeLock && navigator.wakeLock) { wakeLock = await navigator.wakeLock.request("screen"); wakeLock.addEventListener?.("release", () => { wakeLock = null; }); }
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { wakeLock = null; /* sin permiso (batería baja…): no pasa nada */ }
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && S.atril) keepAwake(true);
  // 11.27: en el móvil, al cambiar de app o apagar la pantalla se guarda ya lo pendiente (antes esperaba 0,7 s y se podía perder)
  if (document.visibilityState === "hidden" && S.piece) { if (S.inline) finishInline(true); saveDeb.flush(); }
});
window.addEventListener("pagehide", () => { if (S.piece) saveDeb.flush(); });
function setAtril(on) {
  if (!S.piece || Boolean(S.atril) === on) return;
  S.atril = on;
  document.body.classList.toggle("atril", on);
  $("#atrilBar").hidden = !on;
  $("#edAtril").classList.toggle("active", on);
  if (on) {
    S.lockBeforeAtril = S.locked;
    setLocked(true);
    closeOrganizer();
    S.atrilFs = false;
    try {
      const r = document.documentElement.requestFullscreen?.();
      if (r) r.then(() => { S.atrilFs = true; }).catch(() => {});
    } catch { /* sin pantalla completa: basta con ocultar las barras */ }
    keepAwake(true);
    if (S.practice?.isOpen() && !S.practice.isFull()) S.practice.setFull(true);
    setTimeout(() => { fitZoom(); updateAtrilCounter(); }, 300);
    toast("Atril: pasa de página con el pedal, las flechas o tocando los bordes de la pantalla.", 3500);
  } else {
    setLocked(Boolean(S.lockBeforeAtril));
    S.atrilFs = false;
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    keepAwake(false);
    if (S.practice?.isFull()) S.practice.setFull(false);
    setTimeout(() => fitZoom(), 300);
  }
}
// Hojas visibles: arriba de cada una en la ventana
function pageTops() {
  return S.piece.pages.map(p => S.pageEls.get(p.id)?.div).filter(Boolean).map(d => { const r = d.getBoundingClientRect(); return { top: r.top + window.scrollY, bottom: r.bottom + window.scrollY }; });
}
// Siguiente o anterior: hoja a hoja si cabe en la pantalla; si no, de pantalla en pantalla
export function turnPage(dir) {
  if (!S.piece) return;
  const vh = window.innerHeight, y = window.scrollY, tops = pageTops();
  const head = S.atril ? 0 : ($("#view-editor .ed-head")?.getBoundingClientRect().bottom || 0);
  const view = vh - head, pad = 6;
  const cur = tops.findIndex(t => t.bottom > y + head + 20);
  let to = y;
  if (dir > 0) {
    const c = tops[cur];
    if (c && c.bottom > y + vh + 4) to = Math.min(c.bottom - view + 8, y + view * 0.85);
    else { const n = tops.find(t => t.top > y + head + pad + 2); to = n ? n.top - head - pad : y; }
  } else {
    const c = tops[cur];
    if (c && y + head + pad > c.top + 4) to = Math.max(c.top - head - pad, y - view * 0.85);
    else {
      const p = tops[cur - 1];
      if (p) to = p.bottom - p.top > view ? p.bottom - view + 8 : p.top - head - pad;
    }
  }
  window.scrollTo({ top: Math.max(0, to), behavior: "auto" });
  updateAtrilCounter();
}
function updateAtrilCounter() {
  if (!S.piece || !S.atril) return;
  const tops = pageTops(), y = window.scrollY + window.innerHeight * 0.35;
  let i = tops.findIndex(t => t.bottom > y);
  if (i < 0) i = tops.length - 1;
  $("#atrilCount").textContent = `${i + 1} / ${tops.length}`;
}
window.addEventListener("scroll", () => { if (S.atril) requestAnimationFrame(updateAtrilCounter); }, { passive: true });
// Teclas del pedal: siempre AvPág/RePág; las flechas, en modo lectura o en el atril (editando, mueven lo seleccionado)
const NEXT_KEYS = ["PageDown", "ArrowRight", "ArrowDown"], PREV_KEYS = ["PageUp", "ArrowLeft", "ArrowUp"];
function pedalKey(e) {
  const arrows = S.atril || S.locked;
  if (e.key === "PageDown" || (arrows && NEXT_KEYS.includes(e.key))) { e.preventDefault(); turnPage(1); return true; }
  if (e.key === "PageUp" || (arrows && PREV_KEYS.includes(e.key))) { e.preventDefault(); turnPage(-1); return true; }
  return false;
}

/* ---------- Fase 14: pentagrama editable (escribir notas) ---------- */
async function insertNotes() {
  finishInline(true);
  const pid = S.sel?.pageId || visiblePageId(); const pg = pageById(pid); if (!pg) return;
  const at = placement(pid);
  try { await loadVex(); } catch { toast("No se pudo cargar el dibujo de notas (vendor/vexflow). Revisa que la carpeta esté subida.", 6000); return; }
  const o = defaultNotes(at.x, at.y, Math.max(160, Math.min(at.w, pg.w - 20)), sanitizePractice(S.piece.practice).ts);
  keepInside(pg, [o]);
  if (!at.under) freeSpot(pid, o);
  commit(pid, arr => arr.push(o));
  setTool("select"); select(pid, o.id);
  await editNotes(pid, o.id, true);
}
// Abre el panel de notas: la hoja se actualiza a la vez y, al terminar, todo queda en un solo paso de deshacer
async function editNotes(pageId, oid, isNew = false) {
  if (!findObj(pageId, oid)) return;
  if (noEdit()) { await listenNotes(pageId, oid); return; }
  try { await loadVex(); } catch { toast("No se pudo cargar el dibujo de notas.", 5000); return; }
  absorbFor(pageId, oid);
  const original = clone(findObj(pageId, oid));
  const put = (v) => { const pg = pageById(pageId); const i = pg?.objs.findIndex(x => x.id === oid) ?? -1; if (i >= 0) { pg.objs[i] = v; renderPageObjs(pageId); } };
  clearSel();
  const g = gOf(pageId, oid);
  if (g) { const r = g.getBoundingClientRect(); window.scrollBy({ top: r.top - 70, behavior: "smooth" }); }
  const r = await openNotesEditor(original, { onLive: (v) => put(v) });
  put(clone(original));
  if (r && JSON.stringify(r) !== JSON.stringify(original)) commit(pageId, objs => { const i = objs.findIndex(x => x.id === oid); if (i >= 0) objs[i] = r; });
  else if (!r && isNew && !original.ev.length) commit(pageId, objs => { const i = objs.findIndex(x => x.id === oid); if (i >= 0) objs.splice(i, 1); }); // nuevo y cancelado: fuera
  if (findObj(pageId, oid)) select(pageId, oid);
}
// 11.25: escuchar un pentagrama sin poder cambiarlo (modo ver, móvil y tablet)
async function listenNotes(pageId, oid) {
  const o = findObj(pageId, oid); if (!o || document.body.classList.contains("notes-editing")) return;
  try { await loadVex(); } catch { toast("No se pudo cargar el dibujo de notas.", 5000); return; }
  document.body.classList.add("notes-listen");
  const g = gOf(pageId, oid);
  if (g) { const r = g.getBoundingClientRect(); window.scrollBy({ top: r.top - 70, behavior: "smooth" }); }
  try { await openNotesEditor(clone(o), { readOnly: true }); } finally { document.body.classList.remove("notes-listen"); }
}
export async function openNotesOf(pageIndexN = 0) { // hoja nueva con plantilla «Pentagrama editable»: se abre el panel directamente
  const pg = S.piece?.pages[pageIndexN]; const o = pg?.objs.find(x => x.t === "notes");
  if (o) await editNotes(pg.id, o.id);
}

/* ---------- Fase 4b: cajas de acordes y rasgueos ---------- */
function strumCtx(ts) {
  return { ts: ts || sanitizePractice(S.piece.practice).ts, lib: S.settings.strumLib || [],
    saveLib: async (l) => { S.settings.strumLib = l; await saveSettings(S.settings); } };
}
const numN = (v) => Number(v) || 0;
async function insertBoxes() {
  finishInline(true);
  const pid = S.sel?.pageId || visiblePageId(); const pg = pageById(pid); if (!pg) return;
  const at = placement(pid);
  const w = Math.max(120, Math.min(at.w, pg.w - 20));
  if (at.under) at.y += 8; // un poco más de aire entre filas de cajas
  const r = await boxesRowDialog(null, { ...strumCtx(), w, n: S.settings.boxesN || 8, h: S.settings.boxesH || 36 });
  if (!r) return;
  const o = sanitizeBoxesObj({ ...r, x: at.x, y: at.y, w }, uid("o"), numN);
  keepInside(pg, [o]);
  if (!at.under) freeSpot(pid, o);
  commit(pid, arr => arr.push(o));
  setTool("select"); select(pid, o.id);
  S.settings.boxesN = r.cells.length; S.settings.boxesH = r.h; persistSettings();
  toast("Fila colocada. Doble clic en una caja para retocarla o ponerle rasgueo; con la fila seleccionada, «Cajas» pone otra debajo. Repeticiones y saltos: herramienta «Compases».", 7000);
}
// Doble clic en una fila de cajas: sobre una caja, sus acordes; sobre el texto de encima, la fila entera
async function editBoxes(pageId, o, p) {
  const L = boxesLayout(o);
  let i = -1;
  if (p && p.y >= L.top - 2) i = clamp(Math.floor((p.x - o.x) / L.cw), 0, L.n - 1);
  if (i >= 0) { await editCells(pageId, o.id, i); return; }
  const r = await boxesRowDialog(o, { ...strumCtx(), w: o.w });
  if (!r) return;
  commit(pageId, objs => {
    const t = objs.find(x => x.id === o.id); if (!t) return;
    const n = sanitizeBoxesObj({ ...t, ...r }, t.id, numN);
    Object.assign(t, { label: n.label, cells: n.cells, h: n.h, meas: n.meas, stCount: n.stCount, ch: n.ch });
    if (n.ana) t.ana = n.ana; else delete t.ana;
    if (n.pb) t.pb = n.pb; else delete t.pb;
  });
  if (r.cellByCell) await editCells(pageId, o.id, 0);
}
async function editCells(pageId, id, i) {
  for (;;) {
    const row = findObj(pageId, id); if (!row || !row.cells[i]) return;
    const m = measureList(S.piece).find(x => x.rowId === id && x.i === i);
    const r = await boxCellDialog(row, i, { ...strumCtx(m?.ts), chordNames: Object.keys(chordLibrary()), measNo: m?.n });
    if (!r) return;
    commit(pageId, objs => {
      const t = objs.find(x => x.id === id); if (!t) return;
      t.cells[i] = r.cell;
      if (r.applyStrumAll && r.cell.st) t.cells.forEach(c => { c.st = clone(r.cell.st); });
    });
    if (!r.nav) return;
    i += r.nav === "next" ? 1 : -1;
  }
}
async function insertStrum() {
  finishInline(true);
  const r = await strumDialog(null, strumCtx());
  if (!r) return;
  const w = Math.max(40, r.slots.length * 13), h = r.count ? 36 : 26;
  setTool("select");
  setPending({ kind: "strum", st: r, w, h }, "Toca la hoja donde quieras el rasgueo (Esc cancela)");
}

/* ---------- Mover la selección a otra hoja ---------- */
async function moveToPageDialog() {
  if (!S.sel) return;
  const from = S.sel.pageId, fi = pageIndex(from);
  const sel = el("select", { id: "mvTarget", class: "full" });
  S.piece.pages.forEach((p, i) => { if (p.id !== from) sel.append(el("option", { value: p.id, text: `Hoja ${i + 1}${p.w > p.h ? " (horizontal)" : ""}`, selected: i === fi + 1 })); });
  sel.append(el("option", { value: "new:v", text: "Una hoja nueva vertical (debajo de esta)" }), el("option", { value: "new:h", text: "Una hoja nueva horizontal (debajo de esta)" }));
  const r = await dialog({ title: "Mover a otra hoja", help: "editar", body: el("div", { class: "field" }, el("label", { text: "Llevar lo seleccionado a…" }), sel),
    buttons: [{ label: "Cancelar", value: null }, { label: "Mover", primary: true, value: c => c.querySelector("#mvTarget").value }] });
  if (!r) return;
  const ids = new Set(S.sel.ids);
  let to = r;
  if (r.startsWith("new:")) {
    const np = blankPageOriented(r.slice(4));
    to = np.id;
    commitPages(pages => {
      const src = pages.find(p => p.id === from);
      const moved = src.objs.filter(o => ids.has(o.id));
      src.objs = src.objs.filter(o => !ids.has(o.id));
      np.objs.push(...moved); keepInside(np, moved);
      pages.splice(pages.findIndex(p => p.id === from) + 1, 0, np);
    });
  } else {
    const dst = pageById(to);
    commit([from, to], (src, d) => {
      const moved = src.filter(o => ids.has(o.id));
      for (let i = src.length - 1; i >= 0; i--) if (ids.has(src[i].id)) src.splice(i, 1);
      keepInside(dst, moved); d.push(...moved);
    });
  }
  select(to, [...ids]);
  S.pageEls.get(to)?.div.scrollIntoView({ behavior: "smooth", block: "start" });
  toast(`Movido a la hoja ${pageIndex(to) + 1}`);
}

/* ---------- Organizador de hojas ---------- */
function openPagesOrganizer(mode = "pages") {
  if (noEdit()) { toast("Las hojas se organizan desde el ordenador."); return; }
  closePractice();
  finishInline(true); clearSel(); clearPending();
  openOrganizer({
    piece: () => S.piece,
    commitPages,
    undo: () => undo(),
    saveNow: async () => { saveDeb.flush(); await saving; },
    goto: (id) => S.pageEls.get(id)?.div.scrollIntoView({ block: "start" }),
    exportPages: (pages, fileName) => exportPiecePdf(S.piece, { pages, fileName }),
    replacePiece: (np) => { S.piece = np; S.undo = []; S.redo = []; clearSel(); buildPages(); updateHistoryButtons(); setSaveState("Guardado ✓"); },
    refreshThumb: async () => { try { S.piece.thumb = await pieceThumb(S.piece); changed(); } catch (e) { console.warn(e); } },
    openPiece: async (id) => { const p = await closeEditor(); S.onClose?.(p, { open: id }); },
    close: async () => { const p = await closeEditor(); S.onClose?.(p); },
    discardAndClose: async (fn) => { S.noSave = true; await closeEditor(); await fn(); S.onClose?.(null); },
  }, { mode });
}

/* ---------- Tempo de la obra (fase 5) ---------- */
// 1) un cambio «desde aquí ♩ = …» en el primer compás; 2) textos de la pieza; 3) texto del PDF (2 primeras hojas)
async function findPieceTempo() {
  const M = measureList(S.piece);
  if (M[0]?.mk?.bpm) return M[0].mk.bpm;
  for (const pg of S.piece.pages) for (const o of pg.objs) if (o.t === "text") { const v = findTempoInText(o.text); if (v) return v; }
  let n = 0;
  for (const pg of S.piece.pages) {
    if (pg.src?.kind !== "pdf" || !pg.src.pdfId) continue;
    if (++n > 2) break;
    try {
      const doc = await getPdfDoc(pg.src.pdfId);
      const tc = await (await doc.getPage(pg.src.index + 1)).getTextContent();
      const v = findTempoInText(tc.items.map(i => i.str).join(" "));
      if (v) return v;
    } catch (e) { console.warn(e); }
  }
  return 0;
}

/* ---------- Título y etiquetas ---------- */
async function titleDialog() {
  const box = el("div", {},
    el("div", { class: "field" }, el("label", { text: "Título" }), el("input", { type: "text", id: "tTitle", value: S.piece.title, class: "full" })),
    el("div", { class: "field" }, el("label", { text: "Etiquetas (separadas por comas)" }), el("input", { type: "text", id: "tTags", value: (S.piece.tags || []).join(", "), class: "full", placeholder: "Ej: clásica, CAGED, estudiando" })),
    tempoFields(S.piece.practice));
  wireTagInput(box.querySelector("#tTags"));
  const v = await dialog({ title: "Título, etiquetas y tempo", help: "pieza", body: box, buttons: [{ label: "Cancelar", value: null }, { label: "Guardar", primary: true, value: c => ({ t: c.querySelector("#tTitle").value, g: c.querySelector("#tTags").value, ...readTempo(c) }) }] });
  if (!v) return;
  S.piece.title = v.t.trim() || S.piece.title;
  S.piece.tags = v.g.split(",").map(x => x.trim()).filter(Boolean).slice(0, 30);
  S.piece.practice = applyTempo(S.piece.practice, v);
  if (S.practice?.isOpen()) { closePractice(); openPractice(); }
  $("#edTitle").textContent = S.piece.title;
  changed();
}

function zOrder(front) {
  if (!S.sel) return;
  const ids = new Set(S.sel.ids);
  commit(S.sel.pageId, objs => {
    const moving = objs.filter(o => ids.has(o.id)), rest = objs.filter(o => !ids.has(o.id));
    objs.length = 0;
    objs.push(...(front ? [...rest, ...moving] : [...moving, ...rest]));
  });
}
function nudge(dx, dy) {
  if (!S.sel) return;
  const ids = new Set(S.sel.ids);
  commit(S.sel.pageId, objs => objs.filter(o => ids.has(o.id)).forEach(o => moveObj(o, dx, dy)), { key: "nudge:" + [...ids].join(",") });
}
function applyStyle(kind, value) {
  if (!S.sel) return;
  const ids = new Set(S.sel.ids);
  commit(S.sel.pageId, objs => {
    for (const t of objs) {
      if (!ids.has(t.id)) continue;
      const eraser = t.t === "path" && t.kind === "eraser";
      if (kind === "color" && (t.t === "text" || t.t === "line" || t.t === "ellipse" || (t.t === "path" && !eraser))) t.color = value;
      if (kind === "font" && t.t === "text") t.size = value;
      if (kind === "line") { if (t.t === "line" || (t.t === "path" && !eraser)) t.w = value; if (t.t === "ellipse") t.sw = value; }
      if (kind === "eraser" && eraser) t.w = value;
      if (kind === "patch") { if (t.t === "rect") t.fill = value; if (eraser) t.color = value; }
    }
  }, { key: `style:${kind}:${[...ids].join(",")}` });
}

/* ================= Panel de acordes ================= */
function rebuildChordList() {
  const list = $("#chordList");
  const q = ($("#chordSearch").value || "").trim().toLowerCase();
  list.innerHTML = "";
  for (const [name, m] of Object.entries(chordLibrary())) {
    if (q && !name.toLowerCase().includes(q)) continue;
    const item = el("button", { class: "chord-item", type: "button", title: name }, chordPreviewSvg(m, 52), el("span", { text: name }));
    item.addEventListener("click", () => {
      $("#chordPanel").hidden = true;
      setTool("select");
      setPending({ kind: "chord", model: m }, `Toca la página para colocar ${name} (Esc cancela)`);
    });
    if (isCustomChord(name)) {
      const del = el("span", { class: "chord-del", title: `Quitar ${name} de la biblioteca`, text: "×" });
      del.addEventListener("click", async (e) => {
        e.stopPropagation();
        await deleteChordFromLibrary(name);
        rebuildChordList();
        toast(`«${name}» quitado de la biblioteca`);
      });
      item.append(del);
    }
    list.append(item);
  }
}

/* ================= Conexión de la barra ================= */
export function wireEditorUi() {
  buildTextStyleBar(); buildHlRow(); // 11.20
  $("#edBack").addEventListener("click", async () => { const p = await closeEditor(); S.onClose?.(p); });
  $("#edTitle").addEventListener("click", titleDialog);
  $("#edPages").addEventListener("click", () => openPagesOrganizer("pages"));
  $("#btnImage").addEventListener("click", () => $("#fileImage").click());
  $("#fileImage").addEventListener("change", async (e) => { const fs = [...e.target.files]; e.target.value = ""; for (const f of fs) await insertImageBlob(f); });
  $("#btnPasteAny").addEventListener("click", pasteButton);
  $("#btnStaff").addEventListener("click", insertStaff);
  S.practice = buildPracticePanel({
    getPiece: () => S.piece, measures: () => measureList(S.piece), changed, findTempo: findPieceTempo,
    drawOverlay: drawPracticeOverlay, close: closePractice, record: startRecording,
    // 11.3: tono y cejilla
    viewPiece: () => trPieces().view, soundPiece: () => trPieces().sound, trInfo, setTr, saveTrCopy,
    capoDialog: async () => { const m = await import("./capo.js"); await m.capoDialog({ info: trInfo(), getInfo: trInfo, setTr, saveCapo, pieceCapo: S.piece.capo || 0 }); }, soundsHelp: () => import("./soundhelp.js").then(m => m.openSoundsHelp()),
    signs: (on) => { S.signMode = on; document.body.classList.toggle("pr-signs", on); },
    fullscreen: setPracticeFull,
  });
  document.addEventListener("fullscreenchange", () => {
    if (document.fullscreenElement) return;
    if (S.atril && S.atrilFs) { setAtril(false); return; } // al salir de pantalla completa (Esc, atrás) se sale del atril
    if (S.practice?.isFull()) S.practice.setFull(false);
  });
  document.body.append(S.practice.el);
  $("#btnPractice").addEventListener("click", () => (S.practice.isOpen() ? closePractice() : openPractice()));
  $("#btnNeck").addEventListener("click", () => insertNeck());
  $("#btnChordRow").addEventListener("click", insertChordRow);
  $("#btnBoxes").addEventListener("click", insertBoxes);
  $("#btnNotes").addEventListener("click", () => { closeToolPops(); insertNotes(); });
  $("#btnStrum").addEventListener("click", insertStrum);
  const neckPanel = buildNeckPanel((o) => insertNeck(o));
  $("#view-editor").append(neckPanel);
  $("#btnNeckPanel").addEventListener("click", () => { neckPanel.hidden = !neckPanel.hidden; });
  $("#selMove").addEventListener("click", moveToPageDialog);
  $("#zoneCopy").addEventListener("click", zoneCopy);
  $("#zoneCut").addEventListener("click", () => zoneCut(true));
  $("#zoneDup").addEventListener("click", zoneDuplicate);
  $("#zoneDel").addEventListener("click", () => zoneCut(false));
  document.addEventListener("paste", onPasteEvent);
  const onCopyEvent = (e) => {
    if (!S.piece || !clipboard || clipboard.markWritten || Date.now() - (clipboard.at || 0) > 1000) return; // solo justo tras copiar en la app
    const t = e.target;
    if (t instanceof HTMLElement && (t.isContentEditable || ["INPUT", "TEXTAREA"].includes(t.tagName))) return;
    if (window.getSelection()?.toString()) return; // copiando texto de la página: lo normal
    try { e.clipboardData.setData("text/plain", clipboard.mark); e.preventDefault(); clipboard.markWritten = true; }
    catch { clipboard.noMark = true; }
  };
  document.addEventListener("copy", onCopyEvent);
  document.addEventListener("cut", onCopyEvent);
  // arrastrar imágenes (desde el escritorio o desde otra web) sobre una hoja
  $("#pages").addEventListener("dragover", (e) => { if (S.piece && !S.locked && [...(e.dataTransfer?.types || [])].includes("Files")) e.preventDefault(); });
  $("#pages").addEventListener("drop", async (e) => {
    if (!S.piece || S.locked) return;
    const files = [...(e.dataTransfer?.files || [])].filter(f => /^image\//.test(f.type));
    if (!files.length) return;
    e.preventDefault();
    const pe = pageElAt(e.clientX, e.clientY);
    for (const f of files) await insertImageBlob(f, pe?.pageId, pe ? clientToPage(pe, e.clientX, e.clientY) : null);
  });
  $("#zoomIn").addEventListener("click", () => setZoom(S.zoom * 1.15));
  $("#zoomOut").addEventListener("click", () => setZoom(S.zoom / 1.15));
  $("#zoomFit").addEventListener("click", () => fitZoom());
  $("#lockBtn").addEventListener("click", () => setLocked(false));
  // fase 10: ✓ Hecho, menú ⋯ de la pieza, herramientas en grupos y ⋯ de la selección
  $("#edDone").addEventListener("click", () => setLocked(true));
  wireDropdown($("#edMore"), $("#edMenu"), { keep: "#zoomOut, #zoomIn" });
  wireDropdown($("#selMore"), $("#selMenu"));
  $("#edMeta").addEventListener("click", () => titleDialog());
  $("#edAi").addEventListener("click", async () => {
    if (!S.piece) return;
    saveDeb.flush(); await new Promise(r => setTimeout(r, 300));
    document.dispatchEvent(new CustomEvent("pt-prepare-ai", { detail: S.piece.id }));
  });
  wireToolGroups();
  // fase 8: atril
  $("#edAtril").addEventListener("click", () => setAtril(!S.atril));
  $("#atrilExit").addEventListener("click", () => setAtril(false));
  $("#atrilPrev").addEventListener("click", () => turnPage(-1));
  $("#atrilNext").addEventListener("click", () => turnPage(1));
  $("#atrilPractice").addEventListener("click", () => (S.practice?.isOpen() ? closePractice() : openPractice()));
  $("#atrilTapPrev").addEventListener("click", () => turnPage(-1));
  $("#atrilTapNext").addEventListener("click", () => turnPage(1));
  $("#undoBtn").addEventListener("click", undo);
  $("#redoBtn").addEventListener("click", redo);
  $("#edRecord").addEventListener("click", () => { $("#edMenu").hidden = true; startRecording(); });
  $("#edCheck").addEventListener("click", () => { $("#edMenu").hidden = true; reviewPiece(); });
  // 11.20: hojas oscuras con un toque (solo se ofrece cuando la app está en modo oscuro)
  const syncDarkPages = () => { const T = window.ptTheme, b = $("#edDarkPages"); if (!T || !b) return; b.hidden = T.resolved() !== "dark"; b.textContent = T.darkPages() ? "📄 Hojas claras (papel blanco)" : "🌓 Hojas oscuras"; };
  $("#edDarkPages").addEventListener("click", () => { const T = window.ptTheme; if (!T) return; T.setDarkPages(!T.darkPages()); syncDarkPages(); });
  document.addEventListener("pt-theme", syncDarkPages);
  syncDarkPages();
  $("#edVideo").addEventListener("click", async () => {
    const v = await promptDialog("Vídeo de la pieza", "Dirección del vídeo para las etiquetas de bucle (vacío = ninguno)", S.piece.videoUrl, "https://…");
    if (v === null) return;
    const u = normalizeUrl(v);
    if (u && !isHttpUrl(u)) { toast("La dirección no es válida."); return; }
    S.piece.videoUrl = u; changed();
    toast(u ? "Vídeo asignado a la pieza" : "Vídeo quitado");
  });
  $("#edExport").addEventListener("click", async () => {
    finishInline(true);
    let where = "down";
    if (await driveConnected()) {
      where = await dialog({ title: "Exportar PDF", body: el("p", { text: "¿Descargar el PDF o guardarlo en Drive (Apps/Backups/editorpartituras/pdf), para verlo o imprimirlo desde allí?" }),
        buttons: [{ label: "Cancelar", value: null }, { label: "☁️ A Drive", value: "drive" }, { label: "Descargar", primary: true, value: "down" }] });
      if (!where) return;
    }
    try {
      toast("Generando PDF…", 10000);
      const res = await exportPiecePdf(S.piece, where === "drive" ? { download: false } : {});
      if (where === "drive") { await uploadPdf(S.piece, res.bytes); return; }
      toast(res.rasterObjs ? `PDF exportado (${res.rasterObjs} elemento(s) como imagen por sus símbolos o por estar en hoja girada)` : "PDF exportado (vectorial)");
    } catch (e) { console.error(e); toast("No se pudo exportar: " + (e?.message || e)); }
  });

  $$("#edTools [data-tool], #subTools [data-tool]").forEach(b => b.addEventListener("click", () => { clearPending(); setTool(b.dataset.tool); }));
  $$("#subTools .finger").forEach(b => b.addEventListener("click", () => { setTool("select"); setPending({ kind: "finger", n: Number(b.dataset.finger) }, `Toca la página para colocar el dedo ${b.dataset.finger}`); }));
  $("#btnLoop").addEventListener("click", async () => {
    const r = await loopDialog("", "");
    if (r) { setTool("select"); setPending({ kind: "loop", text: r.text, url: r.url }, `Toca la página para colocar ${r.text}`); }
  });
  $("#techSelect").addEventListener("change", (e) => {
    const v = e.target.value; e.target.value = "";
    if (v) { setTool("select"); setPending({ kind: "text", text: v }, `Toca la página para colocar «${v}»`); }
  });
  $("#btnChords").addEventListener("click", () => {
    const p = $("#chordPanel"); p.hidden = !p.hidden;
    if (!p.hidden) { rebuildChordList(); $("#chordSearch").focus(); }
  });
  $("#chordPanelClose").addEventListener("click", () => { $("#chordPanel").hidden = true; });
  $("#chordSearch").addEventListener("input", rebuildChordList);
  $("#btnNewChord").addEventListener("click", async () => {
    const r = await openChordEditor(null, "new");
    if (!r) return;
    if (r.action === "save") {
      await saveChordToLibrary(r.model);
      toast(`«${r.model.name}» guardado en tu biblioteca de acordes`);
    }
    setTool("select");
    setPending({ kind: "chord", model: r.model }, "Toca la página para colocarlo (Esc cancela)");
  });

  // Estilo: se aplica al momento (al escribir o con las flechitas) a lo seleccionado y queda como valor por defecto
  const bindStyle = (id, kind, settingKey, parse) => {
    const inp = $("#" + id);
    const handler = () => {
      const v = parse(inp.value);
      if (v === null) return;
      if (S.sel) applyStyle(kind, v);
      S.settings[settingKey] = v; persistSettings();
    };
    inp.addEventListener("input", handler);
    inp.addEventListener("change", handler);
  };
  const numParse = (min, max) => (raw) => { const n = parseFloat(String(raw).replace(",", ".")); return Number.isFinite(n) ? clamp(n, min, max) : null; };
  bindStyle("setFont", "font", "fontSize", numParse(4, 120));
  bindStyle("setLine", "line", "lineWidth", numParse(0.2, 20));
  bindStyle("setEraser", "eraser", "eraserSize", numParse(2, 80));
  bindStyle("setColor", "color", "color", v => v);
  bindStyle("setPatch", "patch", "patchColor", v => v);

  $("#selEdit").addEventListener("click", () => editObject(S.sel?.pageId, single()));
  $("#selDup").addEventListener("click", duplicateSelected);
  $("#selCopy").addEventListener("click", () => copySelected(false));
  $("#selCut").addEventListener("click", () => copySelected(true));
  $("#btnPaste").addEventListener("click", paste);
  $("#selDel").addEventListener("click", deleteSelected);
  $("#selCrop").addEventListener("click", () => cropSelectedImage().catch(e => toast("No se pudo: " + e.message, 5000)));
  $("#selFitW").addEventListener("click", fitSelectedImageWidth);
  $("#selFront").addEventListener("click", () => zOrder(true));
  $("#selBack").addEventListener("click", () => zOrder(false));

  $("#pages").addEventListener("wheel", (e) => {
    if (!S.piece || !(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    setZoom(S.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1), e);
  }, { passive: false });

  document.addEventListener("keydown", onKey);
}

function onKey(e) {
  if (!S.piece || organizerOpen() || document.querySelector(".modal-backdrop") || document.body.classList.contains("notes-editing")) return;
  const t = e.target;
  if (e.key === " " && S.practice?.isOpen() && !(t.tagName === "INPUT" && t.type === "text") && t.tagName !== "TEXTAREA" && !S.inline) {
    e.preventDefault(); S.practice.toggle(); return;
  }
  const typing = t instanceof HTMLElement && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));
  if (typing) return;
  if (!e.ctrlKey && !e.metaKey && !e.altKey) { // fase 8: pedal y atril
    if (pedalKey(e)) return;
    if (S.atril && e.key === "Escape") { e.preventDefault(); if (S.practice?.isOpen()) closePractice(); else setAtril(false); return; }
  }
  if (S.practice?.isOpen() && !e.ctrlKey && !e.metaKey && !e.altKey) { // pantalla completa de práctica: F para entrar o salir, Esc para salir
    if (e.key === "f" || e.key === "F") { e.preventDefault(); S.practice.setFull(!S.practice.isFull()); return; }
    if (e.key === "Escape" && S.practice.isFull()) { e.preventDefault(); S.practice.setFull(false); return; }
    if (e.key === "Escape" && !S.practice.playing() && !S.pending && !S.zone && !S.drag && !S.draw && !S.sel) { e.preventDefault(); closePractice(); return; }
  }
  const mod = e.ctrlKey || e.metaKey;
  if (e.key === "Escape") {
    if (S.pending) { clearPending(); toast("Cancelado"); return; }
    if (!$("#chordPanel").hidden) { $("#chordPanel").hidden = true; return; }
    if (S.drag || S.draw) { cancelDrag(); return; }
    if (S.zone) { clearZone(); return; }
    clearSel(); setTool("select"); return;
  }
  if (mod && (e.key === "+" || e.key === "=")) { e.preventDefault(); setZoom(S.zoom * 1.15); return; }
  if (mod && e.key === "-") { e.preventDefault(); setZoom(S.zoom / 1.15); return; }
  if (mod && e.key === "0") { e.preventDefault(); fitZoom(); return; }
  if (S.locked) return;
  const k = e.key.toLowerCase();
  if (mod && k === "z" && !e.shiftKey) { e.preventDefault(); undo(); return; }
  if (mod && (k === "y" || (k === "z" && e.shiftKey))) { e.preventDefault(); redo(); return; }
  if (S.zone) {
    if (mod && k === "c") { S.keyCopy = true; zoneCopy(); S.keyCopy = false; return; }
    if (mod && k === "x") { S.keyCopy = true; zoneCut(true); S.keyCopy = false; return; }
    if (mod && k === "d") { e.preventDefault(); zoneDuplicate(); return; }
    if (!mod && (e.key === "Delete" || e.key === "Backspace")) { e.preventDefault(); zoneCut(false); return; }
  }
  if (mod && k === "d") { e.preventDefault(); duplicateSelected(); return; }
  // Ctrl+C / Ctrl+X: no se cancela la tecla, así llega el evento «copy» y deja la marca en el portapapeles
  if (mod && k === "c") { if (S.sel) { S.keyCopy = true; copySelected(false); S.keyCopy = false; } return; }
  if (mod && k === "x") { if (S.sel) { S.keyCopy = true; copySelected(true); S.keyCopy = false; } return; }
  // Ctrl+V: lo resuelve el evento «paste» (puede traer una imagen o un texto de fuera); si no llega, se pega lo interno
  if (mod && k === "v") { const t0 = Date.now(); setTimeout(() => { if (S.pastedAt < t0 && clipboard && S.piece) paste(); }, 180); return; }
  if (mod && k === "a") {
    e.preventDefault();
    const pid = S.sel?.pageId || visiblePageId();
    const ids = pageById(pid)?.objs.map(o => o.id) || [];
    setTool("select");
    if (ids.length) select(pid, ids);
    return;
  }
  if (mod) return;
  if (S.sel) {
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); deleteSelected(); return; }
    if (e.key === "Enter") { e.preventDefault(); editObject(S.sel.pageId, single()); return; }
    const step = e.shiftKey ? 5 : 1;
    const arrows = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    // números de traste: ↑ ↓ los pasan a la cuerda de arriba / abajo
    const sel = selObjs();
    if ((e.key === "ArrowUp" || e.key === "ArrowDown") && sel.length && sel.every(o => o.tab)) {
      e.preventDefault();
      const pid = S.sel.pageId, dir = e.key === "ArrowUp" ? -1 : 1;
      commit(pid, arr => arr.filter(o => S.sel.ids.has(o.id)).forEach(o => {
        for (const st of pageById(pid).objs) {
          if (st.t !== "staff" && st.t !== "notes") continue;
          const l = nearestTabLine(st, { x: o.x, y: o.y }, 0.3);
          if (l && l.string + dir >= 1 && l.string + dir <= 6) { o.y = r2(l.y + dir * l.gap); break; }
        }
      }));
      refreshSelection();
      return;
    }
    if (arrows[e.key]) { e.preventDefault(); nudge(...arrows[e.key]); return; }
  }
  const tools = { v: "select", m: "zone", t: "text", n: "tabnum", c: "measures", p: "pen", h: "hl", l: "line", f: "arrow", o: "ellipse", r: "rect", b: "eraser" };
  if (tools[k]) { clearPending(); setTool(tools[k]); }
}
