// Fase 14: pentagrama editable (las notas se escriben y la app las dibuja con VexFlow).
// Entrega A (11.21): figuras, silencios, alteraciones, acordes, TAB vacía.
// 11.22 (entregas A2 y B): compases del mismo ancho en todas las líneas y «compases por línea»; números de traste
// guardados DENTRO del pentagrama (van con él y se realinean solos); tresillos, ligaduras y dos voces; silencio de compás.
// VexFlow está en vendor/vexflow (en local, no se descarga nada de fuera) y se carga solo cuando hay un pentagrama.
// El dibujo sale en «unidades» de VexFlow (10 unidades = un espacio entre líneas) y se escala a puntos con k = sp / 10.
import { svg, clamp, num, uid } from "./util.js";
import { setNotesTabProvider } from "./vector.js";
import { sanitizeEntry, effVoltas, parseVolta, voltaLabel, playOrder, JUMPS } from "./music.js";

/* ================= Datos ================= */
// o: { t:"notes", x, y, w, sp, clef:"g8"|"g", ts:"4/4", key:"C", tab:0|1, mm, mpl:0..8 (0 = automático),
//      ev:[ voz 1 ], ev2:[ voz 2 (plicas abajo) ],
//      ch:{ [compás]: marcas } (11.24: mismo formato que las filas de «Compases» de ▶ Practicar — ts, bpm, rs, re, v (casilla),
//          segno, coda, toCoda, fine, jump, ferm, rit — y además key: cambio de armadura desde ese compás) }
// figura: { d, dot, r, k:["c/4"], a:["#"], tp:1 (tresillo), ti:1 (ligada a la siguiente), ms:1 (silencio de compás entero),
//           f:[[cuerda 1-6, "traste"]] (números de la TAB, van con la figura) }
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
export const MPL_MAX = 8;
const TS_OK = /^([1-9]|1[0-6])\/(1|2|4|8|16)$/;
const KEY_RE = /^[a-g]\/[1-8]$/;
const FRET_RE = /^[0-9xX()<>hpbrs~/\\.*]{1,4}$/; // 0-24, x, (5), <12>, 5h7…
const LETTERS = "cdefgab";

export function defaultNotes(x, y, w, ts = "4/4") {
  return sanitizeNotesObj({ id: uid("o"), t: "notes", x, y, w, sp: 6, clef: "g8", ts: TS_OK.test(ts) ? ts : "4/4", key: "C", tab: 0, mm: 4, mpl: 0, ev: [], ev2: [] });
}
export const cleanFret = (t) => { t = String(t ?? "").trim().slice(0, 4); return FRET_RE.test(t) ? t : ""; };
function sanitizeEv(e) {
  if (!e || typeof e !== "object") return null;
  const d = DURS.includes(String(e.d)) ? String(e.d) : "q";
  const pairs = (Array.isArray(e.k) ? e.k : []).slice(0, 10).map((k, i) => [String(k).toLowerCase(), Array.isArray(e.a) && ACCS.includes(e.a[i]) ? e.a[i] : ""]).filter(([k]) => KEY_RE.test(k));
  const uniq = []; for (const p of pairs) if (!uniq.some(q => q[0] === p[0])) uniq.push(p);
  uniq.sort((p, q) => dia(p[0]) - dia(q[0])); // de grave a agudo
  const r = e.r ? 1 : 0;
  if (!r && !uniq.length) return null;
  const out = { d, dot: e.dot ? 1 : 0, r, k: r ? [] : uniq.map(p => p[0]), a: r ? [] : uniq.map(p => p[1]) };
  if (r && e.ms) { out.ms = 1; out.d = "w"; out.dot = 0; } // silencio de compás entero
  else {
    if (e.tp) out.tp = 1;
    if (e.ti && !r) out.ti = 1;
  }
  const f = [];
  for (const x of Array.isArray(e.f) ? e.f.slice(0, 6) : []) {
    const s = Math.round(num(x?.[0], 0)), t = cleanFret(x?.[1]);
    if (s >= 1 && s <= 6 && t && !f.some(y => y[0] === s)) f.push([s, t]);
  }
  if (f.length) out.f = f.sort((p, q) => p[0] - q[0]);
  return out;
}
const sanitizeEvs = (a) => (Array.isArray(a) ? a : []).slice(0, 3000).map(sanitizeEv).filter(Boolean);
export function sanitizeNotesObj(o, id = o?.id || uid("o")) {
  const N = (v, d = 0) => clamp(num(v, d), -5000, 5000);
  const ev2 = sanitizeEvs(o?.ev2);
  return {
    id, t: "notes", x: N(o?.x), y: N(o?.y), w: clamp(num(o?.w, 500), 80, 5000), sp: clamp(num(o?.sp, 6), 3, 16),
    clef: o?.clef === "g" ? "g" : "g8", ts: TS_OK.test(o?.ts || "") ? o.ts : "4/4",
    key: KEYS.some(([k]) => k === o?.key) ? o.key : "C", tab: o?.tab ? 1 : 0, mm: clamp(Math.round(num(o?.mm, 4)), 1, 64),
    mpl: clamp(Math.round(num(o?.mpl, 0)), 0, MPL_MAX), ev: sanitizeEvs(o?.ev), ...(ev2.length ? { ev2 } : {}),
    ...(o?.bpm ? { bpm: clamp(Math.round(num(o.bpm, 80)), 20, 300) } : {}),
    ...sanitizeMarks(o?.ch),
  };
}
export const voiceEvs = (o, v) => (v ? (o.ev2 ||= []) : o.ev);
// 11.24: marcas por compás (cambio de compás o armadura, repeticiones, casillas, saltos)
function sanitizeMarks(ch) {
  const out = {};
  for (const [k, v] of Object.entries(ch && typeof ch === "object" ? ch : {})) {
    const i = Math.round(num(k, -1)); if (i < 0 || i > 999 || !v || typeof v !== "object") continue;
    const e = sanitizeEntry(v);
    if (KEYS.some(([kk]) => kk === v.key)) e.key = v.key;
    if (Object.keys(e).length) out[i] = e;
  }
  return Object.keys(out).length ? { ch: out } : {};
}
// Compás y armadura que valen en el compás mi
export function tsAt(o, mi) { let b = -1, ts = o.ts; for (const [k, e] of Object.entries(o.ch || {})) if (e.ts && +k <= mi && +k > b) { b = +k; ts = e.ts; } return ts; }
export function keyAt(o, mi) { let b = -1, key = o.key; for (const [k, e] of Object.entries(o.ch || {})) if (e.key && +k <= mi && +k > b) { b = +k; key = e.key; } return key; }
export const capAt = (o, mi) => tsQuarters(tsAt(o, mi));

/* ================= Alturas ================= */
// índice diatónico (Do4 = 28): sirve para subir/bajar y para pasar de la posición en el pentagrama a la nota
export function dia(key) { const [l, o] = key.split("/"); return Number(o) * 7 + LETTERS.indexOf(l); }
export function fromDia(n) { n = clamp(Math.round(n), 7, 62); return `${LETTERS[((n % 7) + 7) % 7]}/${Math.floor(n / 7)}`; }
export function tsQuarters(ts) { const [n, d] = ts.split("/").map(Number); return n * 4 / d; }
export const evQuarters = (e, cap = 4) => (e.ms ? cap : DUR_Q[e.d] * (e.dot ? 1.5 : 1) * (e.tp ? 2 / 3 : 1));
const ES = { c: "Do", d: "Re", e: "Mi", f: "Fa", g: "Sol", a: "La", b: "Si" };
const ACC_TXT = { "#": "♯", b: "♭", n: "♮", "": "" };
export function keyLabel(k, a = "") { const [l, o] = k.split("/"); return `${ES[l]}${ACC_TXT[a] || ""}${o}`; }

// Reparte las figuras de una voz en compases: cuando una no cabe, empieza compás nuevo
export function splitVoice(o, v = 0) {
  const out = [], list = v ? (o.ev2 || []) : o.ev, has = Object.values(o.ch || {}).some(e => e.ts);
  const capOf = (mi) => (has ? capAt(o, mi) : tsQuarters(o.ts)); // 11.24: cada compás con su compás (3/4, 6/8…)
  let cur = [], sum = 0, cap = capOf(0);
  list.forEach((e, i) => {
    const q = evQuarters(e, cap);
    if (cur.length && sum + q > cap + 1e-6) { out.push(cur); cur = []; sum = 0; cap = capOf(out.length); }
    cur.push(i); sum += e.ms ? cap : q;
    if (sum >= cap - 1e-6) { out.push(cur); cur = []; sum = 0; cap = capOf(out.length); }
  });
  if (cur.length) out.push(cur);
  return out;
}
// Compases de las dos voces: m[v][compás] = índices de esa voz
export function splitAll(o) {
  const a = splitVoice(o, 0), b = splitVoice(o, 1);
  const n = Math.max(a.length, b.length, o.mm);
  while (a.length < n) a.push([]);
  while (b.length < n) b.push([]);
  return { m: [a, b], n };
}
export function splitMeasures(o) { return splitAll(o).m[0]; } // compatibilidad (voz 1)
// Lo que lleva cada compás de cada voz (para avisar en el editor)
export function measureFill(o, v = 0) {
  const list = v ? (o.ev2 || []) : o.ev;
  return splitAll(o).m[v].map((m, mi) => { const cap = capAt(o, mi); return { idx: m, q: m.reduce((s, i) => s + evQuarters(list[i], cap), 0), cap }; });
}
// Cuántas figuras hay hasta el compás n (para rellenar con silencios al escribir más adelante)
export function measureStart(o, v, mi) {
  const m = splitAll(o).m[v];
  for (let j = mi; j < m.length; j++) if (m[j].length) return m[j][0];
  return (v ? (o.ev2 || []) : o.ev).length;
}

/* ================= Traste sugerido (guitarra, afinación normal, escritura de guitarra) ================= */
const SEMI = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const OPEN = [0, 76, 71, 67, 62, 57, 52]; // cuerdas 1-6 al aire, en altura escrita (Mi5, Si4, Sol4, Re4, La3, Mi3)
const SHARPS = "fcgdaeb", FLATS = "beadgcf";
const KEY_ACC = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, "F#": 6, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6 };
function midiOf(k, a, key) {
  const [l, oc] = k.split("/");
  let acc = a === "#" ? 1 : a === "b" ? -1 : a === "n" ? 0 : null;
  if (acc === null) { const n = KEY_ACC[key] || 0; acc = n > 0 && SHARPS.slice(0, n).includes(l) ? 1 : n < 0 && FLATS.slice(0, -n).includes(l) ? -1 : 0; }
  return (Number(oc) + 1) * 12 + SEMI[l] + acc;
}
export function suggestFret(o, e, s, key = o.key) {
  if (!e || e.r) return "";
  const used = new Set((e.f || []).filter(([ss]) => ss !== s).map(([ss, t]) => /^\d+$/.test(t) ? OPEN[ss] + Number(t) : -1));
  let best = null;
  e.k.forEach((k, i) => {
    const m = midiOf(k, e.a[i], key), fr = m - OPEN[s];
    if (fr < 0 || fr > 19) return;
    const score = (used.has(m) ? 100 : 0) + fr;
    if (!best || score < best.score) best = { fr, score };
  });
  return best ? String(best.fr) : "";
}

/* ================= 11.23: lo que suena ================= */
// Cada figura con su momento (en negras desde el principio), duración y notas MIDI que suenan.
// - Una alteración vale hasta el final del compás para esa misma nota (misma línea o espacio).
// - La armadura se aplica a las notas sin alteración.
// - Sol 8ª baja (la clave de la guitarra) suena una octava más grave de lo escrito.
// - Las ligaduras alargan la nota y la siguiente igual no se vuelve a tocar.
// Devuelve { ev: [{ v, i, mi, t, q, notes:[{ m, dur, hold }] }], len, cap, nm }
export function notesTimeline(o, { linear = false } = {}) {
  const oct = o.clef === "g8" ? 12 : 0;
  const { m: M, n: NM } = splitAll(o);
  // compases que tienen algo (los vacíos del final no suenan)
  let nm = 0; for (let mi = 0; mi < NM; mi++) if (M[0][mi].length || M[1][mi].length) nm = mi + 1;
  // cada compás: sus figuras con su momento dentro del compás
  const meas = [];
  for (let mi = 0; mi < nm; mi++) {
    const cap = capAt(o, mi), key = keyAt(o, mi), items = [];
    for (let v = 0; v < 2; v++) {
      const list = v ? (o.ev2 || []) : o.ev;
      let t = 0; const carry = {}; // alteraciones del compás: "c/5" → "#"
      for (const i of M[v][mi]) {
        const e = list[i], q = e.ms ? cap : evQuarters(e, cap);
        const notes = e.r ? [] : e.k.map((k, j) => {
          let a = e.a[j] || "";
          if (a) carry[k] = a; else if (carry[k]) a = carry[k];
          return { m: midiOf(k, a, key) - oct, dur: q, hold: false };
        });
        items.push({ v, i, off: t, q, notes, ti: Boolean(e.ti) });
        t += q;
      }
    }
    meas.push({ mi, cap, ts: tsAt(o, mi), items });
  }
  // orden en que suenan: con repeticiones, casillas y saltos (o seguido, con linear)
  const order = linear ? meas.map((_, mi) => mi) : playOrder(meas.map(x => ({ mk: o.ch?.[x.mi] || null }))).map(x => x.m);
  const out = [], bars = [];
  let t0 = 0;
  for (const mi of order) {
    const ms = meas[mi];
    bars.push({ mi, t: t0, cap: ms.cap, ts: ms.ts });
    for (const it of ms.items) out.push({ v: it.v, i: it.i, mi, t: t0 + it.off, off: it.off, q: it.q, ti: it.ti, notes: it.notes.map(n => ({ ...n })) });
    t0 += ms.cap;
  }
  // ligaduras (en el orden en que suena): la nota sigue sonando y la de después no se ataca
  for (let v = 0; v < 2; v++) {
    const vo = out.filter(e => e.v === v).sort((a, b) => a.t - b.t);
    for (let j = 0; j < vo.length - 1; j++) {
      const a = vo[j], b = vo[j + 1];
      if (!a.ti) continue;
      for (const n of a.notes) {
        const nb = b.notes.find(x => x.m === n.m && !x.hold);
        if (!nb) continue;
        const head = n.head || n;
        head.dur += nb.dur; nb.hold = true; nb.head = head;
      }
    }
  }
  out.sort((a, b) => a.t - b.t || a.v - b.v);
  for (const e of out) for (const n of e.notes) delete n.head;
  return { ev: out, len: t0, cap: tsQuarters(o.ts), nm, bars, order };
}
export const midiOfKey = (o, k, a = "", key = o.key) => midiOf(k, a, key) - (o.clef === "g8" ? 12 : 0);

/* ================= Carga de VexFlow ================= */
let VF = null, loading = null;
const pending = new Set(); // dibujos provisionales a la espera de VexFlow
export const vexReady = () => Boolean(VF);
export function loadVex() {
  if (VF) return Promise.resolve(VF);
  loading ||= import("../vendor/vexflow/vexflow-bravura.js").then(() => {
    VF = window.Vex?.Flow;
    if (!VF) throw new Error("VexFlow no se ha cargado");
    for (const p of pending) {
      if (!p.g.isConnected) continue;
      // 11.22: se conserva el recorte (clipPath) que el objeto pueda llevar; antes se borraba y un trozo tapado volvía a verse
      [...p.g.childNodes].forEach(c => { if (c.nodeName.toLowerCase() !== "clippath") c.remove(); });
      fillNotesG(p.g, p.o);
    }
    pending.clear();
    document.dispatchEvent(new CustomEvent("pt-vexflow-ready"));
    return VF;
  }).catch(e => { loading = null; throw e; });
  return loading;
}

/* ================= Maquetación y dibujo ================= */
const cache = new Map();
const CACHE_MAX = 80;
const keyOf = (o, opt) => JSON.stringify([o.w, o.sp, o.clef, o.ts, o.key, o.tab, o.mm, o.mpl, o.ev, o.ev2 || [], o.ch || null, opt?.sel || null, opt?.selKey ?? -1, opt?.guides ? 1 : 0, opt?.legacy ? 1 : 0]);
const STAVE_OPTS = { space_above_staff_ln: 3.5, space_below_staff_ln: 3.5, fill_style: "#000000" };
const TAB_OPTS = { space_above_staff_ln: 1, space_below_staff_ln: 2, fill_style: "#000000" };
const SEL = "#1d6fd6", SEL_KEY = "#e0442b";
export const AUTO_MAX = 4; // en automático, como mucho 4 compases por línea

function restKey(e, v, two) {
  if (!two) return e.d === "w" ? "d/5" : "b/4";
  if (v === 0) return e.d === "w" || e.ms ? "f/5" : "d/5";
  return e.d === "w" || e.ms ? "g/4" : "f/4";
}
function makeNote(e, v, two, opt, i) {
  const dur = e.ms ? "wr" : e.d + (e.dot ? "d" : "") + (e.r ? "r" : "");
  const keys = e.r ? [restKey(e, v, two)] : e.k;
  const conf = { keys, duration: dur, clef: "treble" };
  if (e.ms) conf.align_center = true;
  if (two) { conf.auto_stem = false; conf.stem_direction = v === 0 ? 1 : -1; } else conf.auto_stem = true;
  const n = new VF.StaveNote(conf);
  if (!e.r) e.a.forEach((a, j) => { if (a) n.addModifier(new VF.Accidental(a), j); });
  if (e.dot) VF.Dot.buildAndAttach([n], { all: true });
  const s = opt?.sel;
  if (s && s.v === v && i >= s.a && i <= s.b) {
    n.setStyle({ fillStyle: SEL, strokeStyle: SEL });
    if (s.a === s.b && !e.r && opt.selKey >= 0 && opt.selKey < e.k.length) n.setKeyStyle(opt.selKey, { fillStyle: SEL_KEY, strokeStyle: SEL_KEY });
  }
  return n;
}
// Tresillos: figuras seguidas marcadas como tresillo, dentro del mismo compás, de 3 en 3 (en la figura más corta)
function tupletGroups(list, idx) {
  const groups = []; let g = [], acc = 0, mn = Infinity;
  const close = () => { if (g.length) groups.push(g); g = []; acc = 0; mn = Infinity; };
  for (const i of idx) {
    const e = list[i];
    if (!e.tp || e.ms) { close(); continue; }
    const q = DUR_Q[e.d] * (e.dot ? 1.5 : 1);
    g.push(i); acc += q; mn = Math.min(mn, DUR_Q[e.d]);
    if (acc >= 3 * mn - 1e-6) close();
  }
  close();
  return groups;
}
const headX = (n) => { try { return (n.getNoteHeadBeginX() + n.getNoteHeadEndX()) / 2; } catch { return n.getAbsoluteX() + 6; } };

// Construye el dibujo: devuelve { g (en unidades), H, k, lines, pos:[voz1, voz2], m, n, per }
function build(o, opt = {}) {
  const ck = keyOf(o, opt);
  if (cache.has(ck)) return cache.get(ck);
  const k = o.sp / 10, W = o.w / k;
  const { m: M, n: NM } = splitAll(o);
  const lists = [o.ev, o.ev2 || []];
  const two = lists[1].length > 0;
  const notes = lists.map((list, v) => list.map((e, i) => makeNote(e, v, two, opt, i)));
  const tsOf = (mi) => tsAt(o, mi);
  // tresillos: se crean una sola vez (cambian la duración de sus notas)
  const tuplets = [];
  for (let v = 0; v < 2; v++) for (let mi = 0; mi < NM; mi++) for (const gr of tupletGroups(lists[v], M[v][mi])) {
    try { tuplets.push({ v, mi, t: new VF.Tuplet(gr.map(i => notes[v][i]), { num_notes: 3, notes_occupied: 2, bracketed: true }) }); } catch { /* grupo raro */ }
  }
  const voicesOf = (mi) => { const [nb, bv] = tsOf(mi).split("/").map(Number); return [0, 1].filter(v => M[v][mi].length).map(v => ({ v, vo: new VF.Voice({ num_beats: nb, beat_value: bv }).setMode(VF.Voice.Mode.SOFT).addTickables(M[v][mi].map(i => notes[v][i])) })); };
  // 11.24: marcas de cada compás (cambios, repeticiones, casillas)
  const CH = opt.legacy ? {} : (o.ch || {});
  const mk = (mi) => CH[mi] || {};
  const vol = effVoltas(Array.from({ length: NM }, (_, mi) => mk(mi)));

  // ancho que necesita cada compás
  const need = [];
  for (let mi = 0; mi < NM; mi++) {
    const vs = voicesOf(mi);
    if (!vs.length) { need.push(70); continue; }
    const mw = new VF.Formatter().joinVoices(vs.map(x => x.vo)).preCalculateMinTotalWidth(vs.map(x => x.vo));
    need.push(opt.legacy ? Math.max(56, mw * 1.3 + 26) : Math.max(50, mw * 0.8 + 14)); // 11.22: VexFlow pide mucho sitio; con un 80 % se lee bien y caben más compases por línea
  }
  // lo que ocupan clave, armadura y compás al principio de la línea
  const plainX = new VF.Stave(0, 0, 400, STAVE_OPTS).getNoteStartX();
  const mods = (first, key = o.key) => {
    const s = new VF.Stave(0, 0, 400, STAVE_OPTS);
    s.addClef("treble", "default", o.clef === "g8" ? "8vb" : undefined).addKeySignature(key);
    if (first) s.addTimeSignature(tsOf(0));
    return s.getNoteStartX() - plainX;
  };
  const keysUsed = [...new Set([o.key, ...Object.values(CH).map(e => e.key).filter(Boolean)])];
  const ex0 = Math.max(mods(true), ...keysUsed.map(k => mods(false, k))) + 4;
  // 11.24: lo que añade a un compás un cambio de armadura o de compás, o el «‖:» (dentro de la línea o al empezarla)
  const addMods = (st, mi, lineStart, li) => {
    const e = mk(mi), key = keyAt(o, mi), prevKey = mi > 0 ? keyAt(o, mi - 1) : key;
    if (lineStart) {
      st.addClef("treble", "default", o.clef === "g8" ? "8vb" : undefined).addKeySignature(key, e.key && mi > 0 && prevKey !== key ? prevKey : undefined);
      if (li === 0 || (e.ts && mi > 0)) st.addTimeSignature(tsOf(mi));
    } else {
      if (e.key && prevKey !== key) st.addKeySignature(key, prevKey);
      if (e.ts && mi > 0) st.addTimeSignature(tsOf(mi));
    }
    if (e.rs) st.setBegBarType(VF.BarlineType.REPEAT_BEGIN); else if (!lineStart) st.setBegBarType(VF.BarlineType.NONE);
  };
  const extraOf = (mi, lineStart, li) => {
    if (opt.legacy) return 0;
    const st = new VF.Stave(0, 0, 400, STAVE_OPTS); addMods(st, mi, lineStart, li);
    return Math.max(0, st.getNoteStartX() - plainX - (lineStart ? ex0 - 4 : 0) + (mk(mi).rs ? 4 : 0));
  };
  // 11.22: todos los compases miden lo mismo en todas las líneas (las barras quedan en columna)
  const availU = Math.max(60, W - 2 - ex0);
  const maxNeed = Math.max(...need);
  const per = o.mpl > 0 ? o.mpl : clamp(Math.min(Math.floor(availU / maxNeed), NM), 1, AUTO_MAX);
  const u = availU / per;
  let lines = [];
  for (let i = 0; i < NM; i += per) lines.push(Array.from({ length: Math.min(per, NM - i) }, (_, j) => i + j));
  // 11.24: en una línea con cambios, los compases ceden lo justo para que quepan sus signos
  const lineGeo = lines.map((ms, li) => {
    const ex = ms.map((mi, j) => extraOf(mi, j === 0, li));
    const uL = (availU - ex.reduce((a, b) => a + b, 0)) / per;
    let x = 0;
    return ms.map((mi, j) => { const w = (j === 0 ? ex0 : 0) + ex[j] + uL, r = { x, w }; x += w; return r; });
  });
  const tight = need.map(x => x > u * 1.02); // compás apretado (con «compases por línea» fijado a mano)
  // maquetación de la 11.21 (anchos según las notas): solo para colocar en su nota los números de traste sueltos de entonces
  let geo = null;
  if (opt.legacy) {
    const ex = [mods(true), mods(false)];
    lines = []; let cur = [], used = 0;
    for (let mi = 0; mi < NM; mi++) {
      const avail = W - 2 - ex[lines.length ? 1 : 0];
      if (cur.length && used + need[mi] > avail) { lines.push(cur); cur = []; used = 0; }
      cur.push(mi); used += need[mi];
    }
    if (cur.length) lines.push(cur);
    geo = lines.map((ms, li) => {
      const exl = ex[li ? 1 : 0], avail = W - 2 - exl, sum = ms.reduce((a, mi) => a + need[mi], 0);
      const pad = ms.some(mi => !M[0][mi].length && !M[1][mi].length);
      const f = li < lines.length - 1 || pad || sum > avail * 0.72 ? avail / sum : Math.min(1.15, avail / sum);
      let x = 0; return ms.map((mi, j) => { const w = need[mi] * f + (j === 0 ? exl : 0), r = { x, w }; x += w; return r; });
    });
  }

  // alturas de una línea
  const s0 = new VF.Stave(0, 0, 100, STAVE_OPTS);
  const staveH = s0.getBottomY();
  const t0 = new VF.TabStave(0, 0, 100, TAB_OPTS);
  const tabH = o.tab ? t0.getBottomY() : 0;
  // notas muy graves (el bajo de la voz 2 con plicas abajo): se separa la TAB lo justo para que no la pisen
  let maxY = -Infinity;
  for (let v = 0; v < 2; v++) for (const e of lists[v]) if (!e.r) for (const kk of e.k) maxY = Math.max(maxY, s0.getYForLine(0) + (dia("f/5") - dia(kk)) * 5 + (two && v === 1 ? 36 : 8));
  const low = !opt.legacy && Number.isFinite(maxY) ? Math.max(0, Math.ceil(maxY - staveH + 6)) : 0;
  const sysH = staveH + low + tabH + 4;
  // notas muy agudas en la primera línea: se baja todo lo justo para que plicas, barras y tresillos no se salgan por arriba
  let minY = Infinity;
  for (const mi of lines[0] || []) for (let v = 0; v < 2; v++) for (const i of M[v][mi]) { const e = lists[v][i]; if (!e.r) for (const kk of e.k) minY = Math.min(minY, s0.getYForLine(0) + (dia("f/5") - dia(kk)) * 5); }
  let top0 = !opt.legacy && Number.isFinite(minY) ? Math.max(0, Math.ceil(46 - minY)) : 0;
  // 11.24: casillas o textos (Fine, D.C., ♩ =…) en la primera línea: un poco más de sitio arriba
  if (!opt.legacy && (lines[0] || []).some(mi => vol[mi] || ["segno", "coda", "bpm", "rit", "fine", "toCoda", "jump", "ferm"].some(k => mk(mi)[k]))) top0 = Math.max(top0, vol.some(Boolean) ? 14 : 6);
  const H = Math.max(1, top0 + lines.length * sysH);

  const div = document.createElement("div");
  const R = new VF.Renderer(div, VF.Renderer.Backends.SVG);
  R.resize(Math.ceil(W) + 2, Math.ceil(H) + 2);
  const ctx = R.getContext();
  const pos = [new Array(lists[0].length), new Array(lists[1].length)];
  const outLines = [];
  const lastWithNotes = Math.max(M[0].reduce((a, m, i) => (m.length ? i : a), -1), M[1].reduce((a, m, i) => (m.length ? i : a), -1));
  const extras = []; // textos y guías propios (traste, número de compás): se dibujan al final, encima

  lines.forEach((ms, li) => {
    const y = top0 + li * sysH;
    const L = { y, bars: [], top: 0, bottom: 0, tab: null, ms: [] };
    ms.forEach((mi, j) => {
      const x = geo ? geo[li][j].x : lineGeo[li][j].x, w = geo ? geo[li][j].w : lineGeo[li][j].w;
      const st = new VF.Stave(x, y, w, STAVE_OPTS);
      if (geo) { if (j === 0) { st.addClef("treble", "default", o.clef === "g8" ? "8vb" : undefined).addKeySignature(o.key); if (li === 0) st.addTimeSignature(o.ts); } else st.setBegBarType(VF.BarlineType.NONE); }
      else addMods(st, mi, j === 0, li);
      const e = mk(mi);
      if (e.re) st.setEndBarType(VF.BarlineType.REPEAT_END);
      else if (mi === NM - 1 && lastWithNotes >= 0) st.setEndBarType(VF.BarlineType.END);
      if (vol[mi]) { // casilla 1.ª / 2.ª
        const b0 = mi === 0 || vol[mi - 1] !== vol[mi] || j === 0, b1 = mi === NM - 1 || vol[mi + 1] !== vol[mi] || j === ms.length - 1;
        const T = VF.VoltaType, first = mi === 0 || vol[mi - 1] !== vol[mi];
        try { st.setVoltaType(b0 && b1 ? T.BEGIN_END : b0 ? T.BEGIN : b1 ? T.END : T.MID, first ? voltaLabel(vol[mi]) : "", 28); } catch { /* sin casilla */ }
      }
      st.setContext(ctx).draw();
      // textos de saltos y tempo, encima del compás
      const above = vol[mi] ? 24 : 12;
      const txt = (t, xx, anchor, it = true) => extras.push({ kind: "t", x: xx, y: st.getYForLine(0) - above, fs: 10, text: t, anchor, fill: "#000", it });
      let tx = st.getNoteStartX() + (vol[mi] && (mi === 0 || vol[mi - 1] !== vol[mi]) ? 26 : 0); // detrás del número de la casilla
      const put = (t, it = false) => { txt(t, tx, "start", it); tx += t.length * 6 + 8; };
      if (e.segno) put("𝄋 Segno");
      if (e.coda) put("𝄌 Coda");
      if (e.bpm) put(`♩=${e.bpm}`);
      if (e.rit) put(e.rit.k === "rit" ? "rit." : "accel.", true);
      const endT = [e.fine && "Fine", e.toCoda && "To Coda 𝄌", e.jump && JUMPS[e.jump], e.ferm && "𝄐"].filter(Boolean).join("  ");
      if (endT) txt(endT, x + w - 3, "end");
      if (j === 0) {
        L.top = st.getYForLine(0); L.bottom = st.getYForLine(4); L.bars.push(x);
        if (li > 0) extras.push({ kind: "t", x: 1, y: L.top - 9, fs: 9, text: String(mi + 1), anchor: "start", fill: "#444" }); // número de compás
      }
      L.bars.push(x + w);
      L.ms.push({ mi, x0: st.getNoteStartX(), x1: x + w, tight: tight[mi] });
      if (o.tab) {
        const tst = new VF.TabStave(x, y + staveH + low, w, TAB_OPTS);
        if (j === 0) tst.addClef("tab"); else tst.setBegBarType(VF.BarlineType.NONE);
        if (!geo) { // misma anchura de signos que el pentagrama de encima, para que las notas caigan en su sitio
          const pad = st.getNoteStartX() - x - (tst.getNoteStartX() - x);
          if (pad > 0.5) tst.setNoteStartX(tst.getNoteStartX() + pad);
          if (mk(mi).rs) tst.setBegBarType(VF.BarlineType.REPEAT_BEGIN);
        }
        if (mk(mi).re && !geo) tst.setEndBarType(VF.BarlineType.REPEAT_END);
        else if (mi === NM - 1 && lastWithNotes >= 0) tst.setEndBarType(VF.BarlineType.END);
        tst.setContext(ctx).draw();
        if (j === 0) L.tab = { ys: [0, 1, 2, 3, 4, 5].map(i => tst.getYForLine(i)), gap: tst.getYForLine(1) - tst.getYForLine(0) };
      }
      const vs = voicesOf(mi);
      if (vs.length) {
        const beams = [];
        for (const { v } of vs) {
          const mn = M[v][mi].map(i => notes[v][i]);
          try { beams.push(...VF.Beam.generateBeams(mn, { groups: VF.Beam.getDefaultBeamGroups(tsOf(mi)), ...(two ? { stem_direction: v === 0 ? 1 : -1, maintain_stem_directions: true } : {}) })); } catch { /* sin barras */ }
        }
        new VF.Formatter().joinVoices(vs.map(x => x.vo)).format(vs.map(x => x.vo), Math.max(10, st.getNoteEndX() - st.getNoteStartX() - 12), { stave: st }); // stave: centra el silencio de compás
        vs.forEach(x => x.vo.draw(ctx, st));
        beams.forEach(b => b.setContext(ctx).draw());
        tuplets.filter(t => t.mi === mi).forEach(t => { try { t.t.setContext(ctx).draw(); } catch { /* sin tresillo */ } });
        for (const { v } of vs) M[v][mi].forEach(i => { const n = notes[v][i]; pos[v][i] = { li, mi, x: headX(n), x0: n.getAbsoluteX(), ys: n.getYs() }; });
      }
    });
    outLines.push(L);
  });

  // ligaduras de prolongación (también de una línea a la siguiente)
  for (let v = 0; v < 2; v++) lists[v].forEach((e, i) => {
    const nx = lists[v][i + 1];
    if (!e.ti || e.r || !nx || nx.r || !pos[v][i] || !pos[v][i + 1]) return;
    const fi = [], la = [];
    e.k.forEach((kk, a) => { const b = nx.k.indexOf(kk); if (b >= 0) { fi.push(a); la.push(b); } });
    if (!fi.length) return;
    try {
      if (pos[v][i].li === pos[v][i + 1].li) new VF.StaveTie({ first_note: notes[v][i], last_note: notes[v][i + 1], first_indices: fi, last_indices: la }).setContext(ctx).draw();
      else {
        new VF.StaveTie({ first_note: notes[v][i], last_note: null, first_indices: fi, last_indices: fi }).setContext(ctx).draw();
        new VF.StaveTie({ first_note: null, last_note: notes[v][i + 1], first_indices: la, last_indices: la }).setContext(ctx).draw();
      }
    } catch { /* sin ligadura */ }
  });

  // números de traste: van con su figura, centrados en la cuerda
  const frets = [];
  if (o.tab) for (let v = 0; v < 2; v++) lists[v].forEach((e, i) => {
    const p = pos[v][i], L = p && outLines[p.li];
    if (!e.f || !L?.tab) return;
    for (const [s, t] of e.f) frets.push({ v, i, s, x: p.x, y: L.tab.ys[s - 1], text: t });
  });
  const fs = 15;
  // guías: una línea suave por figura, del pentagrama a la TAB (solo en el panel de notas)
  if (opt.guides && o.tab) for (let v = 0; v < 2; v++) pos[v].forEach(p => { if (p) { const L = outLines[p.li]; extras.push({ kind: "guide", x: p.x, y1: L.top - 4, y2: L.tab.ys[5] + 4 }); } });
  frets.forEach(f => extras.push({ kind: "t", x: f.x, y: f.y, fs, text: f.text, anchor: "middle", bg: true, fill: "#000" }));

  const root = div.querySelector("svg");
  const g = svg("g", { fill: root.getAttribute("fill") || "black", stroke: root.getAttribute("stroke") || "black", "stroke-width": root.getAttribute("stroke-width") || "0.3" });
  while (root.firstChild) g.append(root.firstChild);
  for (const x of extras) {
    if (x.kind === "guide") { g.append(svg("line", { x1: x.x, y1: x.y1, x2: x.x, y2: x.y2, stroke: "#7fb2ee", "stroke-width": 0.8, "stroke-dasharray": "3 2", class: "nt-guide" })); continue; }
    const w = x.text.length * x.fs * 0.6 + 2;
    if (x.bg) g.append(svg("rect", { x: x.x - w / 2, y: x.y - x.fs * 0.52, width: w, height: x.fs * 1.04, fill: "#ffffff", stroke: "none" }));
    const t = svg("text", { x: x.x, y: x.y + (x.anchor === "middle" ? x.fs * 0.35 : 0), "font-size": x.fs, "font-family": "Helvetica, Arial, sans-serif", fill: x.fill, stroke: "none", "text-anchor": x.anchor, ...(x.it ? { "font-style": "italic", "font-weight": "bold" } : {}),
      "data-fs": x.fs, "data-anchor": x.anchor, "data-x": x.x, "data-y": x.y + (x.anchor === "middle" ? x.fs * 0.35 : 0) });
    t.textContent = x.text;
    g.append(t);
  }
  const res = { g, H, k, lines: outLines, pos, m: M, n: NM, per, frets, two, tight };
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
  const nm = Math.max(o.mm, splitVoice(o, 0).length, splitVoice(o, 1).length);
  const perLine = o.mpl || Math.min(AUTO_MAX, Math.max(1, Math.floor(o.w / (o.sp * 22))));
  return Math.max(1, Math.ceil(nm / perLine)) * per;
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

/* ================= Números de traste dentro del pentagrama ================= */
// Columna (figura) y cuerda más cercanas a un punto de la hoja: { v, i, s, x, y, gap, size, text, suggest }
export function notesFretSlot(o, p, tol = 0.6, legacy = false) {
  if (!o.tab || !VF) return null;
  let R; try { R = build(o, legacy ? { legacy: true } : {}); } catch { return null; }
  const k = R.k, ux = (p.x - o.x) / k, uy = (p.y - o.y) / k;
  let li = -1, s = 0, bd = Infinity;
  R.lines.forEach((L, j) => L.tab?.ys.forEach((y, q) => { const d = Math.abs(uy - y); if (d < bd) { bd = d; li = j; s = q + 1; } }));
  if (li < 0 || bd > R.lines[li].tab.gap * tol) return null;
  const L = R.lines[li];
  let best = null;
  for (let v = 0; v < 2; v++) R.pos[v].forEach((q, i) => {
    if (!q || q.li !== li) return;
    let d = Math.abs(q.x - ux);
    if (R.two) d += (v === 0 ? (s >= 4 ? 1.5 : 0) : (s <= 3 ? 1.5 : 0)); // misma columna en las dos voces: graves a la voz 2
    if (!best || d < best.d) best = { d, v, i, x: q.x };
  });
  if (!best || best.d > 40) return null;
  const e = (best.v ? o.ev2 : o.ev)[best.i];
  const cur = e.f?.find(f => f[0] === s)?.[1] || "";
  return { v: best.v, i: best.i, s, x: o.x + best.x * k, y: o.y + L.tab.ys[s - 1] * k, gap: L.tab.gap * k, size: 15 * k, text: cur, suggest: cur ? "" : suggestFret(o, e, s, keyAt(o, R.pos[best.v][best.i]?.mi ?? 0)) };
}
// La casilla de una figura concreta en una cuerda, y la figura siguiente o anterior (de izquierda a derecha, las dos voces)
export function notesSlotAt(o, v, i, s) {
  if (!o.tab || !VF) return null;
  let R; try { R = build(o); } catch { return null; }
  const q = R.pos[v]?.[i], L = q && R.lines[q.li]; if (!L?.tab) return null;
  const k = R.k, e = (v ? o.ev2 : o.ev)[i], cur = e.f?.find(f => f[0] === s)?.[1] || "";
  return { v, i, s, x: o.x + q.x * k, y: o.y + L.tab.ys[s - 1] * k, gap: L.tab.gap * k, size: 15 * k, text: cur, suggest: cur ? "" : suggestFret(o, e, s, keyAt(o, q.mi)) };
}
export function notesNextCol(o, v, i, dir = 1) {
  let R; try { R = build(o); } catch { return null; }
  const all = [];
  for (let w = 0; w < 2; w++) R.pos[w].forEach((q, j) => { if (q) all.push({ v: w, i: j, li: q.li, x: q.x }); });
  all.sort((a, b) => a.li - b.li || a.x - b.x || a.v - b.v);
  const at = all.findIndex(c => c.v === v && c.i === i);
  return at < 0 ? null : all[at + dir] || null;
}
// Pone (o quita, con texto vacío) un número de traste en una figura; devuelve el objeto nuevo
export function setFret(o, v, i, s, text) {
  const n = sanitizeNotesObj(JSON.parse(JSON.stringify(o)), o.id);
  const e = (v ? n.ev2 || [] : n.ev)[i]; if (!e) return n;
  const t = cleanFret(text);
  const f = (e.f || []).filter(x => x[0] !== s);
  if (t) f.push([s, t]);
  if (f.length) e.f = f.sort((a, b) => a[0] - b[0]); else delete e.f;
  return n;
}
// Números de traste sueltos (de la 11.21) que están sobre la TAB de este pentagrama: se pasan a sus figuras
export function absorbLooseFrets(o, texts) {
  if (!o.tab || !VF || !texts.length) return { o, used: [] };
  let n = o; const used = [];
  for (const t of texts) {
    const sl = notesFretSlot(n, { x: t.x, y: t.y }, 0.45, true); // con la maquetación con la que se escribieron
    if (!sl || sl.text) continue;
    const c = cleanFret(t.text); if (!c) continue;
    n = setFret(n, sl.v, sl.i, sl.s, c); used.push(t.id);
  }
  return { o: n, used };
}

setNotesTabProvider(notesTabLines);

/* ================= Reparar pentagramas partidos con «Zona» (11.21) ================= */
// Un pentagrama es una pieza entera: desde la 11.22 «Zona» lo lleva completo. Las piezas guardadas con un
// pentagrama movido con Zona tenían el original tapado (huecos) y una copia recortada: se quedan solo con la copia, entera.
export function repairNotesSplits(objs) {
  const sig = (o) => JSON.stringify([o.ev, o.ev2 || [], o.ts, o.key, o.clef, o.sp, Math.round(o.w), o.tab, o.mm]);
  const holed = objs.filter(o => o.t === "notes" && o.holes?.length);
  const cropped = objs.filter(o => o.t === "notes" && o.crop);
  const drop = new Set();
  for (const h of holed) if (cropped.some(c => sig(c) === sig(h))) drop.add(h.id);
  return objs.filter(o => !drop.has(o.id)).map(o => {
    if (o.t !== "notes" || !o.crop) return o;
    const c = { ...o }; delete c.crop; return c;
  });
}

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
// La fuente del PDF solo tiene letras latinas: los signos musicales se cambian por texto
const pdfSafe = (t) => String(t).replace(/♩\s*=\s*/g, "q = ").replace(/𝄋\s*/g, "").replace(/\s*𝄌/g, "").replace(/𝄌\s*/g, "").replace(/𝄐/g, "(calderón)").replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "").trim();
export async function drawNotesPdf(page, o, H, toRgb, font) {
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
      if (tag === "text" && el.hasAttribute("data-fs")) { // números de traste y de compás, saltos y tempo
        if (font) {
          const fs = num(el.getAttribute("data-fs"), 10) * k, t = pdfSafe(el.textContent || "");
          if (t) {
            const tw = font.widthOfTextAtSize(t, fs), an = el.getAttribute("data-anchor");
            const x = o.x + num(el.getAttribute("data-x")) * k - (an === "middle" ? tw / 2 : an === "end" ? tw : 0);
            page.drawText(t, { x, y: H - (o.y + num(el.getAttribute("data-y")) * k), size: fs, font, color: toRgb(st.fill && st.fill !== "none" ? st.fill : "#000000") });
          }
        }
        continue;
      }
      if (tag === "text") { // textos de VexFlow (número de las casillas 1.ª/2.ª)
        if (font) {
          const t = pdfSafe(el.textContent || ""), fsA = el.getAttribute("font-size") || "10";
          const fs = num(parseFloat(fsA), 10) * (/pt/.test(fsA) ? 4 / 3 : 1) * k;
          if (t) page.drawText(t, { x: o.x + num(el.getAttribute("x")) * k, y: H - (o.y + num(el.getAttribute("y")) * k), size: fs, font, color: toRgb("#000000") });
        }
        continue;
      }
      if (tag === "line" && el.classList.contains("nt-guide")) continue;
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
