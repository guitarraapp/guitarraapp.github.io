// Vigilante de arranque (script normal, no módulo): si la app no arranca en unos segundos, en vez de una
// página en blanco muestra qué ha fallado y ofrece reparar (borra solo la caché de esta app, nunca tus datos).
(function () {
  var errs = [];
  window.addEventListener("error", function (e) {
    var t = e.target && e.target !== window && (e.target.src || e.target.href);
    errs.push(t ? "No se pudo cargar " + t.replace(location.origin, "") : (e.message || "Error") + (e.filename ? " (" + e.filename.replace(location.origin, "") + ":" + e.lineno + ")" : ""));
  }, true);
  window.addEventListener("unhandledrejection", function (e) { errs.push(String(e.reason && e.reason.message || e.reason)); });
  setTimeout(function () {
    if (window.__bateriaOK) return;
    var box = document.createElement("div");
    box.className = "boot-fail";
    box.innerHTML = "<h2>La Caja de ritmos no ha podido arrancar</h2>" +
      "<p>Lo más habitual es que falte algún archivo en la carpeta <b>bateria</b> de GitHub (la web de GitHub sube como mucho 100 archivos de cada vez) o que el navegador tenga guardada una versión a medias.</p>" +
      "<p class='boot-err'></p>" +
      "<p><button id='bootRetry'>Reintentar</button> <button id='bootFix'>Reparar (borra la caché de esta app, no tus ritmos)</button></p>";
    box.querySelector(".boot-err").textContent = errs.length ? "Detalle: " + errs.slice(0, 4).join(" · ") : "Sin más detalle.";
    document.body.appendChild(box);
    document.getElementById("bootRetry").onclick = function () { location.reload(); };
    document.getElementById("bootFix").onclick = function () {
      var jobs = [];
      if (window.caches) jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf("bateria-") === 0; }).map(function (k) { return caches.delete(k); })); }));
      if (navigator.serviceWorker) jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.filter(function (r) { return r.scope.indexOf("/bateria/") >= 0; }).map(function (r) { return r.unregister(); })); }));
      Promise.all(jobs).then(function () { location.reload(); }, function () { location.reload(); });
    };
  }, 6000);
})();
