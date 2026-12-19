# Partituras 11.6 · Fase 4c (correcciones y pantalla completa): cómo probarla

## Cómo instalarla
1. En GitHub, entra en `editorpartituras` y pulsa **⋯ → Delete directory → Commit changes**.
2. Descomprime el zip y sube la carpeta **`editorpartituras`** entera (**Add file → Upload files → Commit changes**).
3. Espera 1 o 2 minutos y abre `https://guitarraapp.github.io/editorpartituras/js/util.js`. En la segunda línea debe poner **11.6.0-f4c**.
4. Abre la app y pulsa **Actualizar** (o Más → Ajustes → Forzar actualización).

---

## 1. Poner los signos desde la práctica
1. Abre una pieza con compases o con cajas y pulsa **▶ Práctica**.
2. En el panel, pulsa **✎ Signos** (queda marcado).
3. Toca un compás: se abre su ventana con repeticiones, casillas, saltos, Coda, Fine, calderón y rit.
4. Guarda y toca otro compás. Al terminar, vuelve a pulsar **✎ Signos**. Mientras está desmarcado, tocar un compás vuelve a elegir desde dónde empezar.

## 2. Casillas de 1.ª y 2.ª vez (el fallo que encontraste)
Ejemplo con 6 cajas: ‖: 1 2 | 1.ª vez: 3 4 :‖ | 2.ª vez: 5 | 6
1. Compás 1: **‖: Empieza la repetición**.
2. Compás 3: casilla **1** (solo en el primero de la casilla).
3. Compás 4: **:‖ Termina la repetición**, 2 veces.
4. Compás 5: casilla **2**.
5. En la práctica, elige **Hasta el final, con repeticiones y saltos**. El orden debe ser **1–4, 1–2, 5–6**.
6. La casilla «1.» se dibuja sobre los compases 3 y 4 y la «2.» sobre el 5.
7. Prueba también con el :‖ en el compás 3 y un compás 4 sin marcar antes del 2: en la segunda vuelta debe saltar del 2 directamente al 5.

## 3. Rasgueos bajo las cajas
1. Pon una fila de cajas con rasgueo (doble clic en una caja, o «El mismo rasgueo en todas las cajas»).
2. Las flechas son más cortas y empiezan algo más abajo de las cajas.
3. Con la fila seleccionada, **▦ Cajas** pone la siguiente con algo más de aire.
4. Las filas que ya tenías se recolocan solas, porque el rasgueo se dibuja de nuevo. Si alguna roza con la de abajo, muévela un poco.

## 4. Más sitio al practicar
1. Al abrir la práctica desaparecen las barras de herramientas y la barra de selección: solo queda la barra de arriba (Biblioteca, zoom…).
2. El panel de abajo es más bajo. El tipo de cursor (línea o pulsos) y su color están ahora en **Opciones**.
3. Al cerrar la práctica vuelven las herramientas.

## 5. Pantalla completa
1. Con la práctica abierta y todo elegido (modo, tempo, cursor…), pulsa **⛶ Pantalla completa** o la tecla **F**.
2. La partitura ocupa toda la pantalla, ajustada al ancho. Abajo a la derecha queda una ventanita con **▶/■**, los pulsos y el compás que suena.
3. **Espacio** toca o para. El cursor sigue la partitura y pasa de línea y de hoja solo.
4. Sal con **✕**, **Esc** o **F**: vuelve el zoom que tenías.
5. En el iPhone el navegador no deja ocupar la pantalla entera; aun así se ocultan las barras de la app.

---

## Revisión automática hecha (en Chrome)
- Orden con casillas marcadas solo en su primer compás, con compases intermedios sin marcar, con «1,2» y «3», con dos secciones seguidas y con D.C./D.S.: correcto.
- ✎ Signos, pantalla completa (entrar, tocar, salir con F) y practicar sin barras: sin errores en la consola.
- Fase 4b y anteriores (pauta, fila de acordes, mástil, cajas, duplicar, deshacer, organizador, PDF, biblioteca): siguen bien.
