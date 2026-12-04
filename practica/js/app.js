// Gimnasio de guitarra · arranque y navegación
import { el, $, $$, toast, dialog, APP_VERSION, setHelpOpener } from "./util.js";
import { openHelp } from "./helpzones.js";
import { driveConnected, driveAutoDue, uploadNow } from "./drive.js";
import { kvGet, all, getSettings } from "./db.js";
import { BLOCKS, EXERCISES, WARMUPS, SAFETY } from "./exercises.js";
import { openExercise } from "./player.js";
import { openWarmup } from "./warmup.js";
import { openMinute } from "./minute.js";
import { renderProgress } from "./progress.js";
import { renderMore, backupNow } from "./more.js";
import { routineCard, openRoutine, buildRoutine, todayRoutine, nextIndex, markStep } from "./routine.js";

const views = { home: $("#v-home"), progress: $("#v-progress"), more: $("#v-more"), detail: $("#v-detail") };
let current = "home";

function show(name) {
  current = name;
  for (const [k, v] of Object.entries(views)) v.hidden = k !== name;
  $("#nav").hidden = name === "detail";
  $$("#nav button").forEach(b => b.classList.toggle("sel", b.dataset.v === name));
  if (name === "progress") renderProgress($("#progress-body"));
  if (name === "more") renderMore($("#more-body"), { onChange: () => {} });
  if (name === "home") renderHome();
  window.scrollTo(0, 0);
}
$$("#nav button").forEach(b => b.addEventListener("click", () => show(b.dataset.v)));

// ---- Inicio: rutina de hoy + categorías en botones grandes (cada una abre su lista) ----
const lastMap = async () => { const m = {}; for (const l of await all("log")) m[l.ex] = Math.max(m[l.ex] || 0, l.d); return m; };
const ago = (t) => { if (!t) return "sin practicar"; const d = Math.floor((Date.now() - t) / 864e5); return d <= 0 ? "hoy" : d === 1 ? "ayer" : `hace ${d} días`; };
const exList = (b, S) => b === "cal" ? WARMUPS : EXERCISES.filter(x => x.block === b && (!x.guitar || x.guitar === S.guitar));

async function renderHome() {
  const box = $("#home-body"), S = await getSettings(), last = await lastMap();
  box.innerHTML = "";
  box.append(await routineCard({ onStart: () => startRoutine(), onOpen: () => openRoutineScreen() }));
  const grid = el("div", { class: "cats" });
  for (const b of BLOCKS.filter(x => !x.soon && x.id !== "rutina")) {
    const list = exList(b.id, S), when = Math.max(0, ...list.map(e => last[e.id] || 0));
    grid.append(el("button", { class: "cat", type: "button", onclick: () => openCat(b.id) },
      el("span", { class: "cat-ic", text: b.icon }),
      el("span", { class: "cat-name", text: b.name }),
      el("span", { class: "cat-sub", text: `${list.length} ${b.id === "cal" ? "rutinas" : "ejercicios"} · ${ago(when)}` })));
  }
  box.append(el("h3", { class: "sec", text: "O elige tú" }), grid,
    el("p", { class: "lead", text: S.guitar === "electrica" ? "Guitarra eléctrica (púa) · se cambia en Más → Ajustes" : "Guitarra clásica (dedos) · se cambia en Más → Ajustes" }),
    el("p", { class: "muted small safety", text: SAFETY }));
}

async function openCat(bid) {
  show("detail");
  const root = views.detail, S = await getSettings(), b = BLOCKS.find(x => x.id === bid), res = await all("res"), last = await lastMap();
  const best = (id) => res.filter(r => r.ex === id && r.ok).reduce((a, r) => Math.max(a, r.bpm), 0);
  const back = () => openCat(bid);
  const list = el("div", { class: "scroll" }, el("p", { class: "muted small", text: b.desc }));
  if (bid === "cal") for (const w of WARMUPS) list.append(el("button", { class: "ex", type: "button", onclick: () => openWarmup(root, w.id, { onBack: back }) },
    el("span", { class: "ex-name", text: w.name }), el("span", { class: "muted small", text: `${w.short} · ${w.mins} · ${ago(last[w.id])}` })));
  else for (const e of exList(bid, S)) {
    const bb = best(e.id);
    const open = () => e.screen === "minute" ? openMinute(root, { onBack: back }) : openExercise(root, e.id, { onBack: back });
    list.append(el("button", { class: "ex", type: "button", onclick: open },
      el("span", { class: "ex-name", text: e.name }), el("span", { class: "muted small", text: `${e.short} · ${ago(last[e.id])}` }),
      bb ? el("span", { class: "ex-best", text: e.screen === "minute" ? `${bb}/min` : `♩ ${bb}` }) : null));
  }
  if (bid === "md") list.append(el("p", { class: "muted small", style: { margin: "10px 4px" }, text: S.guitar === "electrica" ? "Ejercicios de púa. Los de dedos (i-m, arpegios, trémolo) salen con la guitarra clásica en Ajustes." : "Ejercicios de dedos. Los de púa salen con la guitarra eléctrica en Ajustes." }));
  root.innerHTML = "";
  root.append(el("header", { class: "top" },
    el("button", { class: "btn ghost", type: "button", text: "←", "aria-label": "Volver", onclick: () => show("home") }),
    el("h2", { text: `${b.icon} ${b.name}` }), el("button", { class: "btn ghost help", type: "button", text: "?", "aria-label": "Ayuda", "data-help": bid === "cal" ? "calentamiento" : bid === "acordes" ? "acordes" : "categoria" })), list);
  window.scrollTo(0, 0);
}

// ---- Rutina ----
async function openRoutineScreen() { show("detail"); await openRoutine(views.detail, { onBack: () => show("home"), runStep }); }
async function startRoutine() {
  const S = await getSettings(); let r = await todayRoutine(S) || await buildRoutine(S);
  const k = nextIndex(r); if (k < 0) { openRoutineScreen(); return; }
  runStep(k);
}
async function runStep(i) {
  const S = await getSettings(), r = await todayRoutine(S) || await buildRoutine(S), st = r.steps[i];
  if (!st) return openRoutineScreen();
  const ctx = { n: i + 1, of: r.steps.length, mins: st.mins, last: i === r.steps.length - 1,
    next: async () => {
      const r2 = await markStep(i, true);
      const k = nextIndex(r2);
      if (k < 0) { show("home"); await dialog({ title: "¡Rutina completada! 🎉", body: el("p", { text: `${r2.mins} minutos de práctica. Mañana te propongo otros ejercicios.` }) }); renderHome(); }
      else runStep(k);
    } };
  show("detail");
  const back = () => openRoutineScreen();
  if (st.kind === "warm") openWarmup(views.detail, st.id, { onBack: back, routine: ctx });
  else if (st.kind === "minute") openMinute(views.detail, { onBack: back, routine: ctx });
  else openExercise(views.detail, st.id, { onBack: back, routine: ctx });
}

// Aviso de copia al entrar
async function backupBanner() {
  const S = await getSettings(), bk = await kvGet("backup", { last: 0, changes: 0 });
  const res = await all("res"), log = await all("log"), ideas = await kvGet("ideas", []), pz = await kvGet("pieces", []);
  if (!res.length && !log.length && !ideas.length && !pz.length) return; // nada que copiar
  const days = bk.last ? (Date.now() - bk.last) / 864e5 : Infinity;
  const byDays = S.bkDays > 0 && days >= S.bkDays, byCh = S.bkChanges > 0 && (bk.changes || 0) >= S.bkChanges;
  if (!byDays && !byCh) return;
  // subida automática a Drive: solo si el usuario la activó (viene desactivada)
  let auto = false; try { auto = await driveAutoDue(); } catch (e) { console.warn(e); }
  if (auto && await uploadNow({ auto: true })) return;
  const drv = await driveConnected();
  const b = $("#banner");
  b.innerHTML = "";
  b.append(el("span", { text: bk.last ? (byCh ? `💾 Tienes ${bk.changes} dato(s) nuevo(s) sin copia.` : `💾 Hace ${Math.floor(days)} días de la última copia.`) : "💾 Aún no has hecho ninguna copia." }),
    drv ? el("button", { class: "btn small primary", type: "button", text: "☁️ Subir a Drive", onclick: async () => { if (await uploadNow()) b.hidden = true; } }) : null,
    el("button", { class: "btn small" + (drv ? "" : " primary"), type: "button", text: drv ? "Descargar" : "Hacer copia", onclick: async () => { await backupNow(); b.hidden = true; } }),
    el("button", { class: "btn small", type: "button", text: "Más tarde", onclick: () => { b.hidden = true; } }));
  b.hidden = false;
}

// Service worker (solo su carpeta y su caché «gimnasio-»)
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js", { scope: "./" }).then(reg => {
    reg.addEventListener("updatefound", () => {
      const nw = reg.installing;
      nw?.addEventListener("statechange", () => {
        if (nw.state === "installed" && navigator.serviceWorker.controller) {
          const b = $("#update"); b.hidden = false;
          b.querySelector("button").onclick = () => { nw.postMessage("skip"); };
        }
      });
    });
  }).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (!reloaded) { reloaded = true; location.reload(); } });
}

$("#ver").textContent = `v${APP_VERSION}`;
setHelpOpener(openHelp);
// cualquier botón con data-help="zona" (o "zona#apartado") abre la ayuda de esa zona
document.addEventListener("click", (e) => { const h = e.target.closest?.("[data-help]"); if (h) { e.preventDefault(); openHelp(h.dataset.help); } });
show("home");
backupBanner();
window.addEventListener("error", (e) => { const m = String(e.message || e); if (!m.includes("ResizeObserver")) toast("Error: " + m, 5000); });
