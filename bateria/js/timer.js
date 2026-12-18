// Reloj en un «worker»: sigue marcando aunque la pestaña quede en segundo plano.
let id = 0;
self.onmessage = (e) => {
  if (e.data === "start") { clearInterval(id); id = setInterval(() => self.postMessage("tick"), 20); }
  else if (e.data === "stop") { clearInterval(id); id = 0; }
};
