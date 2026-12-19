# Partituras: plan de desarrollo por fases

Cada fase termina en una versión que puedes usar y probar, con su guía de pruebas (`PRUEBAS_FASEn.md`).
Estado a 18 de diciembre de 2026 · versión actual **11.22.0** (fase 14, entregas A2 y B: compases iguales, trastes dentro del pentagrama, copiar y pegar, tresillos, ligaduras y dos voces; manual actualizado). Siguiente: **probar la 11.22 (guía `PRUEBAS_FASE14B.md`) y decidir la entrega C**.

> **Rumbo en una línea**: propuestas de la revisión que elijas → al final, manual y ayudas «?» en los paneles. Lo pendiente está en «Lo que falta» al final de este documento.
**Plan actualizado el 29 nov 2026 (noche)**: entran la sección IA, los cancioneros, las piezas desde foto y la grabación de vídeo con micrófono. Las fases 6 a 8 antiguas pasan a ser la 8, la 10 y la 11.

| Fase | Nombre | Estado |
|---|---|---|
| 0 | Cimientos | ✅ Hecha |
| 1 | Editor sin fricción | ✅ Hecha |
| 2 | Hojas y biblioteca | ✅ Hecha (11.2.1: corregida la actualización) |
| 3 | Plantillas, acordes y mástil | ✅ Hecha · **11.3.1: revisión con tus correcciones** |
| 4 | Práctica 2.0 (compases, metrónomo, cursor y bucle de compases) | ✅ Hecha (falta el enlace a la app de bucles) |
| 4b | Repeticiones y saltos, cursor por pulsos, rasgueos y cajas de acordes | ✅ Hecha (11.5.0) |
| 4c | Correcciones de la 4b, «Signos» y práctica a pantalla completa | ✅ Hecha (11.6.0) |
| 5a | Tempo guardado con la pieza y revisión de seguridad | ✅ Hecha (11.7.0, entregada junto con la 5b) |
| 5b | Puente de Drive (puente de Apps Script versión 2) | ✅ Hecha (11.8.0) |
| 6 | Sección IA: prompts e importar canciones como cajas editables | ✅ Hecha (11.9.2) |
| 7 | Cancioneros y piezas desde foto | ✅ Hecha (11.10.0) |
| 8 | Atril: tablet y móvil (+ recibir fotos desde WhatsApp) | ✅ Hecha (11.11.0) |
| 9 | Grabar vídeo con cursor, metrónomo y micrófono; compartir por WhatsApp | ✅ Hecha (11.13.0) |
| 10 | Interfaz sin fricción (reorganizar botones) | ✅ Hecha (11.12.1) |
| 11 | Acompañamiento (backing tracks) desde las cajas de acordes | ✅ Hecha (11.14.1) |
| 11.2 | Acompañamiento con sonidos reales, 28 estilos, variaciones, redobles y «Mis estilos» | ✅ Hecha (11.15.0) |
| 11.3 | Cambiar de tonalidad (transportar) y cejilla | ✅ Hecha (11.16.0) |
| 12a | Panel de práctica por pestañas y preajustes de práctica | ✅ Hecha (11.17.0) |
| 12b… | Resto de propuestas de la revisión (las que elijas) | Pendiente de elegir |
| 12 | Manual de usuario (PDF con portada e índice) y ayudas «?» por zonas; subida automática a Drive opcional | ✅ **Entregada ahora** (11.18.0) |
| Opcional | Conexión directa con la IA | Solo si el modo manual se queda corto |
| 14 | Pentagrama editable: escribir notas (A básico · B tresillos, dos voces y ligaduras · C comodidad) | **A ✅ (11.21.0)** · **A2 y B ✅ (11.22.0)** · C pendiente |
| Futuro | Tablatura automática y reproducción del pentagrama | Fuera de la fase 14 |

**Por qué este orden**
- **IA antes que cancioneros**: la fase 7 usa el formato de importación de la 6. Con la 6 ya puedes trabajar con una página suelta o una foto.
- **Atril antes que vídeo**: la tablet en el atril es el mejor sitio para grabarte (micrófono y cámara delante) y el móvil es desde donde se comparte por WhatsApp. Así el vídeo se diseña ya para el dedo.
- **Interfaz al final de las funciones**: si se reorganizan los botones antes, habría que rehacerlo al añadir IA, cancioneros y vídeo. Cada fase nueva añade los mínimos botones posibles y la fase 10 los coloca en su sitio definitivo.
- **Sin librerías nuevas**: pdf.js y pdf-lib ya están en la app; el vídeo y el micrófono usan funciones del propio navegador. Las fases 6, 7 y 9 se cargan **solo cuando se usan**, así que la app no pesa más en el uso diario.

**Forma de trabajo acordada**: primero funcionalidad; la organización de la interfaz y el manual, al final. El trabajo complejo de edición se hace en el portátil; la tablet y el móvil son para tocar, ver partituras o documentos fijos y pasar páginas con el pedal Bluetooth.

---

## Fase 0 · Cimientos ✅
**Qué incluye**
- Nuevo modelo de datos: piezas → hojas → objetos, todo medido en puntos del PDF.
- PWA con las librerías en local (funciona sin conexión).
- Los PDF se guardan como archivo en IndexedDB.
- Página de ideas de mejora.
- Aviso de copia al entrar.
- Copia `.ptbak` local.

**Para ti:** lo que ya tenías, sin el fallo de la resolución y funcionando sin conexión.

## Fase 1 · Editor sin fricción ✅
**Qué incluye**
- Herramienta de selección única, con selección múltiple (recuadro, Mayús+clic, Ctrl+A).
- Mover, copiar, cortar y pegar, también entre hojas y entre piezas.
- Recortes **vectoriales** de la partitura («Cortar zona» y «Copiar zona»).
- Guías rosas y ajuste al mover.
- Barra flotante que cambia según lo que hay seleccionado.
- Deshacer y rehacer de toda la pieza.
- Lápiz, flecha, elipse y borrador; textos, acordes, dedos, técnicas y bucles.

**Para ti:** editar deja de ser una lucha.

## Fase 2 · Hojas y biblioteca ✅
**Qué incluye**
- **Organizador de hojas** con miniaturas:
  - Seleccionar y reordenar arrastrando.
  - Añadir hojas en blanco **verticales u horizontales**, duplicar, girar hojas en blanco, eliminar y mover ◀ ▶.
  - Exportar a PDF solo las hojas seleccionadas.
- **Nueva pieza con hojas seleccionadas** y **dividir una recopilación en piezas**:
  - Títulos sugeridos del texto de la hoja.
  - Etiqueta común.
  - Opción de borrar el original.
  - Cada pieza guarda solo sus páginas.
- **Liberar espacio**: quita del PDF guardado las páginas que ya no se usan.
- **Mover a hoja…**: lleva lo seleccionado a otra hoja o a una nueva.
- **Biblioteca**: filtrar tocando etiquetas, ordenar, y título y etiquetas también desde el editor.

**Además, de lo que encontraste al probar la fase 1**
- Corregido: «Copiar/Cortar zona» no funcionaba en una hoja nueva donde habías pegado trozos. Ahora copia lo que se ve en cualquier hoja.
- Hojas horizontales.
- Pegar desde fuera de la app (imágenes de webs, PDF y capturas, y texto), botón «🖼 Imagen» y arrastrar imágenes.
- Números de traste de los diagramas más grandes y separados de la 6.ª cuerda.

**Para ti:** tu recopilación de 30 canciones convertida en 30 piezas independientes.

## Fase 3 · Plantillas, acordes y mástil ✅
**Qué incluye**
- **Pautas vectoriales**: tablatura, pentagrama o ambos, con N compases por línea, clave de sol y TAB, y hueco para acordes.
  - Se colocan **debajo de lo seleccionado y con su ancho**; la esquina cuadra el ancho y la separación de las líneas.
- **Herramienta Traste (N)**: números sobre las líneas de la tablatura, uno tras otro.
- **Fila de acordes escribiendo «Am G F E»**: uno por compás de la pauta o repartidos. Los que no están en la biblioteca salen vacíos con su nombre.
- **Diagrama de mástil**:
  - marcas con texto y color;
  - relleno automático de tríadas, acordes 7, escalas, pentatónicas y blues;
  - **formas CAGED C-A-G-E-D**, con intervalos o nombres de nota.
- **Ver notas**: panel de consulta con todas las notas del mástil.
- **Plantillas e impresión**: hojas de tablatura, pentagrama, ambos, diagramas de acordes o mástiles en blanco, desde «Nueva en blanco» o «+ Plantilla…».
- Todo sale **vectorial** en el PDF exportado.

**Además, de lo que encontraste al probar la fase 2**
- Corregido: un trozo de captura pegado en otra hoja se seleccionaba al tocar cualquier sitio.
- **Cortar quita de verdad**: hueco en el original, sin rectángulos blancos ni copias superpuestas.
- **⬚ Zona (M)** como en Paint, en lugar de «Cortar zona» y «Copiar zona»:
  - arrastrar mueve y Ctrl+arrastrar copia;
  - Ctrl+C, Ctrl+X, Supr y Ctrl+D;
  - con Selec., arrastrar sobre la partitura vacía también marca una zona.
- **Alt+clic** selecciona lo que hay debajo.
- La portada de la biblioteca se actualiza al salir del editor, también en piezas en blanco.

**Para ti:** apuntes CAGED en minutos, tablaturas bajo la partitura e impresos de práctica.

## Revisión 11.3.1 (28 nov 2026) ✅
**Lo que encontraste al probar la fase 3**
- **Zona en hojas con plantilla o con mástil**: decía que no había nada. Ahora la zona corta cualquier elemento partido (pautas, mástiles, acordes, textos, trazos), además de PDF, capturas y recortes.
- **Pauta en hoja nueva**: «Llenar hasta abajo» venía marcado y bloqueaba el número de líneas. Ahora nunca viene marcado y, si lo marcas, muestra cuántas líneas caben.
- **Traste**: la caja de escritura es del tamaño del número y está justo en el traste. Los números se arrastran por la cuerda o a otra cuerda (se encajan solos), y ↑ ↓ los cambian de cuerda.
- **Mástil**: el texto y el color de la marca están ahora encima del mástil, explicados, y se aplican al momento a la última marca tocada.
- **Fila de acordes**: con una o varias pautas seleccionadas pone un **diagrama vacío e independiente en cada compás**. Los nombres son opcionales.
- **Pauta**: opción «Diagramas de acordes vacíos (uno por compás)».
- **Plantillas nuevas**: «Tablatura + diagramas vacíos» y «Pentagrama + tablatura + diagramas vacíos», uno por compás.
- **Piezas sueltas `.ptbak`**: «Importar PDF o pieza» en la biblioteca acepta PDF y `.ptbak`, varios a la vez o arrastrados. Si ya tienes la pieza, eliges sustituir o añadir como copia.
- **Datos**: comprobado que la app solo usa su base `pt_partituras_db` y sus cachés `partituras-app-…`, y no toca otras apps del mismo sitio. En Más → Copias se avisa del único riesgo: borrar los datos del sitio al desinstalar desde Chrome afecta a todas las apps de `guitarraapp.github.io`.
- **Revisión automática**: 34 comprobaciones de toda la app en Chrome, todas correctas y sin errores en la consola.

## Fase 4 · Práctica 2.0 ✅ (esta entrega, 11.4.0)
**Decisiones (28 nov 2026)**
- **Compás y tempo**: lo normal es uno por pieza, pero **debe admitir cambios** de compás o de tempo a mitad de pieza.
- **Marcar compases**: arrastrar sobre una línea de la partitura y repartirla en N compases, y después **ajustar cada separador a mano**. Se elegirá la forma más intuitiva.
- **Metrónomo**: **clic**, con la primera parte del compás **acentuada**.
- **Entrada**: 1 o 2 compases solo de clics antes de empezar, configurable.
- **Subida de tempo**: opcional. Tú decides si se activa, cuánto sube y **hasta qué límite**.
- **Repeticiones**: el bucle sigue **hasta que lo pares**, con contador de vueltas.

**Qué incluye**
1. **Compases**
   - Herramienta «Compases»: arrastras sobre una línea de partitura, eliges cuántos compases tiene y aparecen los separadores.
   - Cada separador se arrastra por separado; se pueden añadir, quitar y renumerar.
   - Si la partitura tiene barras de compás claras, la app propondrá dónde están; siempre se podrá corregir.
   - Los compases van pegados al trozo de partitura: si lo mueves con Zona, se mueven con él.
   - **Cambios de compás y de tempo**: en cualquier compás se puede indicar «desde aquí 3/4» o «desde aquí ♩ = 90».
2. **Metrónomo exacto**
   - Usa el reloj de audio del navegador, así no se retrasa aunque el equipo vaya cargado.
   - Clic con la primera parte acentuada y volumen ajustable.
3. **Cursor**: una barra que avanza por los compases al ritmo del metrónomo y pasa de línea y de hoja sola.
4. ⭐ **Bucle de compases** (imprescindible):
   - Tocas el compás de inicio y en un campo al lado pones **cuántos compases** entran. El tramo se resalta.
   - **Entrada**: 1 o 2 compases de clics antes de empezar (configurable).
   - **Entre vueltas**: al menos 1 compás de clics para prepararte antes de repetir (configurable).
   - Se repite **hasta que pares**, con contador de vueltas.
   - **Subida de tempo opcional**: tempo de inicio, cuánto sube, cada cuántas vueltas y tempo máximo. Ejemplo: del 70 % al 100 %, un 5 % cada 2 vueltas.
   - Atajos: espacio para empezar o parar.
5. **Etiqueta de bucle** que abre la app de bucles en el loop exacto: **pendiente**. Hace falta el código actual de la app de bucles para que acepte abrirse en un vídeo y un loop concretos; hoy la etiqueta abre el vídeo.

**Cómo ha quedado (11.4.0)**
- Herramienta **Compases (C)**:
  - propone los compases por las barras si la línea es una pauta de la app o un PDF con barras claras; si no, reparte a partes iguales;
  - separadores y bordes arrastrables;
  - al tocar un compás: cambio de compás o tempo desde ahí, partir, unir, borrar la fila o practicar desde ahí.
- Los compases se numeran solos en el orden de la pieza: hojas, de arriba abajo y de izquierda a derecha. Se mueven con su trozo de partitura (con Zona o con Selec.) y no salen en el PDF exportado.
- Panel **▶ Práctica**:
  - tocar un compás elige el inicio;
  - bucle de N compases, tempo y compás de la pieza;
  - entrada de 0 a 4 compases de clics y preparación de 0 a 4 compases entre vueltas;
  - volumen y subida de tempo opcional (inicio, paso, cada cuántas vueltas y tope);
  - contador de vueltas y puntos de pulso; **espacio** para tocar o parar.
- Todos los ajustes se guardan con la pieza y van en las copias.

**Para ti:** repetir los pasajes difíciles con el metrónomo, con tiempo para prepararte entre vueltas y subiendo el tempo cuando quieras.

## Fase 4b · Repeticiones, saltos, rasgueos y cajas ✅ (esta entrega, 11.5.0)
**Objetivo**: que la práctica toque la pieza **de principio a fin en el orden real**, y apuntar el acompañamiento con cajas de acordes y rasgueos.

**Peticiones del 28 nov 2026**
- Todas las figuras de control de la ejecución: repeticiones, saltos, codas…
- Un **segundo cursor**: el compás dividido en sus partes (3 en 3/4, 4 en 4/4) y avanzando **a saltos con cada clic**, en **pastel traslúcido** para ver las notas debajo.
- **Figuras de rasgueo**: flechas ↓ ↑ con tantos pares como pulsos tiene el compás; solo se dibujan las que se tocan.
- **Cajas de acordes** (notación propia, como los apuntes de Perfidia): una caja por compás con el acorde dentro; con **diagonal**, dos acordes en el mismo compás. Filas a discreción, cada caja configurable con doble clic y, si interesa, el rasgueo debajo.

**Respuestas a las preguntas de ayer** (las tomé con el criterio habitual; se pueden cambiar)
1. Tras D.C. o D.S. **no se repite** y se toca la última casilla, como es lo habitual. En Opciones hay una casilla para repetir también.
2. **rit. / accel.**: incluidos. El tempo baja o sube poco a poco durante los compases que digas, hasta el % que digas, y después vuelve al tempo («a tempo»).
3. Las casillas de 1.ª y 2.ª vez **pueden estar en otra hoja**: el orden se calcula sobre todos los compases de la pieza.

**Qué incluye**
1. **Marcas sobre los compases** (herramienta Compases, al tocar un compás de una fila o una caja), dibujadas con su símbolo y exportadas al PDF:
   - ‖: y :‖ con el número de veces (se dibuja ×N).
   - Casillas de 1.ª, 2.ª… vez, también de varios compases y con «1,2» / «3» para repeticiones de 3 veces.
   - Segno, Coda, To Coda, Fine.
   - D.C., D.C. al Fine, D.C. al Coda, D.S., D.S. al Fine, D.S. al Coda.
   - Calderón con pulsos de más; rit. y accel.
   - % (compás de repetición, solo visual).
   - Por fila: «Dibujar los símbolos». Si el PDF ya los trae impresos se desmarca y siguen valiendo para tocar.
2. **Orden de reproducción**:
   - la app calcula la secuencia real (por ejemplo 1–8, 1–6, 9–12) y la muestra en el panel;
   - el cursor salta a donde toca, también a otra hoja.
3. **Práctica**: «Bucle de N compases», «Hasta el final, con repeticiones y saltos» o «Hasta el final, sin repeticiones».
4. **Cursor por pulsos**: franja pastel traslúcida (6 colores) que salta con cada clic. Se guarda con la pieza.
5. **↓↑ Rasgueo**:
   - casillas según compás y subdivisión (negras, corcheas, tresillos, semicorcheas), con ↓, ↑, ✕ (apagado) o nada;
   - texto rápido `D-DU-UDU`, patrones habituales y «Mis rasgueos» guardados;
   - conteo opcional `1 y 2 y`.
6. **▦ Cajas de acordes**:
   - fila con texto encima, rellenada escribiendo `Do/Lam Rem/Sol7 Do Mi` (`/` = diagonal; tres o cuatro acordes = columnas; `-` vacía; `%` repite);
   - doble clic en una caja: tipo, acordes, nota pequeña y rasgueo debajo (para esa caja o toda la fila), con ◀ ▶ para pasar de caja;
   - la fila nueva va debajo de la seleccionada y con su ancho;
   - **las cajas cuentan como compases**: el cursor y el metrónomo las recorren y admiten repeticiones y saltos.
7. **Técnica ▾** revisada: más marcas que solo se dibujan (P.M., let ring, vib., gliss., tr, rasg., Tambora, Golpe…). Las que cambian lo que suena están en Compases.

**Corregido de paso**: al marcar compases sobre una pauta de la app, la clave contaba como un compás.

**Para ti:** tocar Perfidia entera con sus repeticiones siguiendo las cajas, ver cada pulso del compás y tener el rasgueo apuntado debajo.

## Fase 4c · Correcciones y pantalla completa ✅ (esta entrega, 11.6.0)
**Lo que encontraste al probar la 4b (28 nov 2026)**
- **No se encontraba dónde poner los signos**: estaban solo en la herramienta Compases. Ahora el panel de práctica tiene **✎ Signos**: lo activas y tocas un compás.
- **Casillas 1.ª / 2.ª**: en la segunda vuelta se tocaba el compás siguiente al de la 1.ª casilla antes de ir a la 2.ª.
  - Ahora basta con marcar el **primer compás** de cada casilla. La 1.ª abarca sola los compases hasta su :‖ o hasta la 2.ª, y en la segunda vuelta se saltan todos.
  - La casilla se dibuja sobre todos sus compases.
  - Tras la última casilla empieza una sección nueva: un :‖ posterior sin ‖: vuelve ahí, no al principio de la pieza.
- **Rasgueos bajo las cajas**: flechas más cortas y algo más separadas de las cajas. Las filas nuevas de cajas dejan algo más de aire con la de encima.
- **Poco sitio para ver la partitura al reproducir**:
  - con la práctica abierta se ocultan las barras de herramientas y la barra de selección;
  - el panel es más bajo (el tipo de cursor y su color pasan a «Opciones»).
- **Pantalla completa** (botón ⛶ o tecla **F**):
  - solo la partitura, ajustada al ancho;
  - una ventanita abajo a la derecha con ▶/■, los pulsos y el compás que suena;
  - todo lo demás se elige antes. Se sale con ✕, Esc o F.

## Fase 5a · Tempo guardado y seguridad ✅ (11.7.0)
**Peticiones del 29 nov 2026**
- Que el tempo de cada pieza quede guardado en la biblioteca y no haya que ponerlo cada vez. El tempo original viene en la partitura o lo pega él como texto.
- Antes del puente: comprobar que la app es segura, que no hay contraseñas legibles en IndexedDB y que ninguna librería externa podría acceder al Drive.

**Qué incluye**
- **Tempo con la pieza**:
  - el tempo al que practicas ya se guardaba; ahora se ve en la tarjeta de la biblioteca (♩ 70);
  - **tempo de la obra**: la práctica lo busca una vez en los textos de la pieza, en el PDF y en el primer compás («♩ = 90», «q = 90», «Tempo 90», «90 bpm», «M.M. 90»). También se escribe en Opciones o en «Título, etiquetas y tempo»;
  - junto al tempo se ve el % respecto a la obra y un botón «obra ♩=90» para volver a él;
  - los cambios «desde aquí ♩ = …» se escalan en la misma proporción que el tempo de práctica.
- **Seguridad** (detalle en `SEGURIDAD_FASE5.md`):
  - sin contraseñas guardadas y sin librerías externas;
  - el service worker añade cabeceras de seguridad a la página y al worker de pdf.js, que antes no tenía política propia.

## Fase 5b · Puente de Drive ✅ (esta entrega, 11.8.0)
**Cómo ha quedado**
- **Carpeta**: `Mi unidad/Apps/Backups/editorpartituras`, confirmada el 29 nov, con `general/`, `originales/`, `piezas/` y `pdf/`.
- **Puente de Apps Script versión 2**, compatible con la 1 (detalle en `PUENTE_VERSION_2.md`):
  - añade subcarpetas, piezas que no caducan y PDF juntados en un solo archivo legible en Drive;
  - se actualiza el mismo proyecto con «Nueva versión»: la dirección y la clave no cambian;
  - comprobado que tus otras apps reciben exactamente las mismas respuestas.
- **Conexión**: la dirección y la clave del puente se guardan cifradas con una clave del dispositivo no extraíble, en `pt_pte_db`. No se vuelven a mostrar.
- **Copia general ligera**:
  - cada PDF original se sube una vez a `originales/`;
  - automática como mucho una vez al día al abrir la app y solo si hay cambios (o semanal, o manual);
  - se conservan las últimas 5;
  - los PDF originales que ya no usa ninguna copia van a la papelera, pero solo si la app sabe qué usa cada copia. Si no, no se borra nada.
- **Piezas y PDF**: «Guardar pieza en Drive» y «Exportar PDF a Drive» en el menú ⋯ de la pieza; «A Drive» en Exportar PDF del editor.
- **Cargar**: «Ver copias y piezas en Drive», también en un equipo nuevo. Trae los PDF que falten y lo valida todo antes de escribir. Copia previa antes de sustituir.
- **Diferencias con los MD de seguridad, explicadas** en `SEGURIDAD_FASE5.md`: sin contraseña maestra (app «solo puente») y copias sin cifrar (decisión del 28 nov).

**Decisiones (28 nov 2026)**
- Son archivos musicales, sin datos personales: **no se cifran** (ni la copia general, ni las piezas sueltas, ni los PDF). Así se evita la carga de cifrar archivos pesados. Es una excepción consciente al MD «Seguridad solo para el puente», que se mantiene para el acceso a Drive: permisos mínimos, solo la carpeta de la app y ninguna clave guardada en el código.
- **Tres carpetas** dentro de la de la app (el 29 nov se confirmó `editorpartituras`; se añade una cuarta, `originales/`):
  - `general/`: copias completas.
  - `piezas/`: piezas sueltas `.ptbak`.
  - `pdf/`: PDF exportados, para ver o imprimir.
- **Al cargar cualquier archivo** (general o pieza) se **comprueba el formato** antes de tocar la base de datos, como ya se hace con los `.ptbak` locales:
  - cabecera y versión;
  - que cada PDF e imagen esté completo y sea válido;
  - que cada pieza esté saneada.
  Si algo falla, no se escribe nada. Antes de sustituir piezas se guarda una copia previa.

**Copia general: propuesta** (para no subir nada con cada cambio)
- **Nada automático con cada cambio.** La copia general se sube:
  - **a petición**, con un botón «Copia a Drive»;
  - **o como mucho una vez al día y solo si ha habido cambios**, al abrir o al cerrar la app. Configurable: manual, diaria o semanal.
- **Copia ligera**: los PDF originales casi nunca cambian. Cada PDF se sube **una sola vez** a `originales/` (se reconoce por su identificador) y la copia general solo lleva las piezas, anotaciones, imágenes, acordes, ideas y ajustes. Así la primera copia es grande y las siguientes ocupan muy poco y se suben en segundos. Al restaurar se descargan solo los PDF que falten.
- Se conservan las **últimas 5 copias generales** (configurable). Las antiguas se borran solas; los PDF originales que ya no use ninguna copia también.

**Piezas sueltas y PDF**
- **A petición**: «Guardar pieza en Drive» en el menú ⋯ de la pieza y «Exportar PDF a Drive» junto a «Exportar PDF».
- **Cargar**: pantalla «Drive» con la lista de copias generales y piezas (nombre, fecha y tamaño) y un botón para cargar. Las piezas que ya tienes preguntan si se sustituyen o se añaden como copia, igual que ahora.

**Para ti:** no perder nada, llevar piezas a la tablet sin cables y no tener la conexión ocupada con cada cambio.

## Fase 6 · Sección IA: prompts e importar canciones ✅ (esta entrega, 11.9.0)
**Idea clave (29 nov 2026)**: la IA **no devuelve un PDF**, sino **datos** (un JSON con un formato propio de la app). La app los convierte en **cajas de acordes nativas y editables**, con la letra encima y el rasgueo debajo. Así se puede corregir un acorde, mover un compás o tocar con el cursor por pulsos, cosa que con un PDF no se puede.

**Qué incluye**
1. **Biblioteca de prompts** (Más → IA):
   - guardar, editar, duplicar y borrar prompts, con título y nota;
   - viene con el prompt «Letra con acordes → compases, cajas, letra y rasgueo», escrito para el formato de importación;
   - **Copiar** con un toque y botón para abrir tu IA preferida (Claude, ChatGPT, Gemini… configurable).
2. **Formato de importación «ptcancion v1»** (lo que pide el prompt):
   - título, autor, tonalidad, compás y tempo;
   - secciones (Intro, Estrofa, Estribillo…) con sus compases;
   - en cada compás, los acordes (uno, dos con diagonal o más) y la letra que cae en él;
   - rasgueo por sección o por compás, en el mismo texto rápido de la app (`D-DU-UDU`);
   - repeticiones y saltos con los signos que ya entiende la práctica.
3. **Importar respuesta de la IA**:
   - pegas la respuesta (o cargas el archivo .json) en un recuadro;
   - la app **busca el JSON aunque venga con texto alrededor**, lo valida y avisa de lo que no entiende sin romper nada;
   - vista previa antes de crear;
   - crea una pieza nueva (o añade hojas a una existente) con: título, tempo y compás guardados, filas de cajas con la letra encima, rasgueos y signos.
4. **«Preparar para IA»** desde una pieza o unas hojas: copia el prompt y descarga las hojas elegidas (PDF o imagen) para adjuntarlas a la IA.
5. **Unir con el original**: las páginas de origen quedan detrás de las generadas, en la misma pieza.

**Aviso sincero**: una hoja de letra con acordes no dice dónde empieza cada compás. La IA lo deduce y en algunas canciones habrá que corregirlo. Como son cajas editables, es rápido.

**Para ti**: cualquier hoja de letra con acordes convertida en una pieza tocable con cursor, en un par de minutos.

**Revisión 11.9.2 (29 nov 2026, tras la primera prueba real)**
- El prompt no cabía en el chat de Google. Ahora se descarga como **.txt** y en el chat solo se pega un **mensaje corto**, sin nombre de canción, que se copia solo. Se adjuntan dos archivos: instrucciones y hojas.
- La salida se cortaba:
  - el prompt pide **archivo cancion.json**, JSON compacto y como mucho 6 notas;
  - si se corta, la app lo detecta y une las **continuaciones**;
  - importa y deja arrastrar **.json y .txt**.
- **Barra de práctica**: ✕ siempre visible; se cierra al editar (herramientas, Hojas, añadir hoja) y con Esc.
- **Zona**: tiradores para estirar y desplazamiento automático cerca del borde.
- **Todas las importaciones se validan antes de escribir**: PDF (cabecera y páginas), imágenes (decodificación y firma), copias (también imágenes y referencias) y respuestas de la IA (tamaño y una sola transacción).
- «✂ Recortar» y girar capturas se dejan para la **fase 7** (una captura horizontal tiene que pasar a hoja vertical).

**Revisión 11.9.1 (29 nov 2026, antes de instalar la 11.9.0)**
- **Letra dentro de las cajas**, como la hoja del prompt «Hoja de compases» del usuario:
  - acorde arriba a la izquierda (el segundo desde la mitad);
  - sílaba del pulso 1 en negrita y el resto de la letra;
  - anacrusa en gris a la izquierda;
  - línea de pulsos numerada y flechas del rasgueo dentro de cada caja.
- **Prompt de la app** = su prompt, sin la parte del PDF y del programa, con los acordes siempre en español. La app lee su esquema (secciones → filas → compases con acorde, acorde2, fuerte, resto, ritmo; anacrusa, repite_inicio/fin, compacta, notas) y el anterior.
- **Acordes siempre en notación española**, aunque la IA los dé en inglés.
- **Mis IA**: lista editable de enlaces (Claude, ChatGPT, Google Modo IA, Gemini, Copilot, DeepSeek, Perplexity) en lugar de uno solo. Trabaja desde el navegador sin iniciar sesión.
- Las notas y dudas de la IA van al final de la hoja (opcional).

**Cómo ha quedado (11.9.0)**
- **Menú ⋯ de una pieza**:
  - **🤖 Preparar para IA**: prompt con el título al final, hojas elegidas en PDF y botón para abrir tu IA. En el móvil y la tablet, «Compartir» lo manda todo a la app de la IA;
  - **🤖 Pegar respuesta de la IA**: las cajas van delante y la hoja queda detrás.
- **Más → 🤖 IA**:
  - importar una respuesta como pieza nueva, con una foto o un PDF opcional como original;
  - mis prompts (copiar, nuevo, editar, duplicar, borrar y restablecer el de la app);
  - qué IA abrir: Claude, ChatGPT, Gemini, DeepSeek u otra.
- **Importar PDF o pieza** y arrastrar a la biblioteca aceptan también el `.json` de la IA.
- **Lectura tolerante**: busca el JSON entre el texto, acepta comas sobrantes y comillas tipográficas, y los nombres de los campos en inglés. Avisa de lo que no entiende sin romper nada.
- **Vista previa** antes de crear, con las **dudas de la IA**. Opcionalmente las pone en la hoja en marrón.
- **Hojas generadas**:
  - título y datos (autor, tono, compás, tempo, rasgueo);
  - cada sección con su nombre;
  - 4 cajas por fila con letra y 8 sin letra;
  - diagonal con dos acordes, columnas con tres o cuatro;
  - rasgueo en la primera caja de cada sección (o en todas, o en ninguna);
  - repeticiones, casillas, saltos, Fine y calderón.
- **Práctica lista**: compás, tempo de la obra y modo «hasta el final, con repeticiones».
- **Letra en las cajas** (nuevo en el editor): «Letra debajo de la caja» en cada caja, y en la fila la letra de todas separada con «|». Sale en el PDF en vectorial.
- **Opciones** (se recuerdan): notación de acordes (como venga, Do-Re-Mi o C-D-E), rasgueo y cajas por fila.
- Los prompts y estos ajustes van en las copias (local y Drive).
- **Corregido de paso**: «Mis rasgueos» no se recuperaban al restaurar una copia.

## Fase 7 · Cancioneros y piezas desde foto ✅ (esta entrega, 11.10.0)
**Datos (29 nov 2026)**: la mayoría de cancioneros tienen texto; el mayor ocupa 16 MB. En la asociación también os pasáis fotos de páginas por WhatsApp.

**Qué incluye**
1. **Cancioneros** (Biblioteca → Cancioneros):
   - el PDF **no se guarda** en la app: se abre, se usa y se libera de la memoria al terminar;
   - la primera vez se crea un **índice ligero** (título → páginas), de pocos KB, que sí se guarda. Sale de los marcadores del PDF si los tiene, del índice impreso o de los títulos de cada página. Puedes corregirlo;
   - con el índice, **buscas al instante sin abrir el PDF**: sin acentos ni mayúsculas, por título o por una frase de la letra;
   - en el portátil (Chrome) la app puede **recordar el archivo** y abrirlo con un permiso; en el móvil se elige de nuevo;
   - con 16 MB funciona también en el móvil y la tablet.
2. **Extraer la canción**:
   - la app propone las páginas (desde su título hasta el siguiente) y muestra miniaturas para confirmar o ajustar;
   - crea una pieza con esas páginas, en calidad original y vectorial (como «Dividir una recopilación»);
   - etiqueta automática con el nombre del cancionero y su página.
3. **Al terminar**: «Preparar para IA» (fase 6) o directamente pegar la respuesta. La pieza queda con las cajas delante y el original detrás.
4. **Nueva pieza desde foto**:
   - una o varias fotos (cámara, galería o archivo);
   - girar y recortar, y una opción de **mejorar para lectura** (más contraste, fondo blanco);
   - ⭐ **capturas de pantalla** (29 nov 2026): **✂ Recortar** cualquier imagen ya puesta en una hoja (quitar las barras del navegador, sin borrar nada) y **pasar una captura horizontal a hoja vertical** ajustada al ancho;
   - cada foto pasa a una hoja A4 como original, y sigue el mismo camino de la IA.
5. **Cancioneros escaneados** (sin texto): no hay búsqueda por texto. Se va por número de página con miniaturas. No se incluye reconocimiento de texto (OCR) porque pesa mucho y falla; la IA lee las imágenes mucho mejor.

**Para ti**: de «quiero tocar esta del cancionero» a la pieza lista para practicar en un par de minutos, sin llenar la memoria del navegador.

**Cómo ha quedado (11.10.0)**
- **📚 Cancioneros** (biblioteca):
  - almacén nuevo «books» (base de datos v3) con el **índice** y el **texto normalizado** de cada página; **el PDF nunca se guarda**;
  - índice sacado de los **marcadores**, del **índice impreso** (con desplazamiento automático de páginas) o de los **títulos por tamaño de letra**; editable;
  - búsqueda al instante por título o frase de la letra, sin acentos ni mayúsculas, sin abrir el PDF;
  - en Chrome de ordenador **recuerda el archivo** (solo pide permiso); si el archivo cambia, avisa;
  - **Sacar canción** con miniaturas: crea una pieza con **solo sus páginas** (PDF propio, vectorial y comprobado) y la etiqueta del cancionero, y puede ir directa a «Preparar para IA»;
  - la memoria se libera al cerrar la ventana;
  - escaneados: «Ver páginas» y apuntar las canciones en el índice.
- **📷 Desde foto** (biblioteca): varias fotos → **girar, recortar, mejorar para leer** → cada una en A4 vertical ajustada al ancho; todo se guarda en una sola operación; opción de pasar a la IA.
- **Editor**:
  - **✂ Recortar / girar**: recortar no destruye la imagen; girar o mejorar crean una imagen nueva;
  - **↔ Ajustar al ancho**: una hoja en blanco horizontal pasa a vertical.
- El **original** que se añade al importar la respuesta de la IA pasa también por recortar y girar, y va en hoja vertical.
- Las **copias** llevan los índices de los cancioneros, sin PDF ni texto.
- Arreglado de paso: con dos ventanas abiertas una encima de otra, **Esc** cerraba la de abajo.

## Fase 8 · Atril: tablet y móvil ✅ (esta entrega, 11.11.0)
**Qué incluye**
- **Entra en modo lectura** en tablet y móvil: tocar la pantalla no edita. Para editar hay un botón explícito.
- Biblioteca sencilla, pantalla completa y paso de página con el **pedal Bluetooth** (normalmente envía flechas o AvPág/RePág; se probará con el tuyo).
- Cursor, metrónomo y bucle de compases de la fase 4 adaptados al dedo.
- Ver documentos fijos (apuntes CAGED, ejercicios) igual que las partituras.
- **Ver el acorde que suena** en grande al tocar sobre cajas (de las ideas de la 4b).
- **Arrastrar hojas con el dedo** con una pulsación larga (de las ideas de la fase 2).
- ⭐ **Recibir fotos desde WhatsApp** (nuevo): con la app instalada en Android, en WhatsApp → Compartir → Partituras, la foto entra directamente en «Nueva pieza desde foto». En iPhone y iPad el sistema no lo permite; allí se guarda la foto y se elige desde la app.

**Para ti:** practicar con la tablet en el atril pasando páginas con el pie, y convertir en pieza la foto que os pasan sin salir de WhatsApp.

**Cómo ha quedado (11.11.0)**
- **📖 Atril**:
  - pantalla completa, modo lectura, la pantalla no se apaga (Wake Lock);
  - barra mínima medio transparente: ◀ n/N ▶, ♩ Práctica, ✕;
  - pedal (→ ↓ AvPág / ← ↑ RePág) y zonas de toque en los bordes;
  - hoja a hoja si cabe; si no, de pantalla en pantalla;
  - Esc o salir de pantalla completa = salir del atril.
- **Práctica**: el **acorde que suena en grande y el siguiente** (cajas de acordes), y controles más grandes en pantallas táctiles.
- **Modo lectura al abrir** en tablet y móvil (ajuste «Abrir las piezas en modo lectura…», activado por defecto), y **probar el pedal** en Ajustes.
- **📑 Hojas**: pulsación larga y arrastrar con el dedo.
- **Compartir → Partituras** (Android, share_target):
  - el service worker deja lo recibido en una «bandeja» (caché propia, que no se borra al actualizar);
  - la app lo recoge, lo valida y lo vacía;
  - fotos → Desde foto; PDF, .ptbak y .json/.txt → importación normal;
  - hay que reinstalar la PWA una vez.
- **Cancioneros (pedido el 30 nov 2026, incluido aquí)**:
  - con el buscador vacío, **listado de canciones** por cancionero (A-Z dentro de cada uno; es el orden por defecto, elegido por el usuario) o todas A-Z;
  - filtro por cancionero, ✓ en las ya sacadas a la biblioteca;
  - **🖨 Listado en PDF**;
  - «Mis cancioneros» plegable;
  - en «Sacar canción», **tocar una miniatura la enseña en grande** y el botón la incluye o quita;
  - el índice impreso tocable se descartó, porque el listado lo hace innecesario.

## Fase 9 · Grabar vídeo con cursor, metrónomo y micrófono
**Para qué (29 nov 2026)**: compartir por WhatsApp con la asociación las piezas que ensayáis y, sobre todo, **escucharte y ver tu progreso**: cómo vas con el metrónomo.

**Qué incluye**
1. **Solo la partitura**: no se graba la pantalla. La app dibuja la hoja, las cajas y el cursor en un lienzo propio y graba solo eso, sin menús ni navegador. No pide permiso para grabar la pantalla.
2. **Qué se graba**: la reproducción normal (bucle, hasta el final con repeticiones, entrada de clics). El cursor (línea o pulsos) pasa de línea y de hoja como en la práctica, con el título y el tempo arriba, si quieres.
3. **Sonido**, a elegir:
   - **Solo metrónomo**: los clics limpios, sin micrófono.
   - **Metrónomo + micrófono, con auriculares**: el clic va limpio al vídeo y por los auriculares; el micrófono solo recoge la guitarra. Es la mejor opción para valorar tu ajuste al metrónomo.
   - **Micrófono sin auriculares**: el micrófono recoge la guitarra y el clic del altavoz a la vez. No se mezcla el clic otra vez para que no salga duplicado.
   - El micrófono se abre **sin el filtro de ruido ni de eco** (están pensados para la voz y estropean la guitarra), con nivel ajustable y un medidor antes de empezar.
   - **Ajuste de retraso**: una prueba corta (das golpes con el clic) mide el retraso del micrófono de tu equipo y lo corrige, para que en el vídeo lo que tocas cuadre con el cursor y el clic.
4. **Archivo**: MP4 donde el navegador lo permite (es el que acepta WhatsApp); si no, WebM con aviso. Calidad 720p por defecto (1080p opcional). Nombre automático: *Pieza – fecha – ♩70.mp4*.
5. **Compartir**:
   - en el móvil y la tablet, botón **Compartir** que abre el menú del sistema: WhatsApp (el grupo de la asociación), la app de YouTube o la galería;
   - en el portátil se descarga y lo mandas por WhatsApp Web o lo subes a YouTube Studio como «oculto».
6. **Mis tomas**: la pieza apunta solo los datos de cada toma (fecha, tempo, duración, nota tuya), no el vídeo, para ver tu evolución sin llenar el almacenamiento. El vídeo va a tu galería o carpeta.

**Lo que no entra**:
- **Subida directa a YouTube**: Google deja en privado los vídeos subidos por apps no verificadas, y verificarla exige una auditoría. Además añadiría permisos sobre tu canal que proteger. No compensa: Compartir → YouTube lo hace con tu sesión normal.
- **Vídeo de tu cámara**: grabarte a ti tocando junto a la partitura es posible más adelante, si lo echas en falta.

**Memoria**: un vídeo de 3 minutos ocupa unos 20–50 MB mientras se graba y se libera al guardarlo.

**Para ti:** oírte tocar con la partitura avanzando, comparar tomas a distintos tempos y pasarlas al grupo con un toque.

**Cómo ha quedado (11.13.0, 30 nov 2026)**
- **⏺ Grabar vídeo** en el panel de práctica y en ⋯ de la pieza. Graba lo que diga la práctica (bucle, hasta el final con repeticiones o sin ellas), con su tempo, entrada, subida de tempo y cursor (línea o pulsos, con su color).
- **Imagen**, dibujada por la app (sin menús ni navegador):
  - **vertical** 720×1280 (o 1080×1920): la hoja entera; arriba título y tempo; abajo pulsos, compás y vuelta, y el acorde que suena en grande con el siguiente (cajas de acordes);
  - **horizontal** 1280×720 (o 1920×1080): la hoja a lo ancho y la imagen sigue la línea que suena; todo en una franja arriba;
  - pasa de hoja sola; tramo del bucle resaltado (opcional); el PDF se dibuja nítido al tamaño del vídeo.
- **Sonido**: solo metrónomo · micrófono con auriculares (con o sin clic en el vídeo, y su volumen) · micrófono sin auriculares. Micrófono a elegir, nivel con medidor, entrada 1 / 2 para una interfaz de audio, filtros de voz apagados.
- **Retraso**: «Medir…» (4 + 8 clics; con auriculares das golpes, sin ellos el micrófono oye el clic). Se guarda por equipo y por forma de grabar. El vídeo retrasa el cursor y el clic esa cantidad; mientras grabas ves la partitura en tiempo real y, en una esquina, cómo queda en el vídeo.
- **Bucle**: número de vueltas (0 = hasta que pares). **■ Parar**, Esc o espacio terminan y guardan lo grabado.
- **Archivo**: MP4 si el navegador puede (si no, WebM, con aviso). Nombre automático *Pieza - 70bpm - c5-8 - 2026-11-30 15h32*, editable antes de guardar.
- **Después**: vista previa, **Compartir** (menú del sistema: WhatsApp, YouTube, galería) o **Guardar en el equipo**, nota de la toma.
- **Mis tomas**: fecha, tempo (y % de la obra), duración, forma de grabar, qué se tocó y tu nota; se editan o quitan. Van con la pieza en las copias; el vídeo no.
- Las preferencias de vídeo (micrófono, retraso…) son de cada equipo y no van en las copias.
- «Vídeo de la pieza» pasa a llamarse **🔗 Vídeo de YouTube de la pieza** para no confundirlo.
- **Límite encontrado**: Chrome en Linux (y quizá otros) graba MP4 con el sonido en Opus en lugar de AAC. YouTube lo acepta; WhatsApp está por comprobar. La app avisa cuando pasa.

## Fase 10 · Interfaz sin fricción ✅ (esta entrega, 11.12.0)
**Qué incluye** (cuando las funciones estén completas)
- Reorganizar los botones: pocos visibles y el resto agrupado por tareas («Escribir», «Música», «Trozos», «Hoja»…), con barras que cambian según lo que hagas.
- Revisar nombres, atajos y ayudas emergentes para que cada función se encuentre a la primera.
- Diseño distinto para PC (edición completa) y para tablet o móvil (lectura y práctica).

**Cómo ha quedado (11.12.0, 30 nov 2026)** — unos 60 botones a la vista pasan a unos 15:
- **Modo ver / editar**: las piezas se abren en modo ver en todos los dispositivos, que era la recomendación (ajuste «Abrir las piezas»: ver siempre / ver solo en tablet y móvil / editar). Arriba: ← Biblioteca · título · ▶ Practicar · 📖 Atril · ✏️ Editar · ⋯. Al editar: ↶ ↷ y «✓ Hecho».
- **⋯ de la pieza**: zoom, Hojas, Preparar para IA, Título/etiquetas/tempo, Vídeo de la pieza y Exportar PDF.
- **Herramientas**: Selec., Zona, Texto y los grupos **Dibujar ▾ / Música ▾ / Acordes ▾ / Insertar ▾ / 🎨 Estilo ▾**. El botón de cada grupo repite la última herramienta (se guarda en los ajustes); Acordes empieza en Cajas; los atajos también actualizan el grupo.
- **Selección**: Editar, Copiar, Eliminar (+ ✂ Recortar en imágenes) y ⋯ con el resto.
- **Biblioteca**: ＋ Nueva ▾ (Importar, Desde foto, Respuesta de la IA, En blanco), 📚 Cancioneros, Más. El menú de la pieza empieza por Atril, Practicar y Editar.
- **Tablet y móvil**: herramientas en una barra abajo, con «✓ Hecho» siempre visible; los grupos se abren como una hoja que sube.
- Arreglado: las miniaturas de «Sacar canción» se deformaban (Safari).
- **11.12.1 (30 nov 2026)**, tras probarla en tablet y móvil en vertical: los grupos enseñan su nombre (Dibujar, Música, Acordes, Insertar, Estilo) y abren una **fila flotante que se queda abierta** (se cierra con el grupo, ✕, otro grupo o Esc); los menús ⋯ ya no se salen de la pantalla; la fila ya no queda tapada por la partitura en Safari; cabecera del móvil con iconos; avisos, pie de hoja, formularios, práctica y ajustes revisados en vertical.

## Fase 11 · Acompañamiento desde las cajas de acordes
**Idea (30 nov 2026)**: tocar encima de un acompañamiento generado por la app (bajo, acordes y percusión) para practicar el rasgueo, la melodía o solos e improvisación. **Solo en las piezas de cajas de acordes**, donde la app conoce todo: acordes de cada compás (también dos con diagonal), compás, tempo, repeticiones y saltos, y el rasgueo. Va antes del manual para que el manual ya lo incluya.

**Repertorio de referencia** (asociación): variado. Perfidia, Ti amo de Umberto Tozzi, Hotel California, Cavatina.

**Qué incluye**
1. **Instrumentos**, cada uno con su volumen y botón para silenciarlo:
   - **bajo**: fundamental y quinta según el estilo, con paso al acorde siguiente cuando encaje;
   - **acordes**: rasgueados siguiendo **tu rasgueo** de la caja (si lo tiene) o el del estilo; o arpegiados en los estilos tranquilos;
   - **percusión**: patrón del estilo (bombo, caja o rimshot, charles, maracas o bongós según el estilo).
2. **Estilos** de partida (6–8), pensados para ese repertorio:
   - **bolero** (Perfidia);
   - **balada pop** (Ti amo);
   - **balada rock / medio tiempo** (Hotel California);
   - **arpegio** tranquilo, tipo guitarra punteada;
   - **vals** (3/4);
   - **rumba**;
   - **pop / rock 4/4** y **balada en 6/8**.

   Se elige el estilo por pieza y se guarda con ella.
3. **Integrado en la práctica**: mismo reloj que el metrónomo, cursor y acorde en grande. Funciona con el bucle de compases, la entrada, la subida de tempo, las repeticiones, D.C., D.S. y Coda. El clic puede seguir sonando o quitarse.
4. **Modos de estudio**:
   - **«Toco yo los acordes»**: se silencian los acordes y quedan bajo y percusión;
   - **«Toco yo la melodía o un solo»**: suena todo.
5. **Con la grabación de vídeo (fase 9)**: el acompañamiento puede ir en el vídeo, para que los compañeros practiquen o para grabarte tocando encima.

**Cómo se hará**
- Sonido generado por el navegador (Web Audio), sin librerías externas y cargado solo al usarlo: pesa poco en el móvil y en el PC.
- **Primera versión con sonidos sintetizados**: suena «tipo teclado», limpio y exacto. Si se queda corto, una **segunda versión con sonidos grabados** (bajo, guitarra, percusión): unos pocos MB que se descargan una vez y quedan en caché.

**Lo que no entra**
- Melodías sacadas de un PDF: la app no sabe qué notas hay en una partitura. Llegarán con la futura fase de escribir notas.
- Piezas de PDF sin cajas. Para usar el acompañamiento con ellas (por ejemplo Cavatina), basta con hacer una hoja de cajas con sus acordes.

**Cómo ha quedado (11.14.0, 30 nov 2026)**
- **🎸 Acompañamiento** en el panel de práctica, solo si la pieza tiene cajas de acordes. Al activarlo sale una fila con: estilo, Bajo / Acordes / Percusión (casilla y volumen), Clic, «Toco yo los acordes» y «Toco la melodía o un solo». Se guarda con la pieza.
- **8 estilos**: balada pop, bolero, balada rock / medio tiempo, pop / rock, arpegio, vals, rumba y balada en 6/8. «Automático»: vals en 3/4, balada en 6/8 en 6/8 o 12/8 y balada pop en el resto.
- **Sonidos generados en el navegador**: guitarra y bajo de cuerda pulsada (se calculan al dar a Tocar, unos 40 ms la primera vez), percusión sintetizada y un compresor suave. Ligeras variaciones de tiempo y fuerza para que no suene a máquina.
- **Acordes**: notación española o inglesa, menores, 7, maj7, m7, 6, 9, add9, sus2/sus4, dim, m7b5, aum, quintas y con bajo (Sol/Si). Posición de cejilla. «%» repite, una caja vacía sigue el acorde anterior, «N.C.» calla bajo y guitarra.
- **Rasgueo**: el de la caja; si no tiene, el de la última caja que lo tenía y, si no, el del estilo. ✕ es un golpe apagado. Dos o más acordes por caja: cada uno en su parte del compás.
- Funciona con bucle, entrada, subida de tempo, repeticiones, saltos, calderón y rit. Al parar se corta y al acabar la pieza el último acorde se apaga despacio. El clic, quitado por defecto mientras suena el acompañamiento (la entrada siempre suena).
- **Vídeo**: el acompañamiento se graba con el clic («Solo metrónomo», o con auriculares marcando que se oiga en el vídeo).

**Para ti:** ensayar el rasgueo de Perfidia con bajo y bolero en vez de solo con el clic, improvisar sobre Hotel California en bucle y pasar a los compañeros un vídeo con acompañamiento.

## Fase 11.2 · Acompañamiento con sonidos reales ✅ (esta entrega, 11.15.0)
**Por qué**: la 11.1 sonaba «a juguete» (todo sintetizado) y los ritmos eran demasiado básicos.

**Sonidos**
- Banco **MuseScore General** (licencia MIT), un solo archivo de 36 MB que descargaste tú. De él saqué un paquete de **25 MB en WAV**:
  - 10 instrumentos de acordes: guitarras de acero, nailon, eléctrica limpia y jazz, piano, piano eléctrico, órgano, cuerdas, pad y acordeón;
  - 3 bajos;
  - 4 baterías (estándar, escobillas, jazz y sala) con percusión latina.
- El paquete va en `guitarraapp.github.io/sonidos/`, **fuera** de la app, para que no se borre al actualizarla.
- **WAV** y no MP3: el MP3 mete un pequeño silencio al principio que descuadra el ritmo; el WAV es exacto y todos los navegadores lo leen.
- La app comprueba el formato del índice y de cada archivo antes de usarlos.
- El service worker los guarda la primera vez y luego funcionan sin conexión. Solo se vuelven a bajar si cambia la versión del paquete.
- Cada instrumento lleva un **ajuste de volumen medido**, para que al cambiar de instrumento suene parecido. Las baterías se igualaron golpe a golpe (algunas traían percusiones mucho más fuertes).
- Si no están instalados, suena la versión básica sintetizada, con aviso y enlace a «¿Cómo se instalan?».

**Estilos**
- Los estilos son **datos** (`styles.js`), con una cuadrícula por instrumento. Hay **28** en 4 grupos:
  - **Pop y rock**: balada pop, balada rock, pop, rock, rock lento 12/8, country, folk, reggae, shuffle y blues lento 12/8;
  - **Baladas y valses**: vals, vals lento, balada 6/8, arpegio, punteo travis y balada al piano;
  - **Latinos**: bolero, bossa nova, chachachá, son, rumba flamenca, cumbia, tango y habanera;
  - **Españoles y otros**: pasodoble, marcha, swing y gospel.
- Cada estilo tiene **A** (base), **B** (más llena) y **Redoble**. El panel elige A, B o alternar cada 8 compases, y redoble cada 4 u 8 (con platillo al empezar la frase siguiente).
- **Final** con golpe y acorde largo. Swing en los estilos que lo piden.
- **Acordes enlazados**: en guitarra, la forma de 6.ª o 5.ª cuerda más cercana; en teclado, las voces que menos se mueven.
- **Bajo** con nota de paso hacia el acorde siguiente, aunque esté en el compás de después.
- **«Rasgueo de las cajas»**: casilla, apagada por defecto, para que las guitarras toquen tu rasgueo en vez del del estilo.
- **Instrumentos a elegir** por pieza (acordes, bajo y batería). «Del estilo» usa los suyos. Se cambian mientras suena.
- **«Mis estilos…»**: lista de todos los estilos con Usar, Copiar y cambiar, Editar y Borrar, y Estilo nuevo en blanco.
  - Se editan en un cuadro de texto con una línea por instrumento, con leyenda.
  - Se comprueba todo antes de guardar: casillas que faltan, signos no válidos o instrumentos desconocidos.
  - Se guardan en los ajustes y van en las copias.
- La app pide al navegador **almacenamiento persistente**, para que no borre los datos si le falta espacio.

## Fase 11.3 · Cambiar de tonalidad y cejilla ✅ (esta entrega, 11.16.0)
**Tu idea (30 nov 2026)**: cuando os piden otra tonalidad, hoy toca reescribir los acordes a mano.
- **En reproducción**: «Tono −1 / +1» (y elegir la tonalidad de destino) cambia los acordes en pantalla, en el acorde grande, en el acompañamiento y en los vídeos, **sin tocar la pieza guardada**.
- **«Guardar como copia»**: crea una pieza nueva (*Perfidia (en Sol)*) solo si te interesa.
- **Sostenidos o bemoles según la tonalidad de destino** (Sib y no La#). Los acordes «Do/Mi» transportan también el bajo.
- **Cejilla**: «Para tocar en Si con las posiciones de La: cejilla en el traste 2». Y al revés: «tengo la cejilla en el 3, ¿en qué tono suena?».
- Los diagramas de acordes que ha puesto la app también se cambian cuando el acorde nuevo está en la biblioteca de acordes. Si no, se avisa.
- **Límite**: en los PDF no se pueden cambiar los acordes impresos (son dibujo); solo los que hayas añadido con la app.

**Cómo ha quedado**
- **🎼 Tono** en el panel de práctica (solo si la pieza tiene acordes de la app). Fila con:
  - **−½ / +½**: medio tono abajo o arriba;
  - la etiqueta «La +2 semitonos → Si»;
  - **Cejilla…**, **💾 Guardar copia en este tono** y **↺ Tono original**.
- Si estaba sonando, al cambiar de tono vuelve a empezar ya en el tono nuevo.
- **Qué cambia**:
  - las cajas, los diagramas de acordes y el acorde grande;
  - el acompañamiento: suena en el tono real, con la cejilla incluida;
  - el vídeo: dibuja los acordes que ves y pone «Tono: Si» o «Cejilla 2 (suena en Si)» en la cabecera y en el nombre del archivo.
- **La pieza no se toca**:
  - se guardan el tempo, el bucle y los demás ajustes de la práctica, pero no los acordes;
  - al pulsar ✏️ Editar se vuelve al tono original, con aviso;
  - al abrir otra pieza el tono vuelve al original.
- **Tono de la pieza**: el último acorde de las cajas (casi siempre la tónica). Si no hay cajas, el primer diagrama.
- **Escritura**: Do/Re/… o C/D/… según esté escrito cada acorde (también en minúscula). Se conserva lo de detrás: m7, sus4, (b9), /Mi… Bemoles en Fa, Sib, Mib, Lab y Reb (y sus menores); sostenidos en el resto.
- **Diagramas**: si el acorde nuevo está en tu biblioteca se usa ese (vale Si = B, Reb = Do#). Si no, se mueve la forma por el mástil: las cuerdas al aire pasan a cejilla. Sale un aviso con los que conviene revisar.
- **Cejilla…**:
  - «Quiero que suene en…» y te propone las posiciones de siempre con su cejilla, posiciones fáciles (Do, Re, Mi, Sol y La; en menor, Lam, Mim y Rem) con su traste, o los acordes sin cejilla. «Usar» lo aplica.
  - Calculadora inversa: «cejilla en el traste 3 y posiciones de Do → suena en Mib».
  - Casilla para **guardar la cejilla con la pieza** (campo nuevo `capo` de la pieza, que va en las copias). Al abrirla, el acompañamiento ya suena en el tono real.
- **Guardar copia**: pieza nueva «Título (en Si)» o «Título (posiciones de La, cejilla 2)» con los acordes cambiados (y la cejilla, si la hay).

## Fase 12a · Panel por pestañas y preajustes ✅ (esta entrega, 11.17.0)
**Por qué**: con el acompañamiento y el tono, el panel de práctica tenía demasiadas filas, sobre todo en el móvil. Además, cada vez había que ajustar a mano compases, tempo, bucle y estilo.

**Pestañas**
- **Arriba, siempre a mano**: ▶ Tocar, desde qué compás, qué tocar (bucle o hasta el final), tempo, compás, pulsos y el desplegable de **preajustes**. Debajo, el acorde grande y el estado.
- **▶ Tocar**: Signos, Pantalla completa, Grabar vídeo y el orden de la pieza.
- **🎸 Acompañamiento**: casilla «Acompañamiento activado» y todos sus controles. La pestaña pone ✓ cuando está activado.
- **🎼 Tono**: −½ / +½, Cejilla…, Guardar copia y Tono original. La pestaña muestra el tono («🎼 Tono: Si · cejilla 2»).
- **⚙ Opciones**: cursor, entrada, entre vueltas, volumen, subida de tempo, tempo de la obra y D.C./D.S. (antes era el desplegable «Opciones»).
- **⭐ Preajustes**: la lista para gestionarlos.
- Las pestañas de Acompañamiento y Tono solo salen si la pieza tiene cajas o acordes. Se recuerda la última pestaña abierta mientras usas la app. En pantalla completa no se ven.

**Preajustes de práctica (por pieza)**
- **Guardan**: desde qué compás, qué tocar, bucle, tempo, subida de tempo, entrada, entre vueltas, volumen, cursor y su color, repeticiones tras D.C., el acompañamiento entero (activado, estilo, variación, redobles, instrumentos y volúmenes, clic) y el **tono y la cejilla**.
- **No guardan** el compás ni el tempo de la obra: son de la pieza.
- **Desplegable arriba**: elegir uno lo aplica todo con un toque. «＋ Guardar lo actual…» pide un nombre. «Gestionar…» abre la pestaña.
- Si cambias algo, el desplegable pone «(cambiado)» y aparece **💾** para guardar el cambio en ese preajuste.
- **Pestaña ⭐**: cada preajuste con su resumen («Bucle c3–4 · ♩ 95 · 🎸 Bolero · 🎼 +2 st») y botones Usar, Actualizar, ✎ renombrar, ↑ subir y ✕ borrar.
- Se guardan con la pieza (van en las copias). Al volver a abrir la pieza, si el último preajuste usado tenía tono o cejilla, se vuelven a poner.

## 11.19 · Acompañamiento más natural ✅ (3 dic 2026)
**Por qué**: con los sonidos instalados, el acompañamiento sonaba «sintético» y las guitarras poco brillantes.
**Lo que se encontró** (midiendo el sonido que genera el propio motor):
- Las guitarras de MuseScore General son muy apagadas: en las cuerdas graves casi no tienen nada por encima de 3 kHz.
- En las líneas de bajo y acordes de los estilos, «.» **apagaba**: cada rasgueo y cada nota del bajo duraban una semicorchea (sonaba entrecortado).
- Al final de cada muestra hay un bucle de unos milisegundos: el sonido se quedaba fijo, como un órgano, en vez de apagarse.
- Todo en mono, sin sala, y compresión que «bombeaba».
**Hecho**: «.» deja sonar y «_» apaga; caída natural medida en cada muestra; ecualización por instrumento + excitador; estéreo por cuerda y batería repartida; reverberación de sala generada (sin archivos); compresión suave; rasgueo más rápido; desafinación mínima al azar por cuerda; bajo a −6 dB para compensar que ahora suena ligado.
**Medido** (Balada pop con guitarra de acero, mezcla completa): centroide 371 → 790 Hz, banda 3-6 kHz +5,7 dB. Nailon (Bolero): 325 → 491 Hz.
**Siguiente paso posible**: si se quiere un sonido como el de las apps comerciales, cambiar las muestras de guitarra por un banco mejor (el motor ya está preparado).

## Fase 12 · Manual de usuario y ayudas ✅ (esta entrega, 11.18.0)
**Hecho**
- `manual/Manual_Partituras.pdf` (43 páginas): portada, índice con páginas y enlaces, 13 capítulos con capturas (biblioteca, ver, editar, compases, acordes y cajas, hojas, práctica, acompañamiento/tono/preajustes, atril y vídeo, IA y cancioneros, fotos/PDF/copias, ajustes), **15 tareas paso a paso**, atajos de teclado y preguntas frecuentes. Se abre desde cualquier ayuda y desde Más → Ayuda; el service worker lo guarda la primera vez para verlo sin conexión.
- **Ayuda por zonas** (`js/helpzones.js`): botón **?** en la biblioteca, en ⋯ de la pieza («❓ Ayuda», que sabe si estás en modo ver o editando), en la barra de edición, en el atril, en Hojas, en Más (según la pestaña), en el panel de práctica (abre la ayuda de la pestaña que ves) y en la cabecera de las ventanas (pauta, mástil, acordes, cajas, rasgueo, compás, cejilla, estilos, vídeo, IA, cancioneros, foto, Drive, restaurar…).
- **Más → Ayuda**: índice de zonas, toda la ayuda junta, botón del manual y el historial de novedades plegado.
- **Drive**: la subida automática al abrir pasa a ser **opcional y desactivada por defecto** (casilla en Más → Copias, con aviso si la activas). A quien la tuviera activada se le desactiva una vez. Antes de subir (a mano o automática) se mira si en Drive hay una copia general más reciente que la última que este equipo subió o cargó; la automática no sube y la manual pregunta.
- Corregido: la franja de aviso de copia mostraba «null» cuando no había Drive conectado.

**Lo que pedía el plan y queda fuera**: capturas de cada botón una a una (hay capturas de cada pantalla y ventana principal, que es más útil).

## Fase 12 (texto original del plan)
**Qué incluye** (al final, con la app prácticamente terminada)
- Qué hace cada **botón y zona de botones**, con capturas.
- **Tareas habituales paso a paso**: importar una partitura y separarla en piezas, hacer una hoja de apuntes CAGED, poner tablatura bajo una partitura, practicar un pasaje en bucle, hacer copias y pasarlas a la tablet, imprimir, **sacar una canción del cancionero con la IA, crear una pieza desde una foto de WhatsApp y grabar y compartir una toma**.
- Atajos de teclado y preguntas frecuentes.

## Opcional · Conexión directa con la IA
**Solo si, tras usar la fase 6, el copiar y pegar se te hace pesado.** El modo manual se mantiene siempre, por si falla o prefieres otra IA.
- Botón «Enviar a la IA»: manda el prompt y las páginas, y la respuesta entra sola en «Importar».
- Necesita una **clave de API de pago** (aparte de tu suscripción; céntimos por canción).
- **La clave nunca va en el navegador**: se guarda en tu worker de Cloudflare o en tu Apps Script, y la app solo habla con ellos, como con el puente de Drive.
- Lo que ahorra es copiar, adjuntar y pegar. Por eso queda como opcional.

## Fase 14 · Pentagrama editable (escribir notas) — entrega A ✅ (11.21.0)
Pedida el 17 dic 2026: muchos pentagramas de los PDF se ven fatal. La idea es escribir las notas y que la app las dibuje limpias; la tablatura la escribes tú a mano. Sin sonido: solo ver, editar y sacar PDF.

**Entrega A (hecha, 11.21.0)** — guía `PRUEBAS_FASE14.md`
- Bloque nuevo **♫ Notas** (𝄚 Música) y plantilla «Pentagrama editable: escribir notas» en Hoja en blanco (crea la pieza y abre el panel).
- Panel de notas abajo, con la hoja visible encima y actualizada al momento. Al terminar, todo queda en un solo paso de deshacer.
- Clave de Sol 8ª baja (por defecto) o Sol, compás, armadura, compases visibles, tamaño y **TAB vacía debajo** alineada compás a compás (se escribe con ⁵ Traste).
- Figuras de redonda a semicorchea, puntillo, silencios, ♯ ♭ ♮ y **acordes** (Mayús+clic o «+ Acorde»).
- Barras de compás, barras de corcheas por pulsos, plicas, espaciado y saltos de línea automáticos. Los compases incompletos se marcan en color.
- Seleccionar, cambiar, subir y bajar (↑ ↓, Mayús = octava), borrar y deshacer. Teclas 1–5, «.» y 0 para figura, puntillo y silencio.
- PDF vectorial nítido. Entra en las copias y en el puente, y se valida al importar.
- La herramienta Compases propone las barras exactas de este pentagrama.
- Librería **VexFlow 4.2.5** (licencia MIT) en `vendor/vexflow`. Solo se carga cuando hay un pentagrama editable.

**Entrega B (pendiente de tu OK)**
- Tresillos: activas «3» y las tres figuras siguientes forman el grupo.
- Dos voces: melodía con plicas arriba y bajo con plicas abajo, cambiando de voz con un botón. La app rellena con silencios lo que falte en cada voz (podrás ocultarlos).
- Ligaduras de prolongación.

**Entrega C (después)**
- Escribir con letras (A–G).
- Copiar y pegar compases, y subir o bajar una octava una selección.
- Cambios de compás o armadura a mitad de pieza.
- Repeticiones y casillas 1ª/2ª, solo dibujadas.

**Fuera de la fase 14**: reproducción con el banco de sonidos, tablatura automática, dinámicas y adornos.

## Futuro
- Escribir en la tablatura y que salgan las notas en el pentagrama (o al revés: tablatura automática desde el pentagrama).
- Que el pentagrama editable suene con el banco de sonidos y el cursor.

---

## Ideas apuntadas para más adelante
Surgidas al desarrollar las fases 2 y 3. No hacen falta ahora; las dejo aquí para que decidas si entran en alguna fase:
- **Agrupar**: unir varios trozos (por ejemplo, un diagrama y su texto) para moverlos como uno.
- **Mástil vertical** y mástiles con otras afinaciones (Drop D, DADGAD).
- **Escribir notas en el pentagrama** a partir de los números de la tablatura: es el «Futuro» del plan.
- **Ajustar la zona** con tiradores en los bordes, antes de moverla (hoy se vuelve a marcar).
- **Unir piezas**: el inverso de separar, por ejemplo para montar un repertorio de concierto con varias piezas.
- **Arrastrar hojas en pantallas táctiles**. En el móvil, el orden se cambia ahora con ◀ ▶; arrastrar con el dedo necesitaría una pulsación larga. Pasa a la fase 8.
- **Títulos en PDF escaneados**: hoy, sin texto en el PDF no hay sugerencia. Reconocer texto en imágenes (OCR) es pesado; mejor escribirlos.
- **Pegar figuras vectoriales de otro programa**: el portapapeles entrega imágenes; las figuras de tus propias piezas sí se copian en vectorial con «⬚ Zona».

Surgidas en la fase 4b:
- **Acentos en el rasgueo** (flecha más gruesa o «>») y rasgueos con ligadura.
- **Oír el rasgueo**: que el metrónomo marque también las flechas (un sonido distinto para ↓ y ↑) para practicar el ritmo.
- **Ver el acorde que suena** grande en el panel de práctica cuando se toca sobre cajas (pasa a la fase 8).
- **Cajas que continúan en la línea siguiente**: hoy cada fila es independiente; una pieza larga son varias filas.
- **Transportar** los acordes de una fila de cajas (subir o bajar semitonos).

---

## Lo que falta (resumen del rumbo, actualizado el 18 dic 2026)
**Hecho en la 11.22.0 (18 dic 2026)** — guía `PRUEBAS_FASE14B.md`
- [x] Compases del mismo ancho en todas las líneas y «Por línea» (automático o 1–8).
- [x] Números de traste guardados en su nota (se mueven y se realinean solos), traste propuesto y guías.
- [x] Copiar, cortar, pegar y duplicar notas (también entre pentagramas).
- [x] Entrega B adelantada: tresillos, ligaduras, dos voces y silencios de compás.
- [x] Arreglado el pentagrama de más al abrir (Zona); Zona ya no parte pentagramas editables.
- [x] Manual en PDF con capítulos 16 y 17 y ayuda «?» en el panel de notas.

**Hecho en la 11.21.0 (18 dic 2026)** — guía `PRUEBAS_FASE14.md`
- [x] Fase 14, entrega A: pentagrama editable para crear partituras desde cero (notas, acordes, silencios, alteraciones, TAB vacía alineada y PDF vectorial).

**Hecho en la 11.20.0 (6 dic 2026)** — guía `PRUEBAS_FASE13.md`
- [x] Arreglado el compás fantasma del segundo estribillo (Hotel California): las filas de cajas ya no se parten con «Zona» y los trozos antiguos no suenan.
- [x] 🩺 Revisar la pieza: avisa al abrir y al practicar de cosas raras (trozos de cajas, filas repetidas encima, filas con hueco o fuera de la hoja) y las arregla.
- [x] Vueltas a la pieza entera (×N o ∞) con 0–4 compases de pausa; en preajustes y vídeo.
- [x] Modo oscuro Automático / Claro / Oscuro, con hojas blancas u oscuras a elegir (por aparato).
- [x] Etiquetas con sugerencias y unificación de mayúsculas y acentos.
- [x] Vídeo en calidad «Ligera» (unos 6 MB por minuto).
- [x] Texto: negrita, cursiva, subrayado, 6 colores y fluorescente; herramienta 🖍 Rotulador.
- Descartado por ahora: registro de práctica (ya lo lleva la app «Plan de práctica»).

**Pendiente de probar por ti**
- [ ] 11.22: guía `PRUEBAS_FASE14B.md` (incluye tu pieza «5 guitarras»).
- [x] 11.21: probada («funciona muy bien»); sus peticiones van en la 11.22.
- [ ] 11.20: guía `PRUEBAS_FASE13.md`.
- [x] 11.2: sonidos instalados y probados («suena muchísimo mejor»).
- [ ] 11.3: probar tono y cejilla (guía `PRUEBAS_FASE11_3.md`).
- [ ] 12a: probar pestañas y preajustes (guía `PRUEBAS_FASE12a.md`).
- [ ] Fase 9: qué formato de vídeo te sale en cada aparato y si WhatsApp lo acepta. Retraso del micrófono con cada auricular.

**Siguiente**
- [x] Fase 14, entrega B: tresillos, dos voces y ligaduras (11.22).
- [ ] Fase 14, entrega C: escribir con letras, cambios de compás o armadura a mitad de pieza y repeticiones dibujadas (copiar compases ya está en la 11.22).
- [ ] Elegir la siguiente propuesta de la revisión (lista de abajo).

**Propuestas de la revisión del 30 nov 2026 (decides tú si entran y cuándo)**
- [ ] **Secciones → variación automática**: que el estribillo suene con la parte B y la estrofa con la A, usando los nombres de sección que ya trae la IA. Redoble al cambiar de sección.
- [x] **Preajustes de práctica por pieza** (12a, 11.17.0): guardar con nombre «Estrofa lenta», «Entera a tempo», «Solo con bajo y batería» (compases, tempo, bucle, estilo e instrumentos) y elegirlos con un toque.
- [ ] ~~**Registro de práctica**~~: descartado por ahora (lo lleva la app «Plan de práctica»).
- [x] **Panel de práctica por pestañas** (12a, 11.17.0) (Tocar · Acompañamiento · Opciones): con el acompañamiento el panel ya tiene muchas filas; con pestañas se ve solo lo que usas.
- [ ] **Entrada con baquetas** en vez de clics cuando suena el acompañamiento.
- [ ] **Página de diagnóstico** en Ajustes: versión, espacio usado, sonidos instalados, almacenamiento persistente y permisos (micrófono). Ayuda a resolver problemas en la tablet o el móvil.
- [ ] **Exportar en ChordPro**: el formato estándar de letra con acordes, para pasar canciones a compañeros que usen otras apps.

**Más adelante (ya apuntado)**
- [ ] Enlace de las etiquetas de bucle a la app de bucles.
- [x] Manual de usuario y ayudas «?» en cada panel (11.18.0).
- [ ] Probar la 11.18 (guía `PRUEBAS_FASE12.md`).
- [ ] Opcional: conexión directa con la IA. Futuro: tablatura automática y que el pentagrama editable suene.
- [x] Manual: capítulo del pentagrama editable (11.22). Añadir la entrega C cuando esté.

## Fase 14 · Entregas A2 y B ✅ (11.22.0, 18 dic 2026)
**Lo que pediste al probar la 11.21**
- **Compases del mismo ancho en todas las líneas** (las barras quedan en columna) y **«Por línea»**: automático (hasta 4) o fijo de 1 a 8; con 1, el compás ocupa la línea entera.
- **Números de traste dentro del pentagrama**: se guardan en su nota, se mueven con el pentagrama y se recolocan solos al cambiar los compases. Casilla en el sitio, traste propuesto según la cuerda, Enter/Tab a la nota siguiente, ↑ ↓ cambian de cuerda, líneas guía azules en el panel. También con ⁵ Traste en la hoja.
- **Copiar y pegar notas**: Mayús+clic y Mayús+← →, ▭ Compás, Copiar, Cortar, Pegar y Duplicar (Ctrl+C/X/V/D), también entre pentagramas y voces.
- **Manual** en PDF regenerado: portada e índice nuevos (con enlaces) y capítulos 16 (pentagrama editable) y 17 (novedades 11.19–11.22 y tres tareas paso a paso). Ayuda **?** en el panel de notas.

**Entrega B (adelantada)**
- **Tresillos** (T), **ligaduras de prolongación** (L, también entre líneas) y **dos voces** (V: melodía arriba, bajo abajo), con **silencios de compás** al escribir más adelante.
- La TAB se separa sola cuando el bajo baja mucho, y el pentagrama baja lo justo si hay notas muy agudas en la primera línea.

**Arreglos**
- El «objeto de más» al abrir tu pieza: era el pentagrama original movido con Zona, que quedaba tapado y reaparecía al cargarse el dibujo de notas. Ahora: Zona nunca parte un pentagrama editable (lo lleva entero), el tapado ya no se pierde al cargar y las piezas guardadas así se reparan solas al abrirlas.
- Los números de traste sueltos de la 11.21 se unen a sus notas al abrir la pieza (con la maquetación con la que se escribieron, para que cada uno caiga en su nota).

**Pendiente (entrega C)**: escribir con letras (A–G), cambios de compás o armadura a mitad de pieza y repeticiones/casillas dibujadas. Más adelante, sonido del pentagrama y tablatura automática.


## Fase 15 ✅ (11.23.0, 18 dic 2026)
**Lo que pediste al probar la 11.22**
- **Notas pegadas que no se podían cambiar**: en móvil y tablet no había forma de subir o bajar una nota (solo con las flechas del teclado), y ♯ ♭ no hacían nada con varias notas seleccionadas (como quedan al pegar). Ahora: botones **▲ ▼** (grado) y **8ª▲ 8ª▼** (octava), **arrastrar la nota** arriba o abajo, ♯ ♭ ♮ para varias a la vez. Al cambiar la altura, el **número de traste se mueve lo mismo** en su cuerda. Pegar sin nada seleccionado pega al final.
- **▶ Escuchar** en el panel de notas: guitarra de nailon (sonidos reales de la carpeta «sonidos»; si no están, la básica), la nota que suena marcada, tempo guardado con el pentagrama, clic con compás de entrada, bucle, y elegir voz 1, voz 2 o las dos. Desde la nota seleccionada o solo lo seleccionado (▭ Compás + Bucle para entender un ritmo). Alteraciones válidas hasta el final del compás, armadura y ligaduras. «Oír al escribir».
- **Biblioteca ordenada**: lista compacta (☰) o tarjetas (▦); **☑ Seleccionar** varias piezas → etiquetar, quitar etiqueta, ★, archivar, exportar en un solo .ptbak, eliminar; **Archivadas**; **Papelera** de 30 días (restaurar o eliminar para siempre); **🏷 Gestionar** etiquetas (renombrar, juntar, borrar). Etiquetas en vez de carpetas: una pieza puede estar en varias.

## Fase 16 ✅ (11.24.0, 19 dic 2026): cierre del pentagrama editable
- **Escribir con letras**: teclas C D E F G A B y botones Do… Si; octava más cercana a la anterior; con «+ Acorde» se añade a la nota seleccionada.
- **𝄆 Compás…**: marcas por compás guardadas en el pentagrama (`ch`, mismo formato que las filas de «Compases» + `key`): cambios de compás y de armadura a mitad de pieza, ‖: :‖ con veces, casillas 1.ª/2.ª, Segno, Coda, To Coda, Fine, D.C., D.S., calderón, rit. y tempo. Se dibujan (VexFlow: barras de repetición también en la TAB, casillas, textos) y salen en el PDF.
- **Suena con repeticiones**: «Escuchar» sigue el orden real (mismas reglas que ▶ Practicar); clic compás a compás con su compás.
- **▶ Practicar con el pentagrama**: sus líneas cuentan como filas de compases (si no hay ya una fila de «Compases» encima), con cursor, bucles, vueltas y subida de tempo; ✎ Signos abre sus marcas; pista ♫ Pentagrama (voz 1, voz 2, las dos o nada, y volumen; se guarda en los preajustes).
- **Manual** en PDF: capítulo 16 ampliado (16.9 Escuchar, 16.10 Letras y cambios de compás, 16.11 Practicar) y capítulo 18 (novedades 11.23 y 11.24). 57 páginas, índice con enlaces.

**Queda fuera (ideas para más adelante)**: tempo, rit. y calderón al escuchar en el panel (sí suenan en ▶ Practicar); tablatura automática; claves de Fa.

## 11.25.0 (19 dic 2026): revisión en móvil y tablet
**Lo que encontraste al probar la 11.23 en el móvil**: en modo editar, al tocar se movía todo (quedó una TAB con líneas dobles); para escuchar había que hacer doble clic; el panel de notas se cortaba por abajo; el tempo no se podía borrar al escribirlo.
- **Móvil y tablet = solo ver, escuchar y practicar** (decisión tuya): sin «✏️ Editar», sin Hojas/Separar/Pegar respuesta de la IA en el menú de la pieza, sin ✎ Signos en la práctica. Más → Ajustes → «Permitir editar en este móvil o tablet» (desactivado) por si algún día hace falta.
- **♫ Escuchar**: un toque en un pentagrama escrito abre el panel en modo solo escuchar (▶, tempo −5/+5, voces, clic, bucle, ▭ Compás y ▭+). Un toque en una nota suena y empieza desde ella; deslizar el dedo desplaza la vista. En pantallas estrechas, 2 compases por línea (solo al verlo; no se guarda).
- **Panel sin cortes**: alturas con `dvh` (la barra del navegador ya no lo tapa); en modo escuchar, el panel mide lo justo.
- **Tempo**: botones −5/+5 en el panel y en ▶ Practicar; las teclas de las casillas del panel ya no llegan a otros atajos.
- **Práctica en el móvil** más compacta (las pestañas se ven sin bajar).
