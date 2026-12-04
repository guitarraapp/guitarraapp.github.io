// Fase 5 · Copia en Drive con el puente de Apps Script (versión 2), el mismo de tus otras apps.
// - Carpeta en Drive: Mi unidad/Apps/Backups/gimnasio/general
// - La dirección y la clave del puente se guardan cifradas (AES-GCM) con una clave del dispositivo
//   NO extraíble, en su propia base «gm_pte_db». Nunca en texto claro.
// - Lo que se sube va cifrado (cabecera GMENC1): clave sacada de la clave del puente (PBKDF2 250000),
//   así se abre en cualquier equipo conectado al mismo puente sin pedir nada más.
// - Subir es MANUAL por defecto. La subida automática es opcional y viene desactivada.
import { el, toast, dialog, confirmDialog, fmtDate, APP_VERSION, clamp } from "./util.js";
import { exportAll, validate, kvGet, kvSet } from "./db.js";
import { BRIDGE_CODE } from "./bridgecode.js";

export const DAPP = "gimnasio";
export const FOLDER = `Apps/Backups/${DAPP}`;
const SUB = "general";
const PART = 3145728; // trozos de 3 MiB
const PUV = /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+\/|macros\/)s\/[\w-]+\/exec$/;
const ID = /^[0-9A-Za-z_-]{6,80}$/;
const MAGIC = "GMENC1\n";
const te = new TextEncoder(), td = new TextDecoder();
const rnd = (n) => crypto.getRandomValues(new Uint8Array(n));
const u32 = (n) => { const a = new Uint8Array(4); new DataView(a.buffer).setUint32(0, n); return a; };
const hex = (u) => [...new Uint8Array(u)].map(b => b.toString(16).padStart(2, "0")).join("");
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const b64 = (u) => { let s = ""; u = new Uint8Array(u); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const ub64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const kb = (n) => n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`;
const ascii = (s) => s.replace(/[\u007f-￿]/g, c => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
const stamp = (t = new Date()) => { const z = (n) => String(n).padStart(2, "0"); return `${t.getFullYear()}-${z(t.getMonth() + 1)}-${z(t.getDate())}_${z(t.getHours())}-${z(t.getMinutes())}-${z(t.getSeconds())}`; };
const when = (t) => `${fmtDate(t)} ${new Date(t).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}`;

/* ============ Conexión guardada (gm_pte_db) ============ */
let pteP = null;
function pteDb() {
  if (!pteP) pteP = new Promise((res, rej) => {
    const q = indexedDB.open("gm_pte_db", 1);
    q.onupgradeneeded = () => { if (!q.result.objectStoreNames.contains("kv")) q.result.createObjectStore("kv", { keyPath: "key" }); };
    q.onsuccess = () => res(q.result);
    q.onerror = () => rej(q.error);
  });
  return pteP;
}
async function kv(mode, fn) {
  const db = await pteDb();
  return new Promise((res, rej) => {
    const tx = db.transaction("kv", mode), r = fn(tx.objectStore("kv"));
    tx.oncomplete = () => res(r?.result); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error);
  });
}
const pGet = (k) => kv("readonly", s => s.get(k));
const pPut = (v) => kv("readwrite", s => s.put(v));
const pDel = (k) => kv("readwrite", s => s.delete(k));

async function devKey() {
  const r = await pGet("dk");
  if (r?.k) return r.k;
  const k = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  await pPut({ key: "dk", k });
  return k;
}
async function saveConn(c) {
  const k = await devKey(), iv = rnd(12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: u32(2) }, k, te.encode(JSON.stringify({ u: c.u, k: c.k }))));
  await pPut({ key: "conn", iv, ct });
}
async function loadConn() {
  const r = await pGet("conn"), d = await pGet("dk");
  if (!r || !d?.k) return null;
  try { return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: r.iv, additionalData: u32(2) }, d.k, r.ct))); }
  catch { return null; }
}
export async function driveConnected() { try { return Boolean(await pGet("conn")); } catch { return false; } }

// mode: manual (por defecto) | daily | weekly · keep: copias que se guardan en Drive · last: última subida desde este equipo
// seen: fecha de la copia más reciente de Drive que este equipo conoce (subida o cargada)
const DEF_ST = { mode: "manual", keep: 10, last: 0, seen: 0 };
export async function driveState() { return { ...DEF_ST, ...((await pGet("st"))?.v || {}) }; }
export async function driveSetState(o) { await pPut({ key: "st", v: { ...(await driveState()), ...o } }); }

/* ============ Cifrado de la copia (GMENC1) ============ */
async function fileKey(secret, salt) {
  const base = await crypto.subtle.importKey("raw", te.encode(secret), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 250000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
async function seal(obj, secret) {
  const salt = rnd(16), iv = rnd(12), k = await fileKey(secret, salt);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: te.encode(MAGIC) }, k, te.encode(JSON.stringify(obj))));
  return new Blob([te.encode(MAGIC), salt, iv, ct], { type: "application/octet-stream" });
}
async function unseal(blob, secret) {
  const u = new Uint8Array(await blob.arrayBuffer()), m = te.encode(MAGIC);
  if (u.length < m.length + 28 || td.decode(u.subarray(0, m.length)) !== MAGIC) throw new Error("No es una copia del Gimnasio.");
  const salt = u.subarray(m.length, m.length + 16), iv = u.subarray(m.length + 16, m.length + 28), ct = u.subarray(m.length + 28);
  try { return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv, additionalData: m }, await fileKey(secret, salt), ct))); }
  catch { throw new Error("No se pudo abrir la copia: se hizo con otra clave del puente o está dañada."); }
}

/* ============ Protocolo del puente ============ */
let DM = "";
const hmac = async (k, m) => hex(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", te.encode(k), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]), te.encode(m)));
const sha = async (s) => hex(await crypto.subtle.digest("SHA-256", te.encode(s)));
async function call(c, a, pr, d) {
  if (!PUV.test(c.u)) throw "url";
  const ts = Date.now(), n = hex(rnd(16)), ps = ascii(JSON.stringify(pr || {})), dh = d ? await sha(d) : "";
  const s = await hmac(c.k, ["1", a, DAPP, ts, n, ps, dh].join("|"));
  let r, j;
  try { r = await fetch(c.u, { method: "POST", body: JSON.stringify({ v: 1, a, app: DAPP, ts, n, ps, d: d || "", s }), redirect: "follow", credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store" }); }
  catch { throw "net"; }
  try { j = await r.json(); } catch { throw "resp"; }
  if (!j || !j.ok) { DM = (j && j.m) || ""; throw (j && j.e) || "int"; }
  return j;
}
async function tryCall(c, a, pr, d) {
  for (let t = 0; ; t++) {
    try { return await call(c, a, pr, d); }
    catch (e) { if ((e === "net" || e === "resp" || e === "busy") && t < 2) { await sleep(1500 * (t + 1)); continue; } throw e; }
  }
}
export const driveErr = (e) => typeof e !== "string" ? (e?.message || String(e)) : ({
  url: "La dirección del puente no es válida (debe ser https://script.google.com/…/exec).",
  net: "Sin conexión, o la dirección del puente no responde.",
  resp: "El puente no devolvió una respuesta válida. Revisa que la dirección termina en /exec y que la implementación es para «Cualquier usuario».",
  auth: "La clave del puente no coincide con la propiedad SECRET de Apps Script.",
  ts: "La hora de este equipo no coincide con la de Google: activa la fecha y hora automáticas.",
  rep: "Petición repetida: inténtalo otra vez.",
  nosecret: "Al puente le falta la propiedad SECRET (o tiene menos de 16 caracteres).",
  busy: "El puente está ocupado: inténtalo en un minuto.",
  big: "Trozo demasiado grande para el puente.",
  app: "Nombre de carpeta no válido.",
  nf: "No se encontró esa copia en Drive.",
  sz: "Un trozo llegó incompleto: inténtalo otra vez.",
  miss: "La copia en Drive está incompleta: inténtalo otra vez.",
  bad: "El puente no entiende la petición. ¿Está actualizado a la versión 2?",
  v1: "Tu puente es de la versión 1. Actualízalo a la 2 («Cómo crear o actualizar el puente»): tus otras apps seguirán funcionando igual.",
}[e] || `Error del puente (${e}${DM ? ": " + DM : ""})`);

async function putBlob(c, id, bl, fin, label) {
  if (!ID.test(id)) throw new Error("Identificador de copia no válido.");
  const tot = Math.max(1, Math.ceil(bl.size / PART));
  for (let i = 0; i < tot; i++) {
    toast(`${label}… ${tot > 1 ? `${i + 1} de ${tot}` : ""}`, 60000);
    const pt = bl.slice(i * PART, (i + 1) * PART);
    await tryCall(c, "put", { sub: SUB, id, i: i + 1, sz: pt.size }, b64(new Uint8Array(await pt.arrayBuffer())));
  }
  return tryCall(c, "fin", { sub: SUB, id, total: tot, size: bl.size, ...fin });
}
async function getBlob(c, it) {
  const ps = [];
  for (let i = 1; i <= it.t; i++) { toast(`Descargando de Drive… ${it.t > 1 ? `${i} de ${it.t}` : ""}`, 60000); ps.push(ub64((await tryCall(c, "get", { sub: SUB, id: it.id, i })).d)); }
  const bl = new Blob(ps);
  if (bl.size !== it.s) throw "miss";
  return bl;
}
const list = async (c) => (await tryCall(c, "list", { sub: SUB })).l || [];
async function ping(c) {
  const j = await tryCall(c, "ping", { sub: SUB });
  if (!(Number(j.v) >= 2)) throw "v1";
  return j;
}

let BUSY = false;
async function withLock(fn) {
  if (BUSY) { toast("Ya hay una operación con Drive en curso"); return null; }
  BUSY = true;
  let wl = null;
  try { wl = await navigator.wakeLock?.request("screen"); } catch { /* sin bloqueo de pantalla */ }
  try { return await fn(); } finally { BUSY = false; try { wl?.release(); } catch { /* nada */ } }
}
async function ctx() {
  const c = await loadConn();
  if (!c) { toast("No se pudo leer la conexión con Drive en este equipo. Vuelve a conectar (Más → Copia de seguridad).", 7000); return null; }
  return c;
}

/* ============ Subir ============ */
export async function uploadNow({ auto = false } = {}) {
  return withLock(async () => {
    const c = await ctx(); if (!c) return false;
    try {
      const st0 = await driveState();
      toast("Comprobando Drive…", 60000);
      const newest = Math.max(0, ...(await list(c)).map(x => Date.parse(x.d) || 0));
      if (newest > Math.max(st0.last || 0, st0.seen || 0) + 120000) {
        if (auto) { toast(`No se ha subido la copia automática: en Drive hay una más reciente (${when(newest)}), seguramente de otro equipo. Cárgala antes desde Más → Copia de seguridad.`, 10000); return false; }
        toast("");
        if (!await confirmDialog("Hay una copia más reciente en Drive", `En Drive hay una copia del ${when(newest)}, posterior a la última que subiste o cargaste en este equipo. Seguramente la hiciste desde otro equipo. Si subes ahora, la tuya pasa a ser la más nueva aunque le falte lo que hiciste allí (la otra no se borra). Lo normal es cargarla primero: «Ver copias en Drive».`, "Subir igualmente", true)) return false;
      }
      toast(auto ? "Copia automática a Drive…" : "Preparando copia…", 60000);
      const data = await exportAll();
      const blob = await seal(data, c.k);
      const now = new Date();
      const id = `g_${stamp(now)}_v${APP_VERSION.replace(/[^0-9A-Za-z-]/g, "-")}`;
      const j = await putBlob(c, id, blob, { name: `gimnasio_${stamp(now)}.gmbak`, keep: clamp(st0.keep, 2, 50) }, "Subiendo copia");
      const mine = Date.parse((await list(c)).find(x => x.id === id)?.d) || now.getTime();
      await driveSetState({ last: now.getTime(), seen: Math.max(mine, (await driveState()).seen || 0) });
      await kvSet("backup", { last: now.getTime(), changes: 0 });
      toast(`Copia subida a Drive ✓ (${kb(blob.size)}${j.trashed ? ` · ${j.trashed} antigua(s) a la papelera` : ""})`, 6000);
      return true;
    } catch (e) {
      console.error(e);
      toast("No se pudo subir la copia. Tus datos no han cambiado. " + driveErr(e), 9000);
      return false;
    }
  });
}

// Al abrir: solo si el usuario activó la subida automática (diaria o semanal) y hay datos nuevos
export async function driveAutoDue() {
  if (!await driveConnected()) return false;
  const st = await driveState();
  if (st.mode === "manual") return false;
  const bk = await kvGet("backup", { last: 0, changes: 0 });
  if (!((bk.changes || 0) > 0)) return false;
  return Date.now() - (st.last || 0) > (st.mode === "weekly" ? 7 : 1) * 864e5 - 3600000;
}

/* ============ Ver y cargar ============ */
// restore(obj) → true si se restauró (lo hace la pantalla de copias: confirma, descarga lo actual y sustituye)
export async function openDriveList(restore) {
  const connected = await driveConnected();
  let c = connected ? await ctx() : await askConn("Cargar desde Drive", "Escribe la dirección y la clave del puente (las mismas que en tus otras apps o en el otro equipo).");
  if (!c) return;
  let items;
  try { toast("Buscando en Drive…", 60000); items = await list(c); toast(""); }
  catch (e) { toast(driveErr(e), 8000); return; }
  let pick = null;
  const row = (it) => el("div", { class: "drv-row" },
    el("div", { class: "drv-info" }, el("b", { text: when(Date.parse(it.d)) }), el("span", { class: "muted small", text: `${kb(it.s)}${/_v([\d-]+)$/.test(it.id) ? ` · versión ${it.id.match(/_v([\d-]+)$/)[1].replace(/-/g, ".")}` : ""}` })),
    el("button", { class: "btn small primary", type: "button", text: "Cargar", onclick: (e) => { pick = { it, act: "load" }; e.target.closest(".modal-card").closeWith(null); } }),
    el("button", { class: "btn small danger", type: "button", text: "🗑", title: "Borrar de Drive", "aria-label": "Borrar de Drive", onclick: (e) => { pick = { it, act: "del" }; e.target.closest(".modal-card").closeWith(null); } }));
  await dialog({ title: "☁️ Copias en Drive", help: "copia", wide: true, body: el("div", {},
    el("p", { class: "muted small", text: `${FOLDER} · la más reciente primero` }),
    items.length ? items.map(row) : el("p", { class: "muted", text: "Aún no hay copias en Drive." })) });
  if (!pick) return;
  const { it, act } = pick;
  if (act === "del") {
    if (await confirmDialog("Borrar de Drive", `¿Borrar la copia del ${when(Date.parse(it.d))}? Va a la papelera de Drive (se puede recuperar unos 30 días).`, "Borrar", true)) {
      try { await tryCall(c, "del", { sub: SUB, id: it.id }); toast("Borrada de Drive"); } catch (e) { toast(driveErr(e), 8000); }
    }
    return openDriveList(restore);
  }
  let o = null;
  const got = await withLock(async () => {
    try { o = await unseal(await getBlob(c, it), c.k); toast(""); return true; }
    catch (e) { console.error(e); toast("No se pudo cargar. No se ha tocado nada. " + driveErr(e), 9000); return false; }
  });
  if (!got) return;
  const errs = validate(o);
  if (errs.length) { await dialog({ title: "No se puede cargar", body: el("ul", {}, ...errs.map(x => el("li", { text: x }))) }); return; }
  const done = await restore(o, `de Drive del ${when(Date.parse(it.d))}`);
  if (!done) return;
  if (connected) await driveSetState({ seen: Math.max((await driveState()).seen || 0, Date.parse(it.d) || 0) });
  else if (await confirmDialog("Guardar la conexión", "¿Guardar la conexión con Drive en este equipo? Así podrás subir copias desde aquí.", "Guardar")) {
    await saveConn(c); await driveSetState({ seen: Date.parse(it.d) || 0 }); toast("Conexión guardada");
  }
}

/* ============ Conectar, probar, desconectar ============ */
function connForm(intro, u = "", keyNote = "") {
  return el("div", {},
    el("p", { class: "muted small", text: intro }),
    el("label", { class: "field" }, el("span", { text: "Dirección del puente (termina en /exec)" }),
      el("input", { type: "url", class: "full", value: u, placeholder: "https://script.google.com/macros/s/…/exec", autocomplete: "off", id: "drU" })),
    el("label", { class: "field" }, el("span", { text: "Clave del puente" }),
      el("input", { type: "password", class: "full", placeholder: keyNote || "Clave del puente (16 caracteres o más)", autocomplete: "off", id: "drK" })));
}
const readForm = (card, oldK = "") => ({ u: card.querySelector("#drU").value.trim(), k: card.querySelector("#drK").value.trim() || oldK });
async function askConn(title, intro) {
  const v = await dialog({ title, help: "copia", body: connForm(intro), buttons: [{ label: "Cancelar", value: null }, { label: "Continuar", primary: true, value: (card) => readForm(card) }] });
  if (!v) return null;
  if (!PUV.test(v.u)) { toast(driveErr("url"), 6000); return null; }
  if (v.k.length < 16) { toast("La clave del puente tiene al menos 16 caracteres.", 6000); return null; }
  return v;
}
export async function driveConnect() {
  const old = await loadConn();
  const box = connForm(`Usa el mismo puente que tus otras apps (versión 2): pega su dirección y su clave. Esta app guarda sus copias en ${FOLDER}.`, old?.u || "", old ? "(vacío = la misma clave de ahora)" : "");
  box.append(el("p", { class: "muted small", text: "La clave nunca se envía: solo firma las peticiones y cifra la copia. Aquí se guarda cifrada y no se vuelve a mostrar." }));
  const v = await dialog({ title: "Conectar con Drive", help: "copia", body: box, buttons: [{ label: "Cancelar", value: null }, { label: "Probar y guardar", primary: true, value: (card) => readForm(card, old?.k || "") }] });
  if (!v) return false;
  if (!PUV.test(v.u)) { toast(driveErr("url"), 7000); return false; }
  if (v.k.length < 16) { toast("La clave debe tener al menos 16 caracteres.", 7000); return false; }
  toast("Probando conexión…", 60000);
  try { await ping(v); await saveConn(v); toast(`Conectado ✓ ${FOLDER}`, 5000); return true; }
  catch (e) { toast(driveErr(e), 9000); return false; }
}
export async function driveTest() {
  const c = await ctx(); if (!c) return;
  toast("Probando conexión…", 60000);
  try { const j = await ping(c); toast(`Conexión correcta ✓ (puente versión ${j.v}) · ${FOLDER}`, 6000); }
  catch (e) { toast(driveErr(e), 9000); }
}
export async function driveDisconnect() {
  if (!await confirmDialog("Desconectar Drive", "¿Quitar la conexión con Drive de este equipo? Las copias que ya están en Drive no se borran.", "Desconectar", true)) return false;
  await pDel("conn"); toast("Desconectado"); return true;
}

export function bridgeHelp() {
  const ta = el("textarea", { class: "full mono", rows: 6, readonly: true });
  ta.value = BRIDGE_CODE;
  const body = el("div", { class: "hz" },
    el("p", {}, el("b", { text: "Si ya tienes el puente de tus otras apps" }), " (lo normal): no crees otro. Si es de la versión 1, actualízalo a la 2 (las demás apps siguen funcionando igual):"),
    el("ol", {},
      el("li", { text: "Entra en script.google.com con la cuenta de las copias y abre el proyecto del puente." }),
      el("li", { text: "Borra el código y pega el de abajo («Copiar código del puente»). Guarda." }),
      el("li", { text: "Implementar › Gestionar implementaciones › ✎ Editar › Versión: «Nueva versión» › Implementar. La dirección /exec y la clave SECRET no cambian." }),
      el("li", { text: "Aquí: Conectar con Drive, con la misma dirección y la misma clave." })),
    el("p", {}, el("b", { text: "Si aún no tienes puente:" })),
    el("ol", {},
      el("li", { text: "script.google.com › Nuevo proyecto › pega el código." }),
      el("li", { text: "Configuración del proyecto (engranaje) › Propiedades de la secuencia de comandos › añade SECRET con una clave larga (32 caracteres o más)." }),
      el("li", { text: "Implementar › Nueva implementación › Aplicación web: ejecutar como Yo, acceso Cualquier usuario. Autoriza los permisos («aplicación no verificada» › Avanzado › Ir a… es normal: es tu script)." }),
      el("li", { text: "Copia la dirección que termina en /exec y pégala en Conectar con Drive." })),
    el("p", { class: "muted small", text: `En Drive quedará ${FOLDER}/general con una carpeta por copia. Los nombres de los menús de Google pueden variar un poco.` }),
    ta);
  return dialog({ title: "Cómo crear o actualizar el puente (versión 2)", wide: true, body, buttons: [
    { label: "Cerrar", value: null },
    { label: "Copiar código del puente", primary: true, value: () => { navigator.clipboard?.writeText(BRIDGE_CODE).then(() => toast("Código copiado")).catch(() => { ta.select(); toast("Selecciona el texto y cópialo"); }); return undefined; } },
  ] });
}

export { when as driveWhen };
