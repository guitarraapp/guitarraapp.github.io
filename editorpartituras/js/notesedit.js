// Fase 14: panel para escribir notas en un pentagrama editable.
// Ocupa la parte de abajo de la pantalla; la hoja sigue visible encima y se actualiza a la vez.
// 11.22: compases por línea, selección de varias notas, copiar/cortar/pegar/duplicar, tresillos, ligaduras,
// dos voces, silencios de compás al escribir más adelante y números de traste en la TAB (alineados con las notas).
import { el, svg, clone, clamp, toast, dialog } from "./util.js";
import { helpBtn } from "./helpzones.js";
import { DURS, DUR_LABEL, KEYS, TS_LIST, MPL_MAX, buildNotes, sanitizeNotesObj, dia, fromDia, keyLabel, measureFill, loadVex,
  splitVoice, tsQuarters, evQuarters, suggestFret, cleanFret, notesTimeline, midiOfKey, keyAt, tsAt, capAt } from "./notes.js";
import { marksForm } from "./tools4.js";
import { NotesPlayer, audition } from "./notesplay.js";

const TOP_LINE = dia("f/5");
const ACC_BTNS = [["#", "♯", "Sostenido"], ["b", "♭", "Bemol"], ["n", "♮", "Becuadro"]];
const DUR_SYM = { w: "𝅝", h: "𝅗𝅥", q: "♩", 8: "♪", 16: "𝅘𝅥𝅯" };
let CLIP = null; // notas copiadas: duran mientras la app está abierta y valen para cualquier pentagrama
const PLAY = { voices: "both", click: 0, loop: 0, hear: 1 }; // ajustes de «Escuchar» (mientras la app está abierta)

// Abre el panel. onLive(o) se llama con cada cambio (para ver la hoja al momento).
// Devuelve el pentagrama nuevo con «Hecho», o null con «Cancelar».
// 11.25: readOnly = «solo escuchar» (móvil y tablet): se oye, se elige desde dónde y el bucle, pero no se cambia nada.
export async function openNotesEditor(start, { onLive, readOnly = false } = {}) {
  await loadVex();
  let o = sanitizeNotesObj(clone(start), start.id);
  // solo escuchar en una pantalla estrecha: como mucho 2 compases por línea, para que se lea (no se guarda)
  if (readOnly && window.innerWidth < 640 && (!o.mpl || o.mpl > 2)) o.mpl = 2;
  const orig = clone(o);
  const undo = [], redo = [];
  const cur = { d: "q", dot: 0, rest: 0, acc: "", add: 0, tp: 0 };
  let voice = 0;          // 0 = voz 1 (plicas arriba si hay dos voces) · 1 = voz 2 (plicas abajo)
  let sel = null;         // { a, b } índices de la voz activa (a ≤ b)
  let anchor = -1, selKey = -1, zoom = 1, done = null, last = -1; // last: la última que has puesto
  const evs = () => (voice ? (o.ev2 ||= []) : o.ev);
  let fretIn = null, fretAt = null; // casilla de traste abierta en la TAB: { v, i, s }

  /* ---------- controles ---------- */
  const sel_ = (opts, v, title) => { const s = el("select", { title }); for (const [k, t] of opts) s.append(el("option", { value: k, text: t, selected: String(k) === String(v) })); return s; };
  const clefSel = sel_([["g8", "Sol 8ª baja (guitarra)"], ["g", "Sol"]], o.clef, "Clave");
  const tsSel = sel_([...TS_LIST.map(t => [t, t]), ...(TS_LIST.includes(o.ts) ? [] : [[o.ts, o.ts]])], o.ts, "Compás");
  const keySel = sel_(KEYS, o.key, "Armadura");
  const mplSel = sel_([[0, "Automático"], ...Array.from({ length: MPL_MAX }, (_, i) => [i + 1, String(i + 1)])], o.mpl, "Compases en cada línea. Todos los compases miden lo mismo en todas las líneas; con 1 por línea, el compás ocupa toda la línea y se lee mejor");
  const mmIn = el("input", { type: "number", min: 1, max: 64, value: o.mm, title: "Compases que se ven aunque estén vacíos (para escribir o imprimir pauta)", style: { width: "56px" } });
  const spIn = el("input", { type: "number", min: 3, max: 16, step: 0.5, value: o.sp, title: "Tamaño en la hoja: separación entre líneas, en puntos", style: { width: "60px" } });
  const tabChk = el("input", { type: "checkbox" }); tabChk.checked = Boolean(o.tab);

  const btn = (text, title, onClick, cls = "") => { const b = el("button", { class: `btn ${cls}`.trim(), type: "button", text, title }); b.addEventListener("click", onClick); return b; };
  const durBtns = DURS.map(d => { const b = btn(`${DUR_SYM[d]} ${DUR_LABEL[d]}`, `${DUR_LABEL[d]} (tecla ${DURS.indexOf(d) + 1})`, () => setDur(d), "nt-dur"); b.dataset.d = d; return b; });
  const dotBtn = btn("· Puntillo", "Puntillo (tecla .)", () => toggleDot(), "nt-tog");
  const restBtn = btn("𝄽 Silencio", "Silencio en vez de nota (tecla 0)", () => toggleRest(), "nt-tog");
  const tpBtn = btn("³ Tresillo", "Tresillo (tecla T): con notas seleccionadas las agrupa de 3 en 3; si no, las siguientes que pongas van en tresillo hasta que lo quites", () => toggleTriplet(), "nt-tog");
  const tieBtn = btn("‿ Ligadura", "Ligadura de prolongación (tecla L): une la nota seleccionada (o la última que has puesto) con la siguiente de la misma altura", () => toggleTie(), "nt-tog");
  const accBtns = ACC_BTNS.map(([a, s, t]) => { const b = btn(s, `${t}: para la nota seleccionada o la siguiente que pongas`, () => setAcc(a), "nt-acc"); b.dataset.a = a; return b; });
  const addBtn = btn("+ Acorde", "Activo: al tocar una figura que ya está, se le añade otra nota encima o debajo (también con Mayús+clic)", () => { cur.add = cur.add ? 0 : 1; sync(); }, "nt-tog");
  const v1Btn = btn("Voz 1 ↑", "Voz 1: melodía. Con dos voces, plicas hacia arriba (tecla V cambia de voz)", () => setVoice(0), "nt-tog nt-v1");
  const v2Btn = btn("Voz 2 ↓", "Voz 2: bajo o acompañamiento, con plicas hacia abajo, en el mismo pentagrama (tecla V cambia de voz)", () => setVoice(1), "nt-tog nt-v2");
  const delBtn = btn("🗑", "Borra lo seleccionado (Supr). En un acorde, solo la nota marcada en rojo", () => del());
  const undoBtn = btn("↶", "Deshacer (Ctrl+Z)", () => doUndo());
  const redoBtn = btn("↷", "Rehacer (Ctrl+Y)", () => doRedo());
  const copyBtn = btn("⧉ Copiar", "Copia las notas seleccionadas (Ctrl+C). Para elegir varias: Mayús+clic en la última o Mayús+← →", () => copySel());
  const cutBtn = btn("✂ Cortar", "Corta las notas seleccionadas (Ctrl+X)", () => { if (copySel()) del(); });
  const pasteBtn = btn("📋 Pegar", "Pega detrás de lo seleccionado o, si no hay nada seleccionado, al final (Ctrl+V). Vale también en otro pentagrama y en la otra voz", () => paste());
  const dupBtn = btn("⧉→ Duplicar", "Repite lo seleccionado justo detrás (Ctrl+D). Pulsa otra vez para repetirlo de nuevo", () => duplicate());
  const upBtn = btn("▲", "Sube la nota marcada (o todas las seleccionadas) un grado (↑). También puedes arrastrarla con el dedo", () => moveKey(1), "nt-mv");
  const downBtn = btn("▼", "Baja la nota marcada (o todas las seleccionadas) un grado (↓). También puedes arrastrarla con el dedo", () => moveKey(-1), "nt-mv");
  const octUpBtn = btn("8ª▲", "Sube una octava (Mayús+↑)", () => moveKey(7), "nt-mv");
  const octDownBtn = btn("8ª▼", "Baja una octava (Mayús+↓)", () => moveKey(-7), "nt-mv");
  const measBtn = btn("▭ Compás", "Selecciona el compás entero de la nota seleccionada (o de la última). Mayús: suma el siguiente", (e) => selectMeasure(e.shiftKey));
  const zIn = btn("＋", "Ver más grande", () => { zoom = clamp(zoom * 1.25, 0.5, 4); draw(); });
  const zOut = btn("－", "Ver más pequeño", () => { zoom = clamp(zoom / 1.25, 0.5, 4); draw(); });
  const cancelBtn = btn("Cancelar", "Deja el pentagrama como estaba", () => finish(false));
  const okBtn = btn("✓ Hecho", "Guarda los cambios", () => finish(true), "primary");
  const playBtn = btn("▶ Escuchar", "Toca lo escrito (Espacio). Con una nota seleccionada, desde ella; con varias o un compás (▭), solo eso. La nota que suena se marca", () => togglePlay(), "nt-play-btn");
  const bpmIn = el("input", { type: "text", inputmode: "numeric", maxlength: 3, value: o.bpm || 80, title: "Tempo: negras por minuto (se guarda con el pentagrama)", style: { width: "48px", textAlign: "center" } });
  // 11.25: − y + para cambiar el tempo sin teclado (en el móvil escribir en la casilla daba problemas)
  const bpmStep = (d) => { bpmIn.value = clamp((Math.round(Number(bpmIn.value) || 80) + d), 20, 300); bpmIn.dispatchEvent(new Event("change")); };
  const bpmDown = btn("−5", "Más lento", () => bpmStep(-5), "nt-bpmbtn"), bpmUp = btn("+5", "Más rápido", () => bpmStep(5), "nt-bpmbtn");
  const measNextBtn = btn("▭+", "Suma al bucle el compás siguiente", () => selectMeasure(true));
  const closeBtn = btn("✕ Cerrar", "Cerrar", () => finish(false), "primary");
  const pvSel = sel_([["both", "Las dos voces"], ["0", "Solo voz 1"], ["1", "Solo voz 2"]], PLAY.voices, "Qué voz suena: así puedes tocar tú la otra");
  const clickChk = el("input", { type: "checkbox" }); clickChk.checked = Boolean(PLAY.click);
  const loopChk = el("input", { type: "checkbox" }); loopChk.checked = Boolean(PLAY.loop);
  const hearChk = el("input", { type: "checkbox" }); hearChk.checked = Boolean(PLAY.hear);
  const LET = [["c", "Do"], ["d", "Re"], ["e", "Mi"], ["f", "Fa"], ["g", "Sol"], ["a", "La"], ["b", "Si"]];
  const letBtns = LET.map(([l, n]) => btn(n, `${n}: pone esta nota con la figura elegida, en la octava más cercana a la anterior (tecla ${l.toUpperCase()}). Va detrás de lo seleccionado o al final`, () => letter(l), "nt-let"));
  const marksBtn = btn("𝄆 Compás…", "Del compás de la nota seleccionada (o de la última): cambio de compás o de armadura, repeticiones ‖: :‖, casillas 1.ª/2.ª, D.C., Fine, Coda… También suenan al escuchar y en ▶ Practicar", () => measureMarks());
  const info = el("div", { class: "nt-info muted" });
  const stage = el("div", { class: "nt-stage" });

  const lab = (t, c) => el("label", { class: "nt-f" }, el("span", { text: t }), c);
  const tempoBox = el("span", { class: "nt-f nt-tempo" }, el("span", { text: "♩=" }), bpmDown, bpmIn, bpmUp);
  const panel = readOnly ? el("div", { class: "nt-panel listen", role: "dialog", "aria-label": "Escuchar el pentagrama" },
    el("div", { class: "nt-row nt-head" }, el("strong", { text: "♫ Escuchar" }), el("span", { class: "muted small nt-ro-note", text: "Solo escuchar: no se cambia nada" }), el("span", { class: "nt-grow" }), zOut, zIn, helpBtn("notas"), closeBtn),
    el("div", { class: "nt-row nt-pal nt-playrow" }, playBtn, tempoBox, pvSel,
      el("label", { class: "nt-f check" }, clickChk, " Clic"), el("label", { class: "nt-f check" }, loopChk, " Bucle"), measBtn, measNextBtn),
    stage, info)
  : el("div", { class: "nt-panel", role: "dialog", "aria-label": "Escribir notas" },
    el("div", { class: "nt-row nt-head" },
      el("strong", { text: "♫ Pentagrama" }),
      lab("Clave", clefSel), lab("Compás", tsSel), lab("Armadura", keySel), lab("Compases", mmIn), lab("Por línea", mplSel), lab("Tamaño", spIn),
      el("label", { class: "nt-f check", title: "Una tablatura debajo, alineada compás a compás. Toca una cuerda bajo una nota para escribir su traste: el número va con la nota" }, tabChk, " TAB debajo"),
      el("span", { class: "nt-grow" }), zOut, zIn, helpBtn("notas")),
    el("div", { class: "nt-row nt-pal" }, ...durBtns, dotBtn, restBtn, tpBtn, tieBtn, el("span", { class: "nt-sep" }), ...accBtns, el("span", { class: "nt-sep" }), addBtn,
      el("span", { class: "nt-sep" }), v1Btn, v2Btn),
    el("div", { class: "nt-row nt-pal nt-playrow" }, playBtn, tempoBox, pvSel,
      el("label", { class: "nt-f check", title: "Clic de metrónomo (con un compás de entrada)" }, clickChk, " Clic"),
      el("label", { class: "nt-f check", title: "Repite sin parar lo que suena (ideal con un compás seleccionado)" }, loopChk, " Bucle"),
      el("label", { class: "nt-f check", title: "Suena cada nota al escribirla o moverla" }, hearChk, " Oír al escribir"),
      el("span", { class: "nt-sep" }), ...letBtns),
    el("div", { class: "nt-row nt-pal nt-ed" }, upBtn, downBtn, octUpBtn, octDownBtn, el("span", { class: "nt-sep" }), copyBtn, cutBtn, pasteBtn, dupBtn, measBtn, marksBtn, delBtn, el("span", { class: "nt-sep" }), undoBtn, redoBtn,
      el("span", { class: "nt-grow" }), cancelBtn, okBtn),
    stage, info);
  document.body.append(panel);
  document.body.classList.add("notes-editing");

  /* ---------- cambios ---------- */
  const snap = () => JSON.stringify({ o, sel, selKey, voice, anchor });
  function fixSel() {
    const L = evs();
    if (sel) { sel.a = clamp(sel.a, 0, L.length - 1); sel.b = clamp(sel.b, sel.a, L.length - 1); if (!L.length) sel = null; }
    const e = single();
    if (e) { if (e.r) selKey = -1; else if (selKey < 0 || selKey >= e.k.length) selKey = e.k.length - 1; } else selKey = -1;
  }
  function change(fn) {
    if (player.playing) player.stop();
    const before = snap();
    fn();
    o = sanitizeNotesObj(o, o.id);
    fixSel();
    if (snap() === before) { draw(); return; }
    undo.push(before); if (undo.length > 300) undo.shift();
    redo.length = 0;
    live(); draw();
  }
  function restore(s) { const v = JSON.parse(s); o = v.o; sel = v.sel; selKey = v.selKey; voice = v.voice || 0; anchor = v.anchor ?? -1; live(); draw(); }
  function doUndo() { const s = undo.pop(); if (!s) return; redo.push(snap()); restore(s); }
  function doRedo() { const s = redo.pop(); if (!s) return; undo.push(snap()); restore(s); }
  let raf = 0;
  function live() { if (!onLive) return; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => onLive(clone(o))); }

  const single = () => (sel && sel.a === sel.b ? evs()[sel.a] : null);
  const range = () => (sel ? evs().slice(sel.a, sel.b + 1) : []);
  const each = (fn) => change(() => range().forEach(fn));
  function setDur(d) { cur.d = d; if (sel) each(e => { if (e.ms) { delete e.ms; } e.d = d; }); else sync(); }
  function toggleDot() { if (sel) { const v = range()[0].dot ? 0 : 1; each(e => { if (!e.ms) e.dot = v; }); cur.dot = v; } else { cur.dot = cur.dot ? 0 : 1; sync(); } }
  function toggleTriplet() {
    if (sel) { const v = range()[0].tp ? 0 : 1; each(e => { if (!e.ms) { if (v) e.tp = 1; else delete e.tp; } }); }
    else { cur.tp = cur.tp ? 0 : 1; sync(); toast(cur.tp ? "Tresillo activado: las notas que pongas se agrupan de 3 en 3. Vuelve a pulsar para quitarlo." : "Tresillo desactivado", 3000); }
  }
  function toggleTie() {
    const L = evs();
    let a, b;
    if (sel) { a = sel.a; b = sel.a === sel.b ? sel.a : sel.b - 1; } else if (last >= 0 && last < L.length) { a = b = last; } else { toast("Selecciona la nota que quieres ligar con la siguiente."); return; }
    const v = L[a].ti ? 0 : 1;
    change(() => { for (let i = a; i <= b; i++) { if (v) L[i].ti = 1; else delete L[i].ti; } });
    if (v && !L[b + 1]) toast("Ligada: se unirá con la siguiente nota que pongas (de la misma altura).", 3000);
  }
  function toggleRest() {
    if (sel) {
      const toRest = !range()[0].r;
      each(e => {
        if (toRest && !e.r) { e._k = e.k[0]; e.r = 1; e.k = []; e.a = []; delete e.ti; }
        else if (!toRest && e.r) { e.r = 0; delete e.ms; e.k = [e._k || "b/4"]; e.a = [""]; }
        delete e._k;
      });
    } else { cur.rest = cur.rest ? 0 : 1; sync(); }
  }
  function setAcc(a) {
    const e = single();
    if (e && !e.r && selKey >= 0) change(() => { midKey = keyOfEv(e); const i = selKey, m0 = mid(e.k[i], e.a[i]); e.a[i] = e.a[i] === a ? "" : a; refret(e, [[m0, mid(e.k[i], e.a[i])]]); });
    else if (sel) { // varias figuras: se pone (o se quita) a todas sus notas
      const notes = range().filter(x => !x.r);
      if (!notes.length) return;
      const v = notes.every(x => x.a.every(y => y === a)) ? "" : a;
      each(x => { if (!x.r) remap(x, () => { x.a = x.a.map(() => v); }); });
    }
    else { cur.acc = cur.acc === a ? "" : a; sync(); }
  }
  // Al cambiar la altura de una nota, su número de traste se mueve lo mismo (en la misma cuerda): si subes un
  // semitono, el traste sube uno. Se mira qué nota del acorde va en cada cuerda por el propio número.
  // pairs: [[midi antes, midi después], …]
  let midKey = null; // armadura del compás de la figura que se está cambiando
  const mid = (k, a) => midiOfKey(o, k, a, midKey || o.key);
  const keyOfEv = (e) => { const i = evs().indexOf(e), q = R?.pos[voice]?.[i]; return keyAt(o, q ? q.mi : 0); };
  function refret(e, pairs) {
    if (!e?.f?.length || e.r || !pairs.length) return;
    midKey = null;
    const f = [];
    for (const [st, t] of e.f) {
      if (!/^\d+$/.test(t)) { f.push([st, t]); continue; }
      const n = Number(t), open = [0, 64, 59, 55, 50, 45, 40][st];
      let p = pairs.find(([a]) => a - open === n) || pairs.find(([a]) => ((a - open - n) % 12 + 12) % 12 === 0) || (pairs.length === 1 && e.k.length === 1 ? pairs[0] : null);
      if (!p) { f.push([st, t]); continue; }
      let nt = n + (p[1] - p[0]);
      if (nt < 0) nt += 12; else if (nt > 24) nt -= 12;
      if (nt >= 0 && nt <= 24) f.push([st, String(nt)]);
    }
    if (f.length) e.f = f; else delete e.f;
  }
  // cambia todas las notas de una figura a la vez, recalculando sus trastes
  function remap(e, fn) {
    midKey = keyOfEv(e);
    const before = e.k.map((k, j) => mid(k, e.a[j]));
    fn();
    refret(e, before.map((m, j) => [m, mid(e.k[j], e.a[j])]));
  }
  function del() {
    if (!sel) return;
    const e = single();
    change(() => {
      if (e && !e.r && e.k.length > 1 && selKey >= 0) { e.k.splice(selKey, 1); e.a.splice(selKey, 1); selKey = Math.min(selKey, e.k.length - 1); }
      else {
        const L = evs(); L.splice(sel.a, sel.b - sel.a + 1);
        const i = Math.min(sel.a, L.length - 1);
        sel = i >= 0 ? { a: i, b: i } : null; anchor = i; selKey = -1;
      }
    });
  }
  function moveKey(steps) {
    if (!sel) return;
    const e = single();
    if (e && !e.r && selKey >= 0) {
      change(() => {
        setKeyAt(e, selKey, fromDia(dia(e.k[selKey]) + steps));
      });
      hear(e, selKey);
    } else each(x => { if (!x.r) remap(x, () => { x.k = x.k.map(k => fromDia(dia(k) + steps)); }); }); // varias: se mueve todo (Mayús: una octava)
  }
  function setKeyAt(e, i, k) {
    if (e.k.includes(k) && e.k[i] !== k) return; // ya hay esa nota en el acorde
    midKey = keyOfEv(e);
    const m0 = mid(e.k[i], e.a[i]);
    e.k[i] = k;
    const pairs = e.k.map((kk, j) => [kk, e.a[j]]).sort((p, q) => dia(p[0]) - dia(q[0]));
    e.k = pairs.map(p => p[0]); e.a = pairs.map(p => p[1]);
    selKey = e.k.indexOf(k);
    refret(e, [[m0, mid(k, e.a[selKey])]]);
  }
  function selectEv(i, key = -1, extend = false) {
    const L = evs();
    if (i < 0 || i >= L.length) { sel = null; selKey = -1; draw(); return; }
    if (extend && sel) { const a0 = anchor >= 0 ? anchor : sel.a; sel = { a: Math.min(a0, i), b: Math.max(a0, i) }; selKey = -1; }
    else { sel = { a: i, b: i }; anchor = i; const e = L[i]; selKey = e && !e.r ? (key >= 0 ? key : e.k.length - 1) : -1; if (e) { cur.d = e.d; cur.dot = e.dot; } }
    last = i;
    draw();
  }
  function setVoice(v) {
    if (voice === v) return;
    voice = v; sel = null; selKey = -1; anchor = -1; last = evs().length - 1;
    draw();
    if (v === 1 && !(o.ev2 || []).length) toast("Voz 2: escribe el bajo o el acompañamiento. Toca el compás donde empieza; los compases anteriores se rellenan con silencios.", 5500);
  }

  /* ---------- 11.24: escribir con letras ---------- */
  // La nota va en la octava más cercana a la anterior (o a la seleccionada). Con «+ Acorde», se añade a la seleccionada.
  function letter(l) {
    const L = evs();
    const refE = sel ? L[sel.b] : [...L].reverse().find(x => !x.r);
    const ref = refE && !refE.r ? dia(refE.k[selKey >= 0 && sel && sel.a === sel.b ? selKey : refE.k.length - 1]) : dia("b/4");
    let best = null;
    for (let oc = 2; oc <= 7; oc++) { const k = `${l}/${oc}`, d = Math.abs(dia(k) - ref); if (!best || d < best.d) best = { k, d }; }
    const k = best.k;
    const e = single();
    if (cur.add && e && !e.r) {
      if (e.k.includes(k)) return;
      change(() => { e.k.push(k); e.a.push(cur.acc); selKey = -1; });
      cur.acc = ""; draw(); hear(e); return;
    }
    const ne = cur.rest ? { d: cur.d, dot: cur.dot, r: 1, k: [], a: [] } : { d: cur.d, dot: cur.dot, r: 0, k: [k], a: [cur.acc] };
    if (cur.tp) ne.tp = 1;
    const at = sel ? sel.b + 1 : L.length;
    change(() => { evs().splice(at, 0, ne); sel = { a: at, b: at }; anchor = at; selKey = ne.r ? -1 : 0; });
    last = at; cur.acc = ""; draw();
    if (!ne.r) hear(evs()[at]);
  }
  /* ---------- 11.24: marcas del compás (cambios, repeticiones, saltos) ---------- */
  async function measureMarks() {
    closeFret(true);
    const L = evs(), ms = splitVoice(o, voice);
    const at = sel ? sel.a : clamp(last, 0, L.length - 1);
    let mi = Math.max(0, ms.findIndex(m => m.includes(at)));
    if (!L.length) mi = 0;
    const entry = o.ch?.[mi] || {};
    const form = marksForm(entry, { ts: tsAt(o, mi), bpm: o.bpm || 80 });
    const keySel = sel_([["", `Sin cambio (${KEYS.find(k => k[0] === keyAt(o, Math.max(0, mi - 1)))?.[1] || ""})`], ...KEYS], entry.key || "", "Armadura desde este compás");
    const body = el("div", {}, el("p", { class: "muted small", text: `Compás ${mi + 1}. Lo que pongas aquí se dibuja en el pentagrama, suena al escuchar y vale en ▶ Practicar.` }),
      el("label", { class: "f3-field" }, "Armadura desde aquí ", keySel), form.el);
    const r = await dialog({ title: `Compás ${mi + 1}`, help: "notas", body, wide: true, buttons: [{ label: "Quitar todo", value: "clear" }, { label: "Cancelar", value: null }, { label: "Guardar", primary: true, value: "ok" }] });
    if (!r) return;
    if (form.badTs()) toast("El compás debe escribirse como 3/4, 6/8, 12/8…");
    change(() => {
      const ch = { ...(o.ch || {}) };
      const e = r === "clear" ? {} : form.read();
      if (r !== "clear" && keySel.value) e.key = keySel.value;
      if (Object.keys(e).length) ch[mi] = e; else delete ch[mi];
      if (Object.keys(ch).length) o.ch = ch; else delete o.ch;
    });
  }

  /* ---------- copiar, pegar, duplicar, compás ---------- */
  function copySel() {
    if (!sel) { toast("Selecciona antes las notas: toca la primera y Mayús+clic en la última (o ▭ Compás)."); return false; }
    CLIP = clone(range());
    toast(`${CLIP.length} figura${CLIP.length > 1 ? "s" : ""} copiada${CLIP.length > 1 ? "s" : ""}. Pega con Ctrl+V o 📋 Pegar.`, 2500);
    sync(); return true;
  }
  function insertAt(at, items) {
    change(() => { evs().splice(at, 0, ...clone(items)); sel = { a: at, b: at + items.length - 1 }; anchor = at; selKey = -1; });
    last = at + items.length - 1;
  }
  function paste() {
    if (!CLIP?.length) { toast("No hay notas copiadas."); return; }
    const L = evs();
    insertAt(sel ? sel.b + 1 : L.length, CLIP); // detrás de lo seleccionado; sin nada seleccionado, al final
    toast("Pegado. Las notas pegadas quedan seleccionadas: ▲ ▼ las suben o bajan todas; toca una para cambiar solo esa.", 3500);
  }
  function duplicate() {
    if (!sel) { toast("Selecciona antes lo que quieres repetir."); return; }
    insertAt(sel.b + 1, range());
  }
  function selectMeasure(addNext = false) {
    const L = evs(); if (!L.length) return;
    const ms = splitVoice(o, voice);
    const at = sel ? sel.b : clamp(last, 0, L.length - 1);
    let mi = ms.findIndex(m => m.includes(at)); if (mi < 0) return;
    if (addNext && sel) { mi = Math.min(ms.length - 1, mi + 1); sel = { a: sel.a, b: ms[mi][ms[mi].length - 1] }; }
    else { const m0 = sel ? ms.findIndex(m => m.includes(sel.a)) : mi; sel = { a: ms[m0][0], b: ms[mi][ms[mi].length - 1] }; }
    anchor = sel.a; selKey = -1; last = sel.b; draw();
  }

  /* ---------- escuchar ---------- */
  const player = new NotesPlayer();
  // suena la nota (o el acorde) al escribirla o moverla, con las alteraciones del compás
  function hear(e, key = -1) {
    if (!PLAY.hear || !e || e.r) return;
    const L = evs(), i = L.indexOf(e);
    const T = notesTimeline(o), te = T.ev.find(x => x.v === voice && x.i === i);
    const ms = te ? te.notes.map(n => n.m) : e.k.map((k, j) => midiOfKey(o, k, e.a[j]));
    audition(key >= 0 && ms[key] != null ? [ms[key]] : ms);
  }
  function playRange() {
    const T = notesTimeline(o);
    if (!sel) return { from: 0, to: T.len };
    const ea = T.ev.find(x => x.v === voice && x.i === sel.a), eb = ea && T.ev.find(x => x.v === voice && x.i === sel.b && x.t >= ea.t);
    if (!ea || !eb) return { from: 0, to: T.len };
    return sel.a === sel.b ? { from: ea.t, to: T.len } : { from: ea.t, to: eb.t + eb.q };
  }
  async function togglePlay() {
    if (player.playing) { player.stop(); return; }
    closeFret(true);
    if (!o.ev.length && !(o.ev2 || []).length) { toast("Escribe antes alguna nota."); return; }
    const { from, to } = playRange();
    playBtn.disabled = true; playBtn.textContent = "… Preparando";
    try {
      const ok = await player.start({ o: clone(o), bpm: o.bpm || 80, from, to, loop: PLAY.loop, click: PLAY.click, countIn: 1,
        voices: PLAY.voices === "both" ? [true, true] : [PLAY.voices === "0", PLAY.voices === "1"],
        onFrame: (on) => showPlaying(on), onEnd: () => { showPlaying([]); syncPlay(); } });
      if (!ok) toast("No hay nada que tocar en lo seleccionado.");
      else if (player.g && !player.g.real) toast("Suena la guitarra básica: los sonidos reales no están instalados en tu web (carpeta «sonidos»).", 4500);
    } catch (e) { toast("No se pudo preparar el sonido: " + e.message); }
    playBtn.disabled = false; syncPlay();
  }
  function syncPlay() { playBtn.textContent = player.playing ? "■ Parar" : "▶ Escuchar"; playBtn.classList.toggle("on", player.playing); }
  let playG = null, playKey = "";
  function showPlaying(on) {
    const key = on.map(x => x.v + ":" + x.i).join(",");
    if (key === playKey && playG?.isConnected) return;
    playKey = key; playG?.remove(); playG = null;
    if (!on.length || !svgEl) return;
    playG = svg("g", { class: "nt-playing", "pointer-events": "none" });
    let firstLine = null;
    for (const { v, i } of on) {
      const q = R.pos[v][i]; if (!q) continue;
      const L = R.lines[q.li]; firstLine ??= L;
      playG.append(svg("rect", { x: q.x - 9, y: L.top - 8, width: 18, height: L.bottom - L.top + 16, rx: 4, fill: v ? "#f08c3a" : "#2f9e44", "fill-opacity": 0.22 }));
      for (const y of q.ys || []) playG.append(svg("circle", { cx: q.x, cy: y, r: 7, fill: "none", stroke: v ? "#d9480f" : "#2b8a3e", "stroke-width": 2 }));
    }
    svgEl.append(playG);
    if (firstLine) { // que se vea la línea que suena
      const y0 = (firstLine.top - 30) * scale, y1 = (firstLine.bottom + 30) * scale;
      if (y0 < stage.scrollTop || y1 > stage.scrollTop + stage.clientHeight) stage.scrollTo({ top: Math.max(0, y0), behavior: "smooth" });
    }
  }
  bpmIn.addEventListener("change", () => {
    const v = clamp(Math.round(Number(bpmIn.value) || 80), 20, 300); bpmIn.value = v;
    o.bpm = v; if (!readOnly) live();
    if (player.playing) { player.stop(); togglePlay(); }
  });
  const replay = () => { if (player.playing) { player.stop(); togglePlay(); } };
  pvSel.addEventListener("change", () => { PLAY.voices = pvSel.value; replay(); });
  clickChk.addEventListener("change", () => { PLAY.click = clickChk.checked ? 1 : 0; replay(); });
  loopChk.addEventListener("change", () => { PLAY.loop = loopChk.checked ? 1 : 0; replay(); });
  hearChk.addEventListener("change", () => { PLAY.hear = hearChk.checked ? 1 : 0; });

  /* ---------- dibujo ---------- */
  let R = null, svgEl = null, scale = 1;
  function draw() {
    R = buildNotes(o, { sel: sel ? { v: voice, a: sel.a, b: sel.b } : null, selKey, guides: !readOnly });
    const W = o.w / R.k;
    const avail = Math.max(300, stage.clientWidth - 24);
    scale = (avail / W) * zoom;
    svgEl = svg("svg", { class: "nt-svg", viewBox: `-4 -4 ${W + 8} ${R.H + 8}`, width: Math.round((W + 8) * scale), height: Math.round((R.H + 8) * scale) });
    // compases incompletos de la voz activa: fondo suave
    const fill = measureFill(o, voice);
    R.lines.forEach(L => L.ms.forEach(m => {
      const f = fill[m.mi];
      if (f && f.idx.length && Math.abs(f.q - f.cap) > 1e-6) svgEl.append(svg("rect", { x: m.x0 - 4, y: L.top - 6, width: Math.max(4, m.x1 - m.x0), height: L.bottom - L.top + 12, fill: f.q > f.cap ? "#fde2e0" : "#fff4d6" }));
    }));
    svgEl.append(R.g.cloneNode(true));
    svgEl.append(svg("rect", { x: -4, y: -4, width: W + 8, height: R.H + 8, fill: "transparent", class: "nt-hit" }));
    svgEl.addEventListener("pointerdown", onDown);
    svgEl.addEventListener("pointermove", onHover);
    svgEl.addEventListener("pointerleave", () => ghost?.remove());
    stage.innerHTML = ""; stage.append(svgEl);
    playKey = "";
    if (fretIn) placeFretInput();
    sync();
  }
  function sync() {
    const e = single();
    durBtns.forEach(b => b.classList.toggle("on", b.dataset.d === (e ? e.d : cur.d) && !e?.ms));
    dotBtn.classList.toggle("on", Boolean(e ? e.dot : cur.dot));
    restBtn.classList.toggle("on", Boolean(e ? e.r : cur.rest));
    tpBtn.classList.toggle("on", Boolean(sel ? range()[0]?.tp : cur.tp));
    tieBtn.classList.toggle("on", Boolean(e ? e.ti : false));
    const accNow = e && !e.r && selKey >= 0 ? e.a[selKey] : cur.acc;
    accBtns.forEach(b => b.classList.toggle("on", b.dataset.a === accNow));
    addBtn.classList.toggle("on", Boolean(cur.add));
    v1Btn.classList.toggle("on", voice === 0); v2Btn.classList.toggle("on", voice === 1);
    delBtn.disabled = !sel; copyBtn.disabled = !sel; cutBtn.disabled = !sel; dupBtn.disabled = !sel; pasteBtn.disabled = !CLIP?.length;
    const canMove = Boolean(sel) && range().some(x => !x.r);
    [upBtn, downBtn, octUpBtn, octDownBtn].forEach(b => { b.disabled = !canMove; });
    undoBtn.disabled = !undo.length; redoBtn.disabled = !redo.length;
    const bad = [0, 1].reduce((s, v) => s + measureFill(o, v).filter(f => f.idx.length && Math.abs(f.q - f.cap) > 1e-6).length, 0);
    const tight = R?.lines.some(L => L.ms.some(m => m.tight));
    const fig = (x) => x.ms ? "silencio de compás" : x.r ? `silencio de ${DUR_LABEL[x.d].toLowerCase()}${x.dot ? " con puntillo" : ""}` : `${x.k.map((k, i) => keyLabel(k, x.a[i])).join(" + ")} · ${DUR_LABEL[x.d].toLowerCase()}${x.dot ? " con puntillo" : ""}${x.tp ? " (tresillo)" : ""}${x.ti ? " ligada" : ""}`;
    const vtxt = (o.ev2 || []).length || voice ? `Voz ${voice + 1}. ` : "";
    let t;
    if (readOnly) {
      info.textContent = sel ? (sel.a === sel.b ? `Desde: ${fig(e)}. ▶ Escuchar empieza aquí. ▭ Compás para repetir solo ese compás (▭+ suma el siguiente).` : `${sel.b - sel.a + 1} figuras elegidas: ▶ Escuchar toca solo eso (con Bucle, sin parar).`)
        : "Toca una nota para empezar desde ella. Desliza el dedo para ver otras líneas.";
      return;
    }
    if (sel && sel.a !== sel.b) t = `${vtxt}${sel.b - sel.a + 1} figuras seleccionadas: Ctrl+C copia, Ctrl+D duplica, Supr borra, ↑ ↓ las suben o bajan (Mayús: octava), los botones de figura las cambian todas. `;
    else if (e) t = `${vtxt}Seleccionada: ${fig(e)}. ←/→ otra · Mayús+←/→ o Mayús+clic: varias · ↑/↓ la sube o baja (Mayús: octava) · Supr la borra · Esc deja de seleccionar. `;
    else t = `${vtxt}Siguiente: ${cur.rest ? "silencio de " : ""}${DUR_LABEL[cur.d].toLowerCase()}${cur.dot ? " con puntillo" : ""}${cur.tp ? " en tresillo" : ""}${cur.acc ? " " + ({ "#": "♯", b: "♭", n: "♮" })[cur.acc] : ""}. Toca el pentagrama a la altura de la nota · toca una nota para cambiarla${o.tab ? " · toca una cuerda de la TAB bajo una nota para su traste" : ""}. `;
    info.textContent = t + (bad ? `${bad} compás${bad > 1 ? "es" : ""} sin completar (en color). ` : "") + (tight ? "Con tantos compases por línea las notas van apretadas: prueba con menos." : "");
  }

  /* ---------- ratón ---------- */
  function toUnits(evt) {
    const pt = svgEl.createSVGPoint(); pt.x = evt.clientX; pt.y = evt.clientY;
    return pt.matrixTransform(svgEl.getScreenCTM().inverse());
  }
  function lineAt(y) { // la línea (sistema) donde cae y
    let li = 0;
    R.lines.forEach((L, i) => { if (y >= L.y - 2) li = i; });
    return li;
  }
  const inTab = (L, y) => Boolean(o.tab && L.tab && y > (L.bottom + L.tab.ys[0]) / 2);
  const pitchAt = (L, y) => fromDia(TOP_LINE - Math.round((y - L.top) / 5));
  function measureAt(L, x) { let mi = L.ms[0]?.mi ?? 0; for (const m of L.ms) if (x >= (m.x0 - 14)) mi = m.mi; return mi; }
  function hitEv(v, li, x, y = null) {
    let best = -1, bd = 9;
    R.pos[v].forEach((p, i) => {
      if (!p || p.li !== li) return;
      const d = Math.abs(x - p.x);
      if (y !== null && !p.ys.some(yy => Math.abs(yy - y) < 9)) return;
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }
  let ghost = null;
  function onHover(evt) {
    if (readOnly || !R.lines.length) return;
    const p = toUnits(evt), li = lineAt(p.y), L = R.lines[li];
    ghost?.remove();
    ghost = svg("g", { class: "nt-ghost", "pointer-events": "none" });
    if (inTab(L, p.y)) {
      const s = L.tab.ys.reduce((b, y, i) => (Math.abs(y - p.y) < Math.abs(L.tab.ys[b] - p.y) ? i : b), 0);
      const col = nearestCol(li, p.x, s + 1);
      if (col) ghost.append(svg("rect", { x: col.x - 7, y: L.tab.ys[s] - 6, width: 14, height: 12, rx: 2, fill: "#1d6fd6", "fill-opacity": 0.25 }));
      svgEl.append(ghost); return;
    }
    const k = pitchAt(L, p.y);
    const y = L.top + (TOP_LINE - dia(k)) * 5;
    ghost.append(svg("ellipse", { cx: p.x, cy: y, rx: 6, ry: 4.4, fill: voice ? "#b0561b" : "#1d6fd6", "fill-opacity": 0.35 }));
    const t = svg("text", { x: p.x + 10, y: y - 6, "font-size": 9, fill: voice ? "#b0561b" : "#1d6fd6", "font-family": "Helvetica, Arial, sans-serif" });
    t.textContent = cur.rest ? "silencio" : keyLabel(k, cur.acc);
    if (hitEv(voice, li, p.x) >= 0) t.textContent = cur.add ? `+ ${keyLabel(k, cur.acc)}` : "seleccionar";
    ghost.append(t);
    svgEl.append(ghost);
  }
  function onDown(evt) {
    if (readOnly) { // solo escuchar: un toque elige la nota (y suena); deslizar mueve la vista
      const x0 = evt.clientX, y0 = evt.clientY, t0 = Date.now();
      const up = (ev) => {
        document.removeEventListener("pointerup", up);
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 10 || Date.now() - t0 > 700 || !R.lines.length) return;
        const p = toUnits(ev), li = lineAt(p.y);
        let v = voice, hit = hitEv(voice, li, p.x);
        if ((o.ev2 || []).length) { const other = hitEv(1 - voice, li, p.x, p.y); if (other >= 0 && (hit < 0 || hitEv(voice, li, p.x, p.y) < 0)) { v = 1 - voice; hit = other; } }
        if (hit < 0) { sel = null; selKey = -1; draw(); return; }
        voice = v; selectEv(hit, -1);
        if (!player.playing) { const e = evs()[hit]; if (!e.r) audition(notesTimeline(o).ev.find(x => x.v === voice && x.i === hit)?.notes.map(n => n.m) || []); }
      };
      document.addEventListener("pointerup", up);
      return;
    }
    evt.preventDefault();
    if (!R.lines.length) return;
    const p = toUnits(evt), li = lineAt(p.y), L = R.lines[li];
    if (inTab(L, p.y)) { openFret(li, p); return; }
    closeFret(true);
    const k = pitchAt(L, p.y);
    let hit = hitEv(voice, li, p.x);
    if (hit < 0 && (o.ev2 || []).length) { // nota de la otra voz: cambia de voz y la selecciona
      const other = hitEv(1 - voice, li, p.x, p.y);
      if (other >= 0) { voice = 1 - voice; sel = null; selectEv(other, -1); return; }
    }
    if (hit >= 0) {
      const e = evs()[hit];
      if (evt.shiftKey && sel && !cur.add && (sel.a !== hit || sel.b !== hit)) { selectEv(hit, -1, true); return; } // Mayús+clic en otra nota: selecciona de una a otra
      if ((cur.add || evt.altKey || (evt.shiftKey && (!sel || (sel.a === hit && sel.b === hit)))) && !e.r) {
        if (e.k.includes(k)) { selectEv(hit, e.k.indexOf(k)); return; }
        change(() => { e.k.push(k); e.a.push(cur.acc); sel = null; selKey = -1; });
        last = hit; cur.acc = ""; draw(); hear(evs()[hit]);
        return;
      }
      let key = -1;
      if (!e.r) { let bd = Infinity; e.k.forEach((kk, i) => { const d = Math.abs(dia(kk) - dia(k)); if (d < bd) { bd = d; key = i; } }); }
      selectEv(hit, key);
      if (!e.r && key >= 0) startDrag(evt, hit, li);
      return;
    }
    placeNew(li, L, p, k);
  }
  // Arrastrar una nota arriba o abajo (con el dedo o el ratón) cambia su altura. Un solo paso para deshacer.
  function startDrag(evt, i, li) {
    const y0 = evt.clientY, before = snap();
    let moved = false;
    const mv = (ev) => {
      if (!moved && Math.abs(ev.clientY - y0) < 6) return;
      moved = true;
      const e = evs()[i]; if (!e || e.r || selKey < 0) return;
      const k = pitchAt(R.lines[li], toUnits(ev).y);
      if (k === e.k[selKey]) return;
      setKeyAt(e, selKey, k);
      o = sanitizeNotesObj(o, o.id); fixSel(); live(); draw();
      hear(evs()[i], selKey);
    };
    const up = () => {
      document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up); document.removeEventListener("pointercancel", up);
      if (moved && snap() !== before) { undo.push(before); if (undo.length > 300) undo.shift(); redo.length = 0; sync(); }
    };
    document.addEventListener("pointermove", mv); document.addEventListener("pointerup", up); document.addEventListener("pointercancel", up);
  }
  // Nota nueva donde has tocado. Si el compás está más adelante que lo escrito, los compases de en medio se rellenan con silencios.
  function placeNew(li, L, p, k) {
    const list = evs();
    const mi = measureAt(L, p.x);
    const ms = splitVoice(o, voice);
    const cap = capAt(o, Math.max(0, ms.length - 1));
    const lastFull = !ms.length || ms[ms.length - 1].reduce((s, i) => s + evQuarters(list[i], cap), 0) >= cap - 1e-6;
    const endMi = lastFull ? ms.length : ms.length - 1;
    const ne = cur.rest ? { d: cur.d, dot: cur.dot, r: 1, k: [], a: [] } : { d: cur.d, dot: cur.dot, r: 0, k: [k], a: [cur.acc] };
    if (cur.tp) ne.tp = 1;
    const wasSel = Boolean(sel);
    let at;
    if (mi > endMi && lastFull) {
      const pad = mi - endMi;
      change(() => { for (let j = 0; j < pad; j++) list.push({ d: "w", r: 1, ms: 1, dot: 0, k: [], a: [] }); list.push(ne); sel = null; selKey = -1; });
      at = evs().length - 1;
      if (pad) toast(`${pad} compás${pad > 1 ? "es" : ""} de silencio delante. Si no los quieres, selecciónalos y Supr.`, 3500);
    } else {
      // el compás tocado tiene solo un silencio de compás: la nota lo sustituye
      const here = ms[mi] || [];
      if (here.length === 1 && list[here[0]].ms) { at = here[0]; change(() => { list.splice(at, 1, ne); sel = null; selKey = -1; }); }
      else {
        at = list.length;
        const inLine = R.pos[voice].map((q, i) => ({ q, i })).filter(z => z.q && z.q.li === li);
        const right = inLine.find(z => z.q.x > p.x);
        if (right) at = right.i;
        else if (inLine.length) at = inLine[inLine.length - 1].i + 1;
        else { const next = R.pos[voice].findIndex(q => q && q.li > li); if (next >= 0) at = next; }
        change(() => { list.splice(at, 0, ne); sel = null; selKey = -1; });
        if (mi > endMi && !lastFull) toast(`Antes completa el compás ${ms.length}: la nota ha ido ahí.`, 3000);
      }
    }
    last = at; cur.acc = ""; draw();
    if (!ne.r) hear(evs()[at]);
    if (wasSel) toast("Nota puesta. Para cambiar una que ya está, tócala primero.", 2500);
  }

  /* ---------- números de traste en la TAB del panel ---------- */
  function cols(li) { // figuras de la línea, de izquierda a derecha (las dos voces)
    const out = [];
    for (let v = 0; v < 2; v++) R.pos[v].forEach((q, i) => { if (q && (li == null || q.li === li)) out.push({ v, i, x: q.x, li: q.li }); });
    return out.sort((a, b) => a.li - b.li || a.x - b.x || a.v - b.v);
  }
  function nearestCol(li, x, s) {
    let best = null;
    for (const c of cols(li)) { let d = Math.abs(c.x - x); if (R.two) d += c.v === 0 ? (s >= 4 ? 1.5 : 0) : (s <= 3 ? 1.5 : 0); if (!best || d < best.d) best = { ...c, d }; }
    return best && best.d < 40 ? best : null;
  }
  const evOf = (v, i) => (v ? o.ev2 || [] : o.ev)[i];
  function openFret(li, p) {
    closeFret(true);
    const L = R.lines[li];
    const s = L.tab.ys.reduce((b, y, i) => (Math.abs(y - p.y) < Math.abs(L.tab.ys[b] - p.y) ? i : b), 0) + 1;
    const c = nearestCol(li, p.x, s);
    if (!c) { toast("Primero escribe la nota en el pentagrama; luego toca su cuerda en la TAB."); return; }
    showFret(c.v, c.i, s);
  }
  function showFret(v, i, s) {
    fretAt = { v, i, s };
    const e = evOf(v, i);
    const curT = e?.f?.find(f => f[0] === s)?.[1] || "";
    fretIn = el("input", { class: "nt-fret", type: "text", maxlength: 4, value: curT || suggestFret(o, e, s, keyAt(o, R?.pos[v]?.[i]?.mi ?? 0)), title: "Número de traste. Intro o Tab: siguiente nota · ↑ ↓: otra cuerda · vacío: lo quita · Esc: cerrar", inputmode: "numeric" });
    stage.style.position = "relative";
    stage.append(fretIn);
    placeFretInput();
    fretIn.addEventListener("keydown", ev => {
      ev.stopPropagation();
      if (ev.key === "Enter" || ev.key === "Tab") { ev.preventDefault(); stepFret(ev.shiftKey ? -1 : 1); }
      else if (ev.key === "Escape") { ev.preventDefault(); closeFret(false); }
      else if (ev.key === "ArrowUp" || ev.key === "ArrowDown") { ev.preventDefault(); const a = { ...fretAt }; saveFret(); const ns = clamp(a.s + (ev.key === "ArrowUp" ? -1 : 1), 1, 6); removeFretIn(); showFret(a.v, a.i, ns); }
    });
    fretIn.addEventListener("blur", () => setTimeout(() => { if (fretIn && document.activeElement !== fretIn) closeFret(true); }, 120));
    fretIn.focus(); fretIn.select();
  }
  function placeFretInput() {
    if (!fretIn || !fretAt || !R) return;
    const q = R.pos[fretAt.v][fretAt.i]; if (!q) { removeFretIn(); return; }
    const L = R.lines[q.li]; if (!L.tab) { removeFretIn(); return; }
    if (!fretIn.isConnected) stage.append(fretIn);
    const sr = svgEl.getBoundingClientRect(), gr = stage.getBoundingClientRect(); // (un <svg> no tiene offsetLeft)
    const ox = sr.left - gr.left + stage.scrollLeft, oy = sr.top - gr.top + stage.scrollTop;
    const sx = (q.x + 4) * scale + ox, sy = (L.tab.ys[fretAt.s - 1] + 4) * scale + oy;
    const w = Math.max(26, 15 * scale * 1.6), h = Math.max(20, 13 * scale * 1.2);
    Object.assign(fretIn.style, { position: "absolute", left: `${sx - w / 2}px`, top: `${sy - h / 2}px`, width: `${w}px`, height: `${h}px`, fontSize: `${Math.max(12, 11 * scale)}px` });
  }
  function saveFret() {
    if (!fretIn || !fretAt) return;
    const t = cleanFret(fretIn.value), { v, i, s } = fretAt;
    const e = evOf(v, i); if (!e) return;
    const curT = e.f?.find(f => f[0] === s)?.[1] || "";
    if (t === curT) return;
    if (fretIn.value.trim() && !t) toast("Traste no válido: usa números (0-24), x, (5), <12> o 5h7.", 3000);
    change(() => {
      const ee = evOf(v, i); const f = (ee.f || []).filter(x => x[0] !== s);
      if (t) f.push([s, t]);
      if (f.length) ee.f = f; else delete ee.f;
    });
  }
  function removeFretIn() { fretIn?.remove(); fretIn = null; }
  function closeFret(save) { if (!fretIn) return; if (save) saveFret(); removeFretIn(); fretAt = null; }
  function stepFret(dir) {
    const a = { ...fretAt }; saveFret();
    const all = cols(null); const k = all.findIndex(c => c.v === a.v && c.i === a.i);
    const nx = all[k + dir];
    removeFretIn();
    if (nx) showFret(nx.v, nx.i, a.s); else fretAt = null;
  }

  /* ---------- teclado ---------- */
  function onKey(e) {
    const t = e.target;
    if (t instanceof HTMLElement && ["INPUT", "SELECT", "TEXTAREA"].includes(t.tagName) && panel.contains(t)) { if (!t.classList.contains("nt-fret")) e.stopPropagation(); return; } // la casilla de traste tiene su propio manejo; el resto, solo la casilla
    if (document.querySelector(".modal-backdrop")) return;
    const k = e.key, ctrl = e.ctrlKey || e.metaKey, L = evs();
    let used = true;
    if (readOnly && !(k === " " || k === "Escape" || k === "ArrowLeft" || k === "ArrowRight")) { e.stopPropagation(); return; }
    if (ctrl && k.toLowerCase() === "z") { e.shiftKey ? doRedo() : doUndo(); }
    else if (ctrl && k.toLowerCase() === "y") doRedo();
    else if (ctrl && k.toLowerCase() === "c") copySel();
    else if (ctrl && k.toLowerCase() === "x") { if (copySel()) del(); }
    else if (ctrl && k.toLowerCase() === "v") paste();
    else if (ctrl && k.toLowerCase() === "d") duplicate();
    else if (ctrl && k.toLowerCase() === "a") { if (L.length) { sel = { a: 0, b: L.length - 1 }; anchor = 0; selKey = -1; draw(); } }
    else if (k === " ") togglePlay();
    else if (k === "Escape") { if (player.playing) player.stop(); else if (sel) { sel = null; selKey = -1; draw(); } else if (readOnly) finish(false); }
    else if (k === "Delete" || k === "Backspace") del();
    else if (k === "ArrowLeft" || k === "ArrowRight") {
      if (L.length) {
        const dir = k === "ArrowLeft" ? -1 : 1;
        const from = sel ? (e.shiftKey ? (anchor === sel.a ? sel.b : sel.a) : dir < 0 ? sel.a : sel.b) : clamp(last, 0, L.length - 1);
        selectEv(sel ? clamp(from + dir, 0, L.length - 1) : from, -1, e.shiftKey && Boolean(sel));
      }
    }
    else if (k === "ArrowUp") moveKey(e.shiftKey ? 7 : 1);
    else if (k === "ArrowDown") moveKey(e.shiftKey ? -7 : -1);
    else if (!ctrl && /^[1-5]$/.test(k)) setDur(DURS[Number(k) - 1]);
    else if (!ctrl && k === ".") toggleDot();
    else if (!ctrl && k === "0") toggleRest();
    else if (!ctrl && !e.altKey && /^[a-gA-G]$/.test(k)) letter(k.toLowerCase());
    else if (!ctrl && k.toLowerCase() === "t") toggleTriplet();
    else if (!ctrl && k.toLowerCase() === "l") toggleTie();
    else if (!ctrl && k.toLowerCase() === "v") setVoice(1 - voice);
    else used = false;
    if (used) { e.preventDefault(); e.stopPropagation(); }
    else e.stopPropagation(); // con el panel abierto, los atajos del editor no actúan sobre la hoja
  }
  document.addEventListener("keydown", onKey, true);

  /* ---------- ajustes del pentagrama ---------- */
  clefSel.addEventListener("change", () => change(() => { o.clef = clefSel.value; }));
  tsSel.addEventListener("change", () => change(() => { o.ts = tsSel.value; }));
  keySel.addEventListener("change", () => change(() => { o.key = keySel.value; }));
  mplSel.addEventListener("change", () => change(() => { o.mpl = clamp(Math.round(Number(mplSel.value) || 0), 0, MPL_MAX); }));
  mmIn.addEventListener("change", () => change(() => { o.mm = clamp(Math.round(Number(mmIn.value) || 1), 1, 64); }));
  spIn.addEventListener("change", () => change(() => { o.sp = clamp(Number(String(spIn.value).replace(",", ".")) || 6, 3, 16); }));
  tabChk.addEventListener("change", () => change(() => { o.tab = tabChk.checked ? 1 : 0; }));
  const onResize = () => draw();
  window.addEventListener("resize", onResize);

  function finish(ok) {
    if (!done) return;
    closeFret(ok);
    player.stop(true);
    document.removeEventListener("keydown", onKey, true);
    window.removeEventListener("resize", onResize);
    cancelAnimationFrame(raf);
    panel.remove();
    document.body.classList.remove("notes-editing");
    const r = done; done = null;
    if (!ok && onLive && !readOnly) onLive(clone(orig));
    r(ok && !readOnly ? sanitizeNotesObj(o, o.id) : null);
  }
  const result = new Promise(res => { done = res; });
  requestAnimationFrame(draw);
  if (!o.ev.length && !readOnly) toast("Elige la figura y toca el pentagrama a la altura de la nota. «✓ Hecho» guarda.", 5000);
  return result;
}
