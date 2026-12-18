// Fase 14 · Entrega A: pentagrama editable (las notas se escriben y la app las dibuja con VexFlow).
// VexFlow está en vendor/vexflow (en local, no se descarga nada de fuera) y se carga solo cuando hay un pentagrama.
// El dibujo sale en «unidades» de VexFlow (10 unidades = un espacio entre líneas) y se escala a puntos con k = sp / 10.
import { svg, clamp, num, uid } from "./util.js";
import { setNotesTabProvider } from "./vector.js";

/* ================= Datos ================= */
// o: { t:"notes", x, y, w, sp, clef:"g8"|"g", ts:"4/4", key:"C", tab:0|1, mm, ev:[{ d, dot, r, k:["c/4"], a:["#"] }] }
export const DURS = ["w", "h", "q", "8", "16"];
export const DUR_LABEL = { w: "Redonda", h: "Blanca", q: "Negra", 8: "Corchea", 16: "Semicorchea" };
const DUR_Q = { w: 4, h: 2, q: 1, 8: 0.5, 16: 0.25 }; // en negras
export const ACCS = ["", "#", "b", "n"];
export const KEYS = [
  ["C", "Do M / La m (sin alteraciones)"], ["G", "Sol M / Mi m (1 ♯)"], ["D", "Re M / Si m (2 ♯)"], ["A", "La M / Fa♯ m (3 ♯)"],
  ["E", "Mi M / Do♯ m (4 ♯)"], ["B", "Si M / Sol♯ m (5 ♯)"], ["F#", "Fa♯ M / Re♯ m (6 ♯)"],
  ["F", "Fa M / Re m (1 ♭)"], ["Bb", "Si♭ M / Sol m (2 ♭)"], ["Eb", "Mi♭ M / Do m (3 ♭)"], ["Ab", "La♭ M / Fa m (4 ♭)"],
  ["Db", "Re♭ M / Si♭ m (5 ♭)"], ["Gb", "Sol♭ M / Mi♭ m (6 ♭)"],
];
export const TS_LIST = ["2/4", "3/4", "4/4", "2/2", "3/8", "6/8", "9/8", "12/8"];
const TS_OK = /^([1-9]|1[0-6])\/(1|2|4|8|16)$/;
const KEY_RE = /^[a-g]\/[1-8]$/;
const LETTERS = "cdefgab";

export function defaultNotes(x, y, w, ts = "4/4") {
  return sanitizeNotesObj({ id: uid("o"), t: "notes", x, y, w, sp: 6, clef: "g8", ts: TS_OK.test(ts) ? ts : "4/4", key: "C", tab: 0, mm: 4, ev: [] });
}
export function sanitizeNotesObj(o, id = o?.id || uid("o")) {
  const N = (v, d = 0) => clamp(num(v, d), -5000, 5000);
  const ev = (Array.isArray(o?.ev) ? o.ev : []).slice(0, 3000).map(e => {
    if (!e || typeof e !== "object") return null;
    const d = DURS.includes(String(e.d)) ? String(e.d) : "q";
    const pairs = (Array.isArray(e.k) ? e.k : []).slice(0, 10).map((k, i) => [String(k).toLowerCase(), Array.isArray(e.a) && ACCS.includes(e.a[i]) ? e.a[i] : ""]).filter(([k]) => KEY_RE.test(k));
    const uniq = []; for (const p of pairs) if (!uniq.some(q => q[0] === p[0])) uniq.push(p);
    uniq.sort((p, q) => dia(p[0]) - dia(q[0])); // de grave a agudo
    const r = e.r ? 1 : 0;
    if (!r && !uniq.length) return null;
    return { d, dot: e.dot ? 1 : 0, r, k: r ? [] : uniq.map(p => p[0]), a: r ? [] : uniq.map(p => p[1]) };
  }).filter(Boolean);
  return {
    id, t: "notes", x: N(o?.x), y: N(o?.y), w: clamp(num(o?.w, 500), 80, 5000), sp: clamp(num(o?.sp, 6), 3, 16),
    clef: o?.clef === "g" ? "g" : "g8", ts: TS_OK.test(o?.ts || "") ? o.ts : "4/4",
    key: KEYS.some(([k]) => k === o?.key) ? o.key : "C", tab: o?.tab ? 1 : 0, mm: clamp(Math.round(num(o?.mm, 4)), 1, 64), ev,
  };
}

/* ================= Alturas ================= */
// índice diatónico (Do4 = 28): sirve para subir/bajar y para pasar de la posición en el pentagrama a la nota
export function dia(key) { const [l, o] = key.split("/"); return Number(o) * 7 + LETTERS.indexOf(l); }
export function fromDia(n) { n = clamp(Math.round(n), 7, 62); return `${LETTERS[((n % 7) + 7) % 7]}/${Math.floor(n / 7)}`; }
const TOP_LINE = dia("f/5"); // línea de arriba en clave de sol
export const evQuarters = (e) => DUR_Q[e.d] * (e.dot ? 1.5 : 1);
export function tsQuarters(ts) { const [n, d] = ts.split("/").map(Number); return n * 4 / d; }
const ES = { c: "Do", d: "Re", e: "Mi", f: "Fa", g: "Sol", a: "La", b: "Si" };
const ACC_TXT = { "#": "♯", b: "♭", n: "♮", "": "" };
export function keyLabel(k, a = "") { const [l, o] = k.split("/"); return `${ES[l]}${ACC_TXT[a] || ""}${o}`; }

// Reparte las figuras en compases: cuando una no cabe, empieza compás nuevo
export function splitMeasures(o) {
  const cap = tsQuarters(o.ts), out = [];
  let cur = [], sum = 0;
  o.ev.forEach((e, i) => {
    const q = evQuarters(e);
    if (cur.length && sum + q > cap + 1e-6) { out.push(cur); cur = []; sum = 0; }
    cur.push(i); sum += q;
    if (sum >= cap - 1e-6) { out.push(cur); cur = []; sum = 0; }
  });
  if (cur.length) out.push(cur);
  while (out.length < o.mm) out.push([]);
  return out;
}
// Lo que le falta a cada compás (para avisar en el editor)
export function measureFill(o) {
  const cap = tsQuarters(o.ts);
  return splitMeasures(o).map(m => ({ idx: m, q: m.reduce((s, i) => s + evQuarters(o.ev[i]), 0), cap }));
}

/* ================= Carga de VexFlow ================= */
let VF = null, loading = null;
const pending = new Set(); // dibujos provisionales a la espera de VexFlow
export const vexReady = () => Boolean(VF);
export function loadVex() {
  if (VF) return Promise.resolve(VF);
  loading ||= import("../vendor/vexflow/vexflow-bravura.js").then(() => {
    VF = window.Vex?.Flow;
    if (!VF) throw new Error("VexFlow no se ha cargado");
    for (const p of pending) { if (p.g.isConnected) { p.g.innerHTML = ""; fillNotesG(p.g, p.o); } }
    pending.clear();
    document.dispatchEvent(new CustomEvent("pt-vexflow-ready"));
    return VF;
  }).catch(e => { loading = null; throw e; });
  return loading;
}

/* ================= Maquetación y dibujo ================= */
const cache = new Map();
const CACHE_MAX = 80;
const keyOf = (o, opt) => JSON.stringify([o.w, o.sp, o.clef, o.ts, o.key, o.tab, o.mm, o.ev, opt?.sel ?? -1, opt?.selKey ?? -1, opt?.ins ?? -1]);
const STAVE_OPTS = { space_above_staff_ln: 3.5, space_below_staff_ln: 3.5, fill_style: "#000000" };
const TAB_OPTS = { space_above_staff_ln: 1, space_below_staff_ln: 2, fill_style: "#000000" };
const SEL = "#1d6fd6", SEL_KEY = "#e0442b";

function makeNote(e, opt, i) {
  const dur = e.d + (e.dot ? "d" : "") + (e.r ? "r" : "");
  const keys = e.r ? [e.d === "w" ? "d/5" : e.d === "h" ? "b/4" : "b/4"] : e.k;
  const n = new VF.StaveNote({ keys, duration: dur, clef: "treble", auto_stem: true });
  if (!e.r) e.a.forEach((a, j) => { if (a) n.addModifier(new VF.Accidental(a), j); });
  if (e.dot) VF.Dot.buildAndAttach([n], { all: true });
  if (opt?.sel === i) {
    n.setStyle({ fillStyle: SEL, strokeStyle: SEL });
    if (!e.r && opt.selKey >= 0 && opt.selKey < e.k.length) n.setKeyStyle(opt.selKey, { fillStyle: SEL_KEY, strokeStyle: SEL_KEY });
  }
  return n;
}

// Construye el dibujo: devuelve { g (en unidades), H, k, lines, pos }
function build(o, opt = {}) {
  const ck = keyOf(o, opt);
  if (cache.has(ck)) return cache.get(ck);
  const k = o.sp / 10, W = o.w / k;
  const measures = splitMeasures(o);
  const notes = o.ev.map((e, i) => makeNote(e, opt, i));
  const [num0, den0] = o.ts.split("/").map(Number);

  // ancho que necesita cada compás
  const need = measures.map(m => {
    if (!m.length) return 70;
    const v = new VF.Voice({ num_beats: num0, beat_value: den0 }).setMode(VF.Voice.Mode.SOFT).addTickables(m.map(i => notes[i]));
    const mw = new VF.Formatter().joinVoices([v]).preCalculateMinTotalWidth([v]);
    return Math.max(56, mw * 1.3 + 26);
  });
  // lo que ocupan clave, armadura y compás al principio de la línea
  const mods = (first) => {
    const s = new VF.Stave(0, 0, 400, STAVE_OPTS);
    s.addClef("treble", "default", o.clef === "g8" ? "8vb" : undefined).addKeySignature(o.key);
    if (first) s.addTimeSignature(o.ts);
    return s.getNoteStartX() - new VF.Stave(0, 0, 400, STAVE_OPTS).getNoteStartX();
  };
  const extra = [mods(true), mods(false)];
  // líneas: se llenan compás a compás
  const lines = [];
  let cur = [], used = 0;
  measures.forEach((m, mi) => {
    const avail = W - 2 - extra[lines.length ? 1 : 0];
    if (cur.length && used + need[mi] > avail) { lines.push(cur); cur = []; used = 0; }
    cur.push(mi); used += need[mi];
  });
  if (cur.length) lines.push(cur);

  // alturas de una línea
  const s0 = new VF.Stave(0, 0, 100, STAVE_OPTS);
  const staveH = s0.getBottomY();
  const t0 = new VF.TabStave(0, 0, 100, TAB_OPTS);
  const tabH = o.tab ? t0.getBottomY() : 0;
  const sysH = staveH + tabH + 4;
  const H = Math.max(1, lines.length * sysH);

  const div = document.createElement("div");
  const R = new VF.Renderer(div, VF.Renderer.Backends.SVG);
  R.resize(Math.ceil(W) + 2, Math.ceil(H) + 2);
  const ctx = R.getContext();
  const pos = new Array(o.ev.length);
  const outLines = [];
  const lastWithNotes = measures.reduce((a, m, i) => (m.length ? i : a), -1);

  lines.forEach((ms, li) => {
    const y = li * sysH;
    const ex = extra[li ? 1 : 0];
    const avail = W - 2 - ex;
    const sum = ms.reduce((s, mi) => s + need[mi], 0);
    const last = li === lines.length - 1;
    const padLine = ms.some(mi => !measures[mi].length); // compases vacíos (pauta para escribir): la línea se estira entera
    const f = !last || padLine || sum > avail * 0.72 ? avail / sum : Math.min(1.15, avail / sum);
    let x = 0;
    const L = { y, bars: [], top: 0, bottom: 0, tab: null, ms: [] };
    ms.forEach((mi, j) => {
      const w = need[mi] * f + (j === 0 ? ex : 0);
      const st = new VF.Stave(x, y, w, STAVE_OPTS);
      if (j === 0) { st.addClef("treble", "default", o.clef === "g8" ? "8vb" : undefined).addKeySignature(o.key); if (li === 0) st.addTimeSignature(o.ts); }
      else st.setBegBarType(VF.BarlineType.NONE);
      if (mi === measures.length - 1 && lastWithNotes >= 0) st.setEndBarType(VF.BarlineType.END);
      st.setContext(ctx).draw();
      if (j === 0) { L.top = st.getYForLine(0); L.bottom = st.getYForLine(4); L.bars.push(x); }
      L.bars.push(x + w);
      L.ms.push({ mi, x0: st.getNoteStartX(), x1: x + w });
      let tst = null;
      if (o.tab) {
        tst = new VF.TabStave(x, y + staveH, w, TAB_OPTS);
        if (j === 0) tst.addClef("tab"); else tst.setBegBarType(VF.BarlineType.NONE);
        if (mi === measures.length - 1 && lastWithNotes >= 0) tst.setEndBarType(VF.BarlineType.END);
        tst.setContext(ctx).draw();
        if (j === 0) L.tab = { ys: [0, 1, 2, 3, 4, 5].map(i => tst.getYForLine(i)), gap: tst.getYForLine(1) - tst.getYForLine(0) };
      }
      const m = measures[mi];
      if (m.length) {
        const mn = m.map(i => notes[i]);
        const v = new VF.Voice({ num_beats: num0, beat_value: den0 }).setMode(VF.Voice.Mode.SOFT).addTickables(mn);
        let beams = [];
        try { beams = VF.Beam.generateBeams(mn, { groups: VF.Beam.getDefaultBeamGroups(o.ts) }); } catch { beams = []; }
        new VF.Formatter().joinVoices([v]).format([v], Math.max(10, st.getNoteEndX() - st.getNoteStartX() - 12));
        v.draw(ctx, st);
        beams.forEach(b => b.setContext(ctx).draw());
        m.forEach(i => { const n = notes[i]; pos[i] = { li, mi, x: n.getAbsoluteX(), ys: n.getYs() }; });
      }
      x += w;
    });
    outLines.push(L);
  });

  const root = div.querySelector("svg");
  const g = svg("g", { fill: root.getAttribute("fill") || "black", stroke: root.getAttribute("stroke") || "black", "stroke-width": root.getAttribute("stroke-width") || "0.3" });
  while (root.firstChild) g.append(root.firstChild);
  const res = { g, H, k, lines: outLines, pos, measures };
  cache.set(ck, res);
  if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
  return res;
}

// Para la vista grande del editor de notas: el dibujo con la selección marcada
export function buildNotes(o, opt) { return build(o, opt); }

// Alto en puntos (sin VexFlow todavía: una estimación)
export function notesHeight(o) {
  if (VF) { try { return build(o).H * o.sp / 10; } catch { /* datos raros: estimación */ } }
  const per = (o.tab ? 22.5 : 11) * o.sp + 4;
  const lines = Math.max(1, Math.ceil(Math.max(o.mm, splitMeasures(o).length) / Math.max(1, Math.floor(o.w / (o.sp * 22)))));
  return lines * per;
}

// Pinta el pentagrama en el grupo g (en puntos de la hoja)
function fillNotesG(g, o) {
  const h = notesHeight(o);
  g.append(svg("rect", { x: o.x, y: o.y, width: o.w, height: h, fill: "transparent" })); // para poder tocarlo entre líneas
  if (!VF) {
    g.append(svg("rect", { x: o.x, y: o.y, width: o.w, height: h, fill: "#f4f6fb", stroke: "#b8c2d6", "stroke-width": 0.6, "stroke-dasharray": "3 2" }));
    const t = svg("text", { x: o.x + 8, y: o.y + 14, "font-size": 9, fill: "#667", "font-family": "Helvetica, Arial, sans-serif" });
    t.textContent = "Pentagrama (cargando…)";
    g.append(t);
    pending.add({ g, o });
    loadVex().catch(() => { t.textContent = "No se pudo cargar el dibujo de notas"; });
    return;
  }
  let R;
  try { R = build(o); } catch (e) {
    const t = svg("text", { x: o.x + 8, y: o.y + 14, "font-size": 9, fill: "#a33", "font-family": "Helvetica, Arial, sans-serif" });
    t.textContent = "No se pudo dibujar este pentagrama"; g.append(t); console.warn(e); return;
  }
  const wrap = svg("g", { transform: `translate(${o.x},${o.y}) scale(${R.k})` });
  wrap.append(R.g.cloneNode(true));
  g.append(wrap);
}
export function renderNotesInto(g, o) { fillNotesG(g, o); }

// Líneas de la TAB vacía (en puntos) para escribir los números con «Traste»
export function notesTabLines(o) {
  if (!o.tab || !VF) return [];
  try {
    const R = build(o), k = R.k;
    return R.lines.filter(L => L.tab).map(L => ({ ys: L.tab.ys.map(y => o.y + y * k), gap: L.tab.gap * k, x0: o.x, x1: o.x + o.w }));
  } catch { return []; }
}
// Barras de compás por línea (en puntos), para proponer los compases de la práctica
export function notesBars(o) {
  if (!VF) return [];
  try {
    const R = build(o), k = R.k;
    return R.lines.map(L => ({ top: o.y + L.top * k, bottom: o.y + (L.tab ? L.tab.ys[5] : L.bottom) * k, xs: L.bars.map(x => o.x + x * k) }));
  } catch { return []; }
}

setNotesTabProvider(notesTabLines);

/* ================= PDF vectorial ================= */
const NAMED = { black: "#000000", white: "#ffffff", none: "none" };
function colorOf(v) {
  if (!v) return null;
  v = String(v).trim().toLowerCase();
  if (NAMED[v]) return NAMED[v];
  if (/^#[0-9a-f]{3}$/.test(v)) return "#" + [...v.slice(1)].map(c => c + c).join("");
  if (/^#[0-9a-f]{6}$/.test(v)) return v;
  return "#000000";
}
export async function drawNotesPdf(page, o, H, toRgb) {
  await loadVex();
  const R = build(o), k = R.k;
  const walk = (node, inh) => {
    for (const el of node.children) {
      const st = {
        fill: el.hasAttribute("fill") ? colorOf(el.getAttribute("fill")) : inh.fill,
        stroke: el.hasAttribute("stroke") ? colorOf(el.getAttribute("stroke")) : inh.stroke,
        sw: el.hasAttribute("stroke-width") ? num(el.getAttribute("stroke-width"), inh.sw) : inh.sw,
      };
      const tag = el.tagName.toLowerCase();
      let d = null;
      if (tag === "path") d = el.getAttribute("d");
      else if (tag === "rect") {
        const x = num(el.getAttribute("x")), y = num(el.getAttribute("y")), w = num(el.getAttribute("width")), h = num(el.getAttribute("height"));
        if (w > 0 && h > 0) d = `M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x} ${y + h} Z`;
      }
      if (d) {
        const opts = { x: o.x, y: H - o.y, scale: k };
        if (st.fill && st.fill !== "none") opts.color = toRgb(st.fill);
        if (st.stroke && st.stroke !== "none" && st.sw > 0) { opts.borderColor = toRgb(st.stroke); opts.borderWidth = st.sw; }
        if (opts.color || opts.borderColor) page.drawSvgPath(d, opts);
      }
      if (el.children.length) walk(el, st);
    }
  };
  walk(R.g, { fill: colorOf(R.g.getAttribute("fill")), stroke: colorOf(R.g.getAttribute("stroke")), sw: num(R.g.getAttribute("stroke-width"), 0.3) });
}
