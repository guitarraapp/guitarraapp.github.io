// Más: ajustes, copia de seguridad, ideas de mejora y acerca de.
import { el, toast, dialog, confirmDialog, download, fmtDate, APP_VERSION } from "./util.js";
import { kvGet, kvSet, getSettings, saveSettings, exportAll, validate, restoreAll, bump } from "./db.js";
import { driveConnected, driveState, driveSetState, uploadNow, openDriveList, driveConnect, driveTest, driveDisconnect, bridgeHelp, driveWhen, FOLDER } from "./drive.js";
import { helpSection } from "./helpzones.js";

// Restaurar (desde archivo o desde Drive): resumen, confirmación, copia previa descargada y sustitución
export async function restoreFlow(o, from = "") {
  const np = Array.isArray(o.pieces) ? o.pieces.length : 0;
  if (!await confirmDialog("Restaurar copia", `Copia ${from || `del ${fmtDate(Date.parse(o.date) || Date.now())}`}: ${o.res.length} bloques anotados, ${o.log.length} sesiones, ${np} pieza(s) y ${o.ideas.length} idea(s). Sustituirá los datos de esta app en este equipo (antes se descargará una copia de lo que hay ahora).`, "Restaurar")) return false;
  await backupNow({ quiet: true });
  await restoreAll(o);
  await kvSet("backup", { last: Date.now(), changes: 0 });
  toast("Copia restaurada ✓");
  return true;
}

export async function backupNow({ quiet = false } = {}) {
  const data = await exportAll();
  const d = new Date(), name = `gimnasio-guitarra-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}.json`;
  download(new Blob([JSON.stringify(data)], { type: "application/json" }), name);
  if (quiet) return;
  await kvSet("backup", { last: Date.now(), changes: 0 });
  toast("Copia descargada");
}

export async function renderMore(root, opts = {}) {
  const { onChange } = opts;
  root.innerHTML = "";
  const S = await getSettings();
  const save = async () => { await saveSettings(S); onChange?.(); };
  const sel = (k, opts) => el("select", { onchange: (e) => { S[k] = isNaN(+e.target.value) || typeof S[k] === "string" ? e.target.value : +e.target.value; save(); } },
    ...opts.map(([v, t]) => el("option", { value: v, text: t, selected: String(S[k]) === String(v) })));
  const sw = (k) => el("input", { type: "checkbox", class: "switch", checked: S[k], onchange: (e) => { S[k] = e.target.checked; save(); } });
  const num = (k, min, max) => el("input", { type: "number", min, max, value: S[k], class: "num-in", onchange: (e) => { S[k] = Math.max(min, Math.min(max, +e.target.value || 0)); e.target.value = S[k]; save(); } });
  const row = (label, ctl, hint) => el("label", { class: "opt-row" }, el("span", {}, label, hint ? el("small", { class: "muted hint", text: hint }) : null), ctl);

  const sec = (id, title, ...kids) => el("details", { class: "card", id }, el("summary", { text: title }), ...kids);

  // Ajustes
  const vol = el("input", { type: "range", min: 0, max: 1, step: 0.05, value: S.vol, onchange: (e) => { S.vol = +e.target.value; save(); } });
  const ajustes = sec("s-ajustes", "⚙ Ajustes",
    row("Guitarra", sel("guitar", [["clasica", "Clásica (dedos)"], ["electrica", "Eléctrica (púa)"]]), "Cambia la mano derecha de los ejercicios"),
    row("Mano derecha en clásica", sel("rhClassic", [["im", "i-m"], ["mi", "m-i"], ["ma", "m-a"], ["p", "p (pulgar)"]])),
    row("Ver el número de dedo", sw("fingers")),
    row("Ver también el pentagrama", sw("staff")),
    row("Que suenen las notas (guía)", sw("guide"), "Una guitarra sencilla toca el ejercicio contigo"),
    el("h4", { text: "Metrónomo" }),
    row("Sonido", sel("clickSound", [["madera", "Madera"], ["clic", "Clic"], ["pitido", "Pitido"]])),
    row("Volumen", vol),
    row("Marcar también las subdivisiones", sw("subClick")),
    row("Compases de entrada", sel("countIn", [[0, "Ninguno"], [1, "1"], [2, "2"]])),
    el("h4", { text: "Tempo limpio" }),
    row("Vueltas por bloque (por defecto)", sel("laps", [[1, "1"], [2, "2"], [4, "4"], [8, "8"], [0, "Sin parar"]])),
    row("Subir tras … bloques limpios seguidos", num("upAfter", 1, 10)),
    row("Subir … pulsos por minuto", num("upStep", 1, 20)),
    row("Subir sin preguntar", sw("autoUp")),
    el("h4", { text: "Aviso de copia al entrar" }),
    row("Si han pasado … días", num("bkDays", 0, 365), "0 = no avisar por tiempo"),
    row("O si hay … datos nuevos", num("bkChanges", 0, 999), "0 = no avisar por datos"));

  // Copia
  const bk = await kvGet("backup", { last: 0, changes: 0 });
  const file = el("input", { type: "file", accept: ".json,application/json", hidden: true });
  file.addEventListener("change", async () => {
    const f = file.files[0]; file.value = ""; if (!f) return;
    let o; try { o = JSON.parse(await f.text()); } catch { await dialog({ title: "No se puede restaurar", body: el("p", { text: "El archivo no es una copia válida (no es JSON)." }) }); return; }
    const errs = validate(o);
    if (errs.length) { await dialog({ title: "No se puede restaurar", body: el("ul", {}, ...errs.map(e => el("li", { text: e }))) }); return; }
    if (await restoreFlow(o, `del archivo (${fmtDate(Date.parse(o.date) || Date.now())})`)) { onChange?.(); renderMore(root, { onChange, open: "s-copia" }); }
  });
  const redraw = () => renderMore(root, { onChange, open: "s-copia" });
  const copia = sec("s-copia", "💾 Copia de seguridad",
    el("p", { class: "small", text: bk.last ? `Última copia: ${driveWhen(bk.last)} · datos nuevos desde entonces: ${bk.changes || 0}` : "Aún no has hecho ninguna copia." }),
    el("h4", { text: "En este equipo (archivo)" }),
    el("div", { class: "row" },
      el("button", { class: "btn", type: "button", text: "Descargar copia (.json)", onclick: async () => { await backupNow(); redraw(); } }),
      el("button", { class: "btn", type: "button", text: "Restaurar copia…", onclick: () => file.click() }), file),
    el("h4", { text: "En Google Drive" }),
    await drivePanel(redraw));
  // Ideas
  const ideasBox = el("div", { class: "ideas" });
  const ta = el("textarea", { rows: 3, placeholder: "Escribe una idea de mejora (puedes usar varias líneas)…" });
  async function drawIdeas() {
    const ideas = await kvGet("ideas", []);
    ideasBox.innerHTML = "";
    const order = ideas.map((x, i) => ({ ...x, i })).sort((a, b) => (a.done - b.done) || (b.d - a.d));
    if (!order.length) ideasBox.append(el("p", { class: "muted small", text: "Sin ideas todavía." }));
    for (const it of order) {
      const txt = el("div", { class: "idea-text" + (it.done ? " done" : ""), text: it.text });
      ideasBox.append(el("div", { class: "idea" },
        el("label", { class: "idea-chk" }, el("input", { type: "checkbox", checked: it.done, onchange: async (e) => { ideas[it.i].done = e.target.checked; await kvSet("ideas", ideas); await bump(); drawIdeas(); } }), el("span", { class: "small", text: "Implementada" })),
        txt,
        el("div", { class: "row" },
          el("button", { class: "btn small", type: "button", text: "Editar", onclick: async () => {
            const e2 = el("textarea", { rows: 5, value: it.text });
            if (await dialog({ title: "Editar idea", body: e2, buttons: [{ label: "Cancelar", value: false }, { label: "Guardar", value: true, primary: true }] }) && e2.value.trim()) { ideas[it.i].text = e2.value.trim(); await kvSet("ideas", ideas); await bump(); drawIdeas(); }
          } }),
          el("button", { class: "btn small danger", type: "button", text: "Borrar", onclick: async () => { if (await confirmDialog("Borrar idea", "¿Borrar esta idea?", "Borrar", true)) { ideas.splice(it.i, 1); await kvSet("ideas", ideas); await bump(); drawIdeas(); } } }))));
    }
  }
  const ideas = sec("s-ideas", "💡 Ideas de mejora", ta,
    el("button", { class: "btn primary", type: "button", text: "Añadir idea", onclick: async () => {
      const t = ta.value.trim(); if (!t) return;
      const list = await kvGet("ideas", []); list.push({ text: t, done: false, d: Date.now() }); await kvSet("ideas", list); await bump(); ta.value = ""; drawIdeas();
    } }), ideasBox);
  drawIdeas();

  const about = sec("s-about", "ℹ️ Acerca de",
    el("p", {}, el("b", { text: "Gimnasio de guitarra" }), ` · versión ${APP_VERSION}`),
    el("p", { class: "small", text: "Técnica y soltura para guitarra clásica y eléctrica: calentamiento, dedos, mano derecha, cambios de acorde y CAGED, con metrónomo y tu tempo limpio. Funciona sin conexión." }),
    el("button", { class: "btn", type: "button", text: "Forzar actualización", onclick: async () => {
      if (!await confirmDialog("Forzar actualización", "Vuelve a descargar los archivos de la app. Tus datos no se tocan.", "Actualizar")) return;
      const regs = await navigator.serviceWorker?.getRegistrations?.() || [];
      for (const r of regs) if (r.scope.includes("/practica/")) await r.unregister();
      for (const k of await caches.keys()) if (k.startsWith("gimnasio-")) await caches.delete(k);
      location.reload();
    } }));

  const ayuda = helpSection();
  root.append(ayuda, ajustes, copia, ideas, about);
  if (opts.open) { const d = root.querySelector("#" + opts.open); if (d) { d.open = true; requestAnimationFrame(() => d.scrollIntoView({ block: "start" })); } }
}

async function drivePanel(redraw) {
  const btn = (t, f, cls = "") => el("button", { class: "btn" + (cls ? " " + cls : ""), type: "button", text: t, onclick: async () => { if (await f()) redraw(); } });
  if (!await driveConnected()) return el("div", {},
    el("p", { class: "muted small", text: `Con el puente de Drive de tus otras apps puedes guardar aquí las copias (${FOLDER}) y pasarlas de un equipo a otro. Van cifradas.` }),
    el("div", { class: "row" }, btn("Conectar con Drive", driveConnect, "primary"), btn("Cargar desde Drive (equipo nuevo)", async () => { await openDriveList(restoreFlow); return true; })),
    el("div", { class: "row" }, btn("Cómo crear o actualizar el puente", bridgeHelp)));
  const st = await driveState();
  const autoChk = el("input", { type: "checkbox", class: "switch", checked: st.mode !== "manual" });
  const freq = el("select", {}, el("option", { value: "daily", text: "como mucho una vez al día", selected: st.mode !== "weekly" }), el("option", { value: "weekly", text: "como mucho una vez a la semana", selected: st.mode === "weekly" }));
  freq.disabled = st.mode === "manual";
  autoChk.addEventListener("change", async () => {
    if (autoChk.checked && !await confirmDialog("Subida automática", "Al abrir la app se subirá una copia si hay datos nuevos. Si usas el Gimnasio en varios equipos, puede que lo último de un equipo quede por detrás de otro: por eso viene desactivada. Antes de subir se comprueba si en Drive hay una copia más reciente y, si la hay, no sube.", "Activar")) { autoChk.checked = false; return; }
    freq.disabled = !autoChk.checked;
    await driveSetState({ mode: autoChk.checked ? freq.value : "manual" }); toast(autoChk.checked ? "Subida automática activada en este equipo" : "Subida automática desactivada");
  });
  freq.addEventListener("change", async () => { if (autoChk.checked) { await driveSetState({ mode: freq.value }); toast("Guardado"); } });
  const keep = el("input", { type: "number", class: "num-in", min: 2, max: 50, value: st.keep });
  keep.addEventListener("change", async () => { const v = Math.max(2, Math.min(50, Math.round(+keep.value || 10))); keep.value = v; await driveSetState({ keep: v }); toast("Guardado"); });
  return el("div", {},
    el("p", { class: "small", text: st.last ? `Conectado · última subida desde este equipo: ${driveWhen(st.last)}` : "Conectado · aún no has subido ninguna copia desde este equipo." }),
    el("div", { class: "row" }, btn("☁️ Subir copia ahora", () => uploadNow(), "primary"), btn("Ver copias en Drive", async () => { await openDriveList(restoreFlow); return true; })),
    el("label", { class: "opt-row" }, el("span", {}, "Subir sola al abrir la app", el("small", { class: "muted hint", text: "Desactivada por defecto. Solo si hay datos nuevos." })), autoChk),
    el("label", { class: "opt-row" }, el("span", {}, "Frecuencia"), freq),
    el("label", { class: "opt-row" }, el("span", {}, "Copias que se guardan en Drive", el("small", { class: "muted hint", text: "Las más antiguas van a la papelera de Drive" })), keep),
    el("div", { class: "row" }, btn("Probar conexión", driveTest), btn("Cambiar datos", driveConnect), btn("Cómo crear o actualizar el puente", bridgeHelp), btn("Desconectar", driveDisconnect, "danger")));
}
