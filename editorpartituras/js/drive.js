// Fase 5b · Puente de Drive (Apps Script, versión 2). Según «Fase 2 – Seguridad puente drive» y
// «Seguridad solo para el puente»: sin contraseña maestra; la dirección y la clave del puente se guardan
// cifradas (AES-GCM) con una clave del dispositivo NO extraíble, en su propia base «pt_pte_db».
// Lo que se sube NO va cifrado (decisión del 28 nov 2026: archivos musicales, sin datos personales).
import { el, toast, dialog, confirmDialog, fmtDate, safeFileName, APP_VERSION, clamp, num } from "./util.js";
import { dbAll, getBackupState, saveBackupState } from "./db.js";
import { buildBackup, readBackupHeader, checkPdfRecord } from "./backup.js";
import { pdfIdsOf } from "./model.js";
import { BRIDGE_CODE } from "./bridgecode.js";

export const DAPP = "editorpartituras";
const FOLDER = `Apps/Backups/${DAPP}`;
const PART = 3145728; // trozos de 3 MiB (en base64 ≈ 4 MiB, por debajo del límite del puente)
const PUV = /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+\/|macros\/)s\/[\w-]+\/exec$/;
const ID = /^[0-9A-Za-z_-]{6,80}$/;
const te = new TextEncoder(), td = new TextDecoder();
const rnd = (n) => crypto.getRandomValues(new Uint8Array(n));
const u32 = (n) => { const a = new Uint8Array(4); new DataView(a.buffer).setUint32(0, n); return a; };
const hex = (u) => [...new Uint8Array(u)].map(b => b.toString(16).padStart(2, "0")).join("");
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const b64 = (u) => { let s = ""; u = new Uint8Array(u); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const ub64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const mb = (n) => n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`;
// Lo firmado debe ser ASCII: los textos con tildes viajan escapados (é), igual de válidos en JSON
const ascii = (s) => s.replace(/[\u007f-￿]/g, c => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
const slug = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^0-9A-Za-z]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "pieza";
const stamp = (t = new Date()) => { const z = (n) => String(n).padStart(2, "0"); return `${t.getFullYear()}-${z(t.getMonth() + 1)}-${z(t.getDate())}_${z(t.getHours())}-${z(t.getMinutes())}-${z(t.getSeconds())}`; };
const ms3 = (t) => String(t.getMilliseconds()).padStart(3, "0");

/* ================= Conexión guardada (pt_pte_db) ================= */
let pteP = null;
function pteDb() {
  if (!pteP) pteP = new Promise((res, rej) => {
    const q = indexedDB.open("pt_pte_db", 1);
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
const kvGet = (k) => kv("readonly", s => s.get(k));
const kvPut = (v) => kv("readwrite", s => s.put(v));
const kvDel = (k) => kv("readwrite", s => s.delete(k));

// Clave del dispositivo: AES-GCM 256 no extraíble (ni la app ni nadie puede sacarla del navegador)
async function devKey() {
  const r = await kvGet("dk");
  if (r?.k) return r.k;
  const k = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  await kvPut({ key: "dk", k });
  return k;
}
async function saveConn(c) {
  const k = await devKey(), iv = rnd(12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: u32(2) }, k, te.encode(JSON.stringify({ u: c.u, k: c.k }))));
  await kvPut({ key: "conn", iv, ct });
}
async function loadConn() {
  const r = await kvGet("conn"), d = await kvGet("dk");
  if (!r || !d?.k) return null;
  try { return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: r.iv, additionalData: u32(2) }, d.k, r.ct))); }
  catch { return null; }
}
export async function driveConnected() { try { return Boolean(await kvGet("conn")); } catch { return false; } }
// 11.18: la subida automática pasa a ser opcional y está desactivada por defecto (mode "manual").
// Al usar la app en varios equipos, una subida automática al abrir podía dejar en Drive una copia más vieja que la última.
// m18 marca que ya se aplicó el cambio: a quien la tuviera activada se le desactiva una vez; luego decide él.
const DEF_ST = { mode: "manual", keep: 5, last: 0, seen: 0, gmap: {}, m18: 1 };
export async function driveState() {
  const v = (await kvGet("st"))?.v;
  if (v && !v.m18) { v.mode = "manual"; v.m18 = 1; await kvPut({ key: "st", v: { ...DEF_ST, ...v } }); }
  return { ...DEF_ST, ...(v || {}) };
}
async function setState(o) { await kvPut({ key: "st", v: { ...(await driveState()), ...o } }); }

/* ================= Protocolo del puente ================= */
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
  bad: "El puente no entiende la petición. ¿Está actualizado a la versión 2? (Cómo crear o actualizar el puente)",
  v1: "Tu puente es de la versión 1. Actualízalo a la 2 (botón «Cómo crear o actualizar el puente»): tus otras apps seguirán funcionando igual.",
}[e] || `Error del puente (${e}${DM ? ": " + DM : ""})`);

async function putBlob(c, sub, id, bl, fin, label) {
  if (!ID.test(id)) throw new Error("Identificador de copia no válido.");
  const tot = Math.max(1, Math.ceil(bl.size / PART));
  for (let i = 0; i < tot; i++) {
    toast(`${label}… ${i + 1} de ${tot}`, 60000);
    const pt = bl.slice(i * PART, (i + 1) * PART);
    await tryCall(c, "put", { sub, id, i: i + 1, sz: pt.size }, b64(new Uint8Array(await pt.arrayBuffer())));
  }
  return tryCall(c, "fin", { sub, id, total: tot, size: bl.size, ...fin });
}
async function getBlob(c, sub, it, label) {
  const ps = [];
  for (let i = 1; i <= it.t; i++) { toast(`${label}… ${i} de ${it.t}`, 60000); ps.push(ub64((await tryCall(c, "get", { sub, id: it.id, i })).d)); }
  const bl = new Blob(ps);
  if (bl.size !== it.s) throw "miss";
  return bl;
}
const list = async (c, sub) => (await tryCall(c, "list", { sub })).l || [];
async function ping(c) {
  const j = await tryCall(c, "ping", { sub: "general" });
  if (!(num(j.v, 1) >= 2)) throw "v1";
  return j;
}

/* ================= Operaciones ================= */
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
  if (!c) { toast("No se pudo leer la conexión con Drive en este equipo. Vuelve a conectar (Más → Copias)."); return null; }
  return c;
}

// Copia general ligera: cada PDF original se sube una sola vez a «originales»; la copia lleva el resto
export async function uploadGeneral({ auto = false } = {}) {
  return withLock(async () => {
    const c = await ctx(); if (!c) return false;
    try {
      // ¿Hay en Drive una copia general más reciente que la última que este equipo subió o cargó? (otro equipo)
      const st0 = await driveState();
      toast("Comprobando Drive…", 60000);
      const newest = Math.max(0, ...(await list(c, "general")).map(x => Date.parse(x.d) || 0));
      if (newest > Math.max(st0.last || 0, st0.seen || 0) + 120000) {
        if (auto) { toast(`No se ha subido la copia automática: en Drive hay una más reciente (${fmtDate(newest)}), probablemente de otro equipo. Cárgala antes desde Más → Copias.`, 10000); return false; }
        toast("");
        if (!await confirmDialog("Hay una copia más reciente en Drive", `En Drive hay una copia general del ${fmtDate(newest)}, posterior a la última que subiste o cargaste en este equipo. Seguramente la hiciste desde otro equipo. Si subes ahora, la tuya será la más nueva aunque le falte lo que hiciste allí (la otra no se borra, sigue en la lista). Lo normal es cargarla primero: Más → Copias → Ver copias y piezas en Drive.`, "Subir igualmente", true)) return false;
      }
      toast(auto ? "Copia automática a Drive…" : "Preparando copia…", 60000);
      const pieces = await dbAll("pieces");
      const { blob, pdfRecs } = await buildBackup(pieces, { includeMeta: true, light: true });
      const have = new Map((await list(c, "originales")).map(x => [x.id, x]));
      let n = 0;
      for (const r of pdfRecs) {
        if (have.get(r.id)?.s === r.blob.size) continue;
        n++;
        await putBlob(c, "originales", r.id, r.blob, { name: r.name, keep: 0 }, `Subiendo PDF original ${n}`);
        have.set(r.id, { id: r.id, s: r.blob.size });
      }
      const now = new Date(), st = await driveState();
      const id = `g_${stamp(now)}-${ms3(now)}_v${APP_VERSION.replace(/[^0-9A-Za-z-]/g, "-")}`;
      const j = await putBlob(c, "general", id, blob, { name: `partituras_general_${stamp(now)}.ptbak`, keep: clamp(st.keep, 2, 50) }, "Subiendo copia general");
      // PDF originales que ya no usa ninguna copia: solo si sé qué usa cada copia que queda (si no, no se borra nada)
      const gmap = { ...st.gmap, [id]: pdfRecs.map(r => r.id) };
      const gll = await list(c, "general"), gl = gll.map(x => x.id);
      const mine = Date.parse(gll.find(x => x.id === id)?.d) || now.getTime(); // fecha que Drive le pone a la copia recién subida
      const kept = Object.fromEntries(gl.filter(g => gmap[g]).map(g => [g, gmap[g]]));
      let freed = 0;
      if (gl.every(g => kept[g])) {
        const used = new Set([...Object.values(kept).flat(), ...pieces.flatMap(pdfIdsOf)]);
        for (const x of have.keys()) if (!used.has(x)) { try { await tryCall(c, "del", { sub: "originales", id: x }); freed++; } catch (e) { console.warn("del", x, e); } }
      }
      await setState({ last: now.getTime(), seen: Math.max(mine, (await driveState()).seen || 0), gmap: kept });
      await saveBackupState({ ...(await getBackupState()), lastBackup: now.getTime(), changes: 0, dchg: 0 });
      toast(`Copia subida a Drive ✓ (${mb(blob.size)}${n ? ` + ${n} PDF original(es)` : ""}${j.trashed ? ` · ${j.trashed} copia(s) antigua(s) a la papelera` : ""}${freed ? ` · ${freed} PDF sin uso a la papelera` : ""})`, 6000);
      return true;
    } catch (e) {
      console.error(e);
      toast("No se pudo subir la copia. Tus datos no han cambiado. " + driveErr(e), 9000);
      return false;
    }
  });
}

// Pieza suelta (.ptbak completa, con sus PDF): una por pieza; al volver a guardarla se sustituye
export async function uploadPiece(piece) {
  return withLock(async () => {
    const c = await ctx(); if (!c) return false;
    try {
      toast("Preparando pieza…", 60000);
      const blob = await buildBackup([piece], { includeMeta: false });
      const pid = piece.id.replace(/[^0-9A-Za-z_-]/g, "").slice(-30);
      const id = `pz_${slug(piece.title)}_${pid}`;
      await putBlob(c, "piezas", id, blob, { name: piece.title, keep: 0 }, "Subiendo pieza");
      for (const x of await list(c, "piezas")) if (x.id !== id && x.id.endsWith(`_${pid}`)) { try { await tryCall(c, "del", { sub: "piezas", id: x.id }); } catch { /* nada */ } }
      toast(`«${piece.title}» guardada en Drive ✓ (${mb(blob.size)})`, 5000);
      return true;
    } catch (e) { console.error(e); toast("No se pudo guardar en Drive. " + driveErr(e), 9000); return false; }
  });
}

// PDF exportado: se junta en un solo archivo, para verlo o imprimirlo desde Drive
export async function uploadPdf(piece, bytes) {
  return withLock(async () => {
    const c = await ctx(); if (!c) return false;
    try {
      const file = `${safeFileName(piece.title)}.pdf`;
      const id = `pdf_${piece.id.replace(/[^0-9A-Za-z_-]/g, "").slice(-40)}`;
      await putBlob(c, "pdf", id, new Blob([bytes], { type: "application/pdf" }), { file, mime: "application/pdf", name: file }, "Subiendo PDF");
      toast(`PDF en Drive ✓ ${FOLDER}/pdf/${file}`, 6000);
      return true;
    } catch (e) { console.error(e); toast("No se pudo subir el PDF. " + driveErr(e), 9000); return false; }
  });
}

/* ================= Pantalla «Drive»: ver y cargar ================= */
// hooks: { restoreFile(file, {extraPdfs}) → bool, importPieces([File]) }
export async function openDriveList(hooks) {
  let c = await driveConnected() ? await ctx() : await askConn("Cargar desde Drive", "Escribe la dirección y la clave del puente (las mismas que en el otro equipo).");
  if (!c) return;
  const fresh = !(await driveConnected());
  let gen, pcs;
  try { toast("Buscando en Drive…", 60000); [gen, pcs] = await Promise.all([list(c, "general"), list(c, "piezas")]); toast(""); }
  catch (e) { toast(driveErr(e), 8000); return; }
  let pick = null;
  const row = (it, kind, title, sub) => el("div", { class: "drv-row" },
    el("div", { class: "drv-info" }, el("b", { text: title }), el("span", { class: "muted small", text: sub })),
    el("button", { class: "btn small primary", type: "button", text: "Cargar", onclick: (e) => { pick = { it, kind, act: "load" }; e.target.closest(".modal-card").querySelector(".modal-header .modal-close").click(); } }),
    el("button", { class: "btn small danger", type: "button", text: "🗑", title: "Borrar de Drive (va a la papelera de Drive)", onclick: (e) => { pick = { it, kind, act: "del" }; e.target.closest(".modal-card").querySelector(".modal-header .modal-close").click(); } }));
  const body = el("div", { class: "drv-list" },
    el("p", { class: "muted small", text: `${FOLDER} · lo más reciente primero` }),
    el("h4", { text: `Copias generales (${gen.length})` }),
    gen.length ? gen.map(it => row(it, "general", fmtDate(Date.parse(it.d)), `${mb(it.s)} · sin los PDF originales, que se traen aparte si te faltan`)) : el("p", { class: "muted", text: "Aún no hay copias generales." }),
    el("h4", { text: `Piezas (${pcs.length})` }),
    pcs.length ? pcs.map(it => row(it, "piezas", it.n || it.id, `${fmtDate(Date.parse(it.d))} · ${mb(it.s)}`)) : el("p", { class: "muted", text: "Aún no hay piezas guardadas en Drive." }));
  await dialog({ title: "☁️ Drive", help: "copias", body, wide: true });
  if (!pick) return;
  const { it, kind, act } = pick;
  if (act === "del") {
    if (await confirmDialog("Borrar de Drive", `¿Borrar ${kind === "general" ? "la copia del " + fmtDate(Date.parse(it.d)) : "«" + (it.n || it.id) + "»"} de Drive? Va a la papelera de Drive (se puede recuperar unos 30 días).`, "Borrar", true)) {
      try { await tryCall(c, "del", { sub: kind, id: it.id }); toast("Borrada de Drive"); } catch (e) { toast(driveErr(e), 8000); }
    }
    return openDriveList(hooks);
  }
  const ok = await withLock(async () => {
    try {
      const bl = await getBlob(c, kind, it, "Descargando de Drive");
      if (kind === "piezas") { await hooks.importPieces([new File([bl], `${safeFileName(it.n || "pieza")}.ptbak`)]); return true; }
      // copia general ligera: traer los PDF originales que falten en este equipo (todo se comprueba antes de escribir)
      const h = await readBackupHeader(bl);
      const local = new Set((await dbAll("pdfs")).map(p => p.id));
      const need = (Array.isArray(h.pdfRefs) ? h.pdfRefs : []).filter(r => r && typeof r.id === "string" && !local.has(r.id));
      const extra = [];
      if (need.length) {
        const orig = new Map((await list(c, "originales")).map(x => [x.id, x]));
        let i = 0;
        for (const r of need) {
          const o = orig.get(r.id);
          if (!o) throw new Error(`En Drive falta el PDF original «${r.name || r.id}». No se ha tocado nada.`);
          const pb = await getBlob(c, "originales", o, `PDF original ${++i} de ${need.length}`);
          extra.push(await checkPdfRecord(r, pb));
        }
      }
      toast("");
      const done = await hooks.restoreFile(new File([bl], `${it.id}.ptbak`), { extraPdfs: extra });
      if (done && !fresh) await setState({ seen: Math.max((await driveState()).seen || 0, Date.parse(it.d) || 0) });
      return done;
    } catch (e) { console.error(e); toast("No se pudo cargar. No se ha tocado nada. " + driveErr(e), 9000); return false; }
  });
  if (ok && fresh && await confirmDialog("Guardar la conexión", "¿Guardar la conexión con Drive en este equipo? Así podrás subir copias y piezas desde aquí.", "Guardar")) {
    await saveConn(c); toast("Conexión guardada");
    if (kind === "general") await setState({ seen: Date.parse(it.d) || 0 });
  }
}

/* ================= Conectar, probar, desconectar ================= */
function connForm(intro, u = "", keyNote = "") {
  const uIn = el("input", { type: "url", class: "full", value: u, placeholder: "https://script.google.com/macros/s/…/exec", autocomplete: "off", id: "drU" });
  const kIn = el("input", { type: "password", class: "full", placeholder: keyNote || "Clave del puente (16 caracteres o más)", autocomplete: "off", id: "drK" });
  return el("div", {},
    el("p", { class: "muted small", text: intro }),
    el("div", { class: "field" }, el("label", { text: "Dirección del puente (termina en /exec)" }), uIn),
    el("div", { class: "field" }, el("label", { text: "Clave del puente" }), kIn));
}
async function askConn(title, intro) {
  const v = await dialog({ title, body: connForm(intro), buttons: [{ label: "Cancelar", value: null }, { label: "Continuar", primary: true, value: c => ({ u: c.querySelector("#drU").value.trim(), k: c.querySelector("#drK").value.trim() }) }] });
  if (!v) return null;
  if (!PUV.test(v.u)) { toast(driveErr("url"), 6000); return null; }
  if (v.k.length < 16) { toast("La clave del puente tiene al menos 16 caracteres.", 6000); return null; }
  return v;
}
export async function driveConnect() {
  const old = await loadConn();
  const box = connForm("Crea el puente una sola vez (o actualiza el de tus otras apps a la versión 2) con «Cómo crear o actualizar el puente» y pega aquí su dirección y su clave. Es el mismo puente para todas tus apps; esta usa la carpeta " + FOLDER + ".", old?.u || "", old ? "(vacío = la misma clave de ahora)" : "");
  box.append(el("div", { class: "row" }, el("button", { class: "btn small", type: "button", text: "Generar una clave nueva", onclick: async () => {
    const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", k = [...rnd(32)].map(x => A[x & 31]).join(""), inp = box.querySelector("#drK");
    inp.type = "text"; inp.value = k;
    try { await navigator.clipboard.writeText(k); toast("Clave copiada. Pégala en Apps Script como propiedad SECRET.", 6000); } catch { toast("Copia la clave de la casilla y pégala en Apps Script como propiedad SECRET.", 6000); }
  } })),
  el("p", { class: "muted small", text: "Solo hace falta una clave nueva si estás creando el puente. Si ya lo tienes en tus otras apps, usa la misma dirección y la misma clave. La clave nunca se envía: solo firma las peticiones. Aquí se guarda cifrada y no se vuelve a mostrar." }));
  const v = await dialog({ title: "Conectar con Drive", help: "copias", body: box, buttons: [{ label: "Cancelar", value: null }, { label: "Probar y guardar", primary: true, value: c => ({ u: c.querySelector("#drU").value.trim(), k: c.querySelector("#drK").value.trim() || old?.k || "" }) }] });
  if (!v) return false;
  if (!PUV.test(v.u)) { toast(driveErr("url"), 7000); return false; }
  if (v.k.length < 16) { toast("La clave debe tener al menos 16 caracteres (usa «Generar una clave nueva» si creas el puente).", 7000); return false; }
  toast("Probando conexión…", 60000);
  try { const j = await ping(v); await saveConn(v); toast(`Conectado ✓ ${j.folder.replace(/\/general$/, "")}`, 5000); return true; }
  catch (e) { toast(driveErr(e), 9000); return false; }
}
export async function driveTest() {
  const c = await ctx(); if (!c) return;
  toast("Probando conexión…", 60000);
  try { const j = await ping(c); toast(`Conexión correcta ✓ (puente versión ${j.v}) · ${j.folder.replace(/\/general$/, "")}`, 6000); }
  catch (e) { toast(driveErr(e), 9000); }
}
export async function driveDisconnect() {
  if (!await confirmDialog("Desconectar Drive", "¿Quitar la conexión con Drive de este equipo? Lo que ya está en Drive no se borra.", "Desconectar", true)) return false;
  await kvDel("conn"); toast("Desconectado"); return true;
}
export async function driveSetState(o) { await setState(o); }

// Al abrir la app: copia automática solo si el usuario la activó (diaria o semanal) y ha habido cambios
export async function driveAutoDue() {
  if (!await driveConnected()) return false;
  const st = await driveState();
  if (st.mode === "manual") return false;
  const bs = await getBackupState();
  if (!((bs.dchg ?? bs.changes ?? 0) > 0)) return false;
  return Date.now() - (st.last || 0) > (st.mode === "weekly" ? 7 : 1) * 86400000 - 3600000;
}

export function bridgeHelp() {
  const ta = el("textarea", { class: "full mono", rows: 6, readonly: true });
  ta.value = BRIDGE_CODE;
  const body = el("div", { class: "help-steps" },
    el("p", {}, el("b", { text: "Si ya tienes el puente de tus otras apps" }), " (lo normal): no crees otro. Actualízalo a la versión 2, que sigue sirviendo igual a las demás apps:"),
    el("ol", {},
      el("li", { text: "Entra en script.google.com con la cuenta de las copias y abre el proyecto del puente." }),
      el("li", { text: "Borra el código y pega el de abajo («Copiar código del puente»). Guarda." }),
      el("li", { text: "Implementar › Gestionar implementaciones › ✎ Editar › Versión: «Nueva versión» › Implementar. La dirección /exec y la clave SECRET no cambian." }),
      el("li", { text: "Aquí: Conectar con Drive, con la misma dirección y la misma clave." })),
    el("p", {}, el("b", { text: "Si aún no tienes puente:" })),
    el("ol", {},
      el("li", { text: "script.google.com › Nuevo proyecto › pega el código." }),
      el("li", { text: "Engranaje Configuración del proyecto › Propiedades de la secuencia de comandos › añade SECRET con la clave (Conectar con Drive › Generar una clave nueva)." }),
      el("li", { text: "Implementar › Nueva implementación › Aplicación web: ejecutar como Yo, acceso Cualquier usuario. Autoriza los permisos («aplicación no verificada» › Avanzado › Ir a… es normal: es tu script)." }),
      el("li", { text: "Copia la dirección que termina en /exec y pégala en Conectar con Drive." })),
    el("p", { class: "muted small", text: `En Drive quedará ${FOLDER} con general/ (copias completas sin los PDF), originales/ (cada PDF una sola vez), piezas/ (piezas sueltas) y pdf/ (PDF exportados, para verlos o imprimirlos). Los nombres de los menús de Google pueden variar un poco.` }),
    ta);
  return dialog({ title: "Cómo crear o actualizar el puente (versión 2)", body, wide: true, buttons: [
    { label: "Cerrar", value: null },
    { label: "Copiar código del puente", primary: true, value: () => { navigator.clipboard?.writeText(BRIDGE_CODE).then(() => toast("Código copiado")).catch(() => { ta.select(); toast("Selecciona el texto y cópialo (Ctrl+C)"); }); return null; } },
  ] });
}
