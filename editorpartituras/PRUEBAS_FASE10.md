# Partituras 11.12 · Fase 10 (interfaz sin fricción): cómo probarla

## Cómo instalarla
1. En GitHub, entra en `editorpartituras` y pulsa **⋯ → Delete directory → Commit changes**.
2. Descomprime el zip y sube la carpeta **`editorpartituras`** entera (**Add file → Upload files → Commit changes**).
3. Espera 1 o 2 minutos y abre `https://guitarraapp.github.io/editorpartituras/js/util.js`. En la segunda línea debe poner **11.12.0-f10**.
4. Abre la app y pulsa **Actualizar**.

No cambia nada de tus datos ni del puente de Drive. Solo cambia dónde están los botones.

---

## Resumen: dónde está ahora cada cosa

| Antes | Ahora |
|---|---|
| Importar PDF o pieza · Desde foto · Nueva en blanco | **＋ Nueva ▾** (y además **Respuesta de la IA**) |
| 🔓 Editando / 🔒 Solo ver | **✏️ Editar** (modo ver) · **✓ Hecho** (al editar) |
| − + Ajustar · 📑 Hojas · Vídeo · Exportar PDF | **⋯** arriba a la derecha (y además **Preparar para IA** y **Título, etiquetas y tempo**) |
| ▶ Práctica (en la barra de herramientas) | **▶ Practicar**, arriba, siempre a la vista |
| Lápiz, Línea, Flecha, Elipse, Tapar, Borrador | grupo **Dibujar ▾** |
| Pauta, Traste, Mástil, Ver notas, Compases, Bucle, Dedos, Técnica | grupo **Música ▾** |
| Acordes, Fila de acordes, Nuevo acorde, Cajas, Rasgueo | grupo **Acordes ▾** («Acordes» se llama ahora **Diagramas…**) |
| Pegar, Imagen | grupo **Insertar ▾** |
| Texto, Grosor, Color, Tapar, Borrador (tamaños y colores) | **🎨 Estilo ▾** |
| Duplicar, Cortar, Mover a hoja, Ajustar al ancho, Al frente, Al fondo | **⋯** de la barra de selección |

Los **atajos de teclado** no cambian (V, T, P, L, F, O, R, B, M, N, C, Ctrl+Z…).

## 1. Biblioteca
1. Arriba solo hay **＋ Nueva ▾**, **📚 Cancioneros** y **Más**.
2. **＋ Nueva ▾** abre: Importar PDF o pieza, Desde foto, Respuesta de la IA y En blanco. Arrastrar archivos a la biblioteca sigue funcionando.
3. En el **⋯ de una pieza**, lo primero es ahora **📖 Abrir en el atril**, **▶ Practicar** (abre la pieza con el metrónomo listo) y **✏️ Editar**.

## 2. Abrir una pieza: modo ver
1. Abre una pieza tocando su miniatura. Arriba solo verás:
   **← Biblioteca · título · ▶ Practicar · 📖 Atril · ✏️ Editar · ⋯**
2. En modo ver, tocar la partitura no edita nada. Sí funcionan las etiquetas de bucle y elegir compás en la práctica.
3. El **⋯** tiene:
   - el **zoom**, que no cierra el menú al pulsarlo;
   - 📑 Hojas, 🤖 Preparar para IA, 🏷 Título, etiquetas y tempo, 🎬 Vídeo de la pieza y ⬇ Exportar PDF.

   Se cierra tocando fuera o con Esc.
4. Una **hoja en blanco nueva** (＋ Nueva → En blanco) se abre directamente para editar.

## 3. Editar
1. Pulsa **✏️ Editar**. Debajo aparecen las herramientas:
   **↖ Selec. · ⬚ Zona · T Texto · ✎ Dibujar ▾ · 𝄚 Música ▾ · ▦ Acordes ▾ · 🖼 Insertar ▾ · 🎨 Estilo ▾ · … · ✓ Hecho**
   Arriba aparecen también ↶ ↷ (deshacer y rehacer).
2. Cada grupo tiene dos partes:
   - el **botón** (por ejemplo «✎ Lápiz») **repite la última herramienta** que usaste de ese grupo;
   - el **▾** abre el grupo para elegir otra. Al elegirla, el grupo se cierra y el botón pasa a mostrarla.
3. Prueba:
   - Dibujar ▾ → Línea; luego ↖ Selec.; luego el botón «╱ Línea»: vuelve a ser Línea;
   - pulsa **P**: el grupo muestra Lápiz (los atajos también actualizan el grupo).
4. Cada grupo recuerda su última herramienta **aunque cierres la app**. Acordes empieza en **Cajas**.
5. **✓ Hecho** quita las herramientas y vuelve al modo ver.

## 4. Seleccionar algo
- La barra de abajo muestra solo **✎ Editar · Copiar · Eliminar · ⋯**. En imágenes aparece también **✂ Recortar**.
- **⋯**: Duplicar, Cortar, Mover a hoja…, Ajustar al ancho (solo imágenes), Al frente y Al fondo.

## 5. Tablet y móvil
- Al pulsar ✏️ Editar, las herramientas van en **una barra abajo**, con botones grandes. Si no caben, se desliza de lado.
- **✓ Hecho** queda siempre a la vista, a la derecha.
- Los grupos (▾) se abren como **una hoja que sube** desde abajo, con botones grandes.

## 6. Si prefieres que el portátil abra para editar
**Más → Ajustes → «Abrir piezas, atril y pedal» → Abrir las piezas**:
- **En modo ver (en todos los dispositivos)**: así viene.
- **En modo ver solo en tablet y móvil**.
- **Directamente para editar**.

---

## Revisión automática hecha (en Chrome), 20 comprobaciones nuevas
- **Biblioteca**: 3 botones; «＋ Nueva» con sus 4 opciones; «En blanco» se abre para editar.
- **Modo ver**: arriba exactamente 6 botones. El ⋯ tiene zoom (sin cerrarse), Hojas, IA, título, vídeo y PDF, y Esc lo cierra.
- **Editar**:
  - herramientas en grupos;
  - elegir Línea la activa y cambia el botón del grupo, y el botón la repite;
  - el atajo P se refleja en el grupo.
- **Selección**: Editar, Copiar, Eliminar y ⋯. «Duplicar» desde el ⋯ funciona.
- **Menú de la pieza**: empieza por Atril, Practicar y Editar; «▶ Practicar» abre la pieza con la práctica.
- **⋯ → Preparar para IA** abre su ventana.
- **Ajustes**: «Directamente para editar» funciona.
- **Tablet** (emulada): la barra de herramientas va abajo.
- Siguen pasando todas las pruebas anteriores, adaptadas a los botones nuevos: 36 de la fase 6, 13 de la fase 7 y 21 de la fase 8. **90 en total**, sin errores en la consola.

**Arreglado también**: las miniaturas de «Sacar canción» ya no salen deformadas. Van en una caja fija que respeta la proporción de la página.
