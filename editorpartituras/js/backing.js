// Fase 11 / 11.2: acompañamiento (bajo, acordes y batería) a partir de las cajas de acordes.
// - Sonidos reales: muestras grabadas (MuseScore General, licencia MIT) en la carpeta «sonidos» de tu propia web
//   (guitarraapp.github.io/sonidos/). Se leen de ahí y el service worker las guarda para usarlas sin conexión.
//   Nada se descarga de webs de terceros.
// - Si no están instaladas, suena la versión básica sintetizada (la de la 11.1).
// - Los estilos son datos (styles.js): los de la app y «Mis estilos» usan el mismo formato.
import { BOX_KINDS, parseTs } from "./music.js";
import { BUILTIN_STYLES, DRUM_KEYS, GUITARS, INSTRUMENTS, checkStyle } from "./styles.js";

/* ================= Acordes: nombre → notas ================= */
const PC_ES = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11 };
const PC_EN = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
function notePc(name, acc) {
  const k = name.toLowerCase();
  const base = PC_ES[k] ?? PC_EN[k];
  if (base == null) return null;
  return (base + (acc === "#" ? 1 : acc === "b" ? -1 : 0) + 12) % 12;
}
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
const has = (ch, x) => ch.iv.includes(x);
const thirdOf = (ch) => [4, 3, 5, 2].find(x => has(ch, x));
const fifthOf = (ch) => [7, 6, 8].find(x => has(ch, x)) ?? 7;
const sevOf = (ch) => [10, 11, 9].find(x => has(ch, x));
// Guitarra: forma de cejilla de 6.ª cuerda (Mi) o de 5.ª (La), la que quede más cerca del acorde anterior
function guitarShapes(ch) {
  const third = thirdOf(ch), fifth = fifthOf(ch), sev = sevOf(ch);
  const E = 40 + ((ch.root - 4 + 12) % 12), A = 45 + ((ch.root - 9 + 12) % 12);
  const eShape = third == null ? [E, E + 7, E + 12, E + 19]
    : [E, E + fifth, E + (sev ?? 12), E + 12 + third, E + 12 + fifth, has(ch, 2) && sev == null ? E + 26 : E + 24];
  const aShape = third == null ? [A, A + 7, A + 12, A + 19]
    : [A, A + fifth, A + (sev ?? 12), A + 12 + third, A + 12 + fifth];
  return [eShape, aShape].map(v => {
    if (ch.bass !== ch.root) { let b = v[0] - ((ch.root - ch.bass + 12) % 12); if (b < 40) b += 12; v = [b, ...v.filter(n => n > b + 2)]; }
    return [...new Set(v.filter(n => n <= 79))].sort((a, b) => a - b);
  });
}
// Teclado y cuerdas: acorde cerrado entre Mi3 y Sol4, enlazado con el anterior (se mueven las voces lo menos posible)
function keysVoicing(ch, prev) {
  const pcs = [0, thirdOf(ch) ?? 7, fifthOf(ch), ...(sevOf(ch) != null ? [sevOf(ch)] : [])].map(x => (ch.root + x) % 12);
  const cands = [];
  for (let inv = 0; inv < pcs.length; inv++) {
    const order = [...pcs.slice(inv), ...pcs.slice(0, inv)];
    for (let base = 52; base <= 64; base++) {
      if (base % 12 !== order[0]) continue;
      const v = [base]; for (const pc of order.slice(1)) { let n = v[v.length - 1] + 1; while (n % 12 !== pc) n++; v.push(n); }
      if (v[v.length - 1] <= 76) cands.push(v);
    }
  }
  if (!cands.length) return pcs.map(pc => 60 + pc).sort((a, b) => a - b);
  const score = (v) => prev ? v.reduce((s, n, i) => s + Math.abs(n - (prev[Math.min(i, prev.length - 1)] ?? 60)), 0) : Math.abs(v[0] - 57);
  return cands.sort((a, b) => score(a) - score(b))[0];
}
const bassNote = (ch) => 28 + ((ch.bass - 4 + 12) % 12); // de Mi1 a Re#2
const midiHz = (m) => 440 * 2 ** ((m - 69) / 12);

/* ================= Estilos ================= */
let USER_STYLES = [];
export function setUserStyles(list) {
  USER_STYLES = (Array.isArray(list) ? list : []).map(s => checkStyle(s)).filter(r => r.ok && r.style.id).map(r => r.style);
}
export function allStyles() { return [...BUILTIN_STYLES, ...USER_STYLES]; }
export function getStyle(id) { return allStyles().find(s => s.id === id) || null; }
export function autoStyle(ts) {
  const { n, d } = parseTs(ts);
  if (d === 8 && n === 12) return "rock_lento";
  if (d === 8 && n % 3 === 0) return "balada_68";
  if (n === 3) return "vals";
  if (n === 2) return "pasodoble";
  return "balada_pop";
}
// El estilo está pensado para otro compás (para avisar en el panel)
export function styleFits(style, ts) {
  const { n } = parseTs(ts);
  return !style || style.beats === n || (style.beats === 4 && n === 2) || (style.beats === 2 && n === 4);
}

/* ================= Sonidos reales (carpeta «sonidos» de tu web) ================= */
const BASE = new URL("../sonidos/", document.baseURI).href;
let MAN = null, manTried = 0;
const ID_RE = /^[a-z0-9_]{1,30}$/, FILE_RE = /^[a-z0-9_]{1,40}\.wav$/;
// Se comprueba el formato antes de usar nada (si alguien deja ahí otra cosa, no se toca)
function validManifest(j) {
  if (!j || typeof j !== "object" || !Array.isArray(j.instruments)) return null;
  const sr = Number(j.sr), ver = Number(j.version);
  if (!(sr >= 8000 && sr <= 96000) || !Number.isFinite(ver)) return null;
  const n = (v, a, b) => Number.isFinite(Number(v)) && Number(v) >= a && Number(v) <= b;
  const out = [];
  for (const ins of j.instruments.slice(0, 64)) {
    if (!ins || !ID_RE.test(ins.id) || !FILE_RE.test(ins.file) || !["chords", "bass", "drums"].includes(ins.kind) || !n(ins.norm, -60, 60) || !Array.isArray(ins.zones)) return null;
    const zones = [];
    for (const z of ins.zones.slice(0, 400)) {
      if (!z || !n(z.lo, 0, 127) || !n(z.hi, 0, 127) || !n(z.root, 0, 127) || !n(z.tune, -4800, 4800) || !n(z.off, 0, 1e9) || !n(z.len, 1, 1e8) || !n(z.db, -96, 30) || !n(z.rel, 0, 10)) return null;
      const lp = z.ls != null && n(z.ls, 0, 1e8) && n(z.le, 1, 1e8) && z.le > z.ls;
      zones.push({ lo: +z.lo, hi: +z.hi, root: +z.root, tune: +z.tune, off: +z.off, len: +z.len, db: +z.db, rel: +z.rel, ...(lp ? { ls: +z.ls, le: +z.le } : {}), ...(n(z.ex, 1, 127) ? { ex: +z.ex } : {}) });
    }
    out.push({ id: ins.id, kind: ins.kind, file: ins.file, norm: +ins.norm, name: String(ins.name || ins.id).slice(0, 60), zones });
  }
  return { version: ver, sr, instruments: out };
}
export async function soundsState() {
  if (MAN) return { ok: true, version: MAN.version, n: MAN.instruments.length };
  if (Date.now() - manTried < 4000) return { ok: false };
  manTried = Date.now();
  try {
    const r = await fetch(BASE + "sonidos.json", { cache: "no-cache" });
    if (!r.ok) return { ok: false, why: "missing" };
    const j = validManifest(await r.json());
    if (!j) return { ok: false, why: "bad" };
    MAN = j;
    return { ok: true, version: MAN.version, n: MAN.instruments.length };
  } catch { return { ok: false, why: "missing" }; }
}
export const SOUNDS_URL = BASE;
const DECODED = new Map();
function loadFile(ctx, file) {
  const key = ctx.sampleRate + "|" + file;
  if (!DECODED.has(key)) {
    DECODED.set(key, (async () => {
      const r = await fetch(BASE + file + "?v=" + MAN.version);
      if (!r.ok) throw new Error("falta " + file);
      const ab = await r.arrayBuffer();
      const h = new Uint8Array(ab, 0, 12);
      if (ab.byteLength > 60e6 || String.fromCharCode(...h.slice(0, 4)) !== "RIFF" || String.fromCharCode(...h.slice(8, 12)) !== "WAVE") throw new Error("formato no válido: " + file);
      return await ctx.decodeAudioData(ab);
    })().catch(e => { DECODED.delete(key); throw e; }));
  }
  return DECODED.get(key);
}

/* ================= Voces: muestras reales ================= */
// Ajuste de volumen de cada instrumento (medido con el mismo estilo, para que todos suenen parecido al cambiarlos)
const TRIM_DB = { acero: 10.5, nylon: 3, electrica: -10.4, jazz: 3.2, piano: 18, epiano: 6, organo: -1.3, cuerdas: 11, pad: 9.7, acordeon: 8,
  bajo_dedos: -4.3, bajo_pua: -3.1, bajo_acustico: -5, kit_estandar: -7, kit_escobillas: -6.8, kit_jazz: -6.9, kit_sala: -6.9 };
class Sampler {
  constructor(ctx, ins, buf, sr) {
    this.ctx = ctx; this.ins = ins; this.buf = buf; this.sr = sr; this.norm = 10 ** ((-ins.norm + (TRIM_DB[ins.id] || 0)) / 20);
    this.excl = new Map();
  }
  zones(key) {
    let zs = this.ins.zones.filter(z => key >= z.lo && key <= z.hi);
    if (!zs.length && this.ins.kind !== "drums") { // fuera de rango: la zona más cercana
      const near = this.ins.zones.reduce((b, z) => { const d = key < z.lo ? z.lo - key : key - z.hi; return !b || d < b.d ? { z, d } : b; }, null);
      if (near) zs = [near.z];
    }
    return zs;
  }
  // dur: segundos hasta soltar (null = que suene hasta que se apague sola); devuelve un mango para callarla
  play(key, t, vel, dest, dur = null) {
    const ctx = this.ctx, hs = [];
    for (const z of this.zones(key)) {
      const s = ctx.createBufferSource(); s.buffer = this.buf;
      s.playbackRate.value = 2 ** ((key - z.root + z.tune / 100) / 12);
      const g = ctx.createGain();
      const lvl = Math.min(8, Math.pow(Math.max(0.01, vel), 1.5) * 10 ** (z.db / 20) * this.norm);
      g.gain.setValueAtTime(lvl, t);
      s.connect(g).connect(dest);
      const rel = Math.max(0.03, Math.min(z.rel || 0.2, 1.5));
      if (z.ls != null) { s.loop = true; s.loopStart = (z.off + z.ls) / this.sr; s.loopEnd = (z.off + z.le) / this.sr; s.start(t, z.off / this.sr); }
      else s.start(t, z.off / this.sr, z.len / this.sr);
      const h = { s, g, rel };
      if (dur != null) off(h, t + dur);
      else if (z.ls != null) off(h, t + 4); // sostenidas sin duración: no más de 4 s
      if (z.ex) { const prev = this.excl.get(z.ex); if (prev) off(prev, t, 0.02); this.excl.set(z.ex, h); }
      hs.push(h);
    }
    return hs;
  }
}
function off(h, t, tc = null) {
  const c = tc ?? Math.max(0.015, h.rel / 4);
  try { h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, c); h.s.stop(t + c * 7 + 0.02); } catch { /* ya terminada */ }
}

/* ================= Voces: versión básica sintetizada (si no hay sonidos instalados) ================= */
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
  const g = 0.5 / Math.max(1e-4, pk);
  for (let i = 0; i < N; i++) y[i] *= g;
  const rho = 10 ** (-3 / (t60 * f));
  y[N] = rho * y[0];
  for (let i = N + 1; i < len; i++) y[i] = rho * 0.5 * (y[i - N] + y[i - N - 1]);
  const tail = Math.min(len, Math.floor(sr * 0.08));
  for (let i = 0; i < tail; i++) y[len - 1 - i] *= i / tail;
  return buf;
}
const SYN = new Map();
function synCached(ctx, key, make) { const k = ctx.sampleRate + ":" + key; if (!SYN.has(k)) SYN.set(k, make()); return SYN.get(k); }
function noiseBuf(ctx) { return synCached(ctx, "noise", () => { const len = ctx.sampleRate, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; return b; }); }
class SynthPluck {
  constructor(ctx, bass) { this.ctx = ctx; this.bass = bass; }
  play(key, t, vel, dest, dur = null) {
    const buf = synCached(this.ctx, (this.bass ? "b" : "g") + key, () => pluck(this.ctx, key, this.bass ? { dur: 2.2, bright: 0.28, t60: 1.8 } : { dur: 2.4, bright: 0.5, t60: 2.4 }));
    const s = this.ctx.createBufferSource(); s.buffer = buf;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(Math.max(0.0001, vel * (this.bass ? 0.9 : 0.5)), t);
    s.connect(g).connect(dest); s.start(t);
    const h = { s, g, rel: 0.08 };
    if (dur != null) off(h, t + dur);
    return [h];
  }
}
class SynthDrums {
  constructor(ctx) { this.ctx = ctx; }
  play(key, t, v, D) {
    const ctx = this.ctx, noise = noiseBuf(ctx);
    const env = (g, a, dec) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, a), t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + dec); };
    const tone = (f0, f1, dec, a, type = "sine") => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dec * 0.6); const g = ctx.createGain(); env(g, a, dec); o.connect(g).connect(D); o.start(t); o.stop(t + dec + 0.02); };
    const nz = (type, f, q, dec, a) => { const s = ctx.createBufferSource(); s.buffer = noise; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); env(g, a, dec); s.connect(fl).connect(g).connect(D); s.start(t, Math.random() * 0.8); s.stop(t + dec + 0.02); };
    switch (key) {
      case 35: case 36: tone(140, 46, 0.32, v * 1.1); break;
      case 38: case 40: nz("highpass", 1400, 0.7, 0.16, v * 0.55); tone(210, 160, 0.09, v * 0.35, "triangle"); break;
      case 37: tone(1700, 1600, 0.035, v * 0.45, "square"); break;
      case 39: for (let k = 0; k < 3; k++) { const tt = t + k * 0.008; const s = ctx.createBufferSource(); s.buffer = noise; const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1200; const g = ctx.createGain(); g.gain.setValueAtTime(v * 0.5, tt); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.03); s.connect(f).connect(g).connect(D); s.start(tt); s.stop(tt + 0.04); } break;
      case 42: case 44: nz("highpass", 7500, 0.9, 0.045, v * 0.32); break;
      case 46: nz("highpass", 7000, 0.9, 0.25, v * 0.3); break;
      case 49: case 51: case 53: nz("highpass", 5000, 0.5, key === 49 ? 1.2 : 0.35, v * (key === 49 ? 0.35 : 0.2)); break;
      case 43: case 47: case 50: tone(key === 50 ? 220 : key === 47 ? 160 : 110, key === 50 ? 170 : key === 47 ? 120 : 80, 0.3, v * 0.8); break;
      case 54: case 69: case 70: case 82: nz("bandpass", 5200, 1.2, 0.07, v * 0.5); break;
      case 56: tone(560, 560, 0.15, v * 0.3, "square"); tone(845, 845, 0.15, v * 0.25, "square"); break;
      case 60: tone(430, 380, 0.13, v * 0.6); break;
      case 61: tone(300, 260, 0.17, v * 0.65); break;
      case 62: tone(330, 300, 0.07, v * 0.6); break;
      case 63: tone(330, 300, 0.2, v * 0.7); break;
      case 64: tone(220, 200, 0.25, v * 0.7); break;
      case 65: tone(700, 600, 0.12, v * 0.5, "triangle"); break;
      case 66: tone(450, 400, 0.15, v * 0.5, "triangle"); break;
      case 73: case 74: for (let k = 0; k < (key === 74 ? 8 : 4); k++) { const tt = t + k * 0.012; const s = ctx.createBufferSource(); s.buffer = noise; const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 3500; const g = ctx.createGain(); g.gain.setValueAtTime(v * 0.25, tt); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.01); s.connect(f).connect(g).connect(D); s.start(tt); s.stop(tt + 0.012); } break;
      case 75: tone(2500, 2450, 0.06, v * 0.4); break;
      case 81: tone(4200, 4200, 0.5, v * 0.15); break;
      case 85: tone(3000, 2500, 0.03, v * 0.4, "square"); break;
      default: nz("bandpass", 2000, 1, 0.08, v * 0.3);
    }
    return [];
  }
}

/* ================= Preparar los sonidos de una pieza ================= */
// Elige instrumentos (los del panel o los del estilo) y carga sus muestras. Si faltan, usa la versión básica.
export function resolveStyle(cfg, ts) { return getStyle(cfg.style) || getStyle(autoStyle(ts)) || BUILTIN_STYLES[0]; }
export async function prepare(ctx, cfg, ts) {
  const st = resolveStyle(cfg, ts);
  const ids = { chords: cfg.ci || st.chords, bass: cfg.bi || st.bass || "bajo_dedos", drums: cfg.kit || st.kit };
  const state = await soundsState();
  const voices = {};
  let real = 0;
  for (const part of ["chords", "bass", "drums"]) {
    let v = null;
    if (state.ok) {
      const ins = MAN.instruments.find(i => i.id === ids[part] && i.kind === part) || MAN.instruments.find(i => i.kind === part);
      if (ins) { try { v = new Sampler(ctx, ins, await loadFile(ctx, ins.file), MAN.sr); real++; } catch (e) { console.warn("sonido", e); } }
    }
    voices[part] = v || (part === "drums" ? new SynthDrums(ctx) : new SynthPluck(ctx, part === "bass"));
  }
  return { voices, real: real === 3, partial: real > 0 && real < 3, ids, style: st };
}

/* ================= Motor ================= */
// piece, M (compases en orden, de measureList), cfg = practice.back, prep = resultado de prepare()
export function createBacking({ ctx, out, piece, M, cfg, ts = "4/4", prep }) {
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -12; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.2;
  const master = ctx.createGain(); master.gain.value = 0.8;
  const limit = ctx.createDynamicsCompressor(); // tope final para que nunca sature
  limit.threshold.value = -4; limit.knee.value = 0; limit.ratio.value = 20; limit.attack.value = 0.001; limit.release.value = 0.1;
  comp.connect(master).connect(limit).connect(out || ctx.destination);
  const bus = { bass: ctx.createGain(), chords: ctx.createGain(), drums: ctx.createGain() };
  const bassLp = ctx.createBiquadFilter(); bassLp.type = "lowpass";
  bus.bass.connect(bassLp).connect(comp);
  bus.chords.connect(comp);
  bus.drums.connect(comp);
  let V, isGuitar, sustained;
  const setVoices = (pr) => {
    V = pr?.voices || { chords: new SynthPluck(ctx, false), bass: new SynthPluck(ctx, true), drums: new SynthDrums(ctx) };
    const chordIns = pr?.ids?.chords || "acero";
    isGuitar = GUITARS.has(chordIns) || V.chords instanceof SynthPluck;
    sustained = ["organo", "cuerdas", "pad", "acordeon"].includes(chordIns) && !(V.chords instanceof SynthPluck);
    bassLp.frequency.value = V.bass instanceof SynthPluck ? 1100 : 6000;
    prevV = null; prevKey = "";
  };
  let C = cfg;
  const setCfg = (c) => {
    if (!V) return;
    C = c;
    bus.bass.gain.value = c.mb ? c.vb * 1.0 : 0;
    bus.chords.gain.value = c.mc ? c.vc * (isGuitar ? 0.75 : 0.6) : 0;
    bus.drums.gain.value = c.md ? c.vd * 0.85 : 0;
  };
  let ST = prep?.style || resolveStyle(cfg, ts);

  // ---- lo que dice cada compás: acordes y rasgueo propio de las cajas ----
  const NC = { nc: true };
  const info = [];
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
      for (let i = 0; i < chords.length; i++) if (!chords[i]) chords[i] = i > 0 ? chords[i - 1] : (lastChords[lastChords.length - 1] ?? null);
    }
    if (cell.st?.slots?.length) lastSt = cell.st.slots;
    info.push({ chords, st: lastSt });
    lastChords = chords.length ? chords : lastChords;
  }
  const chordOf = (mi, p, n) => { if (!mi || !mi.chords.length) return null; const c = mi.chords[Math.min(mi.chords.length - 1, Math.floor(p / n * mi.chords.length))]; return c && c !== NC ? c : null; };

  // ---- voces que siguen sonando (para apagarlas) ----
  const ring = { chords: [], bass: [] };
  const damp = (part, t, tc = 0.02) => { while (ring[part].length) off(ring[part].pop(), t, tc); };
  const jitter = (s) => (Math.random() - 0.5) * s;
  const hum = () => 0.92 + Math.random() * 0.12;

  // voicings enlazados
  let prevV = null, prevKey = "";
  const vcache = new Map();
  const voiceOf = (ch) => {
    const k = `${ch.root}:${ch.bass}:${ch.iv.join(",")}`;
    if (k === prevKey && prevV) return prevV;
    let v;
    if (isGuitar) {
      const [e, a] = guitarShapes(ch);
      const ref = prevV ? prevV[0] : 45;
      v = Math.abs(a[0] - ref) + 1 < Math.abs(e[0] - ref) ? a : e;
    } else v = keysVoicing(ch, prevV && !isGuitar ? prevV : null);
    vcache.set(k, v); prevV = v; prevKey = k;
    return v;
  };

  // ---- notas ----
  const VEL = { X: 1, x: 0.8, o: 0.55, g: 0.3, G: 0.3 };
  const drumHit = (key, t, v) => { V.drums.play(key, t + jitter(0.004), v * hum(), bus.drums); };
  const bassHit = (note, t, v, dur) => {
    damp("bass", t, 0.015);
    ring.bass.push(...V.bass.play(note, t + jitter(0.003), v * hum(), bus.bass, Math.max(0.06, dur)));
  };
  const strum = (v, t, tok, beatDur, dur) => {
    const soft = tok === "d" || tok === "u" ? 0.6 : 1;
    const T = tok.toUpperCase();
    if (T === "X") { // golpe apagado
      damp("chords", t, 0.012);
      v.slice(-4).forEach((n, i) => V.chords.play(n, t + i * 0.004, 0.45, bus.chords, 0.035));
      const s = ctx.createBufferSource(); s.buffer = noiseBuf(ctx);
      const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 2500; f.Q.value = 0.8;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      s.connect(f).connect(g).connect(bus.chords); s.start(t, Math.random() * 0.5); s.stop(t + 0.06);
      return;
    }
    damp("chords", t, 0.02);
    const up = T === "U", notes = up ? v.slice(-4).reverse() : v;
    const gap = Math.min(0.016, Math.max(0.006, beatDur * 0.022));
    notes.forEach((n, i) => ring.chords.push(...V.chords.play(n, t + i * gap, soft * (up ? 0.6 : 0.85) * (1 - i * 0.025) * hum(), bus.chords, dur)));
  };
  const block = (v, t, vel, dur) => { damp("chords", t, 0.03); v.forEach((n, i) => ring.chords.push(...V.chords.play(n, t + i * 0.003 + jitter(0.003), vel * hum(), bus.chords, dur))); };
  const single = (n, t, vel) => { ring.chords.push(...V.chords.play(n, t + jitter(0.004), vel * hum(), bus.chords, null)); };

  setVoices(prep);
  setCfg(cfg);
  // ---- compás a compás ----
  let lastFillStep = -9;
  function partFor(it) {
    const fills = Number(C.fills) || 0, step = it.step ?? 0;
    const isFill = fills > 0 && !it.last && (step + 1) % fills === 0;
    const vari = C.vari || "A";
    const base = vari === "B" ? ST.B : vari === "AB" && Math.floor(step / 8) % 2 === 1 ? ST.B : ST.A;
    if (isFill && ST.R && Object.keys(ST.R).length) {
      const drumsInFill = Object.keys(ST.R).some(k => DRUM_KEYS[k] != null);
      const p = {}; for (const [k, v] of Object.entries(base)) if (!(drumsInFill && DRUM_KEYS[k] != null)) p[k] = v;
      return { part: { ...p, ...ST.R }, fill: true };
    }
    return { part: base, fill: false };
  }
  const tokDur = (line, i, steps) => { let j = i + 1; while (j < steps && line[j] === "-") j++; return j - i; }; // en casillas

  function beat(it, b, t, dur) {
    if (b >= it.beats) return; // calderón: se deja sonar
    const mi = info[it.m]; if (!mi) return;
    const { n } = parseTs(it.ts);
    const sb = ST.beats, steps = ST.steps, stepB = sb / steps; // pulsos por casilla
    const { part, fill } = partFor(it);
    const T = (p) => t + (p - b) * dur;
    const swingP = (p) => { const f = p - Math.floor(p); return ST.swing && Math.abs(f - 0.5) < 1e-6 ? p + ST.swing / 6 : p; };
    const drumsHere = Object.keys(part).some(k => DRUM_KEYS[k] != null);
    // platillo al empezar la pieza y después de cada redoble
    if (b === 0) {
      const step = it.step ?? 0;
      if (ST.crash && drumsHere && ((step === 0 && (it.loopNo ?? 1) <= 1) || lastFillStep === step - 1)) drumHit(DRUM_KEYS.crash, t, 0.75);
      if (fill) lastFillStep = step;
    }
    // con «rasgueo de las cajas», las guitarras tocan el de la caja en vez del del estilo
    const useOwn = C.own === true && isGuitar && Boolean(mi.st) && Boolean(part.acordes) && /[DUduX]/.test(part.acordes);
    const reps = Math.ceil(n / sb);
    for (let r = 0; r < reps; r++) for (let i = 0; i < steps; i++) {
      const p0 = r * sb + i * stepB;
      if (p0 >= n - 1e-6) break;
      if (!(p0 >= b - 1e-6 && p0 < b + 1 - 1e-6)) continue;
      const p = swingP(p0), tp = T(p);
      const ch = chordOf(mi, p0, n);
      const prevCh = i > 0 || r > 0 ? chordOf(mi, p0 - stepB, n) : null;
      const chordChanged = ch && prevCh && ch !== prevCh;
      for (const [k, line] of Object.entries(part)) {
        let tok = line[i];
        if (tok === "." && k !== "acordes" && k !== "bajo") continue;
        if (DRUM_KEYS[k] != null) { if (VEL[tok]) drumHit(DRUM_KEYS[k], tp, VEL[tok]); continue; }
        if (!ch) { if (k === "bajo") damp("bass", tp); if (k === "acordes") damp("chords", tp); continue; }
        // nota mantenida que cruza un cambio de acorde: se vuelve a tocar con el acorde nuevo
        if (tok === "-" && chordChanged) { let j = i - 1; while (j > 0 && line[j] === "-") j--; tok = line[j] || "."; if (tok === "-" || tok === ".") continue; }
        if (tok === "-") continue;
        const lenSteps = tokDur(line, i, steps);
        const durS = Math.max(0.05, lenSteps * stepB * dur * 0.97);
        if (k === "bajo") {
          if (tok === ".") { damp("bass", tp); continue; }
          const root = bassNote(ch);
          let note = root, v = 0.85;
          switch (tok) {
            case "r": v = 0.6; break;
            case "5": note = root + fifthOf(ch); break;
            case "L": note = root + fifthOf(ch) - 12; if (note < 28) note += 12; break;
            case "8": note = root + 12; break;
            case "3": note = root + (thirdOf(ch) ?? 4); break;
            case "7": note = root + (sevOf(ch) ?? 10); break;
            case "6": note = root + 9; break;
            case "2": note = root + 2; break;
            case "a": case "b": {
              const pn = p0 + lenSteps * stepB;
              const nc = pn < n - 1e-6 ? chordOf(mi, pn, n) : (it.nx != null ? chordOf(info[it.nx], 0, n) : ch);
              const tgt = bassNote(nc || ch);
              note = tok === "a" ? tgt - 1 : tgt + 1; v = 0.7;
              if (note < 28) note += 12;
              break;
            }
          }
          bassHit(note, tp, v, durS);
          continue;
        }
        if (k === "acordes") {
          // con «rasgueo de las cajas», las guitarras tocan el de la caja en vez del del estilo
          if (useOwn) continue;
          if (tok === ".") { damp("chords", tp, 0.04); continue; }
          const v = voiceOf(ch);
          const accent = Math.abs(p0 - Math.round(p0)) < 1e-6 ? 1 : 0.85;
          if ("DUduX".includes(tok)) { if (isGuitar) strum(v, tp, tok, dur, sustained ? durS : null); else if (tok === "X") block(v, tp, 0.45, Math.min(durS, dur * 0.25)); else block(tok === "U" || tok === "u" ? v.slice(1) : v, tp, (tok === "d" || tok === "u" ? 0.55 : 0.8) * accent, durS); continue; }
          if (tok === "K") { block(isGuitar ? v.slice(-4) : v, tp, 0.75 * accent, Math.min(durS, dur * 0.3)); continue; }
          if (tok === "C" || tok === "c") { block(v, tp, (tok === "c" ? 0.55 : 0.8) * accent, isGuitar && !sustained ? durS + 0.3 : durS); continue; }
          if (tok === "P") { block(v, tp, 0.7, durS); continue; }
          // arpegio: B = la más grave, 1-6 = cuerda o nota desde abajo
          const idx = tok === "B" ? 0 : Math.min(v.length - 1, Number(tok) - 1);
          if (Number.isFinite(idx)) {
            if (chordChanged || (i === 0 && r === 0)) damp("chords", tp, 0.06);
            const note = !isGuitar && tok === "B" ? v[0] - 12 : v[idx];
            single(note, tp, tok === "B" ? 0.85 : 0.6);
          }
        }
      }
      // rasgueo propio de la caja (si lo tiene y el estilo es de rasgueo)
      if (useOwn && ch) {
        const L = mi.st.length;
        for (let s = 0; s < L; s++) {
          const ps = s * n / L;
          if (!(ps >= p0 - 1e-6 && ps < p0 + stepB - 1e-6)) continue;
          const tok = { d: "D", u: "U", x: "X" }[mi.st[s]]; if (!tok) continue;
          const chs = chordOf(mi, ps, n); if (!chs) continue;
          strum(voiceOf(chs), T(swingP(ps)) + jitter(0.004), tok, dur, null);
        }
      }
    }
    // final de la pieza: golpe y acorde largo
    if (it.last && b === it.beats - 1) {
      const te = t + dur, ch = chordOf(mi, n - 0.01, n) || chordOf(mi, 0, n);
      if (ch) {
        bassHit(bassNote(ch), te, 0.9, dur * 4);
        const v = voiceOf(ch);
        if (isGuitar) strum(v, te, "D", dur * 1.5, dur * 4); else block(v, te, 0.8, dur * 4);
      }
      if (Object.values(ST.A).length && Object.keys(ST.A).some(k => DRUM_KEYS[k] != null)) { drumHit(DRUM_KEYS.bombo, te, 0.9); drumHit(DRUM_KEYS.crash, te, 0.8); }
    }
  }
  function halt(t = ctx.currentTime, tc = 0.04) { damp("chords", t, tc); damp("bass", t, tc); master.gain.setTargetAtTime(0, t, tc); }
  function reset() { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.value = 0.8; prevV = null; prevKey = ""; lastFillStep = -9; }
  function dispose() { halt(ctx.currentTime, 0.05); setTimeout(() => { try { master.disconnect(); } catch { /* nada */ } }, 1500); }
  function setStyle(c) { const s = resolveStyle(c, ts); if (s) ST = s; }
  return { beat, halt, reset, dispose, setCfg: (c) => { setCfg(c); setStyle(c); }, setVoices: (pr) => { setVoices(pr); setCfg(C); }, style: () => ST.id, hasChords: info.some(x => x.chords.some(c => c && c !== NC)), real: Boolean(prep?.real) };
}
export const INSTRUMENT_LIST = INSTRUMENTS;
