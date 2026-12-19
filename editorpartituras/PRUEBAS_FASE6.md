# Partituras 11.9.2 · Fase 6 (canciones con la IA): cómo probarla

## Cómo instalarla
1. En GitHub, entra en `editorpartituras` y pulsa **⋯ → Delete directory → Commit changes**.
2. Descomprime el zip y sube la carpeta **`editorpartituras`** entera (**Add file → Upload files → Commit changes**).
3. Espera 1 o 2 minutos y abre `https://guitarraapp.github.io/editorpartituras/js/util.js`. En la segunda línea debe poner **11.9.2-f6**.
4. Abre la app y pulsa **Actualizar** (o Más → Ajustes → Forzar actualización).

El puente de Drive no cambia: no hay que tocar Apps Script.

## Novedades de la 11.9.2 (lo que encontraste en la prueba)

### A. Enviar a la IA: dos archivos y un mensaje corto
1. En la tarjeta de la pieza, **⋯ → 🤖 Preparar para IA**.
2. Si quieres, escribe la **versión que tocas**. Va dentro del .txt, no en el mensaje.
3. Pulsa:
   - **1 · ⬇ Instrucciones (.txt)**: se descarga *Instrucciones hoja de compases.txt* y se copia solo el **mensaje corto**.
   - **2 · ⬇ Hojas (PDF)**.
4. En **4 · Abrir una IA**, abre la que quieras.
5. En la IA:
   - adjunta **los dos archivos**. En el PC puedes arrastrarlos desde las descargas de Chrome (el icono de arriba a la derecha) al chat;
   - pega el mensaje corto: *«Sigue las instrucciones del archivo de texto adjunto con la hoja de la canción que también te adjunto.»* No lleva el nombre de la canción;
   - si lo has perdido, **3 · 📋 Copiar el mensaje corto** lo vuelve a copiar.
6. Para las fotos que no están en la app: **Más → 🤖 IA → «⬇ Instrucciones (.txt) y copiar el mensaje corto»**. En **Mis prompts** cada prompt tiene su botón **⬇ .txt**.

### B. Recibir la respuesta
- El prompt pide un **archivo cancion.json** cuando la IA puede crearlo. Si no puede, la respuesta va en texto, en **JSON compacto** (una línea por fila) y con **6 notas como mucho**, así que es más corta.
- Ese archivo (.json o .txt):
  - se abre con **«Abrir archivo (.json o .txt)»**;
  - o se **arrastra** a la ventana de importar, o a la biblioteca.
- **Si la respuesta se corta**, sale un aviso naranja:
  1. escribe a la IA *«continúa exactamente donde lo dejaste»*;
  2. pega lo que te dé en el recuadro de debajo;
  3. si se vuelve a cortar, pulsa **«+ Otra continuación»**.

  La app une los trozos: quita las marcas ```, el «Continúo…» y lo que la IA repita.

### C. Barra de práctica
- **✕** siempre visible arriba a la derecha de la barra, también al desplazarla y en pantalla completa. En pantalla completa, «⛶ Salir» vuelve a la barra normal.
- Se **cierra sola** al elegir una herramienta de edición (Texto, Zona, Lápiz…), al abrir 📑 Hojas o al añadir una hoja. «Compases» y «Selec.» no la cierran, porque se usan con la práctica.
- **Esc** la cierra si no está sonando.

### D. Zona
- Al marcarla salen **8 tiradores** (esquinas y lados). Arrástralos para estirarla o encogerla. Arrastrar dentro sigue moviendo el contenido.
- **La hoja baja o sube sola** al marcar o estirar cerca del borde de la ventana: puedes rodear una canción entera sin reducir la vista.
- Esc mientras estiras deja la zona como estaba.

### E. Importaciones comprobadas antes de guardar
- **PDF**: se comprueba que es un PDF de verdad (cabecera), que tiene páginas y que se abre. Si no, se rechaza sin tocar nada.
- **Imágenes y fotos**: se comprueba que se pueden leer, antes de guardar nada.
- **Piezas y copias (.ptbak)**, también desde Drive:
  - cabecera, PDF e imágenes (ahora también su firma real);
  - que no falte ningún PDF ni ninguna imagen de las piezas.
- **Respuestas de la IA**: JSON válido, con límite de tamaño. La pieza, sus PDF y sus fotos se guardan **en una sola operación**: o entra todo o no entra nada.

## Qué cambia respecto a tu prompt «Hoja de compases»
- El prompt de la app es el tuyo, con tres cambios:
  - no pide PDF ni el programa de Python: la IA solo devuelve el JSON y la app lo dibuja;
  - pide los acordes **siempre en notación española**;
  - no pide la parte «cajas»: la app ya crea las cajas.
- Las cajas se dibujan como tu hoja:
  - acorde arriba a la izquierda (si hay dos, el segundo desde la mitad);
  - letra dentro, con la sílaba del pulso 1 en negrita;
  - anacrusa en gris a la izquierda;
  - línea de pulsos con sus números y flechas del rasgueo;
  - repeticiones ‖: :‖ ×2 y notas al final.
- Además, todo es **editable** y se puede **practicar con el cursor y el metrónomo**.
- La app entiende también un JSON hecho con tu prompt antiguo (el ejemplo de «Historia de un amor» entra tal cual).

---

## 1. Con una hoja que ya está en la biblioteca
1. Importa el PDF de una canción con la letra y los acordes encima (o usa uno que ya tengas).
2. En su tarjeta, menú **⋯ → 🤖 Preparar para IA**.
3. En «Se añade al final del prompt» escribe la canción y la versión que tocas, por ejemplo *Historia de un amor, Los Panchos*. Viene el título de la pieza.
4. Pulsa **1 · Copiar el prompt** y **2 · Descargar las hojas (PDF)**.
5. En **3 · Abrir una IA**, pulsa la que quieras: Claude, ChatGPT, Google (Modo IA), Gemini, Copilot, DeepSeek o Perplexity.
6. En la IA, pega el prompt y adjunta el PDF. Copia la respuesta completa (el bloque JSON).
7. Vuelve y pulsa **4 · Pegar la respuesta**. Mira la vista previa y las **notas y dudas de la IA**.
8. Pulsa **Añadir a la pieza**: las cajas quedan delante y tu hoja detrás.

## 2. Con una foto o un PDF que no está en la app (por ejemplo, de WhatsApp)
1. **Más → 🤖 IA → Mis prompts → 📋 Copiar** en «Hoja de compases…».
2. En la IA, pega el prompt, añade al final la canción y la versión, y adjunta la foto.
3. Copia la respuesta y pulsa **Más → 🤖 IA → Importar respuesta de la IA**.
4. En **Original (opcional)** elige la misma foto: irá detrás de las cajas.
5. Pulsa **Crear pieza**.

También puedes guardar la respuesta como `.json` y abrirla con **Importar PDF o pieza**, o arrastrarla a la biblioteca.

## 3. Comprobar la hoja
- Los acordes salen **siempre** como Do, Re, Mi… aunque la IA escriba C, D, E (Am → Lam, Bb/F → Sib/Fa).
- Cada fila tiene como mucho 4 cajas. La intro y las partes instrumentales («compacta») llevan 8 cajas, solo con acordes.
- **Exportar PDF**: debe parecerse a la hoja de tu prompt.
  - Las notas con flechas (↓ ↑) salen como imagen dentro del PDF, porque las fuentes estándar del PDF no tienen flechas.
  - Las flechas del rasgueo sí son vectoriales.

## 4. Practicar
1. Pulsa **▶ Práctica**. Ya vienen el compás, el tempo de la obra y el modo **«Hasta el final, con repeticiones y saltos»**.
2. Con el cursor por pulsos (Opciones → Cursor → Pulsos), la franja recorre los pulsos dibujados en cada caja.

## 5. Corregir
- **Doble clic en una caja**: acordes, «Letra: sílaba del pulso 1 (negrita)», «Resto de la letra», nota y rasgueo. Con ◀ ▶ pasas de caja.
  - En el resto, empieza con espacio si es otra palabra; sin espacio sigue la misma (LA + -do = LA-do).
- **Doble clic en el texto de encima de una fila**:
  - la letra de todas las cajas separada con «|», con la sílaba fuerte entre asteriscos (`*TÁS* más a mi | *LA*-do co-ra-zón`);
  - la **anacrusa**;
  - la casilla **Pulsos**.
- Repeticiones y saltos: ✎ Signos en la práctica, o la herramienta Compases.

## 6. Opciones al importar
En **Opciones** (se recuerdan para la próxima vez):
- **Rasgueo**: en todas las cajas (por defecto), en la primera de cada sección o en ninguna.
- **Cajas por fila** (si la IA no las agrupa): 4.
- **Pulsos** dentro de las cajas: sí.
- **Notas y dudas de la IA al final de la hoja**: sí. Son textos y se pueden borrar.

## 7. Mis prompts y Mis IA (Más → 🤖 IA)
- **Prompts**: nuevo, editar, duplicar, borrar. El de la app tiene **«Restablecer el original»**.
- **Mis IA**: la lista de botones ↗.
  - Cambia el nombre o la dirección, ordénala con ▲ ▼, quita con ✕, **+ Añadir IA** o **Restablecer la lista**.
  - Google (Modo IA) abre `https://www.google.com/ai`.
- Sin iniciar sesión, algunas IA no dejan adjuntar archivos o cortan los mensajes largos (el prompt tiene unos 7.900 caracteres). Prueba cuál te va mejor y deja esa la primera.
- Los prompts y la lista de IA van en la copia general (local y Drive).

---

## Revisión automática hecha (en Chrome), 36 comprobaciones
- **11.9.2**:
  - instrucciones .txt con la versión al final;
  - mensaje corto sin nombre de canción;
  - PDF de las hojas;
  - respuesta cortada: la detecta, y la continuación, que empieza con texto, la marca ``` y un trozo repetido, se une bien;
  - PDF falso, copia falsa y foto falsa rechazados sin guardar nada;
  - barra de práctica: ✕ visible, se cierra al elegir Texto, con Esc y con la ✕;
  - zona: 8 tiradores, se estira desde la esquina y la hoja baja sola al estirar hasta el borde.
- **Lectura de la respuesta**:
  - tu formato «hoja de compases» (el ejemplo de «Historia de un amor»): 40 compases, la intro compacta, anacrusas, fuerte y resto, acorde2, ritmo y repetición del estribillo ×2;
  - también el formato anterior de la app y JSON con texto alrededor, comas sobrantes o los campos en inglés. Si no hay JSON, da un error claro.
- **Acordes**: Am → Lam, C#m7 → Do#m7, Bb/F → Sib/Fa, Dsus4 → Resus4, Gmaj7 → Solmaj7; los que ya están en español no cambian.
- **Pieza nueva con foto detrás**, y respuesta añadida delante del PDF de una pieza.
- **Orden de práctica** con repeticiones, casillas y Fine: correcto.
- **PDF exportado** de «Historia de un amor» revisado a ojo: dos hojas con cajas, letra con negrita, pulsos, flechas, ×2 y notas.
- **Ventanas**: la de la fila muestra `*TÁS* más a mi | *LA*-do…` y la anacrusa «Ya no es-».
- **Copia de seguridad** con los prompts.
- Sin errores en la consola.

**Corregido de paso:** «Mis rasgueos» no se recuperaban al restaurar una copia.
