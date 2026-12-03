// Progreso: minutos de práctica, días practicados y evolución del tempo limpio de cada ejercicio.
import { el, fmtDate, dayKey } from "./util.js";
import { all } from "./db.js";
import { EXERCISES, WARMUPS } from "./exercises.js";

const NPB = { 1: "negras", 2: "corcheas", 3: "tresillos", 4: "semicorcheas" };
const WORDS = { rot: "una distinta cada vuelta", rnd: "al azar", apoyando: "apoyando", tirando: "tirando", dentro: "púa dentro", fuera: "púa fuera",
  mayor: "mayor", menor: "menor natural", pmen: "pentatónica menor", pmay: "pentatónica mayor", "13-24": "1-3 / 2-4", "1234": "1-2-3-4" };
function keyLabel(k) {
  const [id, ...r] = k.split("|"), ex = EXERCISES.find(e => e.id === id);
  if (id === "min") return { name: "Un minuto", sub: r.join(" ↔ ") };
  if (id === "prog") return { name: ex.name, sub: [r[0].replace("Fa(sin cejilla)", "Fa").split(" ").join(" · "), `cada ${r[1]} t.`, r[2]].join(" · ") };
  if (id === "caged5") return { name: ex.name, sub: [r[0] === "1" ? "menor" : "mayor", `cada ${r[1]} t.`, r[2]].join(" · ") };
  if (id === "cagedIV") return { name: ex.name, sub: [`cada ${r[0]} t.`, r[1]].join(" · ") };
  if (!ex) return { name: k, sub: "" };
  const last = r.at(-1), hasNpb = /^[1-4]$/.test(last) && !["trem", "burst"].includes(id);
  const parts = (hasNpb ? r.slice(0, -1) : r).map(x => WORDS[x] ?? (/^\d{4}$/.test(x) ? x.split("").join("-") : id === "apert" ? `${x} trastes` : id === "trem" ? `melodía en la ${x}.ª` : id === "burst" ? `ráfagas de ${x}` : id === "pm" ? (x === "1" ? "con acento" : "todo apagado") : x.replace(/ /g, "-")));
  return { name: ex.name, sub: [...parts, hasNpb ? NPB[last] : null].filter(Boolean).join(" · ") };
}
function spark(points) {
  if (points.length < 2) return null;
  const W = 120, H = 34, min = Math.min(...points), max = Math.max(...points), r = max - min || 1;
  const xy = points.map((v, i) => `${(i / (points.length - 1)) * (W - 4) + 2},${H - 3 - ((v - min) / r) * (H - 8)}`);
  const s = el("span", { class: "spark" });
  s.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><polyline points="${xy.join(" ")}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="${xy.at(-1).split(",")[0]}" cy="${xy.at(-1).split(",")[1]}" r="3" fill="currentColor"/></svg>`;
  return s;
}

export async function renderProgress(root) {
  const [res, log] = [await all("res"), await all("log")];
  root.innerHTML = "";
  const week = Date.now() - 7 * 864e5;
  const minsWeek = Math.round(log.filter(l => l.d > week).reduce((a, l) => a + l.secs, 0) / 60);
  const days = new Set(log.map(l => dayKey(l.d)));
  // últimos 14 días
  const strip = el("div", { class: "days" });
  for (let k = 13; k >= 0; k--) {
    const t = Date.now() - k * 864e5, on = days.has(dayKey(t));
    strip.append(el("span", { class: "day" + (on ? " on" : ""), title: fmtDate(t), text: new Date(t).toLocaleDateString("es-ES", { weekday: "narrow" }) }));
  }
  root.append(
    el("div", { class: "stats" },
      el("div", {}, el("b", { text: String(minsWeek) }), el("span", { text: "min en 7 días" })),
      el("div", {}, el("b", { text: String(days.size) }), el("span", { text: "días practicados" })),
      el("div", {}, el("b", { text: String(res.length) }), el("span", { text: "bloques anotados" }))),
    el("h3", { text: "Últimas dos semanas" }), strip);

  // por ejercicio y variante
  const groups = new Map();
  for (const r of res) { if (!groups.has(r.key)) groups.set(r.key, []); groups.get(r.key).push(r); }
  root.append(el("h3", { text: "Tempo limpio por ejercicio" }));
  if (!groups.size) root.append(el("p", { class: "muted", text: "Aún no hay nada anotado. Al terminar cada bloque de un ejercicio, marca «Limpio» o «Con fallos» y aquí verás cómo sube tu tempo." }));
  const list = el("div", { class: "prog-list" });
  [...groups.entries()].sort((a, b) => Math.max(...b[1].map(r => r.d)) - Math.max(...a[1].map(r => r.d))).forEach(([k, rs]) => {
    const ok = rs.filter(r => r.ok), best = ok.reduce((a, r) => Math.max(a, r.bpm), 0);
    // mejor tempo limpio de cada día, en orden
    const perDay = new Map(); ok.sort((a, b) => a.d - b.d).forEach(r => { const dk = dayKey(r.d); perDay.set(dk, Math.max(perDay.get(dk) || 0, r.bpm)); });
    const pts = [...perDay.values()];
    const lb = keyLabel(k), last = Math.max(...rs.map(r => r.d));
    const pct = rs.length ? Math.round(ok.length / rs.length * 100) : 0;
    list.append(el("div", { class: "prog-item" },
      el("div", { class: "prog-main" }, el("b", { text: lb.name }), el("span", { class: "muted small", text: lb.sub }),
        el("span", { class: "muted small", text: rs[0].unit === "cambios" ? `Último: ${fmtDate(last)} · ${rs.length} intento(s)` : `Último: ${fmtDate(last)} · ${rs.length} bloques · ${pct} % limpios` })),
      spark(pts),
      el("div", { class: "prog-best" }, best ? el("b", { text: rs[0].unit === "cambios" ? `${best}` : `♩ ${best}` }) : el("span", { class: "muted", text: "—" }), el("span", { class: "muted small", text: rs[0].unit === "cambios" ? "cambios (récord)" : "mejor limpio" }))));
  });
  root.append(list);
  const wuMin = Math.round(log.filter(l => WARMUPS.some(w => w.id === l.ex)).reduce((a, l) => a + l.secs, 0) / 60);
  root.append(el("p", { class: "muted small", text: `Calentamiento acumulado: ${wuMin} min.` }));
}
