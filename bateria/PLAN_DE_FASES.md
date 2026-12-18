# Caja de ritmos · Plan de fases

Estado a 18 de diciembre de 2026 · versión **1.0.0** (fase 1 entregada). App independiente en `guitarraapp.github.io/bateria`.

## Reglas de la app (las de siempre)
- **Independiente** del resto de apps: datos, caché y sonidos propios. No lee ni borra nada de otras apps del dominio.
- **Solo IndexedDB** (`bateriaDB`): ritmos propios, ajustes, ideas y la copia previa a una restauración. Nada en localStorage.
- **PWA**: se instala y funciona sin conexión. Caché del service worker con prefijo `bateria-`.
- **Sonidos en local** (carpeta `sounds`, 1,2 MB): FluidR3 GM (licencia MIT). Nunca descarga nada de fuera.
- Página de **ideas de mejora** (Más), **aviso de copia** al entrar (1 mes o 1 cambio, configurable), copias **validadas** antes de restaurar y con **deshacer**.
- Mínima fricción: se guarda solo, botones grandes, pedal Bluetooth.

## Fases (reducidas a 3)
| Fase | Contenido | Estado |
|---|---|---|
| 1 | PWA, IndexedDB, sonidos (6 baterías + percusión latina), **Tocar** (25 estilos con A, B, redoble y final; tempo con Tap; cuenta de entrada; swing; toque humano; mezcla por grupos y ambiente; pantalla encendida; pedal) y **Crear** (rejilla de golpes con 3 fuerzas, partes A/B/Redoble/Final, probar en bucle, deshacer). Ideas, copias locales y aviso. | ✅ 1.0.0 |
| 2 | **Canciones**: encadenar partes (intro, estrofa ×4, estribillo…) con su tempo y redobles automáticos, vista grande de la parte y el compás. **Exportar audio** (WAV y MP3, con opción de una pista por instrumento) para mezclar en el PC. | Pendiente |
| 3 | **Puente de Drive** (carpeta `Mi unidad/Apps/Backups/bateria`, prefijo `br`: `br_pte`, `br_pte_db`, cabecera `BRENC1`), copia manual, nunca automática al entrar. **Manual de usuario en PDF** y ayudas «?» en cada panel. | Pendiente |

## Más adelante (decidir)
- «Grabarme encima»: base + guitarra en la tablet (retraso corregido, 2-3 pistas, volumen, reverberación, compartir). Podría ser una fase 4 de esta app en vez de otra app.
- Más estilos (flamenco/bulerías, tango, swing latino…) y variación C.

## Usados (no repetir en otras apps)
Carpeta `/bateria` · IndexedDB `bateriaDB` · caché SW `bateria-` · Drive `bateria` · prefijo `br` · cabecera `BRENC1`.
