// 11.18: ayuda por zonas. Cada pantalla, panel o ventana tiene su botón «?» que abre la ayuda de esa zona.
// Texto estático (sin datos del usuario). El manual completo en PDF está en manual/Manual_Partituras.pdf
import { el, dialog } from "./util.js";
import { NEWS_HTML } from "./help.js";

export const MANUAL_URL = "manual/Manual_Partituras.pdf";
const K = (k) => `<span class="kbd">${k}</span>`;

// Orden = orden del índice en Más → Ayuda
export const ZONES = {
  biblioteca: { t: "📚 Biblioteca", h: `
<p>Es la pantalla de inicio. Cada partitura es una <b>pieza</b>: sus hojas, lo que anotas encima, sus compases, tempo y preajustes.</p>
<h4>Arriba</h4>
<ul>
<li><b>＋ Nueva ▾</b>: <b>📄 Importar PDF o pieza</b> (PDF, piezas <code>.ptbak</code> o la respuesta de la IA en <code>.json</code>/<code>.txt</code>; puedes elegir varios), <b>📷 Desde foto</b>, <b>🤖 Respuesta de la IA</b> y <b>📝 En blanco</b> (con plantilla de tablatura, pentagrama, acordes o mástil).</li>
<li>También puedes <b>arrastrar</b> archivos sobre la biblioteca.</li>
<li><b>📚 Cancioneros</b>: busca una canción en tus cancioneros PDF y sácala como pieza.</li>
<li><b>Más</b>: copias de seguridad y Drive, ajustes, IA, ideas de mejora y ayuda.</li>
</ul>
<h4>Buscar y ordenar</h4>
<ul>
<li>El buscador mira el título y las etiquetas (sin acentos ni mayúsculas). Toca una <b>etiqueta</b> para ver solo esas piezas; otra vez para quitar el filtro.</li>
<li>Orden: más recientes, título A-Z o fecha de creación. <b>Solo favoritas ★</b>: marca la estrella de una pieza para tenerla a mano.</li>
<li><b>▦ / ☰</b>: tarjetas con miniatura o <b>lista compacta</b>, donde caben muchas más. La app recuerda la que eliges.</li>
</ul>
<h4>Ordenar la biblioteca: varias piezas a la vez</h4>
<ul>
<li><b>☑ Seleccionar</b>: toca las piezas (o «Todas», que elige las que se ven con la búsqueda y la etiqueta actuales) y usa la barra: <b>🏷 Etiquetar</b>, <b>Quitar etiqueta</b>, <b>★</b>, <b>🗄 Archivar</b>, <b>⬇ Exportar</b> (todas en un solo <code>.ptbak</code>, que se importa como una pieza) y <b>🗑 Eliminar</b>. «✓ Listo» termina.</li>
<li><b>Archivadas</b>: las piezas que ya no usas dejan de verse en la biblioteca pero no se borran. Míralas con el selector «Archivadas»; «Desarchivar» las devuelve.</li>
<li><b>Papelera</b>: lo que eliminas se queda ahí <b>30 días</b>; «↩ Restaurar» lo recupera y «Eliminar para siempre» lo borra del todo. Pasados los 30 días se borra solo.</li>
<li><b>🏷 Gestionar</b> (junto a las etiquetas): renombrar una etiqueta en todas las piezas (si el nombre nuevo ya existe, se juntan), borrarla o ver solo sus piezas.</li>
<li>Para las pruebas: elige «Todas» con la búsqueda «prueba», etiquétalas «pruebas» y archívalas o llévalas a la papelera.</li>
</ul>
<h4>Cada pieza</h4>
<ul>
<li>Tócala para abrirla. Su menú <b>⋯</b>: Abrir en el atril, Practicar, Editar, Preparar para IA, Pegar respuesta de la IA, Título/etiquetas/tempo, Hojas, Separar en piezas, Duplicar, Exportar PDF, Exportar pieza (<code>.ptbak</code>), Guardar pieza en Drive, Exportar PDF a Drive, Archivar y A la papelera.</li>
<li>En la ficha se ve el número de hojas, la fecha y el tempo al que practicas (♩ 70).</li>
</ul>
<h4>Aviso de copia</h4>
<p>Si hace tiempo de la última copia o hay cambios sin copiar, sale una franja arriba con <b>Hacer copia ahora</b> (o <b>Subir a Drive</b> y <b>Descargar copia</b> si tienes Drive conectado). Los límites se cambian en Más → Ajustes.</p>` },

  pieza: { t: "🎼 Pieza (modo ver)", h: `
<p>Al abrir una pieza se ve en <b>modo ver</b>: tocar no cambia nada, así no se mueve nada sin querer (sobre todo con el dedo).</p>
<h4>Barra de arriba</h4>
<ul>
<li><b>← Biblioteca</b>. El <b>título</b>: tócalo para cambiar título, etiquetas y tempo.</li>
<li><b>▶ Practicar</b>: metrónomo, cursor, bucle de compases, acompañamiento, tono y preajustes (${K("Espacio")} toca o para).</li>
<li><b>📖 Atril</b>: pantalla completa para tocar, con el pedal Bluetooth.</li>
<li><b>✏️ Editar</b>: aparecen las herramientas; <b>✓ Hecho</b> las quita.</li>
<li><b>⋯</b>: zoom (− + Ajustar), 📑 Hojas, 🤖 Preparar para IA, 🏷 Título/etiquetas/tempo, ⏺ Grabar vídeo, 🔗 Vídeo de YouTube de la pieza y ⬇ Exportar PDF.</li>
</ul>
<h4>Moverse por la partitura</h4>
<ul>
<li>Rueda del ratón o el dedo para bajar. ${K("Ctrl")} + rueda, ${K("Ctrl +")} / ${K("Ctrl −")} o los botones del menú ⋯ para el zoom.</li>
<li>Con la práctica abierta, toca un compás para empezar desde él.</li>
<li>Las <b>etiquetas de bucle</b> (L23) abren el vídeo de YouTube de la pieza (o el suyo propio).</li>
</ul>
<p class="muted small">En Más → Ajustes eliges si las piezas se abren en modo ver o directamente para editar.</p>` },

  editar: { t: "✏️ Editar la pieza", h: `
<p>Con <b>✏️ Editar</b> aparece la barra de herramientas. Todo se guarda solo («Guardado ✓») y se deshace con <b>↶</b> / ${K("Ctrl+Z")} (rehacer: <b>↷</b> / ${K("Ctrl+Y")}). <b>✓ Hecho</b> vuelve al modo ver.</p>
<h4 id="h-sel">↖ Selec. (V)</h4>
<ul>
<li>Toca un elemento para seleccionarlo y arrástralo. Arrastra en vacío para seleccionar varios; <b>Mayús+clic</b> añade o quita; ${K("Ctrl+A")} todo lo de la hoja.</li>
<li>El círculo de la esquina cambia el tamaño. <b>Doble clic</b> o ${K("Enter")} para editar. ${K("Alt+clic")} selecciona lo que hay debajo.</li>
<li>Al mover salen <b>guías rosas</b> para alinear (con ${K("Alt")} no se ajusta). Las flechas mueven 1 pt (con Mayús, 5 pt). Suelta sobre otra hoja para llevarlo allí.</li>
<li>Abajo aparece la barra de la selección: <b>Editar, ✂ Recortar</b> (imágenes), <b>Copiar, Eliminar</b> y en <b>⋯</b>: Duplicar, Cortar, Mover a hoja, Ajustar al ancho, Al frente, Al fondo.</li>
</ul>
<h4 id="h-zona">⬚ Zona (M)</h4>
<ul>
<li>Como la selección de Paint: marca un rectángulo sobre la partitura o una captura y <b>arrástralo</b> para moverlo (con ${K("Ctrl")} se copia). Tiradores en esquinas y lados para ajustarla.</li>
<li>Los <b>pentagramas editables</b>, las filas de compases y las de cajas no se parten: van enteros con la zona si su centro queda dentro.</li>
<li>${K("Ctrl+C")} copia, ${K("Ctrl+X")} corta (deja hueco de verdad), ${K("Supr")} borra, ${K("Ctrl+D")} pone una copia encima. El trozo pasa a ser un elemento que se mueve, cambia de tamaño o va a otra hoja, y sigue siendo vectorial en el PDF.</li>
</ul>
<h4 id="h-dibujar">T Texto y ✎ Dibujar</h4>
<ul>
<li><b>T Texto (T)</b>: toca donde quieras escribir.</li>
<li><b>Dibujar</b>: ✎ Lápiz (P), 🖍 Rotulador fluorescente (H, con sus 4 colores y ancho al lado; casi recto queda recto, con Mayús siempre), ╱ Línea (L), ➚ Flecha (F), ◯ Elipse (O) (Mayús = recta o círculo), ▭ Tapar (R) y ⌫ Borrador (B), que pinta del color «Tapar».</li>
<li><b>Estilo de un texto</b>: selecciónalo y en la barra de abajo tienes <b>N</b> negrita, <i>C</i> cursiva, <u>S</u> subrayado, 6 colores y 🖍 fluorescente detrás (del color del rotulador). Se aplica al texto entero.</li>
<li><b>🎨 Estilo</b>: tamaño de texto, grosor, color, color de tapar y tamaño del borrador. Con algo seleccionado se aplica a eso; si no, a lo próximo que dibujes.</li>
</ul>
<h4 id="h-musica">𝄚 Música</h4>
<ul>
<li><b>𝄚 Pauta</b>: tablatura, pentagrama o los dos, con compases. Si hay algo seleccionado se pone debajo y con su ancho. Arrastra la esquina para ajustar ancho y separación.</li>
<li><b>♫ Notas</b>: un <b>pentagrama editable</b> donde escribes las notas tocando a su altura; la app lo dibuja limpio (barras de compás, corcheas unidas, plicas, saltos de línea). Doble clic para seguir escribiendo. Detalles en la ayuda del panel de notas (<b>?</b>).</li>
<li><b>⁵ Traste (N)</b>: toca una cuerda de la tablatura, escribe el número y ${K("Enter")}. Se puede arrastrar a otra cuerda o cambiar con ${K("↑")} ${K("↓")}. En la TAB de un pentagrama editable el número se guarda <b>en la nota</b>: va con ella y se coloca justo debajo; ${K("Enter")} o ${K("Tab")} pasa a la nota siguiente.</li>
<li><b>🎸 Mástil</b>: diagrama horizontal; marca casillas o rellénalo con un acorde, tríada o escala, en todo el mástil o en una forma CAGED. <b>👁 Ver notas</b>: todas las notas del mástil para consultar.</li>
<li><b>┃ Compases (C)</b>: arrastra sobre una línea para marcar sus compases, ajusta los separadores y toca un compás para cambiar compás o tempo, repeticiones, casillas, saltos, calderón o rit.</li>
<li><b>🔁 Bucle</b>: etiqueta L23 que abre el vídeo de YouTube. <b>Dedo 1-4</b> y <b>Técnica y secciones</b> (H, P, sl., C.V, P.M., Estribillo…): elige y toca la hoja.</li>
</ul>
<h4 id="h-acordes">▦ Acordes</h4>
<ul>
<li><b>🎼 Diagramas</b>: tu biblioteca de acordes; toca uno y luego la hoja. <b>＋ Nuevo acorde</b> para crear uno.</li>
<li><b>Fila de acordes</b>: escribe «Am G F E» y se coloca un diagrama por compás de la pauta seleccionada (o repartidos).</li>
<li><b>▦ Cajas</b>: una caja por compás con el acorde («Do/Lam Rem Sol7…»; con «/» lleva diagonal), letra y rasgueo. <b>↓↑ Rasgueo</b>: figura de flechas.</li>
</ul>
<h4 id="h-insertar">🖼 Insertar</h4>
<ul><li><b>🖼 Imagen</b> desde un archivo (o arrástrala) y <b>📋 Pegar</b> (${K("Ctrl+V")}) imágenes o texto copiados de otra web, PDF o captura.</li></ul>
<h4>Hojas</h4>
<p>Bajo cada hoja: <b>+ Hoja vertical</b>, <b>+ Hoja horizontal</b>, <b>+ Plantilla…</b> y <b>Eliminar hoja</b>. Para reordenar, duplicar o separar: ⋯ → 📑 Hojas.</p>
<h4>Atajos</h4>
<p>V selec. · M zona · T texto · N traste (en un pentagrama editable, dentro de la nota) · C compases · P lápiz · L línea · F flecha · O elipse · R tapar · B borrador · ${K("Ctrl+Z")}/${K("Ctrl+Y")} · ${K("Ctrl+C")}/${K("Ctrl+X")}/${K("Ctrl+V")} · ${K("Ctrl+D")} duplicar · ${K("Supr")} eliminar · ${K("Esc")} cancelar.</p>` },

  compases: { t: "┃ Compases, repeticiones y saltos", h: `
<h4>Marcar los compases</h4>
<ol>
<li>En ✏️ Editar, grupo <b>𝄚 Música → ┃ Compases</b> (tecla C).</li>
<li>Arrastra un rectángulo sobre una línea de la partitura. Si tiene barras claras, la app propone los compases por ellas; si no, pide cuántos y los reparte.</li>
<li>Arrastra cada separador (o los bordes) hasta su barra. Los compases se numeran solos.</li>
</ol>
<h4>Al tocar un compás</h4>
<ul>
<li><b>Compás y tempo</b>: rellena solo si cambia desde este compás (3/4, ♩=90…).</li>
<li><b>Repeticiones</b>: ‖: inicio y :‖ final (con el número de veces), casillas de 1.ª y 2.ª vez (basta con marcar el primer compás de cada casilla).</li>
<li><b>Saltos</b>: Segno, Coda, To Coda, Fine, D.C. y D.S. (al Fine o al Coda), y % (igual que el anterior).</li>
<li><b>Calderón</b> (pulsos de más) y <b>rit. / accel.</b> durante unos compases.</li>
<li>Botones: <b>Partir en dos</b>, <b>Unir con el siguiente</b>, <b>Borrar la fila</b> y <b>Practicar desde aquí</b>.</li>
<li>Si la partitura ya trae los signos impresos, desmarca «Dibujar los símbolos»: siguen valiendo al tocar.</li>
</ul>
<p class="muted small">Las cajas de acordes cuentan como compases. Desde la práctica, <b>✎ Signos</b> hace lo mismo sin entrar en Editar.</p>` },

  cajas: { t: "▦ Cajas de acordes y rasgueo", h: `
<h4>Crear una fila de cajas</h4>
<ul>
<li>Escribe los acordes separados por espacios: <code>Do/Lam Rem/Sol7 Do Mi</code>. Con «/» la caja lleva <b>diagonal</b> (dos acordes; el de arriba suena primero); con tres o cuatro, columnas. «-» deja una caja vacía y «%» repite la anterior.</li>
<li>Opcional: título de sección (ESTROFA, ESTRIBILLO…), nota, anacrusa y la <b>letra</b> de todas las cajas separada con «|», con la sílaba del pulso 1 entre asteriscos: <code>*TÁS* más a mi | *LA*-do…</code></li>
<li>Con una fila seleccionada, «Cajas» pone la siguiente debajo con el mismo ancho.</li>
</ul>
<h4>Editar una caja</h4>
<p>Doble clic en la caja: tipo, acordes, nota pequeña, letra y el <b>rasgueo</b> de debajo. ◀ ▶ pasan a la caja de al lado.</p>
<h4>Rasgueo</h4>
<ul>
<li>Toca cada casilla para elegir ↓, ↑, ✕ (apagado) o nada (clic derecho al revés), o escribe <code>D-DU-UDU</code> (D abajo, U arriba, X apagado, - nada).</li>
<li><b>Patrones ▾</b>: habituales y <b>Mis rasgueos</b> (guarda los tuyos).</li>
</ul>
<p class="muted small">Los acordes se escriben siempre en Do, Re, Mi… (Lam, Sib7). Con cajas, la práctica enseña el acorde en grande y puede sonar el acompañamiento.</p>` },

  pauta: { t: "𝄚 Pauta", h: `
<ul>
<li>Elige <b>tablatura</b>, <b>pentagrama</b> o <b>los dos</b>, el número de compases y líneas, si lleva clave/TAB y hueco para acordes, y opcionalmente <b>diagramas de acordes vacíos, uno por compás</b>.</li>
<li>Si había algo seleccionado (por ejemplo un trozo de partitura), la pauta se pone <b>debajo y con su ancho</b>.</li>
<li>Después: arrastra la esquina. En horizontal cambia el ancho; en vertical, la separación de las líneas, para cuadrarla con la partitura. Doble clic para volver a esta ventana.</li>
<li>Para escribir números en la tablatura usa <b>⁵ Traste (N)</b>.</li>
</ul>` },

  mastil: { t: "🎸 Mástil y Ver notas", h: `
<h4>Diagrama de mástil</h4>
<ul>
<li>Elige arriba el texto y el color de la marca y <b>toca casillas</b> para ponerlas; tócala otra vez para quitarla. Lo que cambies se aplica a la última marca tocada.</li>
<li><b>Rellenar automáticamente</b>: tríada, acorde o escala desde cualquier tónica, en todo el tramo o en una <b>forma CAGED</b> (C, A, G, E, D), con intervalos (R 3 5) o nombres de nota. «Añadir a lo que hay» suma marcas; «Vaciar marcas» empieza de cero.</li>
<li>Título opcional («Forma C · tríada de Do»), tramo de trastes (desde y hasta) y qué mostrar: notas, nombres de cuerda, números de traste y estilo de las marcas.</li>
</ul>
<h4>👁 Ver notas</h4>
<p>Panel con todas las notas del mástil para consultar mientras escribes. Pasa el ratón para ver cuerda, traste y nota; puede resaltar una escala o acorde e <b>insertarlo en la hoja</b>.</p>` },

  acordesdlg: { t: "🎼 Diagramas de acordes", h: `
<ul>
<li><b>🎼 Diagramas</b> abre tu biblioteca: busca, toca un acorde y luego la hoja donde va.</li>
<li><b>＋ Nuevo acorde</b>: nombre, texto de debajo (por ejemplo la forma CAGED), traste inicial y número de trastes. <b>• Puntos</b>: toca una casilla (negro → hueco → vacío); encima de cada cuerda, O / X / nada. <b>═ Cejilla</b>: arrastra en horizontal sobre un traste. Luego <b>Guardar en biblioteca</b> o <b>Colocar en la página</b>. La biblioteca va en las copias.</li>
<li>Doble clic en un diagrama de la hoja para cambiarlo.</li>
<li><b>Fila de acordes</b>: con una o varias pautas seleccionadas, un diagrama por compás con los nombres que escribas en orden; sin pauta, repartidos a lo ancho de la hoja.</li>
</ul>` },

  hojas: { t: "📑 Hojas", h: `
<p>Miniaturas de todas las hojas de la pieza (⋯ → 📑 Hojas, o «Hojas…» en el menú de la pieza en la biblioteca).</p>
<ul>
<li><b>Seleccionar</b>: toca (Mayús = rango, ${K("Ctrl+A")} todas). <b>Reordenar</b>: arrastra; con el dedo, mantén pulsada medio segundo y arrastra, o usa ◀ ▶.</li>
<li><b>+ Vertical / + Horizontal</b>: hoja en blanco detrás de la selección. También duplicar, girar hojas en blanco y eliminar. Todo se deshace con ${K("Ctrl+Z")}.</li>
<li><b>Nueva pieza con estas…</b>: copia las hojas elegidas a una pieza nueva (solo sus páginas, con lo anotado). <b>Exportar PDF de estas</b>.</li>
<li><b>✂ Dividir en piezas</b>: para recopilaciones. Toca la primera hoja de cada pieza; los títulos se sugieren del texto más grande. «Cada hoja, una pieza» marca todas.</li>
<li><b>Liberar espacio</b>: si quitaste hojas, la app avisa de las páginas del PDF que ya no se usan y las elimina.</li>
<li><b>↗</b> lleva a esa hoja en la partitura. <b>✓ Listo</b> o ${K("Esc")} para volver.</li>
</ul>` },

  practica: { t: "▶ Practicar", h: `
<p>El panel de práctica aparece abajo. Arriba están siempre: <b>▶ Tocar</b> (${K("Espacio")}), <b>desde el compás</b>, qué tocar (<b>Bucle de N compases</b>, hasta el final <b>con</b> o <b>sin repeticiones</b>), <b>tempo</b>, <b>compás</b>, los pulsos y el desplegable de <b>preajustes</b>. Debajo, el acorde que suena en grande (con cajas) y el estado. ✕ o ${K("Esc")} cierra.</p>
<p>Antes hay que marcar los compases (✏️ Editar → Música → Compases) o tener cajas de acordes. Toca un compás de la partitura para empezar desde él.</p>
<h4 id="p-tocar">▶ Tocar</h4>
<ul>
<li><b>✎ Signos</b>: actívalo y toca un compás para ponerle repeticiones, casillas, saltos, Coda, Fine, calderón…</li>
<li><b>⛶ Pantalla completa</b> (F): solo la partitura y una ventanita con ▶/■, los pulsos y el compás.</li>
<li><b>⏺ Grabar</b>: vídeo de la partitura o solo audio (ver su ayuda). Debajo, el <b>orden real</b> de la pieza con repeticiones (1–8, 1–6, 9–12…).</li>
</ul>
<h4 id="p-acomp">🎸 Acompañamiento (piezas con cajas)</h4>
<ul>
<li><b>Acompañamiento activado</b>: bajo, acordes y batería que siguen tus cajas, con repeticiones, bucle y subida de tempo.</li>
<li><b>Estilo</b> (28: pop, baladas, bolero, rumba, bossa, vals, pasodoble, swing…; «Automático» según el compás), <b>variación</b> A, B o alternando, <b>redobles</b> cada 4 u 8 compases.</li>
<li><b>Rasgueo de las cajas</b>: las guitarras tocan el rasgueo que escribiste. <b>Mis estilos…</b>: copia uno y cámbialo o crea el tuyo.</li>
<li>Bajo, Acordes y Batería: casilla, instrumento y volumen. <b>Clic</b> sí o no. <b>Toco yo los acordes</b> calla la guitarra; <b>Toco la melodía o un solo</b> deja todo.</li>
<li>Si no están instalados los sonidos grabados suena una versión básica (ver «Sonidos del acompañamiento»).</li>
<li><b>♫ Pentagrama</b> (piezas con pentagrama editable; si no hay cajas, la pestaña se llama así): qué voces suenan y su volumen, y <b>⏺ Grabar vídeo o audio</b> de la melodía.</li>
</ul>
<h4 id="p-tono">🎼 Tono (piezas con acordes)</h4>
<ul>
<li><b>−½ / +½</b>: sube o baja medio tono las cajas, diagramas, acorde grande y acompañamiento. <b>La pieza guardada no cambia.</b> <b>↺ Tono original</b> lo deshace.</li>
<li><b>Cejilla…</b>: «Quiero que suene en…» te propone posiciones y traste; o al revés: «cejilla en el 3 con posiciones de Do → suena en Mib». Se puede guardar la cejilla con la pieza.</li>
<li><b>💾 Guardar copia en este tono</b>: pieza nueva «Título (en Si)».</li>
</ul>
<h4 id="p-opc">⚙ Opciones</h4>
<ul>
<li><b>Cursor</b>: línea que avanza o <b>pulsos</b> (franja de color que salta con cada clic); seis colores.</li>
<li><b>Entrada</b> (compases de clics antes de empezar), <b>entre vueltas</b> del bucle y <b>volumen</b>.</li>
<li><b>Subir el tempo en el bucle</b>: empezar al 70 %, subir 5 % cada 2 vueltas hasta el 100 %…</li>
<li><b>Tempo de la obra</b> (o «Buscar en la partitura»): para ver a qué % practicas y volver a él con un toque.</li>
<li>Al volver con D.C. o D.S., tocar también las repeticiones (normalmente no).</li>
</ul>
<h4 id="p-pre">⭐ Preajustes</h4>
<ul>
<li>Guardan cómo practicas un trozo: compás de inicio, bucle, tempo y subida, entrada, cursor, acompañamiento entero y tono o cejilla. No guardan el compás ni el tempo de la obra.</li>
<li><b>＋ Guardar lo actual como preajuste</b> y elígelos arriba con un toque. Si cambias algo sale <b>💾</b> para actualizarlo.</li>
<li>En la pestaña: Usar, Actualizar, ✎ renombrar, ↑ subir y ✕ borrar. Van con la pieza y en las copias.</li>
</ul>
<p class="muted small">El tempo al que practicas se guarda con la pieza y se ve en la biblioteca.</p>` },

  estilos: { t: "🎸 Mis estilos de acompañamiento", h: `
<ul>
<li>Lista de todos los estilos. <b>Usar</b> lo pone en esta pieza.</li>
<li>Los de la app no se cambian, pero <b>Copiar y cambiar</b> crea una copia tuya. <b>＋ Estilo nuevo en blanco</b> empieza de cero.</li>
<li>Al editar: nombre, pulsos que dura la cuadrícula, casillas (16 = semicorcheas en 4/4, 8 = corcheas), compás para el que está pensado, swing (0 recto, 1 tresillo), platillo tras los redobles, instrumentos de acordes, bajo y batería, y la <b>cuadrícula escrita</b> de cada parte (A, B y redoble) con la leyenda que aparece debajo. Si algo no cuadra, la app avisa antes de guardar.</li>
<li>Tus estilos van en las copias de seguridad.</li>
</ul>` },

  atril: { t: "📖 Atril", h: `
<ul>
<li>Pantalla completa, solo la partitura, <b>la pantalla no se apaga</b> y no se edita nada.</li>
<li>Pasa de página con el <b>pedal Bluetooth</b> (flechas o AvPág/RePág), con <b>◀ ▶</b> o <b>tocando los bordes</b> izquierdo y derecho. Hoja a hoja si cabe; si no, de pantalla en pantalla.</li>
<li><b>♩ Práctica</b>: metrónomo y cursor en una ventanita; con cajas, el acorde que suena en grande y el siguiente al lado.</li>
<li><b>✕</b> o ${K("Esc")} para salir.</li>
</ul>
<p class="muted small">Para probar el pedal: Más → Ajustes → «Probar el pedal».</p>` },

  video: { t: "⏺ Grabar vídeo o audio", h: `
<p>Graba <b>solo la partitura</b> con el cursor (sin menús ni navegador), o <b>solo el sonido</b>, para compartirlo, escucharte o mezclarlo en Audacity. Lo que se toca, el tempo, la entrada y las voces del pentagrama son los del panel de práctica.</p>
<ul>
<li><b>Qué grabar</b>: <b>Vídeo</b> o <b>Solo audio</b>. Audio en <b>WAV</b> (para Audacity: sin pérdida, unos 6 MB por minuto) o <b>Comprimido</b> (M4A para WhatsApp, menos de 1 MB por minuto).</li>
<li><b>Imagen</b> (vídeo): vertical (móvil, la hoja entera) u horizontal (PC y YouTube, sigue la línea); calidad mínima (360p, unos 3 MB por minuto), ligera (540p), normal (720p) o alta (1080p).</li>
<li><b>Sonido</b>: sin micrófono (lo que suena en la app: <b>melodía del pentagrama</b>, metrónomo y acompañamiento), micrófono con auriculares (lo mejor para escucharte) o sin auriculares. Elige micrófono, su nivel y la entrada (para una interfaz de audio).</li>
<li><b>♩ Metrónomo en la grabación</b>: quítalo para tener la melodía sola. La <b>entrada</b> se graba siempre (marca el principio y sirve para cuadrar pistas); si no la quieres, pon 0 compases de entrada en ⚙ Opciones. Con auriculares, tú sigues oyendo el clic aunque no se grabe.</li>
<li><b>Retraso del micrófono</b>: «Medir…» suena 12 clics, tocas encima y calcula cuánto llega tarde tu guitarra. Mídelo una vez con cada auricular.</li>
<li>Duración: 0 = hasta que pulses ■ Parar.</li>
<li>Al terminar: verlo u oírlo, cambiar el nombre (<i>Pieza - 70bpm - c5-8 melodía sin clic - fecha</i>), <b>📤 Compartir</b> (WhatsApp, YouTube, Drive…), <b>⬇ Guardar</b> y una nota.</li>
<li><b>Mis tomas</b>: cada grabación queda apuntada (fecha, tempo, duración, nota) para ver cómo mejoras. El archivo no se guarda en la app.</li>
<li>Para mezclar la melodía con una base o con tu guitarra, mira el <b>manual de Audacity</b> (Más → Ayuda).</li>
</ul>` },

  ia: { t: "🤖 Canciones con la IA", h: `
<p>Convierte una hoja de letra con acordes en una pieza con <b>una caja por compás</b>: acorde, letra con la sílaba fuerte, pulsos y rasgueo. La app no se conecta con ninguna IA: tú llevas los archivos y traes la respuesta.</p>
<h4>Preparar para IA (⋯ de la pieza)</h4>
<ol>
<li>Escribe la versión que tocas (opcional) y elige las hojas que se mandan.</li>
<li><b>⬇ Instrucciones (.txt) y copiar el mensaje corto</b> y descarga las <b>hojas (PDF)</b>.</li>
<li><b>4 · Abrir una IA</b> (↗ Claude, ChatGPT, Gemini, Modo IA de Google…). Adjunta los dos archivos, pega el mensaje corto y envía. En el móvil, <b>Compartir</b> lo manda todo.</li>
<li>Si te da un archivo, descárgalo; si da texto, cópialo entero. Vuelve y pulsa <b>5 · Importar la respuesta</b>.</li>
</ol>
<h4>Importar la respuesta</h4>
<ul>
<li>Pega (📋 Pegar del portapapeles) o abre el archivo <code>.json</code>/<code>.txt</code>; también se puede arrastrar.</li>
<li>Si la respuesta <b>se ha cortado</b>, la app lo detecta: pide a la IA «continúa exactamente donde lo dejaste» y pega la continuación debajo.</li>
<li>Revisa la <b>vista previa</b>, los avisos y las notas de la IA. Opciones: rasgueo, cajas por fila, original (PDF o fotos, se puede girar y recortar), etiquetas.</li>
<li>Todo se comprueba antes de guardar. Las cajas van delante y la hoja original detrás.</li>
</ul>
<h4>Más → 🤖 IA</h4>
<p>Importar una respuesta sin tener la hoja en la app, <b>Mis prompts</b> (guardar, copiar, descargar como .txt, editar, duplicar) y <b>Mis IA</b> (las páginas que abren los botones ↗). Van en las copias.</p>` },

  cancioneros: { t: "📚 Cancioneros", h: `
<ul>
<li><b>+ Añadir cancionero (PDF)</b>: la app lo lee una vez y guarda <b>solo su índice y su texto</b>; el PDF no se guarda.</li>
<li>El índice sale de los marcadores del PDF, del índice impreso o de los títulos de cada página. Se corrige en <b>Índice</b> (+ Añadir canción, quitar, cambiar páginas). <b>Ver páginas</b> para los escaneados. <b>Volver a leer</b> rehace el índice (pierdes tus cambios).</li>
<li><b>Buscar</b>: por título o por una frase de la letra, sin acentos ni mayúsculas. Con el buscador vacío, el <b>listado</b> por cancionero o todas A-Z, con ✓ en las que ya tienes, y <b>🖨 Listado en PDF</b>.</li>
<li><b>Sacar una canción</b>: tócala, vuelve a elegir el PDF (en Chrome de ordenador basta con dar permiso), revisa las páginas propuestas con miniaturas (toca una para verla en grande; mueve el rango con los botones de páginas antes y después), pon título y etiquetas y <b>Crear pieza</b>. Después puedes prepararla para la IA.</li>
</ul>` },

  foto: { t: "📷 Pieza desde foto", h: `
<ul>
<li>Elige una o varias fotos o capturas (o compártelas desde WhatsApp en Android: Compartir → Partituras).</li>
<li>Para cada una: <b>⟲ ⟳ girar</b>, <b>recortar</b> (arrastra esquinas o lados; dentro mueve el recorte; fuera marca uno nuevo) y <b>mejorar para leer</b> (más contraste, fondo blanco).</li>
<li>Pon título y etiquetas y <b>Crear pieza</b>: cada foto va en una hoja A4 vertical, ajustada al ancho.</li>
<li>En el editor, con una imagen seleccionada, <b>✂ Recortar</b> vuelve a esta ventana (recortar no borra: se puede volver a ampliar).</li>
</ul>` },

  copias: { t: "💾 Copias y Drive", h: `
<h4>Copia en archivo</h4>
<ul>
<li><b>Descargar copia completa (.ptbak)</b>: todas las piezas con sus PDF, acordes, ideas, prompts, índices de cancioneros, estilos y ajustes.</li>
<li><b>Restaurar o importar .ptbak</b>: añade o actualiza piezas; nunca borra ninguna. Antes se descarga una <b>copia previa</b> de lo que tienes.</li>
<li>Una pieza sola: ⋯ de la pieza → Exportar pieza (.ptbak). Se importa con ＋ Nueva → Importar.</li>
</ul>
<h4>Copia en Drive</h4>
<ul>
<li>Usa el mismo <b>puente de Apps Script</b> (versión 2) que tus otras apps; carpeta <code>Apps/Backups/editorpartituras</code>. «Cómo crear o actualizar el puente» lo explica paso a paso.</li>
<li><b>Subir copia general ahora</b>: los PDF originales se suben una sola vez; las siguientes copias son ligeras. Se conservan las últimas 5 (configurable).</li>
<li><b>Ver copias y piezas en Drive</b>: cargar una copia general o una pieza, o borrarla (va a la papelera de Drive). En un equipo nuevo, «Cargar desde Drive» pide la dirección y la clave del puente.</li>
<li><b>Subida automática al abrir</b>: <b>desactivada por defecto</b>. Si usas la app en varios equipos, déjala así y sube tú: al terminar en un equipo, sube; al empezar en otro, carga.</li>
<li>Antes de subir, la app mira si en Drive hay una copia <b>más reciente hecha desde otro equipo</b> y te avisa.</li>
<li>⋯ de cada pieza: <b>Guardar pieza en Drive</b> y <b>Exportar PDF a Drive</b> (para verlo o imprimirlo desde Drive).</li>
</ul>
<p class="muted small">Los datos viven solo en este navegador. Si desinstalas la app, no marques «Borrar también los datos»: borraría los de todas las apps de la misma web.</p>` },

  ajustes: { t: "⚙ Ajustes", h: `
<ul>
<li><b>Aviso de copia al entrar</b>: días desde la última copia y cambios sin copiar (0 = desactivado).</li>
<li><b>Tamaños iniciales</b> al insertar diagramas, dedos, etiquetas de bucle y texto (se actualizan solos al redimensionar).</li>
<li><b>Abrir las piezas</b>: en modo ver (todos los equipos), en modo ver solo en tablet y móvil, o directamente para editar.</li>
<li><b>Probar el pedal</b>: toca la casilla y pisa el pedal; verás qué tecla envía.</li>
<li><b>Versión</b> y <b>Forzar actualización</b>, si tras subir una versión nueva ves la antigua o algo no responde (no toca tus datos).</li>
</ul>` },

  ideas: { t: "💡 Ideas de mejora", h: `
<ul>
<li>Escribe una idea (admite varias líneas) y <b>Añadir idea</b>.</li>
<li>Márcala como <b>implementada</b>, <b>Editar</b> o <b>Borrar</b>. Las pendientes salen primero.</li>
<li>Van en las copias de seguridad.</li>
</ul>` },

  notas: { t: "♫ Pentagrama editable (escribir notas)", h: `
<p>Se abre con <b>𝄚 Música → ♫ Notas</b>, con la plantilla «Pentagrama editable» de una hoja en blanco, o con <b>doble clic</b> en un pentagrama ya escrito. El panel ocupa la parte de abajo y la hoja cambia a la vez. <b>✓ Hecho</b> guarda (en la hoja, ↶ lo deshace de una vez); <b>Cancelar</b> lo deja como estaba.</p>
<p><b>En el móvil y la tablet</b> no se escribe: un toque en el pentagrama abre <b>♫ Escuchar</b> (▶, tempo −5/+5, voces, clic, bucle y ▭ Compás; un toque en una nota empieza desde ella). Para escribir, el ordenador.</p>
<h4>Escribir</h4>
<ul>
<li>Elige la figura (${K("1")} redonda … ${K("5")} semicorchea), ${K(".")} puntillo, ${K("0")} silencio, y toca el pentagrama a la altura de la nota. Las barras de compás y los saltos de línea salen solos.</li>
<li><b>Con letras</b>: teclas ${K("C")} ${K("D")} ${K("E")} ${K("F")} ${K("G")} ${K("A")} ${K("B")} o los botones <b>Do Re Mi Fa Sol La Si</b>. La nota va en la octava más cercana a la anterior, detrás de lo seleccionado o al final (luego 8ª▲ 8ª▼ si hace falta). Con «+ Acorde» se añade a la nota seleccionada.</li>
<li><b>♯ ♭ ♮</b> valen para la nota siguiente (o la seleccionada). Las notas siguen la armadura.</li>
<li><b>Acordes</b>: ${K("Mayús")}+clic sobre una nota que ya está, o «+ Acorde».</li>
<li>Si tocas un compás más adelante de lo escrito, los compases de en medio se rellenan con <b>silencios de compás</b>; una nota puesta en un compás de silencio lo sustituye.</li>
</ul>
<h4>Tresillos, ligaduras y dos voces</h4>
<ul>
<li><b>³ Tresillo</b> (${K("T")}): sin nada seleccionado, las notas que pongas van en tresillo hasta que lo quites; con notas seleccionadas, las agrupa de 3 en 3.</li>
<li><b>‿ Ligadura</b> (${K("L")}): une la nota seleccionada (o la última puesta) con la siguiente de la misma altura, también de una línea a otra.</li>
<li><b>Voz 1 ↑ / Voz 2 ↓</b> (${K("V")}): melodía con plicas arriba y bajo con plicas abajo en el mismo pentagrama. Cada voz se escribe por separado; toca una nota de la otra voz para pasar a ella.</li>
</ul>
<h4>Cambios de compás, armadura y repeticiones</h4>
<ul>
<li>Selecciona una nota del compás y pulsa <b>𝄆 Compás…</b>: <b>armadura</b> o <b>compás</b> nuevos desde ahí (3/4, 6/8…), <b>‖: :‖</b> (con cuántas veces), <b>casillas 1.ª/2.ª</b>, Segno, Coda, To Coda, Fine, D.C., D.S., calderón, rit. y cambio de tempo.</li>
<li>Se dibujan en el pentagrama (y en el PDF) y <b>suenan</b>: al escuchar, las repeticiones y saltos se respetan. Los cambios de tempo, rit. y calderón suenan en ▶ Practicar.</li>
<li>Son las mismas marcas que las de la herramienta «Compases»: en ▶ Practicar → ✎ Signos también se cambian tocando un compás del pentagrama.</li>
</ul>
<h4>Escuchar lo escrito</h4>
<ul>
<li><b>▶ Escuchar</b> (${K("Espacio")}) toca el pentagrama con guitarra de nailon y marca la nota que suena. Sin nada seleccionado, desde el principio; con una nota seleccionada, desde ella; con varias o un compás (<b>▭ Compás</b>), solo eso.</li>
<li><b>♩ =</b> tempo (se guarda con el pentagrama). <b>Las dos voces / Solo voz 1 / Solo voz 2</b>: deja sonar una y toca tú la otra. <b>Clic</b>: metrónomo con un compás de entrada. <b>Bucle</b>: repite sin parar, ideal con un compás seleccionado para entender un ritmo.</li>
<li><b>Oír al escribir</b>: suena cada nota al ponerla o moverla.</li>
<li><b>En ▶ Practicar</b> el pentagrama cuenta como compases de la pieza (sin marcar nada con «Compases»): cursor, bucles, subida de tempo y vueltas. En la pestaña <b>♫ Pentagrama</b> eliges qué voz suena y su volumen.</li>
<li>Suena como está escrito: con la clave <b>Sol 8ª baja</b> (la de guitarra), a la altura real de la guitarra; con <b>Sol</b>, una octava más aguda. Las alteraciones valen hasta el final del compás y las notas ligadas se alargan.</li>
</ul>
<h4>Cambiar, seleccionar y copiar</h4>
<ul>
<li>Toca una nota para seleccionarla. Para subirla o bajarla: <b>▲ ▼</b> (un grado), <b>8ª▲ 8ª▼</b> (una octava), ${K("↑")} ${K("↓")} (con Mayús, una octava) o <b>arrástrala</b> arriba o abajo con el dedo. Con varias notas seleccionadas, ▲ ▼ y ♯ ♭ ♮ las cambian todas. Si tiene número de traste, se recalcula solo.</li>
<li>${K("←")} ${K("→")} pasan a otra, ${K("←")} ${K("→")} pasan a otra, ${K("Supr")} la borra, ${K("Esc")} quita la selección. Los botones de figura la cambian.</li>
<li><b>Varias notas</b>: toca la primera y ${K("Mayús")}+clic en la última, o ${K("Mayús")}+${K("←")} ${K("→")}. <b>▭ Compás</b> selecciona el compás entero (con Mayús suma el siguiente). ${K("Ctrl+A")}: toda la voz.</li>
<li><b>⧉ Copiar</b> ${K("Ctrl+C")}, <b>✂ Cortar</b> ${K("Ctrl+X")}, <b>📋 Pegar</b> ${K("Ctrl+V")} (detrás de lo seleccionado o, sin nada seleccionado, al final; lo pegado queda seleccionado) y <b>⧉→ Duplicar</b> ${K("Ctrl+D")}: repite el patrón justo detrás; púlsalo varias veces para repetirlo más. Lo copiado vale también en otro pentagrama y en la otra voz, mientras la app siga abierta.</li>
</ul>
<h4>Compases y tamaño</h4>
<ul>
<li>Todos los compases miden <b>lo mismo en todas las líneas</b>: las barras quedan en columna.</li>
<li><b>Por línea</b>: «Automático» pone los que caben (como mucho 4). Elige un número para fijarlo; con <b>1 por línea</b> cada compás ocupa la línea entera y se lee mejor. Si van apretados, abajo lo avisa.</li>
<li><b>Compases</b>: cuántos se ven aunque estén vacíos. <b>Tamaño</b>: separación de las líneas en la hoja (también arrastrando la esquina hacia abajo); arrastrando a lo ancho cambia el ancho.</li>
</ul>
<h4>TAB y números de traste</h4>
<ul>
<li>Marca <b>TAB debajo</b>. Toca una cuerda de la TAB bajo una nota y escribe el traste: si la nota cabe en esa cuerda, la app <b>propone el número</b> (escribe encima para cambiarlo). ${K("Enter")} o ${K("Tab")} pasa a la nota siguiente, ${K("↑")} ${K("↓")} a otra cuerda; vacío lo quita.</li>
<li>Los números van <b>con su nota</b>: si mueves el pentagrama, cambias los compases por línea o añades notas, se recolocan justo debajo. Las líneas azules discontinuas del panel muestran la columna de cada nota.</li>
<li>Los números sueltos de la versión anterior se unen solos a sus notas al pasar a ✏️ Editar.</li>
</ul>` },

  sonidos: { t: "🎵 Sonidos del acompañamiento", h: "" }, // se rellena con SOUNDS_HELP_HTML desde soundhelp.js
};

// Más → la pestaña abierta decide la zona
const TAB_ZONE = { backup: "copias", settings: "ajustes", ai: "ia", ideas: "ideas", help: null };

export function resolveZone(z) {
  if (z === "piezaauto") return document.body.classList.contains("locked") ? "pieza" : "editar";
  if (z === "mas") {
    const t = document.querySelector("#view-more .tabs .tab.active")?.dataset.tab;
    return TAB_ZONE[t] ?? "copias";
  }
  return z;
}

export const AUDACITY_URL = "manual/Manual_Audacity.pdf"; // 11.26: mezclar la melodía, bases y tu guitarra
export function openManual(url = MANUAL_URL) {
  const a = el("a", { href: typeof url === "string" ? url : MANUAL_URL, target: "_blank", rel: "noopener" });
  document.body.append(a); a.click(); a.remove();
}

let SOUNDS_FILLED = false;
async function fillSounds() {
  if (SOUNDS_FILLED) return;
  try { ZONES.sonidos.h = (await import("./soundhelp.js")).SOUNDS_HELP_HTML; SOUNDS_FILLED = true; } catch { /* nada */ }
}

// Abre la ayuda de una zona; anchor = id de un apartado dentro de ella (se lleva arriba)
export async function openHelp(zone, anchor = "") {
  zone = resolveZone(zone);
  if (zone === "sonidos") await fillSounds();
  const z = ZONES[zone];
  if (!z) return;
  const body = el("div", { class: "help help-zone" });
  body.innerHTML = z.h;
  await dialog({
    title: `Ayuda · ${z.t}`, body, wide: true,
    onOpen: (c) => { if (anchor) { const a = c.querySelector("#" + CSS.escape(anchor)); if (a) setTimeout(() => a.scrollIntoView({ block: "start" }), 40); } },
    buttons: [...(zone === "video" ? [{ label: "🎚 Audacity (PDF)", validate: () => { openManual(AUDACITY_URL); return false; } }] : []), { label: "📘 Manual (PDF)", validate: () => { openManual(); return false; } }, { label: "Toda la ayuda", value: "all" }, { label: "Cerrar", primary: true, value: null }],
  }).then(v => { if (v === "all") openAllHelp(zone); });
}

async function openAllHelp(zone) {
  document.querySelector("#btnMore")?.click();
  setTimeout(() => {
    document.querySelector('#view-more .tabs .tab[data-tab="help"]')?.click();
    setTimeout(() => document.getElementById("hz-" + zone)?.scrollIntoView({ block: "start" }), 60);
  }, 60);
}

// Botón «?» para poner en cualquier barra o panel
export function helpBtn(zone, { anchor = "", cls = "" } = {}) {
  const b = el("button", { class: "btn icon help-btn" + (cls ? " " + cls : ""), type: "button", text: "?", title: "Ayuda de esta zona", "aria-label": "Ayuda" });
  b.addEventListener("click", (e) => { e.stopPropagation(); openHelp(zone, typeof anchor === "function" ? anchor() : anchor); });
  return b;
}

// Más → Ayuda: índice, todas las zonas, manual y novedades
export async function renderHelpTab(box) {
  await fillSounds();
  box.innerHTML = "";
  const idx = el("div", { class: "help-index" });
  for (const [k, z] of Object.entries(ZONES)) idx.append(el("button", { class: "btn small", type: "button", text: z.t, onclick: () => document.getElementById("hz-" + k)?.scrollIntoView({ block: "start", behavior: "smooth" }) }));
  const top = el("section", { class: "panel help" },
    el("h3", { text: "Ayuda" }),
    el("p", { class: "small" }, "En cada pantalla, panel y ventana hay un botón ", el("b", { text: "?" }), " con la ayuda de esa zona. Aquí está toda junta. El ", el("b", { text: "manual de usuario" }), " explica además, paso a paso, las tareas habituales."),
    el("div", { class: "row" }, el("button", { class: "btn primary", type: "button", text: "📘 Abrir el manual (PDF)", onclick: () => openManual() }),
      el("button", { class: "btn", type: "button", text: "🎚 Manual de Audacity (PDF)", title: "Mezclar en el portátil la melodía grabada, bases de acordes y tu guitarra, y exportar el resultado", onclick: () => openManual(AUDACITY_URL) })),
    idx);
  box.append(top);
  for (const [k, z] of Object.entries(ZONES)) {
    const sec = el("section", { class: "panel help", id: "hz-" + k });
    sec.innerHTML = `<h3>${z.t}</h3>` + z.h;
    box.append(sec);
  }
  const news = el("details", { class: "panel help-news" }, el("summary", { text: "Historial de novedades por versión" }));
  news.insertAdjacentHTML("beforeend", NEWS_HTML);
  box.append(news);
}
