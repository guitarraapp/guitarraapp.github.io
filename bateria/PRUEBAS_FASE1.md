# Pruebas de la Caja de ritmos 1.0.0 (fase 1)

## Instalar
1. En GitHub, dentro de `guitarraapp.github.io`, crea la carpeta `bateria` y sube el contenido del zip (index.html, sw.js, manifest, carpetas css, js, icons y sounds).
2. Abre `https://guitarraapp.github.io/bateria/` en Brave. Menú ⋮ → «Instalar app» (o «Añadir a pantalla de inicio»).
3. Abre la app una vez con conexión: guarda los sonidos para usarla sin conexión. En Más → Acerca de ves la versión 1.0.0.

## Tocar
- Toca el nombre del ritmo y elige otro (prueba a buscar «bossa»). Pulsa ▶: suena 1 compás de cuenta (claves) y empieza.
- Pulsa **B**: el redoble empieza enseguida, acaba en el compás y entra B con un golpe de plato. Vuelve a **A**.
- **Redoble** mete uno y sigue igual. **Final** termina con un plato al acabar el compás.
- Tempo con − / +, la barra y **Tap** (toca 3 o 4 veces al pulso). Cada ritmo recuerda su tempo.
- **Sonido**: cambia la batería (Estándar, Sala, Potente, Jazz, Escobillas, Electrónica), el swing y el toque humano. En «Cuenta de entrada» elige sin cuenta, 1 o 2 compases. Desmarca «Redoble al cambiar» y comprueba que B entra limpio al compás siguiente.
- **Mezcla**: baja el bombo, sube el charles, prueba Ambiente.
- Con el móvil sonando, la pantalla no debe apagarse.
- **Retraso** (lo importante en el móvil): toca la guitarra encima y dime si notas el sonido retrasado respecto a cuando pulsas o a las luces.

## Pedal
- Más → Ajustes → Pedal Bluetooth → «Asignar» en «▶/⏹» y pisa un pedal; igual con «Cambiar A ↔ B» y el otro pedal.
- Vuelve a Tocar y prueba los dos pedales. En el portátil: Espacio, → , ↑ y ↓.

## Crear
- En Tocar elige un estilo, ve a **Crear** y pulsa «copia «…» para editarlo».
- Toca casillas: normal (naranja), fuerte (rojo), flojo (amarillo claro), vacía. Toca el nombre de un instrumento para oírlo.
- «▶ Probar» hace sonar la parte en bucle: cambia casillas mientras suena.
- Pestañas A, B, Redoble y Final; «Copiar A → B»; «Añadir instrumento»; cambia el compás a 3/4 o 12/8; ↶ deshace.
- «Usar en Tocar» y tócalo. Cierra la app y vuelve a abrirla: tu ritmo sigue ahí (en «Mis ritmos»).

## Más
- Copias: «Hacer copia ahora» descarga un `.json`. «Restaurar» con ese archivo, y prueba también con otro archivo cualquiera: debe decir que no es una copia válida y no tocar nada. «Deshacer la última restauración».
- Ideas de mejora: añadir (con varias líneas), marcar implementada, editar y borrar.
- Ajustes: el aviso de copia (meses y cambios). Con un ritmo propio y sin copia, al volver a abrir te debe proponer la copia.

## Datos
Todo en IndexedDB (`bateriaDB`). Nada en localStorage. La caché solo usa el prefijo `bateria-`, así que no afecta a las demás apps.
