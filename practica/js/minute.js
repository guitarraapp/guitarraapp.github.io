// «Un minuto»: cuántos cambios limpios haces en 60 segundos entre dos acordes. Al acabar escribes el número.
import { openHelp } from "./helpzones.js";
import { el, dialog, toast, keepAwake, fmtDate } from "./util.js";
import { kvGet, kvSet, add, all, bump } from "./db.js";
import { CHORDS, GROUPS, chordByName, diagramSVG } from "./chords.js";
import { beep, audioCtx } from "./audio.js";
import { routineBar } from "./routine.js";

const PAIRS = [["Do", "Sol"], ["Do", "Fa (sin cejilla)"], ["Sol", "Re"], ["La", "Re"], ["Mi", "La"], ["Lam", "Rem"], ["Rem", "Mi"], ["Do", "Lam"], ["Sol", "Do"], ["Mi", "Si7"], ["Do", "Fa"], ["Mi5", "Sol5"]];
const HOW = `<p>El método clásico para que los cambios salgan solos: <b>un minuto cambiando entre dos acordes</b>, de ida y vuelta, y contando cuántos cambios limpios haces. Cada cambio de un acorde al otro cuenta uno.</p>
<ul><li>No hace falta rasguear: pon el acorde, comprueba que está bien puesto, y al otro.</li>
<li>Cuenta en voz baja; al terminar el minuto escribes el número.</li>
<li>Elige las parejas que más te cuestan. Si pasas de 30 cambios, ya puedes usarla en canciones; de 60, está dominada.</li></ul>`;

export async function openMinute(root, { onBack, routine = null }) {
  const st = await kvGet("minute", { a: "Do", b: "Sol", secs: 60 });
  let timer = null, left = 0, phase = "idle", started = 0;

  const selA = el("select"), selB = el("select");
  for (const sel of [selA, selB]) for (const [g, gname] of Object.entries(GROUPS)) {
    const og = el("optgroup", { label: gname });
    for (const c of CHORDS.filter(c => c.group === g)) og.append(el("option", { value: c.name, text: c.name }));
    sel.append(og);
  }
  selA.value = st.a; selB.value = st.b;
  const pairBox = el("div", { class: "mn-pair" }), best = el("div", { class: "mn-best" }), hist = el("div", { class: "mn-hist" });
  const time = el("div", { class: "wu-time" }), ring = el("div", { class: "wu-ring" }), center = el("div", { class: "wu-center" }, ring, time);
  const secsSel = el("select", { "aria-label": "Duración" }, ...[[30, "30 s"], [60, "1 minuto"], [120, "2 minutos"]].map(([v, t]) => el("option", { value: v, text: t, selected: +st.secs === v })));
  const play = el("button", { class: "btn play", type: "button", text: "▶ Empezar" });
  const key = () => `min|${[selA.value, selB.value].join("|")}`;

  async function refresh() {
    st.a = selA.value; st.b = selB.value; st.secs = +secsSel.value; await kvSet("minute", st);
    const A = chordByName(st.a), B = chordByName(st.b);
    pairBox.innerHTML = "";
    for (const c of [A, B]) { const d = el("div", { class: "ch-card" }); d.innerHTML = `<div class="ch-name">${c.name}</div>${diagramSVG(c, { w: 120 })}`; pairBox.append(d); }
    const rs = (await all("res")).filter(r => r.key === key() && (r.secs || 60) === st.secs);
    const b = rs.reduce((m, r) => Math.max(m, r.bpm), 0);
    best.innerHTML = b ? `Tu récord: <b>${b} cambios</b> en ${st.secs === 60 ? "1 minuto" : st.secs + " s"}` : `<span class="muted">Aún no hay récord con esta pareja.</span>`;
    hist.textContent = rs.length ? "Últimas: " + rs.slice(-5).reverse().map(r => `${r.bpm} (${fmtDate(r.d)})`).join(" · ") : "";
    time.textContent = String(st.secs); ring.style.setProperty("--p", "0deg");
  }
  for (const s of [selA, selB, secsSel]) s.addEventListener("change", refresh);

  const chips = el("div", { class: "mn-chips" }, ...PAIRS.map(([a, b]) => el("button", { class: "btn small", type: "button", text: `${a.replace(" (sin cejilla)", "")} ↔ ${b.replace(" (sin cejilla)", "")}`, onclick: () => { selA.value = a; selB.value = b; refresh(); } })));

  function stopAll() { clearInterval(timer); timer = null; phase = "idle"; play.textContent = "▶ Empezar"; play.classList.remove("on"); window.__gmAwake = false; keepAwake(false); }
  async function finish() {
    stopAll(); beep(true); setTimeout(() => beep(true), 220);
    const inp = el("input", { type: "number", min: 0, max: 300, value: "", inputmode: "numeric", class: "big-num", placeholder: "0" });
    setTimeout(() => inp.focus(), 60);
    const v = await dialog({ title: "¿Cuántos cambios limpios?", body: el("div", {}, el("p", { class: "small", text: `${st.a} ↔ ${st.b}` }), inp), buttons: [{ label: "No anotar", value: null }, { label: "Guardar", value: "ok", primary: true }] });
    const n = Math.round(+inp.value);
    if (v && n > 0) {
      const prev = (await all("res")).filter(r => r.key === key() && (r.secs || 60) === st.secs).reduce((m, r) => Math.max(m, r.bpm), 0);
      await add("res", { key: key(), ex: "minute", bpm: n, ok: true, unit: "cambios", secs: st.secs, d: Date.now() }); await bump();
      toast(n > prev && prev ? `¡Nuevo récord! ${n} cambios (antes ${prev})` : `Anotado: ${n} cambios`, 3500);
    }
    if (started) { await add("log", { d: Date.now(), ex: "minute", secs: Math.round((Date.now() - started) / 1000) }); started = 0; }
    refresh();
  }
  play.addEventListener("click", () => {
    audioCtx();
    if (phase !== "idle") { stopAll(); refresh(); return; }
    phase = "count"; left = 3; play.textContent = "■ Parar"; play.classList.add("on"); window.__gmAwake = true; keepAwake(true);
    time.textContent = "3"; beep(false);
    timer = setInterval(() => {
      left--;
      if (phase === "count") {
        if (left > 0) { time.textContent = String(left); beep(false); }
        else { phase = "run"; left = st.secs; started ||= Date.now(); beep(true); time.textContent = String(left); }
        return;
      }
      time.textContent = String(left); ring.style.setProperty("--p", `${(1 - left / st.secs) * 360}deg`);
      if (left <= 3 && left > 0) beep(false);
      if (left <= 0) finish();
    }, 1000);
  });

  const leave = (go = onBack) => { stopAll(); rbar?.stop(); go(); };
  const rbar = routine ? routineBar(routine, () => leave(routine.next)) : null;
  root.innerHTML = "";
  root.append(
    el("header", { class: "top" },
      el("button", { class: "btn ghost", type: "button", text: "←", "aria-label": "Volver", onclick: () => leave() }),
      el("h2", { text: "Un minuto" }),
      el("button", { class: "btn ghost help", type: "button", text: "?", "aria-label": "Cómo hacerlo", onclick: () => openHelp("minuto", { title: "Un minuto", extra: HOW }) })),
    rbar || "",
    el("div", { class: "scroll wu" },
      el("details", { class: "card how-card", style: { textAlign: "left" } }, el("summary", { text: "Cómo hacerlo" }), el("div", { class: "how", html: HOW })),
      el("div", { class: "mn-sel" }, selA, selB), chips, pairBox, center, best, hist),
    el("footer", { class: "transport" }, el("div", { class: "tempo" }, secsSel), play));
  refresh();
}
