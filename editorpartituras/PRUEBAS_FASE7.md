# Partituras 11.10 · Fase 7 (cancioneros y piezas desde foto): cómo probarla

## Cómo instalarla
1. En GitHub, entra en `editorpartituras` y pulsa **⋯ → Delete directory → Commit changes**.
2. Descomprime el zip y sube la carpeta **`editorpartituras`** entera (**Add file → Upload files → Commit changes**).
3. Espera 1 o 2 minutos y abre `https://guitarraapp.github.io/editorpartituras/js/util.js`. En la segunda línea debe poner **11.10.0-f7**.
4. Abre la app y pulsa **Actualizar**.
   - La base de datos pasa a la versión 3 (un almacén nuevo para los cancioneros). Tus piezas no se tocan.
   - Si tienes la app abierta en **otra pestaña o ventana**, ciérrala antes. Si no, la app te avisará de que hay que cerrarla.

El puente de Drive no cambia: no hay que tocar Apps Script.

---

## 1. Añadir un cancionero
1. En la biblioteca, pulsa **📚 Cancioneros → + Añadir cancionero (PDF)** y elige uno de tus cancioneros.
   - En **Chrome de ordenador** sale el selector que permite a la app **recordar el archivo**. La próxima vez solo pedirá permiso, sin buscarlo.
   - En el **móvil** se elige cada vez.
2. La app lee todas las páginas una vez, con una barra de progreso que puedes cancelar. Con cancioneros de cientos de páginas puede tardar un poco.
3. Al terminar verás el cancionero con sus **páginas, canciones y de dónde ha sacado el índice**. Hay tres posibilidades:
   - **marcadores del PDF**, si los tiene;
   - **índice impreso** (líneas «Título ...... 23»): la app averigua sola cuántas páginas hay que sumar por la portada;
   - **títulos de las páginas**: la línea de letra más grande de la parte de arriba de cada página.
4. **El PDF no se guarda en la app**, solo el índice y el texto para buscar, que ocupan muy poco.

## 2. Buscar y sacar una canción
1. Escribe en el buscador. No hace falta poner acentos ni mayúsculas:
   - por **título**: «besame» encuentra «Bésame mucho»;
   - por una **frase de la letra** (4 letras o más): «nadie comprende» encuentra «Perfidia» y te enseña el trozo.
2. Toca un resultado:
   - la app abre el cancionero (en el PC te pide permiso; en el móvil lo eliges);
   - si no es el mismo archivo con el que se hizo el índice, avisa antes de seguir.
3. En **Sacar canción**:
   - las páginas propuestas salen **marcadas en verde**. Toca una miniatura para añadirla o quitarla;
   - con **◀ ▶ ◀◀ ▶▶** o **«Ir a la página»** te mueves por el cancionero;
   - revisa el **título** y las **etiquetas** (viene el nombre del cancionero).
4. Deja marcado **«Después, preparar para la IA»** y pulsa **Crear pieza**.
   - La pieza lleva **solo esas páginas**, en calidad original (PDF propio y pequeño).
   - Se abre directamente «Preparar para IA», con las instrucciones (.txt) y las hojas (PDF).
5. Al cerrar la ventana de cancioneros, la memoria del PDF se libera.

## 3. Corregir el índice
- En el cancionero, **Índice**: cambia títulos o páginas, **+ Añadir canción**, ✕ para quitar y un filtro para encontrar rápido. Al guardar se ordena por página.
- Al sacar una canción que no estaba en el índice (encontrada por la letra o con «Ver páginas»), marca **«Apuntarla en el índice del cancionero»**.
- **Volver a leer** rehace el índice desde el PDF. Pierdes los cambios hechos a mano; la app avisa antes.
- **Quitar** borra solo el índice. El PDF sigue en tu equipo y las piezas que sacaste no se tocan.

## 4. Cancioneros escaneados (fotos de páginas, sin texto)
- Salen como «sin texto». Solo se busca por título, y solo cuando lo hayas puesto en el índice.
- Usa **Ver páginas**: miniaturas para moverte; marcas las páginas, pones el título y apuntas la canción en el índice.

## 5. 📷 Desde foto (por ejemplo, la foto o captura que os pasan por WhatsApp)
1. En la biblioteca, pulsa **📷 Desde foto**. En el móvil puedes hacer la foto en ese momento o elegirla de la galería. Puedes elegir varias.
2. Para cada foto se abre **Girar, recortar y mejorar**:
   - **⟲ ⟳** para girarla;
   - arrastra las **esquinas o los lados** para recortar (por ejemplo, la barra del navegador de una captura), arrastra dentro para mover el recorte, o fuera para hacer uno nuevo;
   - **Mejorar para leer**: gris, más contraste y fondo blanco;
   - **Toda la imagen** quita el recorte.
3. Pon el título y pulsa **Crear pieza**. Cada foto va en una **hoja A4 vertical, ajustada al ancho**, aunque la captura sea horizontal.
4. Con **«Después, preparar para la IA»** marcado, pasas directamente a mandarla a la IA.

## 6. Imágenes ya puestas en una hoja (editor)
Selecciona la imagen. En la barra de abajo:
- **✂ Recortar / girar**:
  - recortar **no borra nada**: solo cambia cuánto se ve, y la puedes volver a ampliar con «Toda la imagen»;
  - girar o «mejorar para leer» sí crean una imagen nueva. Ctrl+Z lo deshace.
- **↔ Ajustar al ancho**: la imagen ocupa el ancho de la hoja, arriba. Si la hoja es una **hoja en blanco horizontal, pasa a vertical**.

## 7. El original al importar la respuesta de la IA
En «Importar respuesta de la IA → Original», la foto o captura que elijas pasa también por **Girar, recortar y mejorar**, y va en hoja vertical ajustada al ancho.

## 8. Copias de seguridad
- La copia general (local y Drive) lleva los **índices de los cancioneros**, sin el PDF ni el texto.
- Al restaurar, marca «Restaurar también ideas, prompts de la IA, índices de cancioneros…».
- Para volver a buscar por la letra, abre el cancionero una vez con «Volver a leer».

---

## Revisión automática hecha (en Chrome)
Se han probado dos cancioneros de prueba:
- uno de 18 páginas, con portada y un índice impreso que no coincide con las páginas del PDF;
- otro sin índice.

Resultados:
- **Índice**:
  - el índice impreso se lee bien, con el desplazamiento correcto: «Historia de un amor» en la página 3 del PDF aunque el índice diga 1;
  - sin índice, se sacan bien los 6 títulos por el tamaño de letra.
- **Almacenamiento**: el PDF del cancionero no se guarda; solo el índice y el texto de sus 18 páginas.
- **Búsqueda**: «besame» encuentra «Bésame mucho»; «nadie comprende» encuentra «Perfidia» por la letra. La portada y el índice impreso no salen como letra.
- **Sacar una canción**: se proponen las páginas 3 y 4 de «Historia de un amor». La pieza lleva solo esas 2 páginas, en un PDF propio de menos de 2 KB, con la etiqueta del cancionero.
- **Desde foto**: una captura de 1600 × 900, recortada (sin la barra del navegador) y mejorada, queda en hoja vertical ajustada al ancho.
- **Editor**:
  - «✂ Recortar» estrecha la imagen sin cambiar la imagen guardada;
  - «↔ Ajustar al ancho» la vuelve a poner a todo el ancho.
- Las 36 pruebas de la fase 6 siguen pasando.
- Sin errores en la consola.
