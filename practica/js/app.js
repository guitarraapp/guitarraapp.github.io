// Gimnasio de guitarra · arranque y navegación
import { el, $, $$, toast, APP_VERSION } from "./util.js";
import { kvGet, all, getSettings } from "./db.js";
import { BLOCKS, EXERCISES, WARMUPS, SAFETY } from "./exercises.js";
import { openExercise } from "./player.js";
import { openWarmup } from "./warmup.js";
import { openMinute } from "./minute.js";
import { renderProgress } from "./progress.js";
import { renderMore, backupNow } from "./more.js";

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

async function renderHome() {
  const box = $("#home-body"), S = await getSettings();
  const res = await all("res");
  const best = (id) => res.filter(r => r.ex === id && r.ok).reduce((a, r) => Math.max(a, r.bpm), 0);
  box.innerHTML = "";
  box.append(el("p", { class: "lead", text: S.guitar === "electrica" ? "Guitarra eléctrica (púa) · se cambia en Más → Ajustes" : "Guitarra clásica (dedos) · se cambia en Más → Ajustes" }));
  for (const b of BLOCKS) {
    const card = el("section", { class: "block" + (b.soon ? " soon" : "") },
      el("div", { class: "block-head" }, el("span", { class: "block-icon", text: b.icon }), el("div", {}, el("h3", { text: b.name }), el("p", { class: "muted small", text: b.desc })),
        b.soon ? el("span", { class: "badge", text: `Llega en la ${b.soon}` }) : null));
    if (b.id === "cal") {
      for (const w of WARMUPS) card.append(el("button", { class: "ex", type: "button", onclick: () => { show("detail"); openWarmup(views.detail, w.id, { onBack: () => show("home") }); } },
        el("span", { class: "ex-name", text: w.name }), el("span", { class: "muted small", text: `${w.short} · ${w.mins}` })));
    } else if (!b.soon) {
      const list = EXERCISES.filter(x => x.block === b.id && (!x.guitar || x.guitar === S.guitar));
      for (const e of list) {
        const bb = best(e.id);
        const open = () => { show("detail"); (e.screen === "minute" ? openMinute(views.detail, { onBack: () => show("home") }) : openExercise(views.detail, e.id, { onBack: () => show("home") })); };
        card.append(el("button", { class: "ex", type: "button", onclick: open },
          el("span", { class: "ex-name", text: e.name }), el("span", { class: "muted small", text: e.short }),
          bb ? el("span", { class: "ex-best", text: e.screen === "minute" ? `${bb}/min` : `♩ ${bb}` }) : null));
      }
    }
    if (b.id === "md") card.append(el("p", { class: "muted small", style: { margin: "8px 4px 0" }, text: S.guitar === "electrica" ? "Ejercicios de púa. Los de dedos (i-m, arpegios, trémolo) salen con la guitarra clásica en Ajustes." : "Ejercicios de dedos. Los de púa salen con la guitarra eléctrica en Ajustes." }));
    box.append(card);
  }
  box.append(el("p", { class: "muted small safety", text: SAFETY }));
}

// Aviso de copia al entrar
async function backupBanner() {
  const S = await getSettings(), bk = await kvGet("backup", { last: 0, changes: 0 });
  const res = await all("res"), log = await all("log"), ideas = await kvGet("ideas", []);
  if (!res.length && !log.length && !ideas.length) return; // nada que copiar
  const days = bk.last ? (Date.now() - bk.last) / 864e5 : Infinity;
  const byDays = S.bkDays > 0 && days >= S.bkDays, byCh = S.bkChanges > 0 && (bk.changes || 0) >= S.bkChanges;
  if (!byDays && !byCh) return;
  const b = $("#banner");
  b.innerHTML = "";
  b.append(el("span", { text: bk.last ? (byCh ? `💾 Tienes ${bk.changes} dato(s) nuevo(s) sin copia.` : `💾 Hace ${Math.floor(days)} días de la última copia.`) : "💾 Aún no has hecho ninguna copia." }),
    el("button", { class: "btn small primary", type: "button", text: "Hacer copia", onclick: async () => { await backupNow(); b.hidden = true; } }),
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
show("home");
backupBanner();
window.addEventListener("error", (e) => { const m = String(e.message || e); if (!m.includes("ResizeObserver")) toast("Error: " + m, 5000); });
