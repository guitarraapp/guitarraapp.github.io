# Cursos de guitarra · Plan y progreso

Súbeme este archivo junto con la app cada vez que sigamos.

- **Versión actual:** 1.0.0 (Fase 1 hecha) · 8/12/2026
- **Dónde vive:** `guitarraapp.github.io/cursos/` (app instalable).
- **Qué es:** los cursos de los temarios, lección a lección, con todo lo necesario en la misma pantalla. Las apps de guitarra que ya existen no se han tocado.
- **Diseño completo:** documento «Diseño: app Cursos de guitarra».

## 1. Decisiones acordadas

| Elemento | Valor |
|---|---|
| Carpeta | `/cursos/` |
| Nombre | Cursos de guitarra (corto: Cursos) |
| Carpeta de Drive (Fase 2) | `Mi unidad/Apps/Backups/cursos` |
| Prefijo del puente | `cg` (`cg_pte`, `cg_pte_db`) |
| Cabecera de copia | `CGENC1` |
| IndexedDB | `cursosDB` (almacenes `kv`, `progreso`, `intentos`, `ideas`) |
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

## 3. Pendiente para comprobar con calma (tú)

1. Instalar en el móvil y en la tablet y probar el pedal en Más › Prueba del pedal. Recomendado: modo flechas o Re Pág/Av Pág.
2. Hacer Más › Ajustes › Calibrar en cada aparato.
3. Si el 100 % de 2.1, 2.2 y 2.5 resulta imposible en la pantalla táctil, probar «Margen amplio» antes de cambiar el criterio.
4. Hacer el nivel 1 con calma y apuntar en Ideas lo que no encaje.

## 4. Fases siguientes

- **Fase 2. Hoy, progreso y copias:** sesión automática con el tiempo diario (calentamiento, transversales, lecciones, repaso en espiral y pieza), temporizador por hora de fin, pantalla Progreso, puente de Drive (`cg`, `CGENC1`, carpeta `cursos`, copia manual) y aviso de copia. *Para empezarla, súbeme:* este MD, el zip de `/cursos` y el MD «Seguridad solo para el puente».
- **Fase 3. Técnica y estudio de piezas:** tipos patrón, cambio de acordes, tablatura y pieza; Cursos 1 y 3; pantalla Piezas con PDF, pedal y metrónomo encima.
- **Fase 4. Partituras del editor:** solo lectura, tras revisar su código.
- **Fase 5. Teoría y oído:** Cursos 9 y 10, sesión sin guitarra.
- **Fase 6. Repertorio:** Cursos 4, 5, 6, 7 y 11 (con el módulo 8 de rock). Con el Curso 4 llega la vista de canción con línea de pulsos bajo la letra.
- **Fase 7 (opcional). Micrófono.**

## 5. Archivos

`index.html`, `style.css`, `app.js`, `sw.js`, `manifest.webmanifest`, `icons/`, `lib/` (`gen.js`, `sonido.js`, `partitura.js`, `diagramas.js`), `cursos/c02-ritmo.json`, `media/` (`ritmos.wav`, `ritmos.json`, `LICENCIA.txt`).
