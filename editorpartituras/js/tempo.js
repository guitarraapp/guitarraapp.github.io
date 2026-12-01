// Tempo guardado con la pieza (fase 5): campos para «Título, etiquetas y tempo»
import { el, clamp, num } from "./util.js";
import { sanitizePractice } from "./model.js";

export function tempoFields(practice) {
  const P = sanitizePractice(practice);
  const inp = (id, v) => el("input", { type: "number", id, min: 20, max: 400, value: v || "", placeholder: "—", style: { width: "80px" } });
  return el("div", { class: "field" },
    el("label", { text: "Tempo (♩ por minuto)" }),
    el("div", { class: "f3-row" },
      el("label", {}, "Al que practicas ", inp("mBpm", P.bpmSet || P.bpm !== 80 ? P.bpm : "")),
      el("label", {}, " De la obra ", inp("mOrig", P.orig))),
    el("p", { class: "muted small", text: "Se guardan con la pieza: al abrir la práctica ya está puesto. «De la obra» es el que trae la partitura; si lo dejas vacío, la práctica lo busca en los textos («♩ = 90», «Tempo 90», «90 bpm»…)." }));
}
export function readTempo(c) {
  return { bpm: c.querySelector("#mBpm").value, orig: c.querySelector("#mOrig").value };
}
export function applyTempo(practice, v) {
  const P = sanitizePractice(practice);
  const o = num(v.orig, 0), b = num(v.bpm, 0);
  P.orig = o ? clamp(Math.round(o), 20, 400) : 0;
  if (b) { P.bpm = clamp(Math.round(b), 20, 400); P.bpmSet = true; }
  else if (P.orig && !P.bpmSet) P.bpm = P.orig;
  if (P.orig) P.origTried = true;
  return P;
}
