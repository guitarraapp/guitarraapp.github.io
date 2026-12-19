// Fase 11.3: cambiar de tonalidad (transportar) y cejilla.
// - Los acordes se cambian al dibujarlos: la pieza guardada no se toca hasta que eliges «Guardar copia».
// - Se respeta la forma de escribir cada acorde (Do o C, mayúscula o minúscula) y lo que lleva detrás (m7, sus4, /Mi…).
// - Sostenidos o bemoles según la tonalidad de destino (Sib y no La#).
// - Los diagramas de acordes salen de tu biblioteca si el acorde nuevo está en ella; si no, se mueve la forma por el mástil.

const ES = ["Do", "Do#", "Re", "Re#", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "La#", "Si"];
const ES_B = ["Do", "Reb", "Re", "Mib", "Mi", "Fa", "Solb", "Sol", "Lab", "La", "Sib", "Si"];
const EN = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const EN_B = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const PC_ES = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11 };
const PC_EN = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const ACC = (a) => (a === "#" || a === "♯" ? 1 : a === "b" || a === "♭" ? -1 : 0);
const mod12 = (n) => ((n % 12) + 12) % 12;

// Raíz al principio de un nombre: { pc, es, len, lower }
function rootAt(s) {
  let m = s.match(/^(do|re|mi|fa|sol|la|si)([#b♯♭]?)/i);
  if (m) {
    // «Si» seguido de «b» es Sib; pero «Dob»… también: las dos formas valen
    return { pc: mod12(PC_ES[m[1].toLowerCase()] + ACC(m[2])), es: true, len: m[0].length, lower: m[1][0] === m[1][0].toLowerCase() };
  }
  m = s.match(/^([A-G])([#b♯♭]?)/);
  if (m) return { pc: mod12(PC_EN[m[1].toLowerCase()] + ACC(m[2])), es: false, len: m[0].length, lower: false };
  return null;
}
const spell = (pc, es, flats, lower) => { const n = (es ? (flats ? ES_B : ES) : (flats ? EN_B : EN))[mod12(pc)]; return lower ? n.toLowerCase() : n; };

// ¿Es un acorde? (para no tocar «N.C.», «%», textos…)
export function isChordName(name) {
  const s = String(name || "").trim();
  const r = rootAt(s);
  if (!r) return false;
  const rest = s.slice(r.len);
  return /^[a-zA-Z0-9#b♯♭+°ø()\-\/Δ]*$/.test(rest) && (rest === "" || /^(m|min|maj|M|dim|aug|sus|add|[0-9]|\+|°|ø|\(|\/|-|Δ)/.test(rest));
}
export function transposeName(name, k, flats = false) {
  const s0 = String(name ?? "");
  const s = s0.trim();
  if (!k || !isChordName(s)) return s0;
  const r = rootAt(s);
  let rest = s.slice(r.len);
  const sl = rest.match(/^(.*)\/(do|re|mi|fa|sol|la|si|[A-G])([#b♯♭]?)$/i);
  if (sl) {
    const br = rootAt(sl[2] + sl[3]);
    rest = sl[1] + "/" + (br ? spell(br.pc + k, br.es, flats, br.lower) : sl[2] + sl[3]);
  }
  return spell(r.pc + k, r.es, flats, r.lower) + rest;
}
export function chordRoot(name) { const r = rootAt(String(name || "").trim()); return r ? r.pc : null; }
const isMinorName = (name) => { const s = String(name || "").trim(), r = rootAt(s); return Boolean(r) && /^(m(?!aj)|min|-)/.test(s.slice(r.len)) && !/^M/.test(s.slice(r.len)); };

// Tonalidad que usa bemoles: Fa, Sib, Mib, Lab, Reb (y sus relativas menores)
export function useFlats(pc, minor = false) { const maj = minor ? mod12(pc + 3) : mod12(pc); return [5, 10, 3, 8, 1].includes(maj); }
export function keyName(pc, minor = false, es = true) {
  const flats = useFlats(pc, minor);
  return spell(pc, es, flats, false) + (minor ? (es ? "m" : "m") : "");
}

/* ---------- Acordes de una pieza ---------- */
export function pieceChords(piece) {
  const out = [];
  for (const pg of piece.pages) for (const o of pg.objs) {
    if (o.t === "boxes") for (const c of o.cells || []) for (const x of c.c || []) if (isChordName(x)) out.push(x);
    if (o.t === "chord" && isChordName(o.model?.name)) out.push(o.model.name);
  }
  return out;
}
// Tono probable: el último acorde de la pieza (casi siempre la tónica); si no, el primero
export function guessKey(piece) {
  // primero las cajas (la canción); los diagramas sueltos solo si no hay cajas
  const boxes = [], diag = [];
  for (const pg of piece.pages) for (const o of pg.objs) {
    if (o.t === "boxes") for (const c of o.cells || []) for (const x of c.c || []) if (isChordName(x)) boxes.push(x);
    if (o.t === "chord" && isChordName(o.model?.name)) diag.push(o.model.name);
  }
  if (!boxes.length && !diag.length) return null;
  const last = boxes.length ? boxes[boxes.length - 1] : diag[0];
  const pc = chordRoot(last), minor = isMinorName(last);
  const es = rootAt(String(last).trim())?.es ?? true;
  return { pc, minor, es };
}

/* ---------- Diagramas de acordes ---------- */
const toEn = (name) => { const r = rootAt(name); return r ? spell(r.pc, false, /b|♭/.test(name.slice(1, r.len)), false) + name.slice(r.len) : name; };
function libFind(lib, name) {
  if (!lib) return null;
  if (lib[name]) return lib[name];
  const en = toEn(name), r = rootAt(name);
  if (lib[en]) return lib[en];
  if (r) { // misma raíz con el otro nombre del sostenido/bemol (Do# = Reb)
    const rest = name.slice(r.len);
    for (const alt of [EN[r.pc] + rest, EN_B[r.pc] + rest, ES[r.pc] + rest, ES_B[r.pc] + rest]) if (lib[alt]) return lib[alt];
  }
  return null;
}
// Mueve la forma k trastes (las cuerdas al aire pasan a una cejilla)
function shiftShape(m, k) {
  k = mod12(k);
  const sounding = (m.pos || []).map(p => (Array.isArray(p) ? p : []));
  const frets = sounding.flat().filter(f => f > 0);
  const hasOpen = sounding.some(p => p.includes(0));
  if (!hasOpen && frets.length && Math.min(...frets) - (12 - k) >= 1) k -= 12; // mejor bajar que subir mucho
  const pos = sounding.map(p => p.map(f => (f < 0 ? f : f + k)));
  const cej = (m.cejillas || []).map(c => ({ ...c, traste: c.traste + k }));
  if (hasOpen && k > 0) {
    const strs = sounding.map((p, i) => (p.some(f => f >= 0) ? i + 1 : 0)).filter(Boolean);
    cej.push({ traste: k, desde: Math.min(...strs), hasta: 6 });
  }
  const all = pos.flat().filter(f => f > 0);
  const lo = all.length ? Math.min(...all) : 1, hi = all.length ? Math.max(...all) : 1;
  const traste = hi <= 5 ? 1 : lo;
  return { ...m, pos, cejillas: cej.filter(c => c.traste >= 1), traste, frets: Math.max(m.frets || 5, hi - traste + 1) };
}
export function transposeDiagram(model, k, flats, lib) {
  const name = transposeName(model.name, k, flats);
  if (name === model.name) return { model, found: true };
  const hit = libFind(lib, name);
  if (hit) return { model: { ...hit, name, label: model.label }, found: true };
  return { model: { ...shiftShape(model, k), name }, found: false };
}

/* ---------- Objetos y piezas ---------- */
export function transposeObj(o, k, flats, lib) {
  if (!k) return o;
  if (o.t === "boxes") return { ...o, cells: o.cells.map(c => ({ ...c, c: (c.c || []).map(x => transposeName(x, k, flats)) })) };
  if (o.t === "chord" && o.model) return { ...o, model: transposeDiagram(o.model, k, flats, lib).model };
  return o;
}
// Copia de la pieza con los acordes cambiados (no toca la original)
export function transposePiece(piece, k, flats, lib) {
  if (!k) return piece;
  return { ...piece, pages: piece.pages.map(pg => ({ ...pg, objs: pg.objs.map(o => transposeObj(o, k, flats, lib)) })) };
}
// Diagramas que no estaban en la biblioteca (se avisa)
export function missingDiagrams(piece, k, flats, lib) {
  const out = new Set();
  if (!k) return [];
  for (const pg of piece.pages) for (const o of pg.objs) if (o.t === "chord" && o.model?.name) { const r = transposeDiagram(o.model, k, flats, lib); if (!r.found) out.add(r.model.name); }
  return [...out];
}

/* ---------- Cejilla ---------- */
const EASY_MAJ = [0, 2, 4, 7, 9]; // Do, Re, Mi, Sol, La
const EASY_MIN = [9, 4, 2];       // Lam, Mim, Rem
// Para que suene en «target» (pc), qué posiciones fáciles y en qué traste poner la cejilla
export function capoOptions(target, minor) {
  return (minor ? EASY_MIN : EASY_MAJ).map(shape => ({ shape, capo: mod12(target - shape) })).filter(o => o.capo <= 7).sort((a, b) => a.capo - b.capo);
}
export const soundsIn = (shapePc, capo) => mod12(shapePc + capo);
