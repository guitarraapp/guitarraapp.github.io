// 11.20: modo oscuro. Script clásico (no módulo) que se carga en <head>, antes de pintar nada, para que no
// parpadee en blanco al abrir. Se guarda en este aparato (localStorage): el móvil puede ir en oscuro y el
// portátil en claro. Ajustes → Apariencia lo cambia con window.ptTheme.
(function () {
  "use strict";
  var K_MODE = "pt-theme", K_PAGES = "pt-darkpages";
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function read(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* almacenamiento bloqueado: solo para esta sesión */ } }
  function mode() { var m = read(K_MODE, "auto"); return m === "light" || m === "dark" ? m : "auto"; }
  function darkPages() { return read(K_PAGES, "0") === "1"; }
  function resolved() { var m = mode(); return m === "auto" ? (mq && mq.matches ? "dark" : "light") : m; }
  function apply() {
    var r = document.documentElement, t = resolved();
    r.setAttribute("data-theme", t);
    if (t === "dark" && darkPages()) r.setAttribute("data-pages", "dark"); else r.removeAttribute("data-pages");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "dark" ? "#1d2624" : "#147d68");
    try { document.dispatchEvent(new CustomEvent("pt-theme", { detail: { theme: t, pages: darkPages() } })); } catch (e) { /* nada */ }
  }
  if (mq) { if (mq.addEventListener) mq.addEventListener("change", apply); else if (mq.addListener) mq.addListener(apply); }
  window.ptTheme = {
    mode: mode, darkPages: darkPages, resolved: resolved,
    setMode: function (m) { write(K_MODE, m === "light" || m === "dark" ? m : "auto"); apply(); },
    setDarkPages: function (on) { write(K_PAGES, on ? "1" : "0"); apply(); },
  };
  apply();
  // el <meta theme-color> aún no existe si este script va antes; se vuelve a poner al cargar
  document.addEventListener("DOMContentLoaded", apply);
})();
