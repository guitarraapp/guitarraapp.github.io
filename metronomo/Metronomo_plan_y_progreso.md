# Metrónomo · Plan y progreso

- **Versión actual:** 2.0.0 · 5/12/2026 · **cerrada**: solo se tocará por lo que apuntes en Ideas de mejora.
- **Dónde vive:** `guitarraapp.github.io/metronomo/` (ahora instalable como app).

## Qué hace
- **Tempo:** de 30 a 250 bpm con −5/−1/+1/+5 (mantener pulsado repite), arrastre vertical sobre el número, barra y Tap. Muestra el nombre del tempo.
- **Compases:** 2/4, 3/4, 4/4, 5/4, 6/8 y 7/8. Cada tiempo puede ser acento, normal o silencio.
- **Subdivisiones** 1× a 4×; sonidos digital, madera y cencerro; volumen.
- **Práctica:**
  - Temporizador de 5 a 30 min.
  - Compases mudos (suenan N, se silencian M).
  - Entrenador de velocidad (sube X bpm cada N compases hasta un tope y vuelve al tempo inicial al parar).
- **Teclado:** Espacio inicia o para; flechas cambian el tempo (con Mayúsculas, de 5 en 5); T es Tap.
- **Abrir con un tempo:** `…/metronomo/?bpm=60&ts=3/4&sub=2` (no cambia lo guardado hasta que toques algo).
- **Más:** ideas de mejora, copia de seguridad, instalar y versión.

## Cambios de la 2.0.0
- **PWA:** manifest, iconos y service worker; funciona sin conexión.
- **Datos en IndexedDB** (`metronomoDB`). La primera vez recoge los ajustes de la 1.0 (localStorage `metro2`) y **borra solo esa clave**.
- **Ideas de mejora y copia:** descargar y restaurar, con copia previa. Al entrar propone copia (1 mes o 1 cambio, configurable), pero **solo cuentan las ideas**: los ajustes del metrónomo cambian a diario y no merecen aviso.
- Página con política de seguridad (CSP): solo carga cosas de la propia web.
- Sin puente de Drive: no hay datos que lo merezcan.

## Pruebas (navegador automático, móvil 390 × 844)
- Recoge los ajustes antiguos (96 bpm, 3/4, acentos, madera) y borra solo `metro2`; los datos de otra app siguen intactos.
- Suena con el reloj en segundo plano (worker) permitido por la CSP.
- El tempo se guarda en IndexedDB; `?bpm=60&ts=4/4` funciona.
- Ideas, aviso de copia y copia descargada.
- Solo la base `metronomoDB` y la caché `metronomo-v2-0-0`; sin conexión abre.
- Corregido durante las pruebas: el aviso de copia aparecía vacío aunque no hubiera nada que copiar.

## Parámetros que no cambian
| Qué | Valor |
|---|---|
| Base de datos | `metronomoDB` v1: `kv` (`prefs`, `bk`, `cfg`) e `ideas` |
| Caché | prefijo `metronomo-` (`metronomo-v2-0-0`); solo borra las suyas |
| Copia | JSON `{app:"metronomo", ver, v:1, date, data:{prefs, ideas, cfg}}` |
