// Fase 14 · Entrega A: panel para escribir notas en un pentagrama editable.
// Ocupa la parte de abajo de la pantalla; la hoja sigue visible encima y se actualiza a la vez.
import { el, svg, clone, clamp, toast } from "./util.js";
import { DURS, DUR_LABEL, KEYS, TS_LIST, buildNotes, sanitizeNotesObj, dia, fromDia, keyLabel, measureFill, loadVex } from "./notes.js";

const TOP_LINE = dia("f/5");
const ACC_BTNS = [["#", "♯", "Sostenido"], ["b", "♭", "Bemol"], ["n", "♮", "Becuadro"]];
const DUR_SYM = { w: "𝅝", h: "𝅗𝅥", q: "♩", 8: "♪", 16: "𝅘𝅥𝅯" };

// Abre el panel. onLive(o) se llama con cada cambio (para ver la hoja al momento).
// Devuelve el pentagrama nuevo con «Hecho», o null con «Cancelar».
export async function openNotesEditor(start, { onLive } = {}) {
  await loadVex();
  let o = sanitizeNotesObj(clone(start), start.id);
  const orig = clone(o);
  const undo = [], redo = [];
  const cur = { d: "q", dot: 0, rest: 0, acc: "", add: 0 };
  let sel = -1, selKey = -1, zoom = 1, done = null, last = -1; // last: la última que has puesto (no queda seleccionada)

  /* ---------- controles ---------- */
  const sel_ = (opts, v, title) => { const s = el("select", { title }); for (const [k, t] of opts) s.append(el("option", { value: k, text: t, selected: k === v })); return s; };
  const clefSel = sel_([["g8", "Sol 8ª baja (guitarra)"], ["g", "Sol"]], o.clef, "Clave");
  const tsSel = sel_([...TS_LIST.map(t => [t, t]), ...(TS_LIST.includes(o.ts) ? [] : [[o.ts, o.ts]])], o.ts, "Compás");
  const keySel = sel_(KEYS, o.key, "Armadura");
  const mmIn = el("input", { type: "number", min: 1, max: 64, value: o.mm, title: "Compases que se ven aunque estén vacíos (para escribir o imprimir pauta)", style: { width: "56px" } });
  const spIn = el("input", { type: "number", min: 3, max: 16, step: 0.5, value: o.sp, title: "Tamaño en la hoja: separación entre líneas, en puntos", style: { width: "60px" } });
  const tabChk = el("input", { type: "checkbox" }); tabChk.checked = Boolean(o.tab);

  const btn = (text, title, onClick, cls = "") => { const b = el("button", { class: `btn ${cls}`.trim(), type: "button", text, title }); b.addEventListener("click", onClick); return b; };
  const durBtns = DURS.map(d => { const b = btn(`${DUR_SYM[d]} ${DUR_LABEL[d]}`, `${DUR_LABEL[d]} (tecla ${DURS.indexOf(d) + 1})`, () => setDur(d), "nt-dur"); b.dataset.d = d; return b; });
  const dotBtn = btn("· Puntillo", "Puntillo (tecla .)", () => toggleDot(), "nt-tog");
  const restBtn = btn("𝄽 Silencio", "Silencio en vez de nota (tecla 0)", () => toggleRest(), "nt-tog");
  const accBtns = ACC_BTNS.map(([a, s, t]) => { const b = btn(s, `${t}: para la nota seleccionada o la siguiente que pongas`, () => setAcc(a), "nt-acc"); b.dataset.a = a; return b; });
  const addBtn = btn("+ Acorde", "Activo: al tocar una figura que ya está, se le añade otra nota encima o debajo (también con Mayús+clic)", () => { cur.add = cur.add ? 0 : 1; sync(); }, "nt-tog");
  const delBtn = btn("🗑 Borrar", "Borra la nota seleccionada (Supr). En un acorde, solo la nota marcada en rojo", () => del());
  const undoBtn = btn("↶", "Deshacer (Ctrl+Z)", () => doUndo());
  const redoBtn = btn("↷", "Rehacer (Ctrl+Y)", () => doRedo());
  const zIn = btn("＋", "Ver más grande", () => { zoom = clamp(zoom * 1.25, 0.5, 4); draw(); });
  const zOut = btn("－", "Ver más pequeño", () => { zoom = clamp(zoom / 1.25, 0.5, 4); draw(); });
  const cancelBtn = btn("Cancelar", "Deja el pentagrama como estaba", () => finish(false));
  const okBtn = btn("✓ Hecho", "Guarda los cambios", () => finish(true), "primary");
  const info = el("div", { class: "nt-info muted" });
  const stage = el("div", { class: "nt-stage" });

  const lab = (t, c) => el("label", { class: "nt-f" }, el("span", { text: t }), c);
  const panel = el("div", { class: "nt-panel", role: "dialog", "aria-label": "Escribir notas" },
    el("div", { class: "nt-row nt-head" },
      el("strong", { text: "♫ Pentagrama" }),
      lab("Clave", clefSel), lab("Compás", tsSel), lab("Armadura", keySel), lab("Compases", mmIn), lab("Tamaño", spIn),
      el("label", { class: "nt-f check", title: "Una tablatura vacía debajo, alineada compás a compás: luego escribes los números con «Traste»" }, tabChk, " TAB vacía debajo"),
      el("span", { class: "nt-grow" }), zOut, zIn),
    el("div", { class: "nt-row nt-pal" }, ...durBtns, dotBtn, restBtn, el("span", { class: "nt-sep" }), ...accBtns, el("span", { class: "nt-sep" }), addBtn, delBtn, undoBtn, redoBtn,
      el("span", { class: "nt-grow" }), cancelBtn, okBtn),
    stage, info);
  document.body.append(panel);
  document.body.classList.add("notes-editing");

  /* ---------- cambios ---------- */
  const snap = () => JSON.stringify({ o, sel, selKey });
  function change(fn) {
    const before = snap();
    fn();
    o = sanitizeNotesObj(o, o.id);
    if (sel >= o.ev.length) sel = o.ev.length - 1;
    if (sel >= 0 && (o.ev[sel].r || selKey >= o.ev[sel].k.length)) selKey = o.ev[sel].r ? -1 : o.ev[sel].k.length - 1;
    if (snap() === before) { draw(); return; }
    undo.push(before); if (undo.length > 300) undo.shift();
    redo.length = 0;
    live(); draw();
  }
  function restore(s) { const v = JSON.parse(s); o = v.o; sel = v.sel; selKey = v.selKey; live(); draw(); }
  function doUndo() { const s = undo.pop(); if (!s) return; redo.push(snap()); restore(s); }
  function doRedo() { const s = redo.pop(); if (!s) return; undo.push(snap()); restore(s); }
  let raf = 0;
  function live() { if (!onLive) return; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => onLive(clone(o))); }

  const selEv = () => (sel >= 0 ? o.ev[sel] : null);
  function setDur(d) { cur.d = d; const e = selEv(); if (e) change(() => { e.d = d; }); else sync(); }
  function toggleDot() { const e = selEv(); if (e) { change(() => { e.dot = e.dot ? 0 : 1; }); cur.dot = e.dot; } else { cur.dot = cur.dot ? 0 : 1; sync(); } }
  function toggleRest() {
    const e = selEv();
    if (e) {
      change(() => {
        if (e.r) { e.r = 0; e.k = [e._k || "b/4"]; e.a = [""]; } else { e._k = e.k[0]; e.r = 1; }
        delete e._k;
      });
    } else { cur.rest = cur.rest ? 0 : 1; sync(); }
  }
  function setAcc(a) {
    const e = selEv();
    if (e && !e.r && selKey >= 0) change(() => { e.a[selKey] = e.a[selKey] === a ? "" : a; });
    else { cur.acc = cur.acc === a ? "" : a; sync(); }
  }
  function del() {
    const e = selEv(); if (!e) return;
    change(() => {
      if (!e.r && e.k.length > 1 && selKey >= 0) { e.k.splice(selKey, 1); e.a.splice(selKey, 1); selKey = Math.min(selKey, e.k.length - 1); }
      else { o.ev.splice(sel, 1); sel = Math.min(sel, o.ev.length - 1); selKey = sel >= 0 && !o.ev[sel].r ? o.ev[sel].k.length - 1 : -1; }
    });
  }
  function moveKey(steps) {
    const e = selEv(); if (!e || e.r) return;
    const ks = selKey >= 0 ? [selKey] : e.k.map((_, i) => i);
    change(() => {
      const top = e.k[selKey >= 0 ? selKey : 0];
      ks.forEach(i => { e.k[i] = fromDia(dia(e.k[i]) + steps); });
      // tras ordenar, la nota movida sigue marcada
      const moved = fromDia(dia(top) + steps);
      const pairs = e.k.map((k, i) => [k, e.a[i]]).sort((p, q) => dia(p[0]) - dia(q[0]));
      e.k = pairs.map(p => p[0]); e.a = pairs.map(p => p[1]);
      if (selKey >= 0) selKey = e.k.indexOf(moved);
    });
  }
  function selectEv(i, key = -1) {
    sel = i; if (i >= 0) last = i; const e = selEv();
    selKey = e && !e.r ? (key >= 0 ? key : e.k.length - 1) : -1;
    if (e) { cur.d = e.d; cur.dot = e.dot; }
    draw();
  }

  /* ---------- dibujo ---------- */
  let R = null, svgEl = null;
  function draw() {
    R = buildNotes(o, { sel, selKey });
    const W = o.w / R.k;
    const avail = Math.max(300, stage.clientWidth - 24);
    const scale = (avail / W) * zoom;
    svgEl = svg("svg", { class: "nt-svg", viewBox: `-4 -4 ${W + 8} ${R.H + 8}`, width: Math.round((W + 8) * scale), height: Math.round((R.H + 8) * scale) });
    // compases incompletos: fondo suave
    const fill = measureFill(o);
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
    sync();
  }
  function sync() {
    durBtns.forEach(b => b.classList.toggle("on", b.dataset.d === cur.d));
    dotBtn.classList.toggle("on", Boolean(selEv() ? selEv().dot : cur.dot));
    restBtn.classList.toggle("on", Boolean(selEv() ? selEv().r : cur.rest));
    const e = selEv();
    const accNow = e && !e.r && selKey >= 0 ? e.a[selKey] : cur.acc;
    accBtns.forEach(b => b.classList.toggle("on", b.dataset.a === accNow));
    addBtn.classList.toggle("on", Boolean(cur.add));
    delBtn.disabled = !e;
    undoBtn.disabled = !undo.length; redoBtn.disabled = !redo.length;
    const fill = measureFill(o);
    const bad = fill.filter(f => f.idx.length && Math.abs(f.q - f.cap) > 1e-6).length;
    const what = e ? (e.r ? `Silencio de ${DUR_LABEL[e.d].toLowerCase()}${e.dot ? " con puntillo" : ""}` : `${e.k.map((k, i) => keyLabel(k, e.a[i])).join(" + ")} · ${DUR_LABEL[e.d].toLowerCase()}${e.dot ? " con puntillo" : ""}`) : "";
    info.textContent = (e ? `Seleccionada: ${what}. Los botones de arriba la cambian · ←/→ otra nota · ↑/↓ la sube o baja (Mayús: octava) · Supr la borra · Esc deja de seleccionar. ` : `Siguiente: ${cur.rest ? "silencio de " : ""}${DUR_LABEL[cur.d].toLowerCase()}${cur.dot ? " con puntillo" : ""}${cur.acc ? " " + ({ "#": "♯", b: "♭", n: "♮" })[cur.acc] : ""}. Toca el pentagrama a la altura de la nota · toca una nota para cambiarla · Mayús+clic añade una nota al acorde. `)
      + (bad ? `${bad} compás${bad > 1 ? "es" : ""} sin completar (en color).` : "");
  }

  /* ---------- ratón ---------- */
  function toUnits(evt) {
    const pt = svgEl.createSVGPoint(); pt.x = evt.clientX; pt.y = evt.clientY;
    return pt.matrixTransform(svgEl.getScreenCTM().inverse());
  }
  function lineAt(y) {
    let best = 0, bd = Infinity;
    R.lines.forEach((L, i) => { const c = (L.top + L.bottom) / 2, d = Math.abs(y - c); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  const pitchAt = (L, y) => fromDia(TOP_LINE - Math.round((y - L.top) / 5));
  function hitEv(li, x) {
    let best = -1, bd = 9;
    R.pos.forEach((p, i) => { if (!p || p.li !== li) return; const d = Math.abs(x - (p.x + 6)); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  let ghost = null;
  function onHover(evt) {
    if (!R.lines.length) return;
    const p = toUnits(evt), li = lineAt(p.y), L = R.lines[li];
    const k = pitchAt(L, p.y);
    const y = L.top + (TOP_LINE - dia(k)) * 5;
    ghost?.remove();
    ghost = svg("g", { class: "nt-ghost", "pointer-events": "none" });
    ghost.append(svg("ellipse", { cx: p.x, cy: y, rx: 6, ry: 4.4, fill: "#1d6fd6", "fill-opacity": 0.35 }));
    const t = svg("text", { x: p.x + 10, y: y - 6, "font-size": 9, fill: "#1d6fd6", "font-family": "Helvetica, Arial, sans-serif" });
    t.textContent = cur.rest ? "silencio" : keyLabel(k, cur.acc);
    if (hitEv(li, p.x) >= 0) t.textContent = cur.add ? `+ ${keyLabel(k, cur.acc)}` : "seleccionar";
    ghost.append(t);
    svgEl.append(ghost);
  }
  function onDown(evt) {
    evt.preventDefault();
    if (!R.lines.length) return;
    const p = toUnits(evt), li = lineAt(p.y), L = R.lines[li];
    const k = pitchAt(L, p.y);
    const hit = hitEv(li, p.x);
    if (hit >= 0) {
      const e = o.ev[hit];
      if ((cur.add || evt.shiftKey) && !e.r) {
        if (e.k.includes(k)) { selectEv(hit, e.k.indexOf(k)); return; }
        change(() => { e.k.push(k); e.a.push(cur.acc); sel = -1; selKey = -1; });
        last = hit; cur.acc = ""; draw();
        return;
      }
      // la nota del acorde más cercana a donde has tocado
      let key = -1;
      if (!e.r) { let bd = Infinity; e.k.forEach((kk, i) => { const d = Math.abs(dia(kk) - dia(k)); if (d < bd) { bd = d; key = i; } }); }
      selectEv(hit, key);
      return;
    }
    // hueco: nota nueva en ese sitio (antes de la primera figura que quede a su derecha en la línea)
    let at = o.ev.length;
    const inLine = R.pos.map((q, i) => ({ q, i })).filter(z => z.q && z.q.li === li);
    const right = inLine.find(z => z.q.x + 6 > p.x);
    if (right) at = right.i;
    else if (inLine.length) at = inLine[inLine.length - 1].i + 1;
    else { const next = R.pos.findIndex(q => q && q.li > li); if (next >= 0) at = next; }
    const ne = cur.rest ? { d: cur.d, dot: cur.dot, r: 1, k: [], a: [] } : { d: cur.d, dot: cur.dot, r: 0, k: [k], a: [cur.acc] };
    const wasSel = sel >= 0;
    change(() => { o.ev.splice(at, 0, ne); sel = -1; selKey = -1; });
    last = at; cur.acc = ""; draw();
    if (wasSel) toast("Nota puesta. Para cambiar una que ya está, tócala primero.", 2500);
  }

  /* ---------- teclado ---------- */
  function onKey(e) {
    const t = e.target;
    if (t instanceof HTMLElement && ["INPUT", "SELECT", "TEXTAREA"].includes(t.tagName) && panel.contains(t)) { e.stopPropagation(); return; }
    if (document.querySelector(".modal-backdrop")) return;
    const k = e.key, ctrl = e.ctrlKey || e.metaKey;
    let used = true;
    if (ctrl && k.toLowerCase() === "z") { e.shiftKey ? doRedo() : doUndo(); }
    else if (ctrl && k.toLowerCase() === "y") doRedo();
    else if (k === "Escape") { if (sel >= 0) { sel = -1; selKey = -1; draw(); } }
    else if (k === "Delete" || k === "Backspace") del();
    else if (k === "ArrowLeft") { if (o.ev.length) selectEv(sel < 0 ? clamp(last, 0, o.ev.length - 1) : Math.max(0, sel - 1)); }
    else if (k === "ArrowRight") { if (o.ev.length) selectEv(sel < 0 ? clamp(last, 0, o.ev.length - 1) : Math.min(o.ev.length - 1, sel + 1)); }
    else if (k === "ArrowUp") moveKey(e.shiftKey ? 7 : 1);
    else if (k === "ArrowDown") moveKey(e.shiftKey ? -7 : -1);
    else if (!ctrl && /^[1-5]$/.test(k)) setDur(DURS[Number(k) - 1]);
    else if (!ctrl && k === ".") toggleDot();
    else if (!ctrl && k === "0") toggleRest();
    else used = false;
    if (used) { e.preventDefault(); e.stopPropagation(); }
    else e.stopPropagation(); // con el panel abierto, los atajos del editor no actúan sobre la hoja
  }
  document.addEventListener("keydown", onKey, true);

  /* ---------- ajustes del pentagrama ---------- */
  clefSel.addEventListener("change", () => change(() => { o.clef = clefSel.value; }));
  tsSel.addEventListener("change", () => change(() => { o.ts = tsSel.value; }));
  keySel.addEventListener("change", () => change(() => { o.key = keySel.value; }));
  mmIn.addEventListener("change", () => change(() => { o.mm = clamp(Math.round(Number(mmIn.value) || 1), 1, 64); }));
  spIn.addEventListener("change", () => change(() => { o.sp = clamp(Number(String(spIn.value).replace(",", ".")) || 6, 3, 16); }));
  tabChk.addEventListener("change", () => change(() => { o.tab = tabChk.checked ? 1 : 0; }));
  const onResize = () => draw();
  window.addEventListener("resize", onResize);

  function finish(ok) {
    if (!done) return;
    document.removeEventListener("keydown", onKey, true);
    window.removeEventListener("resize", onResize);
    cancelAnimationFrame(raf);
    panel.remove();
    document.body.classList.remove("notes-editing");
    const r = done; done = null;
    if (!ok && onLive) onLive(clone(orig));
    r(ok ? sanitizeNotesObj(o, o.id) : null);
  }
  const result = new Promise(res => { done = res; });
  requestAnimationFrame(draw);
  if (!o.ev.length) toast("Elige la figura y toca el pentagrama a la altura de la nota. «✓ Hecho» guarda.", 5000);
  return result;
}
