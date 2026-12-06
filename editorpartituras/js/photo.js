// Fase 7: fotos y capturas. Girar, recortar y «mejorar para leer» antes de usarlas, y piezas nuevas a partir de fotos.
// Una captura horizontal va en una hoja VERTICAL, ajustada al ancho (como la letra de una canción).
import { el, uid, toast, dialog, clamp, num, fmtDate } from "./util.js";
import { dbTx, bumpChanges } from "./db.js";
import { newPiece, blankPage, A4, sanitizePiece } from "./model.js";
import { prepareImage } from "./images.js";
import { pieceThumb } from "./thumbs.js";

const MARGIN = 24;

function loadImg(blob) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => res({ img, url });
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("No se reconoce la imagen.")); };
    img.src = url;
  });
}
const rotDims = (w, h, rot) => (rot % 180 ? { w: h, h: w } : { w, h });
// Dibuja la imagen girada (0, 90, 180, 270) en un lienzo de escala k
function drawRotated(img, rot, k) {
  const W = img.naturalWidth, H = img.naturalHeight, d = rotDims(W, H, rot);
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(d.w * k)); c.height = Math.max(1, Math.round(d.h * k));
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
  ctx.save();
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate(rot * Math.PI / 180);
  ctx.drawImage(img, -W * k / 2, -H * k / 2, W * k, H * k);
  ctx.restore();
  return c;
}
// «Mejorar para leer»: gris, más contraste y fondo blanco (estira los niveles entre el 2 % y el 97 %)
export function enhanceCanvas(c) {
  const ctx = c.getContext("2d"), d = ctx.getImageData(0, 0, c.width, c.height), a = d.data;
  const hist = new Uint32Array(256);
  for (let i = 0; i < a.length; i += 4) { const v = (a[i] * 0.299 + a[i + 1] * 0.587 + a[i + 2] * 0.114) | 0; a[i] = v; hist[v]++; }
  const n = a.length / 4;
  let lo = 0, hi = 255, acc = 0;
  for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= n * 0.02) { lo = v; break; } }
  acc = 0;
  for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc >= n * 0.03) { hi = v; break; } }
  if (hi - lo < 30) { lo = Math.max(0, lo - 15); hi = Math.min(255, hi + 15); }
  const white = lo + (hi - lo) * 0.82;
  for (let i = 0; i < a.length; i += 4) {
    const v = a[i];
    let o = v >= white ? 255 : clamp(((v - lo) / (white - lo)) * 255, 0, 255);
    o = 255 * Math.pow(o / 255, 1.25); // oscurece un poco el trazo
    a[i] = a[i + 1] = a[i + 2] = o; a[i + 3] = 255;
  }
  ctx.putImageData(d, 0, 0);
  return c;
}
// Imagen final: girada, recortada y, si se pide, mejorada. Devuelve un Blob (PNG o JPEG)
export async function processImage(blob, { rot = 0, crop = null, enhance = false } = {}) {
  const { img, url } = await loadImg(blob);
  try {
    const full = drawRotated(img, rot, 1);
    const c0 = crop || { x: 0, y: 0, w: full.width, h: full.height };
    const cr = { x: clamp(Math.round(c0.x), 0, full.width - 1), y: clamp(Math.round(c0.y), 0, full.height - 1) };
    cr.w = clamp(Math.round(c0.w), 1, full.width - cr.x); cr.h = clamp(Math.round(c0.h), 1, full.height - cr.y);
    const c = document.createElement("canvas");
    c.width = cr.w; c.height = cr.h;
    c.getContext("2d").drawImage(full, cr.x, cr.y, cr.w, cr.h, 0, 0, cr.w, cr.h);
    full.width = full.height = 0;
    if (enhance) enhanceCanvas(c);
    const type = blob.type === "image/jpeg" && !enhance ? "image/jpeg" : "image/png";
    let out = await new Promise(r => c.toBlob(r, type, 0.9));
    if (out && out.size > 5 * 1048576 && type === "image/png") out = await new Promise(r => c.toBlob(r, "image/jpeg", 0.9));
    c.width = c.height = 0;
    if (!out) throw new Error("No se pudo preparar la imagen.");
    return out;
  } finally { URL.revokeObjectURL(url); }
}

/* ================= Ventana «Girar, recortar y mejorar» ================= */
// Devuelve { rot, crop: { x, y, w, h } (en píxeles de la imagen ya girada), enhance } o null
export async function cropDialog(blob, { title = "Girar y recortar", initial = null, enhance = false, note = "" } = {}) {
  const { img, url } = await loadImg(blob);
  const W = img.naturalWidth, H = img.naturalHeight;
  let rot = 0, crop = initial ? { ...initial } : { x: 0, y: 0, w: W, h: H }, enh = enhance;
  const cv = el("canvas", { class: "ph-canvas" });
  const enhC = el("input", { type: "checkbox", checked: enh });
  const sizeTxt = el("span", { class: "muted small" });
  let base = null, k = 1; // vista: la imagen girada a escala k
  const maxW = () => Math.min(760, (window.innerWidth || 800) - 80), maxH = () => Math.min(520, (window.innerHeight || 700) - 300);
  const build = () => {
    const d = rotDims(W, H, rot);
    k = Math.min(maxW() / d.w, maxH() / d.h, 1);
    base = drawRotated(img, rot, k);
    if (enh) enhanceCanvas(base);
    cv.width = base.width; cv.height = base.height;
    draw();
  };
  const HR = 7;
  const handles = () => { const x = crop.x * k, y = crop.y * k, w = crop.w * k, h = crop.h * k; return [["nw", x, y], ["n", x + w / 2, y], ["ne", x + w, y], ["e", x + w, y + h / 2], ["se", x + w, y + h], ["s", x + w / 2, y + h], ["sw", x, y + h], ["w", x, y + h / 2]]; };
  const draw = () => {
    const ctx = cv.getContext("2d");
    ctx.drawImage(base, 0, 0);
    const x = crop.x * k, y = crop.y * k, w = crop.w * k, h = crop.h * k;
    ctx.fillStyle = "rgba(0,0,0,.45)";
    ctx.fillRect(0, 0, cv.width, y); ctx.fillRect(0, y + h, cv.width, cv.height - y - h);
    ctx.fillRect(0, y, x, h); ctx.fillRect(x + w, y, cv.width - x - w, h);
    ctx.strokeStyle = "#1d5fc4"; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.strokeRect(x + 1, y + 1, w - 2, h - 2); ctx.setLineDash([]);
    for (const [, hx, hy] of handles()) { ctx.fillStyle = "#fff"; ctx.fillRect(hx - HR, hy - HR, HR * 2, HR * 2); ctx.strokeStyle = "#1d5fc4"; ctx.lineWidth = 1.5; ctx.strokeRect(hx - HR, hy - HR, HR * 2, HR * 2); }
    sizeTxt.textContent = `Recorte: ${Math.round(crop.w)} × ${Math.round(crop.h)} px${crop.w > crop.h * 1.15 ? " (horizontal: irá en una hoja vertical, ajustada al ancho)" : ""}`;
  };
  const dims = () => rotDims(W, H, rot);
  const pt = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * (cv.width / r.width) / k, y: (e.clientY - r.top) * (cv.height / r.height) / k }; };
  let drag = null;
  cv.addEventListener("pointerdown", (e) => {
    const p = pt(e), sx = cv.width / cv.getBoundingClientRect().width;
    const hit = handles().find(([, hx, hy]) => Math.abs(hx - p.x * k) <= (HR + 5) * sx && Math.abs(hy - p.y * k) <= (HR + 5) * sx);
    if (hit) drag = { kind: hit[0], p0: p, c0: { ...crop } };
    else if (p.x >= crop.x && p.x <= crop.x + crop.w && p.y >= crop.y && p.y <= crop.y + crop.h) drag = { kind: "move", p0: p, c0: { ...crop } };
    else drag = { kind: "new", p0: p };
    cv.setPointerCapture(e.pointerId); e.preventDefault();
  });
  cv.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const p = pt(e), d = dims(), dx = p.x - drag.p0.x, dy = p.y - drag.p0.y;
    if (drag.kind === "move") crop = { ...drag.c0, x: clamp(drag.c0.x + dx, 0, d.w - drag.c0.w), y: clamp(drag.c0.y + dy, 0, d.h - drag.c0.h) };
    else if (drag.kind === "new") { const x1 = clamp(Math.min(p.x, drag.p0.x), 0, d.w), y1 = clamp(Math.min(p.y, drag.p0.y), 0, d.h); crop = { x: x1, y: y1, w: Math.max(8, clamp(Math.max(p.x, drag.p0.x), 0, d.w) - x1), h: Math.max(8, clamp(Math.max(p.y, drag.p0.y), 0, d.h) - y1) }; }
    else {
      let x1 = drag.c0.x, y1 = drag.c0.y, x2 = x1 + drag.c0.w, y2 = y1 + drag.c0.h;
      if (drag.kind.includes("w")) x1 += dx; if (drag.kind.includes("e")) x2 += dx;
      if (drag.kind.includes("n")) y1 += dy; if (drag.kind.includes("s")) y2 += dy;
      x1 = clamp(x1, 0, d.w); x2 = clamp(x2, 0, d.w); y1 = clamp(y1, 0, d.h); y2 = clamp(y2, 0, d.h);
      crop = { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.max(8, Math.abs(x2 - x1)), h: Math.max(8, Math.abs(y2 - y1)) };
    }
    draw();
  });
  const end = () => { drag = null; };
  cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
  const rotate = (d) => {
    // el recorte gira con la imagen
    const D = dims(), c = crop;
    crop = d > 0 ? { x: D.h - c.y - c.h, y: c.x, w: c.h, h: c.w } : { x: c.y, y: D.w - c.x - c.w, w: c.h, h: c.w };
    rot = (rot + (d > 0 ? 90 : 270)) % 360; build();
  };
  enhC.addEventListener("change", () => { enh = enhC.checked; build(); });
  const body = el("div", { class: "ph-dlg" },
    note ? el("p", { class: "muted small", text: note }) : null,
    el("div", { class: "row" },
      el("button", { class: "btn small", type: "button", text: "⟲ Girar a la izquierda", onclick: () => rotate(-1) }),
      el("button", { class: "btn small", type: "button", text: "⟳ Girar a la derecha", onclick: () => rotate(1) }),
      el("button", { class: "btn small", type: "button", text: "Toda la imagen", onclick: () => { const d = dims(); crop = { x: 0, y: 0, w: d.w, h: d.h }; draw(); } }),
      el("label", { class: "check" }, enhC, " Mejorar para leer (gris, más contraste, fondo blanco)")),
    el("div", { class: "ph-wrap" }, cv), sizeTxt,
    el("p", { class: "muted small", text: "Arrastra las esquinas o los lados para recortar (por ejemplo, las barras del navegador de una captura). Arrastra dentro para mover el recorte, o fuera para marcar uno nuevo." }));
  try {
    build();
    const r = await dialog({ title, help: "foto", wide: true, body, buttons: [{ label: "Cancelar", value: null }, { label: "Aceptar", primary: true, value: () => true }] });
    if (!r) return null;
    const d = dims();
    const full = crop.x <= 0.5 && crop.y <= 0.5 && crop.w >= d.w - 1 && crop.h >= d.h - 1;
    return { rot, crop: full ? null : { x: Math.round(crop.x), y: Math.round(crop.y), w: Math.round(crop.w), h: Math.round(crop.h) }, enhance: enh };
  } finally { URL.revokeObjectURL(url); base && (base.width = base.height = 0); }
}

/* ================= Una imagen en una hoja A4 vertical, ajustada al ancho ================= */
export function imagePage(rec) {
  const pg = blankPage(A4.w, A4.h);
  let w = pg.w - 2 * MARGIN, h = w * rec.h / rec.w;
  if (h > pg.h - 2 * MARGIN) { h = pg.h - 2 * MARGIN; w = h * rec.w / rec.h; }
  pg.objs.push({ id: uid("o"), t: "image", imgId: rec.id, x: (pg.w - w) / 2, y: MARGIN, w, h, nw: rec.w, nh: rec.h, cx: 0, cy: 0, cw: rec.w, ch: rec.h });
  return pg;
}

/* ================= «📷 Desde foto»: pieza nueva con una o varias fotos ================= */
function pickImages() {
  return new Promise(res => {
    const inp = el("input", { type: "file", accept: "image/*", multiple: true, hidden: true });
    inp.addEventListener("change", () => { res([...inp.files]); inp.remove(); });
    inp.addEventListener("cancel", () => { res([]); inp.remove(); });
    document.body.append(inp); inp.click();
  });
}
// hooks: { openPiece(id), refresh(), prepare(piece) }
export async function photoPieceFlow(hooks = {}, files = null) {
  files = (files || await pickImages()).filter(f => /^image\//.test(f.type || ""));
  if (!files.length) return null;
  if (files.length > 30) { toast("Como mucho 30 fotos a la vez."); files = files.slice(0, 30); }
  const recs = [];
  try {
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const c = await cropDialog(f, { title: `Foto ${i + 1} de ${files.length} · girar, recortar y mejorar`, note: files.length > 1 ? "«Cancelar» deja fuera esta foto." : "" });
      if (!c) continue;
      const blob = (c.rot || c.crop || c.enhance) ? await processImage(f, c) : f;
      recs.push(await prepareImage(blob, f.name || "foto"));
    }
  } catch (e) { toast("No se pudo leer la foto: " + e.message, 6000); return null; }
  if (!recs.length) return null;
  const titleIn = el("input", { type: "text", class: "full", value: (files[0].name || "").replace(/\.[a-z0-9]+$/i, "").replace(/^(IMG|Screenshot|Captura)[-_ ]?/i, "").trim() || `Fotos ${fmtDate(Date.now())}` });
  const tagsIn = el("input", { type: "text", class: "full", value: "foto" });
  const aiC = el("input", { type: "checkbox", checked: true });
  const ok = await dialog({ title: "Nueva pieza desde foto", help: "foto", body: el("div", { class: "f3-form" },
    el("p", { class: "muted small", text: `${recs.length} foto(s); cada una en una hoja A4 vertical, ajustada al ancho.` }),
    el("div", { class: "field" }, el("label", { text: "Título" }), titleIn),
    el("div", { class: "field" }, el("label", { text: "Etiquetas (separadas por comas)" }), tagsIn),
    el("label", { class: "check" }, aiC, " Después, preparar para la IA (instrucciones y hojas)")),
    buttons: [{ label: "Cancelar", value: null }, { label: "Crear pieza", primary: true, value: () => true }] });
  if (!ok) return null;
  const piece = newPiece(titleIn.value.trim() || "Fotos");
  piece.tags = tagsIn.value.split(",").map(t => t.trim()).filter(Boolean).slice(0, 30);
  piece.pages = recs.map(imagePage);
  const clean = sanitizePiece(piece);
  if (!clean) { toast("No se pudo crear la pieza."); return null; }
  try {
    await dbTx([...recs.map(r => ({ store: "imgs", value: r })), { store: "pieces", value: clean }]); // todo a la vez: o entra todo o nada
    await bumpChanges(1);
    try { clean.thumb = await pieceThumb(clean); await dbTx([{ store: "pieces", value: clean }]); } catch { /* sin portada */ }
  } catch (e) { toast("No se pudo guardar: " + e.message, 6000); return null; }
  toast(`«${clean.title}» creada con ${recs.length} hoja(s).`);
  if (aiC.checked && hooks.prepare) await hooks.prepare(clean);
  else { await hooks.refresh?.(); hooks.openPiece?.(clean.id); }
  return clean;
}

// Para el editor: ¿cuánto de la imagen se ve? (en píxeles), para empezar el recorte desde ahí
export const visibleCrop = (o) => ({ x: num(o.cx, 0), y: num(o.cy, 0), w: num(o.cw, o.nw), h: num(o.ch, o.nh) });
