// Pantalla «Tocar»: elegir ritmo, ▶/⏹, A/B con redoble, final, tempo con tap, mezcla y pedal.
import { el, $, clamp, modal, toast } from "./util.js";
import { S, current, allRhythms, findRhythm, saveSettings, tempoOf, swingOf, kitOf, DEFAULT_MIX } from "./state.js";
import { METERS, GROUPS, KITS } from "./model.js";
import { exportDialog } from "./export.js";

const E = S.engine;
let root, lights, partBtns = {}, playBtn, tempoNum, tempoRange, barInfo, nameBtn, metaTxt, swingRow, swingRange, kitSel, wake = null, raf = 0;

export function buildPlay(container) {
  root = container;
  nameBtn = el("button", { class: "rhythm-btn", onclick: chooseRhythm, title: "Elegir otro ritmo" });
  metaTxt = el("div", { class: "rhythm-meta" });
  lights = el("div", { class: "lights", "aria-hidden": "true" });
  barInfo = el("div", { class: "bar-info muted" });
  playBtn = el("button", { class: "play-btn", onclick: togglePlay, "aria-label": "Tocar o parar" }, "▶");
  const pb = (k, t, title, fn) => (partBtns[k] = el("button", { class: "part-btn", text: t, title, onclick: () => { fn(); if (!E.playing) paint(null); } }));
  const parts = el("div", { class: "parts" },
    pb("A", "A", "Variación A (si suena B, pasa a A con redoble)", () => E.change("A")),
    pb("B", "B", "Variación B (si suena A, pasa a B con redoble)", () => E.change("B")),
    pb("R", "Redoble", "Un redoble y sigue la misma variación", () => E.fill()),
    pb("F", "Final", "Termina con un golpe de plato al acabar el compás", () => E.final()));
  tempoNum = el("input", { class: "tempo-num", type: "number", min: 30, max: 300, inputmode: "numeric", "aria-label": "Tempo" });
  tempoRange = el("input", { type: "range", min: 30, max: 260, class: "tempo-range", "aria-label": "Tempo" });
  tempoNum.addEventListener("change", () => setTempo(Number(tempoNum.value)));
  tempoRange.addEventListener("input", () => setTempo(Number(tempoRange.value)));
  const tempoRow = el("div", { class: "tempo" },
    el("button", { class: "btn round", text: "−", onclick: () => setTempo(tempoOf(current()) - 1), title: "Más lento" }),
    el("div", { class: "tempo-box" }, tempoNum, el("span", { class: "muted", text: "bpm" })),
    el("button", { class: "btn round", text: "+", onclick: () => setTempo(tempoOf(current()) + 1), title: "Más rápido" }),
    el("button", { class: "btn tap", text: "Tap", onclick: tap, title: "Toca al ritmo del pulso (4 veces o más) para poner el tempo" }));

  // opciones
  swingRange = el("input", { type: "range", min: 0, max: 100 });
  swingRange.addEventListener("input", () => { const r = current(); S.set.swings[r.id] = Number(swingRange.value); E.swing = Number(swingRange.value); saveSettings(); swingRow.querySelector("output").textContent = swingRange.value + " %"; });
  swingRow = el("label", { class: "slider" }, el("span", { text: "Swing" }), swingRange, el("output"));
  const human = el("input", { type: "range", min: 0, max: 100, value: S.set.human });
  const humanOut = el("output", { text: S.set.human + " %" });
  human.addEventListener("input", () => { S.set.human = Number(human.value); E.human = S.set.human; humanOut.textContent = human.value + " %"; saveSettings(); });
  kitSel = el("select", { "aria-label": "Batería" }, KITS.map(([k, t]) => el("option", { value: k, text: t })));
  kitSel.addEventListener("change", async () => { const r = current(); S.set.kits[r.id] = kitSel.value; saveSettings(); await E.setRhythm(r, kitSel.value); toast("Batería: " + kitSel.selectedOptions[0].text); });
  const count = el("select", {}, [["0", "Sin cuenta"], ["1", "1 compás"], ["2", "2 compases"]].map(([v, t]) => el("option", { value: v, text: t, selected: String(S.set.countBars) === v })));
  count.addEventListener("change", () => { S.set.countBars = Number(count.value); E.countBars = S.set.countBars; saveSettings(); });
  const fillChk = el("input", { type: "checkbox" }); fillChk.checked = S.set.fillOnChange;
  fillChk.addEventListener("change", () => { S.set.fillOnChange = fillChk.checked; E.fillOnChange = fillChk.checked; saveSettings(); });

  const mixRows = el("div", { class: "mix" });
  const mixDefs = [...GROUPS, ["room", "Ambiente"], ["master", "Volumen general"]];
  const mixInputs = {};
  for (const [g, t] of mixDefs) {
    const inp = el("input", { type: "range", min: 0, max: g === "room" || g === "master" ? 100 : 150, value: S.set.mix[g] });
    const out = el("output", { text: S.set.mix[g] + " %" });
    inp.addEventListener("input", () => { S.set.mix[g] = Number(inp.value); out.textContent = inp.value + " %"; E.setMix(S.set.mix); saveSettings(); });
    mixInputs[g] = [inp, out];
    mixRows.append(el("label", { class: "slider" }, el("span", { text: t }), inp, out));
  }
  const resetMix = el("button", { class: "btn small", text: "Mezcla por defecto", onclick: () => {
    S.set.mix = { ...DEFAULT_MIX }; for (const [g, [i, o]] of Object.entries(mixInputs)) { i.value = S.set.mix[g]; o.textContent = S.set.mix[g] + " %"; } E.setMix(S.set.mix); saveSettings();
  } });

  container.append(
    el("section", { class: "card now" }, nameBtn, metaTxt, lights, barInfo, el("div", { class: "play-row" }, playBtn), parts),
    el("section", { class: "card" }, el("h3", { text: "Tempo" }), tempoRow, tempoRange),
    el("details", { class: "card", open: true }, el("summary", { text: "Sonido" }),
      el("label", { class: "row" }, el("span", { text: "Batería" }), kitSel),
      swingRow,
      el("label", { class: "slider" }, el("span", { text: "Toque humano" }), human, humanOut),
      el("label", { class: "row" }, el("span", { text: "Cuenta de entrada" }), count),
      el("label", { class: "row check" }, fillChk, el("span", { text: "Redoble al cambiar de A a B" }))),
    el("details", { class: "card" }, el("summary", { text: "Mezcla" }), mixRows, resetMix),
    el("div", { class: "row center" }, el("button", { class: "btn small", text: "⬇ Exportar audio (MP3 o WAV)", title: "Para mezclar con tu guitarra en el ordenador", onclick: () => {
      const r = current();
      exportDialog({ kind: "rhythm", title: r.name, tempo: tempoOf(r), mix: S.set.mix,
        buildPlan: ({ part, bars, final, count }) => ({ r, kit: kitOf(r), tempo: tempoOf(r), swing: swingOf(r), human: S.set.human, part, bars, final, count }) });
    } })),
    el("p", { class: "muted small pedal-hint", text: "Teclado y pedal: Espacio ▶/⏹ · → cambiar A/B · ↑ redoble · ↓ final. Para tu pedal Bluetooth, asígnalo en Más → Ajustes." }));

  E.human = S.set.human; E.countBars = S.set.countBars; E.fillOnChange = S.set.fillOnChange; E.setMix(S.set.mix);
  E.onStop = S.tocarOnStop = () => { playBtn.textContent = "▶"; playBtn.classList.remove("on"); releaseWake(); paint(null); };
  document.addEventListener("keydown", onKey);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && E.playing) grabWake(); });
  showRhythm();
}

export function showRhythm() {
  const r = current();
  nameBtn.innerHTML = ""; nameBtn.append(el("span", { class: "rname", text: r.name }), el("span", { class: "chev", text: "▾" }));
  const m = METERS[r.ts];
  metaTxt.textContent = `${r.user ? "Mis ritmos" : r.cat} · ${m.label}${r.bars > 1 ? ` · ${r.bars} compases` : ""}${r.desc ? " · " + r.desc : ""}`;
  lights.innerHTML = "";
  for (let i = 0; i < m.beats; i++) lights.append(el("span", { class: "light" + (i === 0 ? " one" : "") }));
  const t = tempoOf(r); tempoNum.value = t; tempoRange.value = t; E.tempo = t;
  const sw = swingOf(r); E.swing = sw; swingRange.value = sw; swingRow.querySelector("output").textContent = sw + " %";
  swingRow.hidden = m.sub !== 4;
  kitSel.value = kitOf(r);
  partBtns.B.disabled = false;
  E.setRhythm(r, kitOf(r)).catch(() => {});
  paint(null);
}
function setTempo(v) {
  v = clamp(Math.round(v) || 100, 30, 300);
  const r = current(); S.set.tempos[r.id] = v; E.tempo = v;
  tempoNum.value = v; tempoRange.value = Math.min(260, v); saveSettings();
}
let taps = [];
function tap() {
  const t = performance.now();
  taps = taps.filter(x => t - x < 2500); taps.push(t);
  if (taps.length >= 3) {
    const d = (taps[taps.length - 1] - taps[0]) / (taps.length - 1);
    setTempo(60000 / d); // en 6/8 y 12/8 el pulso es la negra con puntillo
  }
}
export async function togglePlay() {
  if (E.playing) { E.stop(); return; }
  try {
    E.part = E.part === "B" ? "B" : "A";
    await E.start({ part: E.part });
    playBtn.textContent = "⏹"; playBtn.classList.add("on");
    grabWake(); loop();
  } catch (e) { console.error(e); toast("No se pudo arrancar el sonido: " + e.message, 5000); }
}
async function grabWake() { try { wake = await navigator.wakeLock?.request("screen"); } catch { wake = null; } }
function releaseWake() { try { wake?.release(); } catch { /* nada */ } wake = null; }

function loop() {
  cancelAnimationFrame(raf);
  const f = () => { const q = E.now(); if (q) paint(q); if (E.playing || E.queue.length) raf = requestAnimationFrame(f); };
  raf = requestAnimationFrame(f);
}
function paint(q) {
  const ls = [...lights.children];
  ls.forEach((l, i) => { l.classList.toggle("on", Boolean(q) && q.beat === i); l.classList.toggle("count", Boolean(q?.counting)); });
  for (const [k, b] of Object.entries(partBtns)) b.classList.remove("on", "pending");
  if (!q) { barInfo.textContent = E.playing ? "" : "Pulsa ▶ (o la barra espaciadora)"; partBtns[E.part === "B" ? "B" : "A"].classList.add("on"); return; }
  if (q.counting) { barInfo.textContent = "Cuenta de entrada…"; partBtns[q.part].classList.add("on"); return; }
  if (q.mode === "fill") { partBtns.R.classList.add("on"); if (q.fillTo) partBtns[q.fillTo].classList.add("pending"); }
  else if (q.mode === "final") partBtns.F.classList.add("on");
  else partBtns[q.part]?.classList.add("on");
  if (E.pending?.kind === "switch" || E.pending?.kind === "fill") partBtns[E.pending.to]?.classList.add("pending");
  if (E.pending?.kind === "final") partBtns.F.classList.add("pending");
  barInfo.textContent = q.mode === "fill" ? "Redoble" : q.mode === "final" ? "Final" : `Compás ${q.bar + 1}`;
}

/* ---------- elegir ritmo ---------- */
function chooseRhythm() {
  const search = el("input", { type: "search", placeholder: "Buscar ritmo…", "aria-label": "Buscar" });
  const list = el("div", { class: "rlist" });
  let resolveSel;
  const render = () => {
    const q = search.value.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    list.innerHTML = "";
    const groups = new Map();
    for (const r of allRhythms()) {
      const hay = (r.name + " " + r.cat).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      if (q && !hay.includes(q)) continue;
      const g = r.user ? "Mis ritmos" : r.cat;
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(r);
    }
    if (!groups.size) list.append(el("p", { class: "muted", text: "No hay ningún ritmo con ese nombre." }));
    for (const [g, rs] of groups) {
      list.append(el("h4", { text: g }));
      for (const r of rs) list.append(el("button", { class: "ritem" + (r.id === S.set.cur ? " on" : ""), onclick: () => resolveSel(r.id) },
        el("span", { class: "rn", text: r.name }), el("span", { class: "muted small", text: `${r.ts} · ${tempoOf(r)} bpm` })));
    }
  };
  search.addEventListener("input", render);
  render();
  const p = modal({ title: "Elegir ritmo", body: el("div", {}, search, list), buttons: [{ text: "Cerrar", value: null }], wide: true });
  const picked = new Promise(res => { resolveSel = (id) => { document.querySelector(".modal-bg")?.remove(); res(id); }; });
  setTimeout(() => search.focus(), 50);
  Promise.race([p, picked]).then(id => { if (id) selectRhythm(id); });
}
export async function selectRhythm(id) {
  const was = E.playing;
  if (was) E.stop();
  S.set.cur = id; saveSettings();
  E.part = "A";
  showRhythm();
  if (was) setTimeout(() => togglePlay(), 60);
}

/* ---------- teclado y pedal ---------- */
function onKey(e) {
  if (document.querySelector(".modal-bg") || !root.offsetParent) return;
  if (e.target instanceof HTMLElement && ["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName) && e.target.type !== "range" && e.target.type !== "checkbox") return;
  const k = e.key, keys = S.set.keys;
  let used = true;
  if (keys.play.includes(k) || k === " " || k === "MediaPlayPause") togglePlay();
  else if (keys.change.includes(k) || k === "ArrowRight") E.playing ? E.change(E.part === "A" ? "B" : "A") : (E.part = E.part === "A" ? "B" : "A", paint(null));
  else if (k === "ArrowUp") E.fill();
  else if (k === "ArrowDown") E.final();
  else used = false;
  if (used) e.preventDefault();
}
export const ACTIONS = [["play", "▶/⏹ Tocar o parar"], ["change", "Cambiar A ↔ B"]];
