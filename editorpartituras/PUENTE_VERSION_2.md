# Puente de Drive · versión 2 (amplía la versión 1 de «Fase 2 – Seguridad puente drive»)

Hecho el 29 nov 2026 para Partituras (carpeta `editorpartituras`). Es **compatible**: las apps que usan la versión 1 (Gestión documental, Devoluciones, Mi música, Tareas del hogar…) siguen funcionando igual, sin tocarlas. Guárdalo junto a tus MD de seguridad: a partir de ahora, el código del puente es el de `puente.gs` de esta entrega.

## Cómo actualizar (una sola vez)
1. Entra en **script.google.com** con la cuenta de las copias y abre el proyecto del puente.
2. Borra el código y pega el de `puente.gs`. También está en la app: Más → Copias → «Cómo crear o actualizar el puente» → «Copiar código del puente». Guarda.
3. **Implementar › Gestionar implementaciones › ✎ Editar › Versión: «Nueva versión» › Implementar**.
   - No hagas una implementación nueva: así **la dirección `/exec` no cambia**.
   - La clave `SECRET` tampoco cambia.
4. En Partituras: Más → Copias → **Conectar con Drive**, con la misma dirección y la misma clave que usan tus otras apps.

Si te equivocas y sigue la versión 1, Partituras lo detecta y lo dice («Tu puente es de la versión 1…»). Las demás apps no notan nada.

## Qué añade (todo opcional, dentro de los parámetros firmados `ps`)
| Parámetro | En | Qué hace |
|---|---|---|
| `sub` | todas las acciones | Subcarpeta dentro de la de la app (`a-z 0-9 _ -`, hasta 30). Sin `sub`, todo como en la v1 |
| `keep: 0` | `fin` | No borra copias antiguas de esa carpeta (piezas y PDF originales). Sin `keep`, 10 como en la v1 |
| `file`, `mime` | `fin` | Junta los trozos en **un solo archivo** con ese nombre (solo `application/pdf` u `octet-stream`, hasta 30 MB). La versión anterior con el mismo nombre va a la papelera. Sirve para ver e imprimir los PDF desde Drive |
| `ping` | — | Devuelve `v: 2` |

El protocolo, la firma HMAC, la hora, el número de un solo uso, los límites y los códigos de error no cambian.

**Más robusto con la papelera**: la v2 no tiene en cuenta lo que está en la papelera de Drive. DriveApp puede devolver también los elementos de la papelera. Si lo hace, la v1 podía:
- dar «copia incompleta» al reintentar un trozo;
- seguir listando una copia ya borrada;
- contar copias de la papelera al conservar las últimas N.

## Cómo queda Partituras en Drive
```
Mi unidad/Apps/Backups/editorpartituras/
  general/      copias generales: piezas, anotaciones, imágenes, acordes, ideas y ajustes (sin los PDF). Se conservan las últimas 5
  originales/   cada PDF original, una sola vez (por su identificador). No caducan; se borran los que ya no usa ninguna copia
  piezas/       una .ptbak por pieza (completa, con sus PDF). Guardarla otra vez la sustituye
  pdf/          PDF exportados, como archivo normal: se abren e imprimen desde Drive
```

## Pruebas hechas (simulación de Apps Script y Drive en Node, con el código real del puente)
- **Compatibilidad**: la misma secuencia que hacen tus otras apps contra la v1 original y contra la v2 da respuestas idénticas (59 de 59) y el mismo árbol en Drive:
  - ping;
  - 12 copias de 7 MB en 3 trozos, con un trozo reenviado;
  - retención de 10;
  - lista, descarga idéntica y borrado;
  - copia incompleta, clave errónea y hora vieja.
- **Partituras de principio a fin en Chrome**:
  - avisa si el puente es de la v1 o si la clave no coincide;
  - conecta;
  - la primera copia general sube los PDF y la segunda no los repite;
  - guarda una pieza y un PDF legible en Drive;
  - en un equipo nuevo carga la copia, trae los PDF que faltan y se ven;
  - carga una pieza suelta;
  - conserva 2 copias y borra el PDF que ya no usa ninguna;
  - hace la copia automática al abrir una vez al día y solo si hay cambios;
  - sin errores ni bloqueos de CSP.

## Lo que solo puedes probar tú (Google real)
Ver `PRUEBAS_FASE5.md`, apartado 6.
