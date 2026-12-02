/* Ritmos · detector de golpes (AudioWorklet). Corre en el hilo de audio, bloque a bloque (128 muestras ≈ 2,7 ms).
   Mira la energía del sonido «acentuando los ataques» (diferencia entre muestras) y avisa cuando sube de golpe
   por encima del umbral y del ruido de fondo. La hora que envía es la del reloj del audio (currentTime). */
class Onset extends AudioWorkletProcessor {
  constructor() {
    super();
    this.prev = 0; this.hist = [1e-9, 1e-9, 1e-9, 1e-9]; this.floor = 1e-7; this.last = -1;
    this.thr = 3e-5; this.refr = 0.06; this.ratio = 6; this.rise = 2.5;
    this.pk = 0; this.lvlT = 0;
    this.port.onmessage = e => { const d = e.data || {}; if (d.thr != null) this.thr = d.thr; if (d.refr != null) this.refr = d.refr; };
  }
  process(inputs, outputs) {
    const x = inputs[0] && inputs[0][0];
    if (!x) return true;
    let e = 0, pk = 0, p = this.prev;
    for (let i = 0; i < x.length; i++) { const h = x[i] - p; p = x[i]; e += h * h; const a = x[i] < 0 ? -x[i] : x[i]; if (a > pk) pk = a; }
    this.prev = p; e /= x.length;
    const t = currentTime, h = this.hist, avg = (h[0] + h[1] + h[2] + h[3]) / 4;
    const on = e > this.thr && e > this.floor * this.ratio && e > avg * this.rise && (t - this.last) > this.refr;
    if (on) { this.last = t; this.port.postMessage({ k: 'on', t, e, pk }); }
    else this.floor = this.floor * 0.995 + e * 0.005;           // ruido de fondo, sigue despacio
    h.shift(); h.push(e);
    if (pk > this.pk) this.pk = pk;
    if (t - this.lvlT > 0.05) { this.port.postMessage({ k: 'lvl', v: this.pk }); this.pk = 0; this.lvlT = t; }
    return true;
  }
}
registerProcessor('onset', Onset);
