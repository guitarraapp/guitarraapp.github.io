// Historial de novedades por versión (estático, sin datos del usuario). La ayuda por zonas está en helpzones.js
import { SOUNDS_HELP_HTML } from "./soundhelp.js";
export const NEWS_HTML = `
<section class="panel help">
<h3>Novedades de la 11.27: revisión a fondo</h3>
<ul>
<li><b>Trozos movidos con «Zona» que desaparecían</b>: en piezas con trozos movidos en 3 hojas o más, los de la primera hoja podían no verse (le pasó a Romance: líneas 1 y 3). Corregido; si algún trozo no se puede preparar, ahora se ve un marco rojo en vez de desaparecer.</li>
<li><b>Móvil y tablet</b>: ventanas, paneles y la barra de herramientas ya no se cortan por abajo cuando el navegador muestra su barra de direcciones o el teclado. Las ventanas con muchos botones se desplazan.</li>
<li>Atril en el móvil: cabe entero (antes ◀ quedaba fuera). En «Más», las pestañas van en dos filas (se ve «Ayuda»).</li>
<li>Al cambiar de app o apagar la pantalla se guarda al momento lo pendiente.</li>
<li>Sin conexión: las fuentes y piezas internas que usan los PDF ya se guardan al instalar la versión.</li>
</ul>
<h3>Novedades de la 11.26: grabar la melodía en vídeo o en audio</h3>
<ul>
<li><b>⏺ Grabar vídeo o audio</b> también desde la pestaña <b>♫ Pentagrama</b> de ▶ Practicar. La grabación lleva ahora <b>la melodía del pentagrama</b> (las voces y el volumen del panel), además del clic y del acompañamiento.</li>
<li><b>Qué grabar</b>: <b>Vídeo</b> o <b>Solo audio</b>. El audio sale en <b>WAV</b> (para Audacity, sin pérdida) o <b>comprimido</b> (M4A, para WhatsApp).</li>
<li><b>♩ Metrónomo en la grabación</b> sí o no. Sin metrónomo se graba igual la <b>entrada</b>, que marca dónde empieza y sirve para cuadrar pistas.</li>
<li>Calidad de vídeo <b>Mínima</b> (360p, unos 3 MB por minuto): la que sale por defecto en las piezas con pentagrama.</li>
<li>Manual de la app actualizado (capítulo 19) y <b>manual nuevo de Audacity</b> (Más → Ayuda): mezclar la melodía, las bases y tu guitarra.</li>
</ul>
<h3>Novedades de la 11.25: móvil y tablet sin sustos</h3>
<ul>
<li>En el <b>móvil y la tablet</b> la app solo deja <b>ver, escuchar y practicar</b>: ya no hay «✏️ Editar» y tocar la hoja no mueve nada. Para editar, el ordenador (o Más → Ajustes → «Permitir editar en este móvil o tablet», no recomendado).</li>
<li><b>Tocar un pentagrama escrito</b> (un toque) abre <b>♫ Escuchar</b>: ▶, tempo con −5/+5, voz 1, voz 2 o las dos, clic, bucle y ▭ Compás. Un toque en una nota la hace sonar y empieza desde ella; deslizando el dedo se ven las demás líneas. No se cambia nada.</li>
<li>El panel ya no se corta por abajo y el tempo se cambia con −5 / +5 (también en ▶ Practicar). Práctica más compacta en el móvil.</li>
</ul>
<h3>Novedades de la 11.24: pentagrama editable completo</h3>
<ul>
<li><b>Escribir con letras</b>: teclas C D E F G A B o los botones Do… Si (octava más cercana a la anterior).</li>
<li><b>𝄆 Compás…</b>: cambios de compás y de armadura a mitad de pieza, repeticiones ‖: :‖, casillas 1.ª/2.ª, Segno, Coda, Fine, D.C., D.S., calderón y tempo. Se dibujan, salen en el PDF y suenan.</li>
<li><b>▶ Practicar con el pentagrama</b>: sus compases cuentan solos (cursor, bucles, vueltas, subida de tempo) y suena como una pista más (pestaña ♫ Pentagrama: voz 1, voz 2 o las dos, y volumen).</li>
<li>Manual en PDF actualizado.</li>
</ul>
<h3>Novedades de la 11.23: escuchar el pentagrama y ordenar la biblioteca</h3>
<ul>
<li><b>▶ Escuchar</b> en el panel de notas: toca lo escrito con guitarra de nailon, marca la nota que suena, con tempo, clic, bucle y elección de voz (deja sonar la melodía y toca tú el bajo, o al revés). Las notas suenan también al escribirlas.</li>
<li><b>Subir y bajar notas en móvil y tablet</b>: botones ▲ ▼ y 8ª, o arrastrar la nota con el dedo. Arreglado: las notas pegadas no se podían cambiar sin teclado, ♯ ♭ no hacían nada con varias notas seleccionadas y el traste se quedaba el antiguo al mover una nota.</li>
<li><b>Biblioteca</b>: lista compacta, ☑ Seleccionar para etiquetar, archivar, exportar o eliminar varias piezas a la vez, piezas <b>archivadas</b>, <b>papelera</b> de 30 días y 🏷 Gestionar etiquetas (renombrar, juntar, borrar).</li>
</ul>
<h3>Novedades de la 11.22: pentagrama editable más cómodo, tresillos y dos voces</h3>
<ul>
<li><b>Compases iguales</b> en todas las líneas (las barras quedan en columna) y <b>«Por línea»</b>: automático o de 1 a 8; con 1 por línea, cada compás ocupa la línea entera.</li>
<li><b>Números de traste dentro del pentagrama</b>: se guardan en su nota, van con ella al moverla y se realinean solos al cambiar los compases. La app propone el traste de cada cuerda; Intro pasa a la nota siguiente. Líneas guía azules en el panel. Los números sueltos de la 11.21 se unen solos a sus notas al pasar a Editar.</li>
<li><b>Copiar y pegar notas</b>: Mayús+clic para elegir varias, ▭ Compás, Copiar, Cortar, Pegar y Duplicar (Ctrl+C, X, V, D), también entre pentagramas.</li>
<li><b>Tresillos</b> (T), <b>ligaduras</b> (L), <b>dos voces</b> (V: melodía arriba y bajo abajo) y <b>silencios de compás</b> al escribir más adelante.</li>
<li><b>Zona</b> ya no parte los pentagramas editables: los lleva enteros. Arreglado: al abrir una pieza aparecía un pentagrama de más (el original que se había movido con Zona); la pieza se repara sola.</li>
<li><b>Manual</b> actualizado con todo lo de las versiones 11.19 a 11.22 y ayuda <b>?</b> en el panel de notas.</li>
</ul>
<h3>Novedades de la 11.21: pentagrama editable (crear partituras desde cero)</h3>
<ul>
<li><b>♫ Notas</b> (en 𝄚 Música) o Hoja en blanco → plantilla «Pentagrama editable»: escribes las notas tocando el pentagrama y la app las dibuja limpias, con barras de compás, barras de corcheas, plicas y saltos de línea automáticos.</li>
<li>Redonda a semicorchea, puntillo, silencios, ♯ ♭ ♮ y acordes (Mayús+clic o «+ Acorde»). Clave de Sol 8ª baja o Sol, compás y armadura.</li>
<li>Toca una nota para cambiarla: ↑ ↓ la mueven, Supr la borra, Esc quita la selección. Teclas 1–5, «.» y 0 para figura, puntillo y silencio.</li>
<li>«TAB vacía debajo», alineada compás a compás, para escribir los números con ⁵ Traste. El PDF sale vectorial y nítido.</li>
<li>Doble clic en el pentagrama para seguir escribiendo. Pronto: tresillos, dos voces y ligaduras.</li>
</ul>
<h3>Novedades de la 11.20: modo oscuro, vueltas a la pieza y revisar la pieza</h3>
<ul>
<li><b>Modo oscuro</b> (Más → Ajustes → Apariencia): Automático, Claro u Oscuro. Las hojas siguen blancas como papel; con «Hojas oscuras» (también en ⋯ de la pieza) se ven con fondo oscuro y tinta clara.</li>
<li><b>Vueltas a la pieza</b>: con «Hasta el final», elige × 2, 3… o ∞ y los compases de pausa entre vueltas.</li>
<li><b>🩺 Revisar la pieza</b>: avisa de lo que no se ve pero cambia lo que suena (trozos de filas de cajas, filas repetidas una encima de otra…) y lo arregla con un toque. Arreglado el fallo que repetía compases en el segundo estribillo: una zona que pillaba solo el borde de una fila de cajas creaba una copia invisible que sonaba. Las filas de cajas ya no se parten con «Zona».</li>
<li><b>Etiquetas</b>: al escribir te propone las que ya tienes y unifica mayúsculas y acentos («Amec» → «AMEC»).</li>
<li><b>Vídeo</b>: calidad «Ligera» (unos 6 MB por minuto) para WhatsApp.</li>
<li><b>Texto</b>: negrita, cursiva, subrayado, 6 colores y fluorescente, en la barra de abajo al seleccionar un texto. Nuevo <b>🖍 Rotulador</b> fluorescente en Dibujar (H).</li>
</ul>
<h3>Novedades de la 11.19: acompañamiento más natural</h3>
<ul>
<li><b>Las cuerdas siguen sonando</b> entre rasgueo y rasgueo, y el bajo va ligado (antes cada rasgueo y cada nota del bajo se cortaban a la semicorchea).</li>
<li>Las guitarras suenan <b>más brillantes</b>: ecualización por instrumento y un excitador que añade los agudos que les faltan a las muestras.</li>
<li>Las notas se <b>apagan como una cuerda real</b> en vez de quedarse fijas; rasgueo más rápido y natural; cada cuerda un pelín desafinada al azar.</li>
<li><b>Estéreo</b> (graves a un lado y agudos al otro, batería repartida) y una <b>reverberación de sala</b> suave.</li>
<li>En «Mis estilos», en las líneas de bajo y acordes, «.» deja sonar y el nuevo «_» apaga.</li>
</ul>
<h3>Novedades de la 11.18: ayuda y Drive</h3>
<ul>
<li><b>Ayuda en cada zona</b>: el botón <b>?</b> de cada pantalla, panel y ventana explica lo que se puede hacer ahí. En Más → Ayuda está toda junta y el <b>manual en PDF</b>.</li>
<li><b>Subida automática a Drive desactivada por defecto</b>: tú decides cuándo subir y cuándo cargar. Se puede activar en Más → Copias (solo recomendable si usas la app en un único equipo).</li>
<li>Antes de subir, la app mira si en Drive hay una copia más reciente hecha desde otro equipo y te avisa.</li>
</ul>
<h3>Novedades: panel de práctica por pestañas y preajustes</h3>
<ul>
<li>El panel de práctica tiene <b>pestañas</b>: ▶ Tocar · 🎸 Acompañamiento · 🎼 Tono · ⚙ Opciones · ⭐ Preajustes. Arriba quedan siempre Tocar, compás de inicio, bucle, tempo y compás.</li>
<li><b>Preajustes</b>: guarda con nombre cómo practicas un trozo («Estribillo lento», «Entera en Si con bolero»): compases, bucle, tempo y subida, acompañamiento y tono o cejilla. Se eligen arriba con un toque; si cambias algo aparece 💾 para actualizarlo.</li>
</ul>
<h3>Novedades de la 11.3: tonalidad y cejilla</h3>
<ul>
<li>En <b>▶ Practicar</b>, <b>🎼 Tono</b> (si la pieza tiene acordes de la app): <b>−½ / +½</b> cambia de medio tono en medio tono las cajas, los diagramas, el acorde grande, el acompañamiento y el vídeo. <b>La pieza guardada no cambia.</b></li>
<li><b>💾 Guardar copia en este tono</b> crea una pieza nueva («Título (en Si)»). Al pulsar ✏️ Editar se vuelve al tono original.</li>
<li><b>Cejilla…</b>: elige en qué tono quieres que suene y te dice con qué posiciones y en qué traste poner la cejilla. Los acordes se ven como los tocas y el acompañamiento suena en el tono real. Se puede guardar la cejilla con la pieza.</li>
<li>Sostenidos o bemoles según la tonalidad (Sib, no La#). Los diagramas salen de tu biblioteca o se mueve la forma por el mástil (con aviso).</li>
<li>En los PDF, los acordes impresos no cambian (son dibujo).</li>
</ul>
<h3>Novedades de la 11.2: acompañamiento con sonidos reales</h3>
<ul>
<li><b>Sonidos grabados</b> de instrumentos reales (si están instalados; ver «Sonidos del acompañamiento» más abajo). Si no, suena la versión básica.</li>
<li><b>28 estilos</b> en grupos: pop y rock, baladas y valses, latinos, españoles y otros (bossa nova, chachachá, son, cumbia, tango, habanera, pasodoble, marcha, swing, gospel, blues, reggae, country…).</li>
<li><b>Variación</b> A (base), B (más llena) o alternando cada 8 compases; <b>redobles</b> cada 4 u 8 compases con platillo al empezar la frase siguiente; <b>final</b> con golpe y acorde largo.</li>
<li>Instrumento de <b>acordes</b> (guitarras, piano, piano eléctrico, órgano, cuerdas, pad, acordeón), de <b>bajo</b> y <b>batería</b> (estándar, escobillas, jazz, sala) a elegir; «Del estilo» usa los suyos. Se cambian mientras suena.</li>
<li>Acordes enlazados (las voces se mueven lo menos posible) y bajo con notas de paso hacia el acorde siguiente.</li>
<li><b>Rasgueo de las cajas</b>: si está marcado, las guitarras tocan el rasgueo que escribiste en las cajas.</li>
<li><b>Mis estilos…</b>: copia cualquier estilo y cámbialo, o crea uno nuevo escribiendo la cuadrícula de cada instrumento. Van en las copias de seguridad.</li>
</ul>
<h3 id="sonidos">🎵 Sonidos del acompañamiento</h3>
${SOUNDS_HELP_HTML}
<h3>Novedades de la fase 11: acompañamiento</h3>
<ul>
<li>En las piezas con <b>cajas de acordes</b>, el panel de práctica tiene <b>🎸 Acompañamiento</b>: bajo, guitarra de acordes y percusión que siguen los acordes de cada caja, con las repeticiones, saltos, bucle y subida de tempo.</li>
<li><b>Estilos</b>: balada pop, bolero, balada rock / medio tiempo, pop / rock, arpegio, vals, rumba y balada en 6/8. «Automático» elige según el compás.</li>
<li>La guitarra sigue <b>el rasgueo de las cajas</b> (el de la primera caja de cada sección vale para las siguientes); si no hay, el del estilo. «N.C.» deja callados bajo y guitarra.</li>
<li>Cada instrumento con su casilla y su volumen. <b>Toco yo los acordes</b> calla la guitarra; <b>Toco la melodía o un solo</b> deja todo. El <b>clic</b> se puede dejar o quitar (la entrada siempre suena).</li>
<li>Se guarda con la pieza y sale en los <b>vídeos</b> grabados.</li>
</ul>
<h3>Novedades de la fase 9: grabar vídeo</h3>
<ul>
<li><b>⏺ Grabar vídeo</b> en el panel de práctica (o en ⋯ de la pieza). Graba <b>solo la partitura</b> con el cursor, sin menús ni navegador: lo que se toca, el tempo y la entrada son los de la práctica.</li>
<li><b>Imagen</b>: vertical (móvil, la hoja entera) u horizontal (PC y YouTube, la imagen sigue la línea). Arriba el título y el tempo; abajo los pulsos, el compás y, en las cajas, el acorde que suena en grande.</li>
<li><b>Sonido</b>: solo metrónomo (para los compañeros), micrófono con auriculares (lo mejor para escucharte) o micrófono sin auriculares. Se puede elegir el micrófono, su nivel y la entrada (para una interfaz con la guitarra eléctrica).</li>
<li><b>Retraso del micrófono</b>: «Medir…» suena 12 clics y calcula cuánto llega tarde tu guitarra; el vídeo lo corrige para que cuadre con el cursor y el clic.</li>
<li><b>Al terminar</b>: ver el vídeo, cambiar el nombre (<i>Pieza - 70bpm - c5-8 - fecha</i>), <b>Compartir</b> (WhatsApp, YouTube…) o guardarlo, y una nota. Cada toma queda apuntada en <b>Mis tomas</b> de la pieza (el vídeo no se guarda en la app).</li>
<li>El antiguo «Vídeo de la pieza» se llama ahora <b>🔗 Vídeo de YouTube de la pieza</b> (es el de las etiquetas de bucle).</li>
</ul>
<h3>Novedades de la fase 10: interfaz sin fricción</h3>
<ul>
<li><b>Modo ver y modo editar.</b> Las piezas se abren en <b>modo ver</b>: arriba solo hay ← Biblioteca, el título, <b>▶ Practicar</b>, <b>📖 Atril</b>, <b>✏️ Editar</b> y <b>⋯</b>. Al pulsar ✏️ Editar aparecen las herramientas; <b>✓ Hecho</b> las quita. Se puede cambiar en Más → Ajustes («Abrir las piezas»).</li>
<li><b>⋯ de la pieza</b>: zoom, 📑 Hojas, 🤖 Preparar para IA, título y tempo, vídeo de la pieza y Exportar PDF.</li>
<li><b>Herramientas en grupos</b>: ↖ Selec., ⬚ Zona, T Texto y los grupos <b>Dibujar</b>, <b>Música</b>, <b>Acordes</b> e <b>Insertar</b>, más <b>🎨 Estilo</b>. Cada grupo enseña su nombre; al tocarlo se abre <b>una fila con sus herramientas que se queda abierta</b> mientras trabajas. Se cierra tocando otra vez el grupo, con <b>✕</b>, abriendo otro grupo o con <b>Esc</b>. El grupo de la herramienta activa sale con borde verde. Los atajos de teclado son los mismos.</li>
<li><b>Al seleccionar algo</b>: Editar, Copiar, Eliminar (y ✂ Recortar en imágenes); el resto en <b>⋯</b>.</li>
<li><b>Biblioteca</b>: <b>＋ Nueva ▾</b> (Importar PDF o pieza, Desde foto, Respuesta de la IA, En blanco), 📚 Cancioneros y Más. El menú ⋯ de cada pieza empieza por Abrir en el atril, Practicar y Editar.</li>
<li>En <b>tablet y móvil</b> las herramientas van en una barra abajo y la fila del grupo abierto aparece justo encima. En el móvil la cabecera de la pieza enseña solo iconos (← ▶ 📖 ✏️ ⋯).</li>
</ul>
<h3>Novedades de la fase 8: atril en tablet y móvil</h3>
<ul>
<li><b>📖 Atril</b> (arriba en la pieza): pantalla completa, solo la partitura, <b>la pantalla no se apaga</b> y no se edita nada. Se pasa de página con el <b>pedal Bluetooth</b> (flechas o AvPág/RePág), con los botones ◀ ▶ o <b>tocando los bordes</b> izquierdo y derecho. Hoja a hoja si cabe en la pantalla; si no, de pantalla en pantalla. ✕ o <span class="kbd">Esc</span> para salir.</li>
<li>En el atril, «♩ Práctica» abre el metrónomo y el cursor en una ventanita; con cajas de acordes, <b>el acorde que suena sale en grande</b> con el siguiente al lado.</li>
<li>En <b>tablet y móvil</b> las piezas se abren en <b>modo lectura</b> (tocar no edita; «✏️ Editar» para cambiar algo). Se cambia en Más → Ajustes, donde también puedes <b>probar tu pedal</b>.</li>
<li><b>📑 Hojas</b> con el dedo: mantén pulsada una hoja medio segundo y arrástrala.</li>
<li><b>Desde WhatsApp</b> (Android, con la app instalada): Compartir → Partituras. Las fotos van a «Desde foto» (girar, recortar, mejorar); los PDF, piezas y respuestas de la IA se importan como siempre.</li>
<li><b>Cancioneros</b>: con el buscador vacío, el <b>listado de canciones</b> por cancionero (A-Z) o todas A-Z, con ✓ en las que ya tienes en la biblioteca, y <b>🖨 Listado en PDF</b>. Al sacar una canción, tocar una miniatura la enseña <b>en grande</b>.</li>
</ul>
<h3>Novedades de la fase 7: cancioneros y fotos</h3>
<ul>
<li><b>📚 Cancioneros</b> (biblioteca): añade el PDF de un cancionero. La app lo lee una vez, guarda <b>solo su índice y su texto</b> (el PDF no se guarda) y lo suelta. Después buscas al instante <b>por título o por una frase de la letra</b>, sin acentos ni mayúsculas.</li>
<li>El índice sale de los <b>marcadores del PDF</b>, del <b>índice impreso</b> («Título ..... 23») o de los <b>títulos de cada página</b>. Se puede corregir en «Índice».</li>
<li>Al elegir una canción, la app abre el cancionero (en Chrome de ordenador lo recuerda; en el móvil lo eliges otra vez), propone sus páginas con <b>miniaturas</b> y crea una pieza con solo esas páginas, en calidad original. Después puedes <b>preparar para la IA</b> directamente. Al cerrar la ventana se libera la memoria.</li>
<li>Cancioneros escaneados (sin texto): «Ver páginas» con miniaturas y apuntas tú las canciones en el índice.</li>
<li><b>📷 Desde foto</b> (biblioteca): una o varias fotos o capturas → <b>girar, recortar y mejorar para leer</b> → cada una en una hoja A4 vertical, ajustada al ancho. Después, si quieres, a la IA.</li>
<li>En el editor, con una imagen seleccionada: <b>✂ Recortar / girar</b> (recortar no borra nada: se puede volver a ampliar) y <b>↔ Ajustar al ancho</b> (una hoja en blanco horizontal pasa a vertical).</li>
<li>El original que añades al importar la respuesta de la IA también se puede girar y recortar, y va en hoja vertical.</li>
</ul>
<h3>Novedades de la 11.9.2</h3>
<ul>
<li><b>Preparar para IA</b>: el prompt se descarga como <b>archivo .txt</b> (no cabía en el chat de algunas IA) y en el chat solo se pega un <b>mensaje corto</b>, que se copia solo. Adjunta en la IA las instrucciones (.txt) y las hojas (PDF).</li>
<li>La IA entrega la respuesta como <b>archivo .json</b> si puede, y en JSON compacto. Si se corta, la app lo detecta: pides «continúa exactamente donde lo dejaste», pegas la continuación debajo y la app une los trozos.</li>
<li>Se puede abrir o <b>arrastrar</b> el archivo .json o .txt de la IA a la ventana de importar o a la biblioteca.</li>
<li><b>Barra de práctica</b>: ✕ siempre visible arriba a la derecha; se cierra sola al elegir una herramienta de edición, abrir Hojas o añadir una hoja; <span class="kbd">Esc</span> la cierra si no está sonando.</li>
<li><b>Zona</b>: tiradores en las esquinas y los lados para estirarla, y la hoja se desplaza sola al marcar o estirar cerca del borde de la ventana.</li>
<li>Todas las importaciones (PDF, imágenes, piezas, copias y respuestas de la IA) se comprueban enteras antes de guardar nada.</li>
</ul>
<h3>Novedades de la fase 6: canciones con la IA</h3>
<ul>
<li><b>🤖 Preparar para IA</b> (menú ⋯ de una pieza, por ejemplo la hoja de letra con acordes): copia el prompt «Hoja de compases» con la canción y la versión al final, descarga las hojas en PDF y abre la IA que elijas (Claude, ChatGPT, Google Modo IA, Gemini…). En el móvil, «Compartir» lo manda todo a la app de la IA.</li>
<li><b>🤖 Pegar respuesta de la IA</b>: la app crea una <b>caja por compás</b> con el acorde (siempre en Do, Re, Mi…), la <b>letra dentro</b> con la sílaba del pulso 1 en negrita, la anacrusa en gris a la izquierda, los <b>pulsos</b> 1 2 3 4 y el <b>rasgueo</b>, y las repeticiones. Las cajas van delante y la hoja original detrás. Al final, las notas y dudas de la IA. Ya se puede practicar «hasta el final, con repeticiones».</li>
<li><b>Más → 🤖 IA</b>: importar una respuesta sin tener la hoja en la app (puedes añadir la foto o el PDF como original), tus <b>prompts guardados</b> y <b>Mis IA</b>: la lista de páginas de IA que abren los botones ↗ (añadir, cambiar, ordenar, quitar). «Importar PDF o pieza» también acepta el archivo <code>.json</code> de la IA.</li>
<li><b>Letra en las cajas</b>: doble clic en una caja → «Letra: sílaba del pulso 1» y «Resto de la letra». En la ventana de la fila: la letra de todas las cajas separada con «|» (la sílaba fuerte entre asteriscos: <code>*TÁS* más a mi</code>), la anacrusa y los pulsos.</li>
<li>La app no se conecta con ninguna IA ni guarda claves. Los prompts y la lista de IA van en las copias de seguridad.</li>
</ul>
<h3>Fase 4c</h3>
<ul>
<li><b>✎ Signos</b> en el panel de práctica: actívalo y toca un compás para ponerle repeticiones, casillas, saltos, Coda, Fine, calderón o rit. (lo mismo que con la herramienta Compases).</li>
<li><b>Casillas de 1.ª y 2.ª vez</b>: basta con marcar el <b>primer</b> compás de cada una. La 1.ª sigue sola hasta su :‖ o hasta la 2.ª; los compases intermedios se saltan en la segunda vuelta.</li>
<li><b>Más sitio al practicar</b>: con la práctica abierta se ocultan las barras de herramientas, y el panel es más bajo (el cursor y sus colores están en «Opciones»).</li>
<li><b>⛶ Pantalla completa</b> (tecla <b>F</b>): solo la partitura y una ventanita abajo a la derecha con ▶/■, los pulsos y el compás que suena. Sal con ✕, Esc o F.</li>
<li>Rasgueos bajo las cajas: flechas más cortas y algo más separadas de las cajas.</li>
</ul>
<h3>Fase 4b: repeticiones, saltos, cursor por pulsos, rasgueos y cajas</h3>
<ul>
<li><b>Repeticiones y saltos</b>: con <b>Compases (C)</b>, toca un compás. Además del cambio de compás o de tempo, puedes poner <b>‖: inicio</b> y <b>:‖ final de repetición</b> (con el número de veces), <b>casilla de 1.ª / 2.ª vez</b> (pon «1» en los compases de la primera y «2» en los de la segunda), <b>Segno</b>, <b>Coda</b>, <b>To Coda</b>, <b>Fine</b>, <b>D.C. / D.S.</b> (al Fine, al Coda), <b>calderón</b> (pulsos de más), <b>rit. / accel.</b> (el tempo baja o sube poco a poco durante unos compases) y <b>%</b> (igual que el anterior). Se dibujan sobre la partitura y salen en el PDF; si la partitura ya los trae impresos, desmarca «Dibujar los símbolos» y seguirán valiendo para tocar.</li>
<li><b>▶ Práctica</b>: elige «Bucle de N compases», «Hasta el final, con repeticiones y saltos» o «Hasta el final, sin repeticiones». Con repeticiones, el panel muestra el <b>orden real</b> (por ejemplo 1–8, 1–6, 9–12) y el cursor salta donde toca, también a otra hoja. Al volver con D.C. o D.S. no se repite (se toca la última casilla); en Opciones puedes pedir que sí.</li>
<li><b>Vueltas a la pieza</b>: con «Hasta el final», al lado eliges <b>× 1 vez, 2, 3… o ∞</b>: la pieza entera se toca seguida esas veces (cada vuelta respeta sus repeticiones), con 0 a 4 compases de clic de pausa entre vueltas. Ideal para ensayar o grabar vídeos largos. También va en los preajustes y en el vídeo.</li>
<li><b>🩺 Revisar la pieza</b> (menú ⋯): busca lo que no se ve pero cambia lo que suena, como trozos de filas de cajas o filas repetidas una encima de otra. También avisa sola al abrir la pieza.</li>
<li><b>Cursor por pulsos</b>: en «Cursor», elige «Pulsos». El compás se divide en sus partes (3 en 3/4, 4 en 4/4…) y una franja de color pastel traslúcido salta con cada clic, dejando ver las notas. Hay seis colores.</li>
<li><b>↓↑ Rasgueo</b>: figura de flechas según el compás (4 pares en 4/4, 3 en 3/4…). Toca cada casilla para ↓, ↑, ✕ (apagado) o nada, o escribe «D-DU-UDU». Hay patrones habituales y puedes guardar los tuyos. Doble clic para editarla.</li>
<li><b>▦ Cajas</b>: una fila de cajas, una por compás, con el acorde dentro. Escribe «Do/Lam Rem/Sol7 Do Mi» y se rellena: con «/» la caja lleva <b>diagonal</b> y dos acordes (el de arriba suena primero); con tres o cuatro, columnas. «-» deja una caja vacía y «%» repite la anterior. <b>Doble clic en una caja</b> para cambiar su tipo, sus acordes, una nota pequeña y el <b>rasgueo de debajo</b> (con ◀ ▶ pasas a la caja de al lado). Con una fila seleccionada, «Cajas» pone la siguiente debajo con el mismo ancho. Las cajas cuentan como compases: el cursor y el metrónomo las recorren, y con «Compases» les pones repeticiones y saltos.</li>
</ul>
<h3>Fase 4: compases y práctica</h3>
<ul>
<li><b>Compases (C)</b>: arrastra un rectángulo sobre una línea de la partitura. Si la línea es una pauta de la app o un PDF con barras claras, la app propone los compases por sus barras; si no, los reparte a partes iguales. Después <b>arrastra cada separador</b> (o los bordes) a su barra. Toca un compás para sus opciones: <b>cambio de compás o de tempo desde ahí</b>, partirlo en dos, unirlo con el siguiente, borrar la fila o practicar desde ahí. Los compases se numeran solos y van pegados a su trozo de partitura si lo mueves.</li>
<li><b>▶ Práctica</b>: abre el panel de abajo. Toca un compás de la partitura para empezar desde él. <b>Bucle de N compases</b>, tempo y compás de la pieza. <span class="kbd">Espacio</span> toca o para.</li>
<li><b>☁️ Copia en Drive</b> (Más → Copias): con el puente de Apps Script de tus otras apps, actualizado a la versión 2. La <b>copia general</b> sube cada PDF original una sola vez y luego solo lo que cambia; se sube cuando la pides (desde la 11.18 la subida automática al abrir es opcional y viene desactivada). Se guardan las últimas 5 (configurable). En el menú ⋯ de cada pieza: <b>Guardar pieza en Drive</b> y <b>Exportar PDF a Drive</b> (se puede ver e imprimir desde Drive). «Ver copias y piezas en Drive» carga cualquiera, también en un equipo nuevo con la dirección y la clave del puente. Antes de escribir nada se comprueba todo, y antes de sustituir se descarga una copia previa.</li>
<li><b>Tempo guardado con la pieza</b>: el tempo al que practicas se guarda solo y se ve en la biblioteca (♩ 70). Si la partitura o un texto tuyo dice «♩ = 90», «Tempo 90» o «90 bpm», la práctica lo toma como <b>tempo de la obra</b>; verás a qué % practicas y el botón «obra ♩=90» para volver a él. Los cambios de tempo de la partitura bajan en la misma proporción. También se cambia en «Título, etiquetas y tempo».</li>
<li>Metrónomo exacto con <b>clic acentuado</b> en la primera parte. En «Opciones»: compases de <b>entrada</b> antes de empezar, compases de <b>preparación entre vueltas</b>, volumen y <b>subida de tempo</b> (empezar al 70 %, subir 5 % cada 2 vueltas hasta el 100 %…). El bucle sigue hasta que lo pares y cuenta las vueltas.</li>
<li>El cursor rojo recorre los compases y la página se desplaza sola a la línea que suena. Los compases no salen en el PDF exportado.</li>
</ul>
<h3>Fase 3: pautas, acordes y mástil</h3>
<ul>
<li><b>⬚ Zona (M)</b>, como la selección de Paint: marca un rectángulo sobre la partitura, una captura o lo que sea, y <b>arrástralo</b> para moverlo (con <span class="kbd">Ctrl</span> se copia). También <span class="kbd">Ctrl+C</span>, <span class="kbd">Ctrl+X</span>, <span class="kbd">Supr</span> o <span class="kbd">Ctrl+D</span> (copia encima). Cortar <b>quita de verdad</b>: deja un hueco en el original, sin rectángulos blancos ni copias superpuestas. Con <b>↖ Selec.</b>, arrastrar sobre la partitura sin elementos también marca una zona.</li>
<li><b>Alt+clic</b> selecciona lo que hay <b>debajo</b>; cada Alt+clic baja una capa más.</li>
<li><b>𝄚 Pauta</b>: tablatura, pentagrama o los dos, con compases, clave/TAB y hueco para acordes. Si hay algo seleccionado (un trozo de partitura) se pone <b>debajo y con su mismo ancho</b>. Arrastra la esquina: en horizontal cambia el ancho y en vertical la separación de las líneas, para cuadrarla con la partitura. Doble clic para cambiar compases, líneas, etc.</li>
<li><b>Traste (N)</b>: toca una línea de la tablatura, escribe el número en la cajita y Enter; sigue tocando para el siguiente. El número corta la línea como en una tablatura impresa. Toca uno ya escrito para cambiarlo, o <b>arrástralo</b> a lo largo de la cuerda o a otra cuerda (se encaja solo). Seleccionado, <span class="kbd">↑</span> <span class="kbd">↓</span> lo pasan a la cuerda de arriba o de abajo.</li>
<li><b>Fila de acordes</b>: selecciona una o varias pautas y pulsa el botón: se pone un <b>diagrama vacío e independiente en cada compás</b> (doble clic para rellenarlo). Si escribes nombres («Am G F E») se usan en orden. Sin pauta seleccionada, los nombres se reparten a lo ancho de la hoja. En la ventana de <b>Pauta</b> también puedes marcar «Diagramas de acordes vacíos (uno por compás)».</li>
<li><b>Mástil</b>: diagrama horizontal del mástil. Elige arriba el texto y el color de la marca y <b>toca casillas</b> para ponerlas (lo que cambies se aplica a la última marca tocada; tócala otra vez para quitarla), o <b>rellénalo</b> con una tríada, acorde o escala desde cualquier tónica, en todo el tramo o en una <b>forma CAGED</b> (C, A, G, E, D), con intervalos (R 3 5) o nombres de nota.</li>
<li><b>Ver notas</b>: panel con todas las notas del mástil para consultar mientras escribes; puede resaltar una escala o acorde e insertarlo en la hoja.</li>
<li><b>Plantillas</b>: «＋ Nueva → En blanco» y «+ Plantilla…» bajo cada hoja crean hojas con tablatura, pentagrama, ambos, <b>con diagramas de acordes vacíos en cada compás</b>, diagramas sueltos o mástiles en blanco, listas para imprimir con «Exportar PDF».</li>
<li><b>Zona</b> corta cualquier cosa que quede partida: partitura, capturas, pautas, mástiles, acordes, textos o trazos.</li>
<li><b>Importar PDF o pieza</b> (biblioteca): admite PDF y piezas guardadas <code>.ptbak</code>, varias a la vez o arrastrándolas. Si ya tienes una pieza, eliges sustituirla o añadirla como copia.</li>
</ul>
<h3>Fase 2: hojas y biblioteca</h3>
<ul>
<li><b>📑 Hojas</b> (arriba en el editor, o «Hojas…» en el menú ⋯ de la pieza): miniaturas de todas las hojas. Toca para seleccionar (Mayús = rango, Ctrl+A todas) y <b>arrastra</b> para cambiar el orden. Botones para añadir hojas <b>verticales u horizontales</b>, duplicar, girar hojas en blanco, eliminar, ◀ ▶ mover, <b>«Nueva pieza con estas…»</b> y <b>«Exportar PDF de estas»</b>. ↗ te lleva a esa hoja. Todo se deshace con Ctrl+Z.</li>
<li><b>✂ Dividir en piezas</b> (en Hojas, o «Separar en piezas…» en el menú ⋯): toca la primera hoja de cada canción. Los títulos se sugieren del texto más grande de la hoja (si el PDF tiene texto). Cada pieza nueva guarda <b>solo sus páginas</b>, con todo lo que hayas anotado.</li>
<li><b>Liberar espacio</b>: si borras o separas hojas, Hojas te avisa de las páginas del PDF que ya no se usan y las quita.</li>
<li><b>📋 Pegar desde fuera</b>: copia una imagen de una web, de un PDF o una captura (Win+Mayús+S) y pulsa Ctrl+V o «📋 Pegar». También pega texto. <b>🖼 Imagen</b> añade un archivo, y puedes arrastrar imágenes sobre la hoja.</li>
<li><b>Mover a hoja…</b> (barra de abajo al seleccionar): lleva lo seleccionado a otra hoja o a una nueva.</li>
<li><b>Biblioteca</b>: filtra tocando una etiqueta, ordena por fecha o título. El título de la pieza (arriba en el editor) también permite poner etiquetas.</li>
<li>Diagramas de acordes: el número de traste es más grande y está separado de la 6.ª cuerda.</li>
</ul>
<h3>Lo básico</h3>
<ul>
<li><b>Biblioteca</b>: cada partitura es una <i>pieza</i>. Importa uno o varios PDF (botón o arrastrándolos), o crea una pieza en blanco.</li>
<li><b>Todo se guarda solo</b> («Guardado ✓»). Las piezas se abren en <b>modo ver</b>; <b>✏️ Editar</b> muestra las herramientas y <b>✓ Hecho</b> las quita. <b>⋯ → Exportar PDF</b>: vectorial y ligero, con enlaces en las etiquetas de bucle. Funciona sin conexión.</li>
</ul>
<h3>Herramientas de edición</h3>
<ul>
<li><b>↖ Selec. (V)</b>: toca un elemento para seleccionarlo y arrástralo. <b>Arrastra en una zona vacía</b> para seleccionar varios con un recuadro; <b>Mayús + clic</b> añade o quita. <span class="kbd">Ctrl+A</span> selecciona todo lo de la hoja. El círculo de la esquina cambia el tamaño (con un solo elemento seleccionado). Doble toque o <span class="kbd">Enter</span> para editar.</li>
<li>Al mover aparecen <b>guías rosas</b> que ajustan el elemento a los bordes y centros de los demás y de la hoja (pulsa <span class="kbd">Alt</span> mientras arrastras para moverlo sin ajustar). Mayús = solo horizontal o vertical.</li>
<li><b>Arrastrar a otra hoja</b>: suelta lo seleccionado sobre otra hoja y pasa a ella.</li>
<li><b>T Texto (T)</b>, <b>✎ Lápiz (P)</b> a mano alzada, <b>╱ Línea (L)</b>, <b>➚ Flecha (F)</b> y <b>◯ Elipse (O)</b> para rodear (Mayús = círculo).</li>
<li><b>▭ Tapar (R)</b>: rectángulo del color «Tapar». <b>⌫ Borrador (B)</b>: como el de Paint, pinta del color «Tapar» con el tamaño «Borrador». Lo borrado se puede seleccionar y eliminar después.</li>
<li><b>⬚ Zona (M)</b>: rodea un trozo de la partitura o de una captura y arrástralo (Ctrl = copia), o usa Ctrl+C / Ctrl+X / Supr. El trozo pasa a ser un elemento que puedes mover, cambiar de tamaño o llevar a otra hoja; en el PDF exportado sigue siendo vectorial.</li>
<li><b>Copiar / Cortar / Pegar</b> (<span class="kbd">Ctrl+C</span>, <span class="kbd">Ctrl+X</span>, <span class="kbd">Ctrl+V</span>): funciona entre hojas y entre piezas distintas. Se pega en la hoja que estás viendo.</li>
<li><b>Texto, Grosor, Color, Tapar y Borrador</b>: si hay algo seleccionado, el cambio se aplica a lo seleccionado al momento; si no, es el valor para lo próximo que dibujes.</li>
<li>Bajo cada hoja: <b>+ Hoja vertical</b>, <b>+ Hoja horizontal</b> y <b>Eliminar hoja</b> (se puede deshacer).</li>
<li><b>Acordes ▾</b>, <b>Nuevo acorde</b>, <b>Dedo 1-4</b>, <b>Bucle</b> y <b>Técnica ▾</b>: elige y toca la página para colocar.</li>
</ul>
<h3>Atajos</h3>
<ul>
<li><span class="kbd">Ctrl+Z</span> / <span class="kbd">Ctrl+Y</span> deshacer / rehacer · <span class="kbd">Ctrl+D</span> duplicar · <span class="kbd">Supr</span> eliminar · <span class="kbd">Esc</span> cancelar</li>
<li>Herramientas: V selec. · M zona · T texto · N traste · C compases · P lápiz · L línea · F flecha · O elipse · R tapar · B borrador</li>
<li><span class="kbd">Espacio</span> tocar / parar (con la práctica abierta)</li>
<li><span class="kbd">Alt+clic</span> seleccionar lo de debajo</li>
<li>Flechas: mover 1 pt (con <span class="kbd">Mayús</span> 5 pt)</li>
</ul>
<h3>Copias</h3>
<p>En <b>Más → Copias</b>: copia completa en un archivo <code>.ptbak</code> (los PDF van dentro en binario, sin inflar). Cada pieza se puede exportar sola desde su menú ⋯. Al entrar, la app te propone copia según lo que configures en Ajustes.</p>
</section>`;
