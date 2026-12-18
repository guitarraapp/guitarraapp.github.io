// Motor de sonido: sonidos en local (carpeta sounds), programación precisa con el reloj de audio,
// swing, toque humano, mezcla por grupos, ambiente de sala y paso entre A, B, redoble y final.
import { METERS, INSTR_BY, GROUPS, VEL, stepsPerBar } from "./model.js";

// Azar con semilla: al exportar pistas separadas, todas llevan el mismo «toque humano» y cuadran
export function seeded(seed = 1) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

let manifest = null, bank = null;
const buffers = new Map(); // ruta → AudioBuffer (o promesa)

// Todos los sonidos van en un solo archivo (sounds/sonidos.bin): «BRSND1», cabecera JSON con las baterías y
// la posición de cada sonido, y después los sonidos en Opus. Un solo archivo = una sola descarga y menos archivos que subir.
async function loadManifest() {
  if (manifest) return manifest;
  bank ||= fetch("sounds/sonidos.bin").then(r => { if (!r.ok) throw new Error("No se encuentra sounds/sonidos.bin"); return r.arrayBuffer(); }).then(buf => {
    const u = new Uint8Array(buf), magic = new TextDecoder().decode(u.subarray(0, 7));
    if (magic !== "BRSND1\n") throw new Error("El archivo de sonidos no es válido");
    const hl = Number(new TextDecoder().decode(u.subarray(7, 15)));
    const head = JSON.parse(new TextDecoder().decode(u.subarray(16, 16 + hl)));
    return { head, data: buf, base: 16 + hl };
  }).catch(e => { bank = null; throw e; });
  const b = await bank;
  manifest = b.head.kits;
  return manifest;
}
function pathOf(kit, id) {
  const ins = INSTR_BY[id]; if (!ins || !manifest) return null;
  return ins.src === "perc" ? manifest.perc?.[id] : (manifest[kit] || manifest.estandar)?.[id];
}
async function loadBuffer(ctx, path) {
  if (!path) return null;
  if (!buffers.has(path)) {
    buffers.set(path, bank.then(b => {
      const f = b.head.files[path]; if (!f) throw new Error(path);
      return ctx.decodeAudioData(b.data.slice(b.base + f[0], b.base + f[0] + f[1])); // copia: decodeAudioData se queda con el trozo
    }).then(buf => { buffers.set(path, buf); return buf; })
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
    this.ctx = null; this.mixer = null; this.worker = null; this.offline = false; this.rand = Math.random;
    this.r = null; this.tempo = 100; this.swing = 0; this.human = 30; this.kit = "estandar";
    this.playing = false; this.fillOnChange = true; this.countBars = 0;
    this.onStop = null; this.onSection = null; this.queue = [];
    this.mix = {}; this.song = null; this.maxBars = 0;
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
    if (this.ctx) await preload(this.ctx, this.kit, idsOf(r));
  }
  async ensureLoaded() {
    if (this.song) { for (const sec of this.song.secs) await preload(this.ctx, sec.kit, idsOf(sec.r)); }
    else if (this.r) await this.setRhythm(this.r, this.kit);
  }
  async audition(id, vel = 0.85) { await this.init(); await preload(this.ctx, this.kit, [id]); this.mixer.hit(this.kit, id, vel, this.ctx.currentTime + 0.01); }

  // song: { secs:[{ r, kit, part, bars, fill, tempo, label }], end:"final"|"stop"|"repeat" } (ya preparada por quien llama)
  setup({ loopPart = null, part = "A", song = null, maxBars = 0, final = false, from = 0 } = {}) {
    this.song = song; this.maxBars = maxBars; this.finalAtEnd = final; this.barsDone = 0;
    this.loopPart = loopPart; this.pending = null; this.crashNext = false; this.fillTo = null; this.barEnded = false;
    this.bar = 0; this.step = 0;
    if (song) { this.si = Math.max(0, Math.min(from, song.secs.length - 1)); this.sbar = 0; this.applySection(); }
    else { this.n = stepsPerBar(this.r.ts); this.part = loopPart || part; this.mode = loopPart === "R" || loopPart === "F" ? "loop" : "part"; }
    this.countLeft = loopPart ? 0 : this.countBars * this.n;
    this.queue = [];
  }
  async start(opts = {}) {
    await this.init(); this.song = opts.song || null; await this.ensureLoaded();
    this.setup(opts);
    this.nextTime = this.ctx.currentTime + 0.08;
    this.playing = true;
    this.worker.postMessage("start");
    this.schedule();
  }
  stop() {
    if (!this.playing) return;
    this.playing = false; this.worker?.postMessage("stop"); this.queue = [];
    if (this.mixer?.openHat) { try { this.mixer.openHat.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05); } catch { /* nada */ } }
    this.onStop?.();
  }
  change(to) {
    if (!this.playing) { this.part = to; return; }
    if (this.loopPart || this.song || this.mode === "final") return;
    if (!this.fillOnChange && to !== this.part) { this.pending = { kind: "switch", to }; return; }
    this.fill(to);
  }
  fill(to = this.part) {
    if (!this.playing || this.loopPart || this.song || this.mode === "final") return;
    const remain = this.n - this.step;
    if (this.mode === "part" && remain >= METERS[this.r.ts].sub && this.countLeft <= 0) { this.mode = "fill"; this.fillTo = to; } // el redoble empieza ya y acaba con el compás
    else this.pending = { kind: "fill", to };
  }
  final() { if (this.playing && !this.loopPart) this.pending = { kind: "final" }; }
  get stepDur() { return 60 / this.tempo / METERS[this.r.ts].sub; }

  // Canciones: pone el ritmo, la variación y el tempo de la sección actual
  applySection() {
    const sec = this.song.secs[this.si];
    this.r = sec.r; this.kit = sec.kit; this.tempo = sec.tempo; this.part = sec.part; this.swing = sec.swing ?? 0;
    this.n = stepsPerBar(this.r.ts); this.bar = 0;
    this.mode = sec.fill && sec.bars === 1 ? "fill" : "part"; this.fillTo = sec.part;
    this.onSection?.(this.si, this.sbar);
  }
  schedule() {
    if (!this.playing) return;
    const ahead = this.ctx.currentTime + 0.14;
    while (this.nextTime < ahead && this.playing) this.stepOnce();
  }
  stepOnce() {
    const { sub } = METERS[this.r.ts];
    const t0 = this.nextTime, sd = this.stepDur;
    if (this.countLeft > 0) { // cuenta de entrada
      const k = this.countBars * this.n - this.countLeft, s = k % this.n;
      if (s % sub === 0) this.mixer.hit(this.kit, "claves", s === 0 ? 1 : 0.7, t0);
      this.queue.push({ time: t0, step: s, beat: Math.floor(s / sub), counting: true, part: this.part, mode: "count", si: this.si, sbar: -1 });
      this.countLeft--; this.nextTime += sd;
      return;
    }
    if (this.step === 0) this.barStart();
    if (!this.playing) return;
    const { sub: sub2 } = METERS[this.r.ts]; // en canciones el compás puede cambiar
    const key = this.mode === "fill" ? "R" : this.mode === "final" ? "F" : this.part;
    const P = this.r.parts[key] || {};
    const off = (key === "A" || key === "B") ? (this.bar % this.r.bars) * this.n + this.step : this.step;
    const beatPos = (this.step % sub2) / sub2;
    const sw = sub2 === 4 ? swingPos(beatPos, this.swing, this.r.swMode === "0" ? "8" : this.r.swMode) : beatPos; // sin modo propio: swing de corcheas
    const sdd = this.stepDur;
    const base = t0 + (sw - beatPos) * sub2 * sdd;
    const h = this.human / 100, R = this.rand;
    for (const [id, tr] of Object.entries(P)) {
      const c = tr[off]; if (!c || c === ".") continue;
      let v = VEL[c] || 0.7;
      if (h) v = Math.min(1, Math.max(0.15, v * (1 + (R() - 0.5) * 0.22 * h)));
      const jt = h ? (R() - 0.5) * 0.012 * h : 0;
      this.mixer.hit(this.kit, id, v, base + jt);
    }
    if (this.crashNext && this.step === 0) {
      if (!P.crash || P.crash[off] === ".") this.mixer.hit(this.kit, "crash", 0.9, base);
      if (!P.bombo || P.bombo[off] === ".") this.mixer.hit(this.kit, "bombo", 0.9, base);
      this.crashNext = false;
    }
    this.queue.push({ time: t0, step: this.step, beat: Math.floor(this.step / sub2), bar: this.bar, part: this.part, mode: this.mode, fillTo: this.fillTo, si: this.si, sbar: this.sbar });
    this.nextTime += sdd;
    this.step++;
    if (this.step >= this.n) { this.step = 0; this.bar++; this.barsDone++; this.barEnded = true; }
  }
  // Decide qué suena en el compás que empieza
  barStart() {
    if (!this.barEnded) return;
    this.barEnded = false;
    if (this.mode === "final") { this.stopAt(this.nextTime); return; }
    if (this.maxBars && this.barsDone >= this.maxBars && !this.song) { // exportar: N compases
      if (this.finalAtEnd) { this.mode = "final"; this.maxBars = 0; } else this.stopAt(this.nextTime);
      return;
    }
    const p = this.pending; this.pending = null;
    if (p?.kind === "final") { if (this.mode === "fill") this.part = this.fillTo || this.part; this.mode = "final"; return; }
    if (this.song) { this.songBar(); return; }
    if (this.mode === "fill") { this.mode = "part"; this.part = this.fillTo || this.part; this.bar = 0; this.crashNext = true; this.fillTo = null; }
    if (!p) return;
    if (p.kind === "switch") { this.part = p.to; this.bar = 0; this.crashNext = true; }
    else if (p.kind === "fill") { this.mode = "fill"; this.fillTo = p.to; }
  }
  songBar() {
    const secs = this.song.secs;
    let sec = secs[this.si];
    this.sbar++;
    if (this.sbar >= sec.bars) {
      const hadFill = sec.fill;
      this.si++; this.sbar = 0;
      if (this.si >= secs.length) {
        if (this.song.end === "repeat") this.si = 0;
        else if (this.song.end === "final") { this.si = secs.length - 1; this.sbar = sec.bars; this.mode = "final"; return; }
        else { this.stopAt(this.nextTime); return; }
      }
      const prevR = this.r, prevPart = this.part;
      this.applySection();
      if (hadFill || prevR !== this.r || prevPart !== this.part) this.crashNext = true;
      return;
    }
    this.mode = sec.fill && this.sbar === sec.bars - 1 ? "fill" : "part";
    if (this.mode === "fill") this.fillTo = sec.part;
    this.onSection?.(this.si, this.sbar);
  }
  stopAt(t) {
    this.playing = false;
    if (this.offline) { this.endTime = t; return; }
    this.worker.postMessage("stop");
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
const idsOf = (r) => [...new Set([...Object.values(r.parts).flatMap(p => Object.keys(p)), "crash", "bombo", "claves"])];

/* ================= Exportar audio (sin conexión, más rápido que el tiempo real) ================= */
// plan: { r, kit, tempo, swing, human, part, bars, final, count } o { song, human, count }
// Devuelve un AudioBuffer estéreo. groups: si se da, solo suenan esos grupos (pistas separadas).
export async function renderPlan(plan, mix, { groups = null, seed = 7 } = {}) {
  await loadManifest();
  const tmp = new OfflineAudioContext(2, 1, 44100);
  const secs = plan.song ? plan.song.secs : [{ r: plan.r, kit: plan.kit }];
  for (const s of secs) await preload(tmp, s.kit, idsOf(s.r));
  // duración: se simula primero sin sonido para saber cuánto dura
  const sim = makeOffline(plan, { hit() {} }, seed);
  let guard = 0; while (sim.playing && guard++ < 400000) sim.stepOnce();
  const secsLen = (sim.endTime ?? sim.nextTime) + 2.5;
  if (secsLen > 20 * 60) throw new Error("El audio saldría de más de 20 minutos. Acorta la canción o los compases.");
  const oc = new OfflineAudioContext(2, Math.ceil(44100 * secsLen), 44100);
  const mx = new Mixer(oc);
  const m = { ...mix };
  if (groups) for (const [g] of GROUPS) if (!groups.includes(g)) m[g] = 0;
  mx.set(m);
  const e = makeOffline(plan, mx, seed);
  guard = 0; while (e.playing && guard++ < 400000) e.stepOnce();
  return oc.startRendering();
}
function makeOffline(plan, mixer, seed) {
  const e = new Engine();
  e.offline = true; e.ctx = { currentTime: 0 }; e.mixer = mixer; e.rand = seeded(seed);
  e.human = plan.human ?? 30; e.countBars = plan.count ? 1 : 0;
  if (plan.song && !plan.song.secs.length) throw new Error("La canción no tiene secciones.");
  if (plan.song) { e.song = plan.song; e.setup({ song: plan.song }); }
  else { e.r = plan.r; e.kit = plan.kit; e.tempo = plan.tempo; e.swing = plan.swing; e.setup({ part: plan.part, maxBars: plan.bars, final: plan.final }); }
  e.nextTime = 0.05; e.playing = true;
  return e;
}
