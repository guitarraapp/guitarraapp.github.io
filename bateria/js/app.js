// Arranque: carga los datos de IndexedDB, monta las tres pestañas y registra la PWA.
import { el, $, $$, toast, APP_VERSION } from "./util.js";
import { loadAll, S } from "./state.js";
import { persist } from "./db.js";
import { buildPlay, showRhythm } from "./play.js";
import { buildEdit, enterEdit, stopTest } from "./edit.js";
import { buildMore, backupReminder } from "./more.js";
import { buildSongs, enterSongs, leaveSongs } from "./songs.js";

async function main() {
  $("#ver").textContent = "v" + APP_VERSION;
  try { await loadAll(); } catch (e) { window.__bateriaOK = true; $("#app").innerHTML = ""; $("#app").append(el("p", { class: "card", text: "No se pudo abrir la base de datos del navegador: " + e.message + ". Si es una ventana privada, ábrela en una normal." })); return; }
  buildPlay($("#tab-play")); buildEdit($("#tab-edit")); buildSongs($("#tab-songs")); buildMore($("#tab-more"));
  for (const b of $$(".nav button")) b.addEventListener("click", () => show(b.dataset.tab));
  show("play");
  window.__bateriaOK = true; // el vigilante de arranque (boot.js) ya no hace falta
  persist();
  setTimeout(backupReminder, 700);
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}
function show(tab) {
  for (const b of $$(".nav button")) b.classList.toggle("on", b.dataset.tab === tab);
  for (const s of $$(".tab-page")) s.hidden = s.id !== "tab-" + tab;
  if (tab !== "songs") leaveSongs();
  if (tab === "edit") enterEdit(); else if (S.engine.loopPart) stopTest();
  if (tab === "play" && !S.engine.playing) showRhythm();
  if (tab === "songs") { if (S.engine.playing && !S.engine.song) S.engine.stop(); enterSongs(); }
  window.scrollTo(0, 0);
}
main();
