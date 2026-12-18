// Datos de la caja de ritmos: compases, instrumentos y cómo se guarda un ritmo.
// Un ritmo: { id, name, cat, ts, bars, tempo, swing, swMode, kit, parts:{A,B,R,F}, user, updatedAt }
// Cada parte: { instrumento: "x..xX.o." } → "." nada · "o" flojo · "x" normal · "X" fuerte. Los espacios y "|" se ignoran.
// A y B duran «bars» compases; R (redoble) y F (final) duran un compás.

export const METERS = {
  "4/4": { beats: 4, sub: 4, label: "4/4" },
  "3/4": { beats: 3, sub: 4, label: "3/4" },
  "2/4": { beats: 2, sub: 4, label: "2/4" },
  "5/4": { beats: 5, sub: 4, label: "5/4" },
  "6/8": { beats: 2, sub: 3, label: "6/8" },
  "12/8": { beats: 4, sub: 3, label: "12/8" },
};
export const stepsPerBar = (ts) => METERS[ts].beats * METERS[ts].sub;

// instrumentos: grupo de mezcla, panorama (desde el batería) y si viene del juego de batería o de percusión
export const INSTR = [
  ["bombo", "Bombo", "bombo", 0, "kit"],
  ["caja", "Caja", "caja", 0, "kit"],
  ["aro", "Golpe de aro", "caja", 0, "kit"],
  ["palmada", "Palmada", "caja", 0.05, "kit"],
  ["charles", "Charles cerrado", "charles", -0.3, "kit"],
  ["charlesab", "Charles abierto", "charles", -0.3, "kit"],
  ["charlespie", "Charles con el pie", "charles", -0.3, "kit"],
  ["ride", "Ride", "platos", 0.35, "kit"],
  ["campana", "Campana del ride", "platos", 0.35, "kit"],
  ["crash", "Crash", "platos", -0.25, "kit"],
  ["splash", "Splash", "platos", -0.15, "kit"],
  ["china", "China", "platos", 0.25, "kit"],
  ["toma", "Tom agudo", "toms", -0.15, "kit"],
  ["tomm", "Tom medio", "toms", 0.05, "kit"],
  ["tomg", "Tom base", "toms", 0.3, "kit"],
  ["pandereta", "Pandereta", "perc", -0.4, "perc"],
  ["shaker", "Shaker", "perc", 0.4, "perc"],
  ["maracas", "Maracas", "perc", 0.35, "perc"],
  ["cencerro", "Cencerro", "perc", 0.2, "perc"],
  ["claves", "Claves", "perc", -0.2, "perc"],
  ["bongoa", "Bongó agudo", "perc", -0.35, "perc"],
  ["bongog", "Bongó grave", "perc", -0.25, "perc"],
  ["congaa", "Conga abierta", "perc", 0.3, "perc"],
  ["congam", "Conga apagada", "perc", 0.3, "perc"],
  ["congag", "Conga grave", "perc", 0.4, "perc"],
].map(([id, name, group, pan, src]) => ({ id, name, group, pan, src }));
export const INSTR_BY = Object.fromEntries(INSTR.map(i => [i.id, i]));
export const ORDER = INSTR.map(i => i.id);
export const GROUPS = [["bombo", "Bombo"], ["caja", "Caja"], ["charles", "Charles"], ["platos", "Platos"], ["toms", "Toms"], ["perc", "Percusión"]];
export const KITS = [["estandar", "Estándar"], ["sala", "Sala"], ["potente", "Potente (rock)"], ["jazz", "Jazz"], ["escobillas", "Escobillas"], ["electronica", "Electrónica (808)"]];
export const PARTS = [["A", "A"], ["B", "B"], ["R", "Redoble"], ["F", "Final"]];
export const VEL = { o: 0.42, x: 0.74, X: 1 };
export const MAX_RHYTHMS = 500;

const clean = (s) => String(s ?? "").replace(/[\s|]/g, "");
export function partLen(r, p) { return (p === "R" || p === "F" ? 1 : r.bars) * stepsPerBar(r.ts); }

// Deja una parte con la longitud justa y solo caracteres válidos
function fixTrack(s, n) {
  const t = clean(s).replace(/[^.oxX]/g, ".").slice(0, n);
  return t + ".".repeat(n - t.length);
}
export function sanitizeRhythm(r, { builtin = false } = {}) {
  if (!r || typeof r !== "object") return null;
  const ts = METERS[r.ts] ? r.ts : "4/4";
  const bars = [1, 2, 4].includes(Number(r.bars)) ? Number(r.bars) : 1;
  const out = {
    id: String(r.id || "").slice(0, 60) || "r-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    name: String(r.name || "Ritmo sin nombre").slice(0, 60),
    cat: String(r.cat || "Mis ritmos").slice(0, 40),
    ts, bars,
    tempo: Math.min(300, Math.max(30, Math.round(Number(r.tempo) || 100))),
    swing: Math.min(100, Math.max(0, Math.round(Number(r.swing) || 0))),
    swMode: ["0", "8", "16"].includes(String(r.swMode)) ? String(r.swMode) : "0",
    kit: KITS.some(([k]) => k === r.kit) ? r.kit : "estandar",
    parts: {},
    user: builtin ? 0 : 1,
    updatedAt: Number(r.updatedAt) || Date.now(),
  };
  if (r.desc) out.desc = String(r.desc).slice(0, 200);
  for (const [p] of PARTS) {
    const src = r.parts?.[p] || {};
    const n = partLen(out, p);
    const tracks = {};
    for (const id of ORDER) if (typeof src[id] === "string") { const t = fixTrack(src[id], n); if (/[oxX]/.test(t) || p === "A") tracks[id] = t; }
    out.parts[p] = tracks;
  }
  return out;
}
// Si un ritmo no trae redoble o final, se crean unos sencillos
export function ensureParts(r) {
  const n = stepsPerBar(r.ts), { beats, sub } = METERS[r.ts];
  if (!Object.values(r.parts.R || {}).some(t => /[oxX]/.test(t))) {
    const A = r.parts.A, keep = Math.max(0, n - 2 * sub);
    const R = {};
    for (const [k, t] of Object.entries(A)) if (k !== "crash") R[k] = t.slice(0, keep) + ".".repeat(n - keep);
    const tail = n - keep, toms = ["toma", "tomm", "tomg"];
    R.caja = (R.caja || ".".repeat(n)).slice(0, keep) + Array.from({ length: tail }, (_, i) => (i < tail / 2 ? (i % 2 ? "o" : "x") : ".")).join("");
    toms.forEach((tm, j) => { const seg = Math.floor(tail / 2 / 3) || 1; let s = ".".repeat(n).split(""); for (let i = 0; i < seg; i++) { const at = keep + Math.floor(tail / 2) + j * seg + i; if (at < n) s[at] = "x"; } R[tm] = s.join(""); });
    if (beats < 2) delete R.toma;
    r.parts.R = R;
  }
  if (!Object.values(r.parts.F || {}).some(t => /[oxX]/.test(t))) {
    const z = ".".repeat(n - 1);
    r.parts.F = { bombo: "X" + z, crash: "X" + z };
  }
  if (!Object.values(r.parts.B || {}).some(t => /[oxX]/.test(t))) r.parts.B = JSON.parse(JSON.stringify(r.parts.A));
  return r;
}
export const usedInstr = (r) => ORDER.filter(id => PARTS.some(([p]) => r.parts[p]?.[id] && /[oxX]/.test(r.parts[p][id])));
export const newId = () => "r-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- Canciones (fase 2) ---------- */
// { id, name, tempo (0 = cada ritmo con su tempo), kit ("" = cada ritmo con su batería), countBars, end:"final"|"stop"|"repeat",
//   secs:[{ label, rid, part:"A"|"B", bars, fill (redoble en el último compás), tempo (0 = el de la canción) }] }
export const SEC_LABELS = ["Intro", "Estrofa", "Estribillo", "Puente", "Solo", "Interludio", "Coda"];
export const MAX_SONGS = 300, MAX_SECS = 100;
export function sanitizeSong(s) {
  if (!s || typeof s !== "object") return null;
  const T = (v, d = 0) => { const n = Math.round(Number(v) || 0); return n ? Math.min(300, Math.max(30, n)) : d; };
  return {
    id: String(s.id || "").slice(0, 60) || "c-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    name: String(s.name || "Canción sin nombre").slice(0, 60),
    tempo: T(s.tempo, 0),
    kit: KITS.some(([k]) => k === s.kit) ? s.kit : "",
    countBars: [0, 1, 2].includes(Number(s.countBars)) ? Number(s.countBars) : 1,
    end: ["final", "stop", "repeat"].includes(s.end) ? s.end : "final",
    secs: (Array.isArray(s.secs) ? s.secs : []).slice(0, MAX_SECS).map(x => ({
      label: String(x?.label ?? "").slice(0, 30), rid: String(x?.rid || "").slice(0, 60),
      part: x?.part === "B" ? "B" : "A", bars: Math.min(256, Math.max(1, Math.round(Number(x?.bars) || 4))),
      fill: x?.fill ? 1 : 0, tempo: T(x?.tempo, 0),
    })),
    updatedAt: Number(s.updatedAt) || Date.now(),
  };
}
export const newSongId = () => "c-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
