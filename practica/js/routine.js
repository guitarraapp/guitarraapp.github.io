// Rutina diaria: la app arma la sesión (calentamiento → dedos → mano derecha → velocidad → acordes),
// rota los ejercicios (primero los que llevas más tiempo sin hacer) y la guarda para el día.
import { el, dialog, toast, dayKey, confirmDialog } from "./util.js";
import { kvGet, kvSet, all, getSettings, saveSettings, bump } from "./db.js";
import { BLOCKS, EXERCISES, WARMUPS } from "./exercises.js";
import { beep } from "./audio.js";

const ORDER = ["dedos", "md", "vel", "acordes"];
const blockOf = (id) => EXERCISES.find(e => e.id === id)?.block;
const nameOf = (st) => st.kind === "warm" ? `Calentamiento · ${WARMUPS.find(w => w.id === st.id)?.name}` : EXERCISES.find(e => e.id === st.id)?.name || st.id;
const iconOf = (st) => BLOCKS.find(b => b.id === (st.kind === "warm" ? "cal" : blockOf(st.id)))?.icon || "•";

function candidates(block, S) { return EXERCISES.filter(e => e.block === block && (!e.guitar || e.guitar === S.guitar)); }
function pickEx(block, S, lastDone, avoid = []) {
  const list = candidates(block, S).filter(e => !avoid.includes(e.id));
  if (!list.length) return null;
  // primero los que llevas más tiempo sin hacer; a igualdad, al azar
  return list.map(e => ({ e, k: (lastDone[e.id] || 0) + Math.random() * 864e5 * 0.5 })).sort((a, b) => a.k - b.k)[0].e;
}
async function lastDoneMap() { const m = {}; for (const l of await all("log")) m[l.ex] = Math.max(m[l.ex] || 0, l.d); return m; }

export async function buildRoutine(S, mins = S.rtMins) {
  const last = await lastDoneMap(), steps = [];
  const warm = mins <= 10 ? "cal-rapido" : "cal-antes", wMin = mins <= 10 ? 2 : 5;
  steps.push({ kind: "warm", id: warm, mins: wMin, done: false });
  const blocks = ORDER.filter(b => S.rtBlocks[b] && candidates(b, S).length);
  if (!blocks.length) blocks.push("dedos");
  const pause = S.rtPauses && mins >= 20;
  const rest = mins - wMin - (pause ? 1 : 0), base = Math.floor(rest / blocks.length), extra = rest % blocks.length;
  blocks.forEach((b, i) => {
    const per = Math.max(2, base + (i < extra ? 1 : 0)); // el sobrante, para los primeros bloques
    const two = per >= 7 && candidates(b, S).length > 1;
    const first = pickEx(b, S, last), m1 = two ? Math.ceil(per / 2) : Math.min(per, 8);
    if (first) steps.push({ kind: first.screen === "minute" ? "minute" : "ex", id: first.id, mins: m1, done: false });
    if (two) { const sec = pickEx(b, S, last, [first.id]); if (sec) steps.push({ kind: sec.screen === "minute" ? "minute" : "ex", id: sec.id, mins: per - m1, done: false }); }
    if (pause && i === Math.floor(blocks.length / 2) - 1) steps.push({ kind: "warm", id: "cal-pausa", mins: 1, done: false });
  });
  const r = { day: dayKey(), mins, steps, created: Date.now() };
  await kvSet("routine", r);
  return r;
}
export async function todayRoutine(S) {
  const r = await kvGet("routine", null);
  return r && r.day === dayKey() ? r : null;
}
export async function markStep(i, done = true) {
  const r = await kvGet("routine", null); if (!r || !r.steps[i]) return r;
  r.steps[i].done = done; await kvSet("routine", r);
  if (r.steps.every(s => s.done)) { const d = await kvGet("routinesDone", {}); if (!d[r.day]) { d[r.day] = r.mins; await kvSet("routinesDone", d); await bump(); } }
  return r;
}
export const nextIndex = (r) => r ? r.steps.findIndex(s => !s.done) : -1;

// Tarjeta grande del inicio
export async function routineCard({ onStart, onOpen }) {
  const S = await getSettings(), r = await todayRoutine(S);
  const done = r ? r.steps.filter(s => s.done).length : 0, total = r ? r.steps.length : 0, complete = r && done === total;
  const sub = r ? (complete ? `¡Hecha! ${r.mins} min · ${total} pasos` : `${r.mins} min · ${total} pasos · ${done ? `${done} hecho${done > 1 ? "s" : ""}` : "sin empezar"}`) : `${S.rtMins} min · la app elige los ejercicios`;
  const bar = el("div", { class: "rt-bar" }, el("span", { style: { width: total ? `${(done / total) * 100}%` : "0%" } }));
  return el("section", { class: "hero" },
    el("div", { class: "hero-top" }, el("span", { class: "hero-ic", text: "📅" }),
      el("div", { class: "hero-tx" }, el("h3", { text: "Rutina de hoy" }), el("p", { class: "small", text: sub }))),
    bar,
    el("div", { class: "hero-btns" },
      complete ? null : el("button", { class: "btn primary big", type: "button", text: r && done ? "▶ Seguir" : "▶ Empezar", onclick: onStart }),
      el("button", { class: "btn", type: "button", text: r ? "Ver la rutina" : "Ver y ajustar", onclick: onOpen })));
}

// Pantalla de la rutina: pasos, cambiar un ejercicio, duración, bloques
export async function openRoutine(root, { onBack, runStep }) {
  const S = await getSettings();
  let r = await todayRoutine(S) || await buildRoutine(S);
  const list = el("div", { class: "rt-list" }), head = el("p", { class: "muted small" });
  const durSel = el("select", { "aria-label": "Duración" }, ...[10, 15, 20, 30].map(m => el("option", { value: m, text: `${m} min`, selected: r.mins === m })));
  durSel.addEventListener("change", async () => {
    if (r.steps.some(s => s.done) && !await confirmDialog("Cambiar la duración", "Se rehace la rutina de hoy (se pierden las marcas de hecho).", "Rehacer")) { durSel.value = r.mins; return; }
    S.rtMins = +durSel.value; await saveSettings(S); r = await buildRoutine(S, S.rtMins); draw();
  });
  function draw() {
    const done = r.steps.filter(s => s.done).length;
    head.textContent = `${r.steps.length} pasos · ${r.steps.reduce((a, s) => a + s.mins, 0)} min aprox. · ${done} hechos. Toca un paso para hacerlo; ↻ lo cambia por otro del mismo bloque.`;
    list.innerHTML = "";
    r.steps.forEach((st, i) => {
      const canSwap = st.kind !== "warm";
      list.append(el("div", { class: "rt-step" + (st.done ? " done" : "") + (i === nextIndex(r) ? " next" : "") },
        el("input", { type: "checkbox", checked: st.done, "aria-label": "Hecho", onchange: async (e) => { r = await markStep(i, e.target.checked); draw(); } }),
        el("button", { class: "rt-go", type: "button", onclick: () => runStep(i) },
          el("span", { class: "rt-ic", text: iconOf(st) }),
          el("span", { class: "rt-name" }, nameOf(st), el("small", { class: "muted", text: ` · ${st.mins} min` }))),
        canSwap ? el("button", { class: "btn small", type: "button", text: "↻", "aria-label": "Cambiar ejercicio", title: "Cambiar por otro del mismo bloque", onclick: async () => {
          const b = blockOf(st.id), alt = pickEx(b, S, await lastDoneMap(), r.steps.map(x => x.id));
          if (!alt) { toast("No hay otro ejercicio en este bloque"); return; }
          r.steps[i] = { kind: alt.screen === "minute" ? "minute" : "ex", id: alt.id, mins: st.mins, done: false }; await kvSet("routine", r); draw();
        } }) : el("span")));
    });
  }
  const blocksBox = el("div", { class: "chips left" }, ...ORDER.map(b => {
    const B = BLOCKS.find(x => x.id === b);
    return el("button", { class: "chip wide" + (S.rtBlocks[b] ? " sel" : ""), type: "button", text: `${B.icon} ${B.name}`, onclick: async (e) => {
      S.rtBlocks[b] = !S.rtBlocks[b]; if (!ORDER.some(x => S.rtBlocks[x])) S.rtBlocks[b] = true;
      await saveSettings(S); e.target.classList.toggle("sel", S.rtBlocks[b]);
    } });
  }));
  root.innerHTML = "";
  root.append(
    el("header", { class: "top" },
      el("button", { class: "btn ghost", type: "button", text: "←", "aria-label": "Volver", onclick: onBack }),
      el("h2", { text: "Rutina de hoy" }), el("button", { class: "btn ghost help", type: "button", text: "?", "aria-label": "Ayuda", "data-help": "rutina" })),
    el("div", { class: "scroll" },
      el("div", { class: "row" }, el("span", { text: "Duración" }), durSel,
        el("button", { class: "btn small", type: "button", text: "↻ Rehacer", onclick: async () => { r = await buildRoutine(S, +durSel.value); draw(); toast("Rutina nueva"); } })),
      head, list,
      el("details", { class: "card" }, el("summary", { text: "Qué bloques entran" }),
        el("p", { class: "muted small", text: "Se aplica al rehacer la rutina. El calentamiento va siempre." }), blocksBox,
        el("label", { class: "opt-row" }, el("span", {}, "Pausa a mitad de la rutina", el("small", { class: "muted hint", text: "Solo en rutinas de 20 minutos o más" })),
          el("input", { type: "checkbox", class: "switch", checked: S.rtPauses, onchange: async (e) => { S.rtPauses = e.target.checked; await saveSettings(S); } }))),
      el("p", { class: "muted small", text: "Cada ejercicio usa tus últimas opciones y tu último tempo. La rutina se guarda para todo el día." })),
    el("footer", { class: "transport" },
      el("button", { class: "btn play", type: "button", text: nextIndex(r) < 0 ? "✓ Rutina hecha" : "▶ Siguiente paso", onclick: () => { const k = nextIndex(r); if (k >= 0) runStep(k); } })));
  draw();
}

// Barra de la rutina dentro de cada ejercicio: paso, cuenta atrás de su tiempo y «Siguiente»
export function routineBar(ctx, onNext) {
  const t0 = Date.now(), total = ctx.mins * 60;
  const time = el("b", { class: "rt-time" });
  let warned = false;
  const tick = () => {
    const left = Math.max(0, total - Math.round((Date.now() - t0) / 1000));
    time.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
    if (!left && !warned) { warned = true; beep(true); setTimeout(() => beep(true), 250); toast("Tiempo cumplido: cuando quieras, pasa al siguiente", 4500); bar.classList.add("over"); }
  };
  const bar = el("div", { class: "rt-run" },
    el("span", { class: "small", text: `Rutina · paso ${ctx.n} de ${ctx.of}` }), el("span", { class: "small" }, "⏱ ", time),
    el("button", { class: "btn small primary", type: "button", text: ctx.last ? "Terminar ✓" : "Siguiente ▶", onclick: onNext }));
  tick(); const id = setInterval(tick, 1000);
  bar.stop = () => clearInterval(id);
  return bar;
}
void dialog;
