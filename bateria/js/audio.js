// Motor de sonido: sonidos en local (carpeta sounds), programación precisa con el reloj de audio,
// swing, toque humano, mezcla por grupos, ambiente de sala y paso entre A, B, redoble y final.
import { METERS, INSTR_BY, GROUPS, VEL, stepsPerBar } from "./model.js";

let manifest = null;
const buffers = new Map(); // ruta → AudioBuffer (o promesa)

async function loadManifest() {
  manifest ||= await (await fetch("sounds/kits.json")).json();
  return manifest;
}
function pathOf(kit, id) {
  const ins = INSTR_BY[id]; if (!ins || !manifest) return null;
  return ins.src === "perc" ? manifest.perc?.[id] : (manifest[kit] || manifest.estandar)?.[id];
}
async function loadBuffer(ctx, path) {
  if (!path) return null;
  if (!buffers.has(path)) {
    buffers.set(path, fetch(`sounds/${path}.ogg`).then(r => { if (!r.ok) throw new Error(path); return r.arrayBuffer(); })
      .then(b => ctx.decodeAudioData(b)).then(buf => { buffers.set(path, buf); return buf; })
      .catch(e => { buffers.delete(path); throw e; }));
  }
  return buffers.get(path);
}
const bufNow = (path) => { const b = buffers.get(path); return b instanceof AudioBuffer ? b : null; };

// Reverberación de sala generada (sin archivos)
function impulse(ctx, secs = 1.3) {
  const n = Math.floor(ctx.sampleRate * secs), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < n; i++) { const t = i / n; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.2) * (i < 300 ? i / 300 : 1); }
  }
  return b;
}

// Mesa: un canal por grupo → general → compresor suave → salida; envío a la sala
export class Mixer {
  constructor(ctx, dest = ctx.destination) {
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.comp = ctx.createDynamicsCompressor();
    this.comp.threshold.value = -12; this.comp.ratio.value = 2.5; this.comp.attack.value = 0.004; this.comp.release.value = 0.18; this.comp.knee.value = 8;
    this.wet = ctx.createGain(); this.wet.gain.value = 0.12;
    this.verb = ctx.createConvolver(); this.verb.buffer = impulse(ctx);
    this.bus = ctx.createGain();
    this.bus.connect(this.master); this.bus.connect(this.wet); this.wet.connect(this.verb); this.verb.connect(this.master);
    this.limit = ctx.createDynamicsCompressor(); // limitador: que nunca sature
    this.limit.threshold.value = -1.5; this.limit.ratio.value = 20; this.limit.attack.value = 0.001; this.limit.release.value = 0.08; this.limit.knee.value = 0;
    this.master.connect(this.comp); this.comp.connect(this.limit); this.limit.connect(dest);
    this.groups = {};
    for (const [g] of GROUPS) { const n = ctx.createGain(); n.connect(this.bus); this.groups[g] = n; }
    this.openHat = null;
  }
  set(mix) {
    const t = this.ctx.currentTime;
    for (const [g] of GROUPS) this.groups[g].gain.setTargetAtTime(Math.pow((mix[g] ?? 100) / 100, 1.5), t, 0.02);
    this.master.gain.setTargetAtTime(Math.pow((mix.master ?? 80) / 100, 1.5) * 1.8, t, 0.02);
    this.wet.gain.setTargetAtTime(((mix.room ?? 30) / 100) * 0.4, t, 0.02);
  }
  // Un golpe: vel 0-1
  hit(kit, id, vel, time) {
    const ins = INSTR_BY[id], buf = bufNow(pathOf(kit, id));
    if (!ins || !buf) return;
    const ctx = this.ctx;
    if ((id === "charles" || id === "charlespie") && this.openHat) { // el charles cerrado corta el abierto
      try { this.openHat.g.gain.setTargetAtTime(0, Math.max(time, ctx.currentTime), 0.015); } catch { /* ya acabó */ }
      this.openHat = null;
    }
    const src = ctx.createBufferSource(); src.buffer = buf;
    const g = ctx.createGain(); g.gain.value = Math.pow(vel, 1.7);
    let last = src;
    if (vel < 0.6) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 2500 + vel * 16000; last.connect(f); last = f; }
    last.connect(g);
    let out = g;
    if (ins.pan) { const p = ctx.createStereoPanner(); p.pan.value = ins.pan; g.connect(p); out = p; }
    out.connect(this.groups[ins.group]);
    src.start(Math.max(time, ctx.currentTime));
    if (id === "charlesab") this.openHat = { g };
  }
}

export const kitPaths = async (kit, ids) => { await loadManifest(); return ids.map(id => pathOf(kit, id)).filter(Boolean); };
export async function preload(ctx, kit, ids) {
  await loadManifest();
  await Promise.all(ids.map(id => loadBuffer(ctx, pathOf(kit, id)).catch(() => null)));
}

// Posición dentro del pulso con swing (0..1 → 0..1)
function swingPos(p, sw, mode) {
  if (!sw || mode === "0") return p;
  if (mode === "16") { const q = p % 0.5; return q > 0.2 ? p + sw / 100 * (1 / 12) : p; } // la segunda semicorchea de cada corchea se retrasa
  const d = sw / 100 * (1 / 6); // corcheas: la segunda va hasta el tresillo
  return p < 0.5 ? p * (0.5 + d) / 0.5 : 0.5 + d + (p - 0.5) * (0.5 - d) / 0.5;
}

export class Engine {
  constructor() {
    this.ctx = null; this.mixer = null; this.worker = null;
    this.r = null; this.tempo = 100; this.swing = 0; this.human = 30; this.kit = "estandar";
    this.playing = false; this.fillOnChange = true; this.countBars = 0;
    this.onTick = null; this.onStop = null; this.queue = [];
    this.mix = {};
  }
  async init() {
    if (this.ctx) { if (this.ctx.state === "suspended") await this.ctx.resume(); return; }
    this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
    this.mixer = new Mixer(this.ctx);
    this.mixer.set(this.mix);
    this.worker = new Worker("js/timer.js");
    this.worker.onmessage = () => this.schedule();
    await loadManifest();
  }
  setMix(mix) { this.mix = mix; this.mixer?.set(mix); }
  async setRhythm(r, kit) {
    this.r = r; this.kit = kit || r.kit;
    if (this.ctx) await preload(this.ctx, this.kit, [...new Set([...Object.values(r.parts).flatMap(p => Object.keys(p)), "crash", "bombo", "claves"])]);
  }
  async ensureLoaded() { if (this.r) await this.setRhythm(this.r, this.kit); }
  async audition(id, vel = 0.85) { await this.init(); await preload(this.ctx, this.kit, [id]); this.mixer.hit(this.kit, id, vel, this.ctx.currentTime + 0.01); }

  async start({ loopPart = null, part = "A" } = {}) {
    await this.init(); await this.ensureLoaded();
    const n = stepsPerBar(this.r.ts);
    this.n = n; this.loopPart = loopPart;
    this.part = loopPart || part; this.mode = loopPart === "R" || loopPart === "F" ? "loop" : "part";
    this.bar = 0; this.step = 0; this.pending = null; this.crashNext = false; this.fillTo = null;
    this.countLeft = loopPart ? 0 : this.countBars * n;
    this.nextTime = this.ctx.currentTime + 0.08;
    this.playing = true; this.queue = [];
    this.worker.postMessage("start");
    this.schedule();
  }
  stop() {
    if (!this.playing) return;
    this.playing = false; this.worker?.postMessage("stop"); this.queue = [];
    if (this.mixer?.openHat) { try { this.mixer.openHat.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05); } catch { /* nada */ } }
    this.onStop?.();
  }
  // Cambiar a otra variación (con redoble si está activado) o redoble y seguir igual
  change(to) {
    if (!this.playing) { this.part = to; return; }
    if (this.loopPart) return;
    if (this.mode === "final") return;
    if (!this.fillOnChange && to !== this.part) { this.pending = { kind: "switch", to }; return; }
    this.fill(to);
  }
  fill(to = this.part) {
    if (!this.playing || this.loopPart || this.mode === "final") return;
    const remain = this.n - this.step;
    if (this.mode === "part" && remain >= METERS[this.r.ts].sub && this.countLeft <= 0) { this.mode = "fill"; this.fillTo = to; } // el redoble empieza ya y acaba con el compás
    else this.pending = { kind: "fill", to };
  }
  final() { if (this.playing && !this.loopPart) this.pending = { kind: "final" }; }
  get stepDur() { return 60 / this.tempo / METERS[this.r.ts].sub; }

  schedule() {
    if (!this.playing) return;
    const ctx = this.ctx, ahead = ctx.currentTime + 0.14;
    const { sub } = METERS[this.r.ts];
    while (this.nextTime < ahead && this.playing) {
      const t0 = this.nextTime, sd = this.stepDur;
      if (this.countLeft > 0) { // cuenta de entrada
        const k = this.countBars * this.n - this.countLeft, s = k % this.n;
        if (s % sub === 0) this.mixer.hit(this.kit, "claves", s === 0 ? 1 : 0.7, t0);
        this.queue.push({ time: t0, step: s, beat: Math.floor(s / sub), counting: true, part: this.part, mode: "count" });
        this.countLeft--; this.nextTime += sd;
        continue;
      }
      if (this.step === 0) this.barStart();
      if (!this.playing) break;
      const key = this.mode === "fill" ? "R" : this.mode === "final" ? "F" : this.part;
      const P = this.r.parts[key] || {};
      const off = (key === "A" || key === "B") ? (this.bar % this.r.bars) * this.n + this.step : this.step;
      const beatPos = (this.step % sub) / sub;
      const sw = sub === 4 ? swingPos(beatPos, this.swing, this.r.swMode === "0" ? "8" : this.r.swMode) : beatPos; // sin modo propio: swing de corcheas
      const base = t0 + (sw - beatPos) * sub * sd;
      const h = this.human / 100;
      for (const [id, tr] of Object.entries(P)) {
        const c = tr[off]; if (!c || c === ".") continue;
        let v = VEL[c] || 0.7;
        if (h) v = Math.min(1, Math.max(0.15, v * (1 + (Math.random() - 0.5) * 0.22 * h)));
        const jt = h ? (Math.random() - 0.5) * 0.012 * h : 0;
        this.mixer.hit(this.kit, id, v, base + jt);
      }
      if (this.crashNext && this.step === 0) {
        if (!P.crash || P.crash[off] === ".") this.mixer.hit(this.kit, "crash", 0.9, base);
        if (!P.bombo || P.bombo[off] === ".") this.mixer.hit(this.kit, "bombo", 0.9, base);
        this.crashNext = false;
      }
      this.queue.push({ time: t0, step: this.step, beat: Math.floor(this.step / sub), bar: this.bar, part: this.part, mode: this.mode, fillTo: this.fillTo });
      this.nextTime += sd;
      this.step++;
      if (this.step >= this.n) { this.step = 0; this.bar++; this.barEnded = true; }
    }
  }
  // Decide qué suena en el compás que empieza
  barStart() {
    if (!this.barEnded) return;
    this.barEnded = false;
    if (this.mode === "final") { this.stopAt(this.nextTime); return; }
    if (this.mode === "fill") { this.mode = "part"; this.part = this.fillTo || this.part; this.bar = 0; this.crashNext = true; this.fillTo = null; }
    const p = this.pending; this.pending = null;
    if (!p) return;
    if (p.kind === "switch") { this.part = p.to; this.bar = 0; this.crashNext = true; }
    else if (p.kind === "fill") { this.mode = "fill"; this.fillTo = p.to; }
    else if (p.kind === "final") { this.mode = "final"; }
  }
  stopAt(t) {
    this.playing = false; this.worker.postMessage("stop");
    setTimeout(() => { this.queue = []; this.onStop?.(); }, Math.max(0, (t - this.ctx.currentTime) * 1000 + 1200));
  }
  // Lo que está sonando ahora (para las luces)
  now() {
    if (!this.ctx) return null;
    const t = this.ctx.currentTime - (this.ctx.outputLatency || this.ctx.baseLatency || 0);
    let cur = null;
    while (this.queue.length && this.queue[0].time <= t) cur = this.queue.shift();
    return cur;
  }
}
