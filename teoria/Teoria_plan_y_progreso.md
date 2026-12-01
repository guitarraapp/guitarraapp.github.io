# Teoría de guitarra · Plan y progreso

Súbeme este archivo junto con la carpeta de la app cada vez que sigamos. Así no hay que explicarlo todo otra vez.

- **Versión actual:** 5.0.0 (fases 1 a 5, la última acordada) · 1/12/2026
- **Dónde vive:** `guitarraapp.github.io/teoria/` (sustituye a `diccionario-acordes.html`).
- **Qué es:** una app de **consulta y referencia** de teoría de guitarra y de música. No es de entrenamiento.

## 1. Decisiones acordadas

- **Notas en español** (Do, Re, Mi; acordes como Lam7 o Fa♯dim), con un botón arriba para pasar a inglés (A, Am7).
- **Diagramas de acordes y de posiciones en vertical**; **mástil completo en horizontal**, con la 1ª cuerda arriba como en las tablaturas.
- **Sistema de posiciones: CAGED, 5 posiciones.**
  - La posición 1 es la de la forma de E (fundamental en la 6ª cuerda); las demás siguen mástil arriba: **1 E · 2 D · 3 C · 4 A · 5 G** (en menor: Em, Dm, Cm, Am, Gm).
  - Coincide con las 5 cajas de pentatónica más extendidas: la caja 1 de La menor es la del traste 5.
  - Desde la 4.0 se puede elegir **3 notas por cuerda** (7 posiciones) para las escalas de 7 notas, en el Mástil o en Ajustes. La posición N empieza en la 6ª cuerda con el grado N de la escala. Las pentatónicas y el blues van siempre en sus 5 cajas.
- **Datos solo en IndexedDB** (base `teoriaDB`). La app no usa localStorage para nada, tampoco el puente de Drive (ver apartado 2).
- **Sonido:** guitarra de nailon real, copiada de tu carpeta «sonidos» a `teoria/sonidos/`. Tu carpeta «sonidos» y el editor de partituras no se tocan.
- **Marcadores en lugar de favoritos y recientes** (2.0). El icono de marcador está arriba en cualquier página y la guarda tal como la ves: tónica, escala, posición, tonalidad, el acorde marcado en «¿Qué acorde es?»… En Inicio salen todos, sin límite: el último arriba, con ↑ ↓ para ordenarlos y ✕ para quitarlos.
- **Pestañas** (2.0): Inicio · Acordes · Mástil · Armonía · Teoría. **Ajustes** pasa al ⚙ de arriba a la derecha.
- **Volver atrás** (3.0): cambiar de tónica, escala, posición o tipo dentro de una página no cuenta como página nueva. La flecha ← y el «atrás» del móvil vuelven a la página anterior de verdad; si se ha entrado por un marcador, ← lleva a la sección madre (por ejemplo, de un acorde a la lista de acordes).
- Como en todas tus apps: página de **Ideas de mejora** desde Ajustes y **aviso de copia** al entrar (1 mes o 1 cambio, configurables).

## 2. Seguridad de los datos

- La app solo usa **sus** datos: la base `teoriaDB` y las cachés con prefijo `teoria-`. No tiene ninguna opción de «borrar todo».
- El service worker solo atiende archivos de la carpeta `/teoria/` y solo borra **sus** cachés antiguas.
- **Lo que no depende de la app:** el navegador guarda juntos los datos de todas las apps de `guitarraapp.github.io`.
  - «Borrar datos de sitios» para github.io los borra todos a la vez.
  - Al desinstalar una app en un ordenador, la casilla «Borrar también los datos de Chrome» hace lo mismo.

  Hay un aviso en Ajustes. Para estar tranquilo, haz copias de seguridad (desde la 5.0, también a Drive).

### Puente de Drive (5.0) · modelo «Seguridad solo para el puente»
- Sin contraseña maestra, sin bloqueo y sin cifrar IndexedDB: tus marcadores, ideas y progreso no son datos sensibles.
- La **dirección del puente, la clave del puente y la contraseña de copias** se guardan **cifradas** (AES-GCM) con una clave del dispositivo **no extraíble**: ni la propia app puede leer sus bytes, solo usarla. Ninguna de las tres aparece nunca en claro: ni en IndexedDB, ni en localStorage, ni en la red, ni en las copias.
- **Diferencia con tus otras apps:** allí el registro cifrado de la conexión va en localStorage (`<prefijo>_pte`). Aquí, como la app no usa localStorage, va en la misma base IndexedDB que la clave del dispositivo: `tg_pte_db`, almacén `k`, clave `tg_pte`. El cifrado es el mismo.
- Las copias salen cifradas en el móvil (formato `.gdc`, cabecera `TGENC1`, PBKDF2-SHA256 de 250 000 iteraciones, AES-GCM, trozos de 4 MiB con marca de final `GD-FIN`) y suben en partes de 3 MiB con peticiones firmadas con HMAC. La clave del puente nunca viaja.
- La huella (opcional) o la contraseña de copias solo se piden para **ver o cambiar la conexión, borrar copias de Drive y desconectar**. Nunca al entrar ni al subir.
- Restaurar (de Drive o de un archivo): primero lee y valida la copia entera; antes de sustituir nada descarga una copia previa de lo que hay. Si algo falla, no se toca nada.
- CSP en la página: solo puede conectar con la propia app y con Google (`script.google.com` y `*.googleusercontent.com`). Sin librerías externas.

## 3. Hecho

### Fase 1 (1.0)
| Parte | Cómo ha quedado |
|---|---|
| **Inicio** | Buscador que entiende «Lam7», «sol menor», «Fa#m7b5», «pentatónica de La», «caja 2», «escala mayor de Sol posición 3», «mixolidia de Re», «CAGED», «intervalos»… Con Intro va al primer resultado. |
| **Acordes** | 20 tipos con fórmula, notas bien escritas, descripción y otras formas de escribirlos. Diagramas verticales con intervalo o nota, nota de cada cuerda, dedos sugeridos y ▶. Mayor y menor con sus 5 formas CAGED. |
| **Mástil** | Acorde mayor o menor (formas CAGED y arpegio), escala mayor, menor natural, pentatónicas, blues, menor armónica y melódica, y los modos. |
| **Posiciones** | Las 5 posiciones como franjas sobre el mástil. La elegida se ve resaltada y en vertical «de libro», con: el acorde de su forma marcado; la posición equivalente de su relativa; la pentatónica en la misma posición; ▶. |
| **Teoría** | Intervalos, las notas en el mástil y las octavas, cómo se forma un acorde, CAGED, posiciones y cajas, relativos, cifrado. |
| **Ajustes** | Do Re Mi o C D E; intervalos o notas; 12, 15 o 19 trastes; tema; copia de seguridad; Ideas. |

### Corregido en la 2.0
- En Teoría (Intervalos, Las notas en el mástil y El sistema CAGED), los botones de tónica no cambiaban nada: todos apuntaban a la misma dirección. Ahora la tónica va en la dirección de la ficha (`#teoria/intervalos/7` = Intervalos desde Sol). Revisadas todas las demás filas de tónicas: el fallo solo estaba en esas tres.
- «Recientes» quitado y sustituido por los marcadores.

### Fase 2 · Armonía (2.0)
| Parte | Cómo ha quedado |
|---|---|
| **Tonalidades** | Las 24 tonalidades (mayor y menor) con armadura, relativa y escala. |
| **Acordes de la tonalidad** | Los 7 acordes en tríadas o cuatríadas, con grado (I ii iii…), notas, función (T, S, D) y ▶. Enlace a la ficha de cada acorde y «Cómo se tocan» con sus diagramas. En menor, aviso del V mayor (V7) de la menor armónica. |
| **Progresiones** | En mayor: I-IV-V-I, I-V-vi-IV, I-vi-IV-V, ii-V-I, Canon de Pachelbel y blues de 12 compases. En menor: cadencia andaluza, i-iv-V7-i, i-VI-III-VII, i-VII-VI-VII y ii°-V7-i. Todas escritas en la tonalidad elegida, con ▶ para oírlas seguidas. |
| **Círculo de quintas** | Interactivo, con relativas dentro, número de alteraciones, y la tonalidad y sus vecinas resaltadas. Se toca para cambiar de tonalidad. |
| **Cejilla y transporte** | Escribes los acordes (en español o inglés, con bajo tipo Re/Fa#). Dos usos: **«Toco con cejilla → ¿qué suena?»**; y **«Suena así → ¿dónde pongo la cejilla?»**, con transporte por semitonos y, para cada cejilla del 0 al 9, las formas a tocar y cuántas son al aire, con las mejores en verde. El texto se guarda. |
| **¿Qué acorde es este?** | Marcas en el diagrama dónde pisas cada cuerda (y al aire o no se toca, arriba). Dice el nombre más probable y otras formas de llamarlo (con bajo distinto o sin la 5ª), con su fórmula, notas, ▶ y enlace a la ficha. El acorde marcado queda en la dirección, así que se puede guardar con un marcador. |
| **Teoría nueva** | «Tonalidad, grados y funciones» (con cadencias) y «El círculo de quintas». |
| **Buscador** | Entiende también «acordes de La menor», «tonalidad de Re», «cejilla», «qué acorde es», «círculo de quintas», «andaluza»… |

### Corregido en la 3.0
- **Volver atrás no iba donde debía:** cada cambio de tónica o de posición contaba como página nueva y había que pulsar «atrás» muchas veces. Ahora solo cuentan los cambios de página.
- **Doble enlace para volver** en las fichas de Teoría (la flecha de arriba y «← Teoría» en el texto): quitado el del texto.

### Fase 3 · Lectura, ritmo y notación (3.0)
| Ficha | Qué tiene |
|---|---|
| **El pentagrama de la guitarra** | Clave de sol con 8, líneas y espacios, las cuerdas al aire escritas, voces con plica arriba o abajo. Incluye **«¿Dónde está esta nota?»**: tocas una línea o un espacio (con ♭/♯ y ▲▼) y te dice qué nota es, cuántas líneas adicionales lleva, si es una cuerda al aire y en qué cuerdas y trastes se toca, con el mástil y ▶. |
| **Figuras, silencios, puntillo y tresillo** | Redonda a fusa con su silencio, su valor y ▶ (un compás de cada). Ejemplos con sonido de puntillo, ligadura de prolongación y tresillo. |
| **Compases y cómo contar** | 2/4, 3/4, 4/4, 2/2, 6/8 y 12/8 con pentagrama, cuenta y ▶ (el 1 suena más fuerte). Simples y compuestos, cómo contar corcheas y semicorcheas, anacrusa, síncopa y contratiempo. |
| **Repeticiones y saltos** | Barras de repetición, casillas, D.C., D.S., Fine y Coda, con ejemplos del orden de lectura. |
| **Dinámica, tempo y expresión** | pp a ff, crescendo…; términos de velocidad con su BPM aproximado y ▶ para oír cada velocidad; rit., a tempo, rubato, calderón, staccato… |
| **Notación de la guitarra clásica** | p-i-m-a, dedos 1-4, cuerdas en círculo, posiciones romanas, cejillas (CII, ½CV), ligados, glissando, armónicos, dos voces, rasgueo, pizz., tambora, pont./tasto, trémolo, apoyando y tirando. |
| **Cómo leer una tablatura** | Ejemplo dibujado y tabla de símbolos (h, p, slide, bend, vibrato, PM, armónicos…). |
| **Glosario** | 61 términos con buscador y enlace a su ficha. El buscador de Inicio también los encuentra. |

Además, la lista de Teoría está ordenada por apartados (Fundamentos, La guitarra, Armonía, Lectura y ritmo, Notación de guitarra, Consulta). En Inicio hay dos accesos nuevos: «¿Dónde está esta nota?» y «Glosario».

### Fase 4 (4.0)
| Parte | Cómo ha quedado |
|---|---|
| **3 notas por cuerda** | 7 posiciones calculadas para las 9 escalas de 7 notas (también la locria, que en CAGED no tiene posiciones). Se elige con «CAGED (5) / 3 por cuerda (7)» en el Mástil o en Ajustes; la elección queda guardada y en la dirección de la ficha (los marcadores la recuerdan). Cada posición muestra su dibujo vertical, el acorde de la tónica con borde y el enlace a la misma posición de la relativa (mayor ↔ menor) o de la escala mayor de la que sale el modo. |
| **Inversiones** | En la ficha de cada tríada y cuatríada: estado fundamental, 1ª, 2ª y 3ª inversión, con su nombre con barra (Do/Mi). Las tríadas, en los cuatro grupos de 3 cuerdas; las cuatríadas, en formas drop 2 en tres grupos de 4 cuerdas. Ficha nueva en Teoría: «Inversiones de los acordes». |
| **m9 y maj9** | Ya tienen formas (antes solo fórmula). |
| **Ritmos de guitarra con sonido** | 9 rasgueos (negras, pop y baladas, corcheas, vals, bolero, rumba, reggae, shuffle, 6/8) y 5 arpegios (p-i-m-a, p-i-m-i, p-i-m-a-m-i, tresillos estilo Romance, fingerpicking con bajo alterno). Cada uno con explicación, cuadrícula de golpes con la cuenta, sonido sobre Do – Lam – Fa – Sol, cursor que marca cada golpe y el acorde que suena, velocidad ajustable y «Repetir sin parar». Se para solo al salir de la página. |

### Fase 5 (5.0) · la última
| Parte | Cómo ha quedado |
|---|---|
| **Primeros pasos** | 5 fichas nuevas, primer apartado de Teoría: **Partes de la guitarra** (dibujo con nombres, cuerdas con ▶, trastes, clásica/acústica/eléctrica), **Cómo afinar** (afinación estándar con ▶, con afinador y con el truco del traste 5, enlace a `/afinador`), **Postura y manos**, **Primeros acordes al aire** (Mim, Lam, Mi, La, Re, Rem, Do, Sol y Fa sin cejilla, con dedos y ▶; parejas de cambios con ▶ y el «dedo guía») y **Tu primer rasgueo** (negras y patrón pop, enlace a `/metronomo`). |
| **Itinerario de estudio** | 40 pasos en un solo recorrido, con tres caminos (Mástil y acordes 17, Lectura y ritmo 13, Armonía 10) y dos niveles (Principiante 21, Intermedio 19). Se ve como «Ruta completa» o por camino. Cada paso: qué se aprende, enlaces a las fichas y acordes, una línea de práctica, anterior/siguiente y **tres estados** (sin ver → visto → dominado). Al abrir un paso se marca como visto; el círculo de la lista cambia el estado con un toque. Barras de progreso por ruta, camino y nivel. |
| **Inicio** | Tarjeta «Continuar el itinerario» (el primer paso sin ver; si no queda ninguno, el primero sin dominar), que se puede ocultar en Ajustes. Accesos nuevos: Itinerario y Primeros acordes. El buscador encuentra las fichas nuevas y los pasos («afinar», «cejuela», «modos», «itinerario»…). |
| **Puente de Drive** | Carpeta `Apps/Backups/teoria`. En Ajustes: conectar, subir, ver copias y restaurar, borrar, cuántas conservar (10 por defecto), probar, cambiar datos, huella y desconectar; también «Descargar copia cifrada». El aviso de copia al entrar ofrece **☁️ Subir a Drive** cuando hay conexión. |
| **Copia de seguridad** | Ahora incluye el progreso (`prog`). «Restaurar una copia» abre `.json` y `.gdc`. Las copias de la 1.0 a la 4.0 se siguen restaurando (sin progreso). |

## 4. Pruebas hechas

1. **Motor:**
   - 420 posiciones de escala correctas.
   - Acordes de cada tonalidad bien escritos (Fa♯ mayor: Sol♯m, La♯m, Mi♯dim).
   - Armaduras de las 24 tonalidades.
   - Lectura de cifrados en español e inglés, con bajo.
   - Transporte (Sol Re Mim Do +2 = La Mi Fa♯m Re).
   - Identificación de acordes conocidos (x32010 Do, x02010 Lam7, 3x0010 Doadd9/Sol…).
2. **App** (Chrome con pantalla de móvil): 21.228 fichas abiertas sin un solo error (4.0). Incluye todas las tónicas, acordes, escalas, posiciones y tonalidades, todas las notas del pentagrama y todos los términos del glosario, en español e inglés y con 12, 15 y 19 trastes.
3. **Marcadores:** poner 5, subir uno, quitar otro, cerrar y abrir: siguen igual. localStorage vacío.
4. Tónicas de Teoría, cejilla en los dos sentidos, «¿Qué acorde es?» tocando trastes y 7 búsquedas nuevas.
5. **Volver atrás:** Teoría › Intervalos con 3 cambios de tónica, y ← vuelve a Teoría; el «atrás» del navegador vuelve a Inicio; en el Mástil, tras cambiar escala y posiciones, atrás vuelve a Inicio; entrando directo a Rem7, ← lleva a Acordes.
6. Ejemplos de ritmo (puntillo, ligadura, tresillo) comprobados: cada compás suma lo que debe.
7. **4.0:**
   - 3 notas por cuerda: 9 escalas × 12 tónicas × 7 posiciones (756) sin huecos, 3 notas en cada cuerda y sin trastes negativos.
   - Sol mayor posición 1 (trastes 3-8) y 2 (5-10) comprobadas a mano.
   - Relativas y modos comprobados (Sol mayor 2 = Mi menor 4; Re dórica 1 = Do mayor 2).
   - Inversiones: todas las tríadas y cuatríadas en las 12 tónicas, con la nota correcta en el bajo, todas las notas del acorde y nada más.
   - Ritmos: suenan, el cursor avanza con el acorde, se paran con ⏹ y al salir.

8. **5.0:**
   - Barrido completo: 22.146 fichas sin errores (incluidas las 5 nuevas, el itinerario en sus 4 vistas y los 40 pasos en cada vista, en tema claro y oscuro y en las dos notaciones). Los 79 enlaces de los pasos llevan a la ficha correcta.
   - Puente de Drive con un puente simulado con el mismo protocolo (firma HMAC comprobada en cada petición), 20 comprobaciones: conectar; ni la dirección, ni la clave ni la contraseña aparecen en claro en IndexedDB ni en localStorage (vacío); clave del dispositivo no extraíble; subir (cabecera `TGENC1`, contenido ilegible); restaurar en el mismo móvil; clave errónea rechazada; copia cifrada descargable; **móvil nuevo**: restaurar desde Drive con contraseña errónea (no toca nada) y con la buena (todo vuelve, y guarda la conexión cifrada); desconectar (borra el registro); todas las peticiones van a la carpeta `teoria`; sin violaciones de CSP.
   - Itinerario: abrir un paso lo marca visto; «Sin ver» no se vuelve a marcar solo; anterior/siguiente; ciclo de estados en la lista; restaurar una copia de la 4.0.

**Pruebas en tu móvil:**
- En Teoría › Intervalos, cambia de tónica y pulsa ▶.
- Pon 3-4 marcadores desde páginas distintas y ordénalos en Inicio.
- Armonía: escucha una progresión; en Cejilla escribe una canción tuya y mira dónde te propone la cejilla.
- «¿Qué acorde es?»: marca un acorde que conozcas.
- Entra en cualquier ficha, cambia varias veces de tónica y pulsa atrás: debe salir de la ficha.
- En «¿Dónde está esta nota?» comprueba que ves bien la clave de sol (𝄞). Si en tu móvil sale un cuadradito, dímelo y la dibujo a mano.
- Escucha los ejemplos de Compases y de Figuras.
- Mástil › Escala mayor › «3 por cuerda (7)»: recorre las posiciones.
- Acordes › Do › Inversiones.
- Teoría › Ritmos de guitarra: prueba la rumba y los tresillos, y baja la velocidad.
- **5.0:** Ajustes › Conectar con Drive con la dirección y clave de tu puente (las mismas de tus otras apps) y tu contraseña de copias. Sube una copia y comprueba en Drive que aparece `Apps/Backups/teoria`.
- Toca «Continuar el itinerario» en Inicio, avanza un par de pasos y marca uno como dominado.
- Teoría › Cómo afinar: escucha las cuerdas y el truco del traste 5; abre el afinador desde la ficha y vuelve.

## 5. Cómo publicarla

1. En GitHub, borra el contenido de la carpeta `teoria` y sube **todo** el contenido del zip: `index.html`, `motor.js`, `sw.js`, `manifest.webmanifest`, las carpetas `icons` y `sonidos`, y este MD.
2. Abre `guitarraapp.github.io/teoria/`. Si ves la versión antigua, cierra la app del todo y vuelve a abrirla. En Ajustes debe poner «versión 5.0.0».
3. Los favoritos de la 1.0 pasan solos a ser marcadores. Las copias de la 1.0 se restauran sin problema.

## 6. Próximas fases

Las cinco fases acordadas están hechas: la app queda **terminada**. A partir de aquí, solo lo que apuntes en Ideas de mejora.

## 7. Parámetros que no cambian

| Parámetro | Valor |
|---|---|
| Base de datos | `teoriaDB` (almacenes `kv` e `ideas`) |
| Caché del service worker | prefijo `teoria-` (`teoria-v5-0`) |
| Copia de seguridad | JSON con `app: "teoria-guitarra"`; guarda marcadores (`favs`), ideas, ajustes y progreso del itinerario (`prog`) |
| Puente de Drive | carpeta `Apps/Backups/teoria` · prefijo `tg` · base `tg_pte_db` (almacén `k`: clave del dispositivo `dev` y conexión cifrada `tg_pte`) · cabecera `TGENC1` · copias `teoria-guitarra_v<versión>_completa_cifrada_<fecha>.gdc` |
| Itinerario | los identificadores de los pasos (`m1`…`m17`, `l1`…`l13`, `a1`…`a10`) no cambian nunca: son la clave del progreso guardado |
| Sonido | `sonidos/nylon.wav` + `sonidos/nylon.json` (MuseScore_General, licencia MIT) |

## 8. Prefijos usados en tus apps (para no repetirlos)

Añadido con esta app: **`tg`** · carpeta **`teoria`** · cabecera **`TGENC1`** · cachés **`teoria-`**. Súmalo a la lista del MD «Seguridad solo para el puente».
