// Fase 6: sección IA. Prompts guardados y canciones devueltas por la IA convertidas en cajas de acordes
// editables (acorde, letra con la sílaba del pulso 1 en negrita, pulsos y rasgueo dentro de cada caja),
// con el original detrás. Lee el formato de la «hoja de compases» y también «ptcancion».
// No habla con ninguna IA: se copia el prompt, se adjuntan las hojas y se pega la respuesta.
import { el, uid, toast, dialog, confirmDialog, clamp, num, downloadBlob, safeFileName, fmtDate } from "./util.js";
import { dbGet, dbPut, dbTx, bumpChanges } from "./db.js";
import { newPiece, blankPage, A4, sanitizePiece, sanitizePractice, TS_RE, getPiece } from "./model.js";
import { sanitizeBoxesObj, sanitizeEntry, sanitizeCell, boxesLayout, textToStrum, parseTs, JUMPS, wrapRuns } from "./music.js";
import { openPdfBytes, pageInfo, destroyDoc } from "./pdfjs.js";
import { prepareImage } from "./images.js";
import { cropDialog, processImage, imagePage } from "./photo.js";
import { checkPdfBytes } from "./model.js";
import { pieceThumb } from "./thumbs.js";
import { exportPiecePdf } from "./exportpdf.js";
import { wireTagInput } from "./tags.js";

const str = (s, max = 200) => (typeof s === "string" ? s.slice(0, max) : typeof s === "number" ? String(s).slice(0, max) : "");

/* ================= Prompt que viene con la app (basado en «PROMPT · Hoja de compases») ================= */
const EXAMPLE = `{
"titulo": "Historia de un amor", "version": "Los Panchos", "tono": "Mim", "compas": "4/4", "tempo": 75,
"ritmo": {"nombre": "bolero", "patron": ["↓", "", "↓", "↑", "↓", "", "↓", "↑"], "explicacion": "contando 1 y 2 y 3 y 4 y; si lo tocas con pulgar, el bajo del acorde en los pulsos 1 y 3"},
"secciones": [
{"nombre": "INTRO", "nota": "8 compases, sin letra", "compacta": true, "filas": [
  {"compases": [{"acorde": "Lam"}, {"acorde": "Si7"}, {"acorde": "Mim"}, {"acorde": "Re"}, {"acorde": "Do"}, {"acorde": "Si7"}, {"acorde": "Mim"}, {"acorde": "Mim"}]}
]},
{"nombre": "ESTROFA", "nota": "las dos mitades se tocan igual", "filas": [
  {"anacrusa": "Ya no es-", "compases": [{"acorde": "Mim", "fuerte": "TÁS", "resto": " más a mi"}, {"acorde": "Lam", "fuerte": "LA", "resto": "-do co-ra-zón en el"}, {"acorde": "Si7", "fuerte": "AL", "resto": "-ma so-lo ten-go so-le-"}, {"acorde": "Mim", "fuerte": "DAD", "resto": " y si ya no pue-do"}]},
  {"compases": [{"acorde": "Re", "fuerte": "VER", "resto": "-te por-que Dios me hi-zo que-"}, {"acorde": "Do", "fuerte": "RER", "resto": "-te pa-ra ha-"}, {"acorde": "Si7", "fuerte": "CER", "resto": "-me su-frir"}, {"acorde": "Mim", "fuerte": "MÁS", "resto": ""}]}
]},
{"nombre": "ESTRIBILLO", "nota": "se repite (BIS)", "filas": [
  {"anacrusa": "Es la his-", "repite_inicio": true, "compases": [{"acorde": "Mim", "fuerte": "TO", "resto": "-ria de un a-"}, {"acorde": "Lam", "fuerte": "MOR", "resto": " co-mo no hay"}, {"acorde": "Lam", "fuerte": "O", "resto": "-tro i-"}, {"acorde": "Si7", "fuerte": "GUAL", "resto": " que me hi-zo com-pren-"}]},
  {"repite_fin": true, "veces": 2, "compases": [{"acorde": "Mim", "fuerte": "VI", "resto": "-da tan os-"}, {"acorde": "Lam", "fuerte": "CU", "resto": "-ra, sin tu a-"}, {"acorde": "Do", "acorde2": "Si7", "fuerte": "MOR", "resto": " no vi-vi-"}, {"acorde": "Mim", "fuerte": "RÉ", "resto": "", "ritmo": ["↓", "", "", "", "", "", "", ""]}]}
]}
],
"notas": [
  "Cómo contar: metrónomo a 75 y «1, 2, 3, 4» por compás. El acorde cambia siempre en el «1», salvo en el compás 7 del estribillo (Do en los pulsos 1-2 y Si7 en los 3-4).",
  "Rasgueo: patrón básico de bolero. Los Panchos marcan el bajo en el 1 y el 3; si te cuesta, empieza solo con ↓ en cada pulso.",
  "1.ª mitad de la estrofa: la hoja pone el Si7 sobre «más»; aquí va en «ha-CER-me», como en la 2.ª mitad. Compruébalo al oído.",
  "Si entre «TÁS» y «LA-do» pasan 8 clics en lugar de 4, cada casilla dura dos compases: el orden de los acordes no cambia.",
  "Los Panchos suelen abrir con un solo de requinto: si la introducción de la grabación es más larga, entra al llegar a «Ya no estás»."
]
}`;

export const BUILTIN_PROMPT = `# Hoja de compases para guitarra (letra + acordes + pulsos + rasgueo)

Te adjunto una hoja de una canción con la letra y los acordes escritos encima de algunas palabras, a veces a mano. Yo no sé distinguir cuántos compases hay ni dónde empiezan, así que con esa hoja no consigo tocar. Conviértela en compases para mi app Partituras: cada compás es una casilla con el acorde, la letra que cae en él, sus pulsos (1 2 3 4) y el rasgueo con flechas (↓ ↑).

Tu trabajo es analizar la canción y rellenar un JSON con el esquema del ejemplo de abajo. No hagas PDF ni programas: la app lo dibuja.

## Pasos (hazlos todos sin preguntarme; tus dudas, en "notas")

### 1. Transcribe la hoja
- Datos generales: título, tonalidad, tempo si está escrito (por ejemplo «75 bpm»), y marcas como INTRO, CORO, BIS o repeticiones.
- Letra: línea a línea.
- Acordes: cada acorde junto a la palabra o sílaba sobre la que está.
  - Escríbelos SIEMPRE en notación española: Do, Re, Mi, Fa, Sol, La, Si (Lam, Si7, Mim, Re7, Fa#m, Sib…), aunque la hoja use C, D, E, F, G, A, B.
  - Si un acorde escrito a mano es dudoso, elige el que encaja con la armonía de la tonalidad y apúntalo como duda.

### 2. Decide el compás y el tempo
- Compás: según el estilo de la versión. Bolero, balada, pop, rock y rumba: casi siempre 4/4. Vals, muchas rancheras y valses peruanos: 3/4.
- Tempo: el de la hoja. Si no lo trae, el habitual de esa versión.
- Cuando dudes, compruébalo con lo que sabes de la grabación.

### 3. Coloca las barras de compás (lo más importante)
- Si conoces la versión, úsala: estructura real, cuántos compases dura cada acorde, introducción y puentes instrumentales.
- Cambios de acorde: casi siempre en el pulso 1. Si dos acordes comparten compás, el segundo entra en el pulso 3 ("acorde2").
- Sílabas fuertes: caen en el pulso 1. La sílaba que cae en el 1 va en "fuerte", EN MAYÚSCULAS, y el resto de la letra de ese compás en "resto", separada en sílabas con guiones («-do co-ra-zón en el»). Empieza "resto" con un espacio si es otra palabra; sin espacio si sigue la misma palabra.
- Anacrusa: lo que se canta antes del primer pulso 1 de una frase (por ejemplo «Ya no es-») va en "anacrusa" de esa fila. La letra que cae al final de un compás, antes del siguiente pulso 1, va al final del "resto" de ese compás.
- Frases: suelen ser de 4, 8 o 16 compases.
- Partes paralelas: las que se cantan con la misma melodía (las dos mitades de una estrofa, por ejemplo) deben tener la misma rejilla. Úsalas para corregirte.
- Posición de los acordes en la hoja: confírmala con todo lo anterior. Si no coincide, decide por la música y apúntalo como duda.
- Compases instrumentales: sin letra ("fuerte" y "resto" vacíos).
- La letra de cada compás tiene que caber en 2 líneas de una casilla estrecha (unas 40 letras). Si no cabe, revisa la rejilla: probablemente ese compás son dos.

### 4. Elige el rasgueo
- Si conoces la versión, su rasgueo real simplificado para un guitarrista de nivel básico. Si no, el patrón típico del estilo.
- "patron": lista con una posición por corchea, «↓», «↑» o "" (nada). Son 8 posiciones en 4/4 y 6 en 3/4.
- Patrones típicos: bolero ↓ · ↓ ↑ ↓ · ↓ ↑; balada o pop ↓ · ↓ ↑ · ↑ ↓ ↑; rock ↓ ↓ ↑ ↓ ↓ ↑ ↓ ↑; vals 3/4 ↓ · ↓ · ↓ · (bajo en el 1); ranchera 3/4 ↓ · ↓ ↑ ↓ ↑.
- Excepciones de un compás (el final con un solo ↓, por ejemplo): su propio "ritmo" en ese compás.
- "explicacion": cómo se cuenta y dónde va el bajo con el pulgar, si lo hay.

### 5. Rellena el JSON (mismo esquema que el ejemplo)
- Secciones: una por parte de la canción (INTRO, ESTROFA, ESTRIBILLO, PUENTE, FINAL…), en el orden en que se tocan, con su "nota" corta (cuántos compases, si se repite…).
- Filas: como mucho 4 compases por fila.
  - La intro y las partes instrumentales llevan "compacta": true: hasta 8 compases por fila, solo con acordes.
  - En una parte que se repite: "repite_inicio": true en su primera fila y "repite_fin": true con "veces" en la última.
- Signos (opcional, en un compás, solo si la hoja los trae): "signos": {"casilla": "1"} (o "2"), {"segno": true}, {"coda": true}, {"alCoda": true}, {"fine": true}, {"salto": "D.C."} (o "D.C. al Fine", "D.C. al Coda", "D.S.", "D.S. al Fine", "D.S. al Coda").
- "notas": cómo contar; el rasgueo y una versión más fácil; cada duda concreta («la hoja pone X sobre tal palabra; lo he puesto en tal sitio porque…»); cómo comprobarlo con la grabación; cómo es la introducción de esa versión; y qué versión has elegido si no te la digo.

### 6. Entrégame
- Si puedes crear archivos, entrégalo como archivo descargable «cancion.json». Si no puedes, en un único bloque \`\`\`json.
- JSON compacto, como el ejemplo: sin sangrías y una línea por cada fila de compases.
- "notas": como mucho 6, cortas. Las dudas van ahí.
- Fuera del JSON, como mucho una línea con la versión que has usado.
- Si la respuesta se corta y te pido que continúes, sigue exactamente desde el último carácter que escribiste, en un bloque de código, sin repetir nada y sin texto antes.

## Ejemplo de JSON correcto («Historia de un amor», Los Panchos; recortado y en formato compacto)
Úsalo como modelo de esquema, de nivel de detalle y de tono de las notas.

\`\`\`json
${EXAMPLE}
\`\`\`

La canción es la de la hoja adjunta. Versión que toco (si no pongo nada, elige la más conocida y dime en las notas cuál):`;

const BUILTIN_ID = "pr-letra-acordes";
export const DEFAULT_LINKS = [
  { id: "claude", name: "Claude", url: "https://claude.ai/new" },
  { id: "chatgpt", name: "ChatGPT", url: "https://chatgpt.com/" },
  { id: "google", name: "Google (Modo IA)", url: "https://www.google.com/ai" },
  { id: "gemini", name: "Gemini", url: "https://gemini.google.com/app" },
  { id: "copilot", name: "Copilot", url: "https://copilot.microsoft.com/" },
  { id: "deepseek", name: "DeepSeek", url: "https://chat.deepseek.com/" },
  { id: "perplexity", name: "Perplexity", url: "https://www.perplexity.ai/" },
];

/* ================= Ajustes y prompts (meta «ai») ================= */
const DEFAULT_AI = { prompts: [], links: null, perRow: 4, boxH: 34, strum: "all", pulses: true, notes: true, tags: "canción", lastPrompt: BUILTIN_ID };
const builtin = () => ({ id: BUILTIN_ID, title: "Hoja de compases: letra con acordes → cajas con letra, pulsos y rasgueo", text: BUILTIN_PROMPT, note: "Viene con la app. Adjunta la hoja (PDF o foto) y escribe al final la canción y la versión que tocas.", builtin: 1, createdAt: 0, updatedAt: 0 });

export function sanitizeAi(v) {
  v = v && typeof v === "object" ? v : {};
  const prompts = (Array.isArray(v.prompts) ? v.prompts : []).filter(p => p && typeof p.id === "string").slice(0, 200).map(p => ({
    id: p.id.slice(0, 60), title: str(p.title, 120) || "Prompt", text: str(p.text, 30000), note: str(p.note, 500),
    ...(p.builtin ? { builtin: 1 } : {}), createdAt: num(p.createdAt, 0), updatedAt: num(p.updatedAt, 0),
  }));
  if (!prompts.some(p => p.id === BUILTIN_ID)) prompts.unshift(builtin());
  const links = (Array.isArray(v.links) ? v.links : DEFAULT_LINKS).filter(l => l && /^https:\/\/[^\s]+$/i.test(l.url || "")).slice(0, 20)
    .map(l => ({ id: str(l.id, 40) || uid("ia"), name: str(l.name, 30).trim() || "IA", url: str(l.url, 400) }));
  return {
    prompts, links,
    perRow: clamp(Math.round(num(v.perRow, 4)), 1, 8),
    boxH: clamp(Math.round(num(v.boxH, 34)), 16, 120),
    strum: ["first", "all", "none"].includes(v.strum) ? v.strum : "all",
    pulses: v.pulses !== false, notes: v.notes !== false,
    tags: str(v.tags, 200),
    lastPrompt: str(v.lastPrompt, 60) || BUILTIN_ID,
  };
}
export async function getAi() { const r = await dbGet("meta", "ai"); return sanitizeAi({ ...DEFAULT_AI, ...(r?.value || {}) }); }
export async function saveAi(v) { await dbPut("meta", { key: "ai", value: sanitizeAi(v) }); }
// Al restaurar una copia: se añaden o actualizan los prompts por id; los ajustes, los de la copia
export async function mergeAiFromBackup(v) {
  if (!v) return;
  const cur = await getAi(), inc = sanitizeAi(v);
  const map = new Map(cur.prompts.map(p => [p.id, p]));
  for (const p of inc.prompts) { const c = map.get(p.id); if (!c || (p.updatedAt || 0) >= (c.updatedAt || 0)) map.set(p.id, p); }
  await saveAi({ ...inc, prompts: [...map.values()] });
}

function openUrl(u) {
  if (!/^https:\/\//i.test(u || "")) { toast("Dirección no válida."); return; }
  const a = el("a", { href: u, target: "_blank", rel: "noopener noreferrer" });
  document.body.append(a); a.click(); a.remove();
}
// Botones «↗ Claude», «↗ ChatGPT»… de la lista de IA
const linkButtons = (s, cls = "btn small") => s.links.map(l => el("button", { class: cls, type: "button", text: `↗ ${l.name}`, title: l.url, onclick: () => openUrl(l.url) }));

/* ================= Portapapeles y compartir ================= */
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* sin permiso: método antiguo */ }
  const ta = el("textarea", { style: { position: "fixed", left: "-9999px", top: "0" } }); ta.value = t;
  document.body.append(ta); ta.select();
  let ok = false; try { ok = document.execCommand("copy"); } catch { ok = false; }
  ta.remove();
  return ok;
}

/* ================= Leer la respuesta de la IA ================= */
// Busca el JSON aunque venga con texto alrededor o en un bloque ```json
export const MAX_TEXT = 3 * 1048576;
// ¿La respuesta está cortada? (el JSON empieza pero no se cierra)
export function looksCut(text) {
  const t = String(text || "").replace(/```[a-zA-Z]*\s*$/gm, "");
  const start = t.indexOf("{");
  if (start < 0) return false;
  let depth = 0, inS = false, esc = false;
  for (let i = start; i < t.length; i++) {
    const c = t[i];
    if (inS) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') inS = false; continue; }
    if (c === '"') inS = true; else if (c === "{" || c === "[") depth++; else if (c === "}" || c === "]") depth--;
  }
  return depth > 0 || inS;
}
// Une la respuesta cortada con sus continuaciones: quita las marcas ```, el texto de antes y lo repetido
export function joinParts(parts) {
  const clean = parts.map(p => String(p || "").replace(/^﻿/, "")).filter(p => p.trim());
  if (clean.length <= 1) return clean[0] || "";
  const noFence = (t) => t.split("\n").filter(l => !/^\s*```[a-zA-Z]*\s*$/.test(l)).join("\n");
  let out = noFence(clean[0]);
  const st = out.indexOf("{");
  if (st > 0) out = out.slice(st);
  out = out.replace(/\s+$/, "");
  for (const p of clean.slice(1)) {
    let c = noFence(p);
    // fuera las primeras líneas de texto («Continúo:», «Aquí sigue el JSON»…)
    const lines = c.split("\n");
    while (lines.length > 1 && (/^\s*$/.test(lines[0]) || (/^[^{}[\]"]*$/.test(lines[0]) && /[a-záéíóúñ]{3}/i.test(lines[0])))) lines.shift();
    c = lines.join("\n");
    // si la IA repite el final de lo anterior, se quita lo repetido
    let k = 0;
    for (let n = Math.min(500, c.length, out.length); n >= 6; n--) if (out.endsWith(c.slice(0, n))) { k = n; break; }
    out += c.slice(k).replace(/\s+$/, "");
  }
  return out;
}
export function extractJson(text) {
  const t = String(text || "").replace(/^﻿/, "").trim();
  if (!t) throw new Error("No hay nada pegado.");
  if (t.length > MAX_TEXT) throw new Error("El texto es demasiado largo para ser una canción (más de 3 MB).");

  const tries = [];
  const fence = [...t.matchAll(/```(?:json|JSON)?\s*([\s\S]*?)```/g)].map(m => m[1].trim());
  tries.push(...fence, t);
  // el primer objeto completo { … } (respetando comillas)
  const start = t.indexOf("{");
  if (start >= 0) {
    let depth = 0, inS = false, esc = false;
    for (let i = start; i < t.length; i++) {
      const c = t[i];
      if (inS) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') inS = false; continue; }
      if (c === '"') inS = true; else if (c === "{") depth++; else if (c === "}") { depth--; if (depth === 0) { tries.push(t.slice(start, i + 1)); break; } }
    }
  }
  for (const s of tries) {
    for (const v of [s, s.replace(/[“”]/g, '"').replace(/,\s*([}\]])/g, "$1")]) { // comillas tipográficas y comas sobrantes
      try { const o = JSON.parse(v); if (o && typeof o === "object") return o; } catch { /* siguiente */ }
    }
  }
  if (looksCut(t)) { const e = new Error("La respuesta está cortada: le falta el final."); e.cut = true; throw e; }
  throw new Error("No encuentro un JSON válido en lo pegado. Copia la respuesta completa de la IA (el bloque que empieza por «{»).");
}

const pick = (o, ...keys) => { for (const k of keys) if (o && o[k] !== undefined && o[k] !== null) return o[k]; return undefined; };
const normKey = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const JUMP_BY_TEXT = Object.fromEntries(Object.entries(JUMPS).map(([k, v]) => [normKey(v), k]));
Object.assign(JUMP_BY_TEXT, { dacapo: "DC", dacapoalfine: "DCF", dacapoalcoda: "DCC", dalsegno: "DS", dalsegnoalfine: "DSF", dalsegnoalcoda: "DSC" });

// Signos de un compás en el formato de la IA → marcas de la app
function marksFrom(sg, warn) {
  if (!sg || typeof sg !== "object") return {};
  const g = {};
  for (const [k, v] of Object.entries(sg)) g[normKey(k)] = v;
  const e = {};
  if (g.iniciorepeticion || g.repeticioninicio || g.repeatstart || g.rs) e.rs = 1;
  const re = g.finrepeticion ?? g.repeticionfin ?? g.repeatend ?? g.re;
  if (re) e.re = re === true ? 2 : num(re, 2);
  const v = g.casilla ?? g.volta ?? g.vez;
  if (v !== undefined && v !== null && v !== "") e.v = String(v);
  if (g.segno) e.segno = 1;
  if (g.coda) e.coda = 1;
  if (g.alcoda || g.tocoda) e.toCoda = 1;
  if (g.fine) e.fine = 1;
  const j = g.salto ?? g.jump;
  if (j) { const k = JUMP_BY_TEXT[normKey(j)]; if (k) e.jump = k; else warn(`Salto «${j}» no reconocido: no se ha puesto.`); }
  const f = g.calderon ?? g.fermata;
  if (f) e.ferm = f === true ? 2 : num(f, 2);
  return sanitizeEntry(e);
}


/* ================= Originales: PDF o fotos ================= */
// 11.9.2: todo se comprueba y se prepara aquí; NO se escribe nada hasta guardar la pieza (en la misma operación)
async function originalPages(files) {
  const pages = [], entries = [];
  for (const f of files) {
    if (/\.pdf$/i.test(f.name) || f.type === "application/pdf") {
      const buf = new Uint8Array(await f.arrayBuffer());
      checkPdfBytes(buf, f.name);
      const doc = await openPdfBytes(buf.slice());
      try {
        if (!doc.numPages) throw new Error(`«${f.name}» no tiene páginas.`);
        const pdfId = uid("pdf");
        for (let i = 1; i <= doc.numPages && i <= 200; i++) {
          const info = pageInfo(await doc.getPage(i));
          pages.push({ id: uid("pg"), src: { kind: "pdf", pdfId, index: i - 1, view: info.view, rotate: info.rotate }, w: info.w, h: info.h, objs: [] });
        }
        entries.push({ store: "pdfs", value: { id: pdfId, name: String(f.name || "original.pdf").slice(0, 200), size: buf.length, pageCount: doc.numPages, blob: new Blob([buf], { type: "application/pdf" }) } });
      } finally { destroyDoc(doc); }
    } else if (/^image\//.test(f.type || "")) {
      // fase 7: antes de usarla se puede girar, recortar (barras del navegador) y mejorar; va en hoja vertical ajustada al ancho
      const c = await cropDialog(f, { title: `Original: ${f.name || "foto"} · girar, recortar y mejorar` });
      if (!c) continue;
      const rec = await prepareImage((c.rot || c.crop || c.enhance) ? await processImage(f, c) : f, f.name || "foto");
      entries.push({ store: "imgs", value: rec });
      pages.push(imagePage(rec));
    } else throw new Error(`«${f.name}» no es un PDF ni una imagen.`);
  }
  return { pages, entries };
}

/* ---------- Acordes siempre en notación española ---------- */
const EN = ["C", "D", "E", "F", "G", "A", "B"], LA = ["Do", "Re", "Mi", "Fa", "Sol", "La", "Si"];
export function toLatin(c) {
  const one = (s0) => {
    const s = s0.trim().replace(/♯/g, "#").replace(/♭/g, "b");
    let m = s.match(/^(do|re|mi|fa|sol|la|si)(.*)$/i);
    if (m) return LA[LA.findIndex(x => x.toLowerCase() === m[1].toLowerCase())] + m[2];
    m = s.match(/^([A-Ga-g])(.*)$/);
    if (m) return LA[EN.indexOf(m[1].toUpperCase())] + m[2];
    return s; // N.C., %, etc.
  };
  return String(c || "").split("/").map(one).join("/");
}

/* ---------- Rasgueo: ["↓","","↑"…], «↓ · ↓ ↑», «D-DU-UDU» → texto D U X - ---------- */
function patText(p) {
  if (Array.isArray(p)) return p.map(a => { const t = String(a || "").trim(); return /^(↓|d|b)$/i.test(t) ? "D" : /^(↑|u|a|s)$/i.test(t) ? "U" : /^(x|✕)$/i.test(t) ? "X" : "-"; }).join("");
  const t = str(p, 80);
  if (/[↓↑·]/.test(t)) return [...t.replace(/\s+/g, "")].map(ch => (ch === "↓" ? "D" : ch === "↑" ? "U" : ch === "✕" ? "X" : "-")).join("");
  return t.replace(/\s+/g, "");
}

/* ================= Leer la canción (dos formatos) ================= */
// Resultado común: { title, version, key, ts, bpm, rhythm: { name, text, expl }, notes: [], bars,
//   sections: [{ name, note, compact, rows: [{ ana, bars: [{ chords, fu, ly, strum, mk, ts, bpm }] }] }] }
export function parseSong(raw, opts = {}) {
  const warns = [];
  const warn = (m) => { if (warns.length < 40) warns.push(m); };
  const o = typeof raw === "string" ? extractJson(raw) : raw;
  if (!o || typeof o !== "object") throw new Error("La respuesta no tiene el formato esperado.");
  const secsRaw = pick(o, "secciones", "sections", "partes");
  if (!Array.isArray(secsRaw) || !secsRaw.length) throw new Error("No hay «secciones» en la respuesta.");
  let ts = str(pick(o, "compas", "compás", "timeSignature", "time", "metrica"), 5).replace(/\s/g, "");
  if (ts && !TS_RE.test(ts)) { warn(`Compás «${ts}» no válido: se usa 4/4.`); ts = ""; }
  ts = ts || "4/4";
  const bpm0 = num(pick(o, "tempo", "bpm"), 0);
  const bpm = bpm0 >= 20 && bpm0 <= 400 ? Math.round(bpm0) : 0;
  const perRow = clamp(Math.round(num(opts.perRow, 4)), 1, 8);
  const rr = pick(o, "ritmo", "rhythm");
  const rhythm = rr && typeof rr === "object" && !Array.isArray(rr)
    ? { name: str(pick(rr, "nombre", "name"), 40), text: patText(pick(rr, "patron", "pattern", "rasgueo")), expl: str(pick(rr, "explicacion", "explicación", "explanation"), 300) }
    : { name: "", text: patText(rr ?? pick(o, "rasgueo", "strum") ?? ""), expl: "" };
  let total = 0, prevChords = [];
  const chordsOf = (b) => {
    let a = pick(b, "acordes", "chords");
    if (a === undefined) { const a1 = pick(b, "acorde", "chord"), a2 = pick(b, "acorde2", "chord2"); a = [a1, a2].filter(x => x !== undefined && x !== null && x !== ""); }
    if (typeof a === "string") a = a.split(/\s+/).flatMap(x => x.split(/(?<=\S)\/(?=[A-Za-z])/));
    if (!Array.isArray(a)) a = [];
    a = a.map(x => str(x, 14).trim()).filter(Boolean);
    if (a.length === 1 && a[0] === "%") a = [...prevChords];
    if (a.length > 4) { warn(`Un compás traía ${a.length} acordes: se dejan los 4 primeros.`); a = a.slice(0, 4); }
    a = a.map(toLatin);
    prevChords = a;
    return a;
  };
  const barOf = (b) => {
    const bb = typeof b === "string" || Array.isArray(b) ? { acordes: b } : (b || {});
    let bts = str(pick(bb, "compas", "compás", "timeSignature"), 5).replace(/\s/g, "");
    if (bts && !TS_RE.test(bts)) bts = "";
    const bb0 = num(pick(bb, "tempo", "bpm"), 0);
    let fu = str(pick(bb, "fuerte", "strong"), 30).trim();
    let ly = str(pick(bb, "resto", "letra", "lyrics", "lyric", "texto"), 160).replace(/\s+/g, " ");
    if (!fu) ly = ly.trim();
    const rit = pick(bb, "ritmo", "rasgueo", "strum");
    return { chords: chordsOf(bb), fu, ly: ly.trimEnd(), strum: rit !== undefined ? patText(rit) : "", mk: marksFrom(pick(bb, "signos", "marks", "marcas"), warn), ts: bts, bpm: bb0 >= 20 && bb0 <= 400 ? Math.round(bb0) : 0 };
  };
  const sections = [];
  for (const s of secsRaw.slice(0, 80)) {
    if (!s || typeof s !== "object" || total >= 600) continue;
    const name = str(pick(s, "nombre", "name", "seccion"), 60).trim(), note = str(pick(s, "nota", "note"), 80).trim();
    const compact = Boolean(pick(s, "compacta", "compact"));
    const rows = [];
    const filas = pick(s, "filas", "rows");
    if (Array.isArray(filas)) { // formato «hoja de compases»
      for (const f of filas) {
        const cs = Array.isArray(f) ? f : pick(f || {}, "compases", "bars", "measures");
        if (!Array.isArray(cs) || !cs.length) continue;
        const bars = [];
        for (const b of cs.slice(0, compact ? 16 : 8)) { if (total >= 600) break; bars.push(barOf(b)); total++; }
        if (cs.length > (compact ? 16 : 8)) warn(`Una fila de «${name}» traía ${cs.length} compases: se dejan ${compact ? 16 : 8}.`);
        const ri = Boolean(pick(f, "repite_inicio", "repiteInicio", "repeatStart")), rf = Boolean(pick(f, "repite_fin", "repiteFin", "repeatEnd"));
        if (ri && bars[0] && !bars[0].mk.rs) bars[0].mk.rs = 1;
        if (rf && bars.length) { const L = bars[bars.length - 1]; if (!L.mk.re) L.mk.re = clamp(Math.round(num(pick(f, "veces", "times"), 2)), 2, 9); }
        rows.push({ ana: str(pick(f, "anacrusa", "pickup"), 40).trim(), bars });
      }
    } else { // formato «ptcancion»: compases seguidos; se agrupan en filas
      const cs = pick(s, "compases", "bars", "measures");
      if (!Array.isArray(cs) || !cs.length) { warn(`La sección «${name || "sin nombre"}» no tiene compases.`); continue; }
      const all = [];
      for (const b of cs) { if (total >= 600) break; all.push(barOf(b)); total++; }
      const hasLy = all.some(b => b.ly || b.fu);
      const per = hasLy || !compact ? perRow : 8;
      const rep = Math.round(num(pick(s, "repetir", "repeat", "veces"), 0));
      if (rep >= 2) { if (!all[0].mk.rs) all[0].mk.rs = 1; const L = all[all.length - 1]; if (!L.mk.re) L.mk.re = Math.min(rep, 9); }
      const secStrum = pick(s, "rasgueo", "ritmo", "strum");
      if (secStrum !== undefined) { const t = patText(secStrum); all.forEach(b => { b.secStrum = t; }); }
      for (let i = 0; i < all.length; i += per) rows.push({ ana: "", bars: all.slice(i, i + per) });
    }
    if (rows.length) sections.push({ name, note, compact, rows });
  }
  if (!sections.length) throw new Error("Las secciones no traen compases.");
  if (total >= 600) warn("Más de 600 compases: se cortan los que sobran.");
  const notes = [pick(o, "notas", "notes", "observaciones"), pick(o, "dudas", "doubts")].flatMap(n => (Array.isArray(n) ? n : n ? [n] : [])).map(n => str(n, 600).trim()).filter(Boolean).slice(0, 40);
  return {
    song: {
      title: str(pick(o, "titulo", "título", "title"), 120).trim() || "Canción", version: (typeof pick(o, "version", "versión") === "string" ? str(pick(o, "version", "versión"), 120) : str(pick(o, "autor", "artista", "artist", "author"), 120)).trim(),
      key: toLatin(str(pick(o, "tono", "tonalidad", "key"), 30).trim()), ts, bpm, rhythm, notes, sections, bars: total,
    }, warnings: warns,
  };
}

/* ================= De la canción a hojas con cajas ================= */
const MX = 36, TOP = 40, BOTTOM = 36, ANA = 58;
function strumFrom(t, ts) {
  const slots = textToStrum(t);
  if (!slots.some(Boolean)) return null;
  const { n, d } = parseTs(ts);
  const sub = clamp(Math.round(slots.length / (n * 4 / d)), 1, 4);
  return { slots, sub, b: n };
}
const txt = (x, y, text, size, bold = true, color = "#000000") => ({ id: uid("o"), t: "text", x, y, size, text, color, font: "sans", bold });
const paraLines = (t, maxW, fs, bold = false) => wrapRuns([{ t: String(t || ""), b: bold }], maxW, fs).map(l => l.map(r => r.t).join(""));

// Devuelve las hojas (A4 vertical, en blanco) con título, datos, filas de cajas y notas
export function songPages(song, opts = {}) {
  const hasAna = song.sections.some(s => s.rows.some(r => r.ana));
  const X0 = MX + (hasAna ? ANA : 0), FULL = A4.w - 2 * MX, W = A4.w - MX - X0;
  const h0 = opts.boxH || 34, strumMode = opts.strum || "all", pulses = opts.pulses !== false;
  const pages = [];
  let pg = blankPage(), y = TOP;
  const room = (need) => { if (y + need > A4.h - BOTTOM) { pages.push(pg); pg = blankPage(); y = TOP; pg.objs.push(txt(MX, y + 11, `${song.title} (continuación)`, 11)); y += 22; } };
  const para = (t, fs, color, bold = false, width = FULL) => { for (const l of paraLines(t, width, fs, bold)) { room(fs * 1.3); pg.objs.push(txt(MX, y + fs, l.slice(0, 480), fs, bold, color)); y += fs * 1.3; } };
  // cabecera
  pg.objs.push(txt(MX, y + 18, song.title.slice(0, 80), 19));
  y += 26;
  const info = [song.version ? `Versión de ${song.version}` : "", song.key ? `Tono ${song.key}` : "", `Compás ${song.ts}`, song.bpm ? `Tempo ${song.bpm}` : "", `${parseTs(song.ts).n} clics por compás`].filter(Boolean).join("   ·   ");
  para(info, 9.5, "#555555");
  y += 2;
  para("Cada casilla es un compás: el acorde suena desde el pulso 1 (si hay dos, el segundo desde la mitad). La sílaba en negrita cae en el pulso 1; lo de la izquierda, en gris, se canta al final del compás anterior. Debajo de los pulsos, las flechas del rasgueo.", 8, "#666666");
  if (song.rhythm.text || song.rhythm.name) para(`Ritmo: ${[song.rhythm.name, song.rhythm.text].filter(Boolean).join(" — ")}${song.rhythm.expl ? `   (${song.rhythm.expl})` : ""}`, 8.5, "#000000", true);
  y += 10;
  let curTs = song.ts;
  for (const sec of song.sections) {
    let first = true;
    sec.rows.forEach((row, ri) => {
      const per = sec.compact ? Math.max(8, row.bars.length) : Math.max(opts.perRow || 4, Math.min(row.bars.length, 8));
      const cw = W / per, h = sec.compact ? h0 * 0.9 : h0;
      const cells = [], ch = {};
      row.bars.forEach((b, j) => {
        if (b.ts) curTs = b.ts;
        const n = b.chords.length;
        const k = n <= 1 ? "1" : n === 2 ? "2c" : n === 3 ? "3c" : "4c";
        // rasgueo propio del compás; si no, el de la sección o el de la canción (en todas las cajas o solo en la primera de la sección)
        let want = strumMode === "none" ? "" : b.strum;
        if (!want && strumMode !== "none" && (strumMode === "all" || first)) want = b.secStrum || song.rhythm.text;
        first = false;
        cells.push(sanitizeCell({ k, c: b.chords, fu: b.fu, ly: b.ly, st: want ? strumFrom(want, curTs) : null }));
        const e = { ...b.mk };
        if (b.ts) e.ts = b.ts;
        if (b.bpm) e.bpm = b.bpm;
        const se = sanitizeEntry(e);
        if (Object.keys(se).length) ch[j] = se;
      });
      const label = ri === 0 ? [sec.name, sec.note].filter(Boolean).join("  ·  ") : "";
      const obj = sanitizeBoxesObj({ t: "boxes", x: X0, y: 0, w: cw * row.bars.length, h, cells, label, meas: true, stCount: false, ch, ana: row.ana, pb: pulses ? parseTs(curTs).n : 0 }, uid("o"), (v, d = 0) => num(v, d));
      const H = boxesLayout(obj).height;
      room(H);
      obj.y = y;
      pg.objs.push(obj);
      y += H + (ri === sec.rows.length - 1 ? 14 : 6);
    });
  }
  if (opts.notes !== false && song.notes.length) {
    y += 6; room(30);
    pg.objs.push(txt(MX, y + 10, "Notas", 10)); y += 16;
    for (const n of song.notes) { para("• " + n, 8.5, "#333333", false, FULL - 6); y += 2; }
  }
  pages.push(pg);
  return pages;
}

function practiceFor(song, prev) {
  const base = sanitizePractice(prev);
  return sanitizePractice({ ...base, ts: song.ts, ...(song.bpm ? { orig: song.bpm, bpm: song.bpm, origTried: true } : {}), mode: "full" });
}

// Crea la pieza (nueva, o delante de las hojas de una que ya existe). Devuelve la pieza.
export async function createSongPiece(song, { target = null, files = [], tags = [], rename = true, settings } = {}) {
  const gen = songPages(song, settings);
  const orig = await originalPages(files);
  let piece;
  if (target) {
    piece = (await getPiece(target)) || null;
    if (!piece) throw new Error("No se encuentra la pieza.");
    piece.pages = [...gen, ...piece.pages, ...orig.pages];
    if (rename && song.title) piece.title = song.title;
    piece.tags = [...new Set([...(piece.tags || []), ...tags])].slice(0, 30);
  } else {
    piece = newPiece(song.title);
    piece.tags = tags.slice(0, 30);
    piece.pages = [...gen, ...orig.pages];
    const firstPdf = orig.entries.find(e => e.store === "pdfs")?.value?.id;
    if (firstPdf) piece.pdfId = firstPdf;
  }
  piece.practice = practiceFor(song, piece.practice);
  piece.updatedAt = Date.now();
  const clean = sanitizePiece(piece);
  if (!clean) throw new Error("No se pudo crear la pieza.");
  await dbTx([...orig.entries, { store: "pieces", value: clean }]);
  await bumpChanges(1);
  try { clean.thumb = await pieceThumb(clean); await dbPut("pieces", clean); } catch (e) { console.warn("miniatura", e); }
  return clean;
}

/* ================= Ventana «Importar respuesta de la IA» ================= */
// hooks: { openPiece(id), refresh() } · target: id de una pieza (la respuesta va delante de sus hojas)
export async function importDialog(hooks = {}, { target = null, text = "", targetTitle = "" } = {}) {
  const s = await getAi();
  const ta = el("textarea", { rows: 8, class: "full ai-paste", placeholder: "Pega aquí la respuesta completa de la IA (el bloque JSON). Vale también con texto alrededor." });
  ta.value = text;
  // 11.9.2: si la IA corta la respuesta, se pega la continuación en recuadros de debajo y la app une los trozos
  const conts = [];
  const contList = el("div", { class: "ai-conts" });
  const contHelp = el("div", { class: "ai-cut", hidden: true });
  const addCont = (v = "") => {
    const c = el("textarea", { rows: 4, class: "full ai-paste", placeholder: "Pega aquí la continuación que te dé la IA" });
    c.value = v; c.addEventListener("input", () => { clearTimeout(tmr); tmr = setTimeout(refresh, 350); });
    conts.push(c); contList.append(c); return c;
  };
  const moreBtn = el("button", { class: "btn small", type: "button", text: "+ Otra continuación", onclick: () => addCont().focus() });
  const contWrap = el("div", { class: "field", hidden: true }, contHelp, contList, el("div", { class: "row" }, moreBtn));
  // texto que llega de un archivo o del portapapeles: al recuadro principal o, si estaba cortado, a la continuación
  const putText = (t) => {
    if (!ta.value.trim()) ta.value = t;
    else if (looksCut(joinParts([ta.value, ...conts.map(c => c.value)]))) { contWrap.hidden = false; const c = conts.find(x => !x.value.trim()) || addCont(); c.value = t; }
    else ta.value = t;
    refresh();
  };
  const jsonIn = el("input", { type: "file", accept: ".json,.txt,application/json,text/plain", hidden: true });
  jsonIn.addEventListener("change", async () => { const f = jsonIn.files[0]; jsonIn.value = ""; if (f) { try { putText(await readAiFile(f)); } catch (e) { toast(e.message, 5000); } } });
  const pasteBtn = el("button", { class: "btn small", type: "button", text: "📋 Pegar del portapapeles" });
  pasteBtn.addEventListener("click", async () => { try { putText(await navigator.clipboard.readText()); } catch { toast("El navegador no deja leer el portapapeles: pégalo con Ctrl+V o pulsación larga → Pegar."); ta.focus(); } });
  const fileBtn = el("button", { class: "btn small", type: "button", text: "Abrir archivo (.json o .txt)", onclick: () => jsonIn.click() });
  const origIn = el("input", { type: "file", accept: "application/pdf,.pdf,image/*", multiple: true, hidden: true });
  const origInfo = el("span", { class: "muted small", text: "Ninguno" });
  let origFiles = [];
  origIn.addEventListener("change", () => { origFiles = [...origIn.files]; origInfo.textContent = origFiles.length ? origFiles.map(f => f.name).join(", ") : "Ninguno"; });
  const origBtn = el("button", { class: "btn small", type: "button", text: "Elegir PDF o fotos…", onclick: () => origIn.click() });
  const tags = el("input", { type: "text", value: s.tags, class: "full", placeholder: "Ej.: canción, asociación" });
  const strum = el("select", {}, ...[["all", "En todas las cajas"], ["first", "En la primera caja de cada sección"], ["none", "No poner rasgueos"]].map(([v, t]) => el("option", { value: v, text: t, selected: s.strum === v })));
  const perRow = el("input", { type: "number", min: 1, max: 8, value: s.perRow, style: { width: "60px" } });
  const pulsesC = el("input", { type: "checkbox", checked: s.pulses });
  const notesC = el("input", { type: "checkbox", checked: s.notes });
  const renameC = el("input", { type: "checkbox", checked: true });
  const prev = el("div", { class: "ai-prev" });
  const opts = () => ({ strum: strum.value, perRow: clamp(Math.round(num(perRow.value, 4)), 1, 8), boxH: s.boxH, pulses: pulsesC.checked, notes: notesC.checked });
  let last = null, token = 0;
  async function refresh() {
    const my = ++token;
    prev.innerHTML = "";
    last = null;
    if (!ta.value.trim()) { prev.append(el("p", { class: "muted small", text: "Cuando pegues la respuesta verás aquí la vista previa." })); return; }
    let r;
    const all = joinParts([ta.value, ...conts.map(c => c.value)]);
    try { r = parseSong(all, opts()); contHelp.hidden = true; }
    catch (e) {
      prev.append(el("p", { class: "ai-err", text: "⚠ " + e.message }));
      if (e.cut) {
        contWrap.hidden = false; contHelp.hidden = false;
        contHelp.replaceChildren(el("b", { text: "La respuesta se ha cortado." }), " Escribe a la IA: ", el("code", { text: "continúa exactamente donde lo dejaste" }), ", copia lo que te dé y pégalo aquí debajo. Si vuelve a cortarse, repite con «+ Otra continuación». La app une los trozos.");
        if (!conts.length) addCont();
      }
      return;
    }
    last = r;
    const sg = r.song;
    const pages = songPages(sg, opts());
    prev.append(...[
      el("p", {}, el("b", { text: sg.title }), sg.version ? ` · ${sg.version}` : "", ` · ${sg.sections.length} sección(es), ${sg.bars} compases · ${sg.ts}${sg.bpm ? ` · tempo ${sg.bpm}` : ""} · ${pages.length} hoja(s) nueva(s)`),
      sg.notes.length ? el("details", { class: "ai-doubts" }, el("summary", { text: `Notas y dudas de la IA (${sg.notes.length})` }), el("ul", {}, sg.notes.map(d => el("li", { text: d })))) : null,
      r.warnings.length ? el("div", { class: "ai-warn" }, el("b", { text: "Avisos:" }), el("ul", {}, r.warnings.map(d => el("li", { text: d })))) : null].filter(Boolean));
    try {
      const url = await pieceThumb({ pages: [pages[0]] }, 420);
      if (my === token && url) prev.append(el("img", { src: url, alt: "Vista previa de la primera hoja", class: "ai-prev-img" }));
    } catch { /* sin vista previa */ }
  }
  let tmr = null;
  ta.addEventListener("input", () => { clearTimeout(tmr); tmr = setTimeout(refresh, 350); });
  for (const x of [strum, perRow, pulsesC, notesC]) x.addEventListener("change", refresh);
  const body = el("div", { class: "f3-form ai-form" },
    el("p", { class: "muted small", text: target ? `Las hojas con las cajas se pondrán delante de las de «${targetTitle}», que quedan detrás como original.` : "Se crea una pieza nueva con las cajas (acorde, letra, pulsos y rasgueo), lista para practicar. Si eliges el original (el PDF o la foto que mandaste a la IA), va detrás." }),
    ta, el("div", { class: "row" }, pasteBtn, fileBtn, jsonIn), contWrap,
    target ? el("label", { class: "check" }, renameC, " Poner a la pieza el título de la canción")
      : el("div", { class: "field" }, el("label", { text: "Original (opcional)" }), el("div", { class: "row" }, origBtn, origInfo, origIn)),
    el("div", { class: "field" }, el("label", { text: "Etiquetas (separadas por comas)" }), tags),
    el("details", {}, el("summary", { text: "Opciones" }),
      el("div", { class: "f3-row" },
        el("label", { class: "f3-field" }, el("span", { text: "Rasgueo" }), strum),
        el("label", { class: "f3-field" }, el("span", { text: "Cajas por fila (si la IA no las agrupa)" }), perRow)),
      el("label", { class: "check" }, pulsesC, " Pulsos (1 2 3 4) dentro de las cajas"),
      el("label", { class: "check" }, notesC, " Notas y dudas de la IA al final de la hoja (son textos: se pueden borrar)"),
      el("p", { class: "muted small", text: "Los acordes se pasan siempre a Do, Re, Mi… aunque la IA los escriba como C, D, E…" })),
    el("div", { class: "muted small", text: "Vista previa" }), prev);
  wireTagInput(tags); // 11.20: propone las etiquetas que ya existen
  // arrastrar el archivo de la IA (.json o .txt) a esta ventana
  body.addEventListener("dragover", (e) => { if ([...(e.dataTransfer?.types || [])].includes("Files")) { e.preventDefault(); body.classList.add("ai-drop"); } });
  body.addEventListener("dragleave", () => body.classList.remove("ai-drop"));
  body.addEventListener("drop", async (e) => {
    const f = e.dataTransfer?.files?.[0];
    body.classList.remove("ai-drop");
    if (!f) return;
    e.preventDefault(); e.stopPropagation();
    if (!isAiJsonFile(f)) { toast("Arrastra aquí el archivo .json o .txt que te ha dado la IA."); return; }
    try { putText(await readAiFile(f)); } catch (err) { toast(err.message, 5000); }
  });
  refresh();
  const go = await dialog({
    title: target ? "Añadir la respuesta de la IA" : "Importar respuesta de la IA", help: "ia", wide: true, body,
    buttons: [{ label: "Cancelar", value: null }, { label: target ? "Añadir a la pieza" : "Crear pieza", primary: true, validate: () => { if (!last) { toast("Primero pega una respuesta válida."); return false; } return true; }, value: () => true }],
  });
  if (!go || !last) return null;
  const o = opts();
  try {
    toast("Creando las hojas…", 8000);
    const tagList = tags.value.split(",").map(t => t.trim()).filter(Boolean);
    const piece = await createSongPiece(last.song, { target, files: origFiles, tags: tagList, rename: renameC.checked, settings: o });
    await saveAi({ ...s, strum: o.strum, perRow: o.perRow, pulses: o.pulses, notes: o.notes, tags: tags.value });
    toast(`«${piece.title}»: ${last.song.bars} compases en cajas. Doble clic en una caja para corregirla.`, 6000);
    await hooks.refresh?.();
    hooks.openPiece?.(piece.id);
    return piece;
  } catch (e) { console.error(e); toast("No se pudo crear: " + e.message, 6000); return null; }
}

/* ================= «Preparar para IA» desde una pieza ================= */
function parsePages(t, n) {
  const out = new Set();
  for (const part of String(t || "").split(/[,;\s]+/).filter(Boolean)) {
    const m = part.match(/^(\d+)(?:[-–](\d+))?$/);
    if (!m) return null;
    const a = Number(m[1]), b = m[2] ? Number(m[2]) : a;
    for (let i = Math.min(a, b); i <= Math.max(a, b); i++) if (i >= 1 && i <= n) out.add(i - 1);
  }
  return [...out].sort((x, y) => x - y);
}
// 11.9.2: el prompt va en un archivo .txt (no cabe en el chat de algunas IA) y en el chat solo se pega un mensaje corto
export const SHORT_MSG = "Sigue las instrucciones del archivo de texto adjunto con la hoja de la canción que también te adjunto.";
const promptFileName = (p) => (p.builtin ? "Instrucciones hoja de compases.txt" : `Instrucciones ${safeFileName(p.title).slice(0, 60)}.txt`);
function promptFile(p, extra = "") {
  const t = p.text.trimEnd() + (extra.trim() ? ` ${extra.trim()}` : "") + "\n";
  return new File([t.replace(/\n/g, "\r\n")], promptFileName(p), { type: "text/plain" });
}
async function downloadPrompt(p, extra = "") { const f = promptFile(p, extra); downloadBlob(f, f.name); return f; }
export async function prepareDialog(piece, hooks = {}) {
  const s = await getAi();
  const sel = el("select", { class: "full" }, ...s.prompts.map(p => el("option", { value: p.id, text: p.title, selected: p.id === s.lastPrompt })));
  const extra = el("input", { type: "text", class: "full", value: "", placeholder: "Opcional. Ej.: Los Panchos" });
  const pagesIn = el("input", { type: "text", value: piece.pages.length > 1 ? `1-${piece.pages.length}` : "1", style: { width: "120px" } });
  const cur = () => s.prompts.find(x => x.id === sel.value) || s.prompts[0];
  const remember = async () => { if (s.lastPrompt !== sel.value) { s.lastPrompt = sel.value; await saveAi(s); } };
  const pdfFile = async () => {
    const idx = parsePages(pagesIn.value, piece.pages.length);
    if (!idx || !idx.length) throw new Error("Escribe las hojas como 1, 1-2 o 1,3.");
    const res = await exportPiecePdf(piece, { pages: idx.map(i => piece.pages[i]), download: false });
    return new File([res.bytes], `${safeFileName(piece.title)}.pdf`, { type: "application/pdf" });
  };
  const b = (text, fn, cls = "") => el("button", { class: "btn" + (cls ? " " + cls : ""), type: "button", text, onclick: async () => { try { await fn(); } catch (e) { toast(e.message, 5000); } } });
  const txtBtn = b("1 · ⬇ Instrucciones (.txt)", async () => {
    await remember(); await downloadPrompt(cur(), extra.value);
    const ok = await copyText(SHORT_MSG);
    toast(ok ? "Instrucciones descargadas y mensaje corto copiado" : "Instrucciones descargadas", 4000);
  }, "primary");
  const dlBtn = b("2 · ⬇ Hojas (PDF)", async () => { toast("Preparando el PDF…", 8000); const f = await pdfFile(); downloadBlob(f, f.name); toast("PDF descargado"); });
  const msgBtn = b("3 · 📋 Copiar el mensaje corto", async () => { toast((await copyText(SHORT_MSG)) ? "Mensaje copiado: pégalo en el chat de la IA" : "No se pudo copiar"); });
  const fullBtn = el("button", { class: "btn small link", type: "button", text: "Copiar el prompt entero (si tu IA admite textos largos)", onclick: async () => { await remember(); const p = cur(); toast((await copyText(p.text.trimEnd() + (extra.value.trim() ? ` ${extra.value.trim()}` : ""))) ? "Prompt copiado" : "No se pudo copiar"); } });
  const canShare = (() => { try { return Boolean(navigator.canShare?.({ files: [new File(["x"], "x.pdf", { type: "application/pdf" }), new File(["x"], "x.txt", { type: "text/plain" })] })); } catch { return false; } })();
  const shareBtn = canShare ? b("📤 Compartir instrucciones y hojas", async () => {
    await remember(); toast("Preparando el PDF…", 8000);
    const f = await pdfFile();
    await copyText(SHORT_MSG);
    try { await navigator.share({ files: [promptFile(cur(), extra.value), f], text: SHORT_MSG }); }
    catch (e) { if (e?.name !== "AbortError") throw e; }
  }) : null;
  const body = el("div", { class: "f3-form" },
    el("div", { class: "field" }, el("label", { text: "Prompt" }), sel),
    el("div", { class: "f3-row" },
      el("label", { class: "f3-field" }, el("span", { text: "Versión que tocas (va en el .txt)" }), extra),
      el("label", { class: "f3-field" }, el("span", { text: `Hojas que se mandan (de ${piece.pages.length})` }), pagesIn)),
    el("div", { class: "row ai-steps" }, txtBtn, dlBtn, msgBtn, shareBtn),
    el("div", { class: "field" }, el("label", { text: "4 · Abrir una IA (en otra pestaña)" }), el("div", { class: "row ai-links" }, ...linkButtons(s))),
    el("ol", { class: "small ai-howto" },
      el("li", {}, "En la IA, adjunta los dos archivos: las ", el("b", { text: "instrucciones (.txt)" }), " y las ", el("b", { text: "hojas (PDF)" }), ". En el PC puedes arrastrarlos desde las descargas de Chrome (arriba a la derecha) al chat."),
      el("li", { text: "Pega el mensaje corto (ya está copiado) y envía." }),
      el("li", { text: "Si te da un archivo (.json o .txt), descárgalo; si te da texto, cópialo entero." }),
      el("li", { text: "Vuelve aquí y pulsa «5 · Importar la respuesta». Si la respuesta se corta, la app te dirá cómo pedir el resto." })),
    el("div", { class: "row" }, fullBtn),
    canShare ? el("p", { class: "muted small", text: "En el móvil o la tablet, «Compartir» manda los dos archivos y el mensaje a la app de la IA." }) : null);
  const r = await dialog({ title: `Preparar para IA · ${piece.title}`, help: "ia", wide: true, body, buttons: [{ label: "Cerrar", value: null }, { label: "5 · Importar la respuesta", primary: true, value: "paste" }] });
  if (r === "paste") return importDialog(hooks, { target: piece.id, targetTitle: piece.title });
  return null;
}

/* ================= Más → IA ================= */
export async function renderAiTab(box, hooks = {}) {
  const s = await getAi();
  box.innerHTML = "";
  const again = () => renderAiTab(box, hooks);
  // 1. Importar
  const jsonIn = el("input", { type: "file", accept: ".json,.txt,application/json,text/plain", hidden: true });
  jsonIn.addEventListener("change", async () => { const f = jsonIn.files[0]; jsonIn.value = ""; if (f) { try { importDialog(hooks, { text: await readAiFile(f) }); } catch (e) { toast(e.message, 5000); } } });
  const builtinP = s.prompts.find(p => p.builtin) || s.prompts[0];
  box.append(el("section", { class: "panel" },
    el("h3", { text: "🤖 Canciones con la IA" }),
    el("p", { class: "small", text: "Mandas a la IA la hoja de la canción (letra con los acordes encima) con el prompt, y pegas aquí lo que te devuelve. La app crea la pieza con una caja por compás: el acorde, la letra con la sílaba del pulso 1 en negrita, los pulsos y el rasgueo, y las repeticiones. Lista para tocar con el cursor, y todo editable: doble clic en una caja para corregirla." }),
    el("ol", { class: "small" },
      el("li", {}, "Con la hoja en la biblioteca: menú ", el("b", { text: "⋯ → 🤖 Preparar para IA" }), " (copia el prompt y descarga las hojas). Al pegar la respuesta, las cajas se ponen delante y la hoja queda detrás como original."),
      el("li", {}, "Con una foto o un PDF que no está en la app: descarga las instrucciones, adjúntalas en la IA con la foto, pega el mensaje corto y luego pulsa ", el("b", { text: "Importar respuesta" }), ". Ahí puedes añadir la foto como original.")),
    el("div", { class: "row" },
      el("button", { class: "btn", type: "button", text: "⬇ Instrucciones (.txt) y copiar el mensaje corto", onclick: async () => { await downloadPrompt(builtinP); toast((await copyText(SHORT_MSG)) ? "Instrucciones descargadas y mensaje corto copiado" : "Instrucciones descargadas", 4000); } }),
      el("button", { class: "btn primary", type: "button", text: "Importar respuesta de la IA", onclick: () => importDialog(hooks) }),
      el("button", { class: "btn", type: "button", text: "Abrir archivo (.json o .txt)", onclick: () => jsonIn.click() }), jsonIn),
    el("p", { class: "muted small" }, "Mensaje corto: «", SHORT_MSG, "»"),
    el("div", { class: "row ai-links" }, ...linkButtons(s))));
  // 2. Prompts
  const list = el("div", { class: "ideas" });
  for (const p of s.prompts) {
    const pre = el("div", { class: "idea-text ai-ptext", text: p.text.length > 320 ? p.text.slice(0, 320) + "…" : p.text });
    const btns = el("div", { class: "row" },
      el("button", { class: "btn small primary", type: "button", text: "⬇ .txt", title: "Descargar como archivo de texto para adjuntarlo en la IA", onclick: () => downloadPrompt(p) }),
      el("button", { class: "btn small", type: "button", text: "📋 Copiar", onclick: async () => { toast((await copyText(p.text)) ? "Prompt copiado" : "No se pudo copiar"); } }),
      el("button", { class: "btn small", type: "button", text: "Editar", onclick: () => editPrompt(p) }),
      el("button", { class: "btn small", type: "button", text: "Duplicar", onclick: async () => { s.prompts.push({ ...p, id: uid("pr"), title: p.title + " (copia)", builtin: undefined, createdAt: Date.now(), updatedAt: Date.now() }); await saveAi(s); await bumpChanges(1); again(); } }),
      p.builtin
        ? el("button", { class: "btn small", type: "button", text: "Restablecer el original", onclick: async () => { if (!(await confirmDialog("Restablecer", "¿Volver al texto con el que viene la app? Se pierden tus cambios en este prompt.", "Restablecer"))) return; Object.assign(p, builtin(), { updatedAt: Date.now() }); await saveAi(s); again(); } })
        : el("button", { class: "btn small danger", type: "button", text: "Borrar", onclick: async () => { if (!(await confirmDialog("Borrar prompt", `¿Borrar «${p.title}»?`, "Borrar", true))) return; s.prompts = s.prompts.filter(x => x.id !== p.id); await saveAi(s); await bumpChanges(1); again(); } }));
    list.append(el("div", { class: "idea" }, el("b", { text: p.title }), p.note ? el("div", { class: "muted small", text: p.note }) : null, pre, btns,
      p.updatedAt ? el("div", { class: "muted small", text: `Cambiado: ${fmtDate(p.updatedAt)}` }) : null));
  }
  async function editPrompt(p) {
    const isNew = !p;
    p = p || { id: uid("pr"), title: "", text: "", note: "", createdAt: Date.now() };
    const t = el("input", { type: "text", value: p.title, class: "full", placeholder: "Ej.: Explicar la armonía de la canción" });
    const n = el("input", { type: "text", value: p.note || "", class: "full", placeholder: "Para qué sirve (opcional)" });
    const x = el("textarea", { rows: 14, class: "full" }); x.value = p.text;
    const v = await dialog({ title: isNew ? "Nuevo prompt" : "Editar prompt", help: "ia", wide: true,
      body: el("div", {}, el("div", { class: "field" }, el("label", { text: "Título" }), t), el("div", { class: "field" }, el("label", { text: "Nota" }), n), el("div", { class: "field" }, el("label", { text: "Texto del prompt" }), x)),
      buttons: [{ label: "Cancelar", value: null }, { label: "Guardar", primary: true, validate: () => Boolean(x.value.trim()), value: () => ({ title: t.value.trim() || "Prompt", note: n.value.trim(), text: x.value }) }] });
    if (!v) return;
    Object.assign(p, v, { updatedAt: Date.now() });
    if (isNew) s.prompts.push(p);
    await saveAi(s); await bumpChanges(1); again();
  }
  box.append(el("section", { class: "panel" },
    el("h3", { text: "Mis prompts" }),
    el("p", { class: "muted small", text: "Guarda aquí los prompts que uses con la IA. Van en las copias de seguridad." }),
    el("div", { class: "row" }, el("button", { class: "btn", type: "button", text: "+ Nuevo prompt", onclick: () => editPrompt(null) })), list));
  // 3. Mis IA (enlaces)
  const links = el("div", { class: "ai-linklist" });
  s.links.forEach((l, i) => {
    const name = el("input", { type: "text", value: l.name, maxlength: 30, style: { width: "150px" } });
    const url = el("input", { type: "url", value: l.url, class: "full" });
    const save = async () => {
      const u = url.value.trim();
      if (!/^https:\/\/[^\s]+$/i.test(u)) { toast("La dirección debe empezar por https://"); url.value = l.url; return; }
      l.name = name.value.trim() || "IA"; l.url = u; await saveAi(s); toast("Guardado");
    };
    name.addEventListener("change", save); url.addEventListener("change", save);
    const move = async (d) => { const j = i + d; if (j < 0 || j >= s.links.length) return; [s.links[i], s.links[j]] = [s.links[j], s.links[i]]; await saveAi(s); again(); };
    links.append(el("div", { class: "ai-linkrow" }, name, url,
      el("button", { class: "btn small", type: "button", text: "↗", title: "Probar", onclick: () => openUrl(l.url) }),
      el("button", { class: "btn small", type: "button", text: "▲", title: "Subir", onclick: () => move(-1) }),
      el("button", { class: "btn small", type: "button", text: "▼", title: "Bajar", onclick: () => move(1) }),
      el("button", { class: "btn small danger", type: "button", text: "✕", title: "Quitar", onclick: async () => { s.links.splice(i, 1); await saveAi(s); again(); } })));
  });
  box.append(el("section", { class: "panel" },
    el("h3", { text: "Mis IA" }),
    el("p", { class: "muted small", text: "Los botones «↗» de «Preparar para IA» abren estas páginas, en este orden. La app no se conecta con ninguna IA ni guarda claves: solo abre su página. Sin iniciar sesión, algunas no dejan adjuntar archivos o limitan la longitud del mensaje." }),
    links,
    el("div", { class: "row" },
      el("button", { class: "btn", type: "button", text: "+ Añadir IA", onclick: async () => { s.links.push({ id: uid("ia"), name: "Nueva IA", url: "https://" + "example.com/" }); await saveAi(s); again(); } }),
      el("button", { class: "btn", type: "button", text: "Restablecer la lista", onclick: async () => { if (!(await confirmDialog("Restablecer", "¿Volver a la lista de IA con la que viene la app?", "Restablecer"))) return; s.links = DEFAULT_LINKS.map(l => ({ ...l })); await saveAi(s); again(); } }))));
}

export const isAiJsonFile = (f) => /\.(json|txt)$/i.test(f.name) || f.type === "application/json" || f.type === "text/plain";
// Lee un archivo de texto de la IA con un límite de tamaño
export async function readAiFile(f) {
  if (f.size > MAX_TEXT) throw new Error(`«${f.name}» es demasiado grande para ser una canción.`);
  return f.text();
}
