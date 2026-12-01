# Teoría de guitarra · Plan y progreso

Súbeme este archivo junto con la carpeta de la app cada vez que sigamos. Así no hay que explicarlo todo otra vez.

- **Versión actual:** 1.0.0 (fase 1) · 1/12/2026
- **Dónde vive:** `guitarraapp.github.io/teoria/` (sustituye a `diccionario-acordes.html`).
- **Qué es:** una app de **consulta y referencia** de teoría de guitarra y de música. No es de entrenamiento.

## 1. Decisiones acordadas

- **Notas en español** (Do, Re, Mi; acordes como Lam7 o Fa♯dim), con un botón arriba a la derecha para pasar a inglés (A, Am7).
- **Diagramas de acordes y de posiciones en vertical**; **mástil completo en horizontal**, con la 1ª cuerda arriba como en las tablaturas.
- **Sistema de posiciones: CAGED, 5 posiciones.**
  - La posición 1 es la de la forma de E (fundamental en la 6ª cuerda); las demás siguen mástil arriba: **1 E · 2 D · 3 C · 4 A · 5 G** (en menor: Em, Dm, Cm, Am, Gm).
  - Coincide con las 5 cajas de pentatónica más extendidas: la caja 1 de La menor es la del traste 5.
  - Más adelante se podrá elegir en Ajustes el sistema de 3 notas por cuerda (7 posiciones).
- **Datos solo en IndexedDB** (base `teoriaDB`). La app no usa localStorage para nada.
- **Sonido:** guitarra de nailon real, copiada de tu carpeta «sonidos» a `teoria/sonidos/`. Tu carpeta «sonidos» y el editor de partituras no se tocan.
- Como en todas tus apps: página de **Ideas de mejora** desde Ajustes y **aviso de copia** al entrar (1 mes o 1 cambio, configurables).

## 2. Hecho en la fase 1

| Parte | Cómo ha quedado |
|---|---|
| **Inicio** | Buscador que entiende «Lam7», «sol menor», «Fa#m7b5», «pentatónica de La», «caja 2», «escala mayor de Sol posición 3», «mixolidia de Re», «CAGED», «intervalos»… Con Intro va al primer resultado. Debajo: favoritos, accesos directos y recientes. |
| **Acordes** | 20 tipos de acorde con fórmula, notas bien escritas, descripción y otras formas de escribirlos. Diagramas verticales con intervalo o nota en cada punto, nota de cada cuerda, dedos sugeridos y ▶. Mayor y menor con sus 5 formas CAGED. |
| **Mástil** | Elegir tónica y qué ver: acorde mayor o menor (formas CAGED y arpegio), escala mayor, menor natural, pentatónicas, blues, menor armónica y melódica, y los modos. |
| **Posiciones** | Para cada escala, las 5 posiciones como franjas sobre el mástil (se tocan para elegirlas). La posición elegida se ve resaltada en el mástil y en vertical «de libro», con: el acorde de su forma marcado con borde; la posición equivalente de su relativa (enlace); la pentatónica en la misma posición (enlace); ▶ para oírla subiendo y bajando. |
| **Teoría** | Fichas cortas: intervalos (con sonido), las notas en el mástil y las octavas, cómo se forma un acorde, el sistema CAGED, posiciones y cajas (por qué los libros no coinciden), relativo mayor y menor, cifrado americano y latino. |
| **Direcciones propias** | Cada ficha tiene su dirección (por ejemplo `…/teoria/#mastil/9/pentm/1`). Sirve para favoritos, para enlazarla desde otras apps o para mandársela a tus compañeros. |
| **Ajustes** | Do Re Mi o C D E; intervalos o notas en los círculos; 12, 15 o 19 trastes; tema; copia de seguridad (descargar y restaurar, con comprobación del archivo); avisos; enlace a Ideas. |
| **Sin conexión** | Funciona como app instalada y sin internet, sonido incluido. |

### Cómo se calculan las posiciones
Ninguna escala está dibujada a mano: se **calculan** a partir de la fórmula y de la forma de acorde de cada posición. El programa prueba las ventanas de 4-5 trastes alrededor de la forma y se queda con la que da el dibujo de los libros:
- cada nota una sola vez y sin huecos;
- 2-3 notas por cuerda (2 en la pentatónica);
- el acorde de la forma dentro;
- la 1ª cuerda igual que la 6ª;
- sin estirar la mano más de lo necesario.

Solo las formas de partida de los acordes están escritas a mano, y se comprueban todas.

## 3. Pruebas hechas

1. **Motor:**
   - 420 posiciones (7 escalas × 12 tónicas × 5 formas): todas completas y correctas.
   - Comprobado a mano: Sol mayor posiciones 1-5, Do mayor, La menor y las 5 cajas de la pentatónica de La menor.
   - Escritura de notas: Re mayor con Fa♯ y Do♯, Fa mayor con Si♭, Do♯ menor, Mi♭ mayor…
   - Todas las formas de acorde suenan solo con notas del acorde.
   - Relativas: la posición N de la mayor coincide con la N+1 de su relativa menor en las 12 tonalidades.
2. **App** (Chrome con pantalla de móvil): 7.626 fichas abiertas (todas las tónicas, acordes, escalas y posiciones, en español e inglés y con 12, 15 y 19 trastes) sin un solo error.
3. Buscador con 12 consultas típicas; favoritos e ideas que siguen tras cerrar la app; aviso de copia; localStorage vacío; sonido de nailon cargado y sonando.

**No se ha podido probar aquí:** el sonido en tu móvil y la app instalada en él.

**Pruebas en tu móvil:**
- Pulsa ▶ en un acorde y en una posición: debe sonar a guitarra de nailon (la primera vez tarda un momento en cargar).
- Busca «caja 1» y recorre las 5 posiciones de la pentatónica con los botones de arriba.
- Marca un favorito, cierra la app y comprueba que sigue.
- Cambia a C D E y vuelve.

## 4. Cómo publicarla

1. En GitHub, borra el contenido de la carpeta `teoria` y sube **todo** el contenido del zip: `index.html`, `motor.js`, `sw.js`, `manifest.webmanifest`, las carpetas `icons` y `sonidos`, y este MD.
2. Abre `guitarraapp.github.io/teoria/`. Si ves la versión antigua, cierra la pestaña o la app del todo y vuelve a abrirla.
3. El antiguo `diccionario-acordes.html` ya no hace falta. Solo guardaba la última tónica elegida, así que no hay nada que pasar.

## 5. Próximas fases

### Fase 2 · Armonía
- Los acordes de cada tonalidad (I ii iii IV V vi vii°), mayores y menores, con sus diagramas.
- Progresiones típicas (I-IV-V, I-V-vi-IV, ii-V-I, blues de 12 compases…).
- Círculo de quintas y armaduras.
- **Cejilla y transporte**: «toco formas de Sol con cejilla en el 2 → suena en La».
- **«¿Qué acorde es este?»**: marcas los trastes y te dice el nombre.

### Fase 3 · Lectura y ritmo
- Notación de la guitarra clásica: p-i-m-a, cuerdas en círculo, posiciones en números romanos, cejillas (CII, ½CII), ligados, armónicos.
- Figuras, compases, puntillo, tresillos, silencios. La guitarra suena una octava por debajo de lo escrito.
- Símbolos de tablatura.
- Glosario.

### Fase 4 · Más adelante
- Sistema de 3 notas por cuerda (7 posiciones), elegible en Ajustes.
- Inversiones y más formas de cada acorde; formas para m9 y maj9.
- Posiciones de la escala locria y de los arpegios de cuatriadas.

## 6. Parámetros que no cambian

| Parámetro | Valor |
|---|---|
| Base de datos | `teoriaDB` (almacenes `kv` e `ideas`) |
| Caché del service worker | prefijo `teoria-` (`teoria-v1-0`) |
| Copia de seguridad | JSON con `app: "teoria-guitarra"`; guarda favoritos, ideas y ajustes |
| Sonido | `sonidos/nylon.wav` + `sonidos/nylon.json` (MuseScore_General, licencia MIT) |
