// Fase 11.2: «Sonidos del acompañamiento»: cómo instalarlos y si están instalados en esta web
import { el, dialog } from "./util.js";

export const SOUNDS_HELP_HTML = `
<p>El acompañamiento suena con <b>instrumentos grabados</b> (guitarras, bajos, piano, cuerdas, acordeón y cuatro baterías con percusión latina).
Salen del banco de sonidos gratuito de MuseScore (licencia MIT). Ocupan unos 25 MB y se guardan <b>en tu propia web de GitHub</b>, fuera de la carpeta de la app.
La app los lee de ahí (nunca de webs de terceros) y la primera vez se quedan guardados en el aparato para funcionar sin conexión.
Si no están, suena una versión básica sintetizada.</p>
<h4>Instalar (una sola vez)</h4>
<ol>
<li>Descarga el archivo <b>sonidos.zip</b> que te pasé junto con la app (si lo has perdido, mira «Volver a generarlos» más abajo).</li>
<li>Descomprímelo: sale una carpeta <b>sonidos</b> con <code>sonidos.json</code>, varios <code>.wav</code> y <code>LICENCIA.txt</code>.</li>
<li>En GitHub, entra en tu repositorio <b>guitarraapp.github.io</b> (la raíz, donde está el <code>index.html</code> del portal, <b>no</b> dentro de <code>editorpartituras</code>).</li>
<li><b>Add file → Upload files</b> y arrastra la carpeta <b>sonidos</b> entera. Pulsa <b>Commit changes</b>.</li>
<li>Espera uno o dos minutos y vuelve aquí: el estado de arriba debe decir «Instalados».</li>
</ol>
<p>Al actualizar la app (borrar <code>editorpartituras</code> y subir el zip nuevo) los sonidos <b>no se tocan</b>: están en otra carpeta.
Solo hay que volver a subirlos si alguna versión trae un <code>sonidos.zip</code> nuevo (te lo diré).</p>
<h4>En el móvil y la tablet</h4>
<p>No hay que hacer nada: al usar el acompañamiento por primera vez con conexión, la app los descarga de tu web y los guarda (tarda unos segundos la primera vez).</p>
<h4>Volver a generarlos</h4>
<p>Se sacan del archivo <code>MuseScore_General.sf3</code> (36 MB, licencia MIT), que se descarga de
<code>https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf3</code>.
La conversión la hice yo (Claude) con un programa propio; si algún día hace falta repetirla, pásale ese archivo a Claude y pídele «el paquete de sonidos del editor de partituras».</p>`;

export async function openSoundsHelp() {
  const state = el("p", { class: "sh-state", text: "Comprobando…" });
  const body = el("div", { class: "help sh" }, state);
  body.insertAdjacentHTML("beforeend", SOUNDS_HELP_HTML);
  const check = async () => {
    state.textContent = "Comprobando…"; state.className = "sh-state";
    try {
      const m = await import("./backing.js");
      const st = await m.soundsState();
      if (st.ok) { state.textContent = `✅ Instalados: ${st.n} instrumentos (versión ${st.version}).`; state.classList.add("ok"); }
      else { state.textContent = st.why === "bad" ? "⚠ Hay una carpeta «sonidos» pero su contenido no es válido. Vuelve a subirla." : `❌ No instalados: no encuentro ${m.SOUNDS_URL}sonidos.json`; state.classList.add("no"); }
    } catch (e) { state.textContent = "No se pudo comprobar: " + (e?.message || e); }
  };
  check();
  await dialog({ title: "🎵 Sonidos del acompañamiento", body, wide: true, buttons: [{ label: "Comprobar otra vez", validate: () => { check(); return false; } }, { label: "Cerrar", primary: true, value: true }] });
}
