// Utilidades comunes (sin dependencias externas)
export const APP_VERSION = "6.4.0";
export const APP_NAME = "Gimnasio de guitarra";

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Crea un elemento: el("div", {class:"x", text:"hola", onclick}, hijo1, hijo2…)
export function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k === "html") e.innerHTML = v;
    else if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2), v);
    else if (k === "value") e.value = v;
    else if (k === "checked") e.checked = !!v;
    else if (k === "style" && typeof v === "object") Object.assign(e.style, v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
}

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let toastT = 0;
export function toast(msg, ms = 2600) {
  const t = $("#toast");
  if (!t) return;
  t.textContent = msg; t.hidden = !msg;
  clearTimeout(toastT);
  if (msg) toastT = setTimeout(() => { t.hidden = true; }, ms);
}

// Ventana modal sencilla. buttons: [{label, value, primary, danger}]
// value puede ser una función (recibe la tarjeta): si devuelve undefined, la ventana sigue abierta.
// help: zona de ayuda → botón «?» en el título. wide: ventana más ancha.
let helpOpener = null;
export const setHelpOpener = (f) => { helpOpener = f; };
export function dialog({ title, body, buttons = [{ label: "Cerrar", value: null, primary: true }], help = "", wide = false }) {
  return new Promise(res => {
    const back = el("div", { class: "modal" });
    const close = (v) => { back.remove(); document.removeEventListener("keydown", onKey, true); res(v); };
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(null); } };
    const card = el("div", { class: "modal-card" + (wide ? " wide" : ""), role: "dialog", "aria-modal": "true" },
      el("div", { class: "modal-h" }, el("h3", { text: title }),
        help ? el("button", { class: "btn ghost help small", type: "button", text: "?", "aria-label": "Ayuda", onclick: () => helpOpener?.(help) }) : null),
      typeof body === "string" ? el("div", { class: "modal-body", html: body }) : el("div", { class: "modal-body" }, body),
      el("div", { class: "modal-foot" }, ...buttons.map(b => el("button", {
        class: "btn" + (b.primary ? " primary" : "") + (b.danger ? " danger" : ""), type: "button", text: b.label,
        onclick: () => { const v = typeof b.value === "function" ? b.value(card) : b.value; if (v !== undefined) close(v); },
      }))));
    card.closeWith = close;
    back.append(card);
    back.addEventListener("click", (e) => { if (e.target === back) close(null); });
    document.addEventListener("keydown", onKey, true);
    document.body.append(back);
    card.querySelector(".modal-foot .btn.primary")?.focus();
  });
}
export const confirmDialog = (title, text, ok = "Aceptar", danger = false) =>
  dialog({ title, body: el("p", { text }), buttons: [{ label: "Cancelar", value: false }, { label: ok, value: true, primary: true, danger }] });

export function fmtDate(t) {
  const d = new Date(t);
  return d.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
}
export const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

export function download(blob, name) {
  const a = el("a", { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// Pantalla encendida mientras se practica
let wl = null;
export async function keepAwake(on) {
  try {
    if (on && "wakeLock" in navigator && !wl) { wl = await navigator.wakeLock.request("screen"); wl.addEventListener?.("release", () => { wl = null; }); }
    else if (!on && wl) { await wl.release(); wl = null; }
  } catch { /* no disponible */ }
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && window.__gmAwake) keepAwake(true); });
