// Metrónomo preciso (Web Audio con programación anticipada) y sonido guía de las notas.
// Todo se genera aquí: no se descarga ningún sonido.
let ctx = null;
export function audioCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

// ---- Clics del metrónomo ----
function click(c, t, kind, sound, vol) {
  // kind: 0 subdivisión, 1 pulso, 2 primer pulso del compás, 3 entrada
  const g = c.createGain(); g.connect(c.destination);
  const lv = vol * [0.28, 0.65, 1, 0.8][kind];
  if (sound === "pitido") {
    const o = c.createOscillator(); o.type = "sine"; o.frequency.value = kind === 2 ? 1320 : kind === 0 ? 660 : 880;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv * 0.5, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.07);
    o.connect(g); o.start(t); o.stop(t + 0.08);
  } else if (sound === "clic") {
    const o = c.createOscillator(); o.type = "square"; o.frequency.value = kind === 2 ? 2400 : kind === 0 ? 1200 : 1700;
    const f = c.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 900;
    g.gain.setValueAtTime(lv * 0.35, t); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.025);
    o.connect(f).connect(g); o.start(t); o.stop(t + 0.03);
  } else { // madera: tono corto con ataque de ruido
    const o = c.createOscillator(); o.type = "triangle"; o.frequency.setValueAtTime(kind === 2 ? 1500 : kind === 0 ? 700 : 1000, t);
    o.frequency.exponentialRampToValueAtTime(kind === 2 ? 1100 : 600, t + 0.04);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv * 0.9, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.06);
    o.connect(g); o.start(t); o.stop(t + 0.07);
    const n = c.createBufferSource(); n.buffer = noiseBuf(c);
    const nf = c.createBiquadFilter(); nf.type = "bandpass"; nf.frequency.value = 3500; nf.Q.value = 1.2;
    const ng = c.createGain(); ng.gain.setValueAtTime(lv * 0.5, t); ng.gain.exponentialRampToValueAtTime(0.0008, t + 0.015);
    n.connect(nf).connect(ng).connect(c.destination); n.start(t); n.stop(t + 0.02);
  }
}
let NB = null;
const noiseBuf = (c) => { if (NB) return NB; NB = c.createBuffer(1, c.sampleRate * 0.05, c.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return NB; };

// ---- Guía: cuerda pulsada (Karplus-Strong), calculada una vez por nota ----
const PL = new Map();
function pluckBuf(c, midi) {
  if (PL.has(midi)) return PL.get(midi);
  const sr = c.sampleRate, len = Math.floor(sr * 1.4), b = c.createBuffer(1, len, sr), d = b.getChannelData(0);
  const f = 440 * 2 ** ((midi - 69) / 12), N = Math.max(2, Math.round(sr / f));
  const ring = new Float32Array(N); for (let i = 0; i < N; i++) ring[i] = Math.random() * 2 - 1;
  let p = 0; const damp = 0.996 - Math.min(0.01, (midi - 40) * 0.0001);
  for (let i = 0; i < len; i++) { const a = ring[p], nx = ring[(p + 1) % N]; d[i] = a; ring[p] = damp * 0.5 * (a + nx); p = (p + 1) % N; }
  PL.set(midi, b); return b;
}
function pluck(c, t, midi, vol) {
  const s = c.createBufferSource(); s.buffer = pluckBuf(c, midi);
  const g = c.createGain(); g.gain.setValueAtTime(vol * 0.35, t); g.gain.setTargetAtTime(0, t + 0.9, 0.15);
  const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 3200;
  s.connect(f).connect(g).connect(c.destination); s.start(t); s.stop(t + 1.4);
}

// ---- Reloj de práctica ----
// opts: bpm, npb (notas por pulso), lapSlots (casillas por vuelta), beatsPerBar, countInBars, laps (0 = sin parar),
// sound, vol, subClick, notes(lap) → array de casillas con {midis, soft} o null (para la guía), guide (bool),
// bpmFor(lap) → tempo de esa vuelta (escalera de tempo; si no, siempre bpm),
// onSlot(lap, slot), onCount(beat, total), onLap(lap, bpm), onEnd()
export class Clock {
  constructor(opts) { this.o = opts; this.running = false; this.q = []; }
  start() {
    const c = audioCtx(), o = this.o;
    this.c = c; this.running = true;
    this.cur = o.bpm; this.slot = 60 / o.bpm / o.npb;
    this.countSlots = o.countInBars * o.beatsPerBar * o.npb;
    this.tNext = c.currentTime + 0.12;
    this.next = -this.countSlots; // casilla global siguiente (negativas = entrada)
    this.total = o.laps > 0 ? o.laps * o.lapSlots : Infinity;
    this.lapNotes = new Map();
    this.timer = setInterval(() => this.schedule(), 25);
    this.schedule();
    const raf = () => { if (!this.running) return; this.flush(); this.rafId = requestAnimationFrame(raf); };
    this.rafId = requestAnimationFrame(raf);
  }
  schedule() {
    const c = this.c, o = this.o, ahead = c.currentTime + 0.14;
    while (this.running && this.tNext <= ahead) {
      const t = this.tNext, g = this.next;
      if (g >= this.total) { this.q.push({ t, end: true }); this.next = Infinity; this.tNext = Infinity; break; }
      if (g < 0) { // entrada: solo pulsos
        const k = g + this.countSlots;
        if (k % o.npb === 0) { click(c, t, 3, o.sound, o.vol); this.q.push({ t, count: k / o.npb + 1, of: this.countSlots / o.npb }); }
      } else {
        const lap = Math.floor(g / o.lapSlots), s = g % o.lapSlots;
        if (s === 0 && o.bpmFor) { const b = o.bpmFor(lap); if (b && b !== this.cur) { this.cur = b; this.slot = 60 / b / o.npb; } }
        if (s % o.npb === 0) { const b = s / o.npb; click(c, t, b % o.beatsPerBar === 0 ? 2 : 1, o.sound, o.vol); }
        else if (o.subClick) click(c, t, 0, o.sound, o.vol);
        if (o.guide && o.notes) {
          if (!this.lapNotes.has(lap)) { this.lapNotes.set(lap, o.notes(lap)); this.lapNotes.delete(lap - 2); }
          const m = this.lapNotes.get(lap)[s];
          if (m) for (const x of m.midis) pluck(c, t + (m.midis.length > 1 ? 0.008 * m.midis.indexOf(x) : 0), x, (m.soft ? 0.5 : 1) / Math.sqrt(m.midis.length));
        }
        this.q.push({ t, lap, s, bpm: this.cur });
      }
      this.next++; this.tNext = t + this.slot;
    }
  }
  flush() {
    const now = this.c.currentTime;
    while (this.q.length && this.q[0].t <= now + 0.005) {
      const e = this.q.shift();
      if (e.end) { this.stop(); this.o.onEnd?.(); return; }
      if (e.count) this.o.onCount?.(e.count, e.of);
      else { if (e.s === 0) this.o.onLap?.(e.lap, e.bpm); this.o.onSlot?.(e.lap, e.s); }
    }
  }
  stop() { this.running = false; clearInterval(this.timer); cancelAnimationFrame(this.rafId); this.q = []; }
}

// Pitido corto (temporizador del calentamiento)
export function beep(high = false) {
  const c = audioCtx(), t = c.currentTime + 0.01;
  const o = c.createOscillator(), g = c.createGain(); o.frequency.value = high ? 1046 : 784;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.25, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.3);
}
