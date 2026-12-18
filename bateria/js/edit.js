// Pantalla «Crear»: rejilla de golpes por instrumento para hacer y guardar tus ritmos.
import { el, $, clone, toast, confirmBox, promptBox, modal } from "./util.js";
import { S, current, findRhythm, saveRhythm, deleteRhythm, saveSettings, allRhythms } from "./state.js";
import { METERS, INSTR, INSTR_BY, ORDER, PARTS, KITS, stepsPerBar, partLen, sanitizeRhythm, ensureParts, newId } from "./model.js";
import { selectRhythm } from "./play.js";

const E = S.engine;
const NEXT = { ".": "x", x: "X", X: "o", o: "." };
const SHOW_ORDER = ["crash", "splash", "china", "ride", "campana", "charlesab", "charles", "charlespie", "toma", "tomm", "tomg", "caja", "aro", "palmada", "bombo", ...ORDER.filter(id => INSTR_BY[id].src === "perc")]; // platos arriba, bombo abajo
const SHORT = { charlesab: "Ch. abierto", charlespie: "Ch. pie", charles: "Charles", campana: "Campana", toma: "Tom 1", tomm: "Tom 2", tomg: "Tom base", aro: "Aro", palmada: "Palmas", bongoa: "Bongó ag.", bongog: "Bongó gr.", congaa: "Conga ab.", congam: "Conga ap.", congag: "Conga gr." };
const DEFAULT_ROWS = ["crash", "ride", "charlesab", "charles", "charlespie", "caja", "aro", "toma", "tomm", "tomg", "bombo"];
let dataOpen = false;
let root, r = null, part = "A", undo = [], saveT = 0, gridWrap, head, raf = 0, showAll = false, extraRows = new Set();

export function buildEdit(container) {
  root = container;
  container.append(head = el("div"), gridWrap = el("div", { class: "grid-wrap" }));
  document.addEventListener("keydown", e => {
    if (!root.offsetParent || document.querySelector(".modal-bg")) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); doUndo(); }
  });
}
// Al entrar en la pestaña: si el ritmo de Tocar es tuyo, se edita ese
export function enterEdit() {
  const c = current();
  if (!r || (c.user && c.id !== r.id)) r = c.user ? clone(c) : null;
  if (r && !findRhythm(r.id)) r = null;
  render();
}

function render() {
  head.innerHTML = ""; gridWrap.innerHTML = "";
  const mine = S.mine.slice().sort((a, b) => a.name.localeCompare(b.name, "es"));
  const pick = el("select", { "aria-label": "Ritmo que editas" },
    el("option", { value: "", text: mine.length ? "— Elige uno de tus ritmos —" : "— Aún no tienes ritmos propios —" }),
    mine.map(x => el("option", { value: x.id, text: x.name, selected: r?.id === x.id })));
  pick.addEventListener("change", () => { stopTest(); r = pick.value ? clone(findRhythm(pick.value)) : null; undo = []; render(); });
  const c = current();
  const menu = (items) => { // menú «⋯» pequeño
    const d = el("details", { class: "menu" }, el("summary", { class: "btn small", text: "⋯", title: "Más opciones" }),
      el("div", { class: "menu-pop" }, items.filter(Boolean).map(([t, fn, cls]) => el("button", { class: "btn small " + (cls || ""), text: t, onclick: () => { d.open = false; fn(); } }))));
    return d;
  };
  head.append(el("section", { class: "card compact" },
    el("div", { class: "row" }, pick,
      el("button", { class: "btn small", text: "＋", onclick: newRhythm, title: "Ritmo nuevo" }),
      el("button", { class: "btn small", text: "⧉", onclick: copyStyle, title: "Copiar un estilo (de fábrica o tuyo) para editarlo" }),
      r ? menu([["▶ Usar en Tocar", () => { stopTest(); selectRhythm(r.id); document.querySelector('[data-tab="play"]').click(); }], ["⧉ Duplicar", duplicate], ["🗑 Borrar ritmo", remove, "danger"]]) : null),
    !c.user && !r ? el("p", { class: "muted small" }, "Los estilos de fábrica no se cambian: ", el("button", { class: "link", text: `copia «${c.name}» para editarlo`, onclick: () => copyFrom(c) }), ".") : null));
  if (!r) { gridWrap.append(el("p", { class: "muted empty", text: "Crea un ritmo nuevo (＋) o copia un estilo (⧉) para empezar. Los cambios se guardan solos." })); return; }

  // datos del ritmo (plegados para dejar sitio a la rejilla)
  const name = el("input", { type: "text", value: r.name, maxlength: 60, "aria-label": "Nombre" });
  name.addEventListener("change", () => change(() => { r.name = name.value.trim() || "Mi ritmo"; }, true));
  const ts = el("select", {}, Object.keys(METERS).map(k => el("option", { value: k, text: k, selected: r.ts === k })));
  ts.addEventListener("change", () => setMeter(ts.value, r.bars, ts));
  const bars = el("select", {}, [1, 2, 4].map(n => el("option", { value: n, text: n === 1 ? "1 compás" : `${n} compases`, selected: r.bars === n })));
  bars.addEventListener("change", () => setMeter(r.ts, Number(bars.value), bars));
  const tempo = el("input", { type: "number", min: 30, max: 300, value: r.tempo, style: { width: "70px" } });
  tempo.addEventListener("change", () => change(() => { r.tempo = Math.min(300, Math.max(30, Number(tempo.value) || 100)); E.tempo = r.tempo; }));
  const swm = el("select", {}, [["0", "Sin swing"], ["8", "Swing de corcheas"], ["16", "Swing de semicorcheas"]].map(([v, t]) => el("option", { value: v, text: t, selected: r.swMode === v })));
  swm.addEventListener("change", () => change(() => { r.swMode = swm.value; if (r.swMode !== "0" && !r.swing) r.swing = 60; }, true));
  const sw = el("input", { type: "range", min: 0, max: 100, value: r.swing, style: { width: "110px" } });
  sw.addEventListener("change", () => change(() => { r.swing = Number(sw.value); E.swing = r.swing; }));
  const kit = el("select", {}, KITS.map(([k, t]) => el("option", { value: k, text: t, selected: r.kit === k })));
  kit.addEventListener("change", () => change(() => { r.kit = kit.value; }, true));
  const sub = METERS[r.ts].sub;
  const det = el("details", { class: "card compact", open: dataOpen }, el("summary", { text: `${r.name} · ${r.ts}${r.bars > 1 ? " · " + r.bars + " compases" : ""} · ${r.tempo} bpm · ${KITS.find(([k]) => k === r.kit)?.[1] || ""}` }),
    el("div", { class: "row wrap" },
      el("label", { class: "fld grow" }, el("span", { text: "Nombre" }), name),
      el("label", { class: "fld" }, el("span", { text: "Compás" }), ts),
      el("label", { class: "fld" }, el("span", { text: "Largo de A y B" }), bars),
      el("label", { class: "fld" }, el("span", { text: "Tempo" }), tempo),
      el("label", { class: "fld" }, el("span", { text: "Batería" }), kit),
      sub === 4 ? el("label", { class: "fld" }, el("span", { text: "Swing" }), el("div", { class: "row" }, swm, r.swMode !== "0" ? sw : null)) : null));
  det.addEventListener("toggle", () => { dataOpen = det.open; });
  head.append(det);

  // partes y herramientas en una sola línea
  const tabs = el("div", { class: "tabs", role: "tablist" }, PARTS.map(([p, t]) => el("button", { class: "tab" + (p === part ? " on" : ""), role: "tab", text: p === "R" ? "Redoble" : t, onclick: () => { part = p; stopTest(); render(); } })));
  const testBtn = el("button", { class: "btn small primary test-btn", text: E.playing && E.loopPart ? "⏹" : "▶", onclick: () => toggleTest(testBtn), title: "Probar: suena esta parte en bucle" });
  const tools = el("div", { class: "row tools" }, tabs, testBtn,
    el("button", { class: "btn small", text: "↶", title: "Deshacer (Ctrl+Z)", disabled: !undo.length, onclick: doUndo }),
    menu([
      part === "A" || part === "B" ? [part === "A" ? "Copiar A → B" : "Copiar B → A", () => copyPart(part, part === "A" ? "B" : "A")] : null,
      ["Vaciar esta parte", clearPart],
      [showAll ? "Ver solo los instrumentos usados" : "Ver todos los instrumentos", () => { showAll = !showAll; render(); }],
    ]));
  gridWrap.append(tools, grid(), el("p", { class: "muted small legend" },
    el("b", { class: "cell-demo x" }), " normal → ", el("b", { class: "cell-demo X" }), " fuerte → ", el("b", { class: "cell-demo o" }), " flojo → vacía · toca el nombre para oírlo",
    part === "R" ? " · el redoble suena al cambiar de A a B y acaba con un plato" : part === "F" ? " · el final suena una vez y para" : ""));
}

function rowsFor() {
  const P = r.parts[part] || {};
  const used = new Set(PARTS.flatMap(([p]) => Object.entries(r.parts[p] || {}).filter(([, t]) => /[oxX]/.test(t)).map(([k]) => k)));
  const base = showAll ? SHOW_ORDER : SHOW_ORDER.filter(id => used.has(id) || extraRows.has(id) || (!used.size && DEFAULT_ROWS.includes(id)) || P[id] !== undefined && /[oxX]/.test(P[id]));
  return base;
}
function grid() {
  const n = partLen(r, part), { beats, sub } = METERS[r.ts], per = stepsPerBar(r.ts);
  const P = r.parts[part] ||= {};
  const tbl = el("div", { class: "grid", style: { gridTemplateColumns: `minmax(var(--nw,74px),auto) repeat(${n}, minmax(var(--cw,22px),1fr))` } });
  tbl.append(el("div", { class: "gh" }));
  for (let i = 0; i < n; i++) {
    const inBar = i % per, isBeat = inBar % sub === 0;
    tbl.append(el("div", { class: "gh" + (isBeat ? " beat" : "") + (inBar === 0 ? " bar" : ""), text: isBeat ? String(inBar / sub + 1) : "" }));
  }
  for (const id of rowsFor()) {
    const t = P[id] || ".".repeat(n);
    tbl.append(el("button", { class: "gname", text: SHORT[id] || INSTR_BY[id].name, title: INSTR_BY[id].name + " (tócalo para oírlo)", onclick: () => E.audition(id).catch(() => {}) }));
    for (let i = 0; i < n; i++) {
      const c = t[i] || ".", inBar = i % per;
      const b = el("button", { class: `cell ${c === "." ? "" : c}${inBar % sub === 0 ? " beat" : ""}${inBar === 0 ? " bar" : ""}`, "aria-label": `${INSTR_BY[id].name}, paso ${i + 1}`, dataset: { i } });
      b.addEventListener("click", () => {
        const cur = (r.parts[part][id] || ".".repeat(n))[i] || ".";
        const nx = NEXT[cur];
        change(() => { const s = (r.parts[part][id] || ".".repeat(n)).split(""); s[i] = nx; r.parts[part][id] = s.join(""); });
        b.className = `cell ${nx === "." ? "" : nx}${inBar % sub === 0 ? " beat" : ""}${inBar === 0 ? " bar" : ""}`;
        if (nx !== "." && !E.playing) E.audition(id, { o: 0.42, x: 0.74, X: 1 }[nx]).catch(() => {});
      });
      tbl.append(b);
    }
  }
  // añadir instrumento
  const add = el("select", { class: "add-row" }, el("option", { value: "", text: "＋ Instrumento…" }),
    INSTR.filter(i => !rowsFor().includes(i.id)).map(i => el("option", { value: i.id, text: i.name })));
  add.addEventListener("change", () => { if (add.value) { extraRows.add(add.value); render(); } });
  return el("div", { class: "grid-scroll" }, tbl, add);
}

/* ---------- cambios y guardado ---------- */
function change(fn, rerender = false) {
  undo.push(JSON.stringify(r)); if (undo.length > 100) undo.shift();
  fn();
  queueSave();
  if (rerender) render(); else { const u = root.querySelector('.tools [title^="Deshacer"]'); if (u) u.disabled = false; }
  if (E.playing && E.r?.id === r.id) E.r = ensureParts(sanitizeRhythm(clone(r))); // al probar, se oye el cambio
}
function queueSave() {
  clearTimeout(saveT);
  saveT = setTimeout(async () => { try { const c = await saveRhythm(r); if (S.set.cur === c.id) S.engine.r = S.engine.playing ? S.engine.r : c; } catch (e) { toast("No se pudo guardar: " + e.message, 5000); } }, 500);
}
function doUndo() { const s = undo.pop(); if (!s) return; r = JSON.parse(s); queueSave(); render(); }
function setMeter(ts, bars, ctl) {
  const lose = PARTS.some(([p]) => Object.values(r.parts[p] || {}).some(t => /[oxX]/.test(t.slice((p === "R" || p === "F" ? 1 : bars) * stepsPerBar(ts)))));
  const go = () => change(() => { r.ts = ts; r.bars = bars; const s = sanitizeRhythm(r); r.parts = s.parts; }, true);
  if (lose) confirmBox("Cambiar el compás", "Al acortar se perderán los golpes que no quepan. ¿Seguimos? (↶ lo deshace)", "Cambiar").then(ok => ok ? go() : render());
  else go();
}
function copyPart(from, to) { change(() => { r.parts[to] = clone(r.parts[from]); }, true); toast(`${from} copiada en ${to}`); }
function clearPart() { change(() => { r.parts[part] = {}; }, true); }

async function newRhythm() {
  const name = await promptBox("Ritmo nuevo", "Nombre", "Mi ritmo"); if (!name) return;
  const z = ".".repeat(16);
  r = ensureParts(sanitizeRhythm({ id: newId(), name, ts: "4/4", bars: 1, tempo: 100, kit: "estandar", parts: { A: { charles: "x.x.x.x.x.x.x.x.", caja: "....X.......X...", bombo: "X.......X......." , crash: z } } }));
  undo = []; part = "A"; dataOpen = true;
  await saveRhythm(r); render();
}
async function copyFrom(src) {
  const c = clone(src);
  c.id = newId(); c.name = src.user ? `${src.name} (copia)` : `${src.name} (mío)`; c.user = 1; c.cat = "Mis ritmos";
  r = await saveRhythm(c); r = clone(r); undo = []; part = "A";
  render(); toast(`Copia creada: «${r.name}». Ya puedes cambiarla.`);
}
async function copyStyle() {
  const list = el("div", { class: "rlist" });
  let done;
  const p = new Promise(res => { done = res; });
  const groups = new Map();
  for (const x of allRhythms()) { const g = x.user ? "Mis ritmos" : x.cat; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(x); }
  for (const [g, rs] of groups) { list.append(el("h4", { text: g })); for (const x of rs) list.append(el("button", { class: "ritem", onclick: () => { document.querySelector(".modal-bg")?.remove(); done(x); } }, el("span", { class: "rn", text: x.name }), el("span", { class: "muted small", text: x.ts }))); }
  const m = modal({ title: "¿De qué ritmo partes?", body: list, wide: true });
  const x = await Promise.race([p, m]);
  if (x) copyFrom(x);
}
async function duplicate() { await copyFrom(r); }
async function remove() {
  if (!await confirmBox("Borrar ritmo", `¿Borrar «${r.name}»? No se puede deshacer (salvo desde una copia de seguridad).`, "Borrar", true)) return;
  stopTest(); await deleteRhythm(r.id); r = null; render(); toast("Ritmo borrado");
}

/* ---------- probar ---------- */
async function toggleTest(btn) {
  if (E.playing && E.loopPart) { stopTest(); return; }
  if (E.playing) E.stop(); // si sonaba en Tocar, se para
  const c = ensureParts(sanitizeRhythm(clone(r)));
  E.tempo = c.tempo; E.swing = c.swing;
  await E.setRhythm(c, c.kit);
  await E.start({ loopPart: part });
  btn.textContent = "⏹";
  cancelAnimationFrame(raf);
  const f = () => {
    const q = E.now();
    if (q) root.querySelectorAll(".cell.now").forEach(x => x.classList.remove("now"));
    if (q) { const off = (part === "A" || part === "B") ? (q.bar % r.bars) * stepsPerBar(r.ts) + q.step : q.step; root.querySelectorAll(`.cell[data-i="${off}"]`).forEach(x => x.classList.add("now")); }
    if (E.playing) raf = requestAnimationFrame(f); else root.querySelectorAll(".cell.now").forEach(x => x.classList.remove("now"));
  };
  raf = requestAnimationFrame(f);
}
export function stopTest() {
  if (E.playing && E.loopPart) E.stop();
  const b = root?.querySelector(".test-btn"); if (b) b.textContent = "▶";
  // vuelve a cargar el ritmo de Tocar
  const c = current(); E.setRhythm(c, S.set.kits[c.id] ?? c.kit).catch(() => {}); E.tempo = S.set.tempos[c.id] ?? c.tempo; E.swing = S.set.swings[c.id] ?? c.swing;
}
