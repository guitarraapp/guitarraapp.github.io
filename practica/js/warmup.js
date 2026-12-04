// Calentamiento guiado: pasos con temporizador y aviso sonoro al cambiar de paso.
import { el, dialog, keepAwake } from "./util.js";
import { add, bump } from "./db.js";
import { WARMUPS, SAFETY } from "./exercises.js";
import { beep, audioCtx } from "./audio.js";
import { routineBar } from "./routine.js";

export function openWarmup(root, id, { onBack, routine = null }) {
  const W = WARMUPS.find(w => w.id === id);
  let i = 0, left = W.steps[0].s, timer = null, running = false, started = 0;
  const total = W.steps.reduce((a, s) => a + s.s, 0);

  const num = el("div", { class: "wu-num" }), title = el("h3", { class: "wu-title" }), desc = el("p", { class: "wu-desc" });
  const ring = el("div", { class: "wu-ring" }), time = el("div", { class: "wu-time" }), rest = el("div", { class: "muted small" });
  const play = el("button", { class: "btn play", type: "button" });
  const prev = el("button", { class: "btn", type: "button", text: "◀ Anterior", onclick: () => go(i - 1) });
  const next = el("button", { class: "btn", type: "button", text: "Siguiente ▶", onclick: () => go(i + 1) });

  function show() {
    const s = W.steps[i];
    num.textContent = `Paso ${i + 1} de ${W.steps.length}`;
    title.textContent = s.t; desc.textContent = s.d;
    time.textContent = `${left}`;
    ring.style.setProperty("--p", `${(1 - left / s.s) * 360}deg`);
    const remain = left + W.steps.slice(i + 1).reduce((a, x) => a + x.s, 0);
    rest.textContent = `Quedan ${Math.floor(remain / 60)}:${String(remain % 60).padStart(2, "0")}`;
    prev.disabled = i === 0;
    play.textContent = running ? "⏸ Pausa" : (i === 0 && left === W.steps[0].s ? "▶ Empezar" : "▶ Seguir");
  }
  function go(k) {
    if (k < 0) return;
    if (k >= W.steps.length) { finish(); return; }
    i = k; left = W.steps[i].s; show();
  }
  function tick() {
    left--;
    if (left <= 3 && left > 0) beep(false);
    if (left <= 0) { beep(true); go(i + 1); return; }
    show();
  }
  function toggle() {
    audioCtx();
    if (running) { clearInterval(timer); running = false; window.__gmAwake = false; keepAwake(false); }
    else { if (!started) started = Date.now(); timer = setInterval(tick, 1000); running = true; window.__gmAwake = true; keepAwake(true); }
    show();
  }
  async function finish() {
    clearInterval(timer); running = false; keepAwake(false); window.__gmAwake = false;
    if (started) { await add("log", { d: Date.now(), ex: id, secs: Math.round((Date.now() - started) / 1000) }); await bump(); }
    rbar?.stop();
    if (routine) { routine.next(); return; }
    await dialog({ title: "¡Calentamiento hecho!", body: el("p", { text: "Manos listas. Empieza los ejercicios despacio." }) });
    onBack();
  }
  play.addEventListener("click", toggle);
  const leave = async (go = onBack) => {
    clearInterval(timer); keepAwake(false); window.__gmAwake = false; rbar?.stop();
    if (started) { const secs = Math.round((Date.now() - started) / 1000); if (secs > 15) await add("log", { d: Date.now(), ex: id, secs }); started = 0; }
    go();
  };
  const rbar = routine ? routineBar(routine, () => leave(routine.next)) : null;

  root.innerHTML = "";
  root.append(
    el("header", { class: "top" },
      el("button", { class: "btn ghost", type: "button", text: "←", "aria-label": "Volver", onclick: () => leave() }),
      el("h2", { text: `Calentamiento · ${W.name}` }), el("button", { class: "btn ghost help", type: "button", text: "?", "aria-label": "Ayuda", "data-help": "calentamiento" })),
    rbar || "",
    el("div", { class: "scroll wu" },
      el("p", { class: "note", text: SAFETY }),
      num, title, el("div", { class: "wu-center" }, ring, time), desc, rest,
      el("p", { class: "muted small", text: `${W.steps.length} pasos · ${Math.round(total / 60)} min en total. Suena un aviso al cambiar de paso.` })),
    el("footer", { class: "transport" }, el("div", { class: "wu-nav" }, prev, next), play));
  show();
}
