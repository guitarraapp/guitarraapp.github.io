// Pantalla «Más»: copias de seguridad, ajustes (aviso de copia, pedal), ideas de mejora, ayuda y acerca de.
import { el, $, toast, modal, confirmBox, fmtDate, today, download, APP_VERSION, clone } from "./util.js";
import * as db from "./db.js";
import { S, saveSettings, loadAll, DEFAULT_SETTINGS } from "./state.js";
import { sanitizeRhythm, ensureParts, MAX_RHYTHMS, sanitizeSong, MAX_SONGS } from "./model.js";
import { ACTIONS, showRhythm } from "./play.js";

const FORMAT = "cajaderitmos-copia";
let root, body;

export function buildMore(container) {
  root = container;
  const nav = el("div", { class: "more-nav" });
  body = el("div");
  const pages = [["copias", "💾 Copias de seguridad", pageBackup], ["ajustes", "⚙️ Ajustes", pageSettings], ["ideas", "💡 Ideas de mejora", pageIdeas], ["ayuda", "❓ Ayuda", pageHelp], ["acerca", "ℹ️ Acerca de", pageAbout]];
  for (const [id, t, fn] of pages) nav.append(el("button", { class: "btn more-btn", text: t, dataset: { page: id }, onclick: () => { nav.querySelectorAll(".more-btn").forEach(b => b.classList.toggle("on", b.dataset.page === id)); body.innerHTML = ""; fn(body); } }));
  container.append(nav, body);
  nav.firstChild.click();
}
export const openMorePage = (id) => root.querySelector(`[data-page="${id}"]`)?.click();

/* ---------- copias ---------- */
async function buildBackup() {
  return { format: FORMAT, version: 2, app: APP_VERSION, createdAt: Date.now(), rhythms: S.mine, songs: S.songs, ideas: await db.getAll("ideas"),
    settings: { tempos: S.set.tempos, swings: S.set.swings, kits: S.set.kits, mix: S.set.mix, human: S.set.human, countBars: S.set.countBars, fillOnChange: S.set.fillOnChange, keys: S.set.keys, backupMonths: S.set.backupMonths, backupChanges: S.set.backupChanges } };
}
export async function makeBackup() {
  const data = await buildBackup();
  download(`cajaderitmos-copia-${today()}.json`, JSON.stringify(data, null, 1), "application/json");
  S.set.lastBackup = Date.now(); S.set.changes = 0; saveSettings(true);
  toast("Copia descargada. Guárdala en una carpeta segura.");
}
// Comprueba el archivo antes de tocar nada: si no es una copia válida, no se cambia la base de datos
function validate(obj) {
  if (!obj || obj.format !== FORMAT || typeof obj.version !== "number") throw new Error("No es una copia de la Caja de ritmos.");
  if (obj.version > 2) throw new Error("La copia es de una versión más nueva de la app. Actualiza la app primero.");
  if (!Array.isArray(obj.rhythms) || obj.rhythms.length > MAX_RHYTHMS) throw new Error("La lista de ritmos no es válida.");
  const rhythms = obj.rhythms.map(r => sanitizeRhythm(r)).filter(Boolean).map(ensureParts);
  if (rhythms.length !== obj.rhythms.length) throw new Error("Hay ritmos dañados en la copia.");
  if (obj.songs !== undefined && (!Array.isArray(obj.songs) || obj.songs.length > MAX_SONGS)) throw new Error("La lista de canciones no es válida.");
  const songs = (obj.songs || []).map(sanitizeSong).filter(Boolean);
  if (songs.length !== (obj.songs || []).length) throw new Error("Hay canciones dañadas en la copia.");
  const ideas = (Array.isArray(obj.ideas) ? obj.ideas : []).slice(0, 2000).map(i => ({ id: String(i.id || Math.random()).slice(0, 40), text: String(i.text || "").slice(0, 5000), done: Boolean(i.done), at: Number(i.at) || Date.now() })).filter(i => i.text);
  const st = obj.settings && typeof obj.settings === "object" ? obj.settings : {};
  return { rhythms, songs, ideas, st };
}
async function restoreFrom(file) {
  let parsed;
  try {
    if (file.size > 20 * 1024 * 1024) throw new Error("El archivo es demasiado grande.");
    parsed = validate(JSON.parse(await file.text()));
  } catch (e) { await modal({ title: "No se puede restaurar", body: el("p", { text: e.message || "El archivo no se puede leer." }) }); return; }
  const ok = await confirmBox("Restaurar copia", `La copia tiene ${parsed.rhythms.length} ritmo(s) propio(s), ${parsed.songs.length} canción(es) y ${parsed.ideas.length} idea(s). Sustituirá lo que tienes ahora (antes se guarda una copia por si quieres deshacerlo). ¿Seguimos?`, "Restaurar");
  if (!ok) return;
  // copia previa para poder deshacer
  await db.put("snap", { k: "before-restore", at: Date.now(), data: await buildBackup() });
  await db.clearAndPut("rhythms", parsed.rhythms);
  await db.clearAndPut("songs", parsed.songs);
  await db.clearAndPut("ideas", parsed.ideas);
  const keep = { lastBackup: Date.now(), changes: 0, cur: S.set.cur };
  const st = parsed.st;
  Object.assign(S.set, {
    tempos: typeof st.tempos === "object" && st.tempos ? st.tempos : {}, swings: typeof st.swings === "object" && st.swings ? st.swings : {}, kits: typeof st.kits === "object" && st.kits ? st.kits : {},
    mix: { ...S.set.mix, ...(typeof st.mix === "object" ? st.mix : {}) }, human: Number(st.human ?? S.set.human), countBars: Number(st.countBars ?? S.set.countBars),
    fillOnChange: st.fillOnChange !== false, keys: { play: [], change: [], ...(st.keys || {}) },
    backupMonths: Number(st.backupMonths) || 1, backupChanges: Number(st.backupChanges) || 1, ...keep,
  });
  await saveSettings(true);
  await loadAll(); showRhythm();
  toast("Copia restaurada.");
  body.innerHTML = ""; pageBackup(body);
}
async function undoRestore() {
  const s = await db.get("snap", "before-restore");
  if (!s) return;
  if (!await confirmBox("Deshacer la restauración", `Vuelve a como estaba antes de restaurar (${fmtDate(s.at)}).`, "Deshacer")) return;
  const v = validate(s.data);
  await db.clearAndPut("rhythms", v.rhythms); await db.clearAndPut("songs", v.songs); await db.clearAndPut("ideas", v.ideas);
  await db.del("snap", "before-restore");
  await loadAll(); showRhythm(); toast("Restauración deshecha."); body.innerHTML = ""; pageBackup(body);
}
async function pageBackup(b) {
  const file = el("input", { type: "file", accept: ".json,application/json", hidden: true });
  file.addEventListener("change", () => { if (file.files[0]) restoreFrom(file.files[0]); file.value = ""; });
  const snap = await db.get("snap", "before-restore");
  b.append(el("section", { class: "card" },
    el("h3", { text: "Copias de seguridad" }),
    el("p", { text: `Última copia: ${fmtDate(S.set.lastBackup)}. Cambios desde entonces: ${S.set.changes}.` }),
    el("p", { class: "muted small", text: "La copia es un archivo con tus ritmos, tus canciones, tus ideas y tus ajustes (tempos, mezcla, pedal). Los estilos de fábrica y los sonidos vienen con la app y no hace falta copiarlos." }),
    el("div", { class: "row wrap" },
      el("button", { class: "btn primary", text: "💾 Hacer copia ahora", onclick: makeBackup }),
      el("button", { class: "btn", text: "📂 Restaurar una copia…", onclick: () => file.click() }), file,
      snap ? el("button", { class: "btn", text: `↶ Deshacer la última restauración`, onclick: undoRestore }) : null),
    el("p", { class: "muted small", text: "Copia en Google Drive: llegará en la fase 3 (puente de Drive, carpeta Apps/Backups/bateria), siempre a mano y nunca automática." })));
}

/* ---------- ajustes ---------- */
function pageSettings(b) {
  const months = el("input", { type: "number", min: 1, max: 24, value: S.set.backupMonths, style: { width: "64px" } });
  const changes = el("input", { type: "number", min: 1, max: 999, value: S.set.backupChanges, style: { width: "64px" } });
  months.addEventListener("change", () => { S.set.backupMonths = Math.max(1, Math.min(24, Number(months.value) || 1)); saveSettings(); });
  changes.addEventListener("change", () => { S.set.backupChanges = Math.max(1, Math.min(999, Number(changes.value) || 1)); saveSettings(); });
  const pedal = el("div");
  const drawPedal = () => {
    pedal.innerHTML = "";
    for (const [act, t] of ACTIONS) {
      const keys = S.set.keys[act] || [];
      pedal.append(el("div", { class: "row wrap" }, el("span", { class: "grow", text: t + ": " + (keys.length ? keys.map(k => k === " " ? "Espacio" : k).join(", ") : "sin asignar") }),
        el("button", { class: "btn small", text: "Asignar", onclick: () => learn(act) }),
        keys.length ? el("button", { class: "btn small", text: "Quitar", onclick: () => { S.set.keys[act] = []; saveSettings(); drawPedal(); } }) : null));
    }
  };
  const learn = (act) => {
    const info = el("p", { text: "Pisa ahora el pedal (o pulsa la tecla)…" });
    const p = modal({ title: "Asignar pedal", body: info, buttons: [{ text: "Cancelar", value: null }] });
    const h = (e) => {
      e.preventDefault(); e.stopPropagation();
      if (e.key === "Escape") return;
      document.removeEventListener("keydown", h, true);
      for (const a of Object.keys(S.set.keys)) S.set.keys[a] = (S.set.keys[a] || []).filter(k => k !== e.key);
      S.set.keys[act] = [...(S.set.keys[act] || []), e.key].slice(-2);
      saveSettings(); drawPedal();
      document.querySelector(".modal-bg")?.remove();
      toast(`Tecla «${e.key}» asignada.`);
    };
    document.addEventListener("keydown", h, true);
    p.then(() => document.removeEventListener("keydown", h, true));
  };
  drawPedal();
  b.append(
    el("section", { class: "card" }, el("h3", { text: "Aviso de copia al entrar" }),
      el("div", { class: "row wrap" }, el("span", { text: "Proponer copia si han pasado" }), months, el("span", { text: "mes(es) o hay" }), changes, el("span", { text: "cambio(s) nuevo(s)." }))),
    el("section", { class: "card" }, el("h3", { text: "Pedal Bluetooth" }),
      el("p", { class: "muted small", text: "Los pedales envían una tecla (a menudo Av Pág, Re Pág o flechas). Pulsa «Asignar» y pisa el pedal. Siempre funcionan además: Espacio ▶/⏹, → cambiar A/B, ↑ redoble, ↓ final." }),
      pedal));
}

/* ---------- ideas de mejora ---------- */
async function pageIdeas(b) {
  const list = el("div");
  const ta = el("textarea", { rows: 3, placeholder: "Escribe una idea (admite varias líneas)…" });
  const addBtn = el("button", { class: "btn primary", text: "Añadir idea", onclick: async () => {
    const t = ta.value.trim(); if (!t) return;
    await db.put("ideas", { id: "i-" + Date.now().toString(36), text: t, done: false, at: Date.now() });
    S.set.changes++; saveSettings(); ta.value = ""; draw();
  } });
  const draw = async () => {
    const ideas = (await db.getAll("ideas")).sort((a, c) => (a.done - c.done) || (c.at - a.at));
    list.innerHTML = "";
    if (!ideas.length) list.append(el("p", { class: "muted", text: "Aún no hay ideas." }));
    for (const it of ideas) {
      const txt = el("div", { class: "idea-text" + (it.done ? " done" : ""), text: it.text });
      const chk = el("input", { type: "checkbox", title: "Implementada" }); chk.checked = it.done;
      chk.addEventListener("change", async () => { it.done = chk.checked; await db.put("ideas", it); S.set.changes++; saveSettings(); draw(); });
      list.append(el("div", { class: "idea" }, el("label", { class: "check small" }, chk, " Implementada"), txt,
        el("div", { class: "row" },
          el("button", { class: "btn small", text: "Editar", onclick: async () => {
            const ed = el("textarea", { rows: 5 }); ed.value = it.text;
            const v = await modal({ title: "Editar idea", body: ed, buttons: [{ text: "Cancelar", value: null }, { text: "Guardar", value: () => ed.value.trim(), primary: true }] });
            if (v) { it.text = v; await db.put("ideas", it); S.set.changes++; saveSettings(); draw(); }
          } }),
          el("button", { class: "btn small danger", text: "Borrar", onclick: async () => { if (await confirmBox("Borrar idea", "¿Borrar esta idea?", "Borrar", true)) { await db.del("ideas", it.id); S.set.changes++; saveSettings(); draw(); } } }))));
    }
  };
  b.append(el("section", { class: "card" }, el("h3", { text: "Ideas de mejora" }), ta, addBtn, list));
  draw();
}

/* ---------- ayuda ---------- */
function pageHelp(b) {
  b.append(el("section", { class: "card help" },
    el("p", {}, el("a", { class: "btn primary", href: "manual/Manual_Caja_de_ritmos.pdf", target: "_blank", rel: "noopener", text: "📖 Abrir el manual (PDF)" })),
    el("div", { html: `
<h4>Tocar</h4>
<ul>
<li>Toca el <b>nombre del ritmo</b> para elegir otro. ▶ o la barra espaciadora.</li>
<li><b>A</b> y <b>B</b>: dos variaciones. Al cambiar suena un <b>redoble</b> que acaba con un plato. <b>Redoble</b> mete uno y sigue; <b>Final</b> termina.</li>
<li><b>Tempo</b>: − / +, barra o <b>Tap</b>. <b>Sonido</b>: batería, swing, toque humano, cuenta. <b>Mezcla</b>: volumen por grupo y ambiente.</li>
<li><b>⬇ Exportar audio</b>: MP3 o WAV del ritmo, para mezclar con tu guitarra en el ordenador.</li>
</ul>
<h4>Crear</h4>
<ul><li>Copia un estilo o crea uno nuevo. Toca casillas: normal → fuerte → flojo → vacía. Pestañas A, B, Redoble y Final. ▶ prueba la parte en bucle. Se guarda solo.</li></ul>
<h4>Canciones</h4>
<ul><li>Encadena secciones (Intro, Estrofa, Estribillo…): ritmo, variación, compases y redoble al final de cada una. ▶ la toca entera; ▶ en una fila, desde ahí. ⬇ Audio la exporta.</li></ul>
<h4>Pedal y teclado</h4>
<p>Espacio ▶/⏹ · → cambiar A/B · ↑ redoble · ↓ final. Tu pedal se asigna en Ajustes.</p>
<h4>Tus datos</h4>
<p>Todo en este navegador (IndexedDB). Haz copias desde «Copias de seguridad».</p>` })));
}
async function pageAbout(b) {
  let used = "";
  try { const e = await navigator.storage.estimate(); used = `${(e.usage / 1048576).toFixed(1)} MB usados por la app en este navegador.`; } catch { /* nada */ }
  const persisted = await navigator.storage?.persisted?.().catch(() => false);
  b.append(el("section", { class: "card" }, el("h3", { text: "Caja de ritmos" }),
    el("p", { text: `Versión ${APP_VERSION}` }),
    el("p", { class: "muted small", text: used + (persisted ? " El navegador ha aceptado no borrar los datos aunque falte espacio." : "") }),
    el("p", { class: "muted small", text: "Sonidos: FluidR3 GM de Frank Wen (licencia MIT), incluidos en la app; no se descarga nada de fuera." })));
}

/* ---------- aviso de copia al entrar ---------- */
export async function backupReminder() {
  const hasData = S.mine.length > 0 || S.songs.length > 0 || (await db.getAll("ideas")).length > 0;
  if (!hasData) return;
  const months = (Date.now() - (S.set.lastBackup || 0)) / (30.44 * 864e5);
  const due = S.set.changes >= S.set.backupChanges || months >= S.set.backupMonths;
  if (!due) return;
  const why = S.set.lastBackup ? `Tu última copia es del ${fmtDate(S.set.lastBackup)} y hay ${S.set.changes} cambio(s) desde entonces.` : "Todavía no has hecho ninguna copia de tus ritmos.";
  const v = await modal({ title: "¿Hacemos una copia?", body: el("p", { text: why }), buttons: [{ text: "Más tarde", value: false }, { text: "💾 Hacer copia", value: true, primary: true }] });
  if (v) makeBackup();
}
