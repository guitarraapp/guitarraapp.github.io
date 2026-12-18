// Estado de la app: ritmos (de fábrica y tuyos), ajustes y el motor de sonido.
import * as db from "./db.js";
import { BUILTIN } from "./styles.js";
import { sanitizeRhythm, ensureParts, GROUPS, sanitizeSong } from "./model.js";
import { Engine } from "./audio.js";

export const DEFAULT_MIX = { ...Object.fromEntries(GROUPS.map(([g]) => [g, 100])), master: 80, room: 30 };
export const DEFAULT_SETTINGS = {
  cur: "f-rock", curSong: "", tempos: {}, swings: {}, kits: {}, mix: { ...DEFAULT_MIX }, human: 35, countBars: 1, fillOnChange: true,
  backupMonths: 1, backupChanges: 1, lastBackup: 0, changes: 0, keys: { play: [], change: [] }, seen: 0,
};
export const S = {
  engine: new Engine(),
  builtin: BUILTIN.map(r => ensureParts(sanitizeRhythm(r, { builtin: true }))),
  mine: [],
  songs: [],
  set: { ...DEFAULT_SETTINGS },
  listeners: new Set(),
};
export const allRhythms = () => [...S.mine.sort((a, b) => a.name.localeCompare(b.name, "es")), ...S.builtin];
export const findRhythm = (id) => S.mine.find(r => r.id === id) || S.builtin.find(r => r.id === id) || null;
export const current = () => findRhythm(S.set.cur) || S.builtin[0];
export const emit = (what) => S.listeners.forEach(f => f(what));
export const on = (f) => S.listeners.add(f);

export async function loadAll() {
  const st = await db.getAll("settings");
  const m = Object.fromEntries(st.map(x => [x.k, x.v]));
  S.set = { ...DEFAULT_SETTINGS, ...(m.app || {}) };
  S.set.mix = { ...DEFAULT_MIX, ...(S.set.mix || {}) };
  S.set.keys = { play: [], change: [], ...(S.set.keys || {}) };
  S.mine = (await db.getAll("rhythms")).map(r => sanitizeRhythm(r)).filter(Boolean).map(ensureParts);
  S.songs = (await db.getAll("songs")).map(sanitizeSong).filter(Boolean);
}
let saveT = 0;
export function saveSettings(now = false) {
  clearTimeout(saveT);
  const go = () => db.setSetting("app", JSON.parse(JSON.stringify(S.set))).catch(e => console.warn(e));
  if (now) return go();
  saveT = setTimeout(go, 400);
}
export async function saveRhythm(r, { count = true } = {}) {
  const c = ensureParts(sanitizeRhythm({ ...r, updatedAt: Date.now() }));
  await db.put("rhythms", c);
  const i = S.mine.findIndex(x => x.id === c.id);
  if (i >= 0) S.mine[i] = c; else S.mine.push(c);
  if (count) { S.set.changes++; saveSettings(); }
  return c;
}
export async function deleteRhythm(id) {
  await db.del("rhythms", id);
  S.mine = S.mine.filter(r => r.id !== id);
  if (S.set.cur === id) S.set.cur = S.builtin[0].id;
  S.set.changes++; saveSettings();
}
export const tempoOf = (r) => S.set.tempos[r.id] ?? r.tempo;
export const swingOf = (r) => S.set.swings[r.id] ?? r.swing;
export const kitOf = (r) => S.set.kits[r.id] ?? r.kit;

export async function saveSong(song, { count = true } = {}) {
  const c = sanitizeSong({ ...song, updatedAt: Date.now() });
  await db.put("songs", c);
  const i = S.songs.findIndex(x => x.id === c.id);
  if (i >= 0) S.songs[i] = c; else S.songs.push(c);
  if (count) { S.set.changes++; saveSettings(); }
  return c;
}
export async function deleteSong(id) {
  await db.del("songs", id);
  S.songs = S.songs.filter(x => x.id !== id);
  S.set.changes++; saveSettings();
}
// Canción lista para sonar: cada sección con su ritmo, batería y tempo
export function playableSong(song) {
  const secs = [];
  for (const x of song.secs) {
    const r = findRhythm(x.rid); if (!r) continue;
    secs.push({ ...x, r, kit: song.kit || kitOf(r), tempo: x.tempo || song.tempo || tempoOf(r), swing: swingOf(r) });
  }
  return { secs, end: song.end };
}
