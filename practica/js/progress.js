// Progreso: minutos de práctica, días practicados y evolución del tempo limpio de cada ejercicio.
import { el, fmtDate, dayKey, dialog } from "./util.js";
import { all, kvGet, kvSet, bump } from "./db.js";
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

let TAB = "resumen";
export async function renderProgress(root) {
  root.innerHTML = "";
  const tabs = el("div", { class: "tabs2" },
    el("button", { class: "btn small" + (TAB === "resumen" ? " on" : ""), type: "button", text: "📈 Resumen", onclick: () => { TAB = "resumen"; renderProgress(root); } }),
    el("button", { class: "btn small" + (TAB === "diario" ? " on" : ""), type: "button", text: "📔 Diario", onclick: () => { TAB = "diario"; renderProgress(root); } }));
  root.append(tabs);
  const body = el("div"); root.append(body);
  if (TAB === "diario") return renderDiary(body);
  return renderSummary(body);
}

const blockOfEx = (id) => EXERCISES.find(e => e.id === id)?.block || (WARMUPS.some(w => w.id === id) ? "cal" : "otros");
const nameOfEx = (id) => EXERCISES.find(e => e.id === id)?.name || (WARMUPS.find(w => w.id === id) ? `Calentamiento · ${WARMUPS.find(w => w.id === id).name}` : id);

async function renderSummary(root) {
  const [res, log] = [await all("res"), await all("log")];
  const week = Date.now() - 7 * 864e5;
  const minsWeek = Math.round(log.filter(l => l.d > week).reduce((a, l) => a + l.secs, 0) / 60);
  const days = new Set(log.map(l => dayKey(l.d)));
  const rdone = await kvGet("routinesDone", {});
  // minutos de los últimos 14 días (barras)
  const perDay = new Map(); for (const l of log) perDay.set(dayKey(l.d), (perDay.get(dayKey(l.d)) || 0) + l.secs / 60);
  const vals = [], lbls = [];
  for (let k = 13; k >= 0; k--) { const t = Date.now() - k * 864e5; vals.push(perDay.get(dayKey(t)) || 0); lbls.push(new Date(t).toLocaleDateString("es-ES", { weekday: "narrow" })); }
  const mx = Math.max(10, ...vals);
  const bars = el("div", { class: "bars" }, ...vals.map((v, i) => el("span", { class: v ? "" : "zero", style: { height: `${Math.max(3, v / mx * 100)}%` }, title: `${Math.round(v)} min${rdone[dayKey(Date.now() - (13 - i) * 864e5)] ? " · rutina ✓" : ""}` })));
  root.append(
    el("div", { class: "stats" },
      el("div", {}, el("b", { text: String(minsWeek) }), el("span", { text: "min en 7 días" })),
      el("div", {}, el("b", { text: String(days.size) }), el("span", { text: "días practicados" })),
      el("div", {}, el("b", { text: String(Object.keys(rdone).length) }), el("span", { text: "rutinas completas" }))),
    el("h3", { text: "Minutos de las últimas dos semanas" }), bars, el("div", { class: "bars-lbl" }, ...lbls.map(t => el("span", { text: t }))));

  // por ejercicio y variante
  const groups = new Map();
  for (const r of res) { if (!groups.has(r.key)) groups.set(r.key, []); groups.get(r.key).push(r); }
  root.append(el("h3", { text: "Tempo limpio por ejercicio" }));
  if (!groups.size) root.append(el("p", { class: "muted", text: "Aún no hay nada anotado. Al terminar cada bloque de un ejercicio, marca «Limpio» o «Con fallos» y aquí verás cómo sube tu tempo." }));
  const list = el("div", { class: "prog-list" });
  [...groups.entries()].sort((a, b) => Math.max(...b[1].map(r => r.d)) - Math.max(...a[1].map(r => r.d))).forEach(([k, rs]) => {
    const ok = rs.filter(r => r.ok), best = ok.reduce((a, r) => Math.max(a, r.bpm), 0);
    const pd = new Map(); ok.sort((a, b) => a.d - b.d).forEach(r => { const dk = dayKey(r.d); pd.set(dk, Math.max(pd.get(dk) || 0, r.bpm)); });
    const lb = keyLabel(k), last = Math.max(...rs.map(r => r.d));
    const pct = rs.length ? Math.round(ok.length / rs.length * 100) : 0;
    list.append(el("div", { class: "prog-item" },
      el("div", { class: "prog-main" }, el("b", { text: lb.name }), el("span", { class: "muted small", text: lb.sub }),
        el("span", { class: "muted small", text: rs[0].unit === "cambios" ? `Último: ${fmtDate(last)} · ${rs.length} intento(s)` : `Último: ${fmtDate(last)} · ${rs.length} bloques · ${pct} % limpios` })),
      spark([...pd.values()]),
      el("div", { class: "prog-best" }, best ? el("b", { text: rs[0].unit === "cambios" ? `${best}` : `♩ ${best}` }) : el("span", { class: "muted", text: "—" }), el("span", { class: "muted small", text: rs[0].unit === "cambios" ? "cambios (récord)" : "mejor limpio" }))));
  });
  root.append(list);

  // tempos de práctica de Partituras (solo lectura, si está en este mismo navegador)
  const pt = await readPartituras();
  if (pt) {
    root.append(el("h3", { text: "Tus piezas en Partituras" }));
    if (!pt.length) root.append(el("p", { class: "muted small", text: "Aún no has practicado ninguna pieza con tempo en Partituras." }));
    for (const p of pt.slice(0, 10)) root.append(el("div", { class: "prog-item" },
      el("div", { class: "prog-main" }, el("b", { text: p.title }), el("span", { class: "muted small", text: `Última vez: ${fmtDate(p.when)}` })),
      el("div", { class: "prog-best" }, el("b", { text: `♩ ${p.bpm}` }), el("span", { class: "muted small", text: p.orig ? `${Math.round(p.bpm / p.orig * 100)} % de ♩ ${p.orig}` : "tempo de práctica" }))));
    root.append(el("p", { class: "muted small", text: "Se leen de Partituras sin tocar nada (solo en este navegador)." }));
  }
}

// Lee (sin modificar) los tempos de práctica de Partituras, que está en la misma web. Si no existe su base, no hace nada.
async function readPartituras() {
  try {
    if (!indexedDB.databases) return null;
    const dbs = await indexedDB.databases();
    if (!dbs.some(d => d.name === "pt_partituras_db")) return null;
    const db = await new Promise((res, rej) => { const r = indexedDB.open("pt_partituras_db"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onupgradeneeded = () => { r.transaction.abort(); }; });
    if (!db.objectStoreNames.contains("pieces")) { db.close(); return null; }
    const pieces = await new Promise((res, rej) => { const t = db.transaction("pieces", "readonly"), q = t.objectStore("pieces").getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => rej(q.error); });
    db.close();
    return pieces.filter(p => p?.practice?.bpm).map(p => ({ title: p.title || "Sin título", bpm: p.practice.bpm, orig: p.practice.orig || 0, when: p.updatedAt || 0 })).sort((a, b) => b.when - a.when);
  } catch { return null; }
}

async function renderDiary(root) {
  const [res, log] = [await all("res"), await all("log")];
  const notes = await kvGet("notes", {}), rdone = await kvGet("routinesDone", {});
  const daysSet = new Set([...log.map(l => dayKey(l.d)), ...Object.keys(notes), ...Object.keys(rdone)]);
  const today = dayKey();
  daysSet.add(today);
  const days = [...daysSet].sort().reverse().slice(0, 60);
  root.append(el("p", { class: "muted small", text: "Lo que practicaste cada día. Puedes apuntar una nota (cómo te has notado, qué te ha costado…)." }));
  for (const d of days) {
    const lg = log.filter(l => dayKey(l.d) === d), rs = res.filter(r => dayKey(r.d) === d);
    const mins = Math.round(lg.reduce((a, l) => a + l.secs, 0) / 60);
    const byEx = new Map(); for (const l of lg) byEx.set(l.ex, (byEx.get(l.ex) || 0) + l.secs);
    for (const r of rs) if (!byEx.has(r.ex)) byEx.set(r.ex, 0);
    if (!byEx.size && !notes[d] && d !== today) continue;
    const date = new Date(d + "T12:00:00");
    const card = el("div", { class: "day-card" },
      el("div", { class: "day-h" }, el("b", { text: date.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "short" }) }),
        el("span", { class: "muted small", text: mins ? `${mins} min` : d === today ? "hoy, aún nada" : "" }),
        rdone[d] ? el("span", { class: "tag-ok", text: "Rutina ✓" }) : null,
        el("button", { class: "btn small", type: "button", text: notes[d] ? "✎ Nota" : "+ Nota", onclick: async () => {
          const ta = el("textarea", { rows: 5, value: notes[d] || "", placeholder: "Cómo ha ido hoy…" });
          const v = await dialog({ title: "Nota del día", body: ta, buttons: [{ label: "Cancelar", value: null }, ...(notes[d] ? [{ label: "Borrar", value: "del", danger: true }] : []), { label: "Guardar", value: "ok", primary: true }] });
          if (!v) return;
          const n = await kvGet("notes", {});
          if (v === "del" || !ta.value.trim()) delete n[d]; else n[d] = ta.value.trim();
          await kvSet("notes", n); await bump(); root.innerHTML = ""; renderDiary(root);
        } })));
    [...byEx.entries()].sort((a, b) => b[1] - a[1]).forEach(([ex, secs]) => {
      const ok = rs.filter(r => r.ex === ex && r.ok), best = ok.reduce((a, r) => Math.max(a, r.bpm), 0), unit = rs.find(r => r.ex === ex)?.unit;
      card.append(el("div", { class: "day-ex" }, el("span", { text: `${BLOCK_IC[blockOfEx(ex)] || "•"} ${nameOfEx(ex)}` }),
        el("span", { class: "muted", text: [secs ? `${Math.max(1, Math.round(secs / 60))} min` : "", best ? (unit === "cambios" ? `${best} cambios` : `limpio ♩ ${best}`) : ""].filter(Boolean).join(" · ") })));
    });
    if (notes[d]) card.append(el("div", { class: "day-note", text: notes[d] }));
    root.append(card);
  }
}
const BLOCK_IC = { cal: "🤲", dedos: "✋", md: "🖐️", vel: "🎯", acordes: "🎸" };
