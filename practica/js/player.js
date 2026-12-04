// Pantalla de un ejercicio: opciones, tablatura con cursor, metrónomo, bloques y «tempo limpio».
import { openHelp } from "./helpzones.js";
import { el, $, toast, clamp, dialog, keepAwake } from "./util.js";
import { kvGet, kvSet, add, all, bump, getSettings } from "./db.js";
import { byId, midiOf } from "./exercises.js";
import { renderLap, renderChordLap } from "./render.js";
import { Clock, audioCtx } from "./audio.js";
import { routineBar } from "./routine.js";

const RH = { im: ["i", "m"], ma: ["m", "a"], mi: ["m", "i"], p: ["p"] };

export async function openExercise(root, id, { onBack, routine = null }) {
  const ex = byId(id);
  const S = await getSettings();
  const allParams = await kvGet("params", {});
  const p = { ...ex.def, ...(allParams[id] || {}) };
  const syncNpb = () => { if (ex.npbOf) p.npb = String(ex.npbOf(p)); };
  syncNpb();
  const tempos = await kvGet("tempos", {});
  let bpm = tempos[ex.key(p)] || 60;
  let laps = p.laps ?? S.laps;
  let ladder = false, ladTop = 0, ro = null, clock = null, playing = false, lapCache = new Map(), view = null, curLap = -1, playStart = 0, streakOk = 0, streakBad = 0;

  const saveParams = async () => { allParams[id] = { ...p, laps }; await kvSet("params", allParams); };
  const lapEvents = (lap) => {
    if (!lapCache.has(lap)) { let ev = ex.gen(p, lap); const n = +p.npb; while (ev.length % n) ev.push({ rest: true }); lapCache.set(lap, ev); }
    return lapCache.get(lap);
  };
  const rhLabels = (ev) => {
    const seq = S.guitar === "electrica" ? ["↓", "↑"] : RH[S.rhClassic] || RH.im;
    let k = 0; return ev.map(e => (e.rest || e.tech) ? null : e.rh !== undefined ? e.rh : seq[k++ % seq.length]);
  };

  // ---- interfaz ----
  const bestBox = el("div", { class: "best" });
  const lapTitle = el("div", { class: "lap-title" });
  const status = el("div", { class: "status", "aria-live": "polite" });
  const tabBox = el("div", { class: "tab-box" });
  const bpmOut = el("button", { class: "bpm", type: "button", title: "Escribir el tempo" });
  const playBtn = el("button", { class: "btn play", type: "button" });
  const lapsSel = el("select", { "aria-label": "Vueltas por bloque" }, ...[[1, "1 vuelta"], [2, "2 vueltas"], [4, "4 vueltas"], [8, "8 vueltas"], [0, "Sin parar"]].map(([v, t]) => el("option", { value: v, text: t, selected: +laps === v })));
  lapsSel.addEventListener("change", () => { laps = +lapsSel.value; saveParams(); });

  const setBpm = (v) => { bpm = clamp(Math.round(v), 20, 300); bpmOut.innerHTML = `♩ <b>${bpm}</b>`; tempos[ex.key(p)] = bpm; kvSet("tempos", tempos); showBest(); };
  const minus = el("button", { class: "btn round", type: "button", text: "−", "aria-label": "Más lento", onclick: () => { setBpm(bpm - 2); if (playing) restart(); } });
  const plus = el("button", { class: "btn round", type: "button", text: "+", "aria-label": "Más rápido", onclick: () => { setBpm(bpm + 2); if (playing) restart(); } });
  bpmOut.addEventListener("click", async () => {
    const inp = el("input", { type: "number", min: 20, max: 300, value: bpm, inputmode: "numeric", class: "big-num" });
    setTimeout(() => inp.select(), 50);
    const v = await dialog({ title: "Tempo (pulsos por minuto)", body: inp, buttons: [{ label: "Cancelar", value: null }, { label: "Aceptar", value: "ok", primary: true }] });
    if (v && +inp.value) { setBpm(+inp.value); if (playing) restart(); }
  });

  async function showBest() {
    const k = ex.key(p), res = (await all("res")).filter(r => r.key === k);
    const ok = res.filter(r => r.ok), best = ok.reduce((a, r) => Math.max(a, r.bpm), 0);
    const nps = best ? (best * +p.npb / 60).toFixed(1).replace(".", ",") : "";
    bestBox.innerHTML = best ? `Tu mejor tempo limpio: <b>♩ ${best}</b> <span class="muted">(${nps} notas/s)</span>` : `<span class="muted">Aún no hay tempo limpio con estas opciones.</span>`;
  }

  function draw(lap = 0) {
    const ev = lapEvents(lap);
    view = ex.view === "chords"
      ? renderChordLap(tabBox, ev, ex.chordsOf(p, lap), { npb: +p.npb, small: tabBox.clientWidth < 420 })
      : renderLap(tabBox, ev, rhLabels(ev), { npb: +p.npb, staff: S.staff, fingers: S.fingers, width: tabBox.clientWidth - 4 });
    lapTitle.textContent = ex.title?.(p, lap) || "";
  }

  // ---- opciones ----
  const optsBox = el("div", { class: "opts" });
  function buildOpts() {
    optsBox.innerHTML = "";
    for (const d of ex.params) {
      let ctl;
      if (d.t === "strings") {
        ctl = el("div", { class: "chips" }, ...[6, 5, 4, 3, 2, 1].map(s => el("button", {
          class: "chip" + (p.strings.includes(s) ? " sel" : ""), type: "button", text: String(s), "aria-pressed": p.strings.includes(s) ? "true" : "false",
          onclick: () => { const i = p.strings.indexOf(s); if (i >= 0) { if (p.strings.length > 1) p.strings.splice(i, 1); } else p.strings.push(s); changed(); buildOpts(); },
        })));
      } else if (d.t === "select") {
        ctl = el("select", { onchange: (e) => { p[d.k] = e.target.value; changed(); if (ex.params.some(x => x.show)) buildOpts(); } }, ...d.opts.map(([v, t]) => el("option", { value: v, text: t, selected: String(p[d.k]) === String(v) })));
      } else if (d.t === "number") {
        const out = el("span", { class: "num", text: String(p[d.k]) });
        const step = (k) => { p[d.k] = clamp(+p[d.k] + k, d.min, d.max); out.textContent = p[d.k]; changed(); };
        ctl = el("div", { class: "stepper" }, el("button", { class: "btn small", type: "button", text: "−", onclick: () => step(-1) }), out, el("button", { class: "btn small", type: "button", text: "+", onclick: () => step(1) }));
      } else if (d.t === "text") {
        if (d.show && !d.show(p)) continue;
        ctl = el("input", { type: "text", value: p[d.k] || "", placeholder: d.placeholder || "", class: "txt-in", onchange: (e) => { p[d.k] = e.target.value; changed(); } });
      } else if (d.t === "toggle") {
        ctl = el("input", { type: "checkbox", class: "switch", checked: !!p[d.k], onchange: (e) => { p[d.k] = e.target.checked; changed(); } });
      }
      optsBox.append(el("label", { class: "opt-row" }, el("span", { text: d.label }), ctl));
    }
    // Escalera de tempo (todos los ejercicios)
    p.ladStep ??= 4; p.ladEvery ??= 2; p.ladMax ??= 120;
    const numSel = (k, vals, suf) => el("select", { onchange: (e) => { p[k] = +e.target.value; saveParams(); } }, ...vals.map(v => el("option", { value: v, text: `${v}${suf}`, selected: +p[k] === v })));
    const ladBox = el("div", { class: "ladder", hidden: !p.ladOn },
      el("label", { class: "opt-row" }, el("span", { text: "Sube" }), numSel("ladStep", [2, 4, 5, 8, 10], " bpm")),
      el("label", { class: "opt-row" }, el("span", { text: "Cada" }), numSel("ladEvery", [1, 2, 3, 4, 6, 8], " vueltas")),
      el("label", { class: "opt-row" }, el("span", { text: "Hasta" }), numSel("ladMax", [60, 72, 80, 90, 100, 110, 120, 132, 144, 160, 180, 200, 240], " bpm")));
    optsBox.append(el("h4", { text: "Escalera de tempo" }),
      el("label", { class: "opt-row" }, el("span", {}, "Subir el tempo sin parar", el("small", { class: "muted hint", text: "Empieza en el tempo de abajo y sube solo; al parar te pregunta hasta dónde salió limpio" })),
        el("input", { type: "checkbox", class: "switch", checked: !!p.ladOn, onchange: (e) => { p.ladOn = e.target.checked; ladBox.hidden = !p.ladOn; saveParams(); } })),
      ladBox);
  }
  function changed() {
    syncNpb();
    lapCache = new Map();
    const t = tempos[ex.key(p)]; if (t) setBpm(t); else showBest();
    saveParams();
    if (playing) restart(); else draw(0);
  }

  // ---- reproducción ----
  function start() {
    audioCtx();
    lapCache = new Map(); curLap = -1;
    draw(0);
    playing = true; playBtn.textContent = "■ Parar"; playBtn.classList.add("on");
    window.__gmAwake = true; keepAwake(true);
    if (!playStart) playStart = Date.now();
    const ev0 = lapEvents(0);
    ladder = !!p.ladOn; ladTop = bpm;
    clock = new Clock({
      bpm, npb: +p.npb, lapSlots: ev0.length, beatsPerBar: 4, countInBars: S.countIn, laps: ladder ? 0 : laps,
      sound: S.clickSound, vol: S.vol, subClick: S.subClick, guide: S.guide,
      notes: (lap) => lapEvents(lap).map(e => e.rest ? null : e.midis ? { midis: e.midis, soft: e.strum === "↑" } : { midis: [e, ...(e.extra || [])].map(n => midiOf(n.s, n.f)), soft: !!e.tech || !!e.pm }),
      bpmFor: ladder ? (lap) => Math.min(Math.max(p.ladMax, bpm), bpm + Math.floor(lap / p.ladEvery) * p.ladStep) : null,
      onCount: (b, of) => { status.innerHTML = `<span class="count">${"●".repeat(b)}${"○".repeat(of - b)}</span> Entrada`; },
      onLap: (lap, b) => {
        curLap = lap;
        if (lap > 0) draw(lap);
        if (ladder) { ladTop = b; status.textContent = `Vuelta ${lap + 1} · escalera ♩ ${b}${b >= p.ladMax ? " (tope)" : ""}`; }
        else status.textContent = laps ? `Vuelta ${lap + 1} de ${laps}` : `Vuelta ${lap + 1}`;
      },
      onSlot: (lap, s) => {
        view?.setCursor(s);
        if (s % +p.npb === 0) { const sy = view?.sysOf(s) ?? 0; const top = view.sysTop(sy); if (Math.abs(tabBox.scrollTop - top) > 4 && (s === 0 || view.sysOf(s - 1) !== sy)) tabBox.scrollTo({ top, behavior: "smooth" }); }
      },
      onEnd: () => { stopPlay(false); evaluate(); },
    });
    clock.start();
  }
  function restart() { clock?.stop(); start(); }
  function stopPlay(manual = true) {
    clock?.stop(); clock = null; playing = false;
    playBtn.textContent = "▶ Empezar"; playBtn.classList.remove("on");
    view?.clear(); window.__gmAwake = false; keepAwake(false);
    if (manual) status.textContent = "";
  }
  playBtn.addEventListener("click", () => { if (playing) { const wasLadder = ladder && ladTop > bpm; stopPlay(); if (wasLadder) ladderAsk(); } else start(); });
  // Escalera: al parar, se pregunta hasta qué tempo salió limpio
  async function ladderAsk() {
    const steps = []; for (let b = bpm; b <= ladTop; b += p.ladStep) steps.push(b);
    const opts = steps.slice(-6).reverse().map(b => ({ label: `♩ ${b}`, value: b }));
    const v = await dialog({ title: "¿Hasta qué tempo te ha salido limpio?", body: el("p", { class: "small", text: "Se anota como bloque limpio a ese tempo. Si ninguno, «No anotar»." }), buttons: [{ label: "No anotar", value: null }, ...opts.map((o, i) => ({ ...o, primary: i === 0 }))] });
    if (v) { await add("res", { key: ex.key(p), ex: id, bpm: v, npb: +p.npb, ok: true, d: Date.now() }); await bump(); toast(`Anotado: limpio a ♩ ${v}`); showBest(); }
  }

  // ---- evaluación del bloque ----
  const evalBox = el("div", { class: "eval", hidden: true });
  function evaluate() {
    status.textContent = "";
    evalBox.hidden = false; evalBox.innerHTML = "";
    const answer = async (ok) => {
      evalBox.hidden = true;
      if (ok != null) {
        await add("res", { key: ex.key(p), ex: id, bpm, npb: +p.npb, ok, d: Date.now() }); await bump();
        if (ok) { streakOk++; streakBad = 0; } else { streakBad++; streakOk = 0; }
        if (ok && streakOk >= S.upAfter) {
          streakOk = 0;
          if (S.autoUp) { setBpm(bpm + S.upStep); toast(`¡${S.upAfter} bloques limpios! Subimos a ♩ ${bpm}`); }
          else if (await dialog({ title: "¡Te sale limpio!", body: el("p", { text: `Llevas ${S.upAfter} bloques limpios a ♩ ${bpm}. ¿Subimos a ♩ ${bpm + S.upStep}?` }), buttons: [{ label: "Seguir así", value: false }, { label: "Subir", value: true, primary: true }] })) setBpm(bpm + S.upStep);
        } else if (!ok && streakBad >= 2) { streakBad = 0; toast(`Si cuesta, baja un poco (♩ ${Math.max(20, bpm - S.upStep)}): limpio es lo que cuenta.`, 4000); }
        showBest();
      }
      start();
    };
    evalBox.append(
      el("div", { class: "eval-q", text: `¿Cómo ha salido a ♩ ${bpm}?` }),
      el("div", { class: "eval-btns" },
        el("button", { class: "btn bad", type: "button", text: "✗ Con fallos", onclick: () => answer(false) }),
        el("button", { class: "btn good", type: "button", text: "✓ Limpio", onclick: () => answer(true) })),
      el("div", { class: "eval-more" },
        el("button", { class: "btn small", type: "button", text: "↻ Repetir sin anotar", onclick: () => answer(null) }),
        el("button", { class: "btn small", type: "button", text: "Terminar", onclick: () => { evalBox.hidden = true; } })),
      el("p", { class: "muted small", text: "Con el pedal o el teclado: → limpio · ← con fallos." }));
    evalBox.querySelector(".good").focus();
  }

  const onKey = (e) => {
    if (e.target.closest?.("input,select,textarea") || document.querySelector(".modal")) return;
    if (!evalBox.hidden) {
      if (["ArrowRight", "PageDown"].includes(e.key)) { e.preventDefault(); evalBox.querySelector(".good").click(); }
      else if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); evalBox.querySelector(".bad").click(); }
      return;
    }
    if (e.key === " ") { e.preventDefault(); playBtn.click(); }
  };
  document.addEventListener("keydown", onKey);

  const leave = async (go = onBack) => {
    rbar?.stop();
    stopPlay();
    ro?.disconnect();
    document.removeEventListener("keydown", onKey);
    if (playStart) { const secs = Math.round((Date.now() - playStart) / 1000); if (secs > 15) await add("log", { d: Date.now(), ex: id, secs }); }
    go();
  };
  const rbar = routine ? routineBar(routine, () => leave(routine.next)) : null;

  root.innerHTML = "";
  root.append(
    el("header", { class: "top" },
      el("button", { class: "btn ghost", type: "button", text: "←", "aria-label": "Volver", onclick: () => leave() }),
      el("h2", { text: ex.name }),
      el("button", { class: "btn ghost help", type: "button", text: "?", "aria-label": "Cómo hacerlo", onclick: () => openHelp(ex.view === "chords" ? "acordes" : "ejercicio", { title: ex.name, extra: ex.how }) })),
    rbar || "",
    el("div", { class: "scroll" },
      el("details", { class: "card how-card" }, el("summary", { text: "Cómo hacerlo" }), el("div", { class: "how", html: ex.how })),
      el("details", { class: "card" }, el("summary", { text: "⚙ Opciones del ejercicio" }), optsBox),
      bestBox, lapTitle, tabBox, status, evalBox),
    el("footer", { class: "transport" },
      el("div", { class: "tempo" }, minus, bpmOut, plus, lapsSel),
      playBtn));
  buildOpts(); setBpm(bpm); playBtn.textContent = "▶ Empezar";
  requestAnimationFrame(() => draw(0));
  let lastW = 0;
  ro = new ResizeObserver(() => requestAnimationFrame(() => { const w = tabBox.clientWidth; if (!playing && Math.abs(w - lastW) > 2) { lastW = w; draw(0); } })); ro.observe(tabBox);
}
