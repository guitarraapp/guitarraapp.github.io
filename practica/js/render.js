// Dibuja una vuelta del ejercicio en tablatura (y en pentagrama si se pide), con cursor.
import { midiOf } from "./exercises.js";
import { diagramSVG } from "./chords.js";

const NS = "http://www.w3.org/2000/svg";
const LET = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]]; // [letra, sostenido]
const svgEl = (tag, a = {}, txt) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; return e; };

// events: casillas; rh: etiqueta de mano derecha por casilla (o null); opts: npb, staff, fingers, width, beatsPerBar
export function renderLap(box, events, rh, opts) {
  box.innerHTML = "";
  const npb = opts.npb, bpb = opts.beatsPerBar || 4;
  let slotW = opts.staff ? (npb >= 4 ? 21 : 25) : (npb >= 4 ? 19 : 24);
  const left = opts.staff ? 34 : 24, right = 8;
  const width = Math.max(260, opts.width || box.clientWidth || 360);
  let beatW = npb * slotW + 6;
  const beats = Math.ceil(events.length / npb);
  let perSys = Math.max(1, Math.floor((width - left - right) / beatW));
  if (perSys >= bpb) perSys -= perSys % bpb; // líneas con compases completos si caben
  perSys = Math.min(perSys, beats);
  // se reparte el ancho sobrante para que cada línea ocupe todo el ancho (sin pasarse de 1,6 veces)
  const fit = (width - left - right - 4) / perSys;
  if (fit > beatW) { beatW = Math.min(fit, beatW * 1.6); slotW = (beatW - 6) / npb; }
  const systems = Math.ceil(beats / perSys);

  const hasMark = events.some(e => e.mark);
  const staffH = opts.staff ? 96 : 0, fingH = (opts.fingers ? 14 : 4) + (hasMark ? 12 : 0), tabH = 5 * 13, rhH = rh.some(Boolean) ? 18 : 4;
  const sysH = staffH + fingH + 14 + tabH + rhH + 14;
  const H = systems * sysH + 6;
  const svg = svgEl("svg", { viewBox: `0 0 ${width} ${H}`, width: "100%", class: "lap-svg", role: "img", "aria-label": "Ejercicio en tablatura" });
  const cursors = [], pos = [];

  for (let sy = 0; sy < systems; sy++) {
    const y0 = sy * sysH + 6;
    const staffTop = y0 + 22, staffBot = staffTop + 32;
    const tabTop = y0 + staffH + fingH + 14;
    const b0 = sy * perSys, b1 = Math.min(beats, b0 + perSys);
    const x1 = left + (b1 - b0) * beatW + 4;
    const cur = svgEl("rect", { x: 0, y: (opts.staff ? staffTop - 18 : tabTop - 18), width: slotW, height: (opts.staff ? tabTop - staffTop + 18 : 0) + tabH + 18 + rhH, rx: 5, class: "cursor", opacity: 0 });
    svg.append(cur); cursors.push(cur);
    // tablatura
    for (let i = 0; i < 6; i++) svg.append(svgEl("line", { x1: left - 18, x2: x1, y1: tabTop + i * 13, y2: tabTop + i * 13, class: "tab-line" }));
    if (sy === 0 || true) { ["T", "A", "B"].forEach((c, i) => svg.append(svgEl("text", { x: left - 14, y: tabTop + 18 + i * 17, class: "tab-clef" }, c))); }
    // pentagrama
    if (opts.staff) {
      for (let i = 0; i < 5; i++) svg.append(svgEl("line", { x1: left - 30, x2: x1, y1: staffTop + i * 8, y2: staffTop + i * 8, class: "staff-line" }));
      svg.append(svgEl("text", { x: left - 30, y: staffBot + 6, class: "clef" }, "𝄞"));
      svg.append(svgEl("text", { x: left - 21, y: staffBot + 17, class: "clef8" }, "8"));
    }
    // barras de compás
    for (let b = b0; b <= b1; b++) {
      if (b % bpb !== 0 && b !== b1) continue;
      const x = left + (b - b0) * beatW - 2;
      if (b === b0) continue;
      svg.append(svgEl("line", { x1: x, x2: x, y1: tabTop, y2: tabTop + tabH, class: "bar" }));
      if (opts.staff) svg.append(svgEl("line", { x1: x, x2: x, y1: staffTop, y2: staffBot, class: "bar" }));
    }
    // notas
    let accState = new Map();
    for (let b = b0; b < b1; b++) {
      if (b % bpb === 0) accState = new Map();
      const group = [];
      for (let k = 0; k < npb; k++) {
        const i = b * npb + k; if (i >= events.length) break;
        const e = events[i], x = left + (b - b0) * beatW + k * slotW + slotW / 2;
        pos[i] = { sy, x: x - slotW / 2 };
        if (e.rest) continue;
        const notes = [e, ...(e.extra || [])];
        for (const n of notes) {
          const ty = tabTop + (n.s - 1) * 13;
          svg.append(svgEl("rect", { x: x - (n.f > 9 ? 8 : 5), y: ty - 6, width: n.f > 9 ? 16 : 10, height: 12, class: "fret-bg" }));
          svg.append(svgEl("text", { x, y: ty + 4.5, class: "fret" + (e.tech ? " slur" : "") + (e.pm ? " pm" : "") }, String(n.f)));
        }
        if (e.tech) {
          const ty = tabTop + (e.s - 1) * 13, px = x - slotW;
          svg.append(svgEl("path", { d: `M${px + 3} ${ty - 8} Q${(px + x) / 2} ${ty - 16} ${x - 3} ${ty - 8}`, class: "slur-arc" }));
          svg.append(svgEl("text", { x: (px + x) / 2, y: ty - 15, class: "tech" }, e.tech));
        }
        if (e.mark) svg.append(svgEl("text", { x: x - slotW / 2 + 2, y: tabTop - (opts.fingers ? 20 : 8), class: "mark" }, e.mark));
        if (opts.fingers && e.fing && !e.extra) svg.append(svgEl("text", { x, y: tabTop - 8, class: "finger" }, String(e.fing)));
        if (rh[i]) svg.append(svgEl("text", { x, y: tabTop + tabH + 14, class: /[↓↑]/.test(rh[i]) ? "rh pick" : "rh" }, rh[i]));
        if (opts.staff) {
          const col = { x, heads: [] };
          for (const n of notes) {
            const m = midiOf(n.s, n.f) + 12, [l, sh] = LET[m % 12], dn = (Math.floor(m / 12) - 1) * 7 + l;
            const ny = staffBot - (dn - 30) * 4;
            for (let d = 28; d >= dn; d -= 2) svg.append(svgEl("line", { x1: x - 7, x2: x + 7, y1: staffBot - (d - 30) * 4, y2: staffBot - (d - 30) * 4, class: "staff-line" }));
            for (let d = 40; d <= dn; d += 2) svg.append(svgEl("line", { x1: x - 7, x2: x + 7, y1: staffBot - (d - 30) * 4, y2: staffBot - (d - 30) * 4, class: "staff-line" }));
            const prev = accState.get(dn) || 0;
            if (sh !== prev) svg.append(svgEl("text", { x: x - 11, y: ny + 4, class: "acc" }, sh ? "♯" : "♮"));
            accState.set(dn, sh);
            svg.append(svgEl("ellipse", { cx: x, cy: ny, rx: 4.6, ry: 3.6, transform: `rotate(-20 ${x} ${ny})`, class: "head" }));
            col.heads.push({ ny, dn });
          }
          group.push(col);
        }
      }
      if (opts.staff && group.length) {
        const dns = group.flatMap(g => g.heads.map(h => h.dn)), avg = dns.reduce((a, d) => a + d, 0) / dns.length, up = avg < 34;
        const nys = group.flatMap(g => g.heads.map(h => h.ny));
        const endY = up ? Math.min(...nys) - 26 : Math.max(...nys) + 26;
        for (const g of group) {
          const sx = up ? g.x + 4.2 : g.x - 4.2, far = up ? Math.max(...g.heads.map(h => h.ny)) : Math.min(...g.heads.map(h => h.ny));
          svg.append(svgEl("line", { x1: sx, x2: sx, y1: far, y2: endY, class: "stem" }));
        }
        if (npb > 1 && group.length > 1) {
          const xa = (up ? group[0].x + 4.2 : group[0].x - 4.2), xb = (up ? group.at(-1).x + 4.2 : group.at(-1).x - 4.2);
          const nb = npb === 4 ? 2 : 1;
          for (let k = 0; k < nb; k++) { const yy = endY + (up ? k * 5 : -k * 5); svg.append(svgEl("line", { x1: xa, x2: xb, y1: yy, y2: yy, class: "beam" })); }
          if (npb === 3) svg.append(svgEl("text", { x: (xa + xb) / 2, y: up ? endY - 4 : endY + 11, class: "tuplet" }, "3"));
        } else if (npb > 1) { // nota sola en el pulso: corchete
          const g = group[0], sx = up ? g.x + 4.2 : g.x - 4.2;
          svg.append(svgEl("path", { d: up ? `M${sx} ${endY} q6 6 6 14` : `M${sx} ${endY} q6 -6 6 -14`, class: "flag" }));
        }
      }
    }
  }
  box.append(svg);
  let last = -1;
  return {
    setCursor(i) {
      if (last >= 0 && pos[last]) cursors[pos[last].sy].setAttribute("opacity", 0);
      last = i;
      const p = pos[i]; if (!p) return;
      const c = cursors[p.sy]; c.setAttribute("x", p.x); c.setAttribute("opacity", 1);
    },
    clear() { cursors.forEach(c => c.setAttribute("opacity", 0)); last = -1; },
    sysOf(i) { return pos[i]?.sy ?? 0; },
    sysTop(sy) { return sy * sysH; },
  };
}

// ---- Vista de acordes: una tarjeta por cambio (diagrama + nombre + pulsos con el rasgueo) ----
export function renderChordLap(box, events, chords, opts) {
  box.innerHTML = "";
  const npb = opts.npb, wrap = document.createElement("div"); wrap.className = "ch-lap";
  const cards = [], ticks = [];
  let i = 0;
  while (i < events.length) {
    const ci = events[i].ci, start = i;
    while (i < events.length && events[i].ci === ci) i++;
    const ch = chords[ci] || chords[0];
    const card = document.createElement("div"); card.className = "ch-card";
    card.innerHTML = `<div class="ch-name">${ch.name}</div>${ch.sub ? `<div class="ch-sub">${ch.sub}</div>` : ""}${diagramSVG(ch, { w: opts.small ? 84 : 100 })}`;
    const tk = document.createElement("div"); tk.className = "ch-ticks";
    for (let k = start; k < i; k++) {
      const t = document.createElement("span");
      t.className = "ch-tick" + ((k - start) % npb === 0 ? " beat" : "");
      t.textContent = events[k].strum || "·";
      tk.append(t); ticks[k] = { card: cards.length, el: t };
    }
    card.append(tk); wrap.append(card); cards.push(card);
  }
  box.append(wrap);
  let lastCard = -1, lastTick = null;
  return {
    setCursor(k) {
      const t = ticks[k]; if (!t) return;
      if (t.card !== lastCard) { cards[lastCard]?.classList.remove("on"); cards[t.card].classList.add("on"); lastCard = t.card; }
      lastTick?.classList.remove("on"); t.el.classList.add("on"); lastTick = t.el;
    },
    clear() { cards.forEach(c => c.classList.remove("on")); lastTick?.classList.remove("on"); lastCard = -1; lastTick = null; },
    sysOf(k) { const t = ticks[k]; return t ? cards[t.card].offsetTop : 0; },
    sysTop(top) { return Math.max(0, top - 8); },
  };
}
