# Cursos de guitarra · Plan y progreso

Súbeme este archivo junto con la app cada vez que sigamos.

- **Versión actual:** 2.0.0 (Fases 1 y 2 hechas) · 8/12/2026
- **Dónde vive:** `guitarraapp.github.io/cursos/` (app instalable).
- **Qué es:** los cursos de los temarios, lección a lección, con todo lo necesario en la misma pantalla. Las apps de guitarra que ya existen no se han tocado.
- **Diseño completo:** documento «Diseño: app Cursos de guitarra».

## 1. Decisiones acordadas

| Elemento | Valor |
|---|---|
| Carpeta | `/cursos/` |
| Nombre | Cursos de guitarra (corto: Cursos) |
| Carpeta de Drive | `Mi unidad/Apps/Backups/cursos` |
| Prefijo del puente | `cg` (`cg_pte`, `cg_pte_db`) |
| Cabecera de copia | `CGENC1` |
| IndexedDB | `cursosDB` v2 (almacenes `kv`, `progreso`, `intentos`, `ideas`, `sesiones`) y `cg_pte_db` (clave del dispositivo y conexión del puente, cifrada) |
| Caché del service worker | `cursos-` |
| Tiempo diario | 60 min con guitarra y 30 sin ella, configurable |
| Cursos activos | 1, 2 y 3 (con Romance) |
| Pedal | Tavsou K24-01, móvil Android (Brave) y tablet Lenovo de 12,1" |
| Letra con acordes | Fuera de Piezas por ahora; llega con el Curso 4 |
| Apuntes en PDF | Cada curso se puede guardar completo como apuntes (Imprimir → Guardar como PDF) |

**Estándares:** datos solo en `cursosDB`, nada en localStorage, nunca abre la base de datos de otra app, cachés solo con prefijo `cursos-`, sin librerías externas, ideas de mejora, aviso de copia (1 mes o 1 cambio, configurable), versión visible y `noindex`.

## 2. Qué hace la 1.0 (Fase 1)

| Parte | Qué hace |
|---|---|
| **Hoy** | Lección actual de cada curso activo con un botón para seguir. La sesión automática llega en la Fase 2. |
| **Cursos** | Cursos activos con barra de progreso. Los cursos sin contenido aparecen como «llega en la Fase X». |
| **Curso 2 completo** | 22 lecciones en 5 niveles. Cada lección se abre al superar la anterior, y las bloqueadas se pueden leer. |
| **Lección** | Criterio arriba, después la práctica y después la explicación. La explicación sale abierta la primera vez y plegada cuando ya la has practicado. Tempo con −5/+5: se puede practicar más lento, pero solo cuenta al tempo de la lección. «Ya lo domino» da una lección por superada (con confirmación). |
| **Tipo pulso** | Metrónomo con un compás de entrada, compás, acento, subdivisión, cambios de compás (4/4 ↔ 3/4), diagramas de acordes resaltados por compás, partitura del patrón y mástil con la escala. Al acabar suenan 3 pitidos y marcas Limpio o Fallo. Si paras antes del final, el intento solo puede contar como Fallo o no contar. |
| **Tipo ritmo** | Partitura dibujada (copiada de Ritmos), con cursor y sílabas. Tocas en el botón grande o con el pedal y la app puntúa cada vuelta (verde, naranja o rojo y %). Cuenta las vueltas seguidas y para sola al superarla. |
| **Tipo cronómetro** | Minuto de cambios por parejas de acordes con cuenta atrás. Al acabar apuntas los cambios y la app guarda tu mejor marca de cada pareja. |
| **Criterios** | Limpias seguidas, pasos (tempos o compases distintos), vueltas al X %, vueltas sin fallo, escalera de tempo (5.1, guarda el tempo real de Romance) y método +5/−10 (5.2). |
| **Pedal** | Lado derecho (→ ↓ Av Pág Intro Espacio): empezar y Limpio. Lado izquierdo (← ↑ Re Pág): Fallo. En ritmo, cada pisada es un toque. Prueba del pedal en Más. |
| **Ajustes** | Tiempo diario, cursos activos, sonido y volumen del metrónomo, sonido de los toques, margen de los toques (normal 45 ms o amplio 70 ms), calibración y tema. |
| **Apuntes en PDF** | Curso completo con objetivo, rutina y cada lección (explicación, ejercicio, criterio, ritmos, acordes y mástil). Botón «Guardar como PDF». |
| **Copia** | Descargar y restaurar archivo JSON. Al restaurar valida, descarga antes una copia previa y después sustituye. Aviso al entrar configurable. |
| **Ideas de mejora** | Añadir, editar, marcar como implementada y borrar. Admiten varias líneas. |

**Código copiado (los originales no cambian):** `lib/gen.js` de Ritmos (sin cambios); el sonido, la partitura y la comprobación de toques, adaptados de Ritmos; `media/ritmos.wav` y `media/ritmos.json`, copiados de Ritmos. La biblioteca raíz `/sonidos/` aún no se usa.

**Probado:** pantallas en móvil (400 px) y tablet (1280 px) sin errores de consola. Lección 1.1 superada con el pedal (simulado con teclas). Lección 2.1 con toques a tiempo: 100 % y superada sola. Minuto de cambios con marca guardada. Escalera 5.1: el tempo real (45) queda guardado y lo usa la 5.2. El progreso se conserva al recargar. Apuntes del Curso 2 en PDF (12 páginas A4).


## 2b. Qué añade la 2.0 (Fase 2)

| Parte | Qué hace |
|---|---|
| **Hoy: sesión automática** | Con guitarra o sin ella, y minutos para hoy (15–90, por defecto los de Ajustes). Reparte en este orden: calentamiento, lección actual del Curso 2, lecciones de otros cursos activos con contenido (máx. 2), repaso en espiral (la superada que hace más tiempo que no tocas) y el resto para la pieza (Romance, con el tempo apuntado y un enlace al Metrónomo). Si llevas 3 días o más sin practicar, añade «Retomar» con lo último superado. Sin guitarra: leer la lección, una lección de ritmo con el botón o el pedal, repaso mental de Romance y apuntes. |
| **Temporizador por hora de fin** | Cada bloque guarda su hora de fin: al salir de la app y volver, el tiempo es el real. Pita una vez al acabar el bloque (también dentro de una lección), con pausa, saltar, subir o bajar bloques y «Hecho, siguiente». |
| **Barra de sesión en las lecciones** | Bloque, tiempo restante, «Ver sesión» y «Siguiente», sin salir de la lección. |
| **Registro** | Cada bloque hecho suma los minutos realmente practicados al día (almacén `sesiones`). Lo saltado no cuenta como fallo. |
| **Progreso** | Minutos de la semana, días con práctica en 30 días, racha, gráfico de 14 días, avance por curso y nivel, tempo de Romance, mejores marcas del minuto de cambios y últimos intentos. |
| **Copia en Drive** | Bloque SP copiado de Ritmos (modelo «Seguridad solo para el puente»): `cg`, carpeta `cursos`, `CGENC1`, puente VERSION 1 sin cambios. Dirección, clave y contraseña de copias cifradas con la clave del dispositivo (no extraíble) en `cg_pte_db`. Subir no pide nada; la huella o la contraseña de copias solo para cambiar datos, borrar copias o desconectar. **Siempre manual**: no sube nada al entrar. |
| **Archivo** | Descargar copia cifrada (.gdc) o en abierto (.json, con aviso). Restaurar acepta .gdc y .json, también las copias de la 1.0. Antes de sustituir descarga una copia previa (cifrada si hay contraseña de copias). |
| **Aviso al entrar** | Con Drive conectado: «Subir a Drive» o «Descargar cifrada». Sin Drive: «Descargar copia cifrada». |

**Revisión antiborrado:** no hay `localStorage.clear`, no hay `deleteDatabase`, y el `sw.js` solo borra cachés con prefijo `cursos-` en `activate`. Restaurar sigue este orden: leer, validar, copia previa y sustituir. La app no abre ninguna base de datos de otra app.

**Probado (2.0):** el puente real (`puente.gs` VERSION 1) se ha ejecutado en Node con un Drive simulado y Chromium. Funcionan conectar, subir (aparece `Apps/Backups/cursos/<fecha>_v2-0-0_completa/0001.part`), listar y restaurar en el mismo aparato (datos idénticos y copia previa cifrada descargada). También funciona restaurar en un «móvil nuevo» solo con la dirección, la clave y la contraseña de copias. No queda ningún secreto en claro en IndexedDB ni en localStorage, y no hay errores de consola ni de CSP. Siguen pasando las pruebas de la 1.0 (lecciones 1.1, 2.1, 4.1 y 5.1).

**Falta probar con Google real (tú):** conectar con tu puente de siempre (misma dirección y clave que en tus otras apps), subir una copia, «Ver copias y restaurar» en la tablet, y cambiar de aparato subiendo en uno y restaurando en el otro.

## 3. Pendiente para comprobar con calma (tú)

1. Instalar en el móvil y en la tablet y probar el pedal en Más › Prueba del pedal. Recomendado: modo flechas o Re Pág/Av Pág.
2. Hacer Más › Ajustes › Calibrar en cada aparato.
3. Si el 100 % de 2.1, 2.2 y 2.5 resulta imposible en la pantalla táctil, probar «Margen amplio» antes de cambiar el criterio.
4. Hacer el nivel 1 con calma y apuntar en Ideas lo que no encaje.

## 4. Fases siguientes

- ~~Fase 2. Hoy, progreso y copias~~ ✅ hecha (2.0.0).
- *Para la Fase 3, súbeme:* este MD, el zip de `/cursos` y, de tus apps, las carpetas `/teoria` (diagramas), `/practica` (Gimnasio: patrones de mano derecha) y la del editor de Partituras (dibujo de tablatura y cursor; solo para copiar código, no se modifica).
- **Fase 3. Técnica y estudio de piezas:** tipos patrón, cambio de acordes, tablatura y pieza; Cursos 1 y 3; pantalla Piezas con PDF, pedal y metrónomo encima.
- **Fase 4. Partituras del editor:** solo lectura, tras revisar su código.
- **Fase 5. Teoría y oído:** Cursos 9 y 10, sesión sin guitarra.
- **Fase 6. Repertorio:** Cursos 4, 5, 6, 7 y 11 (con el módulo 8 de rock). Con el Curso 4 llega la vista de canción con línea de pulsos bajo la letra.
- **Fase 7 (opcional). Micrófono.**

## 5. Archivos

`index.html`, `style.css`, `app.js`, `sw.js`, `manifest.webmanifest`, `icons/`, `lib/` (`gen.js`, `sonido.js`, `partitura.js`, `diagramas.js`, `puente.js`), `cursos/c02-ritmo.json`, `media/` (`ritmos.wav`, `ritmos.json`, `LICENCIA.txt`).
