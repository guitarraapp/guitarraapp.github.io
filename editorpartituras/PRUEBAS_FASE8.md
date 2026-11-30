# Partituras 11.11 · Fase 8 (atril en tablet y móvil) + listado de cancioneros: cómo probarla

## Cómo instalarla
1. En GitHub, entra en `editorpartituras` y pulsa **⋯ → Delete directory → Commit changes**.
2. Descomprime el zip y sube la carpeta **`editorpartituras`** entera (**Add file → Upload files → Commit changes**).
3. Espera 1 o 2 minutos y abre `https://guitarraapp.github.io/editorpartituras/js/util.js`. En la segunda línea debe poner **11.11.0-f8**.
4. Abre la app y pulsa **Actualizar**.
5. **Para recibir fotos desde WhatsApp hay que reinstalar la app en el móvil Android**: quítala de la pantalla de inicio y vuelve a instalarla desde Chrome con «Instalar app». Android solo lee el menú «Compartir» al instalar. Tus datos no se borran, porque están en el navegador y no en el icono.

El puente de Drive no cambia: no hay que tocar Apps Script.

---

## 1. Cancioneros: el listado de canciones
1. Pulsa **📚 Cancioneros**. Con el buscador vacío sale **el listado**:
   - por defecto, **por cancionero**, con las canciones **A-Z** dentro de cada uno y el número de canciones en la cabecera;
   - en **Orden → Todas A-Z**, todas juntas, con separadores por letra y el cancionero al lado de cada una;
   - en **Mostrar**, todos los cancioneros o uno solo.
2. Las canciones que **ya están en la biblioteca** llevan **✓**. Se reconocen por el mismo título y la etiqueta del cancionero.
3. Toca una canción para sacarla, igual que desde la búsqueda.
4. En cuanto escribes en el buscador, el listado se cambia por los resultados. Al borrar, vuelve el listado.
5. **🖨 Listado en PDF**: descarga un PDF A4 con lo que estás viendo (mismo orden y mismos cancioneros), para imprimirlo o mandarlo por WhatsApp.
6. Tus cancioneros (añadir, Índice, Volver a leer, Quitar) están ahora en **«Mis cancioneros»**, plegado debajo del listado.

## 2. Sacar canción: la página en grande
- Al abrir, la primera página de la canción sale **en grande**, debajo de las miniaturas.
- **Tocar una miniatura la enseña en grande**. Con el botón de encima de la vista grande la **incluyes** («+ Incluir esta página») o la **quitas** («✓ Incluida»).
- Las incluidas llevan borde verde y ✓ en la tira; la que estás viendo, borde azul.

## 3. Atril (lo mejor es probarlo en la tablet con el pedal)
1. Abre una pieza y pulsa **📖 Atril** (arriba).
2. Se pone a **pantalla completa**:
   - solo la partitura, sin barras;
   - en **modo lectura**: tocar no edita;
   - **la pantalla no se apaga**.
3. Arriba a la derecha hay una barra pequeña, medio transparente: **◀ 1 / 3 ▶**, **♩ Práctica** y **✕**.
4. **Pasar página**:
   - con el **pedal**, con **→ / ↓ / AvPág** (adelante) y **← / ↑ / RePág** (atrás);
   - tocando los **bordes izquierdo y derecho** de la pantalla;
   - con ◀ ▶ de la barra.

   Si la hoja cabe entera en la pantalla, salta de hoja en hoja. Si no cabe (tablet en horizontal), avanza de pantalla en pantalla sin saltarse nada.
5. **♩ Práctica** abre el metrónomo y el cursor en una ventanita. Con cajas de acordes, sale **en grande el acorde que suena y, al lado, el siguiente** (por ejemplo «Lam → Si7»).
6. Para salir: **✕** o **Esc**. Si la práctica está abierta, la primera Esc la cierra y la segunda sale del atril. También se sale con el botón «atrás» del móvil, al salir de la pantalla completa.

## 4. Probar tu pedal
- En **Más → Ajustes → «Atril (tablet y móvil) y pedal»**, toca el recuadro «Probar el pedal» y písalo.
- Si sale **✓**, esa tecla pasa página. Si sale **✗**, dime qué tecla aparece y la añado.

## 5. Tablet y móvil: se abre en modo lectura
- En tablet y móvil las piezas se abren en **modo lectura** («🔒 Solo ver»): tocar no edita, y puedes desplazarte y tocar compases para la práctica sin mover nada sin querer.
- Para editar, pulsa «🔒 Solo ver».
- Si no lo quieres: **Más → Ajustes →** quita «Abrir las piezas en modo lectura en tablet y móvil». En el ordenador no cambia nada.
- En tablet y móvil, los botones de la práctica y del atril son **más grandes**.

## 6. Hojas con el dedo
- En **📑 Hojas**, **mantén pulsada una hoja medio segundo**. Vibra si el móvil lo permite y aparece «1 hoja».
- Arrástrala sin soltar hasta su nuevo sitio y suelta.
- Si mueves el dedo enseguida, en cambio, desplazas la lista como siempre.

## 7. Desde WhatsApp (Android, con la app reinstalada; ver «Cómo instalarla»)
1. En WhatsApp, abre la foto que os han pasado → **Compartir → Partituras**.
2. Se abre la app con **«Girar, recortar y mejorar»** (como «📷 Desde foto»): recorta, crea la pieza y, si quieres, pásala a la IA.
3. También puedes compartir con Partituras:
   - un **PDF**, que se importa como pieza;
   - una pieza **.ptbak**;
   - la **respuesta de la IA** (.json o .txt).
4. Todo pasa por las mismas comprobaciones que cualquier importación. Lo que llega se borra de la «bandeja» en cuanto la app lo recoge.
5. En iPhone y iPad el sistema no lo permite: guarda la foto y usa «📷 Desde foto».

---

## Revisión automática hecha (en Chrome), 21 comprobaciones nuevas
- **Listado**:
  - por cancionero: «Boleros (6)» y «Cancionero Azul (12)», A-Z dentro de cada uno;
  - todas A-Z, con letras;
  - un solo cancionero;
  - el PDF del listado;
  - ✓ solo en la «Perfidia» que ya estaba en la biblioteca, no en la del otro cancionero.
- **Sacar canción**: la vista grande sale a 710 px. Tocar la página 6 la muestra y el botón la incluye.
- **Atril**:
  - barras ocultas, modo lectura;
  - AvPág y → avanzan, ← retrocede, el borde derecho avanza;
  - la práctica sale en ventanita con «Lam → Si7»;
  - Esc cierra la práctica y luego el atril.
- **Hojas**: pulsación larga y arrastre con el dedo (simulado) cambian el orden.
- **Ajustes**: la prueba del pedal reconoce AvPág.
- **Compartir**: una captura enviada a «compartir» llega a «Girar, recortar y mejorar», la bandeja queda vacía y la dirección limpia.
- **Tablet** (emulada, 820 × 1180 táctil): la pieza se abre en «🔒 Solo ver».
- Siguen pasando las 36 pruebas de la fase 6 y las 13 de la fase 7. Sin errores en la consola.

**Lo que no he podido probar**:
- tu **pedal real**: para eso está «Probar el pedal»;
- **compartir desde WhatsApp de verdad**: lo he simulado;
- que la **pantalla no se apague** en tu tablet: depende del navegador y de que no esté en ahorro de batería extremo.
