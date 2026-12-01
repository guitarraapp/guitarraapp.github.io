# Bucles de práctica · Plan y progreso

Súbeme este archivo junto con la app cada vez que sigamos.

- **Versión actual:** 3.0.0 · 1/12/2026
- **Dónde vive:** `guitarraapp.github.io/loop/` (un solo archivo: `index.html`).
- **Qué es:** una herramienta para repetir fragmentos de un vídeo (YouTube o local) mientras aprendes una pieza. Normalmente la abre el editor de partituras con un enlace.

## 1. Decisiones acordadas (1/12/2026)

- **No es una app instalable y no guarda nada.** Sin almacenamiento local, sin IndexedDB, sin service worker ni cachés. No puede borrar ni tocar datos de otras apps. Toda la información llega en el enlace o la escribes en pantalla.
  - Por eso no tiene página de Ideas de mejora ni aviso de copia: no hay nada que guardar. Las ideas para Bucles, apúntalas en otra de tus apps.
- La biblioteca de vídeos y bucles vive en el **editor de partituras** (cada pieza con su vídeo y sus etiquetas). La página `/home` será la que se instale como app y enlace a todo.
- **Fuera el modo escuchar música** (lo hace el reproductor Mi música). El parámetro `m` de los enlaces antiguos ya no hace nada: abren en modo bucles.
- **Fuera el selector de calidad**: YouTube ya no obedece esa orden; solo encogía el vídeo.
- **Un solo control de inicio** en lugar de tres (inicio, delay y ajuste fino).
- Se conserva el botón **▶ 0:00** para ver la primera parte de los vídeos tipo SkyGuitar (la canción a velocidad normal).

## 2. Cómo ha quedado la 3.0

| Parte | Qué hace |
|---|---|
| **Pantalla** | Título, vídeo, ▶ 0:00 · ▶ Inicio · ⏹ · velocidad, la línea de estado, el panel de práctica y la cuadrícula. Ajustes y Ayuda, plegados. Versión al final. |
| **Inicio** | Se ve siempre en el panel. «‹ ›» lo mueven 0,1 s y «« »» 0,5 s; toda la cuadrícula se desplaza. «📍 Aquí» lo fija en el punto que está sonando (por ejemplo, al acabar el título de la explicación). |
| **Seguidos** | 1, 2, 3, 4, 6 u 8 bucles o compases repetidos a la vez. |
| **Modo segundos** | Bucles de la duración que digas desde el inicio hasta el final del vídeo. |
| **Modo compases** | Pones el inicio del compás 1, los pulsos por compás y el tempo, o tocas **👆 Tap** al ritmo del vídeo (tiene en cuenta si está a menos velocidad). Para afinar: ▶ Inicio y, cuando empieza un compás lejano, **🎯 Fijar compás aquí**: el tempo se corrige para que cuadren todos. La cuadrícula muestra «1, 2, 3…» como en la partitura. Con rubato, mejor segundos. |
| **🔗 Copiar enlace** | Copia la dirección con todo ajustado: vídeo, nombre, inicio, duración o tempo y pulsos, bucle o compás elegido, seguidos, velocidad, pausa y espejo. Si el móvil no deja copiar, aparece en una casilla para copiarla a mano. |
| **Abrir en un bucle** | Con `l=` la app deja preparado ese bucle o compás, lo resalta y muestra un botón grande «▶ Compás 17». Hace falta ese toque: los navegadores no dejan que una página empiece a sonar sola. |
| **Vídeo local** | Con `f=nombre` aparece «📁 Elige el vídeo: nombre». Al elegirlo se prepara el bucle del enlace; si eliges otro archivo, avisa. |
| **Pantalla encendida** | No se apaga mientras suena; vuelve a su comportamiento normal al parar. |
| **Pedal y teclado** | → ↓ AvPág: siguiente · ← ↑ RePág: anterior · Espacio o Intro: parar / volver a empezar. Si tocas el vídeo de YouTube, el foco se queda dentro: toca fuera del vídeo para que el pedal vuelva a funcionar. |
| **Espejo** | Ver el vídeo como en un espejo (Ajustes). En YouTube también se invierten los controles del vídeo. |

## 3. Parámetros del enlace (para el editor de partituras)

`loop/?v=VÍDEO&n=NOMBRE&t=3:45.5&d=5&l=12&b=2&s=0.5&pausa=1&e=1`
`loop/?v=VÍDEO&n=NOMBRE&t=3:45.5&bpm=72&pc=4&l=17`
`loop/?f=clase_cavatina.mp4&n=Cavatina&t=0:12&d=4&l=3`

| Parámetro | Qué es |
|---|---|
| `v` | vídeo de YouTube (URL o identificador de 11 caracteres) |
| `f` | en lugar de `v`: nombre del vídeo local |
| `n` | nombre de la pieza |
| `t` | inicio de los bucles o del compás 1 (mm:ss, h:mm:ss o segundos; admite decimales) |
| `d` | duración del bucle en segundos (modo segundos) |
| `bpm`, `pc` | tempo y pulsos por compás; si hay `bpm`, se abre en modo compases |
| `l` | bucle o compás con el que abrir (1, 2, 3…) |
| `b` | cuántos seguidos |
| `s` | velocidad |
| `pausa` | segundos de pausa entre repeticiones |
| `e` | `e=1`: espejo |

El número `l` solo apunta al mismo sitio con el mismo `t` y la misma `d` (o `bpm` y `pc`). Lo más cómodo es no escribir enlaces a mano: ajusta en Bucles, **Copiar enlace** y pégalo en la etiqueta del editor.

## 4. Pruebas hechas (3.0)

Con un YouTube simulado y un vídeo local real generado para la prueba:
- Enlace con `l=3`: botón «▶ Bucle 3»; bucle 0:20 → 0:25 y vuelta al inicio al llegar al final; seguidos 2 → 0:20 → 0:30; mover el inicio desplaza todo.
- Pedal: siguiente, anterior, parar y volver a empezar.
- Copiar enlace con todos los parámetros y reabrirlo: queda exactamente igual.
- Compases: el enlace abre en el compás 2 correcto; «Fijar compás aquí» corrige el tempo; «📍 Aquí» fija el compás 1; Tap a 0,5x da el tempo real del vídeo.
- Vídeo local con `f=`: pide el archivo, prepara el bucle, suena y repite; el enlace copiado lleva `f=`.
- Pantalla encendida al sonar y liberada al parar; espejo.
- **No guarda nada:** almacenamiento local, de sesión, bases de datos, cachés y service workers, todos a cero.
- Sin vídeo: Ajustes abierto. Versión visible. Sin errores.

**Prueba en tu móvil:** un vídeo de SkyGuitar real (no lo puedo probar aquí):
1. ▶ Inicio y «📍 Aquí» cuando acaba el título.
2. Pasa a Compases, Tap y «🎯 Fijar compás aquí» en un compás lejano.
3. Elige un compás y Copiar enlace; ábrelo desde el editor.
4. Prueba el pedal y el espejo, y un vídeo de WhatsApp como vídeo local.

## 5. Pendiente

- En el **editor de partituras**: que sus etiquetas de bucle guarden el enlace copiado (o lo construyan con estos parámetros).
- **`/home` como app instalable** (manifiesto y service worker propios), con enlaces a todas las apps de música.
