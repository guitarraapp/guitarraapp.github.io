// Cursos de guitarra · SUSTITUTO de db.js del editor de Partituras.
// NO abre ninguna base de datos (ni la del editor ni otra). model.js y chords.js (copiados tal cual)
// importan de aquí; Cursos solo usa sus funciones de comprobación y de dibujo, que no tocan la base.
export async function getCustomChords() { return (globalThis.CG_ED_CHORDS && typeof globalThis.CG_ED_CHORDS === "object") ? globalThis.CG_ED_CHORDS : {}; }
const no = async () => { throw new Error("Cursos no abre la base de datos del editor."); };
export const saveCustomChords = no, dbPut = no, dbPutMany = no, dbAll = no, dbDel = no, dbGet = no, dbTx = no;
