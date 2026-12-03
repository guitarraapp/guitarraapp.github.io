# Mi guitarra (home) · plan y progreso

**Versión actual:** 3.1.0 (4 dic 2026: se añade el Gimnasio de guitarra) · carpeta `/home` de guitarraapp.github.io

## Qué es
Portada instalable (PWA) que enlaza todas las apps de guitarra. Las apps siguen en su carpeta de la raíz.

| App | Carpeta | Grupo |
|---|---|---|
| Metrónomo | /metronomo/ | Practicar |
| Afinador | /afinador/ | Practicar |
| Ritmos | /ritmos/ | Practicar |
| Gimnasio (Gimnasio de guitarra) | /practica/ | Practicar |
| Teoría | /teoria/ | Aprender |
| Bucles | /loop/ | Aprender |
| Partituras | /editorpartituras/ (cuando pase a /partituras/, cambiar `href` en GROUPS) | Repertorio |

Para añadir una app: en `index.html`, lista `GROUPS`, copiar una línea y cambiar id, href, nombre, descripción, color e icono.

## Normas cumplidas
- Solo IndexedDB, base propia `guitarraHomeDB` (ideas, ajustes, última app). No toca ni borra datos de otras apps.
- Service worker con ámbito `/home/`, cachés con prefijo `home-`; solo borra las suyas y no intercepta otras carpetas.
- Sin librerías ni fuentes externas (se quitó Google Fonts). CSP: todo `self`.
- Ideas de mejora en Ajustes (multilínea, hecha/pendiente, editar, borrar).
- Aviso de copia al entrar: más de 1 mes o 1 cambio (configurable). Restaurar valida el archivo y descarga antes una copia previa.
- Versión visible al pie y en Ajustes.

## Funciones
- Fichas por grupos; «Seguir con…» abre la última app usada.
- Abrir las apps «Aquí mismo» (por defecto) o «Aparte» (ventana nueva).
- Botón «Instalar» cuando el navegador lo ofrece. Accesos directos en el icono (pulsación larga): Metrónomo, Afinador, Ritmos, Gimnasio, Partituras.
- Funciona sin conexión.

## Pendiente / ideas
- Pasar Partituras a /partituras/ cuando deje de ser versión de pruebas.
- Añadir Mi música si vive en este mismo sitio. (El antiguo Cuaderno de práctica / Entrenador de mástil es ahora el Gimnasio, en /practica/.)
