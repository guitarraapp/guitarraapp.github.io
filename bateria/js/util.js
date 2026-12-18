export const APP_VERSION = "1.1.0";
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k === "html") e.innerHTML = v;
    else if (k === "style" && typeof v === "object") Object.assign(e.style, v);
    else if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2), v);
    else if (k === "dataset") Object.assign(e.dataset, v);
    else if (v === true) e.setAttribute(k, "");
    else e.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return e;
}
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const clone = (o) => JSON.parse(JSON.stringify(o));

let toastT = 0;
export function toast(msg, ms = 2800) {
  let t = $("#toast");
  if (!t) { t = el("div", { id: "toast", role: "status", "aria-live": "polite" }); document.body.append(t); }
  t.textContent = msg; t.classList.add("on");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), ms);
}

// Ventana sencilla. buttons: [{text, value, primary, danger}] → devuelve el value pulsado (o null al cerrar)
export function modal({ title, body, buttons = [{ text: "Cerrar", value: null }], wide = false }) {
  return new Promise(res => {
    const close = (v) => { bg.remove(); document.removeEventListener("keydown", onKey, true); res(v); };
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(null); } };
    const box = el("div", { class: "modal" + (wide ? " wide" : ""), role: "dialog", "aria-modal": "true" },
      title ? el("h2", { text: title }) : null,
      el("div", { class: "modal-body" }, body),
      el("div", { class: "modal-btns" }, buttons.map(b => el("button", { class: "btn" + (b.primary ? " primary" : "") + (b.danger ? " danger" : ""), text: b.text, onclick: () => close(typeof b.value === "function" ? b.value() : b.value) }))));
    const bg = el("div", { class: "modal-bg", onclick: (e) => { if (e.target === bg) close(null); } }, box);
    document.body.append(bg);
    document.addEventListener("keydown", onKey, true);
    box.querySelector(".btn.primary, .btn")?.focus();
  });
}
export const confirmBox = (title, text, ok = "Aceptar", danger = false) =>
  modal({ title, body: el("p", { text }), buttons: [{ text: "Cancelar", value: false }, { text: ok, value: true, primary: !danger, danger }] });
export function promptBox(title, label, value = "", ok = "Aceptar") {
  const inp = el("input", { type: "text", value, maxlength: 60 });
  setTimeout(() => { inp.focus(); inp.select(); }, 30);
  inp.addEventListener("keydown", e => { if (e.key === "Enter") inp.closest(".modal").querySelector(".btn.primary").click(); });
  return modal({ title, body: el("label", { class: "fld" }, el("span", { text: label }), inp), buttons: [{ text: "Cancelar", value: null }, { text: ok, value: () => inp.value.trim() || null, primary: true }] });
}
export const fmtDate = (t) => t ? new Date(t).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }) : "nunca";
export const today = () => new Date().toISOString().slice(0, 10);
export function download(name, data, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const a = el("a", { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
