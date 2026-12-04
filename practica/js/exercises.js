// Catálogo de ejercicios. Cada ejercicio genera una «vuelta»: una lista de casillas (una por nota o silencio).
// Casilla: { s: cuerda 1-6, f: traste, fing: dedo 1-4 (0 = al aire), tech: "H" | "P" | null } o { rest: true }
export const OPEN_MIDI = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 };
export const midiOf = (s, f) => OPEN_MIDI[s] + f;

// Las 24 permutaciones de 1-2-3-4, de más fácil a más difícil (las que cruzan dedos, al final)
export const PERMS = (() => {
  const out = [], go = (a, r) => { if (!r.length) out.push(a.join("")); r.forEach((x, i) => go([...a, x], r.filter((_, j) => j !== i))); };
  go([], [1, 2, 3, 4]);
  const diff = (p) => { let d = 0; for (let i = 1; i < 4; i++) d += Math.abs(+p[i] - +p[i - 1]); return d + (p[0] === "1" || p[0] === "4" ? 0 : 1); };
  return out.sort((a, b) => diff(a) - diff(b) || a.localeCompare(b));
})();

const PAIRS = ["1-2", "1-3", "1-4", "2-3", "2-4", "3-4"];
const SPANS = { 4: [0, 1, 2, 3], 5: [0, 1, 3, 4], 6: [0, 2, 3, 5], 7: [0, 2, 4, 6] };

// Orden de cuerdas de una vuelta: de grave a aguda (6 → 1) y, si se pide, de vuelta
function stringOrder(p) {
  const up = [...p.strings].sort((a, b) => b - a); // 6,5,4…
  if (p.dir === "idavuelta" && up.length > 1) return { order: [...up, ...up.slice(0, -1).reverse()], back: up.length };
  return { order: up, back: Infinity };
}
// Traste de inicio de la vuelta n según cómo se mueve la mano por el mástil
function lapFret(p, lap, width = 4) {
  const lo = Math.max(1, p.fret), hi = Math.max(lo, 13 - width);
  const n = hi - lo + 1;
  if (p.shift === "sube") return lo + (lap % n);
  if (p.shift === "baja") return lo - (lap % lo); // del traste elegido hacia la cejuela (hasta el 1) y vuelta a empezar
  if (p.shift === "subebaja") { if (n === 1) return lo; const per = 2 * (n - 1), k = lap % per; return lo + (k < n ? k : per - k); }
  return lo;
}
const padTo = (ev, npb) => { while (ev.length % npb) ev.push({ rest: true }); return ev; };

// ---- Generadores ----
function fourFinger(p, lap, permFor) {
  const base = lapFret(p, lap, p.span ? SPANS[p.span][3] + 1 : 4), offs = p.span ? SPANS[p.span] : [0, 1, 2, 3];
  const { order, back } = stringOrder(p), ev = [];
  order.forEach((s, i) => {
    let perm = permFor(lap, i);
    if (i >= back && p.reverse) perm = [...perm].reverse().join("");
    for (const ch of perm) { const d = +ch; ev.push({ s, f: base + offs[d - 1], fing: d }); }
  });
  return ev;
}
function spider(p, lap) {
  const base = lapFret(p, lap), ev = [];
  const strs = [...p.strings].sort((a, b) => b - a);
  const pairs = []; for (let i = 0; i < strs.length - 1; i++) if (strs[i] - strs[i + 1] === 1) pairs.push([strs[i], strs[i + 1]]);
  if (!pairs.length) pairs.push([6, 5]);
  const seq = p.variant === "13-24" ? [[1, 0], [3, 0], [2, 1], [4, 1]] : [[1, 0], [2, 1], [3, 0], [4, 1]];
  const list = p.dir === "idavuelta" && pairs.length > 1 ? [...pairs, ...pairs.slice(0, -1).reverse()] : pairs;
  list.forEach(([a, b]) => { for (const [d, w] of seq) ev.push({ s: w ? b : a, f: base + d - 1, fing: d }); });
  return ev;
}
function slurs(p, lap, kind) {
  const base = lapFret(p, lap), [a, b] = p.pair.split("-").map(Number), ev = [];
  const { order } = stringOrder(p);
  for (const s of order) for (let r = 0; r < p.reps; r++) {
    if (kind === "H") ev.push({ s, f: base + a - 1, fing: a }, { s, f: base + b - 1, fing: b, tech: "H" });
    else ev.push({ s, f: base + b - 1, fing: b }, { s, f: base + a - 1, fing: a, tech: "P" });
  }
  return ev;
}
function trill(p, lap) {
  const base = lapFret(p, lap), [a, b] = p.pair.split("-").map(Number), ev = [], n = p.npb * 4;
  for (let i = 0; i < n; i++) { const up = i % 2 === 1; ev.push({ s: p.string, f: base + (up ? b : a) - 1, fing: up ? b : a, tech: i === 0 ? null : up ? "H" : "P" }); }
  return ev;
}

// ---- Parámetros que se pueden cambiar en cada ejercicio ----
// tipo: strings | select | number | toggle
const P_STRINGS = { k: "strings", t: "strings", label: "Cuerdas" };
const P_DIR = { k: "dir", t: "select", label: "Recorrido", opts: [["ida", "Grave → aguda"], ["idavuelta", "Ida y vuelta"]] };
const P_FRET = { k: "fret", t: "number", label: "Traste", min: 1, max: 12 };
const P_SHIFT = { k: "shift", t: "select", label: "Mano por el mástil", opts: [["no", "Quieta"], ["sube", "Sube un traste cada vuelta"], ["baja", "Baja un traste cada vuelta"], ["subebaja", "Sube y baja"]] };
const P_NPB = { k: "npb", t: "select", label: "Notas por pulso", opts: [["1", "1 (negras)"], ["2", "2 (corcheas)"], ["3", "3 (tresillos)"], ["4", "4 (semicorcheas)"]] };
const P_REV = { k: "reverse", t: "toggle", label: "Al volver, al revés (4-3-2-1)" };
const P_PAIR = { k: "pair", t: "select", label: "Dedos", opts: PAIRS.map(x => [x, x]) };

export const BLOCKS = [
  { id: "cal", name: "Calentamiento y flexibilidad", icon: "🤲", desc: "Siempre antes de tocar. Sin guitarra o con ella, con temporizador." },
  { id: "dedos", name: "Dedos · mano izquierda", icon: "✋", desc: "Fuerza, independencia, ligados y aperturas, con metrónomo." },
  { id: "md", name: "Mano derecha", icon: "🖐️", desc: "Clásica: i-m, arpegios p-i-m-a y trémolo. Eléctrica: púa alterna, cruces, saltos y palm mute." },
  { id: "vel", name: "Velocidad y escalas", icon: "🎯", desc: "Escalas en posición, ráfagas y escalera de tempo." },
  { id: "acordes", name: "Cambios de acorde y CAGED", icon: "🎸", desc: "Un minuto, progresiones con metrónomo y formas CAGED en las manos." },
];

export const EXERCISES = [
  {
    id: "crom", block: "dedos", name: "Cromático 1-2-3-4", short: "Un dedo por traste, cuerda a cuerda.",
    how: `<p>Un dedo por traste: el 1 en el primer traste, el 2 en el siguiente… Toca 1-2-3-4 en cada cuerda, de la 6.ª a la 1.ª.</p>
<ul><li>Dedos <b>en la punta</b> y justo detrás del traste. Pulsa con la fuerza justa para que suene limpio, ni más.</li>
<li><b>Deja los dedos puestos</b> mientras puedas (al poner el 4, el 1-2-3 siguen apoyados) y sepáralos poco de la cuerda.</li>
<li>Lento y limpio vale más que rápido y sucio. Sube el tempo solo cuando salga limpio.</li></ul>`,
    params: [P_STRINGS, P_DIR, P_REV, P_FRET, P_SHIFT, P_NPB],
    def: { strings: [6, 5, 4, 3, 2, 1], dir: "idavuelta", reverse: true, fret: 1, shift: "no", npb: "2" },
    key: (p) => `crom|${p.npb}`,
    gen: (p, lap) => fourFinger(p, lap, () => "1234"),
  },
  {
    id: "perm", block: "dedos", name: "Permutaciones", short: "Las 24 combinaciones de 1-2-3-4.",
    how: `<p>El mismo ejercicio cromático pero cambiando el orden de los dedos: 1-3-2-4, 2-4-1-3… Hay 24. Son el mejor ejercicio de <b>independencia</b>: los dedos dejan de moverse «en bloque».</p>
<ul><li>Empieza por las primeras de la lista (las más fáciles) y ve bajando.</li>
<li>Con «Una distinta cada vuelta» o «Al azar», la mano no se acomoda.</li>
<li>Mira el número de dedo encima de cada nota.</li></ul>`,
    params: [{ k: "perm", t: "select", label: "Orden", opts: [["rot", "Una distinta cada vuelta"], ["rnd", "Al azar"], ...PERMS.map(x => [x, x.split("").join("-")])] }, P_STRINGS, P_DIR, P_REV, P_FRET, P_SHIFT, P_NPB],
    def: { perm: "1324", strings: [6, 5, 4, 3, 2, 1], dir: "idavuelta", reverse: true, fret: 1, shift: "no", npb: "2" },
    key: (p) => `perm|${p.perm}|${p.npb}`,
    gen: (p, lap) => {
      const rnd = PERMS[Math.floor(Math.random() * PERMS.length)];
      return fourFinger(p, lap, () => p.perm === "rot" ? PERMS[lap % PERMS.length] : p.perm === "rnd" ? rnd : p.perm);
    },
    title: (p, lap) => p.perm === "rot" ? `Orden de esta vuelta: ${PERMS[lap % PERMS.length].split("").join("-")}` : "",
  },
  {
    id: "arana", block: "dedos", name: "La araña", short: "Dedos alternando entre dos cuerdas.",
    how: `<p>Los dedos «caminan» entre dos cuerdas vecinas: 1 en una cuerda, 2 en la de al lado, 3 en la primera, 4 en la segunda… y pasas al siguiente par de cuerdas.</p>
<ul><li>Cada dedo se queda puesto hasta que le toca moverse: es lo que entrena la independencia.</li>
<li>La variante «1-3 / 2-4» trabaja los saltos de cuerda.</li></ul>`,
    params: [{ k: "variant", t: "select", label: "Variante", opts: [["1234", "1-2-3-4 alternando cuerda"], ["13-24", "1-3 en una cuerda, 2-4 en la otra"]] }, P_STRINGS, P_DIR, P_FRET, P_SHIFT, P_NPB],
    def: { variant: "1234", strings: [6, 5, 4, 3, 2, 1], dir: "idavuelta", fret: 3, shift: "no", npb: "2" },
    key: (p) => `arana|${p.variant}|${p.npb}`,
    gen: spider,
  },
  {
    id: "ligA", block: "dedos", name: "Ligados ascendentes (H)", short: "Martilleo: suena la segunda nota sin pulsar.",
    how: `<p>Pulsa la primera nota y, sin volver a tocar la cuerda, <b>deja caer</b> el otro dedo con decisión sobre su traste (H, <i>hammer-on</i>). Las dos notas deben sonar igual de fuertes.</p>
<ul><li>El golpe sale del nudillo, con el dedo curvado, cerca del traste.</li>
<li>Mantén el primer dedo apoyado.</li></ul>`,
    params: [P_PAIR, { k: "reps", t: "select", label: "Veces en cada cuerda", opts: [["1", "1"], ["2", "2"], ["4", "4"]] }, P_STRINGS, P_DIR, P_FRET, P_SHIFT, P_NPB],
    def: { pair: "1-2", reps: "2", strings: [3, 2, 1], dir: "ida", fret: 5, shift: "no", npb: "2" },
    key: (p) => `ligA|${p.pair}|${p.npb}`,
    gen: (p, lap) => slurs({ ...p, reps: +p.reps }, lap, "H"),
  },
  {
    id: "ligD", block: "dedos", name: "Ligados descendentes (P)", short: "Tirón: el dedo que se va hace sonar la nota de abajo.",
    how: `<p>Pon los dos dedos. Pulsa la nota de arriba y <b>retira el dedo tirando un poco de la cuerda</b> hacia abajo (hacia el suelo), como si la pulsaras con la mano izquierda (P, <i>pull-off</i>). Suena la nota del dedo que se queda.</p>
<ul><li>El dedo que se queda tiene que estar bien firme para que la cuerda no se mueva.</li>
<li>No empujes la cuerda hacia arriba: desafina.</li></ul>`,
    params: [P_PAIR, { k: "reps", t: "select", label: "Veces en cada cuerda", opts: [["1", "1"], ["2", "2"], ["4", "4"]] }, P_STRINGS, P_DIR, P_FRET, P_SHIFT, P_NPB],
    def: { pair: "1-2", reps: "2", strings: [3, 2, 1], dir: "ida", fret: 5, shift: "no", npb: "2" },
    key: (p) => `ligD|${p.pair}|${p.npb}`,
    gen: (p, lap) => slurs({ ...p, reps: +p.reps }, lap, "P"),
  },
  {
    id: "trino", block: "dedos", name: "Trino (ligados seguidos)", short: "H y P sin parar en una cuerda.",
    how: `<p>Solo pulsas la primera nota: luego alternas H y P sin volver a pulsar, todo con la mano izquierda. Es el mejor ejercicio de <b>resistencia</b> de los ligados.</p>
<ul><li>Empieza con 2 notas por pulso y mantén el sonido; si se apaga, vuelve a pulsar al empezar cada vuelta.</li>
<li>Si notas cansancio en el antebrazo, para y descansa.</li></ul>`,
    params: [P_PAIR, { k: "string", t: "select", label: "Cuerda", opts: [["1", "1.ª"], ["2", "2.ª"], ["3", "3.ª"], ["4", "4.ª"], ["5", "5.ª"], ["6", "6.ª"]] }, P_FRET, P_SHIFT, P_NPB],
    def: { pair: "1-2", string: "3", fret: 5, shift: "no", npb: "2" },
    key: (p) => `trino|${p.pair}|${p.npb}`,
    gen: (p, lap) => trill({ ...p, string: +p.string, npb: +p.npb }, lap),
  },
  {
    id: "apert", block: "dedos", name: "Aperturas", short: "Separar los dedos más de un traste.",
    how: `<p>Los cuatro dedos abarcan más de cuatro trastes. Se empieza arriba (trastes estrechos) y se va bajando poco a poco hacia la cejuela, donde los trastes son más anchos.</p>
<ul><li><b>Nunca fuerces</b>: si notas tirantez o dolor, sube de traste o reduce la separación. La apertura se gana con semanas, no con fuerza.</li>
<li>El pulgar, detrás del mástil, a la altura del dedo 2; la muñeca algo adelantada.</li></ul>`,
    params: [{ k: "span", t: "select", label: "Separación", opts: [["5", "5 trastes"], ["6", "6 trastes"], ["7", "7 trastes"]] }, P_STRINGS, P_DIR, P_FRET, P_SHIFT, P_NPB],
    def: { span: "5", strings: [6, 5, 4, 3, 2, 1], dir: "ida", fret: 7, shift: "baja", npb: "1" },
    key: (p) => `apert|${p.span}|${p.npb}`,
    gen: (p, lap) => fourFinger(p, lap, () => "1234"),
  },
];


import { CHORDS, chordByName, chordMidis, cagedRun, cagedChord, NOTE_NAMES } from "./chords.js";
// ================= Fase 2: mano derecha y velocidad =================
export const NOTE_ES = ["Do", "Do♯", "Re", "Mi♭", "Mi", "Fa", "Fa♯", "Sol", "La♭", "La", "Si♭", "Si"];
// Acordes para los arpegios: bajo (p) y cuerdas 3-2-1 (i, m, a). fing = dedo de la mano izquierda
const ARP_CHORDS = {
  "C-G7": [
    { name: "Do", bass: { s: 5, f: 3, fing: 3 }, alt: { s: 4, f: 2, fing: 2 }, top: { 3: 0, 2: 1, 1: 0 } },
    { name: "Sol7", bass: { s: 6, f: 3, fing: 3 }, alt: { s: 4, f: 0 }, top: { 3: 0, 2: 0, 1: 1 } },
  ],
  "Am-E": [
    { name: "Lam", bass: { s: 5, f: 0 }, alt: { s: 4, f: 2, fing: 2 }, top: { 3: 2, 2: 1, 1: 0 } },
    { name: "Mi", bass: { s: 6, f: 0 }, alt: { s: 4, f: 2, fing: 3 }, top: { 3: 1, 2: 0, 1: 0 } },
  ],
  "aire": [
    { name: "Al aire", bass: { s: 6, f: 0 }, alt: { s: 4, f: 0 }, top: { 3: 0, 2: 0, 1: 0 } },
    { name: "Al aire", bass: { s: 5, f: 0 }, alt: { s: 4, f: 0 }, top: { 3: 0, 2: 0, 1: 0 } },
  ],
};
const TOP_FING = { "C-G7": { Do: { 2: 1 }, Sol7: { 1: 1 } }, "Am-E": { Lam: { 3: 2, 2: 1 }, Mi: { 3: 1 } }, aire: {} };
// Patrones de arpegio (p = bajo, P = bajo alterno en la 4.ª, i m a = cuerdas 3, 2, 1, «+» = a la vez)
export const ARP_PATTERNS = ["p i m a", "p a m i", "p i m i", "p m i m", "p i a m", "p m a i", "p i m a m i", "p a m i m a", "p i m", "p m i", "p+a i m i", "p+a m i m", "p+m i", "p i P m"];
function arpNote(ch, d, set) {
  if (d === "p") return { ...ch.bass };
  if (d === "P") return { ...ch.alt };
  const s = { i: 3, m: 2, a: 1 }[d], f = ch.top[s], fing = TOP_FING[set]?.[ch.name]?.[s];
  return { s, f, ...(fing && f ? { fing } : {}) };
}
function arpeggio(p) {
  const toks = p.pat.split(" "), npb = toks.length % 3 === 0 ? 3 : toks.length === 2 ? 2 : 4, per = 4 * npb, ev = [];
  for (const ch of ARP_CHORDS[p.chords]) for (let k = 0; k < per; k++) {
    const t = toks[k % toks.length], parts = t.split("+"), main = arpNote(ch, parts[0], p.chords);
    const extra = parts.slice(1).map(d => arpNote(ch, d, p.chords));
    ev.push({ ...main, ...(extra.length ? { extra } : {}), rh: t.replace("+", "").replace("P", "p") });
  }
  return ev;
}
const arpNpb = (pat) => { const n = pat.split(" ").length; return n % 3 === 0 ? 3 : n === 2 ? 2 : 4; };
function tremolo(p) {
  const ev = [];
  for (const ch of ARP_CHORDS[p.chords]) for (let b = 0; b < 4; b++) {
    const bass = b % 2 ? ch.alt : ch.bass, s = +p.mel, f = ch.top[s] ?? 0, fing = TOP_FING[p.chords]?.[ch.name]?.[s];
    ev.push({ ...bass, rh: "p" });
    for (const d of ["a", "m", "i"]) ev.push({ s, f, ...(fing && f ? { fing } : {}), rh: d });
  }
  return ev;
}
const PAIRS_RH = [["i-m", "i-m"], ["m-i", "m-i"], ["m-a", "m-a"], ["a-m", "a-m"], ["i-a", "i-a"]];
function rhAlternate(p) {
  const seq = p.pair.split("-"), { order } = stringOrder(p), ev = []; let k = 0;
  for (const s of order) for (let r = 0; r < +p.per; r++) ev.push({ s, f: 0, rh: seq[k++ % seq.length] });
  return ev;
}
// --- eléctrica (púa) ---
function pickSame(p) { const { order } = stringOrder(p), ev = []; for (const s of order) for (let r = 0; r < +p.per; r++) ev.push({ s, f: +p.fret0 }); return ev; }
function pickCross(p, skip) {
  const strs = [...p.strings].sort((a, b) => b - a), ev = [], gap = skip ? 2 : 1, f = +p.fret0;
  const [dl, dh] = p.way === "fuera" ? ["↑", "↓"] : ["↓", "↑"];
  for (const lo of strs) { const hi = lo - gap; if (hi < 1 || !strs.includes(hi)) continue;
    for (let r = 0; r < +p.per; r++) ev.push({ s: lo, f, rh: dl }, { s: hi, f, rh: dh }); }
  if (!ev.length) ev.push({ s: 6, f, rh: dl }, { s: 6 - gap, f, rh: dh });
  return ev;
}
function palmMute(p) {
  const ev = [], npb = +p.npb, n = 4 * npb;
  for (const s of [6, 5]) for (let k = 0; k < n; k++) {
    const open = p.accent === "1" && k % (2 * npb) === 0;
    const startPM = k === 0 || (p.accent === "1" && k % (2 * npb) === 1);
    ev.push(open ? { s, f: 0, mark: ">" } : { s, f: 0, pm: true, ...(startPM ? { mark: "P.M." } : {}) });
  }
  return ev;
}
// --- escalas ---
const SC = { mayor: [0, 2, 4, 5, 7, 9, 11], menor: [0, 2, 3, 5, 7, 8, 10], pmen: [0, 3, 5, 7, 10], pmay: [0, 2, 4, 7, 9] };
export function scaleNotes(type, tonic, rootStr, oct) {
  const open = OPEN_MIDI[rootStr];
  let r = ((tonic - open) % 12 + 12) % 12; if (r < 1) r += 12;
  const lo = type === "mayor" || type === "pmay" ? r - 1 : r, hi = lo + 3, root = open + r, ints = SC[type], out = [];
  const ms = []; for (let o = 0; o < oct; o++) for (const i of ints) ms.push(root + 12 * o + i); ms.push(root + 12 * oct);
  let cur = rootStr;
  for (const m of ms) {
    let pick = null;
    // primero dentro de la caja; si no cabe, estirando un traste (mejor pasando a la cuerda siguiente)
    for (let s = cur; s >= 1 && !pick; s--) { const f = m - OPEN_MIDI[s]; if (f >= lo && f <= hi) pick = { s, f }; }
    for (const s of [cur - 1, cur]) { if (pick || s < 1) continue; const f = m - OPEN_MIDI[s]; if (f >= lo - 1 && f <= hi + 1 && f >= 0) pick = { s, f }; }
    if (!pick) break; // la posición no da para más
    cur = pick.s; out.push({ ...pick, ...(pick.f ? { fing: Math.max(1, Math.min(4, pick.f - Math.max(lo, 1) + 1)) } : {}) });
  }
  return out;
}
const C_FIRST = [[5, 3, 3], [4, 0, 0], [4, 2, 2], [4, 3, 3], [3, 0, 0], [3, 2, 2], [2, 0, 0], [2, 1, 1], [2, 3, 3], [1, 0, 0], [1, 1, 1], [1, 3, 3]].map(([s, f, fing]) => ({ s, f, ...(fing ? { fing } : {}) }));
const upDown = (n, both) => both ? [...n, ...n.slice(0, -1).reverse()] : n;
function bursts(notes, len) {
  const ev = [];
  for (let k = 0; k + len <= notes.length; k += Math.max(1, len / 2)) { for (let i = 0; i < len; i++) ev.push({ ...notes[k + i] }); for (let i = 0; i < len; i++) ev.push({ rest: true }); }
  return ev;
}
const P_TONIC = { k: "tonic", t: "select", label: "Tónica", opts: NOTE_ES.map((n, i) => [String(i), n]) };
const P_STYPE = { k: "type", t: "select", label: "Escala", opts: [["mayor", "Mayor"], ["menor", "Menor natural"], ["pmen", "Pentatónica menor"], ["pmay", "Pentatónica mayor"]] };
const P_ROOTSTR = { k: "rootStr", t: "select", label: "Tónica en la cuerda", opts: [["6", "6.ª"], ["5", "5.ª"]] };
const P_ARPCH = { k: "chords", t: "select", label: "Acordes", opts: [["C-G7", "Do y Sol7"], ["Am-E", "Lam y Mi"], ["aire", "Cuerdas al aire"]] };
const P_PER = { k: "per", t: "select", label: "Notas en cada cuerda", opts: [["2", "2"], ["4", "4"], ["8", "8"]] };
const P_FRET0 = { k: "fret0", t: "select", label: "Traste (mano izquierda)", opts: [["0", "Al aire"], ["3", "3"], ["5", "5"], ["7", "7"]] };

EXERCISES.push(
  {
    id: "rhAlt", block: "md", guitar: "clasica", name: "Alternancia de dedos", short: "i-m, m-a… en cuerdas al aire, apoyando o tirando.",
    how: `<p>La base de la mano derecha: <b>nunca repetir dedo</b>. Toca cada cuerda al aire alternando los dos dedos.</p>
<ul><li><b>Apoyando</b>: tras pulsar, el dedo se apoya en la cuerda de al lado (sonido lleno, para escalas y melodía). <b>Tirando</b>: el dedo pasa por encima sin tocarla (para arpegios).</li>
<li>Mano quieta: el movimiento sale de los nudillos, no de la muñeca.</li>
<li>Al cambiar de cuerda mantén la alternancia; es justo donde suele romperse.</li></ul>`,
    params: [{ k: "pair", t: "select", label: "Dedos", opts: PAIRS_RH }, { k: "stroke", t: "select", label: "Pulsación", opts: [["apoyando", "Apoyando"], ["tirando", "Tirando"]] }, P_PER, P_STRINGS, P_DIR, P_NPB],
    def: { pair: "i-m", stroke: "apoyando", per: "4", strings: [3, 2, 1], dir: "idavuelta", npb: "2" },
    key: (p) => `rhAlt|${p.pair}|${p.stroke}|${p.npb}`,
    gen: (p) => rhAlternate(p),
    title: (p) => p.stroke === "apoyando" ? "Pulsación apoyando" : "Pulsación tirando",
  },
  {
    id: "arp", block: "md", guitar: "clasica", name: "Arpegios p-i-m-a", short: "Patrones de arpegio al estilo de los 120 de Giuliani.",
    how: `<p>La mano izquierda sujeta un acorde y la derecha hace el patrón: <b>p</b> el bajo (pulgar), <b>i</b> la 3.ª cuerda, <b>m</b> la 2.ª, <b>a</b> la 1.ª. Con «+» se tocan a la vez (pinza).</p>
<ul><li>Cada dedo se prepara sobre su cuerda: la mano no salta.</li>
<li>El pulgar trabaja por delante de los dedos, sin chocar con el índice.</li>
<li>Los acordes cambian cada compás (Do → Sol7, como en los ejercicios de Giuliani). Con «Cuerdas al aire» te centras solo en la mano derecha.</li></ul>`,
    params: [{ k: "pat", t: "select", label: "Patrón", opts: ARP_PATTERNS.map(x => [x, x.replace(/ /g, "-").replace("P", "p")]) }, P_ARPCH],
    def: { pat: "p i m a", chords: "aire", npb: "4" },
    key: (p) => `arp|${p.pat}`,
    gen: (p) => arpeggio(p),
    npbOf: (p) => arpNpb(p.pat),
  },
  {
    id: "trem", block: "md", guitar: "clasica", name: "Trémolo p-a-m-i", short: "Bajo con el pulgar y la misma nota repetida a-m-i.",
    how: `<p>El trémolo clásico (como en <i>Recuerdos de la Alhambra</i>): <b>p</b> toca el bajo y <b>a-m-i</b> repiten la misma nota aguda. Las tres repeticiones deben sonar <b>iguales</b>, como una nota larga.</p>
<ul><li>Empieza muy lento y con los dedos cerca de la cuerda.</li>
<li>El fallo típico: la «a» suena más floja. Escucha solo las notas agudas.</li></ul>`,
    params: [P_ARPCH, { k: "mel", t: "select", label: "Cuerda de la melodía", opts: [["1", "1.ª"], ["2", "2.ª"]] }],
    def: { chords: "aire", mel: "1", npb: "4" },
    key: (p) => `trem|${p.mel}`,
    gen: (p) => tremolo(p),
    npbOf: () => 4,
  },
  {
    id: "pick", block: "md", guitar: "electrica", name: "Púa alterna", short: "Abajo-arriba estricto, cuerda a cuerda.",
    how: `<p>Siempre <b>↓ ↑ ↓ ↑</b>, también al cambiar de cuerda. Es la base de la velocidad con púa.</p>
<ul><li>Púa sujeta entre el pulgar y el lateral del índice, asomando poco.</li>
<li>Movimiento pequeño, desde la muñeca; la púa no se aleja de las cuerdas.</li></ul>`,
    params: [P_PER, P_FRET0, P_STRINGS, P_DIR, P_NPB],
    def: { per: "4", fret0: "5", strings: [6, 5, 4, 3, 2, 1], dir: "idavuelta", npb: "2" },
    key: (p) => `pick|${p.per}|${p.npb}`,
    gen: (p) => pickSame(p),
  },
  {
    id: "cross", block: "md", guitar: "electrica", name: "Cruce de cuerdas", short: "Alternar entre dos cuerdas vecinas con púa alterna.",
    how: `<p>Una nota en cada cuerda, de dos en dos: grave, aguda, grave, aguda… siempre con púa alterna.</p>
<ul><li><b>Dentro</b>: ↓ en la grave y ↑ en la aguda; la púa queda atrapada entre las dos cuerdas. <b>Fuera</b>: ↑ en la grave y ↓ en la aguda; la púa pasa por fuera. Hay que dominar los dos.</li>
<li>Busca que el movimiento sea pequeño y que no se oigan otras cuerdas.</li></ul>`,
    params: [{ k: "way", t: "select", label: "Púa", opts: [["dentro", "Dentro (↓ grave, ↑ aguda)"], ["fuera", "Fuera (↑ grave, ↓ aguda)"]] }, P_PER, P_FRET0, P_STRINGS, P_NPB],
    def: { way: "dentro", per: "4", fret0: "5", strings: [6, 5, 4, 3, 2, 1], npb: "2" },
    key: (p) => `cross|${p.way}|${p.npb}`,
    gen: (p) => pickCross(p, false),
  },
  {
    id: "skip", block: "md", guitar: "electrica", name: "Salto de cuerda", short: "Alternar saltándose una cuerda.",
    how: `<p>Como el cruce, pero entre cuerdas separadas (6 y 4, 5 y 3…). La púa tiene que «saltar» la cuerda de en medio sin tocarla.</p>
<ul><li>Apaga la cuerda de en medio con el dedo de la mano izquierda o con la palma derecha.</li></ul>`,
    params: [{ k: "way", t: "select", label: "Púa", opts: [["dentro", "Dentro (↓ grave, ↑ aguda)"], ["fuera", "Fuera (↑ grave, ↓ aguda)"]] }, P_PER, P_FRET0, P_STRINGS, P_NPB],
    def: { way: "dentro", per: "4", fret0: "5", strings: [6, 5, 4, 3, 2, 1], npb: "2" },
    key: (p) => `skip|${p.way}|${p.npb}`,
    gen: (p) => pickCross(p, true),
  },
  {
    id: "pm", block: "md", guitar: "electrica", name: "Palm mute", short: "Cuerdas graves apagadas con el canto de la mano.",
    how: `<p><b>P.M.</b>: apoya el canto de la mano derecha sobre las cuerdas, justo encima del puente, y toca con púa. Suena corto y apagado, con «golpe».</p>
<ul><li>Si apoyas demasiado hacia el mástil, la nota se pierde; si apoyas poco, suena abierta.</li>
<li>Con «acento en el 1», la primera nota de cada medio compás se toca abierta (>) levantando la mano.</li></ul>`,
    params: [{ k: "accent", t: "select", label: "Variante", opts: [["0", "Todo apagado"], ["1", "Con acento abierto"]] }, P_NPB],
    def: { accent: "0", npb: "2" },
    key: (p) => `pm|${p.accent}|${p.npb}`,
    gen: (p) => palmMute(p),
  },
  {
    id: "cfirst", block: "vel", name: "Do mayor en 1.ª posición", short: "La escala de siempre, subiendo y bajando.",
    how: `<p>Do mayor desde el Do de la 5.ª cuerda hasta el Sol de la 1.ª, con un dedo por traste (traste 1 → dedo 1, traste 2 → dedo 2, traste 3 → dedo 3).</p>
<ul><li>Mano derecha siempre alternando (i-m o púa alterna).</li>
<li>Sube el tempo con la escalera cuando salga limpio.</li></ul>`,
    params: [P_DIR, P_NPB],
    def: { dir: "idavuelta", npb: "2" },
    key: (p) => `cfirst|${p.npb}`,
    gen: (p) => upDown(C_FIRST, p.dir === "idavuelta").map(n => ({ ...n })),
  },
  {
    id: "scale", block: "vel", name: "Escalas en posición", short: "Mayor, menor y pentatónicas en cualquier tono.",
    how: `<p>La escala en una «caja» de cuatro trastes, sin mover la mano (un dedo por traste). La tónica, en la 6.ª o la 5.ª cuerda.</p>
<ul><li>En la escala mayor, la tónica va con el dedo 2; en las demás, con el 1.</li>
<li>Si alguna nota se sale de la caja (estiramiento), el número de dedo te lo indica.</li>
<li>Elige otra tónica y la misma forma sirve en todo el mástil.</li></ul>`,
    params: [P_STYPE, P_TONIC, P_ROOTSTR, { k: "oct", t: "select", label: "Octavas", opts: [["1", "1"], ["2", "2"]] }, P_DIR, P_NPB],
    def: { type: "mayor", tonic: "7", rootStr: "6", oct: "2", dir: "idavuelta", npb: "2" },
    key: (p) => `scale|${p.type}|${p.npb}`,
    gen: (p) => upDown(scaleNotes(p.type, +p.tonic, +p.rootStr, +p.oct), p.dir === "idavuelta"),
    title: (p) => {
      const n = scaleNotes(p.type, +p.tonic, +p.rootStr, +p.oct).length, full = SC[p.type].length * +p.oct + 1;
      return `${{ mayor: "Escala mayor", menor: "Escala menor natural", pmen: "Pentatónica menor", pmay: "Pentatónica mayor" }[p.type]} de ${NOTE_ES[+p.tonic]}${n < full ? " · hasta donde llega la posición" : ""}`;
    },
  },
  {
    id: "burst", block: "vel", name: "Ráfagas", short: "Un grupo rápido, una pausa, y otro grupo.",
    how: `<p>La forma más eficaz de ganar velocidad: tocar <b>un grupo corto muy rápido</b> y descansar un pulso. Así la mano aprende el movimiento rápido sin tensarse.</p>
<ul><li>Cada ráfaga empieza un poco más arriba en la escala.</li>
<li>En la pausa, suelta la tensión de las dos manos.</li></ul>`,
    params: [P_STYPE, P_TONIC, P_ROOTSTR, { k: "len", t: "select", label: "Notas por ráfaga", opts: [["4", "4"], ["8", "8"]] }],
    def: { type: "mayor", tonic: "7", rootStr: "6", len: "4", npb: "4" },
    key: (p) => `burst|${p.len}`,
    gen: (p) => bursts(upDown(scaleNotes(p.type, +p.tonic, +p.rootStr, 2), true), +p.len),
    npbOf: () => 4,
  },
);


// ================= Fase 3: cambios de acorde y CAGED =================
export const PROGRESSIONS = [
  ["Do Lam Fa(sin cejilla) Sol", "Do · Lam · Fa · Sol"],
  ["Sol Re Mim Do", "Sol · Re · Mim · Do"],
  ["La Re Mi", "La · Re · Mi"],
  ["Lam Rem Mi", "Lam · Rem · Mi"],
  ["Mi La Si7", "Mi · La · Si7"],
  ["Re La Sim Sol", "Re · La · Sim · Sol"],
  ["Do Sol Lam Fa", "Do · Sol · Lam · Fa (con cejilla)"],
  ["Lam Sol Fa Mi", "Lam · Sol · Fa · Mi (andaluza)"],
  ["La7 La7 La7 La7 Re7 Re7 La7 La7 Mi7 Re7 La7 Mi7", "Blues en La (12 compases)"],
  ["Mi5 Sol5 La5 Do5", "Power chords: Mi5 · Sol5 · La5 · Do5"],
  ["custom", "Escribir la mía…"],
];
const fixName = (n) => n.replace("Fa(sin cejilla)", "Fa (sin cejilla)");
export function progChords(p) {
  const src = p.prog === "custom" ? (p.custom || "") : p.prog;
  const toks = src.replace("Fa(sin cejilla)", "Fa_(sin_cejilla)").split(/[\s,·-]+/).filter(Boolean).map(t => fixName(t.replace(/_/g, " ").replace("Fa (sin cejilla)", "Fa(sin cejilla)")));
  return toks.map(t => chordByName(t)).filter(Boolean);
}
// Rasgueos: por casilla dentro de 4 tiempos (npb casillas por tiempo)
const STRUMS = {
  uno: { npb: 1, f: (slotInChord) => slotInChord === 0 ? "↓" : null, label: "Un rasgueo al cambiar" },
  negras: { npb: 1, f: () => "↓", label: "Negras ↓ ↓ ↓ ↓" },
  corcheas: { npb: 2, f: (k) => k % 2 ? "↑" : "↓", label: "Corcheas ↓↑ ↓↑" },
  balada: { npb: 2, f: (k, kb) => ["↓", null, "↓", "↑", null, "↑", "↓", "↑"][kb % 8], label: "Balada ↓ ↓↑ ↑↓↑" },
};
function chordLap(list, every, strum) {
  const st = STRUMS[strum] || STRUMS.uno, ev = []; let g = 0;
  list.forEach((ch, ci) => {
    const n = every * st.npb;
    for (let k = 0; k < n; k++, g++) {
      const a = st.f(k, g);
      const midis = chordMidis(ch.frets);
      ev.push(a ? { ci, strum: a, midis: a === "↑" ? [...midis].reverse().slice(0, 4) : midis } : { ci, rest: true });
    }
  });
  return ev;
}
const P_EVERY = { k: "every", t: "select", label: "Cambio cada", opts: [["4", "4 tiempos"], ["2", "2 tiempos"], ["1", "1 tiempo"]] };
const P_STRUM = { k: "strum", t: "select", label: "Rasgueo", opts: Object.entries(STRUMS).map(([k, v]) => [k, v.label]) };
const P_TONIC12 = { k: "tonic", t: "select", label: "Acorde", opts: NOTE_NAMES.map((n, i) => [String(i), n]) };

EXERCISES.push(
  {
    id: "minute", block: "acordes", screen: "minute", name: "Un minuto", short: "Cuántos cambios limpios haces en 60 segundos entre dos acordes.",
  },
  {
    id: "prog", block: "acordes", view: "chords", name: "Progresiones con metrónomo", short: "Cambiar de acorde a tiempo, sin pararse.",
    how: `<p>El reto no es poner el acorde, es <b>llegar a tiempo</b>. Rasguea al ritmo del metrónomo y cambia sin parar, aunque al principio el acorde no suene perfecto.</p>
<ul><li>Empieza cambiando cada 4 tiempos y muy lento; luego cada 2 y cada 1.</li>
<li>Mira el siguiente acorde (sale al lado) antes de terminar el actual y mueve <b>todos los dedos a la vez</b>.</li>
<li>Busca «dedos guía»: los que se quedan en la misma cuerda entre dos acordes no se levantan, solo se deslizan.</li>
<li>En «Escribir la mía» pon los nombres separados por espacios (Do, Re, Mi, Fa, Sol, La, Si, con m, 7 o 5: «Do Lam Rem7 Sol7»).</li></ul>`,
    params: [{ k: "prog", t: "select", label: "Progresión", opts: PROGRESSIONS }, { k: "custom", t: "text", label: "La mía", show: (p) => p.prog === "custom", placeholder: "Do Lam Rem Sol7" }, P_EVERY, P_STRUM],
    def: { prog: "Do Lam Fa(sin cejilla) Sol", custom: "", every: "4", strum: "uno", npb: "1" },
    key: (p) => `prog|${p.prog === "custom" ? progChords(p).map(c => c.name).join(" ") : p.prog}|${p.every}|${p.strum}`,
    npbOf: (p) => (STRUMS[p.strum] || STRUMS.uno).npb,
    chordsOf: (p) => { const l = progChords(p); return l.length ? l : [chordByName("Do"), chordByName("Sol")]; },
    gen: (p) => { const l = progChords(p); return chordLap(l.length ? l : [chordByName("Do"), chordByName("Sol")], +p.every, p.strum); },
    title: (p) => { const l = progChords(p); return p.prog === "custom" && !l.length ? "Escribe los acordes en Opciones (mientras, Do y Sol)" : ""; },
  },
  {
    id: "caged5", block: "acordes", view: "chords", name: "CAGED: un acorde en las 5 formas", short: "El mismo acorde subiendo y bajando por el mástil.",
    how: `<p>Un mismo acorde se puede tocar en cinco sitios del mástil, con las formas de <b>Do, La, Sol, Mi y Re</b> (de ahí «CAGED»). Aquí las recorres en orden, de grave a aguda y de vuelta.</p>
<ul><li>La raíz (círculo naranja) te sirve de ancla: localízala antes de poner la forma.</li>
<li>Cada forma comparte notas con la siguiente: fíjate en qué dedos «enganchan» una con otra.</li>
<li>En menor hay tres formas cómodas (Mim, Lam, Rem).</li></ul>`,
    params: [P_TONIC12, { k: "minor", t: "select", label: "Tipo", opts: [["0", "Mayor (5 formas)"], ["1", "Menor (3 formas)"]] }, P_EVERY, P_STRUM, P_DIR],
    def: { tonic: "0", minor: "0", every: "4", strum: "uno", dir: "idavuelta", npb: "1" },
    key: (p) => `caged5|${p.minor}|${p.every}|${p.strum}`,
    npbOf: (p) => (STRUMS[p.strum] || STRUMS.uno).npb,
    chordsOf: (p) => { const r = cagedRun(+p.tonic, p.minor === "1"); return p.dir === "idavuelta" ? [...r, ...r.slice(0, -1).reverse()] : r; },
    gen: (p) => { const r = cagedRun(+p.tonic, p.minor === "1"); return chordLap(p.dir === "idavuelta" ? [...r, ...r.slice(0, -1).reverse()] : r, +p.every, p.strum); },
    title: (p) => `${NOTE_NAMES[+p.tonic]}${p.minor === "1" ? "m" : ""} en todas sus formas`,
  },
  {
    id: "cagedIV", block: "acordes", view: "chords", name: "CAGED: I-IV-V en una zona", short: "Tres acordes sin mover la mano: forma de Mi y de La.",
    how: `<p>Las canciones de tres acordes (I-IV-V) se pueden tocar casi sin mover la mano: el I con forma de <b>Mi</b> (raíz en la 6.ª) y el IV y el V con forma de <b>La</b> (raíz en la 5.ª), en los mismos trastes.</p>
<ul><li>Elige el tono: la app coloca los tres acordes cerca.</li>
<li>Son acordes con cejilla: si cansa, practica antes «Un minuto» con dos de ellos.</li></ul>`,
    params: [{ ...P_TONIC12, label: "Tono" }, P_EVERY, P_STRUM],
    def: { tonic: "7", every: "4", strum: "uno", npb: "1" },
    key: (p) => `cagedIV|${p.every}|${p.strum}`,
    npbOf: (p) => (STRUMS[p.strum] || STRUMS.uno).npb,
    chordsOf: (p) => ivv(+p.tonic),
    gen: (p) => chordLap(ivv(+p.tonic), +p.every, p.strum),
    title: (p) => `I-IV-V-I en ${NOTE_NAMES[+p.tonic]}`,
  },
);
function ivv(pc) {
  const I = cagedChord(pc, "E", 1), lo = Math.max(1, I.base - 1);
  const IV = cagedChord((pc + 5) % 12, "A", lo), V = cagedChord((pc + 7) % 12, "A", lo);
  return [I, IV, V, I];
}
void CHORDS;

// Calentamiento: pasos con temporizador (sin metrónomo)
export const WARMUPS = [
  {
    id: "cal-antes", name: "Antes de tocar", mins: "≈ 4 min", short: "Muñecas, dedos y antebrazos, suave.",
    steps: [
      { t: "Sacude las manos", d: "Brazos relajados a los lados. Sacude las manos suavemente, como si te las secaras.", s: 20 },
      { t: "Círculos de muñeca", d: "Puños flojos. Gira las muñecas despacio, 10 veces hacia un lado y 10 hacia el otro.", s: 30 },
      { t: "Abrir y cerrar", d: "Cierra las manos sin apretar y ábrelas del todo, separando bien los dedos. Despacio.", s: 30 },
      { t: "Pulgar con cada dedo", d: "Toca con la punta del pulgar la punta de cada dedo: índice, medio, anular, meñique… y vuelta. Las dos manos.", s: 40 },
      { t: "Separar los dedos", d: "Manos abiertas sobre la mesa. Levanta cada dedo uno a uno, sin que se muevan los demás.", s: 40 },
      { t: "Estirar flexores · mano izquierda", d: "Brazo izquierdo al frente, palma hacia arriba. Con la otra mano lleva los dedos suavemente hacia abajo. Sin dolor: solo tirantez ligera.", s: 20 },
      { t: "Estirar flexores · mano derecha", d: "Lo mismo con el brazo derecho.", s: 20 },
      { t: "Estirar extensores · las dos", d: "Brazo al frente, palma hacia abajo; con la otra mano lleva la mano suavemente hacia ti. Diez segundos cada una.", s: 25 },
      { t: "Con la guitarra: notas largas", d: "Toca notas sueltas muy despacio, apretando lo justo, cualquier traste. Las manos se calientan tocando suave.", s: 45 },
    ],
  },
  {
    id: "cal-rapido", name: "Rápido", mins: "≈ 2 min", short: "Para cuando hay poco tiempo.",
    steps: [
      { t: "Círculos de muñeca", d: "Puños flojos. Gira las muñecas despacio hacia un lado y hacia el otro.", s: 25 },
      { t: "Abrir y cerrar", d: "Cierra las manos sin apretar y ábrelas del todo, separando bien los dedos.", s: 25 },
      { t: "Pulgar con cada dedo", d: "Toca con la punta del pulgar la punta de cada dedo, ida y vuelta. Las dos manos.", s: 30 },
      { t: "Con la guitarra: notas largas", d: "Notas sueltas muy despacio, apretando lo justo.", s: 40 },
    ],
  },
  {
    id: "cal-pausa", name: "Pausa entre ejercicios", mins: "≈ 1 min", short: "Para descargar la mano izquierda.",
    steps: [
      { t: "Suelta la guitarra", d: "Deja caer los brazos y sacude las manos.", s: 15 },
      { t: "Abrir y cerrar", d: "Abre y cierra las manos despacio.", s: 20 },
      { t: "Estirar flexores", d: "Palma arriba, lleva los dedos suavemente hacia abajo con la otra mano. Una y otra.", s: 25 },
    ],
  },
];
export const SAFETY = "Nada de esto debe doler. Si notas dolor, hormigueo o pinchazos, para y descansa; si se repite, consúltalo con tu médico o fisioterapeuta.";

export const byId = (id) => EXERCISES.find(e => e.id === id);
