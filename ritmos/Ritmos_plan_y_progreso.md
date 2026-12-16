# Ritmos · Plan y progreso

Súbeme este archivo junto con la app cada vez que sigamos.

- **Versión actual:** 3.1.0 · 16/12/2026 (3.0.0, las 3 fases, el 2/12/2026)
- **Dónde vive:** `guitarraapp.github.io/ritmos/` (app instalable).
- **Qué es:** practicar la lectura de ritmos. La app genera ritmos al azar con las figuras que elijas, los escribe bien, los toca con metrónomo y un cursor, y te deja tocarlos, cantarlos o palmearlos a la vez. Sustituye a rhythmrandomizer.com.

## 1. Decisiones acordadas

- **Primero compases simples** (2/4, 3/4, 4/4) para aprender las figuras combinadas: puntillos, ligaduras, síncopas y tresillos. Los compuestos (6/8, 9/8, 12/8) ya funcionan con 3 niveles y se ampliarán más adelante.
- **Partitura en una línea o en pentagrama**, con un interruptor.
- **Tres fases:**
  1. **Leer y escuchar** (hecha).
  2. **Practicar:** tocar tú, dictado, uno nuevo cada vez, subida de tempo, comprobación con la pantalla o el pedal, favoritos y registro.
  3. **Micrófono y puente de Drive.**
- **Estándares:**
  - Datos solo en IndexedDB (`ritmosDB`). Nada en localStorage.
  - Cachés con prefijo `ritmos-`; solo borra las suyas.
  - Sin librerías externas. Sonidos locales en `sonidos/`.
  - Ideas de mejora, aviso de copia (1 mes o 1 cambio, configurable) y versión visible.
- **Puente de Drive (fase 3):** carpeta `Apps/Backups/ritmos`, prefijo `rt`, cabecera `RTENC1`, mismo modelo que Teoría.

## 2. Cómo ha quedado la 1.0

| Parte | Qué hace |
|---|---|
| **Generador por células** | 37 patrones de 1 a 4 pulsos para compases simples y 19 para compuestos. Solo usa los que contienen figuras marcadas, en sitios del compás donde se leen como en los libros, y favorece las figuras que aún no han salido. Ya salen la negra con puntillo, el tresillo de negras y las síncopas, que en la primera versión nunca aparecían. Si con lo marcado no se puede llenar un compás (p. ej. solo blancas en 3/4), avisa y pone negras. |
| **Niveles** | Simples: 1 negras y blancas · 2 corcheas · 3 puntillos y ligaduras · 4 semicorcheas · 5 síncopas · 6 tresillos. Compuestos: 1 negras y corcheas · 2 con silencios · 3 semicorcheas y ligaduras. Marcar o desmarcar una figura pasa a «a tu gusto». |
| **Figuras que se pueden marcar** | Redonda, blanca, blanca con puntillo, negra, negra con puntillo, corchea, corchea con puntillo y semicorchea. Los silencios de cada una. Ligaduras, síncopas, tresillo de corcheas y tresillo de negras. Cada botón lleva su figura dibujada. |
| **Partitura** | Dibujo propio en SVG: cabezas, plicas, corcheas agrupadas por pulso, ganchos, barras parciales (corchea con puntillo + semicorchea), puntillos, silencios, ligaduras, tresillos (número o corchete), compás, barras y doble barra final. Los compases se reparten en líneas según el ancho (más por línea en el ordenador). Tres tamaños. |
| **Cómo se cuenta** | Debajo de cada figura: 1 y 2 y · 1 i y a · tresillos 1 si llo · en compuestos 1 y a. Entre paréntesis lo que no suena (silencios y notas ligadas). |
| **Sonido** | Muestras reales: clic y campana de metrónomo, taco de madera, claves, palmas, aro y guitarra de nailon (Si, 2ª cuerda). Volumen del ritmo y del metrónomo por separado. Todo se programa en el reloj del audio, así que el tiempo es exacto. |
| **Reproducción** | 0, 1 o 2 compases de entrada (números grandes en la partitura). Metrónomo y sonido del ritmo por separado: quita el sonido del ritmo y tócalo tú. Repetir sin parar. El cambio de tempo se aplica en la siguiente vuelta. Cursor pastel que avanza y resalta la figura y su sílaba. La pantalla no se apaga mientras suena; al salir de la app, se para. |
| **Teclado y pedal** | Espacio o Intro: tocar / parar. → o AvPág: ritmo nuevo (si estaba sonando, sigue con el nuevo). ← o RePág: empezar otra vez. En «Tocar tú», mientras suena, cualquier tecla o el pedal es un toque y Esc para. |
| **Preajustes** | Guardan compás, compases, tempo y figuras. Se cargan con un toque. |
| **Ajustes** | Sonidos con ▶ para probarlos, volúmenes, tamaño de la partitura, tema, copia de seguridad, Ideas de mejora y aviso sobre el borrado de datos del navegador. |
| **Al volver** | Recuerda tus ajustes y el último ritmo generado. |

## 2b. Cambios y fase 2 (2.0)

| Parte | Cómo ha quedado |
|---|---|
| **Pantalla principal más sencilla** | Arriba, los modos **Escuchar · Tocar tú · Dictado**. Debajo, una línea con el ejercicio («4/4 · 8 compases · nivel 4») que abre el panel **Ejercicio**, y el botón 🎛 que abre **Sonido, repetición y partitura**. Luego la partitura. Abajo, una **barra fija** con 🎲 nuevo, ▶ Tocar y el tempo − 70 +. Arriba a la derecha, ☆ para guardar el ritmo en favoritos y ☰ para el menú (Favoritos, Historial, Ajustes e Ideas). |
| **Panel Ejercicio** | Compás, compases (**2, 4 u 8**), nivel, figuras, silencios, combinaciones y preajustes. Los cambios se ven al momento detrás del panel. |
| **Panel Sonido, repetición y partitura** | Metrónomo; sonar el ritmo (en «Tocar tú»: oírlo o no mientras tocas, y sonido al tocar); compases de entrada; al terminar: parar, repetir o **uno nuevo cada vez**; **subir el tempo poco a poco** (+2/3/5/10 cada 1-5 vueltas hasta un tope); una línea o pentagrama; cómo se cuenta; tamaño. |
| **8 compases en tamaño pequeño** | En el móvil caben los 8 compases en pantalla, en 4 líneas de 2 compases para que se lean bien (en el ordenador, 4 por línea). Las líneas se reparten por igual. |
| **Tocar tú** | Al pulsar ▶, la barra de abajo se convierte en un botón grande **TOCA AQUÍ**. También sirve cualquier tecla o el pedal; Esc para. Al acabar cada vuelta, cada nota se colorea: **verde** a tiempo (±45 ms), **naranja** casi (±100 ms), **rojo** fallada. Debajo: porcentaje, media de las vueltas, toques de más y si tiendes a ir adelantado o retrasado. La hora de cada toque se pasa al reloj del audio (tiene en cuenta el retraso del altavoz). |
| **Calibrar** (Ajustes) | Tocas a la vez que 12 clics y la app descuenta tu retraso (o el de los auriculares Bluetooth) al puntuar. |
| **Dictado** | La partitura queda tapada; suena el ritmo (siempre con sonido); «👁 Ver solución» la descubre. Cada ritmo nuevo se vuelve a tapar. |
| **Favoritos** | ☆ guarda el ritmo exacto que estás viendo, con su tempo. En ☰ › Favoritos: practicar, renombrar y borrar. |
| **Historial** | Cada vez que tocas al menos una vuelta se anota: fecha, modo, compás, nivel, tempo (y si subió), duración y acierto. Arriba: minutos de hoy, de 7 días y acierto medio de 30 días. |
| **Copia de seguridad** | Lleva preajustes, favoritos, historial, ideas y ajustes. El historial no cuenta como cambio para el aviso, si no te la pediría cada día. Los favoritos se comprueban compás a compás al restaurar. Las copias de la 1.0 se restauran y se convierten. |

## 2c. Fase 3 (3.0): micrófono y Drive

| Parte | Cómo ha quedado |
|---|---|
| **Tocar con la guitarra** | En «Tocar tú» eliges **Pantalla o pedal** o **🎤 Micrófono**. Con micrófono, la barra de abajo muestra «Escuchando» y un medidor que se ilumina con cada golpe. La puntuación es la misma (verde, naranja, rojo, porcentaje y tendencia). El micrófono solo se abre mientras suena y se cierra al parar. |
| **Detector de golpes** | Archivo aparte (`onset.js`) que corre en el hilo de audio, bloque a bloque (unos 3 ms). Busca subidas bruscas de energía por encima del umbral y del ruido de fondo, con 60 ms de pausa entre golpes para no contar dos veces el mismo. Funciona con cuerdas pulsadas, rasgueos y palmas. Cantar, o notas ligadas sin ataque, se detecta peor. |
| **Calibrar el micrófono** (Ajustes) | **Con altavoz:** la app toca 10 clics y el micrófono los oye; mide sola el retraso de ida y vuelta y lo fuerte que llega el eco. **Con auriculares:** tocas una cuerda a la vez que cada clic. Si no está calibrado, lo pide al pulsar ▶. |
| **Eco del metrónomo** | Con altavoz, el micrófono también oye el metrónomo. La app ignora lo que llega justo cuando debería llegar un eco, salvo que suene claramente más fuerte (tu golpe). Aun así, **con auriculares con cable va mejor**: los Bluetooth añaden mucho retraso y lo varían. |
| **Sensibilidad y prueba** | Barra de sensibilidad. «Probar» cuenta los golpes que detecta: si cuenta de más, bájala; si no cuenta, súbela. |
| **Puente de Drive** | El mismo bloque que en Teoría y tus otras apps. Carpeta `Apps/Backups/ritmos`, prefijo `rt`, cabecera `RTENC1`. La conexión se guarda cifrada en IndexedDB (`rt_pte_db`), con clave del dispositivo no extraíble. En Ajustes: conectar, subir, ver copias y restaurar, conservar las últimas N, probar, cambiar datos, huella, desconectar y descargar una copia cifrada. Al entrar, el aviso de copia ofrece «☁️ Subir a Drive». «Restaurar una copia» abre `.json` y `.gdc` y descarga antes una copia previa. CSP: solo conecta con la propia app y con Google. |

## 2d. Arreglos de la 3.1 (16/12/2026)

| Qué pedías | Qué pasaba | Cómo ha quedado |
|---|---|---|
| **Cursor que salta y distrae** | Las figuras se dibujaban con un espacio «a ojo» (una blanca no ocupaba el doble que una negra) y la línea del cursor se aceleraba o frenaba entre figuras y saltaba en la barra de compás. | **Partitura proporcional**: cada pulso ocupa el mismo ancho y cada figura empieza donde le toca en el tiempo. Cada barra de compás deja un hueco fijo pequeño, con las últimas figuras y las primeras del siguiente pegadas a ella. **Dos cursores** a elegir en el panel 🎛 › Cursor: **Franja por pulsos** (por defecto: franja pastel del ancho de un pulso, un tercio del compás en 3/4, la mitad en 2/4, que salta con cada clic) y **Línea continua** (avanza a velocidad constante, sin saltos dentro de la línea; la última figura del compás absorbe el hueco de la barra). |
| **Figuras que no suman lo que cabe en el compás** | Revisado a fondo: **no había ningún compás mal**. Comprobados 64.800 compases del generador (todos los niveles y compases) y 34.560 compases dibujados en cuatro tamaños de pantalla: todos suman exacto, todas las figuras se dibujan, ninguna se pisa y ninguna pasa de la barra. El problema era el dibujo: con el espacio «a ojo», tras una blanca o un silencio quedaba un hueco grande que parecía tiempo libre, y las corcheas se veían más separadas o más juntas de lo que duraban. | Con la partitura proporcional, el hueco que deja cada figura o silencio es exactamente lo que dura. |
| **Toques que suenan muy tarde** | El «sonido al tocar» se produce cuando tocas, y con auriculares **Bluetooth** el sonido tarda 150-300 ms en llegar al oído: siempre suena tarde, y la calibración no puede adelantarlo (solo corrige la puntuación). Además, sin calibrar, un retraso constante hacía que casi todas las notas salieran «falladas», más cuanto más juntas están las figuras (por eso cambiaba tanto según el ejercicio). | «Sonido al tocar» **desactivado por defecto** (y apagado una vez en los móviles que ya lo tenían), con aviso al activarlo. Al calibrar, si sale más de 70 ms, avisa de que es el Bluetooth y lo apaga. Si en una vuelta todos tus toques llegan igual de tarde (o de pronto), la app lo dice y ofrece un botón **«Descontar X ms a partir de ahora»**. El **cursor** va ahora con lo que **oyes** (reloj de salida del audio + el retraso calibrado). Calibración más tolerante (hasta 370 ms). |
| **Manual** | No iba dentro de la app. | `manual.pdf` en la carpeta de la app, en ☰ › 📖 Manual de uso (funciona sin conexión). |

**Pruebas de la 3.1** (navegador automático, todas bien):
- Generador: 64.800 compases, todos suman exacto.
- Partitura: 34.560 compases dibujados (móvil normal y pequeño, ordenador normal y grande): todas las figuras dibujadas, ninguna se pisa, ningún gancho toca la nota siguiente, nada pasa de la barra.
- Cursor: línea sin retrocesos ni saltos dentro de cada línea en 4/4, 3/4 y 6/8; franja del ancho de un pulso.
- Tocar tú: toques exactos = 100 %; con 120 ms de retraso constante lo detecta, el botón deja la calibración en 120 ms y los mismos toques pasan a 100 %.
- Sonido al tocar apagado por defecto. Sin errores.

**Prueba en tu móvil (3.1):**
1. Nivel 3 en 4/4 con «Escuchar»: mira la franja por pulsos; luego 🎛 › Cursor › Línea continua.
2. Con los auriculares Bluetooth: Ajustes › Calibrar. Luego «Tocar tú» nivel 1 a 60.
3. Si alguna vez ves un compás que no te cuadra, hazle una captura y pásamela.

## 3. Pruebas hechas (1.0)

- **Generador:**
  - 5.400 ejercicios: cada compás suma exacto; nunca un compás entero en silencio; solo salen figuras marcadas; ninguna figura cruza la mitad del 4/4 salvo las de siempre (redonda, blanca con puntillo, síncopa negra-blanca); las ligaduras siempre van a una nota.
  - Con 8 compases del nivel 6 salen todas las figuras marcadas en el 97 % de los ejercicios.
- **Sonido** (registrando cada golpe):
  - Metrónomo exacto al milisegundo y acento en el 1 de cada compás y de la entrada.
  - El ritmo suena en su sitio y la nota ligada no suena.
  - Se para al acabar; repite sin parar; el tempo nuevo entra en la vuelta siguiente; Espacio y → funcionan.
- **Datos:**
  - Preajuste guardar / cargar; ideas añadir / marcar / editar; tras recargar sigue todo.
  - Propone copia al entrar; la copia se descarga y pone el contador a cero.
  - Rechaza una copia de otra app; antes de restaurar descarga lo actual; limpia datos desconocidos.
- **Almacenamiento:** solo la base `ritmosDB` y la caché `ritmos-v1-0`; localStorage vacío. Sin errores.

**Prueba en tu móvil:**
1. Instálala y pulsa ▶ Tocar en el nivel 1: comprueba que el sonido va a tiempo con el cursor.
2. Quita «Sonar el ritmo» y tócalo tú con el metrónomo.
3. En Ajustes, prueba los sonidos (▶) y elige los que más te gusten.
4. Pon Pentagrama y mira si se ve la clave de sol. Si sale un cuadradito, dímelo y la dibujo a mano.
5. Prueba el pedal: Espacio o Intro para tocar, → para uno nuevo.

**Pruebas de la 2.0** (navegador automático, todas bien):
- **Preajustes:** se guardan y se cargan desde el panel.
- **Pantalla:** 8 compases del nivel 4 caben en pantalla en tamaño pequeño, en 4 líneas.
- **Tocar tú:**
  - Con toques programados (uno +70 ms, uno sin tocar y uno de más): verde, verde, naranja, verde, rojo… y el resumen con «1 toque de más».
  - Se para al acabar y se anota la sesión.
  - Teclas y pedal cuentan como toques; Esc para.
- **Dictado:** tapa la partitura, «Ver solución» la descubre y un ritmo nuevo se vuelve a tapar.
- **Repetición:** «uno nuevo cada vez» cambia el ritmo en pantalla; la subida de tempo funciona.
- **Favoritos:** devuelven exactamente el mismo ritmo.
- **Copia:** lleva favoritos e historial; rechaza un favorito manipulado; una copia de la 1.0 se convierte.
- **Almacenamiento:** solo `ritmosDB` (versión 2). Sin errores.

**Prueba en tu móvil (2.0):**
1. Ajustes › **Calibrar**, con el altavoz o los auriculares que uses normalmente.
2. Modo **Tocar tú**, nivel 1, tempo 60, «Repetir»: toca con el dedo y luego con el pedal.
3. **Dictado** con 2 compases del nivel 2.
4. Panel 🎛: «Uno nuevo cada vez» y «Subir el tempo» (+5 cada 2 vueltas hasta 100).

**Pruebas de la 3.0** (todas bien):
- **Micrófono simulado**, que reproduce golpes de guitarra cada 0,5 s:
  - Detecta 10 golpes en 5 s, con intervalos de 0,499 a 0,502 s (±3 ms).
  - Practicando negras a 120 con el retraso calibrado: 8 de 8 a tiempo (100 %).
  - El micrófono se cierra al parar.
  - Calibración automática con golpes a 90: guarda retraso y nivel de eco.
- **Filtro de eco:** ignora el eco débil de un clic; cuenta un golpe fuerte sobre un clic y uno suave fuera de los clics.
- **Puente de Drive** (simulado con el mismo protocolo que tu Apps Script), 20 comprobaciones:
  - Nada en claro, en ningún sitio; clave del dispositivo no extraíble.
  - Subir (`RTENC1`, contenido ilegible); restaurar en el mismo móvil.
  - Clave errónea rechazada; copia cifrada descargable.
  - Móvil nuevo: contraseña errónea no toca nada; la buena lo restaura todo.
  - Desconectar borra el registro; todo va a la carpeta `ritmos`; sin violaciones de CSP.
- **Regresión:** generador, sonido y fase 2, todo igual que antes.

**Prueba en tu móvil (3.0):**
1. Ajustes › Calibrar el micrófono: «Uso el altavoz», en silencio.
2. «Probar»: pulsa una cuerda varias veces y ajusta la sensibilidad hasta que cuente bien.
3. «Tocar tú» › 🎤 Micrófono, nivel 1 a tempo 60. Luego con auriculares con cable (vuelve a calibrar, «Uso auriculares»).
4. Conecta Drive con la dirección y clave de tu puente y tu contraseña de copias, y sube una copia: debe aparecer `Apps/Backups/ritmos`.

## 4. Pendiente

- Las tres fases acordadas están hechas. A partir de aquí, lo que apuntes en Ideas de mejora.
- **Más adelante:** más células para compases compuestos y otros compases (5/4, 7/8…), y tresillos de semicorcheas.

## 5. Parámetros que no cambian

| Qué | Valor |
|---|---|
| Base de datos | `ritmosDB` versión 2 (almacenes `kv`, `ideas`, `fav` = favoritos, `log` = historial) |
| Caché | prefijo `ritmos-` (`ritmos-v3-1`) |
| Copia | JSON con `app: "ritmos"`, `v: 2`: ajustes, preajustes, favoritos, historial e ideas (acepta las de la 1.0) |
| Claves de figuras | `w h h. q q. e e. s rw rh rq rq. re rs lig sinc t3e t3q` (no cambian: las usan los preajustes y las copias) |
| Puente de Drive | `Apps/Backups/ritmos` · prefijo `rt` · base `rt_pte_db` (clave del dispositivo `dev` y conexión cifrada `rt_pte`) · cabecera `RTENC1` · copias `ritmos_v<versión>_completa_cifrada_<fecha>.gdc` |
| Micrófono | `onset.js` (AudioWorklet); ajustes `micSens`, `micLat`, `micEcho` |
| Sonidos | `sonidos/ritmos.wav` + `ritmos.json`, de MuseScore_General (MIT) |
| Ajustes nuevos (3.1) | `cur` = `pulso` o `linea`; marca `mig31` (apagar una vez el sonido al tocar) |
| Manual | `manual.pdf` (en la carpeta de la app) |

## 6. Prefijos usados en tus apps (para no repetirlos)

Añadido con esta app: **`rt`** · carpeta **`ritmos`** · cabecera **`RTENC1`** · cachés **`ritmos-`**. Súmalo a la lista del MD «Seguridad solo para el puente».
