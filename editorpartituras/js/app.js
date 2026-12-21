// Arranque, biblioteca y página «Más»
import { $, $$, el, toast, fmtDate, dialog, confirmDialog, promptDialog, APP_VERSION, clamp, uid, wireDropdown, setHelpOpener } from "./util.js";
import { dbAll, dbPut, getSettings, saveSettings, getBackupState, saveBackupState } from "./db.js";
import { wireTagInput } from "./tags.js";
import { importPdfFile, createBlankPiece, listPieces, deletePiece, duplicatePiece, getPiece } from "./model.js";
import { openEditor, wireEditorUi, closeEditor, editorActive } from "./editor.js";
import { exportFullBackup, exportPieceFile, exportPiecesFile, readBackupFile, applyBackup, backupNeeded } from "./backup.js";
import { exportPiecePdf } from "./exportpdf.js";
import { renderIdeas } from "./ideas.js";
import { renderAiTab, importDialog, prepareDialog, isAiJsonFile, readAiFile } from "./ai.js";
import { songbooksDialog } from "./songbooks.js";
import { photoPieceFlow } from "./photo.js";
import { openHelp, renderHelpTab } from "./helpzones.js";
import { templateDialog, templateObjs } from "./tools3.js";
import { tempoFields, readTempo, applyTempo } from "./tempo.js";
import { driveConnected, driveState, driveSetState, uploadGeneral, uploadPiece, uploadPdf, openDriveList, driveConnect, driveTest, driveDisconnect, driveAutoDue, bridgeHelp, DAPP } from "./drive.js";

/* ================= Vistas ================= */
function show(view) {
  for (const v of ["library", "editor", "more"]) $(`#view-${v}`).hidden = v !== view;
  document.body.dataset.view = view;
  window.scrollTo(0, 0);
}

/* ================= Biblioteca ================= */
// 11.23: vista en tarjetas o en lista compacta, archivadas, papelera (30 días), selección de varias piezas
// y gestión de etiquetas (renombrar, juntar, borrar).
const TRASH_DAYS = 30;
let libTag = null, libSel = null; // libSel: Set de ids cuando estás seleccionando varias
let libView = "cards";
const inTrash = (p) => Boolean(p.trashedAt);
const showOf = () => $("#libShow").value;
function visibleIn(p, show) {
  if (show === "trash") return inTrash(p);
  if (inTrash(p)) return false;
  if (show === "archived") return Boolean(p.archived);
  if (show === "active") return !p.archived;
  return true;
}
async function purgeTrash() { // lo que lleva más de 30 días en la papelera se borra del todo
  const old = (await listPieces()).filter(p => inTrash(p) && Date.now() - p.trashedAt > TRASH_DAYS * 864e5);
  for (const p of old) await deletePiece(p);
}
async function renderLibrary() {
  const all = await listPieces();
  const show = showOf();
  const q = ($("#libSearch").value || "").trim().toLowerCase();
  const fav = $("#libFav").checked;
  const pool = all.filter(p => visibleIn(p, show));
  // etiquetas: chips para filtrar con un toque (las de lo que se está viendo)
  const counts = new Map();
  for (const p of pool) for (const t of p.tags || []) counts.set(t, (counts.get(t) || 0) + 1);
  if (libTag && !counts.has(libTag)) libTag = null;
  const tagsBox = $("#libTags");
  tagsBox.innerHTML = "";
  if (counts.size) {
    tagsBox.append(el("span", { class: "muted small", text: "Etiquetas:" }));
    for (const [t, n] of [...counts].sort((a, b) => a[0].localeCompare(b[0], "es"))) {
      tagsBox.append(el("button", { class: "tag tag-btn" + (libTag === t ? " on" : ""), type: "button", text: `${t} ${n}`, onclick: () => { libTag = libTag === t ? null : t; renderLibrary(); } }));
    }
  }
  if (all.some(p => (p.tags || []).length)) tagsBox.append(el("button", { class: "btn small", type: "button", text: "🏷 Gestionar", title: "Renombrar, juntar o borrar etiquetas en todas las piezas", onclick: () => manageTags() }));
  const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const nq = norm(q);
  let list = pool.filter(p => (!fav || p.favorite) && (!libTag || (p.tags || []).includes(libTag)) && (!nq || norm(`${p.title} ${(p.tags || []).join(" ")}`).includes(nq)));
  const sort = $("#libSort").value;
  if (sort === "title") list = list.sort((a, b) => a.title.localeCompare(b.title, "es", { numeric: true }));
  else if (sort === "created") list = list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  else if (show === "trash") list = list.sort((a, b) => (b.trashedAt || 0) - (a.trashedAt || 0));
  const nArch = all.filter(p => p.archived && !inTrash(p)).length, nTrash = all.filter(inTrash).length;
  $("#libShow").options[1].textContent = `Archivadas${nArch ? ` (${nArch})` : ""}`;
  $("#libShow").options[2].textContent = `Papelera${nTrash ? ` (${nTrash})` : ""}`;
  $("#libStats").textContent = list.length === pool.length ? `${pool.length} pieza(s)` : `${list.length} de ${pool.length}`;
  if (libSel) for (const id of [...libSel]) if (!list.some(p => p.id === id)) libSel.delete(id);
  renderBulk(list);
  $("#libViewCards").classList.toggle("on", libView === "cards"); $("#libViewList").classList.toggle("on", libView === "list");
  $("#libSelect").classList.toggle("on", Boolean(libSel));
  const grid = $("#libGrid");
  grid.innerHTML = "";
  grid.classList.toggle("lib-list", libView === "list");
  grid.classList.toggle("selecting", Boolean(libSel));
  if (!list.length) {
    const msg = show === "trash" ? ["La papelera está vacía", "Lo que elimines se queda aquí 30 días por si te arrepientes."]
      : show === "archived" ? ["No hay piezas archivadas", "Archiva las piezas que ya no usas (menú ⋯ o ☑ Seleccionar): no se borran, solo dejan de verse en la biblioteca."]
      : all.length ? ["Nada coincide con la búsqueda", ""] : ["Tu biblioteca está vacía", "Importa un PDF de partitura o crea una hoja en blanco para empezar."];
    grid.append(el("div", { class: "empty" }, el("h2", { text: msg[0] }), msg[1] ? el("p", { text: msg[1] }) : null));
    return;
  }
  for (const p of list) grid.append(libView === "list" ? pieceRow(p, show) : pieceCard(p, show));
}
function selBox(p) {
  const c = el("input", { type: "checkbox", class: "lib-chk", title: "Seleccionar" });
  c.checked = libSel.has(p.id);
  c.addEventListener("click", (e) => e.stopPropagation());
  c.addEventListener("change", () => { if (c.checked) libSel.add(p.id); else libSel.delete(p.id); renderLibrary(); });
  return c;
}
function pieceOpenHandlers(node, p, show) {
  const act = () => {
    if (libSel) { if (libSel.has(p.id)) libSel.delete(p.id); else libSel.add(p.id); renderLibrary(); return; }
    if (show === "trash") { pieceMenu(p); return; }
    openPiece(p.id);
  };
  node.addEventListener("click", act);
  node.addEventListener("keydown", (e) => { if (e.key === "Enter") act(); });
}
function starBtn(p) {
  const star = el("button", { class: "star" + (p.favorite ? " on" : ""), type: "button", title: p.favorite ? "Quitar de favoritas" : "Marcar favorita", text: p.favorite ? "★" : "☆" });
  star.addEventListener("click", async (e) => { e.stopPropagation(); p.favorite = !p.favorite; await dbPut("pieces", p); renderLibrary(); });
  return star;
}
function menuBtn(p) {
  const menu = el("button", { class: "btn small", type: "button", text: "⋯", title: "Más acciones" });
  menu.addEventListener("click", (e) => { e.stopPropagation(); pieceMenu(p); });
  return menu;
}
const metaTxt = (p, show) => show === "trash" ? `En la papelera desde ${fmtDate(p.trashedAt)} · se borra en ${Math.max(0, TRASH_DAYS - Math.floor((Date.now() - p.trashedAt) / 864e5))} día(s)`
  : `${p.pages.length} pág. · ${fmtDate(p.updatedAt)}${tempoTxt(p)}${p.archived && show !== "archived" ? " · archivada" : ""}`;
function pieceCard(p, show) {
  const thumb = p.thumb ? el("img", { src: p.thumb, alt: "", class: "thumb" }) : el("div", { class: "thumb blank", text: "𝄞" });
  const card = el("div", { class: "card" + (libSel?.has(p.id) ? " picked" : "") + (show === "trash" ? " trashed" : ""), tabindex: 0 },
    libSel ? selBox(p) : null,
    thumb,
    el("div", { class: "card-body" },
      el("div", { class: "card-title" }, starBtn(p), el("span", { text: p.title })),
      el("div", { class: "muted small", text: metaTxt(p, show) }),
      (p.tags || []).length ? el("div", { class: "tags" }, p.tags.map(t => el("span", { class: "tag", text: t }))) : null),
    libSel ? null : el("div", { class: "card-actions" }, menuBtn(p)));
  pieceOpenHandlers(card, p, show);
  return card;
}
function pieceRow(p, show) {
  const thumb = p.thumb ? el("img", { src: p.thumb, alt: "", class: "row-thumb" }) : el("div", { class: "row-thumb blank", text: "𝄞" });
  const row = el("div", { class: "lrow" + (libSel?.has(p.id) ? " picked" : "") + (show === "trash" ? " trashed" : ""), tabindex: 0 },
    libSel ? selBox(p) : null, thumb, starBtn(p),
    el("div", { class: "lrow-main" },
      el("div", { class: "lrow-title", text: p.title }),
      el("div", { class: "lrow-meta muted small" }, el("span", { text: metaTxt(p, show) }), ...(p.tags || []).map(t => el("span", { class: "tag", text: t })))),
    libSel ? null : menuBtn(p));
  pieceOpenHandlers(row, p, show);
  return row;
}

/* ---------- varias piezas a la vez ---------- */
function renderBulk(list) {
  const bar = $("#libBulk");
  bar.hidden = !libSel;
  if (!libSel) { bar.innerHTML = ""; return; }
  const show = showOf(), n = libSel.size;
  const b = (label, title, fn, cls = "") => el("button", { class: `btn small ${cls}`.trim(), type: "button", text: label, title, disabled: !n && !/todas|ninguna|listo/i.test(label), onclick: fn });
  const picked = () => list.filter(p => libSel.has(p.id));
  bar.innerHTML = "";
  bar.append(el("strong", { text: `${n} seleccionada(s)` }),
    b("Todas", "Selecciona todas las que se ven (con el filtro y la búsqueda actuales)", () => { list.forEach(p => libSel.add(p.id)); renderLibrary(); }),
    b("Ninguna", "Quita la selección", () => { libSel.clear(); renderLibrary(); }));
  if (show === "trash") {
    bar.append(b("↩ Restaurar", "Vuelven a la biblioteca", () => bulk(picked(), "restore")),
      b("Eliminar para siempre", "Se borran del todo (no se puede deshacer)", () => bulk(picked(), "purge"), "danger"));
  } else {
    const allArch = picked().length && picked().every(p => p.archived);
    bar.append(b("🏷 Etiquetar…", "Añade una etiqueta a todas", () => bulkTag(picked(), true)),
      b("🏷 Quitar etiqueta…", "Quita una etiqueta de todas", () => bulkTag(picked(), false)),
      b("★", "Marcar o quitar como favoritas", () => bulk(picked(), "fav")),
      b(allArch ? "Desarchivar" : "🗄 Archivar", allArch ? "Vuelven a la biblioteca" : "Dejan de verse en la biblioteca (no se borran; están en «Archivadas»)", () => bulk(picked(), allArch ? "unarchive" : "archive")),
      b("⬇ Exportar", "Todas en un solo archivo .ptbak (se importa igual que una pieza)", () => bulk(picked(), "export")),
      b("🗑 Eliminar", "A la papelera: se pueden recuperar durante 30 días", () => bulk(picked(), "trash"), "danger"));
  }
  bar.append(el("span", { class: "nt-grow" }), b("✓ Listo", "Dejar de seleccionar", () => { libSel = null; renderLibrary(); }, "primary"));
}
async function savePieces(ps, fn) { for (const p of ps) { fn(p); await dbPut("pieces", p); } await bumpAndRefresh(); }
async function bulk(ps, what) {
  if (!ps.length) return;
  const n = ps.length, s = n > 1 ? "s" : "";
  if (what === "fav") { const v = !ps.every(p => p.favorite); await savePieces(ps, p => { p.favorite = v; }); toast(v ? `${n} marcada${s} como favorita${s}` : "Quitadas de favoritas"); }
  else if (what === "archive") { await savePieces(ps, p => { p.archived = 1; }); toast(`${n} pieza${s} archivada${s}. Están en «Archivadas».`); }
  else if (what === "unarchive") { await savePieces(ps, p => { delete p.archived; }); toast(`${n} pieza${s} de vuelta en la biblioteca`); }
  else if (what === "trash") {
    if (!await confirmDialog("Eliminar piezas", `¿Llevar ${n} pieza${s} a la papelera? Podrás recuperarla${s} durante ${TRASH_DAYS} días (selector «Papelera»).`, "A la papelera", true)) return;
    await savePieces(ps, p => { p.trashedAt = Date.now(); }); toast(`${n} pieza${s} en la papelera`);
  }
  else if (what === "restore") { await savePieces(ps, p => { delete p.trashedAt; }); toast(`${n} pieza${s} restaurada${s}`); }
  else if (what === "purge") {
    if (!await confirmDialog("Eliminar para siempre", `¿Borrar del todo ${n} pieza${s}? No se puede deshacer; si no tienes copia, no se podrá${n > 1 ? "n" : ""} recuperar.`, "Eliminar para siempre", true)) return;
    for (const p of ps) await deletePiece(p);
    await bumpAndRefresh(); toast(`${n} pieza${s} eliminada${s}`);
  }
  else if (what === "export") {
    toast("Preparando el archivo…", 20000);
    const d = new Date(), stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const size = await exportPiecesFile(ps, n === 1 ? ps[0].title : `partituras_${n}_piezas_${stamp}`);
    toast(`${n} pieza${s} exportada${s} (${(size / 1048576).toFixed(1)} MB)`);
    return;
  }
  if (["archive", "unarchive", "trash", "restore", "purge"].includes(what)) libSel?.clear();
  renderLibrary();
}
async function bulkTag(ps, add) {
  if (!ps.length) return;
  const have = [...new Set(ps.flatMap(p => p.tags || []))].sort((a, b) => a.localeCompare(b, "es"));
  if (!add && !have.length) { toast("Las piezas seleccionadas no tienen etiquetas."); return; }
  const inp = el("input", { type: "text", class: "full", placeholder: add ? "Ej: pruebas, clásica, estudiando" : "Etiqueta que quieres quitar", list: "bulkTagList" });
  const dl = el("datalist", { id: "bulkTagList" }, (add ? [...new Set((await listPieces()).flatMap(p => p.tags || []))] : have).map(t => el("option", { value: t })));
  const body = el("div", {}, el("p", { class: "muted small", text: add ? `Se añade a ${ps.length} pieza(s). Puedes poner varias separadas por comas.` : `Se quita de ${ps.length} pieza(s). Tienen: ${have.join(", ")}.` }), inp, dl);
  if (add) wireTagInput(inp);
  const v = await dialog({ title: add ? "Etiquetar" : "Quitar etiqueta", help: "biblioteca", body, buttons: [{ label: "Cancelar", value: null }, { label: add ? "Añadir" : "Quitar", primary: true, value: () => inp.value }] });
  const tags = String(v || "").split(",").map(t => t.trim().slice(0, 40)).filter(Boolean);
  if (!tags.length) return;
  await savePieces(ps, p => {
    const cur = p.tags || [];
    p.tags = add ? [...new Set([...cur, ...tags])].slice(0, 30) : cur.filter(t => !tags.some(x => x.toLowerCase() === t.toLowerCase()));
  });
  toast(add ? `Etiqueta añadida a ${ps.length} pieza(s)` : `Etiqueta quitada de ${ps.length} pieza(s)`);
  renderLibrary();
}
// Renombrar (si el nombre nuevo ya existe, se juntan) o borrar etiquetas en todas las piezas
async function manageTags() {
  const box = el("div", { class: "tagman" });
  const draw = async () => {
    const all = await listPieces();
    const counts = new Map();
    for (const p of all) for (const t of p.tags || []) counts.set(t, (counts.get(t) || 0) + 1);
    box.innerHTML = "";
    box.append(el("p", { class: "muted small", text: "Renombrar a un nombre que ya existe junta las dos etiquetas en una. Borrar una etiqueta no borra las piezas." }));
    if (!counts.size) { box.append(el("p", { text: "No hay etiquetas." })); return; }
    for (const [t, n] of [...counts].sort((a, b) => a[0].localeCompare(b[0], "es"))) {
      box.append(el("div", { class: "tagman-row" },
        el("span", { class: "tag", text: t }), el("span", { class: "muted small", text: `${n} pieza(s)` }), el("span", { class: "nt-grow" }),
        el("button", { class: "btn small", type: "button", text: "Ver", title: "Ver solo estas piezas en la biblioteca", onclick: () => { libTag = t; $("#libShow").value = "all"; document.querySelector(".modal-backdrop .modal-close")?.click(); renderLibrary(); } }),
        el("button", { class: "btn small", type: "button", text: "Renombrar", onclick: async () => {
          const nn = (await promptDialog("Renombrar etiqueta", `Nuevo nombre para «${t}»:`, t) || "").trim().slice(0, 40);
          if (!nn || nn === t) return;
          await savePieces(all.filter(p => (p.tags || []).includes(t)), p => { p.tags = [...new Set(p.tags.map(x => (x === t ? nn : x)))]; });
          if (libTag === t) libTag = nn;
          toast(counts.has(nn) ? `«${t}» juntada con «${nn}»` : "Etiqueta renombrada"); draw();
        } }),
        el("button", { class: "btn small danger", type: "button", text: "Borrar", onclick: async () => {
          if (!await confirmDialog("Borrar etiqueta", `¿Quitar la etiqueta «${t}» de ${n} pieza(s)? Las piezas no se borran.`, "Quitar", true)) return;
          await savePieces(all.filter(p => (p.tags || []).includes(t)), p => { p.tags = p.tags.filter(x => x !== t); });
          if (libTag === t) libTag = null;
          toast("Etiqueta quitada"); draw();
        } })));
    }
  };
  await draw();
  await dialog({ title: "Etiquetas", help: "biblioteca", body: box, buttons: [{ label: "Cerrar", primary: true, value: true }] });
  renderLibrary();
}

// Tempo guardado con la pieza, para verlo en la biblioteca
function tempoTxt(p) {
  const q = p.practice || {};
  const b = Math.round(Number(q.bpm) || 0), o = Math.round(Number(q.orig) || 0);
  if (!o && !(q.bpmSet && b)) return "";
  if (!o) return ` · ♩ ${b}`;
  if (!q.bpmSet && b === 80 || b === o) return ` · ♩ ${o}`;
  return ` · ♩ ${b} (obra ${o})`;
}

async function openPiece(id, opts = {}) {
  const p = await getPiece(id);
  if (!p) { toast("No se encuentra la pieza."); return; }
  show("editor");
  await openEditor(p, (_closed, next) => {
    show("library"); renderLibrary(); refreshBackupBanner();
    if (next?.open) openPiece(next.open);
  }, opts);
}

// 11.25: en móvil y tablet no se edita (salvo que se permita en Ajustes)
const touchOnly = () => matchMedia("(pointer: coarse)").matches && !matchMedia("(pointer: fine)").matches;
let TOUCH_EDIT = false;
const noEditHere = () => touchOnly() && !TOUCH_EDIT;
async function pieceMenu(p) {
  if (inTrash(p)) { // en la papelera solo se puede restaurar o borrar del todo
    const r = await dialog({ title: p.title, body: el("p", { class: "muted", text: metaTxt(p, "trash") + "." }),
      buttons: [{ label: "Cancelar", value: null }, { label: "Eliminar para siempre", value: "purge", danger: true }, { label: "↩ Restaurar", value: "restore", primary: true }] });
    if (r) await bulk([p], r);
    return;
  }
  const drv = await driveConnected();
  const r = await dialog({
    title: p.title,
    body: el("p", { class: "muted", text: `${p.pages.length} página(s). Creada: ${fmtDate(p.createdAt)}.` }),
    buttons: [
      { label: "📖 Abrir en el atril", value: "oatril" },
      { label: "▶ Practicar", value: "opractice" },
      ...(noEditHere() ? [] : [{ label: "✏️ Editar", value: "oedit" }]),
      { label: "🤖 Preparar para IA", value: "ai" },
      ...(noEditHere() ? [] : [{ label: "🤖 Pegar respuesta de la IA", value: "aipaste" }]),
      { label: "Título, etiquetas y tempo", value: "meta" },
      ...(noEditHere() ? [] : [{ label: "Hojas…", value: "pages" }, { label: "Separar en piezas…", value: "split" }]),
      { label: "Duplicar", value: "dup" },
      { label: "Exportar PDF", value: "pdf" },
      { label: "Exportar pieza (.ptbak)", value: "file" },
      ...(drv ? [{ label: "☁️ Guardar pieza en Drive", value: "dpiece" }, { label: "☁️ Exportar PDF a Drive", value: "dpdf" }] : []),
      { label: p.archived ? "Desarchivar" : "🗄 Archivar", value: "arch" },
      { label: "🗑 A la papelera", value: "del", danger: true },
    ],
  });
  if (r === "oatril" || r === "opractice" || r === "oedit") { openPiece(p.id, { atril: r === "oatril", practice: r === "opractice", edit: r === "oedit" }); return; }
  if (r === "meta") {
    const box = el("div", {},
      el("div", { class: "field" }, el("label", { text: "Título" }), el("input", { type: "text", id: "mTitle", value: p.title, class: "full" })),
      el("div", { class: "field" }, el("label", { text: "Etiquetas (separadas por comas)" }), el("input", { type: "text", id: "mTags", value: (p.tags || []).join(", "), class: "full", placeholder: "Ej: clásica, CAGED, estudiando" })),
      tempoFields(p.practice));
    wireTagInput(box.querySelector("#mTags"));
    const v = await dialog({ title: "Título, etiquetas y tempo", help: "biblioteca", body: box, buttons: [{ label: "Cancelar", value: null }, { label: "Guardar", primary: true, value: c => ({ t: c.querySelector("#mTitle").value, g: c.querySelector("#mTags").value, ...readTempo(c) }) }] });
    if (v) {
      p.title = v.t.trim() || p.title;
      p.tags = v.g.split(",").map(s => s.trim()).filter(Boolean).slice(0, 30);
      p.practice = applyTempo(p.practice, v);
      p.updatedAt = Date.now();
      await dbPut("pieces", p); await bumpAndRefresh();
    }
  } else if (r === "ai") {
    await prepareDialog(p, aiHooks);
  } else if (r === "aipaste") {
    await importDialog(aiHooks, { target: p.id, targetTitle: p.title });
  } else if (r === "pages") {
    openPiece(p.id, { organizer: "pages" });
  } else if (r === "split") {
    openPiece(p.id, { organizer: "split" });
  } else if (r === "dup") {
    await duplicatePiece(p); await bumpAndRefresh(); toast("Pieza duplicada");
  } else if (r === "pdf") {
    try { toast("Generando PDF…", 10000); await exportPiecePdf(p); toast("PDF exportado"); }
    catch (e) { toast("No se pudo exportar: " + e.message); }
  } else if (r === "dpiece") {
    await uploadPiece(p);
  } else if (r === "dpdf") {
    try { toast("Generando PDF…", 20000); const res = await exportPiecePdf(p, { download: false }); await uploadPdf(p, res.bytes); }
    catch (e) { toast("No se pudo exportar: " + e.message); }
  } else if (r === "file") {
    const size = await exportPieceFile(p);
    toast(`Pieza exportada (${(size / 1048576).toFixed(1)} MB)`);
  } else if (r === "arch") {
    await bulk([p], p.archived ? "unarchive" : "archive");
  } else if (r === "del") {
    p.trashedAt = Date.now(); await dbPut("pieces", p); await bumpAndRefresh();
    toast(`«${p.title}» en la papelera (30 días para recuperarla)`);
  }
}
const aiHooks = { openPiece: (id) => openPiece(id), refresh: async () => { await renderLibrary(); refreshBackupBanner(); } };
async function bumpAndRefresh() {
  const st = await getBackupState(); st.dchg = (st.dchg ?? st.changes ?? 0) + 1; st.changes = (st.changes || 0) + 1; await saveBackupState(st);
  renderLibrary(); refreshBackupBanner();
}

let bannerDone = false; // el aviso solo se propone al entrar; luego solo se oculta
async function refreshBackupBanner(atStart = false) {
  const b = $("#backupBanner");
  const need = await backupNeeded();
  if (!need) { b.hidden = true; bannerDone = true; return; }
  if (!atStart && (bannerDone || b.hidden)) return;
  const why = need.lastBackup ? `Última copia: ${fmtDate(need.lastBackup)} · ${need.changes} cambio(s) sin copiar.` : "Aún no has hecho ninguna copia de seguridad.";
  b.innerHTML = "";
  const drv = await driveConnected();
  b.append(...[el("span", { text: `💾 ${why}` }), // 11.18: sin Drive salía «null» en la franja
    drv ? el("button", { class: "btn small primary", type: "button", text: "☁️ Subir a Drive", onclick: async () => { await uploadGeneral(); refreshBackupBanner(); } }) : null,
    el("button", { class: "btn small" + (drv ? "" : " primary"), type: "button", text: drv ? "Descargar copia" : "Hacer copia ahora", onclick: async () => { await doFullBackup(); refreshBackupBanner(); } }),
    el("button", { class: "btn small", type: "button", text: "Más tarde", onclick: () => { b.hidden = true; bannerDone = true; } })].filter(Boolean));
  b.hidden = false;
}

async function doFullBackup() {
  try {
    toast("Preparando copia…", 10000);
    const r = await exportFullBackup();
    toast(`Copia descargada: ${r.pieces} pieza(s), ${(r.size / 1048576).toFixed(1)} MB`);
    if (!$("#view-more").hidden) renderBackupTab();
  } catch (e) { console.error(e); toast("No se pudo hacer la copia: " + e.message); }
}

const isPtbak = (f) => /\.ptbak$/i.test(f.name);
async function importFiles(files) {
  const json = files.filter(isAiJsonFile);
  files = files.filter(f => !isAiJsonFile(f));
  for (const f of json.slice(0, 1)) { try { await importDialog(aiHooks, { text: await readAiFile(f) }); } catch (e) { toast(`${f.name}: ${e.message}`); } }
  const bak = files.filter(isPtbak);
  files = files.filter(f => !isPtbak(f));
  if (bak.length) await importPieceFiles(bak);
  if (!files.length) return;
  let ok = 0, last = null;
  for (const f of files) {
    try { toast(`Importando ${f.name}…`, 20000); last = await importPdfFile(f); ok++; }
    catch (e) { console.error(e); toast(`No se pudo importar ${f.name}: ${e.message}`); }
  }
  if (ok) {
    try { await navigator.storage?.persist?.(); } catch {}
    await bumpAndRefresh();
    toast(`${ok} PDF importado(s)`);
    if (ok === 1 && last) openPiece(last.id);
  }
}

// Piezas sueltas (.ptbak) a la biblioteca: se añaden; si ya tienes alguna, eliges sustituirla o añadirla como copia
async function importPieceFiles(files) {
  const all = { pieces: [], pdfs: [], imgs: [] };
  for (const f of files) {
    try {
      const d = await readBackupFile(f);
      all.pieces.push(...d.pieces); all.pdfs.push(...d.pdfs); all.imgs.push(...(d.imgs || []));
    } catch (e) { toast(`${f.name}: ${e.message}`, 6000); }
  }
  if (!all.pieces.length) return;
  const uniq = (arr) => [...new Map(arr.map(x => [x.id, x])).values()];
  all.pieces = uniq(all.pieces); all.pdfs = uniq(all.pdfs); all.imgs = uniq(all.imgs);
  const have = new Map((await dbAll("pieces")).map(p => [p.id, p]));
  const dup = all.pieces.filter(p => have.has(p.id));
  let mode = "add";
  if (dup.length) {
    mode = await dialog({ title: "Importar piezas", help: "biblioteca", body: el("div", {},
      el("p", { text: `${all.pieces.length} pieza(s) en ${files.length} archivo(s). Ya tienes ${dup.length}: ${dup.map(p => `«${p.title}»`).join(", ")}.` }),
      el("p", { class: "muted small", text: "«Sustituir» cambia tu versión por la del archivo (antes se descarga una copia de seguridad). «Añadir como copia» las deja como piezas nuevas con «(copia)» en el título." })),
      buttons: [{ label: "Cancelar", value: null }, { label: "Añadir como copia", value: "copy" }, { label: "Sustituir", primary: true, value: "replace" }] });
    if (!mode) return;
  }
  try {
    if (mode === "replace") { toast("Descargando copia previa…", 10000); await exportFullBackup(); }
    if (mode === "copy") all.pieces = all.pieces.map(p => have.has(p.id) ? { ...p, id: uid("p"), title: `${p.title} (copia)`, createdAt: Date.now(), updatedAt: Date.now() } : p);
    await applyBackup(all, { withMeta: false });
    await bumpAndRefresh();
    toast(`${all.pieces.length} pieza(s) añadida(s) a la biblioteca`);
  } catch (e) { console.error(e); toast("No se pudieron importar: " + e.message); }
}

/* ================= Más: Copias ================= */
async function renderBackupTab() {
  const box = $("#tab-backup");
  const st = await getBackupState();
  const pieces = await dbAll("pieces");
  let usage = "";
  try {
    const est = await navigator.storage?.estimate?.();
    if (est) usage = `Espacio usado en este navegador por todas las apps de ${location.host} juntas (el navegador no lo separa por app): ${(est.usage / 1048576).toFixed(1)} MB.`;
  } catch {}
  let persisted = null;
  try { persisted = await navigator.storage?.persisted?.(); } catch {}
  const dp = await drivePanel();
  box.innerHTML = "";
  const fileIn = el("input", { type: "file", accept: ".ptbak", hidden: true });
  fileIn.addEventListener("change", async () => { const f = fileIn.files[0]; fileIn.value = ""; if (f) restoreFlow(f); });
  box.append(
    el("section", { class: "panel" },
      el("h3", { text: "Copia de seguridad" }),
      el("p", { text: `${pieces.length} pieza(s). Última copia: ${fmtDate(st.lastBackup)}. Cambios desde entonces: ${st.changes}.` }),
      el("p", { class: "muted small", text: usage }),
      el("p", { class: "muted small", text: persisted === true ? "✓ El navegador ha marcado los datos como persistentes (no los borrará para liberar espacio)." : "El navegador aún no ha marcado los datos como persistentes. Instalar la app ayuda a que lo haga." }),
      el("div", { class: "row" },
        el("button", { class: "btn primary", type: "button", text: "Descargar copia completa (.ptbak)", onclick: doFullBackup }),
        el("button", { class: "btn", type: "button", text: "Restaurar o importar .ptbak", onclick: () => fileIn.click() }), fileIn),
      el("p", { class: "muted small", text: "La copia guarda todas las piezas con sus PDF, tus acordes, las ideas, los prompts de la IA y los ajustes. Al restaurar se añaden o actualizan piezas; no se borra ninguna. Antes de restaurar se descarga automáticamente una copia previa de lo que tienes ahora. Para añadir piezas sueltas (.ptbak) usa también «＋ Nueva → Importar PDF o pieza» en la biblioteca." })),
    dp,
    el("section", { class: "panel" },
      el("h3", { text: "Dónde se guardan los datos" }),
      el("p", { class: "small", text: `Solo en este navegador, en la base de datos «pt_partituras_db» (y la conexión con Drive, cifrada, en «pt_pte_db»). La app no lee ni borra nada de las demás apps de ${location.host}: al actualizarse o repararse solo toca sus propios archivos («partituras-app-…»).` }),
      el("p", { class: "small" }, el("b", { text: "Cuidado fuera de la app: " }), `el navegador guarda juntas todas las apps de ${location.host}. Si al `, el("b", { text: "desinstalar" }),
        " la app Chrome ofrece «Borrar también los datos», o si borras los datos del sitio desde la configuración del navegador, ", el("b", { text: "se borran los de todas esas apps" }),
        ". Desinstala sin marcar esa casilla y haz antes una copia de cada app.")),
  );
}

async function restoreFlow(file, opts = {}) {
  let data;
  try { data = await readBackupFile(file, opts); }
  catch (e) { toast(e.message, 6000); return false; }
  const existing = new Set((await dbAll("pieces")).map(p => p.id));
  const updates = data.pieces.filter(p => existing.has(p.id)).length;
  const news = data.pieces.length - updates;
  const box = el("div", {},
    el("p", { text: `Copia del ${fmtDate(data.createdAt)}: ${data.pieces.length} pieza(s) → ${news} nueva(s), ${updates} que ya tienes (se sustituirán por la versión de la copia).` }),
    data.ideas ? el("label", { class: "check" }, el("input", { type: "checkbox", id: "rMeta", checked: true }), " Restaurar también ideas, prompts de la IA, índices de cancioneros, acordes personalizados y ajustes") : null,
    el("p", { class: "muted small", text: "Primero se descargará una copia previa de lo que tienes ahora, por si quieres volver atrás." }));
  const go = await dialog({ title: "Restaurar copia", help: "copias", body: box, buttons: [{ label: "Cancelar", value: null }, { label: "Restaurar", primary: true, value: c => ({ meta: Boolean(c.querySelector("#rMeta")?.checked) }) }] });
  if (!go) return false;
  try {
    if (existing.size) { toast("Descargando copia previa…", 10000); await exportFullBackup(); }
    await applyBackup(data, { withMeta: go.meta });
    toast(`Restauradas ${data.pieces.length} pieza(s)`);
    if (!$("#view-more").hidden) renderBackupTab();
    renderLibrary(); refreshBackupBanner();
    return true;
  } catch (e) { console.error(e); toast("No se pudo restaurar: " + e.message); return false; }
}
const driveHooks = { restoreFile: restoreFlow, importPieces: importPieceFiles };

/* ================= Más: Copias en Drive ================= */
async function drivePanel() {
  const on = await driveConnected();
  const st = await driveState();
  const again = async (fn) => { const r = await fn(); renderBackupTab(); return r; };
  const btn = (text, fn, cls = "") => el("button", { class: "btn" + (cls ? " " + cls : ""), type: "button", text, onclick: () => again(fn) });
  const sec = el("section", { class: "panel" }, el("h3", { text: "☁️ Copia en Drive" }));
  if (!on) {
    sec.append(
      el("p", { class: "small", text: `Sube copias a tu Drive, en Apps/Backups/${DAPP}, con el mismo puente de Apps Script de tus otras apps (versión 2), y cárgalas desde ahí, por ejemplo en la tablet. La copia general solo sube los PDF originales la primera vez, así que las siguientes son ligeras.` }),
      el("div", { class: "row" }, btn("Conectar con Drive", driveConnect, "primary"), btn("Cargar desde Drive (equipo nuevo)", () => openDriveList(driveHooks)), btn("Cómo crear o actualizar el puente", bridgeHelp)));
    return sec;
  }
  // 11.18: subida automática opcional y desactivada por defecto (usarla en varios equipos puede dejar en Drive una copia vieja)
  const isAuto = st.mode === "daily" || st.mode === "weekly";
  const autoChk = el("input", { type: "checkbox", checked: isAuto });
  const freq = el("select", { disabled: !isAuto }, ...[["daily", "Una vez al día como mucho"], ["weekly", "Una vez a la semana como mucho"]].map(([v, t]) => el("option", { value: v, text: t, selected: (isAuto ? st.mode : "daily") === v })));
  autoChk.addEventListener("change", async () => {
    if (autoChk.checked && !await confirmDialog("Subida automática", "Si usas la app en más de un equipo (portátil, tablet, móvil), la subida automática al abrir puede dejar en Drive una copia a la que le falta lo último que hiciste en el otro equipo. Solo es recomendable si usas la app en un único equipo. ¿Activarla aquí?", "Activar")) { autoChk.checked = false; return; }
    freq.disabled = !autoChk.checked;
    await driveSetState({ mode: autoChk.checked ? freq.value : "manual" }); toast(autoChk.checked ? "Subida automática activada en este equipo" : "Subida automática desactivada");
  });
  freq.addEventListener("change", async () => { if (autoChk.checked) { await driveSetState({ mode: freq.value }); toast("Guardado"); } });
  const mode = el("span", { class: "row" }, autoChk, freq);
  const keep = el("input", { type: "number", min: 2, max: 50, value: st.keep, style: { width: "64px" } });
  keep.addEventListener("change", async () => { const v = clamp(Math.round(Number(keep.value) || 5), 2, 50); keep.value = v; await driveSetState({ keep: v }); toast("Guardado"); });
  sec.append(
    el("p", { class: "small", text: `Conectado. Carpeta: Apps/Backups/${DAPP} · última copia general desde este equipo: ${fmtDate(st.last)}.` }),
    el("div", { class: "row" }, btn("Subir copia general ahora", () => uploadGeneral(), "primary"), btn("Ver copias y piezas en Drive", () => openDriveList(driveHooks))),
    el("label", { class: "field-inline" }, el("span", { text: "Subir automáticamente al abrir la app (si hay cambios)" }), mode),
    el("label", { class: "field-inline" }, el("span", { text: "Conservar las últimas (copias generales)" }), keep),
    el("p", { class: "muted small", text: "Por defecto no se sube nada solo: tú decides cuándo subir (botón de arriba o el aviso de copia al entrar) y cuándo cargar en otro equipo. Antes de subir se comprueba si en Drive hay una copia más reciente hecha desde otro equipo y, si la hay, se te avisa. Las piezas sueltas y los PDF exportados se suben desde el menú ⋯ de cada pieza (o con «Exportar PDF» en el editor) y no caducan. Lo que se borra de Drive va a su papelera." }),
    el("div", { class: "row" }, btn("Probar conexión", driveTest), btn("Cambiar datos", driveConnect), btn("Cómo crear o actualizar el puente", bridgeHelp), btn("Desconectar", driveDisconnect, "danger")));
  return sec;
}

/* ================= Más: Ajustes ================= */
// Fase 8: atril y pedal
function atrilPanel(s) {
  // fase 10: cómo se abren las piezas (antes solo «modo lectura en tablet y móvil»)
  const cur = s.openMode ?? (s.readOnTouch === 0 ? 0 : 2);
  const c = el("select", {}, ...[[2, "En modo ver (en todos los dispositivos)"], [1, "En modo ver solo en tablet y móvil"], [0, "Directamente para editar"]].map(([v, t]) => el("option", { value: v, text: t, selected: cur === v })));
  c.addEventListener("change", async () => { s.openMode = Number(c.value); await saveSettings(s); toast("Ajuste guardado"); });
  const te = el("input", { type: "checkbox" }); te.checked = Boolean(s.touchEdit);
  te.addEventListener("change", async () => { s.touchEdit = te.checked; TOUCH_EDIT = te.checked; await saveSettings(s); toast(te.checked ? "Ahora se puede editar en este dispositivo. Cuidado: con el dedo es fácil mover cosas sin querer." : "En este móvil o tablet solo se ve, se escucha y se practica."); });

  const out = el("b", { text: "—" });
  const test = el("input", { type: "text", readonly: true, placeholder: "Toca aquí y pisa el pedal", style: { width: "220px" } });
  test.addEventListener("keydown", (e) => {
    e.preventDefault();
    const ok = ["PageDown", "PageUp", "ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(e.key);
    out.textContent = `${e.key}${ok ? " ✓ (sirve para pasar página)" : " ✗ (esta tecla no pasa página; dímelo y la añado)"}`;
  });
  return el("section", { class: "panel" },
    el("h3", { text: "Abrir piezas, atril y pedal" }),
    el("label", { class: "field-inline" }, el("span", { text: "Abrir las piezas" }), c),
    el("label", { class: "check", title: "En móvil y tablet la app no deja editar, para no mover cosas sin querer con el dedo" }, te, " Permitir editar en este móvil o tablet (no recomendado: con el dedo es fácil mover cosas sin querer)"),
    el("p", { class: "muted small", text: "En modo ver, tocar no edita nada; «✏️ Editar» muestra las herramientas y «✓ Hecho» las quita. Las hojas en blanco nuevas se abren siempre para editar." }),
    el("p", { class: "muted small", text: "En una pieza, «📖 Atril» pone la partitura a pantalla completa, sin barras, y la pantalla no se apaga. Se pasa de página con el pedal Bluetooth, con las flechas o AvPág/RePág, o tocando los bordes izquierdo y derecho." }),
    el("div", { class: "field-inline" }, el("span", { text: "Probar el pedal" }), test), el("p", { class: "small" }, "Tecla recibida: ", out));
}
// 11.20: modo oscuro (se guarda en este aparato)
function appearancePanel() {
  const T = window.ptTheme;
  if (!T) return null;
  const sel = el("select", {}, ...[["auto", "Automático (como el sistema)"], ["light", "Claro"], ["dark", "Oscuro"]].map(([v, t]) => el("option", { value: v, text: t, selected: T.mode() === v })));
  const pages = el("input", { type: "checkbox" }); pages.checked = T.darkPages();
  const note = el("p", { class: "muted small" });
  const upd = () => { note.textContent = `Ahora se ve en ${T.resolved() === "dark" ? "oscuro" : "claro"}.${T.resolved() === "dark" ? "" : " «Hojas oscuras» solo se nota cuando la app está en oscuro."} Se guarda en este aparato: el móvil y el portátil pueden ir distintos.`; };
  sel.addEventListener("change", () => { T.setMode(sel.value); upd(); });
  pages.addEventListener("change", () => { T.setDarkPages(pages.checked); upd(); });
  upd();
  return el("section", { class: "panel" },
    el("h3", { text: "Apariencia" }),
    el("label", { class: "field-inline" }, el("span", { text: "Modo" }), sel),
    el("label", { class: "check" }, pages, " Hojas oscuras en modo oscuro (fondo oscuro y tinta clara; si no, las hojas siguen blancas como papel)"),
    note);
}
async function renderSettingsTab() {
  const s = await getSettings();
  const box = $("#tab-settings");
  box.innerHTML = "";
  const numField = (key, label, min, max, step = 1) => {
    const inp = el("input", { type: "number", min, max, step, value: s[key] });
    inp.addEventListener("change", async () => { s[key] = clamp(Number(inp.value) || 0, min, max); inp.value = s[key]; await saveSettings(s); toast("Ajuste guardado"); refreshBackupBanner(); });
    return el("label", { class: "field-inline" }, el("span", { text: label }), inp);
  };
  box.append(
    el("section", { class: "panel" },
      el("h3", { text: "Aviso de copia al entrar" }),
      el("p", { class: "muted small", text: "Al abrir la app te propondrá hacer copia si se cumple cualquiera de las dos condiciones (0 = desactivada)." }),
      numField("backupDays", "Días desde la última copia", 0, 365),
      numField("backupChanges", "Cambios sin copiar", 0, 1000)),
    el("section", { class: "panel" },
      el("h3", { text: "Tamaños iniciales al insertar (en puntos; A4 mide 595 de ancho)" }),
      el("p", { class: "muted small", text: "También se actualizan solos cuando redimensionas un elemento." }),
      numField("chordSize", "Ancho del diagrama de acorde", 10, 600),
      numField("fingerSize", "Círculo de dedo", 4, 200),
      numField("loopSize", "Etiqueta de bucle", 8, 300),
      numField("fontSize", "Texto", 4, 120)),
    appearancePanel(),
    atrilPanel(s),
    el("section", { class: "panel" },
      el("h3", { text: "Versión" }),
      el("p", { text: `Partituras ${APP_VERSION}` }),
      el("p", { class: "muted small", text: "Si después de subir una versión nueva ves la antigua o algo no responde, pulsa aquí. Se vuelven a descargar los archivos de la app; tus piezas, copias e ideas no se tocan." }),
      el("button", { class: "btn", type: "button", text: "Forzar actualización", onclick: repairApp })),
  );
}

/* ================= Más ================= */
function switchTab(name) {
  $$(".tabs .tab").forEach(t => t.classList.toggle("active", t.dataset.tab === name));
  $$(".tab-panel").forEach(p => { p.hidden = p.id !== `tab-${name}`; });
  if (name === "backup") renderBackupTab();
  if (name === "settings") renderSettingsTab();
  if (name === "ideas") renderIdeas($("#tab-ideas"));
  if (name === "ai") renderAiTab($("#tab-ai"), aiHooks);
  if (name === "help") renderHelpTab($("#tab-help"));
}

/* ================= Arranque ================= */
async function init() {
  $("#verLabel").textContent = APP_VERSION;
  // 11.2: pedir al navegador que no borre los datos de la app si le falta espacio (en Chrome no pregunta nada)
  try { if (navigator.storage?.persisted && !(await navigator.storage.persisted())) navigator.storage.persist?.().catch(() => {}); } catch { /* nada */ }
  wireEditorUi();
  $("#btnImport").addEventListener("click", () => $("#fileImport").click());
  $("#fileImport").addEventListener("change", (e) => { const files = [...e.target.files]; e.target.value = ""; if (files.length) importFiles(files); });
  // fase 7: cancioneros y piezas desde foto (al terminar, se puede preparar para la IA)
  const prepHooks = { ...aiHooks, prepare: async (piece) => { await aiHooks.refresh(); await prepareDialog(piece, aiHooks); await aiHooks.refresh(); } };
  $("#btnBooks").addEventListener("click", () => songbooksDialog(prepHooks));
  // fase 10: «＋ Nueva ▾» y «Preparar para IA» desde el menú ⋯ de la pieza abierta
  wireDropdown($("#btnNew"), $("#newMenu"));
  $("#btnAiImport").addEventListener("click", () => importDialog(aiHooks));
  document.addEventListener("pt-prepare-ai", async (e) => { const p = await getPiece(e.detail); if (p) await prepareDialog(p, aiHooks); });
  $("#btnPhoto").addEventListener("click", () => photoPieceFlow(prepHooks));
  $("#btnNewBlank").addEventListener("click", async () => {
    const r = await templateDialog({ withTitle: true, title: "Apuntes" });
    if (!r) return;
    const p = await createBlankPiece(r.title || "Apuntes", 1, r.orient);
    if (r.kind !== "blank" || r.head) {
      p.pages[0].objs = templateObjs(r.kind, p.pages[0], { title: r.head });
      await dbPut("pieces", p);
    }
    await bumpAndRefresh();
    openPiece(p.id, { edit: true, notes: r.kind === "notes" }); // una hoja en blanco se abre para editar (fase 14: con el panel de notas si es «Pentagrama editable»)
  });
  $("#btnMore").addEventListener("click", () => { show("more"); switchTab("backup"); });
  $("#moreBack").addEventListener("click", () => { show("library"); renderLibrary(); refreshBackupBanner(); });
  $$(".tabs .tab").forEach(t => t.addEventListener("click", () => switchTab(t.dataset.tab)));
  $("#libSearch").addEventListener("input", renderLibrary);
  $("#libFav").addEventListener("change", renderLibrary);
  $("#libSort").addEventListener("change", renderLibrary);
  // 11.23: archivadas y papelera, vista compacta, selección de varias
  $("#libShow").addEventListener("change", () => { libTag = null; renderLibrary(); });
  const setView = async (v) => { libView = v; const st = await getSettings(); st.libView = v; await saveSettings(st); renderLibrary(); };
  $("#libViewCards").addEventListener("click", () => setView("cards"));
  $("#libViewList").addEventListener("click", () => setView("list"));
  $("#libSelect").addEventListener("click", () => { libSel = libSel ? null : new Set(); renderLibrary(); });
  try { const st0 = await getSettings(); libView = st0.libView === "list" ? "list" : "cards"; TOUCH_EDIT = Boolean(st0.touchEdit); await purgeTrash(); } catch (e) { console.warn(e); }

  // Arrastrar PDFs sobre la biblioteca
  document.addEventListener("dragover", (e) => { if (!$("#view-library").hidden) e.preventDefault(); });
  document.addEventListener("drop", (e) => {
    if ($("#view-library").hidden) return;
    e.preventDefault();
    const files = [...(e.dataTransfer?.files || [])].filter(f => /\.pdf$/i.test(f.name) || f.type === "application/pdf" || isPtbak(f) || isAiJsonFile(f));
    if (files.length) importFiles(files);
  });

  window.addEventListener("beforeunload", () => { if (editorActive()) closeEditor(); });

  // 11.18: ayuda por zonas: cualquier botón con data-help abre la de su zona; las ventanas usan setHelpOpener
  setHelpOpener(openHelp);
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-help]");
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    b.closest(".dd-pop")?.setAttribute("hidden", "");
    openHelp(b.dataset.help);
  }, true);

  show("library");
  await renderLibrary();
  // Copia automática a Drive (como mucho una vez al día o a la semana, y solo si hay cambios). Si toca, no se muestra el aviso.
  let auto = false;
  try { auto = await driveAutoDue(); } catch (e) { console.warn(e); }
  if (auto) setTimeout(async () => { const ok = await uploadGeneral({ auto: true }); refreshBackupBanner(!ok); }, 4000);
  else await refreshBackupBanner(true);
  registerSw();
  receiveShared(prepHooks).catch(e => { console.error(e); toast("No se pudo recoger lo compartido: " + e.message, 6000); });
}

// Fase 8: lo que llega con «Compartir → Partituras» (Android). El service worker lo deja en la bandeja;
// aquí se recoge, se quita de la bandeja y pasa por las mismas comprobaciones que cualquier importación.
async function receiveShared(prepHooks) {
  const q = new URLSearchParams(location.search);
  if (!q.has("compartido")) return;
  history.replaceState(null, "", location.pathname); // que recargar no lo vuelva a importar
  if (q.get("compartido") === "error") { toast("No se pudo recibir lo compartido.", 5000); return; }
  if (!window.caches) return;
  const name = (await caches.keys()).find(k => /-bandeja$/.test(k) && k.startsWith("partituras-app-"));
  if (!name) { toast("No ha llegado ningún archivo."); return; }
  const box = await caches.open(name);
  const files = [];
  for (const req of await box.keys()) {
    try {
      const res = await box.match(req);
      if (res) {
        const blob = await res.blob();
        let fname = "archivo";
        try { fname = decodeURIComponent(res.headers.get("X-Nombre") || "archivo"); } catch { /* nombre raro */ }
        files.push(new File([blob], fname.slice(0, 150), { type: res.headers.get("Content-Type") || blob.type || "" }));
      }
    } finally { await box.delete(req); }
  }
  if (!files.length) { toast("No ha llegado ningún archivo."); return; }
  const imgs = files.filter(f => /^image\//.test(f.type));
  const rest = files.filter(f => !/^image\//.test(f.type));
  if (imgs.length) await photoPieceFlow(prepHooks, imgs); // fotos y capturas: girar, recortar, mejorar → pieza
  const usable = rest.filter(f => /\.pdf$/i.test(f.name) || f.type === "application/pdf" || isPtbak(f) || isAiJsonFile(f));
  if (usable.length) await importFiles(usable);
  if (rest.length > usable.length) toast(`${rest.length - usable.length} archivo(s) no se pueden usar (solo fotos, PDF, piezas o respuestas de la IA).`, 5000);
}

function registerSw() {
  if (!("serviceWorker" in navigator) || location.protocol === "file:") return;
  navigator.serviceWorker.register("sw.js").then(reg => {
    const onWaiting = () => { if (reg.waiting && navigator.serviceWorker.controller) $("#updateBanner").hidden = false; };
    onWaiting();
    reg.addEventListener("updatefound", () => {
      const nw = reg.installing;
      nw?.addEventListener("statechange", () => { if (nw.state === "installed") onWaiting(); });
    });
    $("#btnReload").addEventListener("click", async () => {
      if (editorActive()) await closeEditor();
      reg.waiting?.postMessage("skipWaiting");
    });
  }).catch(err => console.warn("SW", err));
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (!reloaded) { reloaded = true; location.reload(); } });
  // Comprobación: la versión del service worker debe ser la misma que la de los archivos que se están usando.
  navigator.serviceWorker.addEventListener("message", (e) => {
    const v = e.data?.swVersion;
    if (v && v !== APP_VERSION) showRepairBanner(v);
  });
  navigator.serviceWorker.ready.then(() => navigator.serviceWorker.controller?.postMessage("version")).catch(() => {});
}

function showRepairBanner(swVersion) {
  const b = $("#updateBanner");
  b.innerHTML = "";
  b.append(el("span", { text: `La actualización se quedó a medias (archivos ${APP_VERSION}, versión publicada ${swVersion}). ` }),
    el("button", { class: "btn small primary", type: "button", text: "Reparar ahora", onclick: repairApp }));
  b.hidden = false;
}

// Borra solo las cachés de esta app y su service worker, y recarga pidiendo todo al servidor.
// No toca la base de datos (piezas, imágenes, ideas, ajustes).
async function repairApp() {
  try {
    if (editorActive()) await closeEditor();
    toast("Descargando de nuevo la app…", 8000);
    const scope = new URL("./", location.href).pathname.replace(/[^a-z0-9]+/gi, "_");
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(`partituras-app-${scope}-`)).map(k => caches.delete(k)));
    // refresca también la caché del navegador, para que la recarga no traiga archivos antiguos
    const files = ["index.html", "manifest.webmanifest", "css/app.css", "sw.js",
      ...["app", "util", "db", "pdfjs", "model", "chords", "objects", "clips", "editor", "exportpdf", "backup", "ideas", "help", "helpzones", "soundhelp", "images", "thumbs", "split", "organizer", "vector", "tools3", "practice", "music", "tools4", "tempo", "drive", "bridgecode", "ai", "songbooks", "photo"].map(n => `js/${n}.js`)];
    await Promise.all(files.map(f => fetch(f, { cache: "reload" }).catch(() => {})));
    const reg = await navigator.serviceWorker?.getRegistration();
    await reg?.unregister();
  } catch (e) { console.warn("reparar", e); }
  location.replace(location.pathname + "?r=" + Date.now());
}

init().catch(e => { console.error(e); toast("Error al iniciar: " + e.message, 8000); });
