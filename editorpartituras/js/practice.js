// Fase 4: compases, metrónomo exacto, cursor y bucle de compases
import { openHelp } from "./helpzones.js";
import { el, svg, toast, clamp, promptDialog, confirmDialog } from "./util.js";
import { staffLayout } from "./vector.js";
import { notesBars, notesTimeline } from "./notes.js";
import { sanitizePractice, TS_RE, CURSOR_COLORS, presetPick } from "./model.js";
import { INSTRUMENTS } from "./styles.js";
import { getSettings } from "./db.js";
import { parseTs, playOrder, tempoPlan, compactOrder, boxesLayout, BOX_KINDS } from "./music.js";
export { parseTs };

/* ================= Compases de la pieza, en orden ================= */
export function rowXs(o) {
  if (o.t === "boxes") return boxesLayout(o).xs;
  return [o.x, ...o.cuts.map(f => o.x + f * o.w), o.x + o.w];
}
// Geometría de una fila de compases: una fila de «Compases» o una fila de cajas de acordes
export function rowGeo(o) {
  if (o.t === "boxes") { const L = boxesLayout(o); return { xs: L.xs, y: L.top, h: L.boxH }; }
  return { xs: rowXs(o), y: o.y, h: o.h };
}
// 11.20: un trozo de fila de cajas (recortado con «Zona» en versiones anteriores) no cuenta como compases
export const isMeasRow = (o) => o.t === "meas" || (o.t === "boxes" && o.meas !== false && !o.crop);

// Filas ordenadas: por hoja, luego de arriba abajo; filas a la misma altura, de izquierda a derecha
export function orderedRows(piece) {
  const rows = [];
  piece.pages.forEach((pg, pi) => pg.objs.forEach(o => { if (isMeasRow(o)) rows.push({ o, pageId: pg.id, pi, g: rowGeo(o) }); }));
  // 11.24: cada línea de un pentagrama editable cuenta como una fila de compases (salvo que ya tenga encima una fila de «Compases»)
  piece.pages.forEach((pg, pi) => pg.objs.forEach(o => {
    if (o.t !== "notes") return;
    const lines = notesBars(o);
    const covered = (L) => rows.some(r => r.pageId === pg.id && r.o.t !== "notes" && Math.abs((r.g.y + r.g.h / 2) - (L.top + L.bottom) / 2) < (L.bottom - L.top) / 2 + 4 && r.g.xs[0] < L.xs[L.xs.length - 1] && r.g.xs[r.g.xs.length - 1] > L.xs[0]);
    let mi0 = 0;
    for (const L of lines) {
      if (!covered(L)) rows.push({ o, pageId: pg.id, pi, g: { xs: L.xs, y: L.top - 4, h: L.bottom - L.top + 8 }, mi0 });
      mi0 += L.xs.length - 1;
    }
  }));
  rows.sort((a, b) => {
    if (a.pi !== b.pi) return a.pi - b.pi;
    const ov = Math.min(a.g.y + a.g.h, b.g.y + b.g.h) - Math.max(a.g.y, b.g.y);
    if (ov > 0.5 * Math.min(a.g.h, b.g.h)) return a.g.xs[0] - b.g.xs[0];
    return a.g.y - b.g.y;
  });
  return rows;
}
// Lista de compases con su compás (4/4…) y tempo efectivos
export function measureList(piece) {
  const P = sanitizePractice(piece.practice);
  const rows = orderedRows(piece);
  // Los cambios «desde aquí ♩ = …» son tempos de la obra. El «Tempo» del panel es el del principio
  // al que practicas, y los cambios se escalan en la misma proporción (a 60 una obra de 90 que pasa a 120 → 80).
  const first = rows.length ? rows[0].o.ch?.[0]?.bpm : 0;
  const W = P.orig || first || P.bpm, k = P.bpm / W;
  let ts = P.ts, wb = W;
  const out = [];
  for (const r of rows) {
    const { xs, y, h } = r.g;
    const base = r.mi0 || 0, isN = r.o.t === "notes";
    if (isN && base === 0) ts = r.o.ts; // el pentagrama empieza con su propio compás
    for (let i = 0; i < xs.length - 1; i++) {
      const c = r.o.ch?.[base + i];
      if (c?.ts) ts = c.ts;
      if (c?.bpm) wb = c.bpm;
      out.push({ n: out.length + 1, pageId: r.pageId, pi: r.pi, rowId: r.o.id, i: base + i, ...(isN ? { notes: 1 } : {}), x0: xs[i], x1: xs[i + 1], y, h, ts, bpm: wb * k, wbpm: wb, mk: c || null });
    }
  }
  return out;
}

/* ================= Proponer dónde están las barras de compás ================= */
// 1) si la línea es una pauta de la app, sus barras exactas; 2) si es PDF, busca líneas verticales en la imagen
export function detectBars(box, pg, canvas) {
  for (const st of pg.objs) { // fase 14: el pentagrama editable da sus barras exactas
    if (st.t !== "notes") continue;
    for (const L of notesBars(st)) {
      const ov = Math.min(L.bottom, box.y + box.h) - Math.max(L.top, box.y);
      if (ov < 0.5 * (L.bottom - L.top)) continue;
      const xs = L.xs.filter(x => x >= box.x - 25 && x <= box.x + box.w + 25);
      if (xs.length >= 2) return { xs, how: "pauta" };
    }
  }
  for (const st of pg.objs) {
    if (st.t !== "staff") continue;
    const L = staffLayout(st);
    for (const s of L.sys) {
      const top = (s.std || s.tab)[0], bot = s.bottom;
      const ov = Math.min(bot, box.y + box.h) - Math.max(top, box.y);
      if (ov < 0.5 * (bot - top)) continue;
      const xs = L.bars.filter(x => x >= box.x - 25 && x <= box.x + box.w + 25);
      if (xs.length >= 2) return { xs, how: "pauta" };
    }
  }
  if (!canvas || !canvas.width) return null;
  try {
    const k = canvas.width / pg.w;
    const X = Math.max(0, Math.floor(box.x * k)), Y = Math.max(0, Math.floor(box.y * k));
    const W = Math.min(canvas.width - X, Math.ceil(box.w * k)), H = Math.min(canvas.height - Y, Math.ceil(box.h * k));
    if (W < 20 || H < 10) return null;
    const d = canvas.getContext("2d").getImageData(X, Y, W, H).data;
    const run = new Array(W).fill(0);
    for (let x = 0; x < W; x++) {
      let cur = 0, best = 0;
      for (let y = 0; y < H; y++) {
        const i = (y * W + x) * 4, lum = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
        if (lum < 120) { cur++; if (cur > best) best = cur; } else cur = 0;
      }
      run[x] = best;
    }
    const max = Math.max(...run);
    if (max < H * 0.35) return null;
    const cand = [];
    for (let x = 0; x < W; x++) if (run[x] >= max * 0.9) {
      if (cand.length && x - cand[cand.length - 1].b <= 2) cand[cand.length - 1].b = x;
      else cand.push({ a: x, b: x });
    }
    const xs = cand.map(c => X / k + ((c.a + c.b) / 2) / k);
    if (xs.length < 2 || xs.length > 17) return null;
    return { xs, how: "partitura" };
  } catch { return null; }
}
// A partir del recuadro y de las barras encontradas: posición de la fila y separadores interiores
export function rowFromBox(box, found) {
  let x0 = box.x, x1 = box.x + box.w, inner = [];
  if (found?.xs?.length) {
    const xs = [...found.xs].sort((a, b) => a - b);
    if (Math.abs(xs[0] - x0) < 25 || (found.how === "pauta" && x0 < xs[0])) x0 = xs[0]; // en una pauta, la clave no es un compás
    if (Math.abs(xs[xs.length - 1] - x1) < 25) x1 = xs[xs.length - 1];
    inner = xs.filter(x => x > x0 + 6 && x < x1 - 6);
  }
  return { x: x0, w: Math.max(10, x1 - x0), inner };
}


/* ================= Metrónomo y reproductor ================= */
// Toca una secuencia de compases (seq: [{ m, f0, f1 }], en el orden real) con clics exactos del reloj de audio.
// f0/f1: factor de tempo al principio y al final del compás (rit. / accel.). Calderón: pulsos extra sin clic.
export class Player {
  // fase 9: ctx = contexto de audio compartido (vídeo con micrófono); out = nodo por el que salen los clics
  constructor({ onFrame, onEnd, ctx = null }) { this.onFrame = onFrame; this.onEnd = onEnd; this.ctx = ctx; this.out = null; this.playing = false; }
  ensureCtx() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  }
  click(t, level, vol, out = null) { // level: 2 = primera parte (acento), 1 = parte fuerte secundaria (6/8…), 0 = normal
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "square";
    o.frequency.value = level === 2 ? 1760 : level === 1 ? 1320 : 990;
    const peak = Math.max(0.0002, vol * (level === 2 ? 0.55 : level === 1 ? 0.38 : 0.28));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    o.connect(g).connect(out || this.out || ctx.destination);
    o.start(t); o.stop(t + 0.06);
  }
  // opts: { measures, seq, loop, countIn, gap, vol, ramp, maxLoops (0 = sin límite), lead (segundos antes del primer clic) }
  start(opts) {
    this.stop(true);
    const ctx = this.ensureCtx();
    this.backing?.reset?.();
    this.opts = opts;
    this.loopNo = 1;
    this.queue = [];             // trozos por sonar
    this.segs = [];              // trozos ya programados con la hora de cada pulso (para el cursor)
    this.beat = 0; this.cur = null;
    this.nextTime = ctx.currentTime + (opts.lead || 0.12);
    this.t0 = this.nextTime;
    this.pushPrep(opts.countIn, "count");
    this.pushSeq();
    this.playing = true;
    this.timer = setInterval(() => this.schedule(), 25);
    this.schedule();
    const frame = () => { if (!this.playing) return; this.draw(); this.raf = requestAnimationFrame(frame); };
    this.raf = requestAnimationFrame(frame);
  }
  pct() {
    const r = this.opts.ramp;
    if (!this.opts.loop || !r?.on) return 100;
    return Math.min(r.max, r.start + r.step * Math.floor((this.loopNo - 1) / r.every));
  }
  item(kind, e, step) {
    const mm = this.opts.measures[e.m], { n, d } = parseTs(mm.ts);
    const isM = kind === "meas";
    // fase 11.2: last = último compás de la pieza (final del acompañamiento); nx = compás que viene después (notas de paso del bajo)
    // 11.20: con «vueltas a la pieza», el final de verdad es el de la última vuelta
    const finalRound = !this.opts.loop || Boolean(this.opts.maxLoops && this.loopNo >= this.opts.maxLoops);
    const seq = this.opts.seq, nxE = seq[step + 1] || (this.opts.loop && !finalRound ? seq[0] : null);
    return { kind, m: e.m, step, last: isM && finalRound && step === seq.length - 1, nx: nxE ? nxE.m : null,
      beats: n, extra: isM ? (mm.mk?.ferm || 0) : 0, ts: mm.ts, bpm: mm.bpm, d,
      f0: isM ? (e.f0 ?? 1) : 1, f1: isM ? (e.f1 ?? 1) : 1, loopNo: this.loopNo, pct: this.pct() };
  }
  pushPrep(bars, kind) { for (let i = 0; i < bars; i++) this.queue.push(this.item(kind, this.opts.seq[0], -1)); }
  pushSeq() { this.opts.seq.forEach((e, j) => this.queue.push(this.item("meas", e, j))); }
  schedule() {
    const ctx = this.ctx;
    while (this.playing && this.nextTime < ctx.currentTime + 0.15) {
      if (!this.cur) {
        if (!this.queue.length) {
          if (!this.opts.loop || (this.opts.maxLoops && this.loopNo >= this.opts.maxLoops)) { // fin de la pieza (o de las vueltas pedidas)
            this.endAt = this.nextTime;
            clearInterval(this.timer); this.timer = null;
            return;
          }
          this.loopNo++;
          this.pushPrep(this.opts.gap, "gap");
          this.pushSeq();
        }
        this.cur = this.queue.shift();
        this.beat = 0;
        this.cur.seg = { ...this.cur, t0: this.nextTime, times: [this.nextTime] };
        this.segs.push(this.cur.seg);
        if (this.segs.length > 64) this.segs.shift();
      }
      const it = this.cur, b = this.beat;
      // fase 11: con acompañamiento, el clic puede callar en los compases (la entrada siempre suena)
      if (b < it.beats && !(this.opts.noClick && it.kind === "meas")) {
        const compound = it.d === 8 && it.beats % 3 === 0 && it.beats > 3;
        // 11.26: los clics de la entrada y de la pausa entre vueltas pueden ir por otra salida (outPrep): al grabar sin metrónomo se graban igual
        this.click(this.nextTime, b === 0 ? 2 : compound && b % 3 === 0 ? 1 : 0, this.opts.vol, it.kind === "meas" ? null : this.outPrep);
      }
      const f = b < it.beats ? it.f0 + (it.f1 - it.f0) * (b / it.beats) : it.f1;
      const tBeat = this.nextTime, dur = 60 / (it.bpm * it.pct / 100 * f);
      this.nextTime += dur;
      if (this.backing && it.kind === "meas") { try { this.backing.beat(it, b, tBeat, dur); } catch (e) { console.warn("acompañamiento", e); } }
      if (this.notesTrack && it.kind === "meas") { try { this.notesTrack.beat(it, b, tBeat, dur); } catch (e) { console.warn("pentagrama", e); } }
      this.beat++;
      it.seg.times.push(this.nextTime);
      if (this.beat >= it.beats + it.extra) this.cur = null;
    }
  }
  draw() {
    const t = this.ctx.currentTime;
    if (this.endAt && t >= this.endAt) { this.stop(false, true); return; }
    this.onFrame?.(this.stateAt(t));
  }
  // Dónde va la música en el instante t del reloj de audio (fase 9: el vídeo lo pide con retraso)
  stateAt(t) {
    let seg = null;
    for (let i = this.segs.length - 1; i >= 0; i--) if (this.segs[i].t0 <= t) { seg = this.segs[i]; break; }
    if (!seg) return { kind: "wait" };
    const T = seg.times;
    let k = 0;
    while (k + 1 < T.length && T[k + 1] <= t) k++;
    let frac, beat, hold = false;
    if (k >= seg.beats) { beat = seg.beats - 1; frac = 0.9999; hold = true; } // calderón: el cursor espera al final
    else {
      const nx = T[k + 1] ?? (T[k] + (k > 0 ? T[k] - T[k - 1] : 0.5));
      beat = k;
      frac = clamp((k + (t - T[k]) / Math.max(1e-4, nx - T[k])) / seg.beats, 0, 0.9999);
    }
    return { ...seg, frac, beat, beatNo: beat + 1, hold, end: Boolean(this.endAt && t >= this.endAt) };
  }
  stop(silent = false, natural = false) {
    const was = this.playing;
    this.playing = false;
    // al acabar la pieza el último acorde se apaga despacio; al parar, enseguida
    if (was && this.backing && this.ctx && !natural) this.backing.halt(this.ctx.currentTime, 0.04);
    if (was && this.notesTrack && this.ctx && !natural) this.notesTrack.halt(this.ctx.currentTime);
    if (this.timer) clearInterval(this.timer);
    if (this.raf) cancelAnimationFrame(this.raf);
    this.timer = null; this.raf = null; this.endAt = null;
    if (was && !silent) this.onEnd?.();
  }
}

/* ================= Acompañamiento (fase 11): el módulo se carga solo al usarlo ================= */
let backMod = null, backLoading = null;
export function loadBacking() {
  if (backMod) return Promise.resolve(backMod);
  if (!backLoading) backLoading = import("./backing.js").then(m => { backMod = m; return m; }).catch(e => { backLoading = null; throw e; });
  return backLoading;
}
// 11.24: el pentagrama editable como pista de la práctica. Cada compás de la práctica que sale de un pentagrama
// toca sus figuras (en el orden de la práctica, así valen sus repeticiones, bucles y subida de tempo).
export const pieceHasNotes = (M) => M.some(m => m.notes);
export async function createNotesTrack({ ctx, piece, M, cfg, dest = null }) {
  const m = await loadBacking();
  const out = ctx.createGain(); out.gain.value = cfg.vol * 1.1; out.connect(dest || ctx.destination); // 11.26: dest = salida del grabador
  const gtr = await m.soloGuitar(ctx, "nylon", out);
  const voices = cfg.v === "both" ? [true, true] : [cfg.v === "0", cfg.v === "1"];
  const cache = new Map(); // id del pentagrama → figuras de cada compás
  const evsOf = (mm) => {
    if (!mm?.notes) return null;
    if (!cache.has(mm.rowId)) {
      let o = null; for (const pg of piece.pages) { o = pg.objs.find(x => x.id === mm.rowId); if (o) break; }
      const by = new Map();
      if (o) for (const e of notesTimeline(o, { linear: true }).ev) { if (!by.has(e.mi)) by.set(e.mi, []); by.get(e.mi).push(e); }
      cache.set(mm.rowId, by);
    }
    return cache.get(mm.rowId).get(mm.i) || [];
  };
  return {
    real: gtr.real,
    setVol(v) { out.gain.value = v * 1.1; },
    beat(it, b, tBeat, dur) {
      const list = evsOf(M[it.m]); if (!list?.length) return;
      const bq = 4 / (it.d || 4); // negras que dura un pulso (6/8: media negra)
      for (const e of list) {
        if (!voices[e.v] || e.off < b * bq - 1e-6 || e.off >= (b + 1) * bq - 1e-6) continue;
        const t = tBeat + (e.off - b * bq) / bq * dur;
        e.notes.forEach((n, j) => { if (!n.hold) gtr.play(n.m, t + j * 0.008, (e.v ? 0.62 : 0.74) * (0.94 + Math.random() * 0.1), n.dur / bq * dur + 0.05); });
      }
    },
    halt(t) { gtr.halt(t, 0.05); },
    dispose() { try { out.disconnect(); } catch { /* ya desconectada */ } },
  };
}
// ¿Tiene la pieza cajas de acordes con compases?
export function pieceHasBoxes(piece, M) {
  const ids = new Set(); piece.pages.forEach(pg => pg.objs.forEach(o => { if (o.t === "boxes" && isMeasRow(o)) ids.add(o.id); }));
  return M.some(m => ids.has(m.rowId));
}

/* ================= Panel de práctica ================= */
// api: { getPiece, measures(), drawOverlay(state), changed(), close(), signs(on), fullscreen(on) }
export function buildPracticePanel(api) {
  let P = null;
  const num = (v, min, max, w = "64px") => el("input", { type: "number", value: v, min, max, style: { width: w } });
  const playBtn = el("button", { class: "btn primary", type: "button", text: "▶ Tocar", title: "Empezar o parar (barra espaciadora)" });
  const startIn = num(1, 1, 5000);
  const modeSel = el("select", { title: "Qué tocar" },
    el("option", { value: "loop", text: "Bucle de" }),
    el("option", { value: "full", text: "Hasta el final, con repeticiones y saltos" }),
    el("option", { value: "norep", text: "Hasta el final, sin repeticiones" }));
  const loopLen = num(2, 1, 64, "56px");
  const loopWrap = el("span", { class: "pr-inline" }, loopLen, " compases");
  // 11.20: vueltas a la pieza entera (para ensayar o grabar vídeos largos) y compases de clic entre vueltas
  const roundsSel = el("select", { title: "Cuántas veces se toca la pieza entera seguida. Cada vuelta respeta las repeticiones de dentro." },
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 0].map(n => el("option", { value: n, text: n === 1 ? "1 vez" : n ? `${n} veces` : "∞ hasta que pares" })));
  const rgapSel = el("select", { title: "Compases de clic para respirar entre una vuelta y la siguiente (es el mismo ajuste que «Entre vueltas» de Opciones)" },
    ...[0, 1, 2, 3, 4].map(n => el("option", { value: n, text: n ? `${n} ${n === 1 ? "compás" : "compases"} de pausa` : "sin pausa" })));
  const rgapWrap = el("span", { class: "pr-inline" }, rgapSel);
  const roundsWrap = el("span", { class: "pr-inline pr-full-hide" }, "× ", roundsSel, rgapWrap);
  const bpmIn = num(80, 20, 400);
  bpmIn.title = "Tempo al que practicas (♩ por minuto). Se guarda con la pieza.";
  const pctLbl = el("span", { class: "muted small pr-full-hide" });
  const origChip = el("button", { class: "btn small pr-full-hide", type: "button", title: "Practicar al tempo de la obra" });
  const origIn = num("", 20, 400, "64px"); origIn.placeholder = "—";
  const origFind = el("button", { class: "btn small", type: "button", text: "Buscar en la partitura", title: "Busca «♩ = 90», «q = 90», «Tempo 90», «90 bpm»… en los textos de la pieza y del PDF" });
  let bpmTouched = false;
  bpmIn.addEventListener("input", () => { bpmTouched = true; });
  // 11.25: − y + para el tempo (en el móvil, escribir en la casilla no siempre va bien)
  const bpmStep = (d) => { bpmIn.value = clamp(Math.round(Number(bpmIn.value) || 80) + d, 20, 400); bpmTouched = true; bpmIn.dispatchEvent(new Event("change", { bubbles: true })); };
  const bpmDn = el("button", { class: "btn small", type: "button", text: "−5", title: "Más lento" }); bpmDn.onclick = (e) => { e.preventDefault(); bpmStep(-5); };
  const bpmUpB = el("button", { class: "btn small", type: "button", text: "+5", title: "Más rápido" }); bpmUpB.onclick = (e) => { e.preventDefault(); bpmStep(5); };
  const tsIn = el("input", { type: "text", value: "4/4", maxlength: 5, style: { width: "56px" }, title: "Compás de la pieza: 4/4, 3/4, 6/8…" });
  const curSel = el("select", { title: "Cómo se ve el cursor" },
    el("option", { value: "line", text: "Línea que avanza" }),
    el("option", { value: "beat", text: "Pulsos: avanza a saltos con cada clic" }));
  const swatches = el("span", { class: "pr-swatches" });
  for (const [k, c] of Object.entries(CURSOR_COLORS)) swatches.append(el("button", { type: "button", class: "pr-sw", "data-c": k, title: k, style: { background: c } }));
  const countIn = el("select", {}, ...[0, 1, 2, 3, 4].map(n => el("option", { value: n, text: String(n) })));
  const gapIn = el("select", {}, ...[0, 1, 2, 3, 4].map(n => el("option", { value: n, text: String(n) })));
  const volIn = el("input", { type: "range", min: 0, max: 1, step: 0.05, style: { width: "90px" } });
  const rampOn = el("input", { type: "checkbox" });
  const repJump = el("input", { type: "checkbox" });
  const rStart = num(70, 20, 100, "54px"), rStep = num(5, 1, 50, "48px"), rEvery = num(2, 1, 50, "48px"), rMax = num(100, 30, 200, "58px");
  const status = el("div", { class: "pr-status", text: "Toca un compás de la partitura para empezar desde ahí." });
  const orderBox = el("div", { class: "pr-order muted small" });
  const beatBox = el("div", { class: "pr-beats" });
  // fase 8: el acorde que suena, en grande (cuando el compás es una caja de acordes), y el siguiente
  const chordBox = el("div", { class: "pr-chord", "aria-live": "off" });
  const cellChords = (m) => {
    if (!m) return [];
    const pg = (api.viewPiece?.() || api.getPiece()).pages.find(p => p.id === m.pageId), o = pg?.objs.find(x => x.id === m.rowId); // 11.3: con el tono que se ve
    if (!o || o.t !== "boxes") return [];
    const c = o.cells[m.i]; if (!c) return [];
    return c.c.slice(0, BOX_KINDS[c.k] || 1).map(x => String(x || "").trim()).filter(x => x && x !== "-");
  };
  let lastChordTxt = "";
  const showChord = (m, frac, nextM) => {
    const cs = cellChords(m);
    let txt = "", nxt = "";
    if (cs.length) {
      const k = Math.min(cs.length - 1, Math.floor(clamp(frac, 0, 0.999) * cs.length));
      txt = cs[k];
      nxt = cs[k + 1] || cellChords(nextM)[0] || "";
    }
    const key = txt + "|" + nxt;
    if (key === lastChordTxt) return;
    lastChordTxt = key;
    chordBox.innerHTML = "";
    if (txt) chordBox.append(txt, nxt && nxt !== txt ? el("small", { text: `→ ${nxt}` }) : "");
  };
  const rampRow = el("div", { class: "pr-row" },
    el("label", { class: "check" }, rampOn, " Subir el tempo en el bucle:"),
    el("label", {}, "empezar al ", rStart, " %"), el("label", {}, "subir ", rStep, " %"), el("label", {}, "cada ", rEvery, " vueltas"), el("label", {}, "hasta el ", rMax, " %"));
  const more = el("div", { class: "pr-more" },
    el("div", { class: "pr-row" },
      el("label", {}, "Entrada ", countIn, " compases de clics"),
      el("label", {}, "Entre vueltas ", gapIn, " compases"),
      el("label", {}, "Volumen ", volIn)),
    rampRow,
    el("div", { class: "pr-row" }, el("label", {}, "Tempo de la obra ♩ = ", origIn), origFind,
      el("span", { class: "muted small", text: "El de la partitura. Sirve para ver a qué % practicas y para volver a él con un toque." })),
    el("div", { class: "pr-row" }, el("label", { class: "check" }, repJump, " Al volver con D.C. o D.S., tocar también las repeticiones (lo habitual es no repetirlas)")),
    el("p", { class: "muted small", text: "El tempo cuenta la figura de abajo del compás (♩ en 4/4, ♪ en 6/8). Los cambios de compás o de tempo, las repeticiones, casillas, D.C., D.S., Coda, Fine, calderón y rit. se ponen con la herramienta «Compases»: toca el compás." }));
  const close = el("button", { class: "btn small pr-x", type: "button", text: "✕", title: "Cerrar la práctica (Esc)", "aria-label": "Cerrar la práctica" });
  const signsBtn = el("button", { class: "btn small pr-signs", type: "button", text: "✎ Signos", title: "Poner repeticiones, casillas 1.ª/2.ª, D.C., D.S., Coda, Fine, calderón…: activa esto y toca un compás" });
  const fullBtn = el("button", { class: "btn small", type: "button", text: "⛶ Pantalla completa", title: "Ver solo la partitura, con unos controles mínimos (F)" });
  // fase 9: grabar un vídeo de la partitura con el cursor, el metrónomo y, si quieres, el micrófono
  const recBtn = el("button", { class: "btn small", type: "button", text: "⏺ Grabar", title: "Grabar un vídeo de la partitura con el cursor, o solo el audio: metrónomo, melodía del pentagrama, acompañamiento y, si quieres, tu guitarra con el micrófono" });
  // 11.26: también desde la pestaña ♫ Pentagrama (melodía en vídeo o en audio, con o sin metrónomo)
  const ntRecBtn = el("button", { class: "btn small", type: "button", text: "⏺ Grabar vídeo o audio", title: "Grabar la melodía del pentagrama en vídeo (con la partitura y el cursor) o solo en audio (WAV para Audacity o comprimido para WhatsApp), con o sin metrónomo" });
  // fase 11 / 11.2: acompañamiento
  const backBtn = el("button", { class: "btn small", type: "button", text: "🎸 Acompañamiento", title: "Bajo, acordes y batería que siguen las cajas de acordes, para tocar encima" });
  const styleSel = el("select", { title: "Estilo del acompañamiento" }, el("option", { value: "", text: "Automático" }));
  const variSel = el("select", { title: "A = la base; B = más llena; Alternar = cambia cada 8 compases" },
    el("option", { value: "A", text: "Base (A)" }), el("option", { value: "B", text: "Más llena (B)" }), el("option", { value: "AB", text: "Alternar A y B" }));
  const fillSel = el("select", { title: "Redoble de batería al final de cada frase, y platillo al empezar la siguiente" },
    el("option", { value: "0", text: "Sin redobles" }), el("option", { value: "4", text: "Redoble cada 4" }), el("option", { value: "8", text: "Redoble cada 8" }));
  const ownChk = el("input", { type: "checkbox" });
  const myStylesBtn = el("button", { class: "btn small", type: "button", text: "Mis estilos…", title: "Ver los estilos, copiar uno y cambiarlo, o crear el tuyo" });
  const insSel = (list, title) => el("select", { class: "pr-ins", title }, el("option", { value: "", text: "Del estilo" }), ...list.map(([id, name]) => el("option", { value: id, text: name })));
  const mix = (label, title, list) => {
    const on = el("input", { type: "checkbox" }), vol = el("input", { type: "range", min: 0, max: 1, step: 0.05, style: { width: "70px" } }), sel = insSel(list, "Instrumento");
    return { on, vol, sel, el: el("span", { class: "pr-mix", title }, el("label", {}, on, " " + label), sel, vol) };
  };
  const mxB = mix("Bajo", "Bajo: marcado para que suene; la barra es su volumen", INSTRUMENTS.bass), mxC = mix("Acordes", "Instrumento de acordes", INSTRUMENTS.chords), mxD = mix("Batería", "Batería y percusión del estilo", INSTRUMENTS.drums);
  const clickOn = el("input", { type: "checkbox" });
  const meChords = el("button", { class: "btn small", type: "button", text: "Toco yo los acordes", title: "Calla los acordes del acompañamiento: quedan el bajo y la batería" });
  const meSolo = el("button", { class: "btn small", type: "button", text: "Toco la melodía o un solo", title: "Suena todo el acompañamiento" });
  const soundMsg = el("span", { class: "pr-sound small" });
  const fitMsg = el("span", { class: "pr-fit small" });
  const backRow = el("div", { class: "pr-back pr-full-hide" },
    el("div", { class: "pr-row" }, el("label", {}, "Estilo ", styleSel), variSel, fillSel,
      el("label", { class: "check", title: "Las guitarras tocan el rasgueo escrito en las cajas (si lo tienen) en vez del del estilo" }, ownChk, " Rasgueo de las cajas"), myStylesBtn, fitMsg),
    el("div", { class: "pr-row" }, mxB.el, mxC.el, mxD.el,
      el("label", { class: "check", title: "El clic del metrónomo también durante la pieza (la entrada siempre suena)" }, clickOn, " Clic")),
    el("div", { class: "pr-row" }, meChords, meSolo, soundMsg));
  // 11.3: tono y cejilla
  const trBtn = el("button", { class: "btn small", type: "button", text: "🎼 Tono", title: "Cambiar de tonalidad (sin tocar la pieza guardada) y cejilla" });
  const trLabel = el("span", { class: "pr-trlabel" });
  const trDown = el("button", { class: "btn small", type: "button", text: "−½", title: "Bajar medio tono" });
  const trUp = el("button", { class: "btn small", type: "button", text: "+½", title: "Subir medio tono" });
  const trCapo = el("button", { class: "btn small", type: "button", text: "Cejilla…", title: "En qué traste poner la cejilla para tocar con posiciones fáciles" });
  const trSave = el("button", { class: "btn small", type: "button", text: "💾 Guardar copia en este tono", title: "Crea una pieza nueva en la biblioteca con estos acordes (la original no cambia)" });
  const trReset = el("button", { class: "btn small", type: "button", text: "↺ Tono original" });
  const trRow = el("div", { class: "pr-row pr-tr pr-full-hide" }, el("b", { text: "Tono:" }), trDown, trLabel, trUp, trCapo, trSave, trReset);
  let trOpen = false;
  const exitFull = el("button", { class: "btn small pr-exit", type: "button", text: "⛶ Salir", title: "Salir de pantalla completa (Esc)" });
  more.insertBefore(el("div", { class: "pr-row" }, el("label", {}, "Cursor ", curSel), swatches), more.children[0]);
  // 12a: preajustes de práctica (por pieza)
  const preSel = el("select", { class: "pr-presel", title: "Preajustes de práctica de esta pieza: compases, tempo, bucle, acompañamiento y tono, con un toque" });
  const preUpd = el("button", { class: "btn small", type: "button", text: "💾", title: "Has cambiado algo: guardar los cambios en este preajuste" });
  const preList = el("div", { class: "pr-prelist" });
  const preNew = el("button", { class: "btn small", type: "button", text: "＋ Guardar lo actual como preajuste" });
  const preBody = el("div", { class: "pr-prebody" }, el("p", { class: "muted small", text: "Un preajuste guarda cómo practicas un trozo: desde qué compás, bucle, tempo y subida de tempo, entrada, cursor, acompañamiento (estilo, instrumentos y volúmenes) y tono o cejilla. Luego se elige arriba con un toque." }), preNew, preList);
  // 12a: pestañas
  const TABS = [["tocar", "▶ Tocar"], ["acomp", "🎸 Acompañamiento"], ["tono", "🎼 Tono"], ["opc", "⚙ Opciones"], ["pre", "⭐ Preajustes"]];
  const tabBtns = {}, tabBodies = {};
  const tabBar = el("div", { class: "pr-tabs pr-full-hide", role: "tablist" });
  for (const [id, label] of TABS) { tabBtns[id] = el("button", { class: "pr-tab", type: "button", role: "tab", "data-tab": id, text: label }); tabBar.append(tabBtns[id]); }
  const backOnChk = el("input", { type: "checkbox" });
  // 11.24: pista del pentagrama editable
  const ntSel = el("select", { title: "Qué suena del pentagrama editable: así puedes tocar tú la otra voz" },
    el("option", { value: "both", text: "Las dos voces" }), el("option", { value: "0", text: "Solo voz 1" }), el("option", { value: "1", text: "Solo voz 2" }), el("option", { value: "off", text: "No suena" }));
  const ntVol = el("input", { type: "range", min: 0, max: 1, step: 0.05, style: { width: "80px" }, title: "Volumen del pentagrama" });
  const ntRow = el("div", { class: "pr-row pr-ntrow" }, el("b", { text: "♫ Pentagrama:" }), ntSel, el("label", {}, "Volumen ", ntVol),
    el("span", { class: "muted small", text: "Las notas que has escrito, con guitarra de nailon." }), ntRecBtn);
  tabBodies.tocar = el("div", { class: "pr-tabbody" }, el("div", { class: "pr-row" }, signsBtn, fullBtn, recBtn), orderBox);
  tabBodies.acomp = el("div", { class: "pr-tabbody" }, el("label", { class: "check pr-backon" }, backOnChk, el("b", { text: " Acompañamiento activado" }), el("span", { class: "muted small", text: " — bajo, acordes y batería siguiendo tus cajas" })), backRow, ntRow);
  tabBodies.tono = el("div", { class: "pr-tabbody" }, trRow);
  tabBodies.opc = el("div", { class: "pr-tabbody" }, more);
  tabBodies.pre = el("div", { class: "pr-tabbody" }, preBody);
  const tabWrap = el("div", { class: "pr-tabwrap pr-full-hide" }, ...Object.values(tabBodies));
  let curTab = "tocar";
  const showTab = (id) => {
    if (tabBtns[id]?.hidden) id = "tocar";
    curTab = id;
    for (const [k, b] of Object.entries(tabBtns)) { b.classList.toggle("on", k === id); b.setAttribute("aria-selected", k === id ? "true" : "false"); }
    for (const [k, d] of Object.entries(tabBodies)) d.hidden = k !== id;
  };
  tabBar.addEventListener("click", (e) => { const b = e.target.closest(".pr-tab"); if (b) showTab(b.dataset.tab); });
  // 11.18: ayuda de la pestaña abierta
  const helpB = el("button", { class: "btn small pr-help help-btn", type: "button", text: "?", title: "Ayuda de la práctica", "aria-label": "Ayuda" });
  helpB.addEventListener("click", () => openHelp("practica", "p-" + curTab));
  const panel = el("div", { id: "practicePanel", class: "floating pr-panel", hidden: true }, close, helpB,
    el("div", { class: "pr-row pr-main" },
      playBtn,
      el("label", { class: "pr-full-hide" }, "Desde el compás ", startIn),
      el("span", { class: "pr-full-hide pr-inline" }, modeSel, loopWrap), roundsWrap,
      el("label", { class: "pr-full-hide pr-tempo" }, "Tempo ", bpmDn, bpmIn, bpmUpB), pctLbl, origChip,
      el("label", { class: "pr-full-hide" }, "Compás ", tsIn),
      beatBox,
      el("span", { class: "pr-full-hide pr-inline pr-preset" }, preSel, preUpd), exitFull),
    tabBar, tabWrap, chordBox, status);

  const load = () => {
    P = sanitizePractice(api.getPiece().practice);
    bpmTouched = false;
    startIn.value = P.start; modeSel.value = P.mode; loopLen.value = P.loopLen; bpmIn.value = P.bpm; tsIn.value = P.ts; origIn.value = P.orig || "";
    curSel.value = P.cursor; countIn.value = P.countIn; gapIn.value = P.gap; rgapSel.value = P.gap; roundsSel.value = P.rounds; volIn.value = P.vol; repJump.checked = P.repJump;
    rampOn.checked = P.ramp.on; rStart.value = P.ramp.start; rStep.value = P.ramp.step; rEvery.value = P.ramp.every; rMax.value = P.ramp.max;
    const B = P.back;
    styleSel.value = B.style; variSel.value = B.vari; fillSel.value = String(B.fills); ownChk.checked = B.own;
    mxB.on.checked = B.mb; mxB.vol.value = B.vb; mxB.sel.value = B.bi; mxC.on.checked = B.mc; mxC.vol.value = B.vc; mxC.sel.value = B.ci; mxD.on.checked = B.md; mxD.vol.value = B.vd; mxD.sel.value = B.kit; clickOn.checked = B.click;
    if (B.on) loadBacking().then(fillStyles).catch(() => {});
  };
  const readBack = (on = P.back.on) => ({ on, style: styleSel.value, vari: variSel.value, fills: fillSel.value, own: ownChk.checked,
    mb: mxB.on.checked, vb: mxB.vol.value, bi: mxB.sel.value, mc: mxC.on.checked, vc: mxC.vol.value, ci: mxC.sel.value, md: mxD.on.checked, vd: mxD.vol.value, kit: mxD.sel.value, click: clickOn.checked });
  // estilos: los de la app y «Mis estilos», en grupos
  let userStyles = [];
  const fillStyles = async () => {
    if (!backMod) return;
    try { userStyles = (await getSettings()).userStyles || []; } catch { userStyles = []; }
    backMod.setUserStyles(userStyles);
    const cur = P?.back.style || styleSel.value;
    styleSel.innerHTML = "";
    styleSel.append(el("option", { value: "", text: `Automático (${backMod.getStyle(backMod.autoStyle(P?.ts || "4/4"))?.name || ""})` }));
    const groups = new Map();
    for (const st of backMod.allStyles()) { if (!groups.has(st.group)) groups.set(st.group, []); groups.get(st.group).push(st); }
    for (const [g, list] of groups) styleSel.append(el("optgroup", { label: g }, ...list.map(st => el("option", { value: st.id, text: st.name + (st.ts ? ` (${st.ts})` : "") }))));
    styleSel.value = backMod.getStyle(cur) ? cur : "";
    const stName = (sel, list, def) => { sel.options[0].textContent = `Del estilo (${(list.find(([id]) => id === def) || [, "—"])[1]})`; };
    const st = backMod.resolveStyle(readBack(), P?.ts || "4/4");
    stName(mxB.sel, INSTRUMENTS.bass, st.bass); stName(mxC.sel, INSTRUMENTS.chords, st.chords); stName(mxD.sel, INSTRUMENTS.drums, st.kit);
    fitMsg.textContent = backMod.styleFits(st, P?.ts || "4/4") ? "" : `⚠ Pensado para ${st.ts || st.beats + " pulsos"}; la pieza está en ${P?.ts}`;
  };
  const read = (extra = {}) => {
    const ts = TS_RE.test(tsIn.value.trim()) ? tsIn.value.trim() : P.ts;
    P = sanitizePractice({ ...P, start: startIn.value, mode: modeSel.value, loop: modeSel.value === "loop", loopLen: loopLen.value, rounds: roundsSel.value, bpm: bpmIn.value, ts, countIn: countIn.value, gap: gapIn.value, vol: volIn.value,
      orig: origIn.value, bpmSet: P.bpmSet || bpmTouched,
      cursor: curSel.value, repJump: repJump.checked, back: readBack(), nt: { v: ntSel.value, vol: ntVol.value }, ramp: { on: rampOn.checked, start: rStart.value, step: rStep.value, every: rEvery.value, max: rMax.value }, ...extra });
    const piece = api.getPiece();
    if (JSON.stringify(piece.practice) !== JSON.stringify(P)) { piece.practice = P; api.changed(); }
    if (player.notesTrack && player.playing) player.notesTrack.setVol(P.nt.vol);
    if (player.backing && player.playing) { // volúmenes, estilo y clic, al momento
      player.backing.setCfg(P.back);
      player.opts.noClick = !P.back.click;
    }
    return P;
  };
  const range = () => {
    const M = api.measures();
    const a = clamp(P.start, 1, Math.max(1, M.length)) - 1;
    const b = P.mode === "loop" ? Math.min(M.length - 1, a + P.loopLen - 1) : a;
    return { M, a, b };
  };
  // Compases que van a sonar, en orden
  const buildSeq = () => {
    const { M, a, b } = range();
    let idx = [];
    if (P.mode === "loop") for (let k = a; k <= b; k++) idx.push(k);
    else if (P.mode === "norep") for (let k = a; k < M.length; k++) idx.push(k);
    else {
      const ord = playOrder(M, { repAfterJump: P.repJump }).map(x => x.m);
      let j = ord.indexOf(a); if (j < 0) j = ord.findIndex(x => x >= a);
      idx = j < 0 ? [] : ord.slice(j);
    }
    return { M, idx, seq: tempoPlan(M, idx) };
  };
  const style = () => ({ cursor: P.cursor, color: CURSOR_COLORS[P.ccol] });
  const refresh = () => {
    if (!P) return;
    const { M, a, b } = range();
    loopWrap.hidden = P.mode !== "loop";
    roundsWrap.hidden = P.mode === "loop";
    rgapWrap.hidden = P.rounds === 1;
    rgapSel.value = P.gap; gapIn.value = P.gap;
    pctLbl.textContent = P.orig && P.bpm !== P.orig ? `${Math.round(P.bpm / P.orig * 100)} %` : "";
    origChip.hidden = !P.orig || P.bpm === P.orig;
    origChip.textContent = `obra ♩=${P.orig}`;
    rampRow.style.opacity = P.mode === "loop" ? 1 : 0.5;
    swatches.hidden = P.cursor !== "beat";
    const boxes = pieceHasBoxes(api.getPiece(), M);
    // 11.3: tono
    const ti = api.trInfo?.() || { has: false };
    const trOn = Boolean(ti.k || ti.capo);
    tabBtns.tono.hidden = !ti.has;
    tabBtns.tono.textContent = trOn ? `🎼 Tono: ${ti.shown}${ti.capo ? ` · cejilla ${ti.capo}` : ""}` : "🎼 Tono";
    tabBtns.tono.classList.toggle("lit", trOn);
    trRow.hidden = !ti.has;
    const semi = (k) => `${k > 0 ? "+" : "−"}${Math.abs(k)} ${Math.abs(k) === 1 ? "semitono" : "semitonos"}`;
    if (ti.has) trLabel.textContent = (ti.k ? `${ti.orig} ${semi(ti.k)} → ${ti.shown}` : `Original (${ti.orig})`) + (ti.capo ? ` · cejilla ${ti.capo}: suena en ${ti.sounds}` : "");
    trReset.hidden = !trOn; trSave.hidden = !trOn;
    const hasN = pieceHasNotes(M); // 11.24: pentagramas editables
    tabBtns.acomp.hidden = !boxes && !hasN;
    tabBtns.acomp.textContent = boxes ? (P.back.on ? "🎸 Acompañamiento ✓" : "🎸 Acompañamiento") : "♫ Pentagrama";
    tabBtns.acomp.classList.toggle("lit", P.back.on && boxes);
    backOnChk.checked = P.back.on;
    tabBodies.acomp.querySelector(".pr-backon").hidden = !boxes;
    ntRow.hidden = !hasN; ntSel.value = P.nt.v; ntVol.value = P.nt.vol;
    drawPresets();
    showTab(curTab);
    backRow.hidden = !(P.back.on && boxes);

    swatches.querySelectorAll(".pr-sw").forEach(s => s.classList.toggle("on", s.dataset.c === P.ccol));
    if (P.mode === "full" && M.length) {
      const ord = playOrder(M, { repAfterJump: P.repJump }).map(x => x.m);
      const txt = compactOrder(ord);
      orderBox.textContent = `Orden de la pieza (${ord.length} compases): ${txt.length > 260 ? txt.slice(0, 260) + "…" : txt}${P.rounds !== 1 ? ` · y vuelta a empezar, ${P.rounds ? `${P.rounds} vueltas` : "hasta que pares"}` : ""}`;
    } else orderBox.textContent = "";
    if (!player.playing) {
      const what = P.mode === "loop" ? `Bucle: compases ${a + 1} a ${b + 1}.` : P.mode === "full" ? `Desde el compás ${a + 1} hasta el final, siguiendo repeticiones y saltos.` : `Desde el compás ${a + 1} hasta el final, sin repeticiones.`;
      status.textContent = M.length
        ? `${M.length} compases en la pieza. ${what} Toca un compás de la partitura para empezar desde ahí.`
        : "Aún no hay compases: elige la herramienta «Compases» y arrastra sobre cada línea de la partitura (las filas de cajas de acordes ya cuentan como compases).";
      api.drawOverlay({ M, a, b, cursor: null, style: style() });
    }
  };
  let current = null; // { M, idx }
  const player = new Player({
    onFrame: (f) => {
      if (f.kind === "wait" || !current) return;
      const { M, idx } = current, { a, b } = range();
      const m = M[f.m];
      if (f.kind === "meas") {
        const where = P.mode === "loop" ? ` · Vuelta ${f.loopNo}${P.ramp.on ? ` · ${f.pct} %` : ""}` : ` · ${f.step + 1} de ${idx.length}${P.rounds !== 1 ? ` · Vuelta ${f.loopNo}${P.rounds ? ` de ${P.rounds}` : ""}` : ""}`;
        status.textContent = `Compás ${m.n} · ${m.ts} · ♩=${Math.round(m.bpm * f.pct / 100 * (f.f0 + (f.f1 - f.f0) * f.frac))}${f.hold ? " · calderón" : ""}${where}`;
        api.drawOverlay({ M, a, b, cursor: { m, frac: f.frac, beat: f.beat, beats: f.beats, hold: f.hold }, style: style() });
        showChord(m, f.frac, current.seq?.[f.step + 1] ? M[current.seq[f.step + 1].m] : null);
      } else {
        status.textContent = `${f.kind === "count" ? "Entrada" : "Prepárate para la vuelta " + f.loopNo}: ${f.beatNo} de ${f.beats}${P.ramp.on && P.loop ? ` · ${f.pct} %` : ""}`;
        api.drawOverlay({ M, a, b, cursor: null, prep: { m: M[idx[0]], beat: f.beatNo }, style: style() });
      }
      beatBox.textContent = "●".repeat(f.beatNo) + "○".repeat(Math.max(0, f.beats - f.beatNo));
    },
    onEnd: () => { playBtn.textContent = "▶ Tocar"; beatBox.textContent = ""; chordBox.innerHTML = ""; lastChordTxt = ""; current = null; refresh(); },
  });
  const play = () => {
    if (player.playing) { player.stop(); return; }
    read();
    const { M, idx, seq } = buildSeq();
    if (!M.length) { toast("Primero marca los compases con la herramienta «Compases» (o pon una fila de cajas de acordes)."); return; }
    if (!seq.length) { toast("Ese compás no suena en el orden de la pieza (por ejemplo, una casilla de 1.ª vez ya tocada). Elige otro."); return; }
    // fase 11: acompañamiento. El contexto de audio se abre ya (con el toque) y los sonidos se preparan antes de empezar
    const useBack = P.back.on && pieceHasBoxes(api.getPiece(), M);
    player.backing?.dispose?.();
    player.backing = null;
    if (useBack) {
      if (preparing) return;
      preparing = true;
      const ctx = player.ensureCtx();
      playBtn.textContent = "Preparando…";
      loadBacking().then(async (m) => {
        await fillStyles();
        const prep = await m.prepare(ctx, P.back, P.ts);
        showSound(prep);
        const bk = m.createBacking({ ctx, out: null, piece: api.soundPiece?.() || api.getPiece(), M, cfg: P.back, ts: P.ts, prep }); // 11.3: suena en el tono real (con la cejilla)
        if (bk.hasChords) player.backing = bk;
        else toast("Las cajas no tienen acordes que yo entienda: suena solo el metrónomo.");
        go(M, idx, seq);
      }).catch((e) => { console.error(e); toast("No se pudo preparar el acompañamiento."); playBtn.textContent = "▶ Tocar"; })
        .finally(() => { preparing = false; });
      return;
    }
    go(M, idx, seq);
  };
  let preparing = false, soundToast = false;
  const showSound = (prep) => {
    soundMsg.innerHTML = "";
    if (prep.real) soundMsg.append("🎵 Sonidos reales");
    else {
      soundMsg.append(prep.partial ? "⚠ Faltan algunos sonidos reales" : "Sonido básico (sin sonidos reales) · ", el("button", { class: "linklike", type: "button", text: "¿Cómo se instalan?", onclick: () => api.soundsHelp?.() }));
      if (!soundToast) { soundToast = true; toast("Suena la versión básica: los sonidos reales no están instalados (mira «¿Cómo se instalan?» en el panel).", 6000); }
    }
  };
  const go = async (M, idx, seq) => {
    // 11.24: el pentagrama editable suena como una pista más
    player.notesTrack?.dispose?.(); player.notesTrack = null;
    if (P.nt.v !== "off" && pieceHasNotes(M)) {
      const ctx = player.ensureCtx();
      playBtn.textContent = "Preparando…";
      try { player.notesTrack = await createNotesTrack({ ctx, piece: api.getPiece(), M, cfg: P.nt }); }
      catch (e) { console.warn(e); toast("No se pudo preparar el sonido del pentagrama."); }
    }
    current = { M, idx, seq };
    const rounds = P.mode === "loop" ? 0 : P.rounds; // 11.20: vueltas a la pieza (1 = una sola vez)
    player.start({ measures: M, seq, loop: P.mode === "loop" || rounds !== 1, maxLoops: rounds, countIn: P.countIn, gap: P.gap, vol: P.vol, ramp: P.mode === "loop" ? P.ramp : null, noClick: Boolean(player.backing) && !P.back.click });
    playBtn.textContent = "■ Parar";
  };
  playBtn.onclick = play;
  close.onclick = () => api.close();
  let signs = false, full = false;
  const setSigns = (on) => { signs = on; signsBtn.classList.toggle("active", on); api.signs?.(on); if (on) status.textContent = "Signos: toca un compás para ponerle repetición, casilla 1.ª/2.ª, salto, Coda, Fine, calderón… Vuelve a pulsar «✎ Signos» para terminar."; else refresh(); };
  const setFull = (on) => { full = on; panel.classList.toggle("mini", on); api.fullscreen?.(on); };
  origChip.onclick = () => { if (player.playing) player.stop(); bpmIn.value = P.orig; bpmTouched = true; read(); refresh(); };
  // Tempo de la obra: lo busca una vez por pieza; si aún no has elegido tempo, practica a ese
  const findOrig = async (manual) => {
    let v = 0;
    try { v = await api.findTempo?.(); } catch (e) { console.warn(e); }
    if (!v) { read({ origTried: true }); if (manual) toast("No he encontrado el tempo en la partitura. Escríbelo en «Tempo de la obra»."); return; }
    origIn.value = v;
    const useIt = manual || (!P.bpmSet && !bpmTouched && P.bpm === 80);
    if (useIt && !player.playing) bpmIn.value = v;
    read({ origTried: true });
    refresh();
    toast(`Tempo de la obra: ♩ = ${v}${useIt ? " (practicas a ese tempo)" : ""}`, 4000);
  };
  origFind.onclick = () => findOrig(true);
  signsBtn.onclick = () => setSigns(!signs);
  const trChange = (fn) => { const was = player.playing; if (was) player.stop(); fn(); refresh(); if (was) play(); };
  trUp.onclick = () => trChange(() => api.setTr(api.trInfo().k + 1));
  trDown.onclick = () => trChange(() => api.setTr(api.trInfo().k - 1));
  trReset.onclick = () => trChange(() => api.setTr(0, 0));
  trSave.onclick = () => api.saveTrCopy();
  trCapo.onclick = async () => { if (player.playing) player.stop(); await api.capoDialog(); refresh(); };
  backOnChk.onchange = () => backBtn.onclick();
  ntSel.onchange = () => { read(); if (player.playing) { player.stop(); play(); } };
  ntVol.oninput = () => read();
  /* ---------- 12a: preajustes ---------- */
  const snap = () => { const ti = api.trInfo?.(); return { P: presetPick(P), tr: ti?.has ? { k: ti.k, capo: ti.capo } : null }; };
  const norm = (x) => JSON.stringify({ P: presetPick(x.P || {}), tr: x.tr ? { k: x.tr.k, capo: x.tr.capo } : null });
  const changedFrom = (pr) => norm(snap()) !== norm(pr);
  const savePresets = (list, active = P.preset) => { read({ presets: list, preset: active || "" }); refresh(); };
  const summary = (pr) => {
    const q = pr.P, parts = [];
    parts.push(q.mode === "loop" ? `Bucle c${q.start}${q.loopLen > 1 ? "–" + (q.start + q.loopLen - 1) : ""}` : `Desde c${q.start}${q.mode === "norep" ? ", sin repetir" : ""}`);
    parts.push(`♩ ${q.bpm}`);
    if (q.ramp?.on && q.mode === "loop") parts.push(`subida ${q.ramp.start}→${q.ramp.max} %`);
    if (q.back?.on) parts.push(`🎸 ${(backMod && backMod.getStyle(q.back.style)?.name) || (q.back.style ? q.back.style : "automático")}${q.back.mc === false ? " (sin acordes)" : ""}`);
    if (pr.tr && (pr.tr.k || pr.tr.capo)) parts.push(`🎼 ${pr.tr.k ? (pr.tr.k > 0 ? "+" : "") + pr.tr.k + " st" : ""}${pr.tr.capo ? " cejilla " + pr.tr.capo : ""}`.trim());
    return parts.join(" · ");
  };
  const applyPreset = (pr) => {
    if (player.playing) player.stop();
    const piece = api.getPiece();
    P = sanitizePractice({ ...P, ...pr.P, preset: pr.id });
    piece.practice = P; api.changed();
    load();
    if (pr.tr && api.setTr) api.setTr(pr.tr.k, pr.tr.capo);
    refresh();
    toast(`Preajuste: ${pr.name}`);
  };
  const newPreset = async () => {
    const name = (await promptDialog("Guardar preajuste", "Nombre (por ejemplo «Estrofa lenta» o «Entera a tempo»)", "", "Estrofa lenta"))?.trim();
    if (!name) return;
    const pr = { id: "pr" + Date.now().toString(36), name: name.slice(0, 40), ...snap() };
    savePresets([...(P.presets || []), pr], pr.id);
    toast(`Guardado el preajuste «${pr.name}».`);
  };
  function drawPresets() {
    const list = P?.presets || [];
    const act = list.find(x => x.id === P.preset);
    const mod = act && changedFrom(act);
    preSel.innerHTML = "";
    preSel.append(el("option", { value: "", text: list.length ? (act ? "" : "Preajuste…") : "Preajustes…" }));
    for (const pr of list) preSel.append(el("option", { value: pr.id, text: pr.name + (pr.id === P.preset && mod ? " (cambiado)" : "") }));
    preSel.append(el("option", { value: "__new", text: "＋ Guardar lo actual…" }));
    if (list.length) preSel.append(el("option", { value: "__manage", text: "Gestionar…" }));
    preSel.value = act ? act.id : "";
    preUpd.hidden = !mod;
    // lista de la pestaña
    preList.innerHTML = "";
    if (!list.length) { preList.append(el("p", { class: "muted small", text: "Aún no hay preajustes en esta pieza." })); return; }
    list.forEach((pr, i) => {
      const isAct = pr.id === P.preset;
      preList.append(el("div", { class: "pr-pre" + (isAct ? " on" : "") },
        el("div", {}, el("b", { text: pr.name }), isAct ? el("small", { class: "muted", text: mod ? "  · en uso (cambiado)" : "  · en uso" }) : "", el("div", { class: "small muted", text: summary(pr) })),
        el("span", { class: "pr-prebtns" },
          el("button", { class: "btn small primary", type: "button", text: "Usar", onclick: () => applyPreset(pr) }),
          el("button", { class: "btn small", type: "button", text: "Actualizar", title: "Guardar en este preajuste cómo está ahora el panel", onclick: () => { const l = [...list]; l[i] = { ...pr, ...snap() }; savePresets(l, pr.id); toast(`Actualizado «${pr.name}».`); } }),
          el("button", { class: "btn small", type: "button", text: "✎", title: "Cambiar el nombre", onclick: async () => { const n = (await promptDialog("Cambiar el nombre", "Nombre", pr.name))?.trim(); if (!n) return; const l = [...list]; l[i] = { ...pr, name: n.slice(0, 40) }; savePresets(l); } }),
          el("button", { class: "btn small", type: "button", text: "↑", title: "Subir en la lista", disabled: i === 0, onclick: () => { const l = [...list]; [l[i - 1], l[i]] = [l[i], l[i - 1]]; savePresets(l); } }),
          el("button", { class: "btn small danger", type: "button", text: "✕", title: "Borrar", onclick: async () => { if (!(await confirmDialog("Borrar preajuste", `¿Borrar «${pr.name}»?`, "Borrar", true))) return; savePresets(list.filter(x => x.id !== pr.id), isAct ? "" : P.preset); } }))));
    });
  }
  preSel.onchange = () => {
    const v = preSel.value;
    if (v === "__new") newPreset();
    else if (v === "__manage") showTab("pre");
    else { const pr = (P.presets || []).find(x => x.id === v); if (pr) applyPreset(pr); }
    drawPresets();
  };
  preUpd.onclick = () => { const l = [...(P.presets || [])], i = l.findIndex(x => x.id === P.preset); if (i < 0) return; l[i] = { ...l[i], ...snap() }; savePresets(l); toast(`Actualizado «${l[i].name}».`); };
  preNew.onclick = newPreset;
  backBtn.onclick = () => {
    const on = !P.back.on;
    if (player.playing) player.stop();
    read({ back: readBack(on) });
    if (on) loadBacking().then(fillStyles).then(() => refresh()).catch(() => {});
    refresh();
  };
  const setMix = (b, c, d) => { mxB.on.checked = b; mxC.on.checked = c; mxD.on.checked = d; read(); refresh(); };
  meChords.onclick = () => setMix(true, false, true);
  meSolo.onclick = () => setMix(true, true, true);
  myStylesBtn.onclick = async () => {
    if (player.playing) player.stop();
    const m = await import("./mystyles.js");
    await m.openMyStyles({ current: P.back.style, ts: P.ts, onUse: (id) => { read({ back: { ...readBack(), style: id } }); } });
    await fillStyles(); refresh();
  };
  // cambiar de estilo o de instrumentos mientras suena: se aplica al momento
  backRow.addEventListener("change", async (e) => {
    if (e.target === styleSel) await fillStyles();
    if (![mxB.sel, mxC.sel, mxD.sel, styleSel].includes(e.target) || !player.playing || !player.backing || !backMod) return;
    const prep = await backMod.prepare(player.ensureCtx(), P.back, P.ts);
    showSound(prep);
    player.backing?.setVoices?.(prep);
  });
  fullBtn.onclick = () => setFull(true);
  recBtn.onclick = () => { if (player.playing) player.stop(); api.record?.(); };
  ntRecBtn.onclick = () => { read(); if (player.playing) player.stop(); api.record?.(); };
  exitFull.onclick = () => setFull(false);
  swatches.addEventListener("click", (e) => { const b = e.target.closest(".pr-sw"); if (!b) return; read({ ccol: b.dataset.c }); refresh(); });
  // el desplegable de preajustes y la casilla del acompañamiento tienen su propia acción
  const own = (e) => e.target === preSel || e.target === backOnChk;
  panel.addEventListener("input", (e) => { if (P && !own(e)) { read(); refresh(); } });
  for (const ev of ["input", "change"]) rgapSel.addEventListener(ev, () => { gapIn.value = rgapSel.value; }); // 11.20: mismo ajuste que «Entre vueltas» (en el propio control, antes que el panel)
  panel.addEventListener("change", (e) => { if (P && !own(e)) { read(); refresh(); } });
  return {
    el: panel,
    open() {
      load(); panel.hidden = false;
      // 12a: si el último preajuste usado tenía tono o cejilla, se vuelve a poner (lo demás ya está guardado)
      const act = (P.presets || []).find(x => x.id === P.preset), ti = api.trInfo?.();
      if (act?.tr && ti?.has && (ti.k !== act.tr.k || ti.capo !== act.tr.capo)) api.setTr(act.tr.k, act.tr.capo);
      refresh(); if (!P.orig && !P.origTried) findOrig(false);
    },
    close() { player.stop(); if (signs) setSigns(false); if (full) setFull(false); panel.hidden = true; },
    isFull: () => full,
    setFull,
    signsOn: () => signs,
    isOpen: () => !panel.hidden,
    playing: () => player.playing,
    toggle: play,
    stop: () => player.stop(),
    refresh,
    setStart(n) { if (player.playing) player.stop(); startIn.value = n; read(); refresh(); },
    setMode(mode) { modeSel.value = mode; read(); refresh(); },
    // fase 9: lo que hay que tocar, tal como está ahora en el panel (para el vídeo)
    plan() { read(); const r = buildSeq(); const { a, b } = range(); return { ...r, a, b, P: sanitizePractice(P) }; },
  };
}
