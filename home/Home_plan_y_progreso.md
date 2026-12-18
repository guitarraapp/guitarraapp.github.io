# Mi guitarra (home) · plan y progreso

**Versión actual:** 3.3.0 (18 dic 2026: Caja de ritmos y Cursos de guitarra; grupos reordenados) · carpeta `/home` de guitarraapp.github.io

## Qué es
Portada instalable (PWA) que enlaza todas las apps de guitarra. Las apps siguen en su carpeta de la raíz.

| App | Carpeta | Grupo |
|---|---|---|
| Plan de práctica | /plandepractica/ | Mi práctica |
| Cursos de guitarra | /cursos/ | Mi práctica |
| Metrónomo | /metronomo/ | Practicar |
| Afinador | /afinador/ | Practicar |
| Ritmos | /ritmos/ | Practicar |
| Gimnasio (Gimnasio de guitarra) | /practica/ | Practicar |
| Teoría | /teoria/ | Aprender |
| Solfeo | /solfeo/ | Aprender |
| Entrenador auditivo | /oido/ | Aprender |
| Bucles | /loop/ | Aprender |
| Partituras | /editorpartituras/ (cuando pase a /partituras/, cambiar `href` en GROUPS) | Tocar |
| Caja de ritmos | /bateria/ | Tocar |

3.3.0: «Repertorio» pasa a llamarse «Tocar» (Partituras + Caja de ritmos). El Plan de práctica deja de ir a todo el ancho y comparte fila con Cursos, para que en el móvil las 12 apps sigan cabiendo sin desplazar (comprobado a 390 × 844 y 360 × 740).

Para añadir una app: en `index.html`, lista `GROUPS`, copiar una línea y cambiar id, href, nombre, descripción, color e icono. `wide:1` = ficha a todo el ancho; `soon:1` = «próximamente» (quitarlo cuando la app esté publicada).

## Normas cumplidas
- Solo IndexedDB, base propia `guitarraHomeDB` (ideas, ajustes, última app). No toca ni borra datos de otras apps.
- Service worker con ámbito `/home/`, cachés con prefijo `home-` (ahora `home-v3-2-1`); solo borra las suyas y no intercepta otras carpetas.
- Sin librerías ni fuentes externas. CSP: todo `self`.
- Ideas de mejora en Ajustes (multilínea, hecha/pendiente, editar, borrar).
- Aviso de copia al entrar: más de 1 mes o 1 cambio (configurable). Restaurar valida el archivo y descarga antes una copia previa.
- Versión visible al pie y en Ajustes.

## Funciones
- Fichas por grupos; «Seguir con…» abre la última app usada.
- **Móvil:** fichas en 2 columnas (solo icono y nombre) para que las 12 apps quepan sin desplazar (comprobado a 390 × 844 y 360 × 740). Tablet y ordenador: fichas grandes con descripción.
- Abrir las apps «Aquí mismo» (por defecto) o «Aparte» (ventana nueva).
- Botón «Instalar» cuando el navegador lo ofrece. Accesos directos en el icono (pulsación larga): Plan de práctica, Metrónomo, Afinador, Ritmos, Gimnasio, Caja de ritmos, Cursos de guitarra, Partituras (Android muestra solo los primeros).
- Funciona sin conexión.

## Pendiente / ideas
- Pasar Partituras a /partituras/ cuando deje de ser versión de pruebas.
- Añadir Mi música si vive en este mismo sitio.
