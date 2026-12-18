// Exportar audio: WAV (sin pérdida) o MP3 (lamejs, incluido en la app), y pistas separadas en un .zip.
import { el, modal, toast, download, today } from "./util.js";
import { renderPlan } from "./audio.js";
import { GROUPS } from "./model.js";

export function toWav(buf) {
  const ch = buf.numberOfChannels, len = buf.length, sr = buf.sampleRate;
  const out = new DataView(new ArrayBuffer(44 + len * ch * 2));
  const w = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  w(0, "RIFF"); out.setUint32(4, 36 + len * ch * 2, true); w(8, "WAVE"); w(12, "fmt ");
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true); out.setUint32(24, sr, true);
  out.setUint32(28, sr * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); w(36, "data"); out.setUint32(40, len * ch * 2, true);
  const data = [...Array(ch)].map((_, c) => buf.getChannelData(c));
  let o = 44;
  for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) { const v = Math.max(-1, Math.min(1, data[c][i])); out.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2; }
  return new Blob([out.buffer], { type: "audio/wav" });
}
export async function toMp3(buf, kbps = 192, onProgress) {
  const { Mp3Encoder } = await import("../vendor/lamejs.js");
  const enc = new Mp3Encoder(2, buf.sampleRate, kbps);
  const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
  const block = 1152, parts = [];
  const l16 = new Int16Array(block), r16 = new Int16Array(block);
  for (let i = 0; i < L.length; i += block) {
    const n = Math.min(block, L.length - i);
    for (let j = 0; j < n; j++) { const a = Math.max(-1, Math.min(1, L[i + j])), b = Math.max(-1, Math.min(1, R[i + j])); l16[j] = a < 0 ? a * 0x8000 : a * 0x7fff; r16[j] = b < 0 ? b * 0x8000 : b * 0x7fff; }
    const d = enc.encodeBuffer(n === block ? l16 : l16.subarray(0, n), n === block ? r16 : r16.subarray(0, n));
    if (d.length) parts.push(new Uint8Array(d));
    if ((i / block) % 400 === 0) { onProgress?.(i / L.length); await new Promise(r => setTimeout(r, 0)); }
  }
  const end = enc.flush(); if (end.length) parts.push(new Uint8Array(end));
  return new Blob(parts, { type: "audio/mpeg" });
}
// .zip sin comprimir (los audios ya van comprimidos o casi no se comprimen)
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (u) => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
export async function zipStore(files) {
  const enc = new TextEncoder(), chunks = [], central = []; let off = 0;
  const d = new Date(), dosT = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dosD = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  for (const f of files) {
    const data = new Uint8Array(await f.blob.arrayBuffer()), name = enc.encode(f.name), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, dosT, true); h.setUint16(12, dosD, true);
    h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true);
    chunks.push(h.buffer, name, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(12, dosT, true); c.setUint16(14, dosD, true);
    c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
    central.push(c.buffer, name);
    off += 30 + name.length + data.length;
  }
  const cs = central.reduce((s, x) => s + x.byteLength, 0);
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
  return new Blob([...chunks, ...central, e.buffer], { type: "application/zip" });
}
const safe = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9 _.-]/g, "").trim().replace(/\s+/g, " ") || "ritmo";

// Ventana de exportar. kind: "rhythm" (plan con r) o "song"
export async function exportDialog({ kind, title, tempo, buildPlan, mix }) {
  const fmt = el("select", {}, el("option", { value: "mp3", text: "MP3 (ocupa poco, para compartir)" }), el("option", { value: "wav", text: "WAV (calidad máxima, para mezclar)" }));
  const part = el("select", {}, el("option", { value: "A", text: "Variación A" }), el("option", { value: "B", text: "Variación B" }));
  const bars = el("input", { type: "number", min: 1, max: 400, value: 16, style: { width: "80px" } });
  const fin = el("input", { type: "checkbox", checked: true });
  const count = el("input", { type: "checkbox", checked: true });
  const stems = el("input", { type: "checkbox" });
  const info = el("p", { class: "muted small" });
  const body = el("div", { class: "export" },
    el("label", { class: "row" }, el("span", { text: "Formato" }), fmt),
    kind === "rhythm" ? el("label", { class: "row" }, el("span", { text: "Variación" }), part) : null,
    kind === "rhythm" ? el("label", { class: "row" }, el("span", { text: "Compases" }), bars) : null,
    kind === "rhythm" ? el("label", { class: "row check" }, fin, el("span", { text: "Terminar con el final" })) : null,
    el("label", { class: "row check" }, count, el("span", { text: "Con 1 compás de cuenta (claves): ayuda a cuadrar la guitarra al mezclar" })),
    el("label", { class: "row check" }, stems, el("span", { text: "Además, una pista por grupo (bombo, caja, charles, platos, toms, percusión) en un .zip" })),
    info);
  const v = await modal({ title: "Exportar audio: " + title, body, buttons: [{ text: "Cancelar", value: null }, { text: "Exportar", value: true, primary: true }] });
  if (!v) return;
  const plan = buildPlan({ part: part.value, bars: Math.max(1, Math.min(400, Number(bars.value) || 16)), final: fin.checked, count: count.checked });
  const prog = el("p", { text: "Preparando el audio…" });
  const bar = el("progress", { max: 1, value: 0, style: { width: "100%" } });
  const box = el("div", { class: "modal-bg" }, el("div", { class: "modal" }, el("h2", { text: "Exportando" }), prog, bar));
  document.body.append(box);
  try {
    const t0 = performance.now();
    const ext = fmt.value, base = `${safe(title)} ${tempo}bpm ${today()}`;
    const encode = async (buf, label) => { prog.textContent = `Codificando ${label}…`; return ext === "mp3" ? toMp3(buf, 192, p => { bar.value = p; }) : toWav(buf); };
    const mixBuf = await renderPlan(plan, mix);
    const main = await encode(mixBuf, "la mezcla");
    if (!stems.checked) download(`${base}.${ext}`, main);
    else {
      const files = [{ name: `${base} - mezcla.${ext}`, blob: main }];
      for (const [g, t] of GROUPS) {
        prog.textContent = `Pista «${t}»…`;
        const b = await renderPlan(plan, mix, { groups: [g] });
        if (!hasSound(b)) continue;
        files.push({ name: `${base} - ${safe(t)}.${ext}`, blob: await encode(b, t) });
      }
      download(`${base}.zip`, await zipStore(files));
    }
    toast(`Audio listo (${(mixBuf.duration).toFixed(0)} s, preparado en ${((performance.now() - t0) / 1000).toFixed(1)} s). Está en Descargas.`, 5000);
  } catch (e) { console.error(e); toast("No se pudo exportar: " + e.message, 6000); }
  finally { box.remove(); }
}
function hasSound(b) { const d = b.getChannelData(0); for (let i = 0; i < d.length; i += 32) if (Math.abs(d[i]) > 0.02) return true; return false; } // por debajo de -34 dB se considera vacía
