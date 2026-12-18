// Todo se guarda en IndexedDB (base «bateriaDB»). Nada en localStorage.
// Almacenes: rhythms (tus ritmos), songs (canciones), settings (ajustes y estado), ideas (ideas de mejora), snap (copia previa a una restauración)
const DB_NAME = "bateriaDB", DB_VER = 2; // 2: canciones
let dbp = null;
export function openDB() {
  dbp ||= new Promise((res, rej) => {
    const q = indexedDB.open(DB_NAME, DB_VER);
    q.onupgradeneeded = () => {
      const db = q.result;
      if (!db.objectStoreNames.contains("rhythms")) db.createObjectStore("rhythms", { keyPath: "id" });
      if (!db.objectStoreNames.contains("settings")) db.createObjectStore("settings", { keyPath: "k" });
      if (!db.objectStoreNames.contains("ideas")) db.createObjectStore("ideas", { keyPath: "id" });
      if (!db.objectStoreNames.contains("snap")) db.createObjectStore("snap", { keyPath: "k" });
      if (!db.objectStoreNames.contains("songs")) db.createObjectStore("songs", { keyPath: "id" }); // v2
    };
    q.onsuccess = () => res(q.result);
    q.onerror = () => rej(q.error);
    q.onblocked = () => rej(new Error("La base de datos está abierta en otra pestaña"));
  });
  return dbp;
}
const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function store(name, mode = "readonly") { return (await openDB()).transaction(name, mode).objectStore(name); }
export const getAll = async (name) => req((await store(name)).getAll());
export const get = async (name, key) => req((await store(name)).get(key));
export const put = async (name, val) => req((await store(name, "readwrite")).put(val));
export const del = async (name, key) => req((await store(name, "readwrite")).delete(key));
export async function clearAndPut(name, items) {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(name, "readwrite"), st = tx.objectStore(name);
    st.clear(); for (const it of items) st.put(it);
    tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error);
  });
}
export async function getSetting(k, def) { const r = await get("settings", k); return r ? r.v : def; }
export async function setSetting(k, v) { await put("settings", { k, v }); }
// Pedir al navegador que no borre los datos si le falta espacio
export async function persist() { try { return await navigator.storage?.persist?.(); } catch { return false; } }
