# Plan de práctica · Plan y progreso

Súbeme este archivo junto con la app cada vez que sigamos.

- **Versión actual:** 2.0.0 · 5/12/2026
- **Dónde vive:** `guitarraapp.github.io/plandepractica/` (app instalable). También aparece en la home (`/home`), arriba del todo.
- **Qué es:** el «director» de tus apps de guitarra. Te dice qué toca hoy, con qué canción y con qué app; controla el tiempo de cada bloque; anota lo que haces en un diario; y prepara el prompt para que la IA te haga un plan nuevo cuando lo necesites.

## 1. Decisiones acordadas

| Tema | Decisión |
|---|---|
| **Modelo** | Tres piezas separadas: **repertorio** (tus canciones), **plan** (sesiones y bloques, sin nombrar canciones) y **rotación** (la app decide qué canción toca hoy). |
| **Plan** | Un único plan activo. Al importar uno nuevo, el anterior pasa a «Planes archivados» (se puede volver a usar o borrar). Retoques a mano en «Editar»; los cambios grandes, con la IA. |
| **Rotación** | Los bloques llevan el papel «pieza del día» (🎵: canciones *aprendiendo*, luego *puliendo*) o «repaso» (🔁: *mantenimiento*, luego *puliendo*). Toca la que lleva más días sin practicarse, pesando la prioridad. Si ya se tocó hoy en ese papel, se repite (así la teoría estudia la misma pieza que la guitarra). Tras un viaje se retoma sola. |
| **Semana flexible** | Cada sesión tiene «veces por semana»; no hay días fijos. Si un día no tocas, no se rompe nada. |
| **Días parciales** | El diario se guarda **bloque a bloque**. Puedes hacer solo los bloques que quieras y «Acabar sesión». Salir a mitad no pierde nada: la sesión queda «a medias» y se puede continuar. |
| **IA** | Sin conexión directa: copiar el prompt, pegarlo en la IA y pegar aquí su JSON. La app lo comprueba entero antes de tocar nada y, si hay errores, genera un prompt de corrección. |
| **Compañeros** | Descartado para simplificar. Queda «Imprimir» el plan para uso propio. |
| **Drive** | Puente con copia **manual**. La subida automática es una opción desactivada por defecto. |

## 2. Cómo ha quedado la 2.0

| Pantalla | Qué hace |
|---|---|
| **Hoy** | Una tarjeta por sesión del plan, con minutos, cuántas veces la llevas esta semana y las canciones que tocan hoy (🎵 y 🔁). Semana de L a D con los días practicados, minutos de la semana y racha. Si hay una sesión a medias: «Continuar» o «Darla por terminada». «Anotar una práctica a mano» (clase, rato suelto). |
| **Sesión** | El temporizador de la 1.0, ampliado. Arriba: bloque, descripción, «Hoy: …» si el bloque va rotando contenido, canción con su objetivo y BPM («cambiar» salta a la siguiente), botón **Abrir ‹app› ↗** (se abre aparte; el plan sigue contando). Antes de empezar: **Completa · 45 · 30 · 20 · 15 min** (se quedan los imprescindibles y se ajustan los minutos). Durante el bloque: Pausa, «Terminar bloque», **+5 min**, «Acabar sesión». Toca cualquier bloque pendiente para hacerlo a continuación. |
| **Resumen** | Al acabar: 😀 🙂 😕, BPM al que has tocado cada canción (pasa a la canción y a su gráfica) y una nota. Todo opcional. |
| **Repertorio** | Canciones agrupadas por estado (aprendiendo, puliendo, mantenimiento, en pausa), con prioridad, BPM actual → objetivo, objetivo, cuándo la tocaste por última vez, tiempo total y una mini gráfica del BPM. Enlace opcional (partitura, vídeo). |
| **Plan** | Explicación, objetivos, sesiones con sus bloques (app, papel, prioridad, contenido que rota), consejos y repertorio. «Nuevo plan con la IA», «Editar», «Imprimir» y planes archivados. |
| **Editar** | Nombre del plan; por sesión: nombre, tipo, veces por semana; bloques: subir, bajar, editar (minutos, prioridad, app, canción, descripción, contenido que rota), añadir y borrar. Añadir o quitar sesiones (máx. 6). |
| **IA** | 1) Formulario: nivel, días y minutos de guitarra y de teoría, qué quieres mejorar, semanas, otras indicaciones y, si quieres, el resumen de tu diario de 30 días. 2) Instrucciones editables (con «volver a las de serie»). 3) «Copiar prompt» / «Ver el prompt». 4) Pegar la respuesta (o abrir un .json) → «Comprobar» → vista previa → «Activar este plan». |
| **Diario** | Minutos de la semana, días de 30, racha, sesiones de la semana frente a las previstas, tiempo por canción en 30 días y la lista por días: bloques hechos (con canción y BPM), «x de y bloques» si fue parcial, valoración y nota. ✎ para cambiar la valoración o la nota, o borrar. |
| **Más** | Ideas de mejora, aviso de fin de bloque (volumen, repetir, vibrar, probar), copia de seguridad (descargar, restaurar, avisos configurables, subida automática a Drive: desactivada) y el puente de Drive. |

### Aviso de fin de bloque (más fuerte)
- Campana de dos tonos (Mi-Do-Mi-Do agudos con armónicos), pasada por un compresor: suena bastante más que el clic del metrónomo y no se confunde con él. Al final de la sesión, un arpegio ascendente distinto.
- Se **programa en el reloj del audio al empezar el bloque**, así suena aunque estés en otra app (Gimnasio, Bucles…) si el navegador mantiene el audio vivo. Si no sonara, al volver a la app salta igual.
- Se repite cada 5 s hasta que tocas la pantalla (máx. 5 min). Volumen, repetición y vibración en Más.

## 3. Formato del JSON de la IA (`planpractica-1`)

```json
{
  "formato": "planpractica-1",
  "plan": {
    "nombre": "…", "semanas": 4, "explicacion": "…",
    "objetivos": ["…"], "consejos": ["…"],
    "sesiones": [
      { "nombre": "Práctica con guitarra", "tipo": "guitarra", "porSemana": 5,
        "bloques": [
          { "nombre": "Pieza del día", "min": 30, "app": "partituras", "cancion": "estudio",
            "prioridad": 1, "desc": "…", "opciones": ["Día A: …", "Día B: …"] } ] } ] },
  "repertorio": [
    { "nombre": "Cavatina", "estado": "aprendiendo", "prioridad": 1, "bpm": 40, "bpmObjetivo": 60, "objetivo": "…" } ]
}
```

- `tipo`: `guitarra` | `teoria` · `porSemana` 1-7 · `min` 1-120 · máx. 12 bloques por sesión y 6 sesiones.
- `cancion`: `estudio` | `repaso` | `null` · `prioridad`: 1 imprescindible, 2 importante, 3 si sobra tiempo.
- `estado`: `aprendiendo` | `puliendo` | `mantenimiento` | `pausa`.
- Al importar, el repertorio se **fusiona por nombre** (sin distinguir mayúsculas): se actualizan estado, prioridad, objetivo y BPM objetivo; las nuevas se añaden; las que no vienen no se tocan; el BPM actual medido no se pisa.

### Catálogo de apps (identificadores fijos)

| Id | App | Carpeta |
|---|---|---|
| `afinador` | Afinador | `/afinador/` |
| `metronomo` | Metrónomo | `/metronomo/` |
| `gimnasio` | Gimnasio | `/practica/` |
| `ritmos` | Ritmos | `/ritmos/` |
| `solfeo` | Solfeo | `/solfeo/` |
| `teoria` | Teoría | `/teoria/` |
| `bucles` | Bucles | `/loop/` |
| `partituras` | Partituras | `/editorpartituras/` (cambiar `u` en `CAT` cuando pase a `/partituras/`) |
| `oido` | Entrenador auditivo | `/oido/` · **marcado `pend:1`**: se muestra como «aún no publicada». Cuando la publiques, quita `pend:1` en `CAT` |

## 4. Pruebas hechas (navegador automático, móvil 390 × 844): 48 de 48 bien

- **Sesión:**
  - 30 min deja Afinar 1 + Cambios 7 + Pieza del día 21; «Completa» devuelve los 5 bloques.
  - Aviso programado en el reloj del audio; al acabar suena y se para al tocar la pantalla.
  - Elegir otro bloque, cambiar de canción (cambia también la pieza del día), +5 min y «Terminar bloque» con tiempo real.
  - Recargar a mitad: sigue en el mismo punto, y Hoy muestra «Sesión a medias».
- **Días parciales:** sesión con 2 de 5 bloques (valoración, nota, BPM que pasa a la canción); teoría con solo Ritmos; práctica anotada a mano.
- **Rotación:** hoy repite la pieza ya tocada; las opciones de un bloque rotan («Día A»); con 45 min se quita primero el bloque «si sobra tiempo».
- **IA:**
  - El prompt lleva datos, repertorio, diario, apps y formato.
  - Un JSON con la app «youtube» y un «min» en texto da 2 errores claros y un prompt de corrección, sin tocar nada.
  - El JSON bueno avisa de la app de oído, activa el plan, archiva el anterior y fusiona el repertorio.
- **Editar:** mover un bloque y cambiar sus minutos. **Ideas:** multilínea, implementada.
- **Copia:** la copia completa se valida y se restaura idéntica; una copia manipulada se rechaza.
- **Puente** (simulado con el mismo protocolo y firma HMAC de tu Apps Script):
  - Conecta y sube cifrado (`PPENC1`, ilegible).
  - El contador de cambios queda a cero.
  - Restaurar desde Drive descarga antes la copia previa y deja los datos de la copia.
- **Aislamiento:**
  - Solo las bases `planpracticaDB` y `pp_pte_db`, y la caché `planpractica-*`.
  - localStorage vacío.
  - Dirección, clave y contraseña del puente no aparecen en claro.
  - Sin errores en consola.

### Prueba en tu móvil
1. Sube los archivos e instala/actualiza. Comprueba en **Más › Probar aviso** que el volumen te vale.
2. Empieza «Práctica con guitarra» y pulsa **Abrir Gimnasio**: deja correr el bloque en la otra app y mira si oyes el aviso. Si no suena hasta volver, dímelo.
3. En **Repertorio**, revisa las 3 canciones de partida (Cavatina y Hotel California «aprendiendo», Romance «puliendo») y ponles BPM y objetivo.
4. **Plan › Nuevo plan con la IA**: rellena, copia el prompt, pégalo en Claude/ChatGPT y pega la respuesta.
5. **Más › Conectar con Drive** con la dirección y clave de tu puente (las mismas de las demás apps) y sube una copia: debe aparecer `Apps/Backups/plandepractica`.

## 5. Pendiente / ideas
- Cuando exista el **Entrenador auditivo**, quitar `pend:1` de `oido` en `CAT` (y en la home, `soon:1`).
- Más adelante (si lo pides): enlaces que abran la otra app ya con el contenido cargado (requiere tocar cada app), gráfica de minutos por semana.

## 6. Parámetros que no cambian

| Qué | Valor |
|---|---|
| Base de datos | `planpracticaDB` versión 1 (almacenes `kv`, `songs`, `plans`, `log`, `ideas`). En `kv`: `prefs`, `bk`, `form`, `instr`, `live` (sesión a medias), `init` |
| Caché | prefijo `planpractica-` (`planpractica-v2-0-0`). Borra la de la 1.0 (`planpractica-v1.0.0`) y nada más |
| Copia | JSON `{app:"planpractica", ver, v:1, date, data:{songs, plans, log, ideas, prefs, form, instr}}`. El diario no cuenta como «cambio» para el aviso (si no, lo pediría cada día); el aviso por meses lo cubre |
| Puente de Drive | Bloque SP literal de Ritmos 3.0 (solo cambia la línea de constantes) · carpeta `Apps/Backups/plandepractica` · prefijo `pp` · base `pp_pte_db` (clave del dispositivo `dev` y conexión cifrada `pp_pte`) · cabecera `PPENC1` · copias `planpractica_v<versión>_completa_cifrada_<fecha>.gdc` |
| CSP | Solo la propia app y Google (`script.google.com`, `*.googleusercontent.com`) |
| Formato IA | `planpractica-1` |

## 7. Para la tabla del MD «Seguridad solo para el puente»

Añadir: **Plan de práctica** `pp` (`pp_pte`, `pp_pte_db`) e IndexedDB `planpracticaDB` · carpeta `plandepractica` · cabecera `PPENC1` · caché SW `planpractica-`. Copia a Drive manual; subida automática opcional, desactivada por defecto.
