# Entrenador auditivo · Plan y progreso

Súbeme este archivo junto con la app cada vez que sigamos.

- **Versión actual:** 1.0.0 (fase 1 de 2) · 5/12/2026
- **Dónde vive:** `guitarraapp.github.io/oido/` (app instalable). Enlazada desde la home y desde el Plan de práctica (`/oido/#hoy` abre la práctica del día).
- **Qué es:** entrenar el oído **desde cero**, con un itinerario por etapas, una lección corta en cada una, ejercicios que se adaptan a ti y tu progreso.

## 1. Decisiones acordadas

| Tema | Decisión |
|---|---|
| **Objetivo** | Oído **relativo** (distancias, funciones y acordes respecto a una referencia). El oído absoluto queda fuera. |
| **Fases** | Dos. **Fase 1 (hecha):** etapas 0 a 6, todo con botones. **Fase 2:** progresiones, dictado melódico y responder tocando o cantando, con micrófono. |
| **Sonido** | Guitarra de nailon y piano **reales**, de tu biblioteca común `../sonidos/` (no se duplican). Opción «Alternar». Si no cargan, un sonido sencillo de reserva. |
| **Dificultad** | Cada ejercicio va por niveles. Se pasa al siguiente al acertar el **85 % de las últimas 20** respuestas. Se puede volver atrás o saltar (🔒). |
| **Itinerario** | Las etapas no se bloquean; se marca el orden recomendado y algunas van en paralelo. |
| **Referencias** | Canciones muy conocidas para cada intervalo, editables. Las vacías, para que pongas las tuyas. |
| **Puente** | Carpeta `Apps/Backups/oido`, prefijo `od`. Copia manual; la subida automática es opcional y está desactivada. |

## 2. El itinerario

| Etapa | Ejercicios | Niveles (se van añadiendo) |
|---|---|---|
| **0. El sonido** | ¿Cuál es más aguda? · Sube, baja o igual | Notas muy separadas → a un semitono |
| **1. Mayor y menor** | Mayor o menor (arpegio + acorde) | — |
| **2. Intervalos ascendentes** | ¿Qué intervalo? | 8.ª y 5.ª → 4.ª → 3.ª M y m → 2.ª M y m → 6.ª M y m → 7.ª m y M → tritono |
| **3. Afinar de oído** | ¿La segunda está más alta o más baja? (y luego las dos juntas, para oír el batimiento) | 40 → 25 → 15 → 10 → 6 cents |
| **4. Grados** | Cadencia I-IV-V-I y una nota: ¿qué grado? Al acertar, «vuelta a casa» paso a paso | 1 y 5 → 3 → 4 → 2 → 6 → 7 |
| **5. Al revés y a la vez** | Intervalos descendentes · Intervalos armónicos | Igual que la etapa 2 |
| **6. Tipos de acorde** | ¿De qué tipo es? | Mayor, menor y 7.ª → maj7 → m7 → disminuido → sus4 → aumentado |
| 7. Progresiones | *fase 2* | |
| 8. Dictado y sacar de oído | *fase 2* (con micrófono) | |

Cada etapa tiene su **lección** con ejemplos que suenan: notas, tono y semitono, las 12 notas, la tríada y la 3.ª, la tabla de intervalos con referencias, batimientos y cents (con el truco del 5.º traste para afinar), la escala mayor y la sensación de cada grado, consonancias y disonancias, y la tabla de acordes.

## 3. Cómo funciona

- **Pregunta:** suena sola al aparecer; 🔊 la repite. Respondes con botones (en el ordenador también con las teclas 1-9; Espacio repite; Intro pasa a la siguiente).
- **Al acertar:** pasa sola a la siguiente (se puede desactivar). En grados e intervalos armónicos suena antes la «vuelta a casa» o las notas por separado.
- **Al fallar:** muestra la respuesta, una explicación (notas, semitonos, trastes) y la canción de referencia. «Cómo sonaría ‹tu respuesta›» toca lo que dijiste para comparar. Se apunta la confusión.
- **Qué pregunta:** pesa más lo que fallas y lo recién añadido.
- **Práctica del día** (5, 10, 15 o 20 min): mezcla los ejercicios de las **dos primeras etapas sin superar** (75 %) con repaso de lo ya dominado (25 %). Al acabar: resumen, novedades y «5 minutos más».
- **Progreso:** minutos de 7 días, racha, % total, gráfica de 14 días, **lo que más confundes** (con 🔊 para oír lo correcto y lo que dijiste) y el % de cada intervalo, grado o acorde.

### Referencias de serie (cámbialas en Más › Referencias)

| Intervalo | Subiendo | Bajando |
|---|---|---|
| 2.ª menor | Tiburón | Para Elisa |
| 2.ª mayor | Cumpleaños feliz (2.ª y 3.ª nota) | Yesterday |
| 3.ª menor | Smoke on the Water (riff) | Hey Jude |
| 3.ª mayor | When the Saints Go Marching In | 5.ª sinfonía de Beethoven |
| 4.ª justa | Marcha nupcial (Wagner) | *(la tuya)* |
| Tritono | Los Simpson | *(la tuya)* |
| 5.ª justa | Star Wars (el gran salto) | Los Picapiedra |
| 6.ª menor | El golpe («The Entertainer») | *(la tuya)* |
| 6.ª mayor | Brindis de La Traviata | *(la tuya)* |
| 7.ª menor | Star Trek (serie original) | *(la tuya)* |
| 7.ª mayor | Take On Me (salto del estribillo) | *(la tuya)* |
| Octava | Over the Rainbow (El mago de Oz) | *(la tuya)* |

## 4. Pruebas hechas (navegador automático, móvil 390 × 844): 25 de 25 bien

- **Generador:** los 7 tipos de ejercicio, en todos sus niveles, 60 preguntas cada uno. La respuesta siempre está entre las opciones, todas las notas en rango, «comparar» y «vuelta a casa» sin errores, y siempre hay explicación.
- **Sonido:** suenan las muestras reales de guitarra y de piano de `../sonidos/`.
- **Ejercicios:**
  - Intervalos empieza con octava y 5.ª; tras 20 aciertos añade la 4.ª.
  - Un fallo apunta la confusión, permite comparar y muestra la referencia.
  - Grados: vuelta a casa; saltar de nivel con 🔒.
- **Práctica del día:** mezcla las dos primeras etapas, termina con el tiempo y muestra el resumen; el historial se guarda.
- **Resto de pantallas:** progreso con confusiones, referencias editables, ideas de mejora.
- **Copia:** se valida y se restaura idéntica.
- **Puente** (simulado con tu protocolo): copia subida cifrada `ODENC1`.
- **Aislamiento:**
  - Solo las bases `oidoDB` y `od_pte_db`, y las cachés `oido-v1-0-0` y `oido-sonidos`.
  - localStorage vacío.
  - Sin errores en consola.
- **Sin conexión:** la app abre y los sonidos salen de la caché.

### Prueba en tu móvil
1. Sube la carpeta `oido` (con `icons`) e instálala. La primera vez, con conexión, se guardan los sonidos (~5 MB).
2. Etapa 0: pulsa los ▶ de la lección. Luego «¿Cuál es más aguda?».
3. Más › Sonido: prueba Piano y Alternar, y ajusta el volumen.
4. Desde el Plan de práctica, un bloque con la app «Entrenador auditivo» abre directamente la práctica del día.
5. Conecta Drive (mismos datos del puente) y sube una copia: debe aparecer `Apps/Backups/oido`.

## 5. Fase 2 (pendiente)

- **Etapa 7, Progresiones:** I-IV-V-I, I-V-vi-IV…: ¿a qué acorde va?
- **Etapa 8, Dictado:** melodías de 2 a 4 notas para cantar y buscar en la guitarra.
- **Responder tocando:** suena una nota, tú tocas la que falta y el micrófono la comprueba (nota suelta, no acordes). Opcional: comprobar si cantas afinado.
- Lo que apuntes en Ideas de mejora.

## 6. Parámetros que no cambian

| Qué | Valor |
|---|---|
| Base de datos | `oidoDB` versión 1 (almacenes `kv` = ajustes, copia y referencias; `prog` = progreso por ejercicio; `log` = historial por sesión; `ideas`) |
| Ids de ejercicios | `e0a e0b e1 e2 e3 e4 e5d e5h e6` (los usan el progreso y las copias) |
| Cachés | `oido-v1-0-0` (la app) y `oido-sonidos` (copia de `../sonidos/sonidos.json`, `nylon.wav` y `piano.wav`; se conserva al actualizar). Solo borra las suyas |
| Sonidos | Biblioteca común `../sonidos/` (MuseScore_General, MIT). Si cambias `sonidos.json`, se recoge sola con conexión |
| Copia | JSON `{app:"oido", ver, v:1, date, data:{prog, log, ideas, refs, prefs}}`. Cuentan como cambio los niveles nuevos, las ideas y las referencias; no cada respuesta |
| Puente de Drive | Bloque SP literal de Ritmos 3.0 (solo cambia la línea de constantes) · `Apps/Backups/oido` · prefijo `od` · base `od_pte_db` (`dev`, `od_pte`) · cabecera `ODENC1` · copias `oido_v<versión>_completa_cifrada_<fecha>.gdc` |

## 7. Para la tabla del MD «Seguridad solo para el puente»

Añadir: **Entrenador auditivo** `od` (`od_pte`, `od_pte_db`) e IndexedDB `oidoDB` · carpeta `oido` · cabecera `ODENC1` · cachés SW `oido-`. Copia a Drive manual; subida automática opcional, desactivada por defecto.
