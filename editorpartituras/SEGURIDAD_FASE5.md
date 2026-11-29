# Partituras 11.8 · Seguridad y puente de Drive

Revisión hecha el 29 nov 2026 sobre la 11.6.0-f4c. Las correcciones están en la 11.7 (no instalada) y la 11.8.0-f5b, que ya trae el puente.

## Resumen
- **Ninguna contraseña ni clave guardada**, ni en IndexedDB ni en ningún otro sitio. Hoy la app no tiene ninguna.
- **No hay librerías externas.** Todo el código se sirve desde `guitarraapp.github.io/editorpartituras/`, y nada se descarga de otros servidores.
- **La app no puede conectarse a ningún otro sitio.** Lo impide su política de contenido (CSP). Desde esta versión la cumple también el «worker» de pdf.js, que antes no la tenía.
- **La dirección y la clave del puente se guardan cifradas** con una clave del dispositivo que no se puede extraer. No se muestran nunca y la clave no viaja: solo firma las peticiones.

## 1. Qué se guarda en el navegador (comprobado en Chrome)
| Sitio | Qué hay | ¿Datos sensibles? |
|---|---|---|
| IndexedDB `pt_partituras_db` | `pieces` (título, etiquetas, hojas, objetos, ajustes de práctica, vídeo), `pdfs` (el PDF), `imgs` (imágenes pegadas), `ideas`, `meta` (ajustes, estado de la copia, acordes propios) | No |
| localStorage / sessionStorage | vacío (la app no los usa) | — |
| Cookies | ninguna | — |
| Cachés | solo `partituras-app-_editorpartituras_-<versión>` | No |
| IndexedDB `pt_pte_db` (nuevo) | `dk`: clave del dispositivo (AES-GCM 256, **no extraíble**) · `conn`: dirección y clave del puente **cifradas** con ella · `st`: ajustes de Drive (automática, cuántas conservar, fecha de la última) | Cifrados |

Comprobado en Chrome: en `pt_pte_db` no aparece ni la dirección `script.google.com…` ni la clave, y la clave del dispositivo es `extractable: false`.

## 2. Librerías: todas locales
| Librería | Versión | Uso | ¿Se conecta a algo? |
|---|---|---|---|
| pdf.js (Mozilla) | 6.2.108 | ver los PDF | Solo pide sus propias fuentes y su `wasm` a la carpeta `vendor/` |
| pdf-lib | 1.17 | exportar a PDF | No (no tiene ninguna conexión) |

- Las únicas direcciones web dentro de las librerías son textos de licencia o nombres de formato (`w3.org`, `apache.org`, `adobe.com`…). Ninguna se usa para conectarse.
- pdf.js 6.2 ya trae corregido el fallo conocido de 2024: un PDF con una fuente manipulada podía ejecutar código (CVE-2024-4367, corregido en la 4.2). Además la app abre los PDF con `isEvalSupported: false` y sin formularios XFA.
- Huellas de los archivos, para saber más adelante si alguien los cambia:
  - `vendor/pdf-lib.min.js` → `2d8e83696f30f477…`
  - `vendor/pdfjs/pdf.min.js` → `e0be3863c23c8af2…`
  - `vendor/pdfjs/pdf.worker.min.js` → `0613f41490dd6aac…`

## 3. Política de contenido (CSP)
- **Página**: solo puede cargar código y conectarse a su propio sitio. No admite `eval`, marcos ni formularios que envíen datos fuera.
- **Nuevo en la 11.7: cabeceras desde el service worker.** GitHub Pages no deja poner cabeceras, así que las añade el service worker:
  - la página recibe la CSP también como cabecera (más completa que la del `<meta>`: añade `frame-ancestors 'none'`, así ninguna web puede meter la app dentro de la suya);
  - el **worker de pdf.js** recibe su propia CSP (`default-src 'none'`, conexiones solo al propio sitio). Era el único hueco: los workers no heredan la CSP del `<meta>` y pueden leer IndexedDB. Ahora, aunque un PDF malicioso aprovechara un fallo futuro de pdf.js, no podría enviar nada fuera.
  - `nosniff` y `no-referrer` (al abrir el vídeo de una pieza, YouTube no recibe desde qué página vienes).
- Comprobado: con estas cabeceras los PDF se ven bien y no hay errores en la consola.
- **Con el puente**, `connect-src` permite solo `https://script.google.com` y `https://*.googleusercontent.com`, adonde redirige Apps Script. Es lo mismo que en tus otras apps. El worker de pdf.js no tiene ese permiso.

## 4. Código de la app
- No hay `eval`, `new Function` ni `document.write`.
- `innerHTML` solo se usa con textos fijos de la app (ayuda) o para vaciar. Títulos, etiquetas, textos del PDF y de las copias se ponen siempre como texto, nunca como HTML.
- Al importar `.ptbak` todo se sanea: miniaturas solo `data:image/jpeg|png`, imágenes solo PNG/JPEG/GIF/WebP (**nunca SVG**, que podría llevar código), los PDF deben empezar por `%PDF-` y los tamaños tienen límites.
- Los enlaces de vídeo y bucle solo abren `http`/`https`, con `noopener`.
- El service worker solo borra sus propias cachés (prefijo `partituras-app-`) y solo guarda archivos del propio sitio.
- La app solo abre y toca su base `pt_partituras_db`. No borra bases de datos, cachés ni datos de las otras apps de `guitarraapp.github.io`.

## 5. Riesgos que quedan (pequeños)
- **Mismo sitio para todas tus apps**: todas comparten `guitarraapp.github.io`. Si alguna tuviera código malicioso, podría leer la IndexedDB de las demás. Por eso es importante que ninguna cargue librerías de fuera, y que la clave del puente esté cifrada con una clave no extraíble. La regla de tus apps lo cumple.
- **Primera visita**: hasta que el service worker está activo (la primera carga), solo vale la CSP del `<meta>`. Desde la segunda carga valen también las cabeceras.

## 6. Comparación con tus MD de seguridad
Lo que hace esta app igual que las demás y lo que no, y por qué:

| Tema | Tus MD | Partituras | Motivo |
|---|---|---|---|
| Contraseña maestra, huella, bloqueo (Fase 1) | Sí, en las apps con datos personales | No | Es una app «solo puente», como Mis enlaces o Mi música: sin fricción al entrar |
| Cifrado de las copias (`.gdc`, PBKDF2 250 000, AES-GCM) | Sí | **No** | Excepción decidida el 28 nov: archivos musicales pesados, sin datos personales. Se puede añadir más adelante |
| Dirección y clave del puente | Cifradas, nunca en claro | Cifradas con clave del dispositivo no extraíble, en `pt_pte_db` | Igual que en las apps «solo puente» |
| La clave no viaja; firma HMAC, hora y número de un solo uso | Sí | Sí, el mismo protocolo | — |
| URL validada (`script.google.com/…/exec`), POST sin parámetros en la URL | Sí | Sí | — |
| CSP con Google solo en `connect-src` | Sí | Sí, más estricta (sin `unsafe-inline` en scripts y con cabeceras desde el service worker) | — |
| Copia previa antes de restaurar | Sí | Sí: se descarga un `.ptbak` de lo actual | — |
| Validar antes de escribir; reintentos solo en red u ocupado | Sí | Sí | — |
| Retención de copias | 10 | **5** copias generales (configurable de 2 a 50); piezas y PDF no caducan | Decisión del 28 nov |
| Cifrado de IndexedDB (Fase 3) | Con contraseña maestra | No aplica | Necesita contraseña maestra; aquí no hay datos personales |
| Aviso de copia al entrar e ideas de mejora | Sí | Sí | — |
| Puente | Versión 1 | **Versión 2**, compatible | Hacían falta subcarpetas, piezas que no caducan y PDF legibles en Drive. Ver `PUENTE_VERSION_2.md` |

**Textos con tildes en lo firmado**: el MD pide que lo firmado sea ASCII. Los títulos de las piezas llevan tildes, así que viajan escapados (`\u00e9`). La firma sigue siendo ASCII y el puente lee el título bien.
