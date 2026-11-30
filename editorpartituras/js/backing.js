// Fase 11: acompañamiento (bajo, acordes y percusión) generado a partir de las cajas de acordes.
// Todo se genera en el navegador (Web Audio), sin librerías ni sonidos descargados:
// - guitarra y bajo: cuerda pulsada (algoritmo Karplus-Strong), calculada una vez por nota y guardada en memoria;
// - percusión: bombo, caja, charles, maracas, bongós, cajón y clave sintetizados.
// El reproductor (practice.js) avisa de cada pulso con su hora exacta y aquí se programan las notas de ese pulso.
import { BOX_KINDS, textToStrum, parseTs } from "./music.js";
import { BACK_STYLES } from "./model.js";

/* ================= Acordes: nombre → notas ================= */
const PC_ES = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11 };
const PC_EN = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
function notePc(name, acc) {
  const k = name.toLowerCase();
  const base = PC_ES[k] ?? PC_EN[k];
  if (base == null) return null;
  return (base + (acc === "#" ? 1 : acc === "b" ? -1 : 0) + 12) % 12;
}
const NOTE_RE = /^(do|re|mi|fa|sol|la|si)([#b]?)|^([A-G])([#b]?)/i;
// «Lam7», «Sol/Si», «Fa#m», «Am7», «Do°», «Rem7b5»… → { root, bass, iv: intervalos }
export function parseChord(name) {
  let s = String(name || "").trim().replace(/♯/g, "#").replace(/♭/g, "b").replace(/\s+/g, "");
  if (!s || /^(n\.?c\.?|-+|%|\?|x)$/i.test(s)) return null;
  let bass = null;
  const sl = s.match(/^(.+?)\/(do|re|mi|fa|sol|la|si|[A-G])([#b]?)$/i);
  if (sl) { bass = notePc(sl[2], sl[3]); s = sl[1]; }
  let m = s.match(/^(do|re|mi|fa|sol|la|si)([#b]?)(.*)$/i);
  let root;
  if (m) root = notePc(m[1], m[2]);
  else { m = s.match(/^([A-G])([#b]?)(.*)$/); if (!m) return null; root = notePc(m[1], m[2]); }
  if (root == null) return null;
  const q = m[3] || "";
  const ql = q.toLowerCase();
  let iv;
  if (/^(dim|°|o)(7)?/.test(ql)) iv = /7/.test(ql) ? [0, 3, 6, 9] : [0, 3, 6];
  else if (/^(ø|m7b5|m7\(b5\)|-7b5)/.test(ql)) iv = [0, 3, 6, 10];
  else if (/^(aug|\+)/.test(ql)) iv = [0, 4, 8];
  else if (/^5$/.test(ql)) iv = [0, 7];
  else {
    const minor = /^(m(?!aj)|min|-)/.test(q) && !/^M/.test(q);
    let third = minor ? 3 : 4;
    if (/sus2/.test(ql)) third = 2; else if (/sus4?/.test(ql)) third = 5;
    iv = [0, third, 7];
    const rest = q.replace(/^(min|m(?!aj)|-)/, "");
    const ext = rest.replace(/add\d+|sus\d?|[b#+]\d+/g, ""); // «add9», «sus4», «b5» no son séptimas
    if (/(maj7|M7|7M|Δ|maj9)/.test(ext)) iv.push(11);
    else if (/(^|[^1])(7|9|11|13)/.test(ext)) iv.push(10);
    if (/6/.test(ext) && !/(^|[^1])7/.test(ext)) iv.push(9);
    if (/(9|add2|add9)/.test(rest)) iv.push(2);
    if (/b5/.test(rest)) iv[iv.indexOf(7)] = 6;
    if (/(#5|\+5)/.test(rest)) iv[iv.indexOf(7)] = 8;
  }
  return { root, bass: bass ?? root, iv: [...new Set(iv)].sort((a, b) => a - b) };
}
// Posición tipo «cejilla» en la guitarra: grave en la 6.ª cuerda y el resto por encima (de Mi2 a Re#3)
export function voicing(ch) {
  const r = 40 + ((ch.root - 4 + 12) % 12);
  const has = (x) => ch.iv.includes(x);
  const third = [4, 3, 5, 2].find(has);
  const fifth = [7, 6, 8].find(has);
  const sev = [10, 11, 9].find(has);
  let notes;
  if (third == null) notes = [r, r + 7, r + 12, r + 19]; // quinta (power chord)
  else {
    notes = [r, r + (fifth ?? 7), r + (sev ?? 12), r + 12 + third, r + 12 + (fifth ?? 7), has(2) && sev == null ? r + 14 + 12 : r + 24];
  }
  if (ch.bass !== ch.root) { // acorde con bajo distinto: Do/Mi
    let b = r - ((ch.root - ch.bass + 12) % 12);
    if (b < 38) b += 12;
    notes = [b, ...notes.filter(n => n > b + 2)];
  }
  return [...new Set(notes.filter(n => n <= 77))].sort((a, b) => a - b);
}
const bassNote = (ch) => 28 + ((ch.bass - 4 + 12) % 12); // de Mi1 a Re#2
const midiHz = (m) => 440 * 2 ** ((m - 69) / 12);

/* ================= Sonidos ================= */
// Cuerda pulsada: ruido filtrado que se repite cada periodo y se va apagando
function pluck(ctx, midi, { dur = 2.2, bright = 0.55, t60 = 2.6 } = {}) {
  const sr = ctx.sampleRate, f = midiHz(midi);
  const N = Math.max(2, Math.round(sr / f - 0.5));
  const len = Math.floor(sr * dur);
  const buf = ctx.createBuffer(1, len, sr), y = buf.getChannelData(0);
  let lp = 0, mean = 0;
  for (let i = 0; i < N; i++) { lp += bright * ((Math.random() * 2 - 1) - lp); y[i] = lp; mean += lp; }
  mean /= N;
  let pk = 0;
  for (let i = 0; i < N; i++) { y[i] -= mean; pk = Math.max(pk, Math.abs(y[i])); }
  const g = (0.5 / Math.max(1e-4, pk));
  for (let i = 0; i < N; i++) y[i] *= g;
  const rho = 10 ** (-3 / (t60 * f)); // pérdida por periodo para que suene unos t60 segundos
  y[N] = rho * y[0];
  for (let i = N + 1; i < len; i++) y[i] = rho * 0.5 * (y[i - N] + y[i - N - 1]);
  // final suave
  const tail = Math.min(len, Math.floor(sr * 0.08));
  for (let i = 0; i < tail; i++) y[len - 1 - i] *= i / tail;
  return buf;
}
function noiseBuf(ctx) {
  const len = ctx.sampleRate, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

/* ================= Estilos ================= */
// Cada estilo da, para un compás de n pulsos, dónde suenan el bajo, los acordes y la percusión (posición en pulsos).
// Bajo: deg R = fundamental (o el bajo de Do/Mi), 5 = quinta, 8 = octava. Acordes: «strum» (rasgueo D U X), «arp» (arpegio) o «chop» (golpes cortos).
// Las piezas en 6/8, 9/8 o 12/8 cuentan en corcheas: se agrupan de 3 en 3.
function grid(n, d) { const g = d === 8 && n % 3 === 0 ? 3 : 1; return { g, P: n / g, pulse: (k) => k * g }; }
const eighths = (n, d) => { const { g } = grid(n, d); return g === 3 ? Array.from({ length: n }, (_, i) => i) : Array.from({ length: n * 2 }, (_, i) => i / 2); };
const STYLE_DEF = {
  balada: { // balada pop: Ti amo, Stand by me
    strum: "D-DU-UDU", chords: "strum",
    bass: (n, d) => { const { P, pulse } = grid(n, d); if (P === 4) return [{ p: 0, deg: "R", len: 1.4 }, { p: 1.5, deg: "R", len: 0.45 }, { p: 2, deg: "5", len: 1.4 }, { p: 3.5, deg: "R", len: 0.45 }]; return Array.from({ length: P }, (_, k) => ({ p: pulse(k), deg: k % 2 ? "5" : "R", len: pulse(1) * 0.9 })); },
    drums: (n, d) => { const { P, pulse } = grid(n, d); const ev = eighths(n, d).map((p, i) => ({ p, i: "hh", v: i % 2 ? 0.28 : 0.42 }));
      for (let k = 0; k < P; k++) ev.push(k % 2 ? { p: pulse(k), i: "sn", v: 0.7 } : { p: pulse(k), i: "kick", v: 0.9 });
      if (P === 4) ev.push({ p: 2.5, i: "kick", v: 0.55 }); return ev; },
  },
  bolero: { // Perfidia
    strum: "D-XUD-XU", chords: "strum",
    bass: (n, d) => { const { P, pulse } = grid(n, d); if (P === 4) return [{ p: 0, deg: "R", len: 1.4 }, { p: 1.5, deg: "5", len: 0.45 }, { p: 2, deg: "5", len: 1.8 }]; return [{ p: 0, deg: "R", len: pulse(1) * 1.4 }, ...Array.from({ length: P - 1 }, (_, k) => ({ p: pulse(k + 1), deg: "5", len: pulse(1) * 0.9 }))]; },
    drums: (n, d) => { const ev = eighths(n, d).map((p, i) => ({ p, i: "shaker", v: i % 2 ? 0.25 : 0.38 }));
      const { P, pulse } = grid(n, d);
      for (let k = 0; k < P; k++) { ev.push({ p: pulse(k), i: k % 2 ? "bongoLo" : "bongoHi", v: k % 2 ? 0.6 : 0.4 }); ev.push({ p: pulse(k) + (grid(n, d).g === 3 ? 1.5 : 0.5), i: "bongoHi", v: 0.28 }); }
      if (P === 4) ev.push({ p: 0, i: "clave", v: 0.35 }, { p: 1.5, i: "clave", v: 0.35 }, { p: 3, i: "clave", v: 0.35 });
      return ev; },
  },
  rock: { // balada rock / medio tiempo: Hotel California
    strum: "D-DU-UDU", chords: "strum",
    bass: (n, d) => eighths(n, d).map((p, i) => ({ p, deg: (n === 4 && i === 7) ? "5" : "R", len: (grid(n, d).g === 3 ? 0.9 : 0.45), v: i % 2 ? 0.7 : 0.9 })),
    drums: (n, d) => { const { P, pulse } = grid(n, d); const ev = eighths(n, d).map((p, i) => ({ p, i: "hh", v: i % 2 ? 0.3 : 0.45 }));
      for (let k = 0; k < P; k++) ev.push(k % 2 ? { p: pulse(k), i: "sn", v: 0.8 } : { p: pulse(k), i: "kick", v: 0.95 });
      if (P === 4) ev.push({ p: 1.5, i: "kick", v: 0.6 }); return ev; },
  },
  pop: { // pop / rock 4/4 con más empuje
    strum: "D-D-DUDU", chords: "strum",
    bass: (n, d) => eighths(n, d).map((p, i) => ({ p, deg: i % 4 === 3 ? "8" : "R", len: grid(n, d).g === 3 ? 0.9 : 0.42, v: i % 2 ? 0.7 : 0.95 })),
    drums: (n, d) => { const { P, pulse } = grid(n, d); const ev = eighths(n, d).map((p, i) => ({ p, i: "hh", v: i % 2 ? 0.35 : 0.5 }));
      for (let k = 0; k < P; k++) ev.push(k % 2 ? { p: pulse(k), i: "sn", v: 0.85 } : { p: pulse(k), i: "kick", v: 1 });
      if (P === 4) ev.push({ p: 2.5, i: "kick", v: 0.7 }); return ev; },
  },
  arpegio: { // guitarra punteada, sin percusión
    chords: "arp",
    bass: (n, d) => { const { P, pulse } = grid(n, d); return [{ p: 0, deg: "R", len: n * 0.95, v: 0.75 }, ...(P >= 4 ? [{ p: pulse(2), deg: "5", len: pulse(2) * 0.95, v: 0.6 }] : [])]; },
    drums: (n, d) => eighths(n, d).filter((_, i) => i % 2 === 0).map(p => ({ p, i: "shaker", v: 0.12 })),
  },
  vals: { // 3/4
    chords: "chop",
    bass: (n, d) => { const { P, pulse } = grid(n, d); return [{ p: 0, deg: "R", len: pulse(1) * 0.95 }, ...(P >= 4 ? [{ p: pulse(Math.floor(P / 2)), deg: "5", len: pulse(1) * 0.95 }] : [])]; },
    chop: (n, d) => { const { P, pulse } = grid(n, d); return Array.from({ length: P }, (_, k) => k).filter(k => k !== 0 && !(P >= 4 && k === Math.floor(P / 2))).map(k => pulse(k)); },
    drums: (n, d) => { const { P, pulse } = grid(n, d); return [{ p: 0, i: "kick", v: 0.55 }, ...Array.from({ length: P - 1 }, (_, k) => ({ p: pulse(k + 1), i: "rim", v: 0.35 })), ...Array.from({ length: P }, (_, k) => ({ p: pulse(k), i: "hh", v: 0.22 }))]; },
  },
  rumba: { // rumba flamenca
    strum: "D-XUDUXU", chords: "strum",
    bass: (n, d) => { const { P, pulse } = grid(n, d); if (P === 4) return [{ p: 0, deg: "R", len: 1.4 }, { p: 1.5, deg: "5", len: 0.45 }, { p: 2, deg: "R", len: 0.9 }, { p: 3, deg: "5", len: 0.9 }]; return Array.from({ length: P }, (_, k) => ({ p: pulse(k), deg: k % 2 ? "5" : "R", len: pulse(1) * 0.9 })); },
    drums: (n, d) => { const { P, pulse } = grid(n, d); const ev = eighths(n, d).map((p, i) => ({ p, i: "shaker", v: i % 2 ? 0.22 : 0.32 }));
      for (let k = 0; k < P; k++) ev.push(k % 2 ? { p: pulse(k), i: "slap", v: 0.75 } : { p: pulse(k), i: "cajon", v: 0.85 });
      if (P === 4) ev.push({ p: 1.5, i: "cajon", v: 0.5 }, { p: 3.5, i: "slap", v: 0.35 }); return ev; },
  },
  balada68: { // balada en 6/8 (o 12/8)
    chords: "arp",
    bass: (n, d) => { const { P, pulse, g } = grid(n, d); return Array.from({ length: P }, (_, k) => ({ p: pulse(k), deg: k % 2 ? "5" : "R", len: g * 0.95 })); },
    drums: (n, d) => { const { P, pulse } = grid(n, d); const ev = eighths(n, d).map((p, i) => ({ p, i: "hh", v: i % 3 === 0 ? 0.38 : 0.22 }));
      for (let k = 0; k < P; k++) ev.push(k % 2 ? { p: pulse(k), i: "sn", v: 0.6 } : { p: pulse(k), i: "kick", v: 0.85 }); return ev; },
  },
};
// Estilo propuesto según el compás de la pieza
export function autoStyle(ts) {
  const { n, d } = parseTs(ts);
  if (d === 8 && n % 3 === 0) return "balada68";
  if (n === 3) return "vals";
  return "balada";
}

/* ================= Motor ================= */
// piece, M (compases en orden, de measureList), cfg = practice.back. out = nodo de salida (altavoz o vídeo).
const BUFS = new Map(); // sonidos ya calculados (se pueden usar en cualquier contexto de audio con la misma frecuencia de muestreo)
function cached(ctx, key, make) { const k = ctx.sampleRate + ":" + key; if (!BUFS.has(k)) BUFS.set(k, make()); return BUFS.get(k); }
export function createBacking({ ctx, out, piece, M, cfg, ts = "4/4" }) {
  const noise = cached(ctx, "noise", () => noiseBuf(ctx));
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.15;
  const master = ctx.createGain(); master.gain.value = 0.9;
  comp.connect(master).connect(out || ctx.destination);
  const bus = { bass: ctx.createGain(), chords: ctx.createGain(), drums: ctx.createGain() };
  const bassLp = ctx.createBiquadFilter(); bassLp.type = "lowpass"; bassLp.frequency.value = 1100;
  bus.bass.connect(bassLp).connect(comp);
  const chordHp = ctx.createBiquadFilter(); chordHp.type = "highpass"; chordHp.frequency.value = 90;
  bus.chords.connect(chordHp).connect(comp);
  bus.drums.connect(comp);
  let C = cfg;
  const setCfg = (c) => {
    C = c;
    bus.bass.gain.value = c.mb ? c.vb * 1.1 : 0;
    bus.chords.gain.value = c.mc ? c.vc * 0.55 : 0;
    bus.drums.gain.value = c.md ? c.vd * 0.8 : 0;
  };
  setCfg(cfg);
  const styleId = () => (STYLE_DEF[C.style] ? C.style : autoStyle(ts));

  // ---- lo que dice cada compás: acordes y rasgueo (el rasgueo se mantiene hasta que otra caja traiga uno) ----
  const info = [];
  const NC = { nc: true }; // «N.C.»: sin acorde (callan bajo y guitarra)
  let lastSt = null, lastChords = [];
  for (const m of M) {
    const pg = piece.pages.find(p => p.id === m.pageId);
    const o = pg?.objs.find(x => x.id === m.rowId);
    if (!o || o.t !== "boxes") { info.push({ chords: [], st: null }); lastSt = null; continue; }
    const cell = o.cells[m.i] || { k: "1", c: [] };
    const raw = (cell.c || []).slice(0, BOX_KINDS[cell.k] || 1).map(x => String(x || "").trim());
    let chords;
    if (raw.length === 1 && raw[0] === "%") chords = lastChords;
    else if (!raw.some(x => x && x !== "-")) chords = lastChords; // caja vacía: sigue el acorde anterior
    else {
      chords = raw.map(x => (/^n\.?c\.?$/i.test(x) ? NC : !x || x === "-" ? null : x === "%" ? (lastChords[lastChords.length - 1] ?? null) : parseChord(x)));
      // una casilla vacía (o un nombre que no entiendo) sigue el acorde de su izquierda
      for (let i = 0; i < chords.length; i++) if (!chords[i]) chords[i] = i > 0 ? chords[i - 1] : (lastChords[lastChords.length - 1] ?? null);
    }
    if (cell.st?.slots?.length) lastSt = cell.st.slots;
    info.push({ chords, st: lastSt });
    lastChords = chords.length ? chords : lastChords;
  }
  // sonidos de las notas que se van a usar, preparados ya (no se calculan mientras suena)
  const gtr = (n) => cached(ctx, "g" + n, () => pluck(ctx, n, { dur: 2.4, bright: 0.5, t60: 2.4 }));
  const bas = (n) => cached(ctx, "b" + n, () => pluck(ctx, n, { dur: 2.2, bright: 0.28, t60: 1.8 }));
  const voiceOf = new Map();
  const vOf = (ch) => { const k = `${ch.root}:${ch.bass}:${ch.iv.join(",")}`; if (!voiceOf.has(k)) voiceOf.set(k, voicing(ch)); return voiceOf.get(k); };
  for (const it of info) for (const ch of it.chords) if (ch && ch !== NC) { vOf(ch).forEach(gtr); const b = bassNote(ch); bas(b); bas(b + 7); bas(b + 12); }

  const ringing = []; // notas de la guitarra que siguen sonando
  const jitter = (s) => (Math.random() - 0.5) * s;
  const play = (buf, t, vel, dest, len = 0) => {
    const s = ctx.createBufferSource(); s.buffer = buf;
    const g = ctx.createGain(); g.gain.setValueAtTime(Math.max(0.0001, vel), t);
    s.connect(g).connect(dest);
    s.start(t);
    if (len) { g.gain.setValueAtTime(Math.max(0.0001, vel), t + len); g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.07); s.stop(t + len + 0.09); }
    return { s, g };
  };
  const damp = (t, tc = 0.018) => {
    while (ringing.length) {
      const r = ringing.pop();
      try { r.g.gain.cancelScheduledValues(t); r.g.gain.setTargetAtTime(0, t, tc); r.s.stop(t + tc * 8); } catch { /* ya terminada */ }
    }
  };
  // rasgueo: hacia abajo de grave a agudo, hacia arriba de agudo a grave y solo las cuerdas de arriba
  const strum = (ch, t, dir, vel, beatDur) => {
    const v = vOf(ch);
    damp(t);
    if (dir === "x") { // golpe apagado
      v.slice(-4).forEach((n, i) => play(gtr(n), t + i * 0.004, vel * 0.5, bus.chords, 0.025));
      const s = ctx.createBufferSource(); s.buffer = noise;
      const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 2500; f.Q.value = 0.8;
      const g = ctx.createGain(); g.gain.setValueAtTime(vel * 0.35, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      s.connect(f).connect(g).connect(bus.chords); s.start(t, Math.random() * 0.5); s.stop(t + 0.06);
      return;
    }
    const notes = dir === "u" ? v.slice(-4).reverse() : v;
    const gap = Math.min(0.016, Math.max(0.007, beatDur * 0.025));
    notes.forEach((n, i) => ringing.push(play(gtr(n), t + i * gap, vel * (dir === "u" ? 0.62 : 0.85) * (1 - i * 0.03), bus.chords)));
  };
  const pick = (n, t, vel) => { ringing.push(play(gtr(n), t, vel, bus.chords)); };
  // percusión
  const drum = (inst, t, v) => {
    const D = bus.drums;
    const env = (g, a, dec) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + dec); };
    const tone = (f0, f1, dec, a, type = "sine") => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dec * 0.6); const g = ctx.createGain(); env(g, a, dec); o.connect(g).connect(D); o.start(t); o.stop(t + dec + 0.02); };
    const nz = (type, f, q, dec, a) => { const s = ctx.createBufferSource(); s.buffer = noise; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); env(g, a, dec); s.connect(fl).connect(g).connect(D); s.start(t, Math.random() * 0.8); s.stop(t + dec + 0.02); };
    switch (inst) {
      case "kick": tone(140, 46, 0.32, v * 1.1); break;
      case "sn": nz("highpass", 1400, 0.7, 0.16, v * 0.55); tone(210, 160, 0.09, v * 0.35, "triangle"); break;
      case "hh": nz("highpass", 7500, 0.9, 0.045, v * 0.32); break;
      case "shaker": nz("bandpass", 5200, 1.2, 0.07, v * 0.5); break;
      case "bongoHi": tone(430, 380, 0.13, v * 0.6); break;
      case "bongoLo": tone(300, 260, 0.17, v * 0.65); break;
      case "cajon": tone(105, 60, 0.22, v * 1.0); nz("lowpass", 600, 0.7, 0.08, v * 0.2); break;
      case "slap": nz("bandpass", 1900, 0.9, 0.12, v * 0.7); tone(240, 190, 0.06, v * 0.25, "triangle"); break;
      case "rim": tone(1700, 1600, 0.035, v * 0.45, "square"); nz("bandpass", 3000, 2, 0.03, v * 0.2); break;
      case "clave": tone(2500, 2450, 0.06, v * 0.4); break;
    }
  };

  // ---- cada pulso que programa el reproductor ----
  function beat(it, b, t, dur) {
    if (b >= it.beats) return; // calderón: se deja sonar
    const mi = info[it.m]; if (!mi) return;
    const { n, d } = parseTs(it.ts);
    const S = STYLE_DEF[styleId()];
    const chordAt = (p) => { const cs = mi.chords; if (!cs.length) return null; const c = cs[Math.min(cs.length - 1, Math.floor(p / n * cs.length))]; return c && c !== NC ? c : null; };
    const inBeat = (p) => p >= b - 1e-6 && p < b + 1 - 1e-6;
    const T = (p) => t + (p - b) * dur;
    // percusión
    for (const e of S.drums(n, d)) if (inBeat(e.p)) drum(e.i, T(e.p) + jitter(0.004), e.v * (0.92 + Math.random() * 0.12));
    // bajo
    for (const e of S.bass(n, d)) {
      if (!inBeat(e.p)) continue;
      const ch = chordAt(e.p); if (!ch) continue;
      const root = bassNote(ch);
      const note = e.deg === "5" ? (ch.iv.includes(7) || ch.iv.includes(6) || ch.iv.includes(8) ? root + (ch.iv.find(x => x >= 6 && x <= 8)) : root + 12) : e.deg === "8" ? root + 12 : root;
      play(bas(note), T(e.p) + jitter(0.003), (e.v ?? 0.85) * 0.9, bus.bass, Math.max(0.08, e.len * dur * 0.97));
    }
    // acordes
    const mode = S.chords;
    if (mode === "strum") {
      const slots = mi.st || textToStrum(S.strum) || [];
      const L = slots.length;
      if (L) for (let i = 0; i < L; i++) {
        const v = slots[i]; if (!v) continue;
        const p = i * n / L; if (!inBeat(p)) continue;
        const ch = chordAt(p); if (!ch) continue;
        const onBeat = Math.abs(p - Math.round(p)) < 1e-6;
        strum(ch, T(p) + jitter(0.005), v, (onBeat ? 1 : 0.82) * (Math.abs(p) < 1e-6 ? 1.08 : 1), dur);
      }
    } else if (mode === "chop") {
      for (const p of S.chop(n, d)) { if (!inBeat(p)) continue; const ch = chordAt(p); if (!ch) continue; damp(T(p)); vOf(ch).slice(-4).forEach((nn, i) => play(gtr(nn), T(p) + i * 0.006, 0.85, bus.chords, dur * 0.45)); }
    } else { // arpegio: pulgar en el grave y dedos subiendo y bajando por las cuerdas de arriba
      const ev = eighths(n, d);
      ev.forEach((p, i) => {
        if (!inBeat(p)) return;
        const ch = chordAt(p); if (!ch) return;
        const v = vOf(ch), top = v.slice(-3), cyc = [top[0], top[1], top[2], top[1]];
        if (i === 0 || (p === 0)) { damp(T(p), 0.05); pick(v[0], T(p), 1.0); return; }
        const firstOfChord = Math.floor(p / n * mi.chords.length) !== Math.floor((ev[i - 1] ?? -1) / n * mi.chords.length);
        if (firstOfChord) { damp(T(p), 0.05); pick(v[0], T(p), 0.95); return; }
        pick(cyc[(i - 1) % cyc.length] ?? top[0], T(p) + jitter(0.004), 0.75);
      });
    }
  }
  function halt(t = ctx.currentTime, tc = 0.04) { if (tc < 0.2) damp(t, 0.03); master.gain.setTargetAtTime(0, t, tc); }
  function reset() { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.value = 0.9; }
  function dispose() { halt(ctx.currentTime, 0.05); setTimeout(() => { try { master.disconnect(); } catch { /* nada */ } }, 1500); }
  return { beat, halt, reset, setCfg, dispose, style: styleId, hasChords: info.some(x => x.chords.some(c => c && c !== NC)) };
}
export const STYLE_NAMES = Object.fromEntries(BACK_STYLES.map(s => [s.id, s.name]));
