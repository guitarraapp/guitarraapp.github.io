# Pruebas de la 11.2 · Acompañamiento con sonidos reales (11.15.0-f11)

Esta vez hay **dos zips**:
- **partituras-11.15.0-f11.zip**: la app, como siempre. Borra la carpeta `editorpartituras` en GitHub y sube la del zip.
- **sonidos.zip**: los sonidos. **Se sube una sola vez** y va **fuera** de la app.

## 0. Instalar los sonidos (una sola vez)
1. Descomprime `sonidos.zip`: sale una carpeta **sonidos** con `sonidos.json`, 14 archivos `.wav` y `LICENCIA.txt` (unos 25 MB).
2. En GitHub, entra en el repositorio **guitarraapp.github.io**, en la **raíz**: donde está el `index.html` del portal y las carpetas `editorpartituras`, `metronomo`… (**no** dentro de `editorpartituras`).
3. **Add file → Upload files**, arrastra la carpeta **sonidos** entera y pulsa **Commit changes**.
4. Comprueba que se ven `guitarraapp.github.io/sonidos/sonidos.json` y los `.wav` en la lista del repositorio.
5. Espera 1–2 minutos (GitHub Pages tarda en publicar) y abre la app: arriba debe poner **11.15.0-f11**.
6. **Ayuda → 🎵 Sonidos del acompañamiento** (o el enlace del panel): debe decir **«✅ Instalados: 17 instrumentos»**.

Al actualizar la app en el futuro **no** hay que volver a subir los sonidos.

## A. Primera escucha
1. Abre una pieza de cajas (por ejemplo *Stand by me*: `La La Fa#m Fa#m Re Mi La La`) → **▶ Practicar** → **🎸 Acompañamiento** → **▶ Tocar**.
2. La primera vez pone «Preparando…» un momento (carga los sonidos). Debajo del panel debe salir **«🎵 Sonidos reales»**.
3. Si sale «Sonido básico», los sonidos no están bien subidos: mira el paso 0.

## B. Estilos
- **Estilo** está ahora en grupos: Pop y rock · Baladas y valses · Latinos · Españoles y otros. Son 28. Prueba varios con la misma canción.
- **Variación**: «Base (A)», «Más llena (B)» o «Alternar A y B», que cambia cada 8 compases.
- **Redobles**: cada 4 u 8 compases, con platillo al empezar la frase siguiente (en los estilos de batería).
- **Final**: al acabar la pieza (sin bucle) suena un golpe con el acorde largo.
- Si eliges un estilo de otro compás (un vals en una pieza de 4/4), sale un aviso naranja.

Dime **cuáles te gustan, cuáles no y por qué**. Los patrones se ajustan fácil.

## C. Instrumentos
- En cada fila (**Bajo**, **Acordes**, **Batería**): casilla para que suene, desplegable de instrumento y volumen. «Del estilo (…)» usa el del estilo.
- Cámbialos **mientras suena**: el cambio entra al momento.
- Acordes: guitarras de acero, nailon, eléctrica y jazz; piano, piano eléctrico, órgano, cuerdas, pad y acordeón. Batería: estándar, escobillas, jazz y sala.
- **Rasgueo de las cajas** (apagado por defecto): las guitarras tocan el rasgueo escrito en tus cajas en vez del del estilo. Útil para practicar tu rasgueo.

## D. Mis estilos
1. **Mis estilos…** → busca *Bolero* → **Copiar y cambiar**.
2. Cambia el nombre y, en el cuadro, alguna casilla. Por ejemplo, en `maracas` cambia una `o` por `X`.
3. Prueba a guardar con un error (una línea más corta): debe salir el aviso en rojo y no guardar.
4. Corrígelo, **Guardar** y **Usar**. El estilo sale en el grupo **Mis estilos** del desplegable.
5. Haz una copia de seguridad: «Mis estilos» va dentro.

## E. Vídeo
Con el acompañamiento activado, **⏺ Grabar vídeo → Solo metrónomo**: el vídeo lleva los sonidos reales.

## F. Sin conexión
Tras usar un estilo con conexión, pon el móvil en modo avión, abre la app y toca: debe sonar con los mismos instrumentos (los ya usados quedan guardados). Un instrumento que no hayas usado nunca sonará en versión básica hasta que tengas conexión.

## G. Clic (arreglo de la 11.14.1)
Con el acompañamiento sonando, marca y desmarca **Clic**: el metrónomo entra y sale al momento.

---

**Revisado antes de entregar** (Chrome sin pantalla, con los sonidos en una copia local de tu web):
- Los 28 estilos pasan la comprobación de formato. He renderizado 10 estilos con sonidos reales: sin errores y sin saturar (picos por debajo de 0,9).
- Afinación: el bajo da exactamente Do, La, Fa y Sol en esos acordes.
- Niveles de los 17 instrumentos igualados (medidos uno a uno).
- Panel: estilo, variación, cambio de instrumento sonando, «Mis estilos» (copiar, error, guardar, usar), ayuda con «Instalados» y vídeo con acompañamiento.
- **No he podido escucharlo**: el gusto lo pones tú.
