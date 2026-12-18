// Arranque: carga los datos de IndexedDB, monta las tres pestañas y registra la PWA.
import { el, $, $$, toast, APP_VERSION } from "./util.js";
import { loadAll, S } from "./state.js";
import { persist } from "./db.js";
import { buildPlay } from "./play.js";
import { buildEdit, enterEdit, stopTest } from "./edit.js";
import { buildMore, backupReminder } from "./more.js";

async function main() {
  $("#ver").textContent = "v" + APP_VERSION;
  try { await loadAll(); } catch (e) { $("#app").innerHTML = ""; $("#app").append(el("p", { class: "card", text: "No se pudo abrir la base de datos del navegador: " + e.message })); return; }
  buildPlay($("#tab-play")); buildEdit($("#tab-edit")); buildMore($("#tab-more"));
  for (const b of $$(".nav button")) b.addEventListener("click", () => show(b.dataset.tab));
  show("play");
  persist();
  setTimeout(backupReminder, 700);
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}
function show(tab) {
  for (const b of $$(".nav button")) b.classList.toggle("on", b.dataset.tab === tab);
  for (const s of $$(".tab-page")) s.hidden = s.id !== "tab-" + tab;
  if (tab === "edit") enterEdit(); else if (S.engine.loopPart) stopTest();
  window.scrollTo(0, 0);
}
main();
