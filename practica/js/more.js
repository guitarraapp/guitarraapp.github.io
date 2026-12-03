// Más: ajustes, copia de seguridad, ideas de mejora y acerca de.
import { el, toast, dialog, confirmDialog, download, fmtDate, APP_VERSION } from "./util.js";
import { kvGet, kvSet, getSettings, saveSettings, exportAll, validate, restoreAll, bump } from "./db.js";

export async function backupNow() {
  const data = await exportAll();
  const d = new Date(), name = `gimnasio-guitarra-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}.json`;
  download(new Blob([JSON.stringify(data)], { type: "application/json" }), name);
  await kvSet("backup", { last: Date.now(), changes: 0 });
  toast("Copia descargada");
}

export async function renderMore(root, { onChange }) {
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
    if (!await confirmDialog("Restaurar copia", `Copia del ${fmtDate(Date.parse(o.date) || Date.now())} con ${o.res.length} bloques anotados y ${o.ideas.length} ideas. Sustituirá los datos de esta app en este equipo (antes se descargará una copia de lo que hay ahora).`, "Restaurar")) return;
    await backupNow();
    await restoreAll(o);
    toast("Copia restaurada"); onChange?.(); renderMore(root, { onChange });
  });
  const copia = sec("s-copia", "💾 Copia de seguridad",
    el("p", { class: "small", text: bk.last ? `Última copia: ${fmtDate(bk.last)} · datos nuevos desde entonces: ${bk.changes || 0}` : "Aún no has hecho ninguna copia." }),
    el("div", { class: "row" },
      el("button", { class: "btn primary", type: "button", text: "Descargar copia (.json)", onclick: async () => { await backupNow(); renderMore(root, { onChange }); } }),
      el("button", { class: "btn", type: "button", text: "Restaurar copia…", onclick: () => file.click() }), file),
    el("p", { class: "muted small", text: "Los datos viven solo en este navegador. La copia en Drive llegará en la fase 5." }));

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

  root.append(ajustes, copia, ideas, about);
}
