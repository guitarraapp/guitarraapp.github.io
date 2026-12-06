// Fase 9: vídeo de la partitura con el cursor, el metrónomo y, si quieres, el micrófono.
// No se graba la pantalla: la app dibuja la hoja y el cursor en un lienzo propio y graba solo eso
// (sin menús, sin navegador y sin pedir permiso de grabar la pantalla).
// Se carga solo cuando se usa.
import { el, toast, clamp, dialog, confirmDialog, downloadBlob } from "./util.js";
import { dbGet, dbPut } from "./db.js";
import { Player, parseTs, pieceHasBoxes } from "./practice.js";
import { createBacking, prepare as prepareBacking, resolveStyle, setUserStyles } from "./backing.js";
import { getSettings } from "./db.js";
import { pageCanvas } from "./thumbs.js";
import { CURSOR_COLORS, sanitizeTakes } from "./model.js";
import { BOX_KINDS } from "./music.js";

/* ================= Preferencias de este equipo (no van en las copias: el micrófono y el retraso son de cada aparato) ================= */
const PREF_KEY = "videoPrefs";
const DEF = {
  fmt: "v",          // v = vertical (móvil, hoja entera) · h = horizontal (PC, YouTube; sigue la línea)
  q: 720,            // 540 (ligera), 720 o 1080
  head: true,        // título, tempo y pulsos
  chord: true,       // acorde que suena, en grande
  range: true,       // resaltar el tramo del bucle
  snd: "clic",       // clic · auric (micrófono con auriculares) · altavoz (micrófono sin auriculares)
  clickRec: true,    // con auriculares: el clic también en el vídeo
  recVol: 0.6,       // volumen del clic en el vídeo
  micId: "", chan: "both", micGain: 1,
  lat: { auric: 0, altavoz: 0 }, // retraso medido, en ms
  loops: 3,          // vueltas del bucle (0 = hasta que pares)
};
async function loadPrefs() {
  try { const r = await dbGet("meta", PREF_KEY); const v = r?.value || {}; return { ...DEF, ...v, lat: { ...DEF.lat, ...(v.lat || {}) } }; } catch { return { ...DEF, lat: { ...DEF.lat } }; }
}
function savePrefs(p) { dbPut("meta", { key: PREF_KEY, value: p }).catch(() => {}); }

/* ================= Formato del archivo ================= */
// WhatsApp quiere MP4 con H.264 y AAC: se prueba primero ese
const MIMES = [
  "video/mp4;codecs=avc1.42E01F,mp4a.40.2", "video/mp4;codecs=avc1.4D401F,mp4a.40.2", "video/mp4;codecs=avc1,mp4a.40.2",
  "video/mp4;codecs=avc1.42E01F,opus", "video/mp4",
  "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm",
];
export function pickMime() {
  if (typeof MediaRecorder === "undefined") return "";
  return MIMES.find(m => { try { return MediaRecorder.isTypeSupported(m); } catch { return false; } }) || "";
}
const extOf = (mime) => (mime.startsWith("video/mp4") ? "mp4" : "webm");
const okForWhatsApp = (mime) => mime.startsWith("video/mp4") && !/opus/.test(mime);

/* ================= Utilidades ================= */
const pad2 = (n) => String(n).padStart(2, "0");
const fmtDur = (s) => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${pad2(s % 60)}`; };
const fmtMB = (b) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);
const cleanName = (s) => String(s || "").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim();
function stamp(d = new Date()) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}h${pad2(d.getMinutes())}`; }
// «Perfidia - 70bpm - c5-8 - 2026-11-30 15h32»
export function videoName(title, bpm, what, d = new Date()) {
  const t = cleanName(title).slice(0, 70) || "Pieza";
  return [t, `${Math.round(bpm)}bpm`, what, stamp(d)].filter(Boolean).join(" - ");
}
const SND_TXT = { clic: "solo metrónomo", auric: "micrófono con auriculares", altavoz: "micrófono sin auriculares" };
const SND_ICON = { clic: "♩", auric: "🎧", altavoz: "🎤" };

let wake = null;
async function keepAwake(on) {
  try {
    if (on && !wake && navigator.wakeLock) wake = await navigator.wakeLock.request("screen");
    if (!on && wake) { await wake.release(); wake = null; }
  } catch { wake = null; }
}

/* ================= Hojas preparadas para el vídeo ================= */
// Cada hoja se dibuja una vez al tamaño del vídeo y se guarda comprimida; en memoria solo quedan
// abiertas la que suena y la siguiente (un cancionero largo no llena la memoria del móvil).
class PageCache {
  constructor(piece, scaleOf) { this.piece = piece; this.scaleOf = scaleOf; this.blobs = new Map(); this.bmps = new Map(); this.loading = new Map(); }
  async prepare(ids, onStep) {
    let n = 0;
    for (const id of ids) {
      const pg = this.piece.pages.find(p => p.id === id); if (!pg) continue;
      const c = await pageCanvas(this.piece, pg, Math.round(pg.w * this.scaleOf(pg)), { sharp: true });
      const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.92));
      c.width = c.height = 0;
      if (blob) this.blobs.set(id, blob);
      onStep?.(++n, ids.length);
    }
  }
  get(id) { // devuelve la imagen si ya está abierta; si no, la abre para el siguiente fotograma
    const b = this.bmps.get(id);
    if (b) { this.bmps.delete(id); this.bmps.set(id, b); return b; }
    this.want(id);
    return null;
  }
  want(id) {
    if (!id || this.bmps.has(id) || this.loading.has(id) || !this.blobs.has(id)) return this.loading.get(id) || Promise.resolve();
    const p = createImageBitmap(this.blobs.get(id)).then(bmp => {
      this.bmps.set(id, bmp);
      while (this.bmps.size > 3) { const [k, v] = this.bmps.entries().next().value; v.close?.(); this.bmps.delete(k); }
    }).catch(e => console.warn("hoja del vídeo", e)).finally(() => this.loading.delete(id));
    this.loading.set(id, p);
    return p;
  }
  free() { for (const b of this.bmps.values()) b.close?.(); this.bmps.clear(); this.blobs.clear(); }
}

/* ================= Dibujo de un fotograma ================= */
function layoutFor(prefs) {
  const vert = prefs.fmt === "v";
  const S = prefs.q === 1080 ? 1080 : prefs.q === 540 ? 540 : 720; // 11.20: «Ligera» = 540p
  const W = vert ? S : Math.round(S * 16 / 9 / 2) * 2;
  const H = vert ? Math.round(S * 16 / 9 / 2) * 2 : S;
  const u = vert ? W / 720 : H / 720;
  const headH = prefs.head ? Math.round((vert ? 108 : 84) * u) : 0;
  const footH = prefs.head && vert ? Math.round(116 * u) : 0;
  const area = { x: 0, y: headH, w: W, h: H - headH - footH };
  // vertical: la hoja entera siempre; horizontal: a lo ancho, y la cámara sigue la línea que suena
  const scaleOf = (pg) => (vert ? Math.min(area.w / pg.w, area.h / pg.h) : area.w / pg.w);
  return { vert, W, H, u, headH, footH, area, scaleOf };
}

function makeRenderer({ piece, plan, prefs, L, cache, tr = {} }) {
  const { M, seq, a, b, P } = plan;
  const color = CURSOR_COLORS[P.ccol] || "#ffd84d";
  const pageOf = (id) => piece.pages.find(p => p.id === id);
  const chordsOf = (m) => {
    if (!m || !prefs.chord) return [];
    const o = pageOf(m.pageId)?.objs.find(x => x.id === m.rowId);
    if (!o || o.t !== "boxes") return [];
    const c = o.cells?.[m.i]; if (!c) return [];
    return (c.c || []).slice(0, BOX_KINDS[c.k] || 1).map(x => String(x || "").trim()).filter(x => x && x !== "-");
  };
  // páginas en el orden en que suenan, para abrir la siguiente antes de llegar
  const nextPageAfter = (step, pageId) => {
    for (let j = Math.max(0, step); j < seq.length; j++) { const pid = M[seq[j].m].pageId; if (pid !== pageId) return pid; }
    return null;
  };
  const font = (px, w = 400) => `${w} ${Math.round(px)}px Helvetica, Arial, sans-serif`;
  const fitText = (g, txt, maxW) => {
    if (g.measureText(txt).width <= maxW) return txt;
    let s = txt; while (s.length > 1 && g.measureText(s + "…").width > maxW) s = s.slice(0, -1);
    return s + "…";
  };
  return function draw(g, cam, f, dt) {
    const { W, H, u, headH, footH, area, vert } = L;
    let m = null, prep = null;
    if (f && f.kind === "meas") m = M[f.m];
    else if (f && (f.kind === "count" || f.kind === "gap")) { m = M[f.m]; prep = f; }
    else m = M[seq[0].m];
    const pg = pageOf(m.pageId);
    const s = L.scaleOf(pg), pw = pg.w * s, ph = pg.h * s;
    // cámara (solo si la hoja no cabe entera)
    let camY = 0;
    if (ph > area.h + 1) {
      const target = clamp(m.y * s - area.h * 0.22, 0, ph - area.h);
      if (cam.page !== pg.id || cam.y == null) cam.y = target;
      else cam.y += (target - cam.y) * Math.min(1, dt * 4.5);
      camY = cam.y;
    }
    cam.page = pg.id;
    const ox = area.x + (area.w - pw) / 2, oy = area.y + (ph > area.h ? 0 : (area.h - ph) / 2) - camY;
    g.fillStyle = "#dfe5e2"; g.fillRect(0, 0, W, H);
    g.save(); g.beginPath(); g.rect(area.x, area.y, area.w, area.h); g.clip();
    const bmp = cache.get(pg.id);
    if (bmp) g.drawImage(bmp, ox, oy, pw, ph);
    else { g.fillStyle = "#fff"; g.fillRect(ox, oy, pw, ph); }
    cache.want(nextPageAfter(f?.step ?? 0, pg.id));
    const X = (x) => ox + x * s, Y = (y) => oy + y * s;
    // tramo del bucle
    if (P.mode === "loop" && prefs.range) {
      g.fillStyle = "rgba(230,140,20,.10)"; g.strokeStyle = "rgba(200,110,10,.55)"; g.lineWidth = Math.max(1, 1.2 * u);
      for (let k = a; k <= b && k < M.length; k++) {
        const q = M[k]; if (q.pageId !== pg.id) continue;
        g.fillRect(X(q.x0), Y(q.y), (q.x1 - q.x0) * s, q.h * s); g.strokeRect(X(q.x0), Y(q.y), (q.x1 - q.x0) * s, q.h * s);
      }
    }
    if (prep) { // entrada o preparación entre vueltas: el primer compás parpadea con cada clic
      g.fillStyle = `rgba(230,140,20,${0.22 + 0.16 * (prep.beatNo % 2)})`;
      g.fillRect(X(m.x0), Y(m.y), (m.x1 - m.x0) * s, m.h * s);
    } else if (f && f.kind === "meas") {
      if (P.cursor === "beat") {
        const n = Math.max(1, f.beats || 1), w = (m.x1 - m.x0) / n;
        g.save(); g.globalAlpha = 0.55; g.globalCompositeOperation = "multiply"; g.fillStyle = color;
        g.fillRect(X(m.x0 + w * clamp(f.beat, 0, n - 1)), Y(m.y), w * s, m.h * s); g.restore();
      } else {
        const x = X(m.x0 + (m.x1 - m.x0) * f.frac);
        g.strokeStyle = "#d62828"; g.lineCap = "round"; g.lineWidth = Math.max(2.5, 3.2 * u);
        g.beginPath(); g.moveTo(x, Y(m.y) - 4 * u); g.lineTo(x, Y(m.y + m.h) + 4 * u); g.stroke();
      }
    }
    g.restore();
    if (!headH) return;
    // ----- textos: título, tempo, pulsos, compás y acorde -----
    const ts = f?.ts || m.ts, { n: beatsN } = parseTs(ts);
    const pct = f?.pct ?? 100, rit = f && f.kind === "meas" ? (f.f0 + (f.f1 - f.f0) * f.frac) : 1;
    const bpmNow = Math.round((f?.bpm ?? m.bpm) * pct / 100 * rit);
    const info = [`♩ = ${bpmNow}`, ts, P.orig && Math.round(bpmNow / P.orig * 100) !== 100 ? `${Math.round(bpmNow / P.orig * 100)} % del original` : "",
      tr.has && (tr.k || tr.capo) ? (tr.capo ? `Cejilla ${tr.capo} (suena en ${tr.sounds})` : `Tono: ${tr.shown}`) : ""].filter(Boolean).join("  ·  ");
    let where;
    if (!f || f.kind === "wait") where = "Preparado";
    else if (f.kind === "count") where = "Entrada";
    else if (f.kind === "gap") where = `Vuelta ${f.loopNo}: prepárate`;
    else if (f.end) where = "Fin";
    else where = `Compás ${m.n}${P.mode === "loop" ? `  ·  Vuelta ${f.loopNo}` : ""}`;
    const beats = f && f.kind !== "wait" ? f.beats : beatsN, on = f && f.kind !== "wait" && !f.end ? f.beatNo : 0;
    const cs = f && f.kind === "meas" ? chordsOf(m) : [];
    let chord = "", next = "";
    if (cs.length) {
      const k = Math.min(cs.length - 1, Math.floor(clamp(f.frac, 0, 0.999) * cs.length));
      chord = cs[k];
      const nm = seq[f.step + 1] ? M[seq[f.step + 1].m] : null;
      next = cs[k + 1] || chordsOf(nm)[0] || "";
    }
    g.fillStyle = "#0c6654"; g.fillRect(0, 0, W, headH);
    if (footH) { g.fillStyle = "#0c6654"; g.fillRect(0, H - footH, W, footH); }
    g.textBaseline = "alphabetic"; g.textAlign = "left";
    const padX = 22 * u;
    const dots = (cx0, cy, r, gap) => {
      for (let i = 0; i < beats && i < 16; i++) {
        g.beginPath(); g.arc(cx0 + i * gap, cy, r, 0, Math.PI * 2);
        if (i < on) { g.fillStyle = i === 0 ? "#ffb44d" : "#ffe39a"; g.fill(); }
        else { g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 2 * u; g.stroke(); }
      }
    };
    if (vert) {
      g.fillStyle = "#fff"; g.font = font(34 * u, 700);
      g.fillText(fitText(g, piece.title || "", W - 2 * padX), padX, 46 * u);
      g.fillStyle = "rgba(255,255,255,.82)"; g.font = font(24 * u);
      g.fillText(fitText(g, info, W - 2 * padX), padX, 86 * u);
      const fy = H - footH;
      dots(padX + 13 * u, fy + 38 * u, 12 * u, 34 * u);
      g.fillStyle = "#fff"; g.font = font(25 * u, 600);
      g.fillText(where, padX, fy + 92 * u);
      if (chord) {
        g.textAlign = "right"; g.fillStyle = "#fff"; g.font = font(58 * u, 700);
        g.fillText(chord, W - padX, fy + 72 * u);
        if (next && next !== chord) { const cw = g.measureText(chord).width; g.font = font(26 * u); g.fillStyle = "rgba(255,255,255,.7)"; g.fillText(`→ ${next}  `, W - padX - cw, fy + 72 * u); }
        g.textAlign = "left";
      }
    } else {
      g.fillStyle = "#fff"; g.font = font(30 * u, 700);
      g.fillText(fitText(g, piece.title || "", W * 0.5), padX, 36 * u);
      g.fillStyle = "rgba(255,255,255,.82)"; g.font = font(21 * u);
      g.fillText(fitText(g, info, W * 0.5), padX, 68 * u);
      const r = 11 * u, gap = 30 * u, n = Math.min(beats, 16);
      dots(W - padX - r - (n - 1) * gap, 28 * u, r, gap);
      g.textAlign = "right"; g.fillStyle = "#fff"; g.font = font(21 * u, 600);
      g.fillText(where, W - padX, 68 * u);
      if (chord) {
        const cx = W * 0.64;
        g.textAlign = "center"; g.font = font(50 * u, 700); g.fillText(chord, cx, 60 * u);
        if (next && next !== chord) { g.font = font(22 * u); g.fillStyle = "rgba(255,255,255,.7)"; g.textAlign = "left"; g.fillText(`→ ${next}`, cx + g.measureText(chord).width / 2 + 40 * u, 60 * u); }
      }
      g.textAlign = "left";
    }
  };
}

/* ================= Micrófono ================= */
class Mic {
  constructor(ctx) { this.ctx = ctx; this.stream = null; this.src = null; this.split = null; this.gain = ctx.createGain(); this.an = ctx.createAnalyser(); this.an.fftSize = 1024; this.gain.connect(this.an); this.buf = new Float32Array(1024); this.peakHold = 0; }
  get on() { return Boolean(this.stream); }
  async open(deviceId, chan) {
    this.close();
    const base = { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: { ideal: 2 } };
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: deviceId ? { ...base, deviceId: { exact: deviceId } } : base });
    } catch (e) {
      if (!deviceId || e?.name === "NotAllowedError") throw e;
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: base }); // el elegido ya no está: el de siempre
    }
    this.src = this.ctx.createMediaStreamSource(this.stream);
    this.setChan(chan);
    return this.stream.getAudioTracks()[0]?.getSettings?.().deviceId || "";
  }
  setChan(chan) {
    if (!this.src) return;
    try { this.src.disconnect(); } catch { /* nada */ }
    if (this.split) { try { this.split.disconnect(); } catch { /* nada */ } this.split = null; }
    if (chan === "L" || chan === "R") {
      this.split = this.ctx.createChannelSplitter(2);
      this.src.connect(this.split);
      this.split.connect(this.gain, chan === "L" ? 0 : 1);
    } else this.src.connect(this.gain);
  }
  setGain(v) { this.gain.gain.value = v; }
  level() { // 0..1 en escala de dB, y si satura
    this.an.getFloatTimeDomainData(this.buf);
    let p = 0; for (let i = 0; i < this.buf.length; i++) { const v = Math.abs(this.buf[i]); if (v > p) p = v; }
    this.peakHold = Math.max(p, this.peakHold * 0.93);
    const db = 20 * Math.log10(Math.max(1e-5, this.peakHold));
    return { lvl: clamp((db + 60) / 60, 0, 1), clip: p >= 0.98 };
  }
  close() {
    this.stream?.getTracks().forEach(t => t.stop());
    try { this.src?.disconnect(); } catch { /* nada */ }
    this.stream = null; this.src = null;
  }
}
async function micList() {
  try { return (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "audioinput"); } catch { return []; }
}

/* ================= Medir el retraso del micrófono ================= */
// Suenan 4 clics de preparación y 8 de medida. Con auriculares das un golpe seco con cada clic;
// sin auriculares no hace falta: el micrófono oye el clic del altavoz. Se mide cuánto llega tarde
// lo grabado respecto al clic, y el vídeo retrasa el cursor y el clic esa misma cantidad.
const WORKLET_OK = new WeakSet();
async function measureLatency(ctx, mic, vol, onMsg) {
  if (!ctx.audioWorklet) throw new Error("Este navegador no permite medir el retraso. Ajústalo a mano.");
  if (!WORKLET_OK.has(ctx)) { await ctx.audioWorklet.addModule("js/micworklet.js"); WORKLET_OK.add(ctx); }
  const node = new AudioWorkletNode(ctx, "pt-capture");
  const mute = ctx.createGain(); mute.gain.value = 0;
  mic.gain.connect(node); node.connect(mute).connect(ctx.destination);
  const blocks = [];
  node.port.onmessage = (e) => blocks.push(e.data);
  const sr = ctx.sampleRate, beat = 60 / 90, t0 = ctx.currentTime + 1.0;
  const tick = new Player({ ctx });
  const times = [];
  for (let i = 0; i < 12; i++) { const t = t0 + i * beat; tick.click(t, i % 4 === 0 ? 2 : 0, vol); times.push(t); }
  for (let i = 0; i < 12; i++) {
    const wait = (times[i] - ctx.currentTime) * 1000;
    await new Promise(r => setTimeout(r, Math.max(0, wait)));
    onMsg(i < 4 ? `Preparación ${i + 1} de 4…` : `Golpe ${i - 3} de 8…`);
  }
  await new Promise(r => setTimeout(r, beat * 1000 + 700));
  node.port.onmessage = null;
  try { mic.gain.disconnect(node); } catch { /* nada */ }
  node.disconnect();
  if (!blocks.length) throw new Error("No ha llegado sonido del micrófono.");
  const f0 = blocks[0].f, total = blocks[blocks.length - 1].f + blocks[blocks.length - 1].d.length - f0;
  const x = new Float32Array(total);
  for (const b of blocks) x.set(b.d, b.f - f0);
  return analyzeOnsets(x, f0, sr, times);
}
// x: muestras desde el fotograma f0; times: hora de los 12 clics (4 de preparación y 8 de medida)
export function analyzeOnsets(x, f0, sr, times) {
  // ruido de fondo: antes del primer clic
  const qEnd = clamp(Math.round(times[0] * sr) - f0 - Math.round(0.05 * sr), 0, x.length);
  let peakN = 0; for (let i = 0; i < qEnd; i++) peakN = Math.max(peakN, Math.abs(x[i]));
  const thr = Math.max(0.02, peakN * 2.5);
  const offs = [];
  for (let i = 4; i < times.length; i++) {
    const fk = Math.round(times[i] * sr) - f0;
    const from = Math.max(0, fk - Math.round(0.12 * sr)), to = Math.min(x.length, fk + Math.round(0.55 * sr));
    for (let j = from; j < to; j++) if (Math.abs(x[j]) > thr) { offs.push((j - fk) / sr); break; }
  }
  if (offs.length < 5) throw new Error(peakN > 0.3 ? "Hay demasiado ruido. Prueba en un sitio más tranquilo." : "No he oído suficientes golpes. Sube el nivel del micrófono o golpea más fuerte.");
  offs.sort((p, q) => p - q);
  const med = offs[Math.floor(offs.length / 2)];
  const mad = offs.map(v => Math.abs(v - med)).sort((p, q) => p - q)[Math.floor(offs.length / 2)];
  return { ms: Math.round(clamp(med, 0, 0.8) * 1000), sure: mad < 0.03, n: offs.length };
}

/* ================= Entrada: ventana de grabación ================= */
// api: { piece(), changed(), plan() }
export async function openRecorder(api) {
  // El contexto de audio se crea ya, dentro del toque del usuario (si no, el móvil no deja que suene)
  let ctx;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { toast("Este navegador no permite audio para el vídeo."); return; }
  const mime = pickMime();
  if (!mime || !HTMLCanvasElement.prototype.captureStream) {
    ctx.close();
    await dialog({ title: "Grabar vídeo", body: el("p", { text: "Este navegador no puede grabar vídeo. Usa Chrome o Edge actualizados en el PC o Android, o Safari en el iPhone o el iPad." }) });
    return;
  }
  const plan = api.plan();
  if (!plan.M.length || !plan.seq.length) {
    ctx.close();
    toast(plan.M.length ? "Ese compás no suena en el orden de la pieza. Elige otro en la práctica." : "Para grabar hacen falta los compases: herramienta «Compases» (las filas de cajas de acordes ya cuentan).", 5000);
    return;
  }
  const prefs = await loadPrefs();
  try { setUserStyles((await getSettings()).userStyles || []); } catch { /* sin «Mis estilos» */ }
  const mic = new Mic(ctx);
  try {
    const go = await setupDialog({ api, ctx, mic, prefs, plan, mime });
    if (!go) return;
    savePrefs(prefs);
    const res = await record({ api, ctx, mic, prefs, plan: api.plan(), mime });
    if (res) await resultDialog({ api, ...res });
  } catch (e) {
    console.error(e);
    toast("No se pudo grabar: " + (e?.message || e), 6000);
  } finally {
    mic.close();
    keepAwake(false);
    ctx.close().catch(() => {});
  }
}

function whatOf(plan, loops) {
  const { M, a, b, P } = plan;
  if (P.mode === "loop") return { short: a === b ? `c${M[a].n}` : `c${M[a].n}-${M[b].n}`, long: `Bucle de los compases ${M[a].n} a ${M[b].n}${loops ? `, ${loops} ${loops === 1 ? "vuelta" : "vueltas"}` : ", hasta que pares"}` };
  const from = M[a].n > 1 ? ` desde el compás ${M[a].n}` : "";
  const r = P.rounds ?? 1, rt = r === 1 ? "" : r ? `, ${r} vueltas` : ", vueltas hasta que pares"; // 11.20
  return { short: (M[a].n > 1 ? `desde c${M[a].n}` : "") + (r > 1 ? `${M[a].n > 1 ? " " : ""}x${r}` : ""), long: (P.mode === "full" ? `La pieza${from} hasta el final, con repeticiones y saltos` : `La pieza${from} hasta el final, sin repeticiones`) + rt };
}

/* ---------- Antes de grabar ---------- */
function setupDialog({ api, ctx, mic, prefs, plan, mime }) {
  const { P } = plan;
  const radio = (name, value, label, checked, sub) => el("label", { class: "check vr-opt" }, el("input", { type: "radio", name, value, ...(checked ? { checked: true } : {}) }), " ", el("span", {}, el("b", { text: label }), sub ? el("small", { class: "muted", text: " " + sub }) : ""));
  const loopsIn = el("input", { type: "number", class: "vr-loops", min: 0, max: 99, value: prefs.loops, style: { width: "64px" } });
  const summary = el("p", { class: "vr-sum" });
  const showSum = () => {
    const w = whatOf(plan, P.mode === "loop" ? clamp(Math.round(Number(loopsIn.value) || 0), 0, 99) : 0);
    const back = P.back?.on && pieceHasBoxes(api.piece(), plan.M) ? ` · acompañamiento: ${resolveStyle(P.back, P.ts)?.name || ""}${P.back.click ? " con clic" : ""}` : "";
    summary.textContent = `${w.long} · ♩ = ${P.bpm}${P.orig && P.orig !== P.bpm ? ` (${Math.round(P.bpm / P.orig * 100)} % de la obra)` : ""} · ${P.ts} · entrada de ${P.countIn} ${P.countIn === 1 ? "compás" : "compases"}${back}.`;
  };
  showSum();
  const hasBoxes = plan.M.some(m => api.piece().pages.find(p => p.id === m.pageId)?.objs.some(o => o.id === m.rowId && o.t === "boxes"));
  const head = el("input", { type: "checkbox" }); head.checked = prefs.head;
  const chord = el("input", { type: "checkbox" }); chord.checked = prefs.chord;
  const range = el("input", { type: "checkbox" }); range.checked = prefs.range;
  const qSel = el("select", {}, el("option", { value: 540, text: "Ligera (540p, unos 6 MB por minuto)" }), el("option", { value: 720, text: "Normal (720p, unos 16 MB por minuto)" }), el("option", { value: 1080, text: "Alta (1080p, unos 31 MB por minuto)" }));
  qSel.value = String(prefs.q);
  const fmtBox = el("div", { class: "vr-opts" },
    radio("vr-fmt", "v", "Vertical", prefs.fmt === "v", "— para verlo en el móvil: la hoja entera"),
    radio("vr-fmt", "h", "Horizontal", prefs.fmt === "h", "— para el PC o YouTube: la hoja a lo ancho y la imagen sigue la línea que suena"));
  const sndBox = el("div", { class: "vr-opts" },
    radio("vr-snd", "clic", "Solo metrónomo", prefs.snd === "clic", "— sin micrófono: para que los compañeros practiquen"),
    radio("vr-snd", "auric", "Micrófono con auriculares", prefs.snd === "auric", "— lo mejor para escucharte: tú oyes el clic y el micrófono solo recoge la guitarra"),
    radio("vr-snd", "altavoz", "Micrófono sin auriculares", prefs.snd === "altavoz", "— el clic sale por el altavoz y el micrófono lo recoge junto con la guitarra"));
  // micrófono
  const micSel = el("select", { style: { maxWidth: "100%" } });
  const chanSel = el("select", {}, el("option", { value: "both", text: "Normal" }), el("option", { value: "L", text: "Solo la entrada 1 (izquierda)" }), el("option", { value: "R", text: "Solo la entrada 2 (derecha)" }));
  chanSel.value = prefs.chan;
  const gainIn = el("input", { type: "range", min: 0, max: 4, step: 0.05, value: prefs.micGain, style: { width: "150px" } });
  const meter = el("div", { class: "vr-meter" }, el("i"));
  const micState = el("span", { class: "muted small" });
  const latIn = el("input", { type: "number", min: 0, max: 800, step: 5, style: { width: "74px" } });
  const latBtn = el("button", { class: "btn small", type: "button", text: "Medir…" });
  const latMsg = el("div", { class: "small vr-latmsg" });
  const clickRec = el("input", { type: "checkbox" }); clickRec.checked = prefs.clickRec;
  const clickRecRow = el("label", { class: "check f3-field" }, clickRec, P.back?.on ? " Que el clic y el acompañamiento se oigan también en el vídeo" : " Que el clic se oiga también en el vídeo");
  const recVol = el("input", { type: "range", min: 0.05, max: 1, step: 0.05, value: prefs.recVol, style: { width: "130px" } });
  const recVolRow = el("label", { class: "f3-field vr-inline" }, "Volumen del clic en el vídeo ", recVol, P.back?.on ? el("small", { class: "muted", text: "(el acompañamiento va con los volúmenes del panel de práctica)" }) : "");
  const micBox = el("fieldset", { class: "vr-mic" }, el("legend", { text: "Micrófono" }),
    el("div", { class: "vr-inline" }, micSel, micState),
    el("div", { class: "vr-inline" }, el("span", { text: "Nivel" }), gainIn, meter),
    el("p", { class: "muted small", text: "Toca algo fuerte: la barra debe llegar cerca del final sin ponerse roja. El filtro de ruido y de eco del navegador va apagado (estropea el sonido de la guitarra)." }),
    el("label", { class: "f3-field vr-inline" }, "Entrada ", chanSel),
    el("p", { class: "muted small", text: "Para una interfaz de audio con la guitarra eléctrica: si en el vídeo se oye solo por un lado, elige la entrada donde está enchufada." }),
    el("div", { class: "vr-inline" }, el("span", { text: "Retraso del micrófono" }), latIn, el("span", { text: "ms" }), latBtn),
    latMsg,
    el("p", { class: "muted small", text: "Lo que grabas llega un poco tarde al micrófono (más con auriculares Bluetooth). La app lo mide y retrasa el cursor y el clic del vídeo lo mismo, para que tu guitarra cuadre con ellos. Mídelo una vez con cada forma de grabar (con y sin auriculares)." }));
  const mimeMsg = el("p", { class: "small " + (okForWhatsApp(mime) ? "muted" : "vr-warn"),
    text: okForWhatsApp(mime) ? "Se guardará en MP4, que vale para WhatsApp y YouTube."
      : extOf(mime) === "mp4" ? "Este navegador guarda el vídeo en MP4 con el sonido en formato Opus. YouTube lo acepta; con WhatsApp no es seguro en todos los móviles: pruébalo una vez. Si no deja enviarlo o no se oye, graba desde Chrome o Edge en Windows, o desde Safari en el iPhone o el iPad."
      : "Este navegador guarda el vídeo en WebM. YouTube lo acepta, pero WhatsApp no. Para WhatsApp, graba con Chrome o Edge actualizados, o con Safari." });
  const takesBox = takesList(api);
  const body = el("div", { class: "f3-form vr-setup" },
    el("div", {}, el("b", { text: "Se grabará: " }), summary,
      el("p", { class: "muted small", text: "Lo que se toca, el tempo y la entrada se eligen en el panel de práctica, como siempre." })),
    ...(P.mode === "loop" ? [el("label", { class: "f3-field vr-inline" }, "Vueltas del bucle ", loopsIn, el("small", { class: "muted", text: "0 = hasta que pulses Parar" }))] : []),
    el("fieldset", {}, el("legend", { text: "Imagen" }), fmtBox,
      el("label", { class: "f3-field vr-inline" }, "Calidad ", qSel),
      el("label", { class: "check f3-field" }, head, " Título, tempo, pulsos y número de compás"),
      ...(hasBoxes ? [el("label", { class: "check f3-field" }, chord, " El acorde que suena, en grande (cajas de acordes)")] : []),
      ...(P.mode === "loop" ? [el("label", { class: "check f3-field" }, range, " Resaltar los compases del bucle")] : [])),
    el("fieldset", {}, el("legend", { text: "Sonido" }), sndBox, clickRecRow, recVolRow),
    micBox, mimeMsg, takesBox);

  // ---- vida del formulario ----
  let alive = true, raf = 0;
  const sndNow = () => body.querySelector('input[name="vr-snd"]:checked')?.value || "clic";
  const fmtNow = () => body.querySelector('input[name="vr-fmt"]:checked')?.value || "v";
  const syncPrefs = () => {
    Object.assign(prefs, { fmt: fmtNow(), q: [540, 720, 1080].includes(Number(qSel.value)) ? Number(qSel.value) : 720, head: head.checked, chord: chord.checked, range: range.checked, snd: sndNow(),
      clickRec: clickRec.checked, recVol: clamp(Number(recVol.value) || 0.6, 0.05, 1), chan: chanSel.value, micGain: clamp(Number(gainIn.value) || 1, 0, 4),
      loops: clamp(Math.round(Number(loopsIn.value) || 0), 0, 99) });
  };
  // el retraso es de cada forma de grabar: solo se apunta cuando lo escribes o lo mides
  latIn.addEventListener("input", () => { const s = sndNow(); if (s !== "clic") prefs.lat[s] = clamp(Math.round(Number(latIn.value) || 0), 0, 800); });
  const fillMics = async () => {
    const list = await micList();
    micSel.innerHTML = "";
    list.forEach((d, i) => micSel.append(el("option", { value: d.deviceId, text: d.label || `Micrófono ${i + 1}` })));
    if (!list.length) micSel.append(el("option", { value: "", text: "Micrófono del equipo" }));
    if (prefs.micId && list.some(d => d.deviceId === prefs.micId)) micSel.value = prefs.micId;
  };
  const openMic = async () => {
    micState.textContent = "Abriendo el micrófono…";
    try {
      const id = await mic.open(prefs.micId, prefs.chan);
      if (id) prefs.micId = id;
      mic.setGain(prefs.micGain);
      await fillMics();
      micState.textContent = "";
    } catch (e) {
      micState.textContent = e?.name === "NotAllowedError" ? "⚠ Sin permiso para el micrófono: permítelo en el candado de la barra de direcciones (o en Ajustes del móvil) y vuelve a elegirlo." : "⚠ No se pudo abrir el micrófono: " + (e?.message || e);
    }
  };
  const showSnd = () => {
    const s = sndNow();
    micBox.hidden = s === "clic";
    clickRecRow.hidden = s !== "auric";
    recVolRow.hidden = s === "altavoz" || (s === "auric" && !clickRec.checked);
    if (s !== "clic") {
      latIn.value = prefs.lat[s] || 0;
      latMsg.textContent = prefs.lat[s] ? "" : "Aún sin medir con esta forma de grabar: pulsa «Medir…» (tarda unos 10 segundos).";
      if (!mic.on) openMic();
    } else if (mic.on) mic.close();
  };
  const meterLoop = () => {
    if (!alive) return;
    if (mic.on) { const { lvl, clip } = mic.level(); const bar = meter.firstChild; bar.style.width = `${Math.round(lvl * 100)}%`; bar.classList.toggle("clip", clip); }
    raf = requestAnimationFrame(meterLoop);
  };
  body.addEventListener("change", (e) => {
    ctx.resume?.();
    const prevSnd = prefs.snd;
    if (e.target === latIn) return;
    syncPrefs();
    if (e.target === micSel) { prefs.micId = micSel.value; openMic(); }
    if (e.target === chanSel) mic.setChan(prefs.chan);
    if (e.target.name === "vr-snd" && prevSnd !== prefs.snd) showSnd();
    if (e.target === clickRec) showSnd();
    showSum();
  });
  body.addEventListener("input", (e) => { if (e.target === gainIn) mic.setGain(Number(gainIn.value) || 0); if (e.target === loopsIn) showSum(); });
  latBtn.onclick = async () => {
    ctx.resume?.();
    if (!mic.on) { await openMic(); if (!mic.on) return; }
    latBtn.disabled = true;
    const s = sndNow();
    latMsg.className = "small vr-latmsg";
    latMsg.textContent = s === "auric" ? "Con los auriculares puestos: da un golpe seco en la guitarra (o una cuerda apagada) con cada clic. Primero suenan 4 de preparación." : "Quédate en silencio: el micrófono va a oír los clics del altavoz.";
    await new Promise(r => setTimeout(r, 1500));
    try {
      const r = await measureLatency(ctx, mic, Math.max(0.5, P.vol), (msg) => { latMsg.textContent = msg; });
      latIn.value = r.ms; prefs.lat[s] = r.ms; syncPrefs(); savePrefs(prefs);
      latMsg.textContent = `Retraso medido: ${r.ms} ms (${r.n} de 8 golpes).` + (r.sure ? " Guardado para este equipo." : " Los golpes han salido algo desiguales: si puedes, repítelo.");
    } catch (e) {
      latMsg.className = "small vr-latmsg vr-warn";
      latMsg.textContent = e?.message || String(e);
    } finally { latBtn.disabled = false; }
  };
  return dialog({
    title: "⏺ Grabar vídeo", help: "video", body, wide: true,
    onOpen: () => { showSnd(); meterLoop(); },
    buttons: [{ label: "Cancelar", value: false }, { label: "⏺ Empezar a grabar", primary: true, value: () => { ctx.resume?.(); syncPrefs(); return true; } }],
  }).then(v => { alive = false; cancelAnimationFrame(raf); return v; });
}

/* ---------- Mis tomas ---------- */
function takesList(api) {
  const piece = api.piece();
  const box = el("details", { class: "vr-takes" });
  const draw = () => {
    const T = sanitizeTakes(piece.takes);
    box.innerHTML = "";
    box.append(el("summary", { text: `Mis tomas de esta pieza (${T.length})` }));
    if (!T.length) { box.append(el("p", { class: "muted small", text: "Aquí se apunta cada vídeo que grabas (fecha, tempo, duración y una nota tuya), para ver cómo mejoras. El vídeo no se guarda en la app: va a tu galería o a Descargas." })); return; }
    const list = el("div", { class: "vr-tlist" });
    [...T].reverse().forEach((t) => {
      const idx = T.indexOf(t);
      const row = el("div", { class: "vr-take" },
        el("div", {}, el("b", { text: new Date(t.at).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" }) }),
          ` · ♩ ${t.bpm}${t.pct ? ` (${t.pct} %)` : ""} · ${fmtDur(t.dur)} · ${SND_ICON[t.snd]} ${t.what || ""}`,
          t.note ? el("div", { class: "small", text: t.note }) : ""),
        el("span", { class: "vr-tbtns" },
          el("button", { class: "btn small", type: "button", text: "✎", title: "Escribir una nota", onclick: async () => {
            const ta = el("textarea", { rows: 3, class: "full", value: t.note, style: { width: "100%" } });
            ta.value = t.note;
            const v = await dialog({ title: "Nota de la toma", body: ta, buttons: [{ label: "Cancelar", value: null }, { label: "Guardar", primary: true, value: () => ta.value }] });
            if (v == null) return;
            T[idx].note = v.slice(0, 500); piece.takes = T; api.changed(); draw(); box.open = true;
          } }),
          el("button", { class: "btn small danger", type: "button", text: "✕", title: "Quitar de la lista", onclick: async () => {
            if (!(await confirmDialog("Quitar la toma", "¿Quitar esta toma de la lista? (el vídeo, si lo guardaste, sigue en tu galería o en Descargas)", "Quitar", true))) return;
            T.splice(idx, 1); piece.takes = T; api.changed(); draw(); box.open = true;
          } })));
      list.append(row);
    });
    box.append(list);
  };
  draw();
  return box;
}

/* ---------- Grabando ---------- */
function record({ api, ctx, mic, prefs, plan, mime }) {
  return new Promise((resolve, reject) => {
    (async () => {
      const piece = api.view?.() || api.piece(); // 11.3: con el tono que se está viendo
      const soundPiece = api.sound?.() || piece;
      const tr = api.tr?.() || {};
      const L = layoutFor(prefs);
      const useMic = prefs.snd !== "clic" && mic.on;
      if (prefs.snd !== "clic" && !mic.on) toast("El micrófono no está abierto: se graba solo el metrónomo.", 5000);
      const D = useMic ? (prefs.lat[prefs.snd] || 0) / 1000 : 0;
      const clickInVideo = prefs.snd === "clic" || (prefs.snd === "auric" && prefs.clickRec);
      const loops = plan.P.mode === "loop" ? prefs.loops : (plan.P.rounds ?? 1); // 11.20: vueltas a la pieza
      const what = whatOf(plan, loops);
      await ctx.resume?.();

      // 1) hojas al tamaño del vídeo
      const ids = [...new Set(plan.seq.map(e => plan.M[e.m].pageId))];
      const cache = new PageCache(piece, L.scaleOf);
      const prepMsg = el("div", { class: "vr-prep", text: "Preparando las hojas…" });
      document.body.append(prepMsg);
      try {
        await cache.prepare(ids, (n, t) => { prepMsg.textContent = `Preparando las hojas ${n} de ${t}…`; });
        await cache.want(ids[0]); if (ids[1]) await cache.want(ids[1]);
      } finally { prepMsg.remove(); }

      // 2) lienzos: el que se graba y, si hay retraso, otro en vivo para seguirlo tú
      const recCanvas = el("canvas", { class: "vr-canvas" }); recCanvas.width = L.W; recCanvas.height = L.H;
      const viewCanvas = D > 0 ? el("canvas", { class: "vr-canvas" }) : recCanvas;
      if (D > 0) { viewCanvas.width = L.W; viewCanvas.height = L.H; recCanvas.className = "vr-pip"; }
      const gRec = recCanvas.getContext("2d"), gView = viewCanvas.getContext("2d");
      const draw = makeRenderer({ piece, plan, prefs, L, cache, tr });
      const camRec = {}, camView = {};

      // 3) sonido: clics al altavoz o auriculares y, si toca, al vídeo; micrófono solo al vídeo
      const dest = ctx.createMediaStreamDestination();
      const bus = ctx.createGain(); bus.connect(ctx.destination);
      const backBus = ctx.createGain(); backBus.connect(ctx.destination); // acompañamiento (fase 11)
      let recClick = null, delay = null;
      if (clickInVideo) {
        recClick = ctx.createGain(); recClick.gain.value = clamp(prefs.recVol / Math.max(0.05, plan.P.vol), 0, 6);
        delay = ctx.createDelay(1.5); delay.delayTime.value = D;
        bus.connect(recClick).connect(delay);
        backBus.connect(delay);
        delay.connect(dest);
      }
      if (useMic) mic.gain.connect(dest);

      // 4) grabadora
      const vStream = recCanvas.captureStream(30);
      const stream = new MediaStream([...vStream.getVideoTracks(), ...dest.stream.getAudioTracks()]);
      const vbps = prefs.q === 1080 ? 4_000_000 : prefs.q === 540 ? 750_000 : 2_000_000; // la partitura casi no se mueve: con poco basta
      const abps = prefs.q === 540 ? 64_000 : 128_000;
      let rec;
      try { rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: vbps, audioBitsPerSecond: abps }); }
      catch { rec = new MediaRecorder(stream, { mimeType: mime }); }
      const chunks = [];
      rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };

      // 5) pantalla de grabación
      const timeLbl = el("span", { class: "vr-time", text: "0:00" });
      const stateLbl = el("span", { class: "vr-state", text: "Preparado" });
      const meter = el("div", { class: "vr-meter" }, el("i"));
      const stopBtn = el("button", { class: "btn danger", type: "button", text: "■ Parar" });
      const overlay = el("div", { class: "vr-overlay" },
        el("div", { class: "vr-bar" }, el("span", { class: "vr-dot", text: "● REC" }), timeLbl, stateLbl, useMic ? meter : "", stopBtn),
        el("div", { class: "vr-stage" }, viewCanvas, ...(D > 0 ? [el("div", { class: "vr-pipwrap" }, recCanvas, el("small", { text: "Así queda en el vídeo" }))] : [])));
      document.body.append(overlay);
      keepAwake(true);

      // 6) música
      let tStop = Infinity, finishing = false, recStart = 0, hiddenWarn = false, ended = false;
      const player = new Player({ ctx, onEnd: () => { ended = true; tStop = Math.min(tStop, ctx.currentTime); } });
      const at = (tq) => {
        if (!player.segs) return { kind: "wait" };
        const f = player.stateAt(Math.min(tq, tStop));
        return ended && tq >= tStop && f.kind === "meas" ? { ...f, end: true } : f;
      };
      player.out = bus;
      if (plan.P.back?.on && pieceHasBoxes(piece, plan.M)) {
        const prep = await prepareBacking(ctx, plan.P.back, plan.P.ts);
        const bk = createBacking({ ctx, out: backBus, piece: soundPiece, M: plan.M, cfg: plan.P.back, ts: plan.P.ts, prep });
        if (bk.hasChords) player.backing = bk;
      }
      let last = performance.now();
      const frame = () => {
        if (finishing && rec.state === "inactive") return;
        const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
        const t = ctx.currentTime;
        const fRec = at(t - D);
        draw(gRec, camRec, fRec, dt);
        const fs = D > 0 ? at(t) : fRec;
        if (D > 0) draw(gView, camView, fs, dt);
        stateLbl.textContent = fs.kind === "meas" ? (fs.end ? "Fin" : `Compás ${plan.M[fs.m].n}${plan.P.mode === "loop" || loops !== 1 ? ` · vuelta ${fs.loopNo}${loops ? ` de ${loops}` : ""}` : ""}`) : fs.kind === "count" ? "Entrada" : fs.kind === "gap" ? `Prepárate para la vuelta ${fs.loopNo}` : "Preparado";
        if (recStart) timeLbl.textContent = fmtDur((now - recStart) / 1000);
        if (useMic) { const { lvl, clip } = mic.level(); meter.firstChild.style.width = `${Math.round(lvl * 100)}%`; meter.firstChild.classList.toggle("clip", clip); }
        // termina un poco después de la última nota (más el retraso, para que se grabe entera)
        if (!finishing && t > tStop + D + 1.2) finish();
        requestAnimationFrame(frame);
      };
      const onVis = () => { if (document.visibilityState === "hidden" && !hiddenWarn) { hiddenWarn = true; toast("Al salir de la app la imagen del vídeo se para. Quédate en esta pantalla mientras grabas.", 6000); } };
      document.addEventListener("visibilitychange", onVis);
      const onKey = (e) => { if (e.key === "Escape" || e.key === " ") { e.preventDefault(); e.stopPropagation(); stopNow(); } };
      document.addEventListener("keydown", onKey, true);
      const stopNow = () => {
        if (finishing) return;
        if (player.playing) { player.stop(true); tStop = Math.min(tStop, ctx.currentTime); }
        else if (tStop === Infinity) tStop = ctx.currentTime;
        stopBtn.disabled = true; stopBtn.textContent = "Guardando…";
      };
      stopBtn.onclick = stopNow;
      const finish = () => {
        finishing = true;
        stopBtn.disabled = true; stopBtn.textContent = "Guardando…";
        try { rec.requestData?.(); } catch { /* nada */ }
        rec.stop();
      };
      rec.onstop = () => {
        const dur = recStart ? (performance.now() - recStart) / 1000 : 0;
        document.removeEventListener("visibilitychange", onVis);
        document.removeEventListener("keydown", onKey, true);
        overlay.remove();
        keepAwake(false);
        vStream.getTracks().forEach(tr => tr.stop());
        try { player.backing?.dispose?.(); bus.disconnect(); backBus.disconnect(); recClick?.disconnect(); delay?.disconnect(); if (useMic) mic.gain.disconnect(dest); } catch { /* nada */ }
        cache.free();
        const blob = new Blob(chunks, { type: mime.split(";")[0] });
        if (!blob.size) { reject(new Error("el vídeo ha salido vacío")); return; }
        const bpm = Math.round(plan.P.bpm * (plan.P.ramp?.on && plan.P.mode === "loop" ? plan.P.ramp.start / 100 : 1));
        resolve({ blob, mime, dur, take: { at: Date.now(), bpm, pct: plan.P.orig ? Math.round(bpm / plan.P.orig * 100) : 0, dur: Math.round(dur), what: what.long.slice(0, 80), snd: useMic ? prefs.snd : "clic" },
          name: videoName(piece.title + (tr.has && tr.k ? ` (en ${tr.shown})` : "") + (tr.capo ? ` (cejilla ${tr.capo})` : ""), bpm, what.short) });
      };
      rec.onerror = (e) => { overlay.remove(); reject(e?.error || new Error("la grabadora ha fallado")); };

      draw(gRec, camRec, { kind: "wait" }, 0);
      if (D > 0) draw(gView, camView, { kind: "wait" }, 0);
      requestAnimationFrame(frame);
      rec.start(1000);
      recStart = performance.now();
      player.start({ measures: plan.M, seq: plan.seq, loop: plan.P.mode === "loop" || loops !== 1, maxLoops: loops, countIn: plan.P.countIn, gap: plan.P.gap, vol: plan.P.vol, ramp: plan.P.mode === "loop" ? plan.P.ramp : null, lead: 0.9, noClick: Boolean(player.backing) && !plan.P.back.click });
    })().catch(reject);
  });
}

/* ---------- Después de grabar ---------- */
async function resultDialog({ api, blob, mime, dur, take, name }) {
  const url = URL.createObjectURL(blob);
  const ext = extOf(mime);
  const video = el("video", { class: "vr-video", src: url, controls: true, playsinline: true });
  const nameIn = el("input", { type: "text", value: name, class: "full", style: { width: "100%" } });
  const noteIn = el("textarea", { rows: 2, placeholder: "Opcional: cómo te ha salido, qué mejorar…", style: { width: "100%" } });
  let kept = false;
  const fileName = () => `${cleanName(nameIn.value) || name}.${ext}`;
  const file = () => new File([blob], fileName(), { type: blob.type });
  const shareBtn = el("button", { class: "btn primary", type: "button", text: "📤 Compartir (WhatsApp, YouTube…)" });
  const dlBtn = el("button", { class: "btn", type: "button", text: "⬇ Guardar en el equipo" });
  let canShare = false;
  try { canShare = Boolean(navigator.canShare?.({ files: [file()] })); } catch { canShare = false; }
  if (!canShare) shareBtn.hidden = true;
  shareBtn.onclick = async () => {
    try { await navigator.share({ files: [file()], title: cleanName(nameIn.value) }); kept = true; }
    catch (e) { if (e?.name !== "AbortError") toast("No se pudo compartir: " + (e?.message || e)); }
  };
  dlBtn.onclick = () => { downloadBlob(blob, fileName()); kept = true; toast(`Guardado en Descargas: ${fileName()}`, 4000); };
  const body = el("div", { class: "f3-form" }, video,
    el("p", { class: "muted small", text: `${fmtDur(dur)} · ${fmtMB(blob.size)} · ${ext.toUpperCase()}${okForWhatsApp(mime) ? "" : ext === "mp4" ? " (sonido Opus)" : " (WhatsApp no acepta WebM)"}` }),
    el("label", { class: "f3-field" }, "Nombre del archivo", nameIn),
    el("div", { class: "vr-inline" }, shareBtn, dlBtn),
    el("p", { class: "muted small", text: canShare
      ? "Compartir abre el menú del sistema: WhatsApp (el grupo de la asociación), YouTube o la galería. Para YouTube, mejor como «Oculto»."
      : "Se guarda en Descargas. Desde ahí lo mandas por WhatsApp Web o lo subes a YouTube Studio (mejor como «Oculto»)." }),
    el("label", { class: "f3-field" }, "Nota de la toma (se apunta en «Mis tomas» de la pieza)", noteIn));
  try {
    for (;;) {
      const r = await dialog({ title: "Vídeo grabado", help: "video", body, wide: true,
        // en el móvil no se abre el teclado solo (taparía el vídeo)
        onOpen: () => { if (matchMedia("(pointer: coarse)").matches) setTimeout(() => document.activeElement?.blur?.(), 80); },
        buttons: [{ label: "Descartar", value: "drop", danger: true }, { label: "Hecho", primary: true, value: "done" }] });
      if (r === "done" || r === null) {
        if (!kept && !(await confirmDialog("Vídeo sin guardar", "Aún no has guardado ni compartido el vídeo. Si sales, el vídeo se pierde (la toma sí queda apuntada en la pieza).", "Salir sin guardar", true))) continue;
        const piece = api.piece();
        piece.takes = sanitizeTakes([...(piece.takes || []), { ...take, name: fileName(), note: noteIn.value }]);
        api.changed();
        toast("Toma apuntada en «Mis tomas».");
        return;
      }
      if (r === "drop") {
        if (!kept && !(await confirmDialog("Descartar el vídeo", "¿Tirar este vídeo sin guardarlo? No se apunta la toma.", "Descartar", true))) continue;
        return;
      }
    }
  } finally {
    video.pause?.(); video.removeAttribute("src"); video.load?.();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
