// Ayuda por zonas: cada pantalla tiene su «?» con lo que se puede hacer ahí.
// Más → Ayuda y manual reúne todas las zonas y abre el manual en PDF.
import { el, dialog } from "./util.js";

export const MANUAL_URL = "manual/Manual_Gimnasio.pdf";

export const ZONES = {
  inicio: { t: "🏋️ Inicio (Entrenar)", h: `
<p>Es la pantalla de entrada. Tiene dos caminos:</p>
<ul>
<li><b>Rutina de hoy</b> (arriba): pulsa <b>▶ Empezar</b> y la app te lleva paso a paso: calentamiento y un ejercicio de cada bloque. <b>Ver y ajustar</b> abre la lista para cambiar la duración o los ejercicios.</li>
<li><b>O elige tú</b>: cinco botones grandes, uno por categoría (Calentamiento, Dedos, Mano derecha, Velocidad, Acordes). Cada botón dice cuántos ejercicios tiene y cuándo practicaste por última vez. Al tocarlo se abre su lista.</li>
</ul>
<p>Debajo se indica qué guitarra está elegida (clásica o eléctrica). Se cambia en <b>Más → Ajustes</b> y cambia los ejercicios de mano derecha.</p>
<p>Abajo tienes la barra con <b>Entrenar</b>, <b>Progreso</b> y <b>Más</b>.</p>` },

  categoria: { t: "📋 Lista de ejercicios", h: `
<p>Los ejercicios de una categoría. Cada uno muestra una línea de qué es, cuándo lo practicaste por última vez y, a la derecha, tu <b>mejor tempo limpio</b> (♩) si ya lo has anotado.</p>
<p>Toca un ejercicio para abrirlo. Al salir de él con <b>←</b> vuelves a esta lista.</p>
<p>En <b>Mano derecha</b> los ejercicios dependen de la guitarra elegida en Ajustes: dedos (i-m, arpegios, trémolo) con la clásica, púa (alterna, cruces, saltos, palm mute) con la eléctrica.</p>` },

  ejercicio: { t: "🎼 Pantalla del ejercicio", h: `
<h4 id="h-ver">Lo que ves</h4>
<ul>
<li><b>Cómo hacerlo</b>: la explicación del ejercicio (plegada).</li>
<li><b>⚙ Opciones del ejercicio</b>: cuerdas, recorrido, traste, dedos, notas por pulso… Cada ejercicio tiene las suyas. Se guardan solas para la próxima vez.</li>
<li>La <b>tablatura</b> con los números de dedo (y el <b>pentagrama</b> si lo activas en Ajustes). Un cursor marca la nota que toca.</li>
<li>Tu <b>mejor tempo limpio</b> con esas opciones.</li>
</ul>
<h4 id="h-tocar">Tocar</h4>
<ol>
<li>Ajusta el tempo con <b>−</b> y <b>+</b> (o toca el número). Empieza lento: limpio antes que rápido.</li>
<li>Elige cuántas <b>vueltas</b> forman un bloque (1, 2, 4, 8 o sin parar).</li>
<li>Pulsa <b>▶ Empezar</b>. Suena un compás de entrada y luego el metrónomo. La barra espaciadora también empieza y para.</li>
</ol>
<h4 id="h-anotar">Anotar el bloque</h4>
<p>Al terminar cada bloque te pregunta <b>¿Cómo ha salido?</b>: <b>✓ Limpio</b>, <b>✗ Con fallos</b> o <b>↻ Repetir sin anotar</b>. Con un pedal Bluetooth o el teclado: <b>→</b> limpio, <b>←</b> con fallos.</p>
<p>Tras varios bloques limpios seguidos (3 por defecto) te propone <b>subir el tempo</b> unos pulsos (4 por defecto), o sube solo si así lo eliges en Ajustes.</p>
<h4 id="h-escalera">Escalera de tempo</h4>
<p>En las opciones: empieza en el tempo de abajo y sube solo cada pocas vueltas hasta el tope que pongas. Al parar te pregunta hasta qué tempo te ha salido limpio y lo anota.</p>
<h4 id="h-rutina">Dentro de la rutina</h4>
<p>Arriba aparece la barra de la rutina: «paso 3 de 6», la cuenta atrás y <b>Siguiente ▶</b>. Al acabar el tiempo suenan dos pitidos, pero no se corta: pasas cuando quieras.</p>` },

  acordes: { t: "🎸 Cambios de acorde y CAGED", h: `
<p>En esta categoría hay cuatro ejercicios:</p>
<ul>
<li><b>Un minuto</b>: cuántos cambios limpios haces en 60 segundos entre dos acordes. Tiene su propia ayuda.</li>
<li><b>Progresiones con metrónomo</b>: elige una progresión (o escribe <b>la mía</b>, con los acordes separados por espacios), cada cuántos tiempos se cambia y el rasgueo. Los diagramas van marcando el acorde que toca y el siguiente.</li>
<li><b>CAGED: un acorde en las 5 formas</b>: el mismo acorde (mayor o menor) subiendo y bajando por el mástil con las formas de Do, La, Sol, Mi y Re.</li>
<li><b>CAGED: I-IV-V en una zona</b>: tres acordes de un tono sin mover la mano, con las formas de Mi y de La.</li>
</ul>
<p>Se anotan igual que los demás ejercicios: tempo limpio por bloques.</p>` },

  minuto: { t: "⏱ Un minuto", h: `
<ol>
<li>Elige los dos acordes en los desplegables, o toca una de las parejas propuestas.</li>
<li>Elige la duración (30 s, 1 min o 2 min) y pulsa <b>▶ Empezar</b>.</li>
<li>Cambia entre los dos acordes tantas veces como puedas, solo cambios limpios.</li>
<li>Al acabar, escribe cuántos cambios has hecho y pulsa <b>Guardar</b> (o <b>No anotar</b>).</li>
</ol>
<p>Cada pareja guarda su récord y su historial, separados por duración.</p>` },

  calentamiento: { t: "🤲 Calentamiento", h: `
<p>Tres rutinas con temporizador: <b>Antes de tocar</b> (≈ 4 min), <b>Rápido</b> (≈ 2 min) y <b>Pausa entre ejercicios</b> (≈ 1 min).</p>
<ul>
<li>Pulsa ▶ y sigue las indicaciones de cada paso. Suena un aviso al cambiar de paso.</li>
<li><b>◀ Anterior</b> y <b>Siguiente ▶</b> para moverte a mano.</li>
<li>La pantalla se mantiene encendida mientras dura.</li>
</ul>
<p>Nada de esto debe doler. Si notas dolor, hormigueo o pinchazos, para y descansa.</p>` },

  rutina: { t: "📅 Rutina de hoy", h: `
<ul>
<li><b>Duración</b>: 10, 15, 20 o 30 minutos. <b>↻ Rehacer</b> crea otra con la duración elegida.</li>
<li>Empieza siempre con el calentamiento y luego pone un ejercicio de cada bloque, empezando por los que llevas más tiempo sin hacer: así rota sola de un día a otro.</li>
<li>Cada paso tiene sus minutos. Toca su nombre para hacerlo, o marca la casilla para darlo por hecho.</li>
<li><b>↻</b> en un paso lo cambia por otro ejercicio del mismo bloque.</li>
<li><b>Qué bloques entran</b>: quita o pon bloques y la pausa de mitad (rutinas de 20 min o más). Se aplica al rehacer.</li>
</ul>
<p>Cada ejercicio usa tus últimas opciones y tu último tempo. La rutina se guarda todo el día: puedes dejarla y seguir más tarde. Cuando la completas queda marcada en el Diario.</p>` },

  progreso: { t: "📈 Progreso", h: `
<h4 id="h-resumen">📈 Resumen</h4>
<p>Minutos de los últimos 7 días, días practicados y rutinas completas. Las barras muestran los minutos de cada día de las dos últimas semanas.</p>
<p><b>Tempo limpio por ejercicio</b>: cada ejercicio con sus opciones, su mejor tempo limpio, el porcentaje de bloques limpios y una pequeña gráfica de cómo ha subido.</p>
<h4 id="h-diario">📔 Diario</h4>
<p>Cada día con lo que practicaste, los minutos, el tempo limpio y «Rutina ✓» si la completaste. Con <b>+ Nota</b> apuntas cómo te has notado (admite varias líneas). La nota se edita o se borra desde el mismo botón.</p>
<h4 id="h-piezas">🎼 Piezas</h4>
<p>Tus piezas, escritas a mano:</p>
<ol>
<li><b>+ Añadir pieza</b>: nombre, <b>tempo normal</b> (el de la partitura o la grabación), <b>mi tempo</b> (al que te sale limpia ahora) y una nota opcional.</li>
<li>Cuando consigas más velocidad, pulsa <b>♩ Nuevo tempo</b>: queda en el historial y se ve en la gráfica.</li>
<li>La barra muestra qué porcentaje del tempo normal llevas.</li>
</ol>
<p><b>Editar</b> cambia cualquier dato; <b>Borrar</b> quita la pieza y su historial.</p>` },

  mas: { t: "⋯ Más", h: `
<ul>
<li><b>❓ Ayuda y manual</b>: todas estas ayudas y el manual en PDF.</li>
<li><b>⚙ Ajustes</b>: guitarra, mano derecha, metrónomo, tempo limpio y aviso de copia.</li>
<li><b>💾 Copia de seguridad</b>: archivo en este equipo y copias en Google Drive.</li>
<li><b>💡 Ideas de mejora</b>: tu lista de ideas para la app.</li>
<li><b>ℹ️ Acerca de</b>: versión y «Forzar actualización».</li>
</ul>` },

  ajustes: { t: "⚙ Ajustes", h: `
<ul>
<li><b>Guitarra</b>: clásica (dedos) o eléctrica (púa). Cambia los ejercicios de mano derecha.</li>
<li><b>Mano derecha en clásica</b>: los dedos que alternan en los ejercicios de mano izquierda (i-m, m-i, m-a o pulgar).</li>
<li><b>Ver el número de dedo</b>, <b>ver también el pentagrama</b> y <b>que suenen las notas</b> (una guitarra sencilla toca el ejercicio contigo).</li>
<li><b>Metrónomo</b>: sonido, volumen, subdivisiones y compases de entrada.</li>
<li><b>Tempo limpio</b>: vueltas por bloque, cuántos bloques limpios seguidos hacen falta para subir, cuántos pulsos se sube y si sube sin preguntar.</li>
<li><b>Aviso de copia al entrar</b>: días sin copia y datos nuevos que hacen saltar el aviso (0 = no avisar).</li>
</ul>` },

  copia: { t: "💾 Copia de seguridad y Drive", h: `
<p>Tus datos viven solo en este navegador. Haz copia de vez en cuando.</p>
<h4 id="h-archivo">En este equipo</h4>
<p><b>Descargar copia</b> guarda un archivo .json. <b>Restaurar copia…</b> lo carga: antes comprueba que es válido, te dice lo que trae y descarga una copia de lo que hay ahora.</p>
<h4 id="h-drive">En Google Drive</h4>
<ol>
<li><b>Conectar con Drive</b>: pega la dirección (/exec) y la clave del <b>mismo puente</b> que usan tus otras apps (versión 2). Si es de la versión 1, «Cómo crear o actualizar el puente» explica cómo actualizarlo.</li>
<li><b>☁️ Subir copia ahora</b> cuando quieras guardar. Las copias van cifradas a Apps/Backups/gimnasio/general y se guardan las 10 últimas (configurable).</li>
<li>En otro equipo: <b>Cargar desde Drive</b> (o <b>Ver copias en Drive</b>) y elige la copia. Antes de sustituir nada se descarga una copia de lo que había.</li>
</ol>
<p>La subida es <b>manual</b>. Si antes de subir ve en Drive una copia más reciente (de otro equipo), te avisa para que la cargues primero. La subida automática al abrir existe, pero viene desactivada.</p>
<p>La dirección y la clave del puente se guardan cifradas en este equipo y no se vuelven a mostrar.</p>` },

  ideas: { t: "💡 Ideas de mejora", h: `
<p>Escribe la idea (admite varias líneas) y pulsa <b>Añadir idea</b>. Cada idea se puede marcar como <b>Implementada</b>, <b>Editar</b> o <b>Borrar</b>. Las implementadas quedan al final, tachadas. Entran en la copia de seguridad.</p>` },
};

const ORDER = ["inicio", "rutina", "categoria", "ejercicio", "acordes", "minuto", "calentamiento", "progreso", "mas", "ajustes", "copia", "ideas"];

export function openManual() {
  const a = el("a", { href: MANUAL_URL, target: "_blank", rel: "noopener" });
  document.body.append(a); a.click(); a.remove();
}

// zone: "zona" o "zona#apartado". extra: HTML del ejercicio («Cómo hacerlo»), que va delante.
export function openHelp(zone, { title = "", extra = "" } = {}) {
  const [z, anchor] = String(zone || "inicio").split("#");
  const Z = ZONES[z] || ZONES.inicio;
  const body = el("div", { class: "hz" });
  if (extra) {
    body.append(el("div", { class: "how", html: extra }));
    const more = el("details", { class: "card" }, el("summary", { text: `Ayuda de la pantalla · ${Z.t}` }));
    more.append(el("div", { class: "hz", html: Z.h }));
    body.append(more);
  } else body.append(el("div", { html: Z.h }));
  body.append(el("div", { class: "hz-links" },
    el("button", { class: "btn small", type: "button", text: "📘 Manual (PDF)", onclick: openManual }),
    el("button", { class: "btn small", type: "button", text: "Toda la ayuda", onclick: (e) => { e.target.closest(".modal-card").closeWith(null); openAll(z); } })));
  dialog({ title: title || Z.t, body, wide: true });
  if (anchor) requestAnimationFrame(() => document.querySelector(".modal-card #" + CSS.escape(anchor))?.scrollIntoView({ block: "start" }));
}

function openAll(z) {
  document.querySelector('#nav [data-v="more"]')?.click();
  setTimeout(() => {
    const d = document.querySelector("#s-ayuda"); if (!d) return;
    d.open = true;
    const sec = document.getElementById("hz-" + z) || d;
    if (sec.tagName === "DETAILS") sec.open = true;
    sec.scrollIntoView({ block: "start" });
  }, 120);
}

// Sección «❓ Ayuda y manual» de Más
export function helpSection() {
  const d = el("details", { class: "card", id: "s-ayuda" }, el("summary", { text: "❓ Ayuda y manual" }),
    el("p", { class: "small", text: "En cada pantalla, el botón «?» de arriba explica lo que se puede hacer ahí. Aquí están todas juntas." }),
    el("div", { class: "row" }, el("button", { class: "btn primary", type: "button", text: "📘 Abrir el manual (PDF)", onclick: openManual })));
  for (const k of ORDER) {
    const z = ZONES[k], s = el("details", { class: "hz-sec", id: "hz-" + k }, el("summary", { text: z.t }));
    s.append(el("div", { class: "hz", html: z.h }));
    d.append(s);
  }
  return d;
}
