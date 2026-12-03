// Acordes: biblioteca, formas CAGED y diagramas (SVG). Trastes de la 6.ª a la 1.ª; null = cuerda que no suena.
const OPEN_MIDI = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 }; // (igual que en exercises.js; aquí para no crear dependencia circular)

const C = (name, frets, fingers, group) => ({ name, frets, fingers, group });
export const CHORDS = [
  // abiertos mayores
  C("Do", [null, 3, 2, 0, 1, 0], [0, 3, 2, 0, 1, 0], "abiertos"),
  C("Re", [null, null, 0, 2, 3, 2], [0, 0, 0, 1, 3, 2], "abiertos"),
  C("Mi", [0, 2, 2, 1, 0, 0], [0, 2, 3, 1, 0, 0], "abiertos"),
  C("Fa (sin cejilla)", [null, null, 3, 2, 1, 1], [0, 0, 3, 2, 1, 1], "abiertos"),
  C("Sol", [3, 2, 0, 0, 0, 3], [2, 1, 0, 0, 0, 3], "abiertos"),
  C("La", [null, 0, 2, 2, 2, 0], [0, 0, 1, 2, 3, 0], "abiertos"),
  // abiertos menores
  C("Lam", [null, 0, 2, 2, 1, 0], [0, 0, 2, 3, 1, 0], "abiertos"),
  C("Rem", [null, null, 0, 2, 3, 1], [0, 0, 0, 2, 3, 1], "abiertos"),
  C("Mim", [0, 2, 2, 0, 0, 0], [0, 2, 3, 0, 0, 0], "abiertos"),
  // séptimas
  C("Do7", [null, 3, 2, 3, 1, 0], [0, 3, 2, 4, 1, 0], "septimas"),
  C("Re7", [null, null, 0, 2, 1, 2], [0, 0, 0, 2, 1, 3], "septimas"),
  C("Mi7", [0, 2, 0, 1, 0, 0], [0, 2, 0, 1, 0, 0], "septimas"),
  C("Sol7", [3, 2, 0, 0, 0, 1], [3, 2, 0, 0, 0, 1], "septimas"),
  C("La7", [null, 0, 2, 0, 2, 0], [0, 0, 2, 0, 3, 0], "septimas"),
  C("Si7", [null, 2, 1, 2, 0, 2], [0, 2, 1, 3, 0, 4], "septimas"),
  C("Lam7", [null, 0, 2, 0, 1, 0], [0, 0, 2, 0, 1, 0], "septimas"),
  C("Mim7", [0, 2, 0, 0, 0, 0], [0, 2, 0, 0, 0, 0], "septimas"),
  C("Rem7", [null, null, 0, 2, 1, 1], [0, 0, 0, 2, 1, 1], "septimas"),
  // con cejilla
  C("Fa", [1, 3, 3, 2, 1, 1], [1, 3, 4, 2, 1, 1], "cejilla"),
  C("Fa♯m", [2, 4, 4, 2, 2, 2], [1, 3, 4, 1, 1, 1], "cejilla"),
  C("Sim", [null, 2, 4, 4, 3, 2], [0, 1, 3, 4, 2, 1], "cejilla"),
  C("Si", [null, 2, 4, 4, 4, 2], [0, 1, 2, 3, 4, 1], "cejilla"),
  C("Do♯m", [null, 4, 6, 6, 5, 4], [0, 1, 3, 4, 2, 1], "cejilla"),
  C("Solm", [3, 5, 5, 3, 3, 3], [1, 3, 4, 1, 1, 1], "cejilla"),
  // power chords
  C("Mi5", [0, 2, 2, null, null, null], [0, 1, 2, 0, 0, 0], "power"),
  C("Fa5", [1, 3, 3, null, null, null], [1, 3, 4, 0, 0, 0], "power"),
  C("Sol5", [3, 5, 5, null, null, null], [1, 3, 4, 0, 0, 0], "power"),
  C("La5", [null, 0, 2, 2, null, null], [0, 0, 1, 2, 0, 0], "power"),
  C("Si5", [null, 2, 4, 4, null, null], [0, 1, 3, 4, 0, 0], "power"),
  C("Do5", [null, 3, 5, 5, null, null], [0, 1, 3, 4, 0, 0], "power"),
  C("Re5", [null, 5, 7, 7, null, null], [0, 1, 3, 4, 0, 0], "power"),
];
export const GROUPS = { abiertos: "Abiertos", septimas: "Séptimas", cejilla: "Con cejilla", power: "Power chords" };
export const chordByName = (n) => CHORDS.find(c => c.name.toLowerCase() === String(n).trim().toLowerCase());
export const chordMidis = (frets) => frets.map((f, i) => f == null ? null : OPEN_MIDI[6 - i] + f).filter(m => m != null);

// ---- CAGED (formas movibles; f = trastes relativos a la base, de la 6.ª a la 1.ª; s = cuerda de la raíz; o = traste de la raíz respecto a la base)
export const SHAPES = {
  C: { s: 5, o: 3, f: [null, 3, 2, 0, 1, 0], fing: [0, 4, 3, 1, 2, 1] },
  A: { s: 5, o: 0, f: [null, 0, 2, 2, 2, 0], fing: [0, 1, 2, 3, 4, 1] },
  G: { s: 6, o: 3, f: [3, 2, 0, 0, 0, 3], fing: [3, 2, 1, 1, 1, 4] },
  E: { s: 6, o: 0, f: [0, 2, 2, 1, 0, 0], fing: [1, 3, 4, 2, 1, 1] },
  D: { s: 4, o: 0, f: [null, null, 0, 2, 3, 2], fing: [0, 0, 1, 2, 4, 3] },
  Em: { s: 6, o: 0, f: [0, 2, 2, 0, 0, 0], fing: [1, 3, 4, 1, 1, 1], minor: true },
  Am: { s: 5, o: 0, f: [null, 0, 2, 2, 1, 0], fing: [0, 1, 3, 4, 2, 1], minor: true },
  Dm: { s: 4, o: 0, f: [null, null, 0, 2, 3, 1], fing: [0, 0, 1, 3, 4, 2], minor: true },
};
export const SHAPE_NAME = { C: "Do", A: "La", G: "Sol", E: "Mi", D: "Re", Em: "Mim", Am: "Lam", Dm: "Rem" };
const PC_OPEN = { 6: 4, 5: 9, 4: 2, 3: 7, 2: 11, 1: 4 };
export const NOTE_NAMES = ["Do", "Do♯", "Re", "Mi♭", "Mi", "Fa", "Fa♯", "Sol", "La♭", "La", "Si♭", "Si"];
// Acorde con una forma CAGED: { name, frets (absolutos), fingers, root (cuerda), shape }
export function cagedChord(pc, shape, minBase = 0) {
  const sh = SHAPES[shape];
  let base = (pc - PC_OPEN[sh.s] + 12) % 12 - sh.o; if (base < 0) base += 12;
  while (base < minBase) base += 12;
  const open = base === 0;
  return {
    name: `${NOTE_NAMES[pc]}${sh.minor ? "m" : ""}`, sub: `forma de ${SHAPE_NAME[shape]}`, shape, root: sh.s, base,
    frets: sh.f.map(f => f == null ? null : base + f),
    fingers: open ? sh.f.map(f => f ? null : 0) : sh.fing.map((x, i) => sh.f[i] == null ? 0 : x),
  };
}
// Las 5 formas de un acorde, de grave a aguda
export function cagedRun(pc, minor = false) {
  const keys = minor ? ["Em", "Am", "Dm"] : ["C", "A", "G", "E", "D"];
  return keys.map(k => cagedChord(pc, k)).sort((a, b) => a.base - b.base);
}

// ---- Diagrama vertical (SVG en texto)
export function diagramSVG(ch, { w = 110, active = false, small = false } = {}) {
  const fr = ch.frets, played = fr.filter(f => f != null && f > 0);
  const max = played.length ? Math.max(...played) : 0, min = played.length ? Math.min(...played) : 0;
  const start = max <= 4 ? 1 : min, span = Math.max(4, max - start + 1);
  const pad = 16, top = 24, H = top + span * 20 + 8, W = 6 * 0 + 5 * 16 + pad * 2;
  const x = (i) => pad + i * 16, y = (k) => top + k * 20;
  let g = `<svg viewBox="0 0 ${W} ${H}" width="${small ? w * 0.75 : w}" class="dg${active ? " on" : ""}" aria-label="Acorde ${ch.name}">`;
  for (let k = 0; k <= span; k++) g += `<line x1="${x(0)}" x2="${x(5)}" y1="${y(k)}" y2="${y(k)}" class="dg-fret"${k === 0 && start === 1 ? ' stroke-width="4"' : ""}/>`;
  for (let i = 0; i < 6; i++) g += `<line x1="${x(i)}" x2="${x(i)}" y1="${y(0)}" y2="${y(span)}" class="dg-str"/>`;
  if (start > 1) g += `<text x="${pad - 5}" y="${y(0) + 14}" class="dg-base" text-anchor="end">${start}</text>`;
  // cejilla: mismo dedo en varias cuerdas del mismo traste
  if (ch.fingers) {
    const by = {};
    fr.forEach((f, i) => { const d = ch.fingers[i]; if (f > 0 && d) { const k = `${d}|${f}`; (by[k] ||= []).push(i); } });
    for (const [k, idx] of Object.entries(by)) if (idx.length > 1) {
      const f = +k.split("|")[1], yy = y(f - start) + 10;
      g += `<rect x="${x(Math.min(...idx)) - 6}" y="${yy - 6}" width="${x(Math.max(...idx)) - x(Math.min(...idx)) + 12}" height="12" rx="6" class="dg-barre"/>`;
    }
  }
  fr.forEach((f, i) => {
    const sNum = 6 - i, isRoot = ch.root === sNum;
    if (f == null) g += `<text x="${x(i)}" y="${top - 7}" class="dg-x" text-anchor="middle">×</text>`;
    else if (f === 0) g += `<circle cx="${x(i)}" cy="${top - 11}" r="4.5" class="dg-open${isRoot ? " root" : ""}"/>`;
    else {
      const cy = y(f - start) + 10;
      g += `<circle cx="${x(i)}" cy="${cy}" r="7" class="dg-dot${isRoot ? " root" : ""}"/>`;
      const d = ch.fingers?.[i]; if (d) g += `<text x="${x(i)}" y="${cy + 3.6}" class="dg-fing" text-anchor="middle">${d}</text>`;
    }
  });
  return g + "</svg>";
}
