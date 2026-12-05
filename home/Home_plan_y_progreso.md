# Mi guitarra (home) · plan y progreso

**Versión actual:** 3.2.0 (5 dic 2026: se añaden Plan de práctica, Solfeo y el Entrenador auditivo «próximamente») · carpeta `/home` de guitarraapp.github.io

## Qué es
Portada instalable (PWA) que enlaza todas las apps de guitarra. Las apps siguen en su carpeta de la raíz.

| App | Carpeta | Grupo |
|---|---|---|
| Plan de práctica | /plandepractica/ | Mi práctica (ficha ancha, arriba) |
| Metrónomo | /metronomo/ | Practicar |
| Afinador | /afinador/ | Practicar |
| Ritmos | /ritmos/ | Practicar |
| Gimnasio (Gimnasio de guitarra) | /practica/ | Practicar |
| Teoría | /teoria/ | Aprender |
| Solfeo | /solfeo/ | Aprender |
| Entrenador auditivo | /oido/ (**próximamente**: ficha atenuada, no se abre) | Aprender |
| Bucles | /loop/ | Aprender |
| Partituras | /editorpartituras/ (cuando pase a /partituras/, cambiar `href` en GROUPS) | Repertorio |

Para añadir una app: en `index.html`, lista `GROUPS`, copiar una línea y cambiar id, href, nombre, descripción, color e icono. `wide:1` = ficha a todo el ancho; `soon:1` = «próximamente» (quitarlo cuando la app esté publicada).

## Normas cumplidas
- Solo IndexedDB, base propia `guitarraHomeDB` (ideas, ajustes, última app). No toca ni borra datos de otras apps.
- Service worker con ámbito `/home/`, cachés con prefijo `home-` (ahora `home-v3-2`); solo borra las suyas y no intercepta otras carpetas.
- Sin librerías ni fuentes externas. CSP: todo `self`.
- Ideas de mejora en Ajustes (multilínea, hecha/pendiente, editar, borrar).
- Aviso de copia al entrar: más de 1 mes o 1 cambio (configurable). Restaurar valida el archivo y descarga antes una copia previa.
- Versión visible al pie y en Ajustes.

## Funciones
- Fichas por grupos; «Seguir con…» abre la última app usada.
- **Móvil:** fichas en 2 columnas (solo icono y nombre) para que las 10 apps quepan sin desplazar (comprobado a 390 × 844 y 360 × 740). El Plan de práctica va a todo el ancho, con descripción. Tablet y ordenador: como antes.
- Abrir las apps «Aquí mismo» (por defecto) o «Aparte» (ventana nueva).
- Botón «Instalar» cuando el navegador lo ofrece. Accesos directos en el icono (pulsación larga): Plan de práctica, Metrónomo, Afinador, Ritmos, Gimnasio, Partituras.
- Funciona sin conexión.

## Pendiente / ideas
- Quitar `soon:1` del Entrenador auditivo cuando se publique en /oido/.
- Pasar Partituras a /partituras/ cuando deje de ser versión de pruebas.
- Añadir Mi música si vive en este mismo sitio.
