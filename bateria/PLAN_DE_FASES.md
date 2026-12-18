# Caja de ritmos · Plan de fases

Estado a 18 de diciembre de 2026 · versión **1.1.1** (fases 1 y 2 entregadas, con el manual).

**1.1.1 (arreglo)**: la 1.1.0 tenía 105 archivos y la web de GitHub sube como mucho 100 de una vez, así que la app quedaba en blanco. Ahora los 76 sonidos van en un solo archivo (`sounds/sonidos.bin`) y la app tiene 30 archivos. Además: aviso claro si no arranca (con «Reparar», que borra solo su caché) y el service worker pide primero a la red el código, para no mezclar versiones al actualizar. App independiente en `guitarraapp.github.io/bateria`.

## Reglas de la app (las de siempre)
- **Independiente** del resto de apps: datos, caché y sonidos propios. No lee ni borra nada de otras apps del dominio.
- **Solo IndexedDB** (`bateriaDB`): ritmos propios, ajustes, ideas y la copia previa a una restauración. Nada en localStorage.
- **PWA**: se instala y funciona sin conexión. Caché del service worker con prefijo `bateria-`.
- **Sonidos en local** (`sounds/sonidos.bin`, 1 MB, todos en un archivo): FluidR3 GM (licencia MIT). MP3 con lamejs (LGPL) en `vendor`. Nunca descarga nada de fuera.
- IndexedDB versión 2: almacén nuevo `songs` (se crea sin tocar lo que ya había). Copias en formato 2 (con canciones); se siguen aceptando las de la 1.0.
- Página de **ideas de mejora** (Más), **aviso de copia** al entrar (1 mes o 1 cambio, configurable), copias **validadas** antes de restaurar y con **deshacer**.
- Mínima fricción: se guarda solo, botones grandes, pedal Bluetooth.

## Fases (reducidas a 3)
| Fase | Contenido | Estado |
|---|---|---|
| 1 | PWA, IndexedDB, sonidos (6 baterías + percusión latina), **Tocar** (25 estilos con A, B, redoble y final; tempo con Tap; cuenta de entrada; swing; toque humano; mezcla por grupos y ambiente; pantalla encendida; pedal) y **Crear** (rejilla de golpes con 3 fuerzas, partes A/B/Redoble/Final, probar en bucle, deshacer). Ideas, copias locales y aviso. | ✅ 1.0.0 |
| 2 | **Canciones**: secciones con ritmo, variación, compases y redoble final; tocar desde cualquier sección; tempo y batería comunes o de cada ritmo; al terminar final/parar/repetir. **Exportar audio** (MP3 con lamejs incluido, o WAV; pistas por grupo en .zip; cuenta de claves para cuadrar). **Crear** más compacto (datos plegados, partes y herramientas en una línea, menú ⋯, rejilla de un compás entero en el móvil). **Manual en PDF** (20 páginas, en Más → Ayuda). | ✅ 1.1.0 |
| 3 | **Puente de Drive** (carpeta `Mi unidad/Apps/Backups/bateria`, prefijo `br`: `br_pte`, `br_pte_db`, cabecera `BRENC1`), copia manual, nunca automática al entrar. Ayudas «?» en cada panel y actualizar el manual. | Pendiente |

## Más adelante (decidir)
- «Grabarme encima»: base + guitarra en la tablet (retraso corregido, 2-3 pistas, volumen, reverberación, compartir). Podría ser una fase 4 de esta app en vez de otra app.
- Más estilos (flamenco/bulerías, tango, swing latino…) y variación C.

## Usados (no repetir en otras apps)
Carpeta `/bateria` · IndexedDB `bateriaDB` · caché SW `bateria-` · Drive `bateria` · prefijo `br` · cabecera `BRENC1`.

## Al subir a GitHub
La web de GitHub admite **como mucho 100 archivos por subida**. Mantener la app por debajo de esa cifra (ahora 30).
