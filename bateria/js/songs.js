// Pantalla «Canciones»: encadenar secciones (intro, estrofa ×4, estribillo…), cada una con su ritmo, variación,
// compases y redoble al final. Se toca de principio a fin y se puede exportar en audio.
import { el, clone, toast, confirmBox, promptBox, modal } from "./util.js";
import { S, saveSettings, saveSong, deleteSong, playableSong, allRhythms, findRhythm, tempoOf, current } from "./state.js";
import { KITS, METERS, SEC_LABELS, MAX_SONGS, MAX_SECS, sanitizeSong, newSongId } from "./model.js";
import { exportDialog } from "./export.js";

const E = S.engine;
let root, song = null, saveT = 0, raf = 0, wake = null, lastSi = -1;

export function buildSongs(container) { root = container; }
export function enterSongs() {
  song = S.songs.find(x => x.id === S.set.curSong) || S.songs[0] || null;
  render();
}
export function leaveSongs() { if (E.playing && E.song) E.stop(); }

function queueSave() {
  clearTimeout(saveT);
  saveT = setTimeout(async () => { try { song = await saveSong(song); } catch (e) { toast("No se pudo guardar: " + e.message, 5000); } }, 400);
}
const total = (s) => {
  let secs = 0, bars = 0;
  for (const x of s.secs) { const r = findRhythm(x.rid); if (!r) continue; const m = METERS[r.ts]; const t = x.tempo || s.tempo || tempoOf(r); bars += x.bars; secs += x.bars * m.beats * 60 / t; }
  return { bars, secs };
};
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

function render() {
  root.innerHTML = "";
  const pick = el("select", { "aria-label": "Canción" },
    el("option", { value: "", text: S.songs.length ? "— Elige una canción —" : "— Aún no hay canciones —" }),
    S.songs.slice().sort((a, b) => a.name.localeCompare(b.name, "es")).map(x => el("option", { value: x.id, text: x.name, selected: song?.id === x.id })));
  pick.addEventListener("change", () => { leaveSongs(); song = S.songs.find(x => x.id === pick.value) || null; S.set.curSong = song?.id || ""; saveSettings(); render(); });
  root.append(el("section", { class: "card compact" }, el("div", { class: "row wrap" }, pick,
    el("button", { class: "btn small", text: "＋ Nueva", onclick: newSong }),
    song ? el("button", { class: "btn small", text: "⧉ Duplicar", onclick: dup }) : null,
    song ? el("button", { class: "btn small danger", text: "Borrar", onclick: remove }) : null)));
  if (!song) { root.append(el("p", { class: "muted empty", text: "Una canción encadena partes: por ejemplo Intro (2 compases), Estrofa ×8, Estribillo ×8 con redoble… Crea una con «＋ Nueva»." })); return; }

  // reproducción
  const T = total(song);
  const playBtn = el("button", { class: "play-btn small-play" + (E.playing && E.song ? " on" : ""), text: E.playing && E.song ? "⏹" : "▶", onclick: () => toggle(0), "aria-label": "Tocar la canción" });
  const now = el("div", { class: "song-now" }, el("div", { class: "sn-sec", text: "—" }), el("div", { class: "sn-info muted small", text: `${song.secs.length} secciones · ${T.bars} compases · ${mmss(T.secs)}` }));
  root.append(el("section", { class: "card song-play" }, playBtn, now,
    el("button", { class: "btn small", text: "⬇ Audio", title: "Exportar la canción en MP3 o WAV", onclick: exportSong })));

  // datos
  const name = el("input", { type: "text", value: song.name, maxlength: 60 });
  name.addEventListener("change", () => { song.name = name.value.trim() || "Mi canción"; queueSave(); });
  const tempo = el("input", { type: "number", min: 0, max: 300, value: song.tempo || "", placeholder: "el de cada ritmo", style: { width: "120px" } });
  tempo.addEventListener("change", () => { const v = Math.round(Number(tempo.value) || 0); song.tempo = v ? Math.min(300, Math.max(30, v)) : 0; queueSave(); render(); });
  const kit = el("select", {}, el("option", { value: "", text: "La de cada ritmo" }), KITS.map(([k, t]) => el("option", { value: k, text: t, selected: song.kit === k })));
  kit.addEventListener("change", () => { song.kit = kit.value; queueSave(); });
  const count = el("select", {}, [[0, "Sin cuenta"], [1, "1 compás"], [2, "2 compases"]].map(([v, t]) => el("option", { value: v, text: t, selected: song.countBars === v })));
  count.addEventListener("change", () => { song.countBars = Number(count.value); queueSave(); });
  const end = el("select", {}, [["final", "Final con plato"], ["stop", "Parar"], ["repeat", "Volver a empezar"]].map(([v, t]) => el("option", { value: v, text: t, selected: song.end === v })));
  end.addEventListener("change", () => { song.end = end.value; queueSave(); });
  root.append(el("details", { class: "card compact" }, el("summary", { text: "Datos de la canción" }),
    el("div", { class: "row wrap" },
      el("label", { class: "fld grow" }, el("span", { text: "Nombre" }), name),
      el("label", { class: "fld" }, el("span", { text: "Tempo (vacío: el de cada ritmo)" }), tempo),
      el("label", { class: "fld" }, el("span", { text: "Batería" }), kit),
      el("label", { class: "fld" }, el("span", { text: "Cuenta" }), count),
      el("label", { class: "fld" }, el("span", { text: "Al terminar" }), end))));

  // secciones
  const dl = el("datalist", { id: "sec-labels" }, SEC_LABELS.map(l => el("option", { value: l })));
  const rhythms = allRhythms();
  const list = el("div", { class: "secs" }, dl,
    el("div", { class: "sec head muted small" }, el("span", { text: "" }), el("span", { text: "Parte" }), el("span", { text: "Ritmo" }), el("span", { text: "Var." }), el("span", { text: "Compases" }), el("span", { text: "Redoble", title: "Redoble en el último compás" }), el("span")));
  song.secs.forEach((x, i) => {
    const lab = el("input", { type: "text", value: x.label, list: "sec-labels", placeholder: "Estrofa…", maxlength: 30 });
    lab.addEventListener("change", () => { x.label = lab.value.trim(); queueSave(); });
    const rs = el("select", {}, findRhythm(x.rid) ? null : el("option", { value: x.rid, text: "(ritmo borrado)" }),
      rhythms.map(r => el("option", { value: r.id, text: (r.user ? "★ " : "") + r.name, selected: r.id === x.rid })));
    rs.addEventListener("change", () => { x.rid = rs.value; queueSave(); render(); });
    const pt = el("select", {}, ["A", "B"].map(p => el("option", { value: p, text: p, selected: x.part === p })));
    pt.addEventListener("change", () => { x.part = pt.value; queueSave(); });
    const bars = el("input", { type: "number", min: 1, max: 256, value: x.bars, style: { width: "64px" } });
    bars.addEventListener("change", () => { x.bars = Math.max(1, Math.min(256, Math.round(Number(bars.value) || 1))); queueSave(); render(); });
    const fill = el("input", { type: "checkbox", checked: Boolean(x.fill), title: "Redoble en el último compás" });
    fill.addEventListener("change", () => { x.fill = fill.checked ? 1 : 0; queueSave(); });
    const mv = (d) => { const j = i + d; if (j < 0 || j >= song.secs.length) return; [song.secs[i], song.secs[j]] = [song.secs[j], song.secs[i]]; queueSave(); render(); };
    list.append(el("div", { class: "sec", dataset: { i } },
      el("button", { class: "btn tiny", text: "▶", title: "Tocar desde aquí", onclick: () => toggle(i, true) }),
      lab, rs, pt, bars, el("label", { class: "chk" }, fill),
      el("div", { class: "sec-ops" },
        el("button", { class: "btn tiny", text: "↑", title: "Subir", onclick: () => mv(-1), disabled: i === 0 }),
        el("button", { class: "btn tiny", text: "↓", title: "Bajar", onclick: () => mv(1), disabled: i === song.secs.length - 1 }),
        el("button", { class: "btn tiny", text: "⧉", title: "Repetir esta sección debajo", onclick: () => { if (song.secs.length >= MAX_SECS) return; song.secs.splice(i + 1, 0, clone(x)); queueSave(); render(); } }),
        el("button", { class: "btn tiny danger", text: "✕", title: "Quitar", onclick: () => { song.secs.splice(i, 1); queueSave(); render(); } }))));
  });
  list.append(el("button", { class: "btn small add-sec", text: "＋ Sección", onclick: addSec }));
  root.append(el("section", { class: "card compact" }, list,
    el("p", { class: "muted small", text: "El redoble suena en el último compás de la sección y la siguiente entra con un golpe de plato. ▶ en una fila toca desde esa sección." })));
}

async function newSong() {
  if (S.songs.length >= MAX_SONGS) { toast("Has llegado al máximo de canciones."); return; }
  const name = await promptBox("Canción nueva", "Nombre", "Mi canción"); if (!name) return;
  const r = current();
  song = sanitizeSong({ id: newSongId(), name, tempo: 0, kit: "", countBars: 1, end: "final",
    secs: [{ label: "Intro", rid: r.id, part: "A", bars: 2, fill: 1 }, { label: "Estrofa", rid: r.id, part: "A", bars: 8, fill: 1 }, { label: "Estribillo", rid: r.id, part: "B", bars: 8, fill: 1 }] });
  song = await saveSong(song); S.set.curSong = song.id; render();
  toast("Canción creada con Intro, Estrofa y Estribillo. Cámbialas a tu gusto.", 4000);
}
async function dup() { const c = clone(song); c.id = newSongId(); c.name += " (copia)"; song = await saveSong(c); S.set.curSong = song.id; render(); }
async function remove() {
  if (!await confirmBox("Borrar canción", `¿Borrar «${song.name}»? Los ritmos no se borran.`, "Borrar", true)) return;
  leaveSongs(); await deleteSong(song.id); song = S.songs[0] || null; render();
}
function addSec() {
  if (song.secs.length >= MAX_SECS) return;
  const last = song.secs[song.secs.length - 1];
  song.secs.push(last ? { ...clone(last), label: "" } : { label: "Estrofa", rid: current().id, part: "A", bars: 8, fill: 1, tempo: 0 });
  queueSave(); render();
}

async function toggle(from, fromRow = false) {
  if (E.playing && (!fromRow || E.song)) { E.stop(); if (!fromRow) return; }
  const ps = playableSong(song);
  if (!ps.secs.length) { toast("La canción no tiene secciones con ritmo."); return; }
  const realFrom = song.secs.slice(0, from).filter(x => findRhythm(x.rid)).length;
  E.countBars = song.countBars; E.human = S.set.human;
  E.onStop = () => { lastSi = -1; cancelAnimationFrame(raf); try { wake?.release(); } catch { /* nada */ } render(); E.onStop = S.tocarOnStop; E.countBars = S.set.countBars; };
  await E.start({ song: ps, from: realFrom });
  try { wake = await navigator.wakeLock?.request("screen"); } catch { wake = null; }
  const btn = root.querySelector(".song-play .play-btn"); if (btn) { btn.textContent = "⏹"; btn.classList.add("on"); }
  const map = song.secs.map((x, i) => i).filter(i => findRhythm(song.secs[i].rid)); // sección jugable → fila
  cancelAnimationFrame(raf);
  const f = () => {
    const q = E.now();
    if (q) {
      const row = map[q.si ?? 0], sec = song.secs[row];
      const nx = song.secs[map[(q.si ?? 0) + 1]];
      const box = root.querySelector(".song-now");
      if (box) {
        box.querySelector(".sn-sec").textContent = q.counting ? "Cuenta…" : q.mode === "final" ? "Final" : `${sec?.label || "Sección " + (row + 1)} · ${q.sbar + 1}/${sec?.bars}${q.mode === "fill" ? " · redoble" : ""}`;
        box.querySelector(".sn-info").textContent = q.counting ? "" : nx ? `Siguiente: ${nx.label || "sección " + (map[(q.si ?? 0) + 1] + 1)}` : (song.end === "repeat" ? "Siguiente: vuelve a empezar" : "Última sección");
      }
      if (row !== lastSi) { lastSi = row; root.querySelectorAll(".sec.on").forEach(x => x.classList.remove("on")); root.querySelector(`.sec[data-i="${row}"]`)?.classList.add("on"); }
    }
    if (E.playing || E.queue.length) raf = requestAnimationFrame(f);
  };
  raf = requestAnimationFrame(f);
}
function exportSong() {
  const ps = playableSong(song);
  if (!ps.secs.length) { toast("La canción no tiene secciones con ritmo."); return; }
  exportDialog({ kind: "song", title: song.name, tempo: song.tempo || ps.secs[0].tempo, mix: S.set.mix,
    buildPlan: ({ count }) => ({ song: ps, human: S.set.human, count }) });
}
