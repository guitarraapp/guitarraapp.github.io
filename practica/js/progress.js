// Progreso: minutos de práctica, días practicados y evolución del tempo limpio de cada ejercicio.
import { el, fmtDate, dayKey, dialog, confirmDialog, toast } from "./util.js";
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
    el("button", { class: "btn small" + (TAB === "diario" ? " on" : ""), type: "button", text: "📔 Diario", onclick: () => { TAB = "diario"; renderProgress(root); } }),
    el("button", { class: "btn small" + (TAB === "piezas" ? " on" : ""), type: "button", text: "🎼 Piezas", onclick: () => { TAB = "piezas"; renderProgress(root); } }),
    el("button", { class: "btn ghost help", type: "button", text: "?", "aria-label": "Ayuda", "data-help": "progreso" }));
  root.append(tabs);
  const body = el("div"); root.append(body);
  if (TAB === "diario") return renderDiary(body);
  if (TAB === "piezas") return renderPieces(body);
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

// ---- Mis piezas: las escribes tú (nombre, tempo normal de la pieza y el tempo al que te sale) ----
// kv «pieces»: [{ id, name, orig, mine, d, note, hist:[{d,bpm}] }]
const pctOf = (p) => p.orig > 0 ? Math.round(p.mine / p.orig * 100) : 0;
async function pieceForm(p = null) {
  const name = el("input", { type: "text", class: "full", value: p?.name || "", placeholder: "Ej.: Romance anónimo", maxlength: 80 });
  const orig = el("input", { type: "number", class: "num-in", min: 20, max: 300, value: p?.orig || "", placeholder: "♩" });
  const mine = el("input", { type: "number", class: "num-in", min: 20, max: 300, value: p?.mine || "", placeholder: "♩" });
  const note = el("textarea", { rows: 3, value: p?.note || "", placeholder: "Opcional: qué pasaje cuesta, digitación, de dónde la sacaste…" });
  const body = el("div", { class: "pz-form" },
    el("label", { class: "field" }, el("span", { text: "Nombre de la pieza" }), name),
    el("div", { class: "row" },
      el("label", { class: "field" }, el("span", { text: "Tempo normal" }), orig),
      el("label", { class: "field" }, el("span", { text: "Mi tempo" }), mine)),
    el("p", { class: "muted small", text: "Tempo normal: el de la partitura o la grabación. Mi tempo: al que te sale limpia ahora." }),
    el("label", { class: "field" }, el("span", { text: "Nota" }), note));
  const ok = await dialog({ title: p ? "Editar pieza" : "Nueva pieza", body, buttons: [{ label: "Cancelar", value: false }, { label: "Guardar", value: true, primary: true }] });
  if (!ok) return null;
  const v = { name: name.value.trim(), orig: Math.round(+orig.value || 0), mine: Math.round(+mine.value || 0), note: note.value.trim() };
  if (!v.name) { toast("Falta el nombre de la pieza"); return null; }
  if (v.orig && (v.orig < 20 || v.orig > 300) || v.mine && (v.mine < 20 || v.mine > 300)) { toast("Los tempos van de 20 a 300"); return null; }
  return v;
}
async function renderPieces(root) {
  const list = await kvGet("pieces", []);
  const save = async () => { await kvSet("pieces", list); await bump(); root.innerHTML = ""; renderPieces(root); };
  root.append(el("p", { class: "muted small", text: "Apunta las piezas que estás preparando con su tempo normal y el tuyo. Cada vez que subas tu tempo queda en su historial." }),
    el("button", { class: "btn primary", type: "button", text: "+ Añadir pieza", onclick: async () => {
      const v = await pieceForm(); if (!v) return;
      const now = Date.now();
      list.push({ id: "p" + now.toString(36), ...v, d: now, hist: v.mine ? [{ d: now, bpm: v.mine }] : [] }); await save(); toast("Pieza añadida");
    } }));
  if (!list.length) { root.append(el("p", { class: "muted", style: { marginTop: "12px" }, text: "Aún no has apuntado ninguna pieza." })); return; }
  const box = el("div", { class: "prog-list pz-list" });
  [...list].sort((a, b) => b.d - a.d).forEach(p => {
    const pc = pctOf(p);
    box.append(el("div", { class: "prog-item pz" },
      el("div", { class: "prog-main" },
        el("b", { text: p.name }),
        el("span", { class: "muted small", text: `${p.orig ? `Normal ♩ ${p.orig}` : "Sin tempo normal"} · actualizado ${fmtDate(p.d)}` }),
        p.orig && p.mine ? el("div", { class: "pz-bar" }, el("span", { style: { width: `${Math.min(100, pc)}%` } })) : null,
        (p.hist || []).length > 1 ? el("span", { class: "muted small", text: `Historial: ${p.hist.slice(-6).map(h => h.bpm).join(" → ")}` }) : null,
        p.note ? el("span", { class: "pz-note small", text: p.note }) : null),
      spark((p.hist || []).map(h => h.bpm)),
      el("div", { class: "prog-best" }, p.mine ? el("b", { text: `♩ ${p.mine}` }) : el("span", { class: "muted", text: "—" }),
        el("span", { class: "muted small", text: p.orig && p.mine ? `${pc} % del normal` : "mi tempo" })),
        el("div", { class: "row pz-acts" },
          el("button", { class: "btn small primary", type: "button", text: "♩ Nuevo tempo", onclick: async () => {
            const inp = el("input", { type: "number", class: "num-in", min: 20, max: 300, value: p.mine || p.orig || 60 });
            const v = await dialog({ title: p.name, body: el("label", { class: "field" }, el("span", { text: "¿A qué tempo te sale limpia ahora?" }), inp), buttons: [{ label: "Cancelar", value: null }, { label: "Guardar", value: 1, primary: true }] });
            const b = Math.round(+inp.value || 0);
            if (!v || b < 20 || b > 300) return;
            const it = list.find(x => x.id === p.id), now = Date.now();
            it.mine = b; it.d = now; it.hist = [...(it.hist || []), { d: now, bpm: b }].slice(-60); await save();
          } }),
          el("button", { class: "btn small", type: "button", text: "Editar", onclick: async () => {
            const v = await pieceForm(p); if (!v) return;
            const it = list.find(x => x.id === p.id), now = Date.now();
            if (v.mine && v.mine !== it.mine) it.hist = [...(it.hist || []), { d: now, bpm: v.mine }].slice(-60);
            Object.assign(it, v, { d: now }); await save();
          } }),
          el("button", { class: "btn small danger", type: "button", text: "Borrar", onclick: async () => {
            if (!await confirmDialog("Borrar pieza", `¿Borrar «${p.name}» y su historial de tempos?`, "Borrar", true)) return;
            list.splice(list.findIndex(x => x.id === p.id), 1); await save();
          } }))));
  });
  root.append(box);
}
