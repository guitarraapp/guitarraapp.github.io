# Partituras 11.8 · Fase 5 (tempo guardado, seguridad y puente de Drive): cómo probarla

## Cómo instalarla
1. En GitHub, entra en `editorpartituras` y pulsa **⋯ → Delete directory → Commit changes**.
2. Descomprime el zip y sube la carpeta **`editorpartituras`** entera (**Add file → Upload files → Commit changes**).
3. Espera 1 o 2 minutos y abre `https://guitarraapp.github.io/editorpartituras/js/util.js`. En la segunda línea debe poner **11.8.0-f5b**.
4. Abre la app y pulsa **Actualizar** (o Más → Ajustes → Forzar actualización).

## Antes de Drive: actualizar el puente (una sola vez)
Sigue `PUENTE_VERSION_2.md`:
- pega el código nuevo en el proyecto del puente que ya tienes;
- Implementar → Gestionar implementaciones → Editar → **Nueva versión**.

La dirección y la clave no cambian, y tus otras apps siguen igual.

---

## 1. El tempo se queda guardado
1. Abre una pieza con compases, pulsa **▶ Práctica** y pon un tempo, por ejemplo 70.
2. Vuelve a la biblioteca. En la tarjeta de la pieza pone **♩ 70**.
3. Cierra la app, ábrela y entra en la práctica de esa pieza: sigue en 70.

## 2. Tempo de la obra
1. Abre una pieza cuyo PDF diga el tempo («♩ = 90», «Tempo 90», «90 bpm»…), o pega un texto con eso en la hoja.
2. La primera vez que abres la práctica, la app lo busca. Si lo encuentra, avisa «Tempo de la obra: ♩ = 90» y, si aún no habías elegido tempo, practicas a 90.
3. Baja a 60. Junto al tempo verás **67 %** y el botón **obra ♩=90** para volver a 90.
4. En **Opciones**: «Tempo de la obra» para escribirlo y **Buscar en la partitura**. También en **⋯ → Título, etiquetas y tempo**.
5. Con un «desde aquí ♩ = 120» a mitad de pieza y practicando a 60 una obra de 90, al llegar al cambio el panel marca **♩=80**.

Muchos PDF dibujan la ♩ con una fuente musical que no se lee como texto. Si no lo encuentra, escríbelo una vez.

## 3. Conectar con Drive
1. Más → Copias → **☁️ Copia en Drive → Conectar con Drive**.
2. Pega la dirección `/exec` y la clave del puente (las mismas que en tus otras apps) → **Probar y guardar**.
3. Debe decir «Conectado ✓ Apps/Backups/editorpartituras».
4. Prueba también con una letra cambiada en la clave: «La clave del puente no coincide…».

## 4. Copia general
1. Pulsa **Subir copia general ahora**.
   - La primera vez sube también cada PDF original y tarda más.
   - La segunda solo sube la copia: unos KB, salvo imágenes pegadas.
2. En Drive verás `Apps/Backups/editorpartituras/general/` y `originales/`.
3. **Copia automática al abrir la app**: «una vez al día como mucho, si hay cambios» (por defecto), semanal o manual.
4. **Conservar las últimas**: 5 por defecto. Al pasar de ahí, las antiguas van a la papelera de Drive, y los PDF originales que ya no usa ninguna también.
5. El aviso de copia al entrar tiene ahora el botón **☁️ Subir a Drive**.

## 5. Piezas y PDF
1. En la biblioteca, menú **⋯** de una pieza → **☁️ Guardar pieza en Drive**. Va a `piezas/`; si la guardas otra vez, se sustituye.
2. **⋯ → ☁️ Exportar PDF a Drive**, o **Exportar PDF** en el editor → «A Drive». En `pdf/` aparece *Título.pdf*: ábrelo desde Drive.

## 6. Cargar desde Drive (por ejemplo en la tablet)
1. En el otro equipo: Más → Copias → **Cargar desde Drive (equipo nuevo)** → dirección y clave.
2. Verás las **copias generales** y las **piezas**, con fecha y tamaño.
3. **Cargar una copia general**:
   - la app trae los PDF originales que falten y lo comprueba todo antes de escribir;
   - te muestra cuántas piezas son nuevas y cuántas se sustituyen;
   - si ya tenías piezas, primero descarga una copia previa.
4. **Cargar una pieza**: si ya la tienes, eliges sustituir o añadir como copia.
5. Al terminar, la app ofrece guardar la conexión en ese equipo.
6. 🗑 manda una copia a la papelera de Drive, de donde se recupera unos 30 días.

## 7. Pruebas con Google real (solo tú puedes hacerlas)
1. Una copia general con un PDF grande (más de 10 MB): se sube en trozos de 3 MB.
2. Modo avión a mitad de subida: error claro, la app intacta, y al reintentar funciona.
3. Tras actualizar el puente, haz una copia en otra app tuya (por ejemplo Devoluciones) para confirmar que sigue bien.
4. Comprueba que el PDF de `pdf/` se abre en Drive.

---

## Revisión automática hecha (en Chrome, con Apps Script y Drive simulados)
- Tempo: guardado, visible en la biblioteca, encontrado en el PDF y escalado en los cambios.
- Puente v2 compatible con tus otras apps: mismas respuestas que la v1 original.
- Todo el recorrido de Drive de los apartados 3 a 6. La copia automática al abrir solo se hace una vez al día y solo con cambios.
- En `pt_pte_db` no aparecen ni la dirección ni la clave en claro, y la clave del dispositivo no se puede extraer. localStorage está vacío.
- Cabeceras de seguridad activas y la conexión con Google funciona con ellas. Sin errores en la consola.
- La copia local `.ptbak` sigue igual que antes.
