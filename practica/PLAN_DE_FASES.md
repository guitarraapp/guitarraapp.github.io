# Gimnasio de guitarra · plan de fases

Estado a 4 de diciembre de 2026 · versión actual **6.1.0** (fase 2). Siguiente: **probar la fase 2** (guía `PRUEBAS_FASE2.md`) y dar el OK a la fase 3.

## Qué es
La app para **entrenar las manos**: calentamiento, dedos, mano derecha, velocidad, cambios de acorde y formas CAGED, siempre con metrónomo y guardando **tu tempo limpio** en cada ejercicio. Sustituye al «Entrenador de mástil» (v5) en la misma dirección: guitarraapp.github.io/practica.

**Lo que no hace (está en otras apps):** las notas en el mástil van a **Solfeo**, en una sección aparte («Mástil»), separada del solfeo; la teoría está en **Teoría**; las piezas, en **Partituras**.

## Decisiones tomadas
- Nombre: **Gimnasio de guitarra**. Dirección: `/practica` (no se rompe el enlace del portal).
- **Guitarra clásica y eléctrica**, elegible en Ajustes: cambia la mano derecha (i-m, m-i, m-a o p en clásica; púa alterna ↓↑ en eléctrica) y, desde la fase 2, algunos ejercicios.
- **Se empieza de cero**: no se traen datos de la v5. Sus datos (en el navegador, clave `prac5`) no se borran.
- Como siempre: PWA, solo IndexedDB (`gimnasioDB`), sin librerías externas, funciona sin conexión, versión visible, ideas de mejora, aviso de copia al entrar (30 días o 1 dato nuevo, configurable), caché del service worker solo con prefijo `gimnasio-`.
- Drive (fase 5): carpeta `Apps/Backups/gimnasio`, prefijo `gm` (`gm_pte`, `gm_pte_db`), cabecera `GMENC1`. Copia **manual**; la automática, como mucho opcional y desactivada.

## El motor común (fase 1)
- Cada ejercicio genera una **vuelta** en tablatura (y en pentagrama, si se activa), con número de dedo encima y mano derecha debajo.
- Metrónomo preciso (Web Audio): primer pulso acentuado, entrada configurable, subdivisiones opcionales, tres sonidos.
- **Bloques**: 1, 2, 4 u 8 vueltas (o sin parar). Al acabar, **✓ Limpio / ✗ Con fallos** (también con el pedal o el teclado: → / ←).
- **Tempo limpio**: con 3 bloques limpios seguidos sube 4 bpm (configurable; o lo propone). Cada ejercicio y variante guarda su mejor tempo limpio y su historial.
- Guía opcional: una guitarra sencilla toca el ejercicio a la vez.

## Fases
| Fase | Contenido | Estado |
|---|---|---|
| 1 | Cimientos (motor, ajustes, copias, ideas, progreso) + calentamiento + dedos (mano izquierda) | ✅ Hecha (6.0.0) |
| 2 | Mano derecha y velocidad | ✅ **Entregada ahora** (6.1.0) |
| 3 | Cambios de acorde y CAGED en las manos | Pendiente |
| 4 | Rutina diaria automática y diario | Pendiente |
| 5 | Puente de Drive, ayuda «?» por zonas y manual en PDF | Pendiente |

### Fase 1 · Cimientos y mano izquierda ✅
- **Calentamiento**: «Antes de tocar» (9 pasos, ≈ 5 min) y «Pausa entre ejercicios» (≈ 1 min), con temporizador, aviso sonoro y pantalla encendida.
- **Dedos**: cromático 1-2-3-4; las 24 permutaciones (fija, una distinta cada vuelta o al azar); la araña (dos variantes); ligados ascendentes (H) y descendentes (P) con cualquier pareja de dedos; trino; aperturas de 5, 6 y 7 trastes.
- Opciones de cada ejercicio: cuerdas, recorrido (grave → aguda o ida y vuelta), traste, mano quieta o moviéndose por el mástil (sube, baja, sube y baja), notas por pulso (1 a 4). Se recuerdan por ejercicio, igual que el último tempo.
- **Progreso**: minutos en 7 días, días practicados (últimas dos semanas), y por ejercicio y variante: mejor tempo limpio, % de bloques limpios y gráfica de cómo sube.

### Fase 2 · Mano derecha y velocidad ✅
- **Motor**: varias notas a la vez en una casilla (pinzas y, en la fase 3, acordes), marcas sobre la tablatura (P.M., acentos), mano derecha propia de cada ejercicio (p-i-m-a) y **escalera de tempo** en todos los ejercicios: sube solo X bpm cada N vueltas hasta un tope, sin parar; al parar pregunta hasta qué tempo salió limpio y lo anota.
- **Mano derecha · clásica** (con «Clásica» en Ajustes): alternancia de dedos (i-m, m-i, m-a, a-m, i-a; apoyando o tirando) en cuerdas al aire; arpegios p-i-m-a con 14 patrones al estilo de los 120 de Giuliani (con pinzas p+a, p+m y bajo alterno), sobre Do-Sol7, Lam-Mi o cuerdas al aire; trémolo p-a-m-i con la melodía en la 1.ª o la 2.ª.
- **Mano derecha · eléctrica** (con «Eléctrica»): púa alterna, cruce de cuerdas y salto de cuerda (púa dentro o fuera), palm mute (todo apagado o con acento abierto).
- **Velocidad y escalas** (las dos guitarras): Do mayor en 1.ª posición; escalas en posición (mayor, menor natural, pentatónicas) en cualquier tónica, desde la 6.ª o la 5.ª, 1 o 2 octavas, con digitación calculada en una caja de 4 trastes; ráfagas de 4 u 8 notas con pausa.

### Fase 3 · Cambios de acorde y CAGED
- «Un minuto»: dos acordes, cambios limpios en 60 s, récord.
- Progresiones con metrónomo, cambio cada 4, 2 o 1 tiempos; acordes elegibles (abiertos, cejilla, séptimas, power chords).
- CAGED en las manos: el mismo acorde en las 5 posiciones y cambios entre formas (se aprovechan las formas y diagramas de la v5).

### Fase 4 · Rutina diaria y diario
- Rutina automática de 10, 15, 20 o 30 min: calentamiento → dedos → mano derecha → cambios; rota ejercicios y propone descansos.
- Diario: qué hiciste cada día, minutos por bloque, gráfica de tempos.
- Por comprobar: leer (sin tocar) los tempos de práctica de Partituras, que está en la misma web.

### Fase 5 · Drive, ayudas y manual
- Puente de Drive con copia manual, ayuda «?» por zonas y manual en PDF.

## Ideas apuntadas para más adelante
- Micrófono (de la v5) para ejercicios de una nota cada vez: comprobar que suena la nota correcta.
- Pantalla completa para el ejercicio, con el pedal para empezar y parar.
