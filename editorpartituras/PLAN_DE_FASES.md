# Partituras: plan de desarrollo por fases

Cada fase termina en una versión que puedes usar y probar, con su guía de pruebas (`PRUEBAS_FASEn.md`).
Estado a 29 de noviembre de 2026 · versión actual **11.8.0-f5b** (fase 5: tempo guardado, revisión de seguridad y puente de Drive).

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
| 5b | Puente de Drive (puente de Apps Script versión 2) | ✅ **Entregada ahora** (11.8.0) |
| 6 | Atril: tablet y móvil | ⏭ **Siguiente** |
| 7 | Interfaz sin fricción (reorganizar botones) | Pendiente · después de las funciones |
| 8 | Manual de usuario | Al final, con la app prácticamente terminada |
| Futuro | Escribir notas y tablatura | Cuando lo anterior esté pulido |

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

## Fase 6 · Atril: tablet y móvil
**Qué incluye**
- **Entra en modo lectura** en tablet y móvil: tocar la pantalla no edita. Para editar hay un botón explícito.
- Biblioteca sencilla, pantalla completa y paso de página con el **pedal Bluetooth** (normalmente envía flechas o AvPág/RePág; se probará con el tuyo).
- Cursor, metrónomo y bucle de compases de la fase 4 adaptados al dedo.
- Ver documentos fijos (apuntes CAGED, ejercicios) igual que las partituras.

**Para ti:** practicar con la tablet en el atril pasando páginas con el pie.

## Fase 7 · Interfaz sin fricción
**Qué incluye** (cuando las funciones estén completas)
- Reorganizar los botones: pocos visibles y el resto agrupado por tareas («Escribir», «Música», «Trozos», «Hoja»…), con barras que cambian según lo que hagas.
- Revisar nombres, atajos y ayudas emergentes para que cada función se encuentre a la primera.
- Diseño distinto para PC (edición completa) y para tablet o móvil (lectura y práctica).

## Fase 8 · Manual de usuario
**Qué incluye** (al final, con la app prácticamente terminada)
- Qué hace cada **botón y zona de botones**, con capturas.
- **Tareas habituales paso a paso**: importar una partitura y separarla en piezas, hacer una hoja de apuntes CAGED, poner tablatura bajo una partitura, practicar un pasaje en bucle, hacer copias y pasarlas a la tablet, imprimir.
- Atajos de teclado y preguntas frecuentes.

## Futuro
- Escribir en la tablatura y que salgan las notas en el pentagrama.
- Más adelante, notación completa.

---

## Ideas apuntadas para más adelante
Surgidas al desarrollar las fases 2 y 3. No hacen falta ahora; las dejo aquí para que decidas si entran en alguna fase:
- **Agrupar**: unir varios trozos (por ejemplo, un diagrama y su texto) para moverlos como uno.
- **Mástil vertical** y mástiles con otras afinaciones (Drop D, DADGAD).
- **Escribir notas en el pentagrama** a partir de los números de la tablatura: es el «Futuro» del plan.
- **Ajustar la zona** con tiradores en los bordes, antes de moverla (hoy se vuelve a marcar).
- **Unir piezas**: el inverso de separar, por ejemplo para montar un repertorio de concierto con varias piezas.
- **Arrastrar hojas en pantallas táctiles**. En el móvil, el orden se cambia ahora con ◀ ▶; arrastrar con el dedo necesitaría una pulsación larga. Encaja en la fase 6.
- **Títulos en PDF escaneados**: hoy, sin texto en el PDF no hay sugerencia. Reconocer texto en imágenes (OCR) es pesado; mejor escribirlos.
- **Pegar figuras vectoriales de otro programa**: el portapapeles entrega imágenes; las figuras de tus propias piezas sí se copian en vectorial con «⬚ Zona».

Surgidas en la fase 4b:
- **Acentos en el rasgueo** (flecha más gruesa o «>») y rasgueos con ligadura.
- **Oír el rasgueo**: que el metrónomo marque también las flechas (un sonido distinto para ↓ y ↑) para practicar el ritmo.
- **Ver el acorde que suena** grande en el panel de práctica cuando se toca sobre cajas (útil en la tablet, fase 6).
- **Cajas que continúan en la línea siguiente**: hoy cada fila es independiente; una pieza larga son varias filas.
- **Transportar** los acordes de una fila de cajas (subir o bajar semitonos).
