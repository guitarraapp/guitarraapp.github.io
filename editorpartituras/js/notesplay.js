// 11.23: «▶ Escuchar» del pentagrama editable. Toca las figuras con una guitarra (sonido real si está instalado),
// con clic opcional y en bucle si se pide. Avisa en cada fotograma de qué figuras están sonando (para marcarlas).
import { notesTimeline } from "./notes.js";
import { loadBacking } from "./practice.js";

let CTX = null, GTR = null, GTR_P = null;
function ctx() {
  if (!CTX) CTX = new (window.AudioContext || window.webkitAudioContext)();
  if (CTX.state === "suspended") CTX.resume();
  return CTX;
}
// La guitarra se prepara una vez (la primera vez tarda un momento en leer las muestras)
export function guitar() {
  if (GTR) return Promise.resolve(GTR);
  if (!GTR_P) GTR_P = loadBacking().then(m => m.soloGuitar(ctx(), "nylon")).then(g => { GTR = g; return g; }).catch(e => { GTR_P = null; throw e; });
  return GTR_P;
}
// Oír una nota suelta (al escribirla o moverla)
export async function audition(midis) {
  try { const g = await guitar(); const t = ctx().currentTime + 0.02; g.halt(t, 0.03); midis.forEach((m, j) => g.play(m, t + j * 0.012, 0.7, 0.9)); } catch { /* sin sonido */ }
}

function click(c, t, strong) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = "square"; o.frequency.value = strong ? 1760 : 990;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(strong ? 0.22 : 0.12, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.06);
}

// opts: { o, bpm, voices: [bool, bool], from (negras), to (negras), loop, click, countIn, onFrame(sonando), onEnd() }
export class NotesPlayer {
  constructor() { this.playing = false; }
  async start(opts) {
    this.stop(true);
    const g = await guitar();
    const c = ctx();
    const T = notesTimeline(opts.o);
    const from = Math.max(0, opts.from || 0), to = Math.min(T.len, opts.to ?? T.len);
    if (to - from < 1e-6) return false;
    this.opts = opts; this.g = g; this.T = T; this.from = from; this.to = to;
    this.ev = T.ev.filter(e => opts.voices[e.v] && e.t + 1e-6 >= from && e.t < to - 1e-6);
    this.spq = 60 / Math.max(20, opts.bpm || 80); // segundos por negra
    // pulso del clic: negra; en 2/2, blanca; en 6/8, 9/8 y 12/8, negra con puntillo; en 3/8, corchea
    const beatOf = (ts) => { const [tn] = ts.split("/").map(Number); return ts.endsWith("/8") ? (tn % 3 === 0 && tn > 3 ? 1.5 : 0.5) : ts.endsWith("/2") ? 2 : ts.endsWith("/16") ? 0.25 : 1; };
    // 11.24: clics compás a compás (cada uno con su compás, también tras repeticiones)
    this.clicks = [];
    for (const b of T.bars) { const bq = beatOf(b.ts); for (let q = 0; q < b.cap - 1e-6; q += bq) { const t = b.t + q; if (t >= from - 1e-6 && t < to - 1e-6) this.clicks.push({ t, strong: q < 1e-6 }); } }
    const firstBar = T.bars.find(b => b.t + b.cap > from + 1e-6) || T.bars[0] || { ts: opts.o.ts, cap: T.cap };
    this.beatQ = beatOf(firstBar.ts);
    const lead = opts.countIn && opts.click ? Math.round(firstBar.cap / this.beatQ) * this.beatQ : 0;
    this.t0 = c.currentTime + 0.12 + lead * this.spq; // hora (reloj de audio) del punto «from»
    if (lead) for (let q = 0; q < lead - 1e-6; q += this.beatQ) click(c, this.t0 - (lead - q) * this.spq, q < 1e-6);
    this.loopNo = 0; this.k = 0; this.ck = 0;
    this.playing = true;
    this.timer = setInterval(() => this.schedule(), 25);
    this.schedule();
    const frame = () => { if (!this.playing) return; this.frame(); this.raf = requestAnimationFrame(frame); };
    this.raf = requestAnimationFrame(frame);
    return true;
  }
  // hora de audio de un momento (en negras) de la vuelta n
  at(q, n = this.loopNo) { return this.t0 + (n * (this.to - this.from) + (q - this.from)) * this.spq; }
  schedule() {
    const c = CTX, horizon = c.currentTime + 0.2;
    while (this.playing) {
      // clics del metrónomo
      while (this.opts.click && this.ck < this.clicks.length && this.at(this.clicks[this.ck].t) < horizon) {
        const k = this.clicks[this.ck++]; click(c, this.at(k.t), k.strong);
      }
      const e = this.ev[this.k];
      if (!e) {
        const clicksDone = !this.opts.click || this.ck >= this.clicks.length;
        if (!clicksDone) return;
        if (!this.opts.loop) { this.endAt = this.at(this.to); clearInterval(this.timer); this.timer = null; return; }
        this.loopNo++; this.k = 0; this.ck = 0;
        if (!this.ev.length) return;
        continue;
      }
      const t = this.at(e.t);
      if (t > horizon) return;
      e.notes.forEach((n, j) => {
        if (n.hold) return;
        const dur = Math.min(n.dur, this.to - e.t) * this.spq;
        const vel = (e.v ? 0.62 : 0.74) * (0.94 + Math.random() * 0.1) * (e.off < 1e-6 ? 1.08 : 1);
        this.g.play(n.m, t + j * 0.008 + (Math.random() - 0.5) * 0.006, vel, dur + 0.05);
      });
      this.k++;
    }
  }
  // qué figuras suenan ahora: [{ v, i }]
  frame() {
    const now = CTX.currentTime;
    if (this.endAt && now >= this.endAt + 0.05) { this.stop(false); return; }
    const span = (this.to - this.from) * this.spq;
    let rel = now - this.t0;
    if (rel < 0) { this.opts.onFrame?.([], -1); return; }
    if (this.opts.loop && span > 0) rel %= span;
    const q = this.from + rel / this.spq;
    const on = this.ev.filter(e => q >= e.t - 1e-6 && q < e.t + e.q - 1e-6).map(e => ({ v: e.v, i: e.i }));
    this.opts.onFrame?.(on, q);
  }
  stop(silent = false) {
    const was = this.playing;
    this.playing = false;
    if (this.timer) clearInterval(this.timer);
    if (this.raf) cancelAnimationFrame(this.raf);
    this.timer = null; this.raf = null; this.endAt = null;
    if (was && this.g && CTX) this.g.halt(CTX.currentTime, 0.05);
    if (was && !silent) this.opts?.onEnd?.();
  }
}
