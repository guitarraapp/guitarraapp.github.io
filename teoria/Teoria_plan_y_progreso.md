# Teoría de guitarra · Plan y progreso

Súbeme este archivo junto con la carpeta de la app cada vez que sigamos. Así no hay que explicarlo todo otra vez.

- **Versión actual:** 3.0.0 (fases 1, 2 y 3) · 1/12/2026
- **Dónde vive:** `guitarraapp.github.io/teoria/` (sustituye a `diccionario-acordes.html`).
- **Qué es:** una app de **consulta y referencia** de teoría de guitarra y de música. No es de entrenamiento.

## 1. Decisiones acordadas

- **Notas en español** (Do, Re, Mi; acordes como Lam7 o Fa♯dim), con un botón arriba para pasar a inglés (A, Am7).
- **Diagramas de acordes y de posiciones en vertical**; **mástil completo en horizontal**, con la 1ª cuerda arriba como en las tablaturas.
- **Sistema de posiciones: CAGED, 5 posiciones.**
  - La posición 1 es la de la forma de E (fundamental en la 6ª cuerda); las demás siguen mástil arriba: **1 E · 2 D · 3 C · 4 A · 5 G** (en menor: Em, Dm, Cm, Am, Gm).
  - Coincide con las 5 cajas de pentatónica más extendidas: la caja 1 de La menor es la del traste 5.
  - Más adelante se podrá elegir en Ajustes el sistema de 3 notas por cuerda (7 posiciones).
- **Datos solo en IndexedDB** (base `teoriaDB`). La app no usa localStorage para nada.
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

  Hay un aviso en Ajustes. Para estar tranquilo, haz copias de seguridad.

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

## 4. Pruebas hechas

1. **Motor:**
   - 420 posiciones de escala correctas.
   - Acordes de cada tonalidad bien escritos (Fa♯ mayor: Sol♯m, La♯m, Mi♯dim).
   - Armaduras de las 24 tonalidades.
   - Lectura de cifrados en español e inglés, con bajo.
   - Transporte (Sol Re Mim Do +2 = La Mi Fa♯m Re).
   - Identificación de acordes conocidos (x32010 Do, x02010 Lam7, 3x0010 Doadd9/Sol…).
2. **App** (Chrome con pantalla de móvil): 10.044 fichas abiertas sin un solo error. Incluye todas las tónicas, acordes, escalas, posiciones y tonalidades, todas las notas del pentagrama y todos los términos del glosario, en español e inglés y con 12, 15 y 19 trastes.
3. **Marcadores:** poner 5, subir uno, quitar otro, cerrar y abrir: siguen igual. localStorage vacío.
4. Tónicas de Teoría, cejilla en los dos sentidos, «¿Qué acorde es?» tocando trastes y 7 búsquedas nuevas.
5. **Volver atrás:** Teoría › Intervalos con 3 cambios de tónica, y ← vuelve a Teoría; el «atrás» del navegador vuelve a Inicio; en el Mástil, tras cambiar escala y posiciones, atrás vuelve a Inicio; entrando directo a Rem7, ← lleva a Acordes.
6. Ejemplos de ritmo (puntillo, ligadura, tresillo) comprobados: cada compás suma lo que debe.

**Pruebas en tu móvil:**
- En Teoría › Intervalos, cambia de tónica y pulsa ▶.
- Pon 3-4 marcadores desde páginas distintas y ordénalos en Inicio.
- Armonía: escucha una progresión; en Cejilla escribe una canción tuya y mira dónde te propone la cejilla.
- «¿Qué acorde es?»: marca un acorde que conozcas.
- Entra en cualquier ficha, cambia varias veces de tónica y pulsa atrás: debe salir de la ficha.
- En «¿Dónde está esta nota?» comprueba que ves bien la clave de sol (𝄞). Si en tu móvil sale un cuadradito, dímelo y la dibujo a mano.
- Escucha los ejemplos de Compases y de Figuras.

## 5. Cómo publicarla

1. En GitHub, borra el contenido de la carpeta `teoria` y sube **todo** el contenido del zip: `index.html`, `motor.js`, `sw.js`, `manifest.webmanifest`, las carpetas `icons` y `sonidos`, y este MD.
2. Abre `guitarraapp.github.io/teoria/`. Si ves la versión antigua, cierra la app del todo y vuelve a abrirla. En Ajustes debe poner «versión 3.0.0».
3. Los favoritos de la 1.0 pasan solos a ser marcadores. Las copias de la 1.0 se restauran sin problema.

## 6. Próximas fases

### Fase 4 · Propuestas (sin decidir)
- Sistema de 3 notas por cuerda (7 posiciones), elegible en Ajustes.
- Inversiones y más formas de cada acorde; formas para m9 y maj9.
- Posiciones de la escala locria y de los arpegios de cuatríadas.
- Armonía: dominantes secundarios, intercambio modal y modulación.
- Lectura: más ejemplos de ritmos de guitarra (rasgueos de rumba, vals, bolero) con sonido.
- Enlazar desde el editor de partituras y el entrenador de mástil a las fichas de aquí (las direcciones ya existen).

## 7. Parámetros que no cambian

| Parámetro | Valor |
|---|---|
| Base de datos | `teoriaDB` (almacenes `kv` e `ideas`) |
| Caché del service worker | prefijo `teoria-` (`teoria-v3-0`) |
| Copia de seguridad | JSON con `app: "teoria-guitarra"`; guarda marcadores (`favs`), ideas y ajustes |
| Sonido | `sonidos/nylon.wav` + `sonidos/nylon.json` (MuseScore_General, licencia MIT) |
