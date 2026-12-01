# Ritmos · Plan y progreso

Súbeme este archivo junto con la app cada vez que sigamos.

- **Versión actual:** 1.0.0 (fase 1 de 3) · 1/12/2026
- **Dónde vive:** `guitarraapp.github.io/ritmos/` (app instalable).
- **Qué es:** practicar la lectura de ritmos. La app genera ritmos al azar con las figuras que elijas, los escribe bien, los toca con metrónomo y un cursor, y te deja tocarlos, cantarlos o palmearlos a la vez. Sustituye a rhythmrandomizer.com.

## 1. Decisiones acordadas

- **Primero compases simples** (2/4, 3/4, 4/4) para aprender las figuras combinadas: puntillos, ligaduras, síncopas y tresillos. Los compuestos (6/8, 9/8, 12/8) ya funcionan con 3 niveles y se ampliarán más adelante.
- **Partitura en una línea o en pentagrama**, con un interruptor.
- **Tres fases:**
  1. **Leer y escuchar** (hecha).
  2. **Practicar:** tocar tú, dictado, uno nuevo cada vez, subida de tempo, comprobación con la pantalla o el pedal, favoritos y registro.
  3. **Micrófono y puente de Drive.**
- **Estándares:**
  - Datos solo en IndexedDB (`ritmosDB`). Nada en localStorage.
  - Cachés con prefijo `ritmos-`; solo borra las suyas.
  - Sin librerías externas. Sonidos locales en `sonidos/`.
  - Ideas de mejora, aviso de copia (1 mes o 1 cambio, configurable) y versión visible.
- **Puente de Drive (fase 3):** carpeta `Apps/Backups/ritmos`, prefijo `rt`, cabecera `RTENC1`, mismo modelo que Teoría.

## 2. Cómo ha quedado la 1.0

| Parte | Qué hace |
|---|---|
| **Generador por células** | 37 patrones de 1 a 4 pulsos para compases simples y 19 para compuestos. Solo usa los que contienen figuras marcadas, en sitios del compás donde se leen como en los libros, y favorece las figuras que aún no han salido. Ya salen la negra con puntillo, el tresillo de negras y las síncopas, que en la primera versión nunca aparecían. Si con lo marcado no se puede llenar un compás (p. ej. solo blancas en 3/4), avisa y pone negras. |
| **Niveles** | Simples: 1 negras y blancas · 2 corcheas · 3 puntillos y ligaduras · 4 semicorcheas · 5 síncopas · 6 tresillos. Compuestos: 1 negras y corcheas · 2 con silencios · 3 semicorcheas y ligaduras. Marcar o desmarcar una figura pasa a «a tu gusto». |
| **Figuras que se pueden marcar** | Redonda, blanca, blanca con puntillo, negra, negra con puntillo, corchea, corchea con puntillo y semicorchea. Los silencios de cada una. Ligaduras, síncopas, tresillo de corcheas y tresillo de negras. Cada botón lleva su figura dibujada. |
| **Partitura** | Dibujo propio en SVG: cabezas, plicas, corcheas agrupadas por pulso, ganchos, barras parciales (corchea con puntillo + semicorchea), puntillos, silencios, ligaduras, tresillos (número o corchete), compás, barras y doble barra final. Los compases se reparten en líneas según el ancho (más por línea en el ordenador). Tres tamaños. |
| **Cómo se cuenta** | Debajo de cada figura: 1 y 2 y · 1 i y a · tresillos 1 si llo · en compuestos 1 y a. Entre paréntesis lo que no suena (silencios y notas ligadas). |
| **Sonido** | Muestras reales: clic y campana de metrónomo, taco de madera, claves, palmas, aro y guitarra de nailon (Si, 2ª cuerda). Volumen del ritmo y del metrónomo por separado. Todo se programa en el reloj del audio, así que el tiempo es exacto. |
| **Reproducción** | 0, 1 o 2 compases de entrada (números grandes en la partitura). Metrónomo y sonido del ritmo por separado: quita el sonido del ritmo y tócalo tú. Repetir sin parar. El cambio de tempo se aplica en la siguiente vuelta. Cursor pastel que avanza y resalta la figura y su sílaba. La pantalla no se apaga mientras suena; al salir de la app, se para. |
| **Teclado y pedal** | Espacio o Intro: tocar / parar. → o AvPág: ritmo nuevo (si estaba sonando, sigue con el nuevo). ← o RePág: empezar otra vez. |
| **Preajustes** | Guardan compás, compases, tempo y figuras. Se cargan con un toque. |
| **Ajustes** | Sonidos con ▶ para probarlos, volúmenes, tamaño de la partitura, tema, copia de seguridad, Ideas de mejora y aviso sobre el borrado de datos del navegador. |
| **Al volver** | Recuerda tus ajustes y el último ritmo generado. |

## 3. Pruebas hechas (1.0)

- **Generador:**
  - 5.400 ejercicios: cada compás suma exacto; nunca un compás entero en silencio; solo salen figuras marcadas; ninguna figura cruza la mitad del 4/4 salvo las de siempre (redonda, blanca con puntillo, síncopa negra-blanca); las ligaduras siempre van a una nota.
  - Con 8 compases del nivel 6 salen todas las figuras marcadas en el 97 % de los ejercicios.
- **Sonido** (registrando cada golpe):
  - Metrónomo exacto al milisegundo y acento en el 1 de cada compás y de la entrada.
  - El ritmo suena en su sitio y la nota ligada no suena.
  - Se para al acabar; repite sin parar; el tempo nuevo entra en la vuelta siguiente; Espacio y → funcionan.
- **Datos:**
  - Preajuste guardar / cargar; ideas añadir / marcar / editar; tras recargar sigue todo.
  - Propone copia al entrar; la copia se descarga y pone el contador a cero.
  - Rechaza una copia de otra app; antes de restaurar descarga lo actual; limpia datos desconocidos.
- **Almacenamiento:** solo la base `ritmosDB` y la caché `ritmos-v1-0`; localStorage vacío. Sin errores.

**Prueba en tu móvil:**
1. Instálala y pulsa ▶ Tocar en el nivel 1: comprueba que el sonido va a tiempo con el cursor.
2. Quita «Sonar el ritmo» y tócalo tú con el metrónomo.
3. En Ajustes, prueba los sonidos (▶) y elige los que más te gusten.
4. Pon Pentagrama y mira si se ve la clave de sol. Si sale un cuadradito, dímelo y la dibujo a mano.
5. Prueba el pedal: Espacio o Intro para tocar, → para uno nuevo.

## 4. Pendiente

- **Fase 2 · Practicar:**
  - Modo «tocar tú» con comprobación tocando la pantalla, una tecla o el pedal (verde, adelantado o retrasado, en milisegundos).
  - Dictado (oír sin ver y luego descubrir).
  - Uno nuevo cada vez sin parar; subida de tempo gradual.
  - Guardar ritmos concretos como favoritos; registro sencillo de lo practicado.
- **Fase 3 · Micrófono y Drive:**
  - Detección de golpes de guitarra o palmas con calibración del retraso.
  - Puente de Drive (`Apps/Backups/ritmos`, `rt`, `RTENC1`).
- **Más adelante:** más células para compases compuestos y otros compases (5/4, 7/8…), y tresillos de semicorcheas.

## 5. Parámetros que no cambian

| Qué | Valor |
|---|---|
| Base de datos | `ritmosDB` (almacenes `kv` e `ideas`) |
| Caché | prefijo `ritmos-` (`ritmos-v1-0`) |
| Copia | JSON con `app: "ritmos"`: ajustes, preajustes e ideas |
| Claves de figuras | `w h h. q q. e e. s rw rh rq rq. re rs lig sinc t3e t3q` (no cambian: las usan los preajustes y las copias) |
| Puente (fase 3) | `Apps/Backups/ritmos` · prefijo `rt` · cabecera `RTENC1` |
| Sonidos | `sonidos/ritmos.wav` + `ritmos.json`, de MuseScore_General (MIT) |
