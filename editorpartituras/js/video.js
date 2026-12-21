// Fase 9: vídeo de la partitura con el cursor, el metrónomo y, si quieres, el micrófono.
// 11.26: también la melodía del pentagrama editable, solo audio (WAV para Audacity o comprimido) y metrónomo opcional.
// No se graba la pantalla: la app dibuja la hoja y el cursor en un lienzo propio y graba solo eso
// (sin menús, sin navegador y sin pedir permiso de grabar la pantalla).
// Se carga solo cuando se usa.
import { el, toast, clamp, dialog, confirmDialog, downloadBlob } from "./util.js";
import { dbGet, dbPut } from "./db.js";
import { Player, parseTs, pieceHasBoxes, pieceHasNotes, createNotesTrack } from "./practice.js";
import { createBacking, prepare as prepareBacking, resolveStyle, setUserStyles } from "./backing.js";
import { getSettings } from "./db.js";
import { pageCanvas } from "./thumbs.js";
import { CURSOR_COLORS, sanitizeTakes } from "./model.js";
import { BOX_KINDS } from "./music.js";

/* ================= Preferencias de este equipo (no van en las copias: el micrófono y el retraso son de cada aparato) ================= */
const PREF_KEY = "videoPrefs";
const DEF = {
  out: "video",      // 11.26: video · audio (solo el sonido)
  afmt: "wav",       // 11.26: wav (para Audacity) · comp (comprimido, para WhatsApp)
  metro: true,       // 11.26: metrónomo en la grabación (la entrada se graba siempre)
  fmt: "v",          // v = vertical (móvil, hoja entera) · h = horizontal (PC, YouTube; sigue la línea)
  q: 720,            // 360 (mínima), 540 (ligera), 720 o 1080
  qMel: 360,         // 11.26: calidad para piezas con pentagrama editable (la melodía: cuanto menos ocupe, mejor)
  head: true,        // título, tempo y pulsos
  chord: true,       // acorde que suena, en grande
  range: true,       // resaltar el tramo del bucle
  snd: "clic",       // clic · auric (micrófono con auriculares) · altavoz (micrófono sin auriculares)
  clickRec: true,    // (hasta la 11.25) con auriculares: el clic también en el vídeo; ahora es «metro»
  recVol: 0.6,       // volumen del clic en el vídeo
  micId: "", chan: "both", micGain: 1,
  lat: { auric: 0, altavoz: 0 }, // retraso medido, en ms
  loops: 3,          // vueltas del bucle (0 = hasta que pares)
};
async function loadPrefs() {
  try {
    const r = await dbGet("meta", PREF_KEY); const v = r?.value || {};
    const p = { ...DEF, ...v, lat: { ...DEF.lat, ...(v.lat || {}) } };
    if (v.metro === undefined && v.snd === "auric" && v.clickRec === false) p.metro = false; // se respeta lo que tenías
    return p;
  } catch { return { ...DEF, lat: { ...DEF.lat } }; }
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
// 11.26: solo audio comprimido (M4A con AAC si se puede: WhatsApp y Audacity lo abren)
const AMIMES = ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"];
export function pickAudioMime() {
  if (typeof MediaRecorder === "undefined") return "";
  return AMIMES.find(m => { try { return MediaRecorder.isTypeSupported(m); } catch { return false; } }) || "";
}
const extOf = (mime) => (mime === "audio/wav" ? "wav" : mime.startsWith("audio/mp4") ? "m4a" : mime.startsWith("audio/ogg") ? "ogg" : mime.startsWith("video/mp4") ? "mp4" : "webm");
const isAudioMime = (mime) => mime.startsWith("audio/");
const okForWhatsApp = (mime) => (mime.startsWith("video/mp4") && !/opus/.test(mime)) || (mime.startsWith("audio/mp4") && /mp4a/.test(mime));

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
const SND_TXT = { clic: "sin micrófono", auric: "micrófono con auriculares", altavoz: "micrófono sin auriculares" };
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
  const S = prefs.q === 1080 ? 1080 : prefs.q === 540 ? 540 : prefs.q === 360 ? 360 : 720; // 11.20: «Ligera» = 540p · 11.26: «Mínima» = 360p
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

/* ================= 11.26: audio WAV (para Audacity) ================= */
// Se recogen las muestras de la mezcla (en mono, 16 bits) mientras suena y al final se arma el archivo WAV.
// Audacity lo abre sin instalar nada y sin pérdida de calidad (unos 6 MB por minuto).
class WavCapture {
  constructor(ctx, src) { this.ctx = ctx; this.src = src; this.chunks = []; this.n = 0; this.on = false; }
  async start() {
    const ctx = this.ctx;
    if (!ctx.audioWorklet) throw new Error("Este navegador no puede grabar en WAV. Elige «Comprimido».");
    if (!WORKLET_OK.has(ctx)) { await ctx.audioWorklet.addModule("js/micworklet.js"); WORKLET_OK.add(ctx); }
    // mezcla a mono (el estéreo de la reverberación no hace falta para mezclar con tus pistas)
    this.mono = ctx.createGain(); this.mono.channelCount = 1; this.mono.channelCountMode = "explicit"; this.mono.channelInterpretation = "speakers";
    this.node = new AudioWorkletNode(ctx, "pt-capture");
    this.mute = ctx.createGain(); this.mute.gain.value = 0;
    this.src.connect(this.mono).connect(this.node).connect(this.mute).connect(ctx.destination);
    this.on = true;
    this.node.port.onmessage = (e) => {
      if (!this.on) return;
      const d = e.data.d, out = new Int16Array(d.length);
      for (let i = 0; i < d.length; i++) { const v = Math.max(-1, Math.min(1, d[i])); out[i] = v < 0 ? v * 0x8000 : v * 0x7fff; }
      this.chunks.push(out); this.n += out.length;
    };
  }
  get bytes() { return this.n * 2; }
  stop() {
    this.on = false;
    try { this.node.port.onmessage = null; this.src.disconnect(this.mono); this.mono.disconnect(); this.node.disconnect(); this.mute.disconnect(); } catch { /* nada */ }
    const sr = this.ctx.sampleRate, len = this.n * 2;
    const h = new DataView(new ArrayBuffer(44));
    const str = (o, t) => { for (let i = 0; i < t.length; i++) h.setUint8(o + i, t.charCodeAt(i)); };
    str(0, "RIFF"); h.setUint32(4, 36 + len, true); str(8, "WAVE"); str(12, "fmt "); h.setUint32(16, 16, true);
    h.setUint16(20, 1, true); h.setUint16(22, 1, true); h.setUint32(24, sr, true); h.setUint32(28, sr * 2, true);
    h.setUint16(32, 2, true); h.setUint16(34, 16, true); str(36, "data"); h.setUint32(40, len, true);
    const blob = new Blob([h.buffer, ...this.chunks], { type: "audio/wav" });
    this.chunks = [];
    return blob;
  }
}

/* ================= Entrada: ventana de grabación ================= */
// api: { piece(), changed(), plan() }
export async function openRecorder(api) {
  // El contexto de audio se crea ya, dentro del toque del usuario (si no, el móvil no deja que suene)
  let ctx;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { toast("Este navegador no permite audio para el vídeo."); return; }
  // 11.26: qué sabe grabar este navegador (vídeo, audio comprimido, WAV)
  const can = { video: Boolean(pickMime() && HTMLCanvasElement.prototype.captureStream), comp: Boolean(pickAudioMime()), wav: Boolean(ctx.audioWorklet) };
  if (!can.video && !can.comp && !can.wav) {
    ctx.close();
    await dialog({ title: "Grabar", body: el("p", { text: "Este navegador no puede grabar. Usa Chrome o Edge actualizados en el PC o Android, o Safari en el iPhone o el iPad." }) });
    return;
  }
  const plan = api.plan();
  if (!plan.M.length || !plan.seq.length) {
    ctx.close();
    toast(plan.M.length ? "Ese compás no suena en el orden de la pieza. Elige otro en la práctica." : "Para grabar hacen falta los compases: herramienta «Compases» (las filas de cajas de acordes ya cuentan).", 5000);
    return;
  }
  const prefs = await loadPrefs();
  const hasNotes = pieceHasNotes(plan.M); // 11.26: con pentagrama editable, la calidad se recuerda aparte (por defecto, la mínima)
  const qKey = hasNotes ? "qMel" : "q";
  if (!can.video) prefs.out = "audio";
  if (prefs.afmt === "wav" && !can.wav) prefs.afmt = "comp";
  if (prefs.afmt === "comp" && !can.comp) prefs.afmt = "wav";
  try { setUserStyles((await getSettings()).userStyles || []); } catch { /* sin «Mis estilos» */ }
  const mic = new Mic(ctx);
  try {
    const go = await setupDialog({ api, ctx, mic, prefs, plan, can, qKey, hasNotes });
    if (!go) return;
    savePrefs(prefs);
    const audio = prefs.out === "audio";
    const mime = audio ? (prefs.afmt === "wav" ? "audio/wav" : pickAudioMime()) : pickMime();
    const res = await record({ api, ctx, mic, prefs: { ...prefs, q: audio ? 720 : prefs[qKey] }, plan: api.plan(), mime });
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
const NT_TXT = { both: "las dos voces", 0: "solo la voz 1", 1: "solo la voz 2" };
function setupDialog({ api, ctx, mic, prefs, plan, can, qKey, hasNotes }) {
  const { P } = plan;
  const radio = (name, value, label, checked, sub, disabled) => el("label", { class: "check vr-opt" }, el("input", { type: "radio", name, value, ...(checked ? { checked: true } : {}), ...(disabled ? { disabled: true } : {}) }), " ", el("span", {}, el("b", { text: label }), sub ? el("small", { class: "muted", text: " " + sub }) : ""));
  const loopsIn = el("input", { type: "number", class: "vr-loops", min: 0, max: 99, value: prefs.loops, style: { width: "64px" } });
  const summary = el("p", { class: "vr-sum" });
  const ntOn = hasNotes && P.nt?.v !== "off";
  const showSum = () => {
    const w = whatOf(plan, P.mode === "loop" ? clamp(Math.round(Number(loopsIn.value) || 0), 0, 99) : 0);
    const back = P.back?.on && pieceHasBoxes(api.piece(), plan.M) ? ` · acompañamiento: ${resolveStyle(P.back, P.ts)?.name || ""}${P.back.click ? " con clic" : ""}` : "";
    const mel = hasNotes ? (ntOn ? ` · melodía del pentagrama: ${NT_TXT[P.nt.v]}` : " · el pentagrama no suena") : "";
    summary.textContent = `${w.long} · ♩ = ${P.bpm}${P.orig && P.orig !== P.bpm ? ` (${Math.round(P.bpm / P.orig * 100)} % de la obra)` : ""} · ${P.ts} · entrada de ${P.countIn} ${P.countIn === 1 ? "compás" : "compases"}${back}${mel}.`;
  };
  showSum();
  const hasBoxes = plan.M.some(m => api.piece().pages.find(p => p.id === m.pageId)?.objs.some(o => o.id === m.rowId && o.t === "boxes"));
  // 11.26: qué grabar
  const outBox = el("div", { class: "vr-opts" },
    radio("vr-out", "video", "Vídeo", prefs.out === "video", "— la partitura con el cursor y el sonido", !can.video),
    radio("vr-out", "audio", "Solo audio", prefs.out === "audio", "— para mezclarlo con otras pistas (Audacity) o mandarlo por WhatsApp"));
  const afmtSel = el("select", {},
    el("option", { value: "wav", text: "WAV — para Audacity, sin pérdida (unos 6 MB por minuto)", ...(can.wav ? {} : { disabled: true }) }),
    el("option", { value: "comp", text: "Comprimido — para WhatsApp (menos de 1 MB por minuto)", ...(can.comp ? {} : { disabled: true }) }));
  afmtSel.value = prefs.afmt;
  const afmtRow = el("label", { class: "f3-field vr-inline" }, "Formato del audio ", afmtSel);
  const head = el("input", { type: "checkbox" }); head.checked = prefs.head;
  const chord = el("input", { type: "checkbox" }); chord.checked = prefs.chord;
  const range = el("input", { type: "checkbox" }); range.checked = prefs.range;
  const qSel = el("select", {}, el("option", { value: 360, text: "Mínima (360p, unos 3 MB por minuto)" }), el("option", { value: 540, text: "Ligera (540p, unos 6 MB por minuto)" }), el("option", { value: 720, text: "Normal (720p, unos 16 MB por minuto)" }), el("option", { value: 1080, text: "Alta (1080p, unos 31 MB por minuto)" }));
  qSel.value = String(prefs[qKey]);
  const fmtBox = el("div", { class: "vr-opts" },
    radio("vr-fmt", "v", "Vertical", prefs.fmt === "v", "— para verlo en el móvil: la hoja entera"),
    radio("vr-fmt", "h", "Horizontal", prefs.fmt === "h", "— para el PC o YouTube: la hoja a lo ancho y la imagen sigue la línea que suena"));
  const sndBox = el("div", { class: "vr-opts" },
    radio("vr-snd", "clic", "Sin micrófono", prefs.snd === "clic", hasNotes ? "— lo que suena en la app: melodía, metrónomo y acompañamiento" : "— el metrónomo (y el acompañamiento): para que los compañeros practiquen"),
    radio("vr-snd", "auric", "Micrófono con auriculares", prefs.snd === "auric", "— lo mejor para escucharte: tú oyes la app por los auriculares y el micrófono solo recoge la guitarra"),
    radio("vr-snd", "altavoz", "Micrófono sin auriculares", prefs.snd === "altavoz", "— la app suena por el altavoz y el micrófono lo recoge junto con la guitarra"));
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
  // 11.26: metrónomo sí o no (la entrada suena siempre: marca dónde empieza y sirve para cuadrar pistas)
  const metro = el("input", { type: "checkbox" }); metro.checked = prefs.metro;
  const metroNote = el("small", { class: "muted" });
  const metroRow = el("label", { class: "check f3-field" }, metro, el("span", {}, el("b", { text: " ♩ Metrónomo en la grabación " }), metroNote));
  const recVol = el("input", { type: "range", min: 0.05, max: 1, step: 0.05, value: prefs.recVol, style: { width: "130px" } });
  const recVolRow = el("label", { class: "f3-field vr-inline" }, "Volumen del clic en la grabación ", recVol, (P.back?.on || hasNotes) ? el("small", { class: "muted", text: "(la melodía y el acompañamiento van con los volúmenes del panel de práctica)" }) : "");
  const micBox = el("fieldset", { class: "vr-mic" }, el("legend", { text: "Micrófono" }),
    el("div", { class: "vr-inline" }, micSel, micState),
    el("div", { class: "vr-inline" }, el("span", { text: "Nivel" }), gainIn, meter),
    el("p", { class: "muted small", text: "Toca algo fuerte: la barra debe llegar cerca del final sin ponerse roja. El filtro de ruido y de eco del navegador va apagado (estropea el sonido de la guitarra)." }),
    el("label", { class: "f3-field vr-inline" }, "Entrada ", chanSel),
    el("p", { class: "muted small", text: "Para una interfaz de audio con la guitarra eléctrica: si en el vídeo se oye solo por un lado, elige la entrada donde está enchufada." }),
    el("div", { class: "vr-inline" }, el("span", { text: "Retraso del micrófono" }), latIn, el("span", { text: "ms" }), latBtn),
    latMsg,
    el("p", { class: "muted small", text: "Lo que grabas llega un poco tarde al micrófono (más con auriculares Bluetooth). La app lo mide y retrasa el cursor y el clic del vídeo lo mismo, para que tu guitarra cuadre con ellos. Mídelo una vez con cada forma de grabar (con y sin auriculares)." }));
  const mimeMsg = el("p", { class: "small" });
  const showMime = () => {
    let ok = true, txt;
    if (prefs.out === "audio") {
      if (prefs.afmt === "wav") txt = "Se guardará en WAV: Audacity lo abre directamente. Para WhatsApp mejor «Comprimido» (el WAV ocupa mucho).";
      else { const am = pickAudioMime(); ok = okForWhatsApp(am); txt = ok ? "Se guardará en M4A: vale para WhatsApp y Audacity lo abre." : `Este navegador guarda el audio en ${extOf(am).toUpperCase()}. WhatsApp puede mandarlo como documento; para Audacity, mejor WAV.`; }
    } else {
      const mime = pickMime(); ok = okForWhatsApp(mime);
      txt = ok ? "Se guardará en MP4, que vale para WhatsApp y YouTube."
        : extOf(mime) === "mp4" ? "Este navegador guarda el vídeo en MP4 con el sonido en formato Opus. YouTube lo acepta; con WhatsApp no es seguro en todos los móviles: pruébalo una vez. Si no deja enviarlo o no se oye, graba desde Chrome o Edge en Windows, o desde Safari en el iPhone o el iPad."
        : "Este navegador guarda el vídeo en WebM. YouTube lo acepta, pero WhatsApp no. Para WhatsApp, graba con Chrome o Edge actualizados, o con Safari.";
    }
    mimeMsg.className = "small " + (ok ? "muted" : "vr-warn"); mimeMsg.textContent = txt;
  };
  const takesBox = takesList(api);
  const imgBox = el("fieldset", {}, el("legend", { text: "Imagen" }), fmtBox,
    el("label", { class: "f3-field vr-inline" }, "Calidad ", qSel),
    el("label", { class: "check f3-field" }, head, " Título, tempo, pulsos y número de compás"),
    ...(hasBoxes ? [el("label", { class: "check f3-field" }, chord, " El acorde que suena, en grande (cajas de acordes)")] : []),
    ...(P.mode === "loop" ? [el("label", { class: "check f3-field" }, range, " Resaltar los compases del bucle")] : []));
  const body = el("div", { class: "f3-form vr-setup" },
    el("div", {}, el("b", { text: "Se grabará: " }), summary,
      el("p", { class: "muted small", text: hasNotes ? "Lo que se toca, el tempo, la entrada y qué voces suenan se eligen en el panel de práctica, como siempre." : "Lo que se toca, el tempo y la entrada se eligen en el panel de práctica, como siempre." })),
    ...(P.mode === "loop" ? [el("label", { class: "f3-field vr-inline" }, "Vueltas del bucle ", loopsIn, el("small", { class: "muted", text: "0 = hasta que pulses Parar" }))] : []),
    el("fieldset", {}, el("legend", { text: "Qué grabar" }), outBox, afmtRow),
    imgBox,
    el("fieldset", {}, el("legend", { text: "Sonido" }), sndBox, metroRow, recVolRow),
    micBox, mimeMsg, takesBox);

  // ---- vida del formulario ----
  let alive = true, raf = 0;
  const sndNow = () => body.querySelector('input[name="vr-snd"]:checked')?.value || "clic";
  const fmtNow = () => body.querySelector('input[name="vr-fmt"]:checked')?.value || "v";
  const outNow = () => body.querySelector('input[name="vr-out"]:checked')?.value || "video";
  const syncPrefs = () => {
    Object.assign(prefs, { out: outNow(), afmt: afmtSel.value === "comp" ? "comp" : "wav", metro: metro.checked,
      fmt: fmtNow(), [qKey]: [360, 540, 720, 1080].includes(Number(qSel.value)) ? Number(qSel.value) : 540, head: head.checked, chord: chord.checked, range: range.checked, snd: sndNow(),
      clickRec: metro.checked, recVol: clamp(Number(recVol.value) || 0.6, 0.05, 1), chan: chanSel.value, micGain: clamp(Number(gainIn.value) || 1, 0, 4),
      loops: clamp(Math.round(Number(loopsIn.value) || 0), 0, 99) });
  };
  const showOut = () => {
    const audio = outNow() === "audio";
    imgBox.hidden = audio; afmtRow.hidden = !audio;
    okBtnLabel(audio);
    showMime();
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
    metroNote.textContent = s === "auric" ? "— si lo quitas, tú lo sigues oyendo por los auriculares, pero no se graba. La entrada sí se graba."
      : s === "altavoz" ? "— si lo quitas, no suena: tocas siguiendo la melodía o el acompañamiento. La entrada sí suena."
      : "— si lo quitas, se graba sin clic; solo suena la entrada, que marca dónde empieza (pon 0 compases de entrada en Opciones si no la quieres).";
    recVolRow.hidden = s === "altavoz" || !metro.checked;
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
    if (e.target === metro) showSnd();
    if (e.target.name === "vr-out" || e.target === afmtSel) showOut();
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
  function okBtnLabel(audio) {
    const b = body.closest(".modal-card")?.querySelector(".modal-footer .btn.primary");
    if (b) b.textContent = audio ? "⏺ Grabar el audio" : "⏺ Grabar el vídeo";
  }
  return dialog({
    title: "⏺ Grabar vídeo o audio", help: "video", body, wide: true,
    onOpen: () => { showSnd(); showOut(); meterLoop(); },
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
    if (!T.length) { box.append(el("p", { class: "muted small", text: "Aquí se apunta cada vídeo o audio que grabas (fecha, tempo, duración y una nota tuya), para ver cómo mejoras. El archivo no se guarda en la app: va a tu galería o a Descargas." })); return; }
    const list = el("div", { class: "vr-tlist" });
    [...T].reverse().forEach((t) => {
      const idx = T.indexOf(t);
      const row = el("div", { class: "vr-take" },
        el("div", {}, el("b", { text: new Date(t.at).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" }) }),
          ` · ${t.kind === "audio" ? "🔊 audio · " : ""}♩ ${t.bpm}${t.pct ? ` (${t.pct} %)` : ""} · ${fmtDur(t.dur)} · ${SND_ICON[t.snd]} ${t.what || ""}`,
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
      const audioOnly = isAudioMime(mime); // 11.26
      const L = layoutFor(prefs);
      const useMic = prefs.snd !== "clic" && mic.on;
      if (prefs.snd !== "clic" && !mic.on) toast("El micrófono no está abierto: se graba solo lo que suena en la app.", 5000);
      const D = useMic ? (prefs.lat[prefs.snd] || 0) / 1000 : 0;
      // 11.26: lo que suena en la app (entrada, clic, melodía y acompañamiento) entra directo en la grabación,
      // salvo sin auriculares (ahí lo recoge el micrófono del aire). El clic de los compases, solo con «Metrónomo».
      const direct = prefs.snd !== "altavoz";
      const metroRec = direct && prefs.metro;
      const metroSounds = prefs.metro || prefs.snd === "auric"; // con auriculares tú lo oyes aunque no se grabe
      const loops = plan.P.mode === "loop" ? prefs.loops : (plan.P.rounds ?? 1); // 11.20: vueltas a la pieza
      const what = whatOf(plan, loops);
      await ctx.resume?.();

      // 1) hojas al tamaño del vídeo (también en solo audio: la partitura se ve mientras grabas)
      const ids = [...new Set(plan.seq.map(e => plan.M[e.m].pageId))];
      const cache = new PageCache(piece, L.scaleOf);
      const prepMsg = el("div", { class: "vr-prep", text: "Preparando las hojas…" });
      document.body.append(prepMsg);
      try {
        await cache.prepare(ids, (n, t) => { prepMsg.textContent = `Preparando las hojas ${n} de ${t}…`; });
        await cache.want(ids[0]); if (ids[1]) await cache.want(ids[1]);
      } finally { prepMsg.remove(); }

      // 2) lienzos: el que se graba y, si hay retraso, otro en vivo para seguirlo tú (en solo audio, uno: el que sigues)
      const pip = D > 0 && !audioOnly;
      const recCanvas = el("canvas", { class: "vr-canvas" }); recCanvas.width = L.W; recCanvas.height = L.H;
      const viewCanvas = pip ? el("canvas", { class: "vr-canvas" }) : recCanvas;
      if (pip) { viewCanvas.width = L.W; viewCanvas.height = L.H; recCanvas.className = "vr-pip"; }
      const gRec = recCanvas.getContext("2d"), gView = viewCanvas.getContext("2d");
      const draw = makeRenderer({ piece, plan, prefs, L, cache, tr });
      const camRec = {}, camView = {};

      // 3) sonido: todo suena por el altavoz o los auriculares y, si toca, entra en la grabación (con el retraso del micrófono)
      const dest = ctx.createMediaStreamDestination();
      const mix = ctx.createGain(); mix.connect(dest);           // 11.26: lo que se graba
      const bus = ctx.createGain(); bus.connect(ctx.destination);       // clic de los compases
      const prepBus = ctx.createGain(); prepBus.connect(ctx.destination); // 11.26: clic de la entrada y de la pausa entre vueltas
      const backBus = ctx.createGain(); backBus.connect(ctx.destination); // acompañamiento (fase 11)
      const notesBus = ctx.createGain(); notesBus.connect(ctx.destination); // 11.26: melodía del pentagrama
      let recClick = null, delay = null;
      if (direct) {
        delay = ctx.createDelay(1.5); delay.delayTime.value = D;
        recClick = ctx.createGain(); recClick.gain.value = clamp(prefs.recVol / Math.max(0.05, plan.P.vol), 0, 6);
        recClick.connect(delay);
        prepBus.connect(recClick);
        if (metroRec) bus.connect(recClick);
        backBus.connect(delay); notesBus.connect(delay);
        delay.connect(mix);
      }
      if (useMic) mic.gain.connect(mix);

      // 4) grabadora: vídeo (lienzo + sonido), audio comprimido o WAV
      const vStream = audioOnly ? null : recCanvas.captureStream(30);
      let rec = null, wav = null;
      const chunks = [];
      if (mime === "audio/wav") {
        wav = new WavCapture(ctx, mix);
      } else {
        const stream = new MediaStream([...(vStream ? vStream.getVideoTracks() : []), ...dest.stream.getAudioTracks()]);
        const vbps = prefs.q === 1080 ? 4_000_000 : prefs.q === 540 ? 750_000 : prefs.q === 360 ? 380_000 : 2_000_000; // la partitura casi no se mueve: con poco basta
        const abps = audioOnly ? 96_000 : prefs.q <= 540 ? 64_000 : 128_000;
        try { rec = new MediaRecorder(stream, audioOnly ? { mimeType: mime, audioBitsPerSecond: abps } : { mimeType: mime, videoBitsPerSecond: vbps, audioBitsPerSecond: abps }); }
        catch { rec = new MediaRecorder(stream, { mimeType: mime }); }
        rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      }

      // 5) pantalla de grabación
      const timeLbl = el("span", { class: "vr-time", text: "0:00" });
      const stateLbl = el("span", { class: "vr-state", text: "Preparado" });
      const meter = el("div", { class: "vr-meter" }, el("i"));
      const stopBtn = el("button", { class: "btn danger", type: "button", text: "■ Parar" });
      const overlay = el("div", { class: "vr-overlay" },
        el("div", { class: "vr-bar" }, el("span", { class: "vr-dot", text: audioOnly ? "● REC audio" : "● REC" }), timeLbl, stateLbl, useMic ? meter : "", stopBtn),
        el("div", { class: "vr-stage" }, viewCanvas, ...(pip ? [el("div", { class: "vr-pipwrap" }, recCanvas, el("small", { text: "Así queda en el vídeo" }))] : [])));
      document.body.append(overlay);
      keepAwake(true);

      // 6) música
      let tStop = Infinity, finishing = false, recStart = 0, hiddenWarn = false, ended = false, done = false;
      const player = new Player({ ctx, onEnd: () => { ended = true; tStop = Math.min(tStop, ctx.currentTime); } });
      const at = (tq) => {
        if (!player.segs) return { kind: "wait" };
        const f = player.stateAt(Math.min(tq, tStop));
        return ended && tq >= tStop && f.kind === "meas" ? { ...f, end: true } : f;
      };
      player.out = bus; player.outPrep = prepBus;
      if (plan.P.back?.on && pieceHasBoxes(piece, plan.M)) {
        const prep = await prepareBacking(ctx, plan.P.back, plan.P.ts);
        const bk = createBacking({ ctx, out: backBus, piece: soundPiece, M: plan.M, cfg: plan.P.back, ts: plan.P.ts, prep });
        if (bk.hasChords) player.backing = bk;
      }
      // 11.26: la melodía del pentagrama editable, con las voces y el volumen del panel
      if (plan.P.nt?.v !== "off" && pieceHasNotes(plan.M)) {
        try { player.notesTrack = await createNotesTrack({ ctx, piece: api.piece(), M: plan.M, cfg: plan.P.nt, dest: notesBus }); }
        catch (e) { console.warn(e); toast("No se pudo preparar el sonido del pentagrama: se graba sin la melodía.", 5000); }
      }
      const cleanup = () => {
        document.removeEventListener("visibilitychange", onVis);
        document.removeEventListener("keydown", onKey, true);
        overlay.remove();
        keepAwake(false);
        vStream?.getTracks().forEach(t => t.stop());
        try { player.backing?.dispose?.(); player.notesTrack?.dispose?.(); bus.disconnect(); prepBus.disconnect(); backBus.disconnect(); notesBus.disconnect(); recClick?.disconnect(); delay?.disconnect(); if (useMic) mic.gain.disconnect(mix); mix.disconnect(); } catch { /* nada */ }
        cache.free();
      };
      const result = (blob) => {
        const dur = recStart ? (performance.now() - recStart) / 1000 : 0;
        const bpm = Math.round(plan.P.bpm * (plan.P.ramp?.on && plan.P.mode === "loop" ? plan.P.ramp.start / 100 : 1));
        const extra = [hasMel ? "melodía" : "", !prefs.metro ? "sin clic" : ""].filter(Boolean).join(" ");
        resolve({ blob, mime, dur, take: { at: Date.now(), bpm, pct: plan.P.orig ? Math.round(bpm / plan.P.orig * 100) : 0, dur: Math.round(dur), what: (what.long + (hasMel ? " · melodía" : "") + (!prefs.metro ? " · sin clic" : "")).slice(0, 80), snd: useMic ? prefs.snd : "clic", ...(audioOnly ? { kind: "audio" } : {}) },
          name: videoName(piece.title + (tr.has && tr.k ? ` (en ${tr.shown})` : "") + (tr.capo ? ` (cejilla ${tr.capo})` : ""), bpm, [what.short, extra].filter(Boolean).join(" ")) });
      };
      const hasMel = Boolean(player.notesTrack);
      let last = performance.now();
      const frame = () => {
        if (done) return;
        const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
        const t = ctx.currentTime;
        const fs = at(t);
        if (audioOnly) draw(gView, camView, fs, dt);
        else {
          const fRec = at(t - D);
          draw(gRec, camRec, fRec, dt);
          if (pip) draw(gView, camView, fs, dt);
        }
        stateLbl.textContent = fs.kind === "meas" ? (fs.end ? "Fin" : `Compás ${plan.M[fs.m].n}${plan.P.mode === "loop" || loops !== 1 ? ` · vuelta ${fs.loopNo}${loops ? ` de ${loops}` : ""}` : ""}`) : fs.kind === "count" ? "Entrada" : fs.kind === "gap" ? `Prepárate para la vuelta ${fs.loopNo}` : "Preparado";
        if (recStart) timeLbl.textContent = fmtDur((now - recStart) / 1000) + (wav ? `  ·  ${fmtMB(wav.bytes)}` : "");
        if (useMic) { const { lvl, clip } = mic.level(); meter.firstChild.style.width = `${Math.round(lvl * 100)}%`; meter.firstChild.classList.toggle("clip", clip); }
        // termina un poco después de la última nota (más el retraso, para que se grabe entera)
        if (!finishing && t > tStop + D + 1.2) finish();
        requestAnimationFrame(frame);
      };
      const onVis = () => { if (document.visibilityState === "hidden" && !hiddenWarn) { hiddenWarn = true; toast(audioOnly ? "Quédate en esta pantalla mientras grabas: si sales, el móvil puede cortar el sonido." : "Al salir de la app la imagen del vídeo se para. Quédate en esta pantalla mientras grabas.", 6000); } };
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
        if (wav) {
          done = true;
          const blob = wav.stop();
          cleanup();
          if (blob.size <= 44) { reject(new Error("el audio ha salido vacío")); return; }
          result(blob);
          return;
        }
        try { rec.requestData?.(); } catch { /* nada */ }
        rec.stop();
      };
      if (rec) {
        rec.onstop = () => {
          done = true;
          cleanup();
          const blob = new Blob(chunks, { type: mime.split(";")[0] });
          if (!blob.size) { reject(new Error(audioOnly ? "el audio ha salido vacío" : "el vídeo ha salido vacío")); return; }
          result(blob);
        };
        rec.onerror = (e) => { done = true; cleanup(); reject(e?.error || new Error("la grabadora ha fallado")); };
      }

      draw(gView, camView, { kind: "wait" }, 0);
      if (pip) draw(gRec, camRec, { kind: "wait" }, 0);
      requestAnimationFrame(frame);
      if (wav) await wav.start(); else rec.start(1000);
      recStart = performance.now();
      player.start({ measures: plan.M, seq: plan.seq, loop: plan.P.mode === "loop" || loops !== 1, maxLoops: loops, countIn: plan.P.countIn, gap: plan.P.gap, vol: plan.P.vol, ramp: plan.P.mode === "loop" ? plan.P.ramp : null, lead: 0.9,
        noClick: (Boolean(player.backing) && !plan.P.back.click) || !metroSounds });
    })().catch(reject);
  });
}

/* ---------- Después de grabar ---------- */
async function resultDialog({ api, blob, mime, dur, take, name }) {
  const url = URL.createObjectURL(blob);
  const ext = extOf(mime);
  const audio = isAudioMime(mime); // 11.26
  const video = audio ? el("audio", { class: "vr-audio", src: url, controls: true }) : el("video", { class: "vr-video", src: url, controls: true, playsinline: true });
  const nameIn = el("input", { type: "text", value: name, class: "full", style: { width: "100%" } });
  const noteIn = el("textarea", { rows: 2, placeholder: "Opcional: cómo te ha salido, qué mejorar…", style: { width: "100%" } });
  let kept = false;
  const fileName = () => `${cleanName(nameIn.value) || name}.${ext}`;
  const file = () => new File([blob], fileName(), { type: blob.type });
  const shareBtn = el("button", { class: "btn primary", type: "button", text: audio ? "📤 Compartir (WhatsApp, Drive…)" : "📤 Compartir (WhatsApp, YouTube…)" });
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
    el("p", { class: "muted small", text: `${fmtDur(dur)} · ${fmtMB(blob.size)} · ${ext.toUpperCase()}${audio ? (ext === "wav" ? " (para Audacity: sin pérdida)" : "") : okForWhatsApp(mime) ? "" : ext === "mp4" ? " (sonido Opus)" : " (WhatsApp no acepta WebM)"}` }),
    el("label", { class: "f3-field" }, "Nombre del archivo", nameIn),
    el("div", { class: "vr-inline" }, shareBtn, dlBtn),
    el("p", { class: "muted small", text: audio
      ? (canShare ? "Compartir abre el menú del sistema: WhatsApp, Drive, Quick Share… Para llevarlo al portátil y abrirlo en Audacity, guárdalo en Drive o mándatelo a ti mismo." : "Se guarda en Descargas. Desde ahí lo abres en Audacity (Archivo → Importar… o arrastrándolo a la ventana) o lo mandas por WhatsApp Web.")
      : canShare
      ? "Compartir abre el menú del sistema: WhatsApp (el grupo de la asociación), YouTube o la galería. Para YouTube, mejor como «Oculto»."
      : "Se guarda en Descargas. Desde ahí lo mandas por WhatsApp Web o lo subes a YouTube Studio (mejor como «Oculto»)." }),
    el("label", { class: "f3-field" }, "Nota de la toma (se apunta en «Mis tomas» de la pieza)", noteIn));
  try {
    for (;;) {
      const r = await dialog({ title: audio ? "Audio grabado" : "Vídeo grabado", help: "video", body, wide: true,
        // en el móvil no se abre el teclado solo (taparía el vídeo)
        onOpen: () => { if (matchMedia("(pointer: coarse)").matches) setTimeout(() => document.activeElement?.blur?.(), 80); },
        buttons: [{ label: "Descartar", value: "drop", danger: true }, { label: "Hecho", primary: true, value: "done" }] });
      if (r === "done" || r === null) {
        if (!kept && !(await confirmDialog(audio ? "Audio sin guardar" : "Vídeo sin guardar", `Aún no has guardado ni compartido ${audio ? "el audio" : "el vídeo"}. Si sales, se pierde (la toma sí queda apuntada en la pieza).`, "Salir sin guardar", true))) continue;
        const piece = api.piece();
        piece.takes = sanitizeTakes([...(piece.takes || []), { ...take, name: fileName(), note: noteIn.value }]);
        api.changed();
        toast("Toma apuntada en «Mis tomas».");
        return;
      }
      if (r === "drop") {
        if (!kept && !(await confirmDialog(audio ? "Descartar el audio" : "Descartar el vídeo", `¿Tirar ${audio ? "este audio" : "este vídeo"} sin guardarlo? No se apunta la toma.`, "Descartar", true))) continue;
        return;
      }
    }
  } finally {
    video.pause?.(); video.removeAttribute("src"); video.load?.();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
