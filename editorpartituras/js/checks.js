// 11.20: «Revisar la pieza». Busca cosas que no se ven en la hoja pero cambian lo que suena:
// trozos de filas de cajas, filas de compases repetidas una encima de otra, filas con un hueco o fuera de la hoja.
import { rowGeo } from "./practice.js";

const area = (b) => Math.max(0, b.w) * Math.max(0, b.h);
function inter(a, b) {
  const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y);
  const w = Math.min(a.x + a.w, b.x + b.w) - x, h = Math.min(a.y + a.h, b.y + b.h) - y;
  return w > 0 && h > 0 ? { x, y, w, h } : null;
}
const geoBox = (o) => { const g = rowGeo(o); return { x: g.xs[0], y: g.y, w: g.xs[g.xs.length - 1] - g.xs[0], h: g.h, n: g.xs.length - 1 }; };
const isRow = (o) => o.t === "meas" || (o.t === "boxes" && o.meas !== false);
// mismo contenido (para poder borrar la copia sin perder nada)
function sameRow(a, b) {
  if (a.t !== b.t) return false;
  if (a.t === "boxes") return JSON.stringify(a.cells.map(c => c.c)) === JSON.stringify(b.cells.map(c => c.c)) && JSON.stringify(a.ch || {}) === JSON.stringify(b.ch || {});
  return JSON.stringify(a.cuts) === JSON.stringify(b.cuts) && JSON.stringify(a.ch || {}) === JSON.stringify(b.ch || {});
}
const rowName = (o) => (o.t === "boxes" ? `fila de cajas${o.label ? ` «${o.label}»` : ""} (${o.cells.map(c => c.c.filter(Boolean).join("/") || "–").join(" · ")})` : "fila de compases");

// Devuelve [{ id, pageId, pageNo, ids, msg, fix }]; fix = ids a borrar al arreglar (vacío si hay que mirarlo a mano)
export function pieceIssues(piece) {
  const out = [];
  piece.pages.forEach((pg, pi) => {
    const rows = pg.objs.filter(isRow);
    const where = `Hoja ${pi + 1}`;
    // 1) trozos de filas de cajas: se ven a medias (o nada) y antes sonaban como compases enteros
    for (const o of rows) if (o.t === "boxes" && o.crop) {
      const g = geoBox(o), vis = inter(o.crop, { x: g.x, y: g.y, w: g.w, h: g.h });
      out.push({ id: "crop:" + o.id, pageId: pg.id, pageNo: pi + 1, ids: [o.id], fix: [o.id],
        msg: `${where}: trozo de una ${rowName(o)}${vis ? "" : " que no se ve"}. Salió al marcar una zona que pilló solo el borde de la fila. Ya no suena, pero conviene borrarlo.` });
    }
    const live = rows.filter(o => !(o.t === "boxes" && o.crop));
    // 2) filas de compases una encima de otra: cada una suma sus compases
    const done = new Set();
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const a = live[i], b = live[j], A = geoBox(a), B = geoBox(b), I = inter(A, B);
      if (!I || area(I) < 0.5 * Math.min(area(A), area(B))) continue;
      if (done.has(b.id)) continue;
      done.add(b.id);
      const same = sameRow(a, b);
      out.push({ id: "dup:" + a.id + ":" + b.id, pageId: pg.id, pageNo: pi + 1, ids: [a.id, b.id], fix: same ? [b.id] : [],
        msg: same
          ? `${where}: dos ${rowName(a)} iguales, una encima de la otra. Sus compases suenan dos veces. Al arreglar se borra la copia.`
          : `${where}: una ${rowName(a)} y una ${rowName(b)} se tapan. Las dos suenan. Mira cuál sobra y bórrala.` });
    }
    // 3) filas de cajas con un hueco: lo cortado ya no se ve aquí, pero sus compases siguen sonando
    for (const o of live) if (o.t === "boxes" && o.holes?.length)
      out.push({ id: "hole:" + o.id, pageId: pg.id, pageNo: pi + 1, ids: [o.id], fix: [],
        msg: `${where}: a una ${rowName(o)} le falta un trozo cortado con «Zona», pero suenan todos sus compases. Comprueba que es lo que quieres.` });
    // 4) filas fuera de la hoja: suenan sin verse
    for (const o of live) {
      const g = geoBox(o);
      if (!inter(g, { x: 0, y: 0, w: pg.w, h: pg.h }))
        out.push({ id: "out:" + o.id, pageId: pg.id, pageNo: pi + 1, ids: [o.id], fix: [o.id],
          msg: `${where}: una ${rowName(o)} está fuera de la hoja: suena sin verse. Al arreglar se borra.` });
    }
  });
  return out;
}
// Firma de los avisos (para «no volver a avisar de esto en esta pieza»)
export const issuesSig = (list) => list.map(x => x.id).sort().join("|").slice(0, 2000);
