# Afinador · Plan y progreso

- **Versión actual:** 2.0.0 · 5/12/2026 · **cerrada**: solo se tocará por lo que apuntes en Ideas de mejora.
- **Dónde vive:** `guitarraapp.github.io/afinador/` (ahora instalable como app).

## Qué hace
- **Detección:** con el micrófono (algoritmo YIN), corrige los errores de octava y con mediana para que la aguja no tiemble. Elige sola la cuerda más cercana o la que toques en pantalla. Marca ✓ cada cuerda afinada (±3 cents durante 0,7 s).
- **Afinaciones:** estándar, Drop D, medio tono y un tono abajo, DADGAD y Open G, D y E. Además, ±semitonos por cuerda.
- **Ajustes:** La₄ de 415 a 466 Hz (atajos 432, 436, 440 y 442). Sensibilidad del micro y estabilidad de la aguja.
- **Nota guía:** suena 5 s con el mismo volumen percibido en todas las cuerdas.
- **En Ajustes:** ideas de mejora, copia de seguridad, instalar y versión.

## Cambios de la 2.0.0
- **PWA:** manifest, iconos y service worker; funciona sin conexión.
- **Datos en IndexedDB** (`afinadorDB`). La primera vez recoge los ajustes de la 1.0 (localStorage `tuner1`) y **borra solo esa clave**.
- **Ideas de mejora y copia:** descargar y restaurar, con copia previa. Al entrar propone copia (1 mes o 1 cambio, configurable), pero solo cuentan las ideas.
- Página con política de seguridad (CSP): solo carga cosas de la propia web. El micrófono no se ve afectado.
- Sin puente de Drive: no hay datos que lo merezcan.

## Pruebas (navegador automático, móvil 390 × 844, micrófono simulado)
- Recoge los ajustes antiguos (442 Hz, Drop D, estable) y borra solo `tuner1`; los datos de otra app siguen intactos.
- Con un La2 desafinado +15 cents en el micrófono marca «A2 +14 cents · 111,0 → 110,0 Hz · Aguda: afloja la cuerda».
- Los ajustes se guardan en IndexedDB; ideas, aviso de copia y copia descargada.
- Solo la base `afinadorDB` y la caché `afinador-v2-0-0`; sin conexión abre.

## Parámetros que no cambian
| Qué | Valor |
|---|---|
| Base de datos | `afinadorDB` v1: `kv` (`prefs`, `bk`, `cfg`) e `ideas` |
| Caché | prefijo `afinador-` (`afinador-v2-0-0`); solo borra las suyas |
| Copia | JSON `{app:"afinador", ver, v:1, date, data:{prefs, ideas, cfg}}` |
