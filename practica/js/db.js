// Base de datos propia (IndexedDB «gimnasioDB»). No toca la de ninguna otra app.
// Almacenes: kv (ajustes, ideas, estado de copias), res (resultados de cada bloque), log (minutos de práctica)
const DB_NAME = "gimnasioDB", DB_VER = 1;
let dbp = null;
function open() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, DB_VER);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv", { keyPath: "k" });
      if (!db.objectStoreNames.contains("res")) { const s = db.createObjectStore("res", { keyPath: "id", autoIncrement: true }); s.createIndex("key", "key"); }
      if (!db.objectStoreNames.contains("log")) db.createObjectStore("log", { keyPath: "id", autoIncrement: true });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
const tx = async (store, mode, fn) => {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction(store, mode), s = t.objectStore(store);
    let out; const r = fn(s);
    if (r) r.onsuccess = () => { out = r.result; };
    t.oncomplete = () => res(out);
    t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  });
};
export const kvGet = async (k, def = null) => (await tx("kv", "readonly", s => s.get(k)))?.v ?? def;
export const kvSet = (k, v) => tx("kv", "readwrite", s => s.put({ k, v }));
export const all = (store) => tx(store, "readonly", s => s.getAll());
export const add = (store, v) => tx(store, "readwrite", s => s.add(v));
export const clear = (store) => tx(store, "readwrite", s => s.clear());

// Contador de datos nuevos desde la última copia (para el aviso de copia al entrar)
export async function bump() { const b = await kvGet("backup", { last: 0, changes: 0 }); b.changes = (b.changes || 0) + 1; await kvSet("backup", b); }

// ---- Ajustes ----
export const DEF_SETTINGS = {
  guitar: "clasica",       // clasica | electrica
  rhClassic: "im",         // im | ma | mi | p  (mano derecha en clásica)
  notation: "es",          // es (Do Re Mi) | en (C D E)
  staff: false,            // ver también el pentagrama
  guide: false,            // que suenen las notas del ejercicio (guía)
  vol: 0.8,                // volumen del metrónomo
  clickSound: "madera",    // madera | clic | pitido
  subClick: false,         // marcar también las subdivisiones
  countIn: 1,              // compases de entrada
  laps: 4,                 // vueltas por bloque (0 = sin parar)
  upAfter: 3,              // bloques limpios seguidos para subir
  upStep: 4,               // bpm que se suben
  autoUp: true,            // subir solo (si no, lo propone)
  bkDays: 30,              // aviso de copia: días (0 = no)
  bkChanges: 1,            // aviso de copia: datos nuevos (0 = no)
  fingers: true,           // ver números de dedo en la tablatura
  rtMins: 15,              // rutina diaria: minutos
  rtBlocks: { dedos: true, md: true, vel: true, acordes: true }, // bloques que entran en la rutina
  rtPauses: true,          // pausas entre ejercicios (rutinas de 20 min o más)
};
export async function getSettings() { const s = { ...DEF_SETTINGS, ...(await kvGet("settings", {})) }; s.rtBlocks = { ...DEF_SETTINGS.rtBlocks, ...(s.rtBlocks || {}) }; return s; }
export async function saveSettings(s) { await kvSet("settings", s); }

// ---- Copia de seguridad (archivo .json propio, comprobado antes de restaurar) ----
export async function exportAll() {
  return {
    app: "gimnasio-guitarra", v: 1, date: new Date().toISOString(),
    settings: await kvGet("settings", {}), ideas: await kvGet("ideas", []), params: await kvGet("params", {}),
    notes: await kvGet("notes", {}), routines: await kvGet("routinesDone", {}), tempos: await kvGet("tempos", {}), minute: await kvGet("minute", null), pieces: await kvGet("pieces", []),
    res: await all("res"), log: await all("log"),
  };
}
export function validate(o) {
  const err = [];
  if (!o || typeof o !== "object") return ["No es una copia del Gimnasio."];
  if (o.app !== "gimnasio-guitarra") err.push("El archivo no es una copia del Gimnasio de guitarra.");
  if (!Array.isArray(o.res) || !Array.isArray(o.log) || !Array.isArray(o.ideas)) err.push("Faltan partes de la copia.");
  else {
    if (o.res.some(r => typeof r.key !== "string" || !(r.bpm > 0) || typeof r.ok !== "boolean" || !(r.d > 0))) err.push("Hay resultados con un formato no válido.");
    if (o.log.some(l => !(l.d > 0) || !(l.secs >= 0))) err.push("El registro de práctica no es válido.");
    if (o.ideas.some(i => typeof i.text !== "string")) err.push("Las ideas no son válidas.");
    if (o.pieces != null && (!Array.isArray(o.pieces) || o.pieces.some(p => !p || typeof p.name !== "string" || typeof p.id !== "string" || !(p.orig >= 0) || !(p.mine >= 0) || (p.hist != null && !Array.isArray(p.hist))))) err.push("Las piezas no son válidas.");
    if (o.notes != null && (typeof o.notes !== "object" || Object.values(o.notes).some(v => typeof v !== "string"))) err.push("Las notas del diario no son válidas.");
  }
  return err;
}
export async function restoreAll(o) {
  const db = await open();
  await new Promise((res, rej) => {
    const t = db.transaction(["kv", "res", "log"], "readwrite");
    const kv = t.objectStore("kv"), rs = t.objectStore("res"), lg = t.objectStore("log");
    kv.put({ k: "settings", v: o.settings || {} }); kv.put({ k: "ideas", v: o.ideas }); kv.put({ k: "params", v: o.params || {} });
    if (o.notes && typeof o.notes === "object") kv.put({ k: "notes", v: o.notes });
    if (o.routines && typeof o.routines === "object") kv.put({ k: "routinesDone", v: o.routines });
    if (o.tempos && typeof o.tempos === "object") kv.put({ k: "tempos", v: o.tempos });
    if (o.minute && typeof o.minute === "object") kv.put({ k: "minute", v: o.minute });
    if (Array.isArray(o.pieces)) kv.put({ k: "pieces", v: o.pieces });
    rs.clear(); lg.clear();
    for (const r of o.res) { const { id, ...x } = r; rs.add(x); }
    for (const l of o.log) { const { id, ...x } = l; lg.add(x); }
    t.oncomplete = res; t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  });
}
