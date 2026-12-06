// Fase 11.2: estilos de acompañamiento como DATOS (los de la app y «Mis estilos» usan el mismo formato).
//
// Cada estilo describe UN compás en una cuadrícula de «steps» casillas que ocupan «beats» pulsos del reproductor
// (en 6/8 y 12/8 los pulsos son corcheas). Cada línea es un instrumento; cada carácter, una casilla:
//   Batería y percusión:  X fuerte · x normal · o suave · g muy suave (nota fantasma) · . nada
//   Bajo:  R fundamental (o el bajo de Do/Mi) · r suave · 5 quinta · L quinta por debajo · 8 octava · 3 tercera · 7 séptima
//          6 sexta · 2 novena · a nota de paso desde abajo al acorde siguiente · b desde arriba · - mantener · . silencio
//   Acordes:  D rasgueo abajo · U arriba · d/u suaves · X golpe apagado · K acorde corto · C acorde a la vez · c suave
//             P acorde mantenido · B nota grave · 1-6 una cuerda/nota (1 = la más grave) · - mantener · . apagar
// Partes: A (base), B (variación más llena) y R (redoble, solo en el último compás de cada frase).
// Los espacios y | dentro de una línea se ignoran (sirven para leer mejor).

export const DRUM_KEYS = {
  bombo: 36, caja: 38, aro: 37, caja2: 40, palmas: 39, charles: 42, charles_pie: 44, charles_abierto: 46,
  ride: 51, campana: 53, crash: 49, tom_agudo: 50, tom_medio: 47, tom_grave: 43, pandereta: 54, cencerro: 56,
  bongo_agudo: 60, bongo_grave: 61, conga_apagada: 62, conga_abierta: 63, conga_grave: 64, timbal_agudo: 65, timbal_grave: 66,
  cabasa: 69, maracas: 70, guiro: 73, guiro_largo: 74, claves: 75, triangulo: 81, shaker: 82, castanuelas: 85,
};
export const INSTRUMENTS = {
  chords: [["acero", "Guitarra de acero"], ["nylon", "Guitarra de nailon"], ["electrica", "Guitarra eléctrica limpia"], ["jazz", "Guitarra de jazz"],
    ["piano", "Piano"], ["epiano", "Piano eléctrico"], ["organo", "Órgano"], ["cuerdas", "Cuerdas"], ["pad", "Colchón (pad)"], ["acordeon", "Acordeón"]],
  bass: [["bajo_dedos", "Bajo eléctrico (dedos)"], ["bajo_pua", "Bajo eléctrico (púa)"], ["bajo_acustico", "Contrabajo"]],
  drums: [["kit_estandar", "Batería estándar"], ["kit_escobillas", "Batería con escobillas"], ["kit_jazz", "Batería de jazz"], ["kit_sala", "Batería de sala"]],
};
export const GUITARS = new Set(["acero", "nylon", "electrica", "jazz"]);

// Redobles de batería que se repiten en varios estilos (4/4, 16 casillas)
const F44 = { bombo: "X.......X.......", caja: "....X.......Xx..", tom_agudo: "..............x.", tom_grave: "...............X", charles: "x.o.x.o.x.o....." };
const F44_SUAVE = { bombo: "X.......X.......", caja: "....x.......x.oo", charles: "x.o.x.o.x.o.x..." };
const F44_LATINO = { timbal_agudo: "........x.x.xx..", timbal_grave: "............x.xX", cencerro: "x...x...x......." };

const S = [
  // ---------------- Pop y rock ----------------
  { id: "balada_pop", name: "Balada pop", group: "Pop y rock", beats: 4, steps: 16, chords: "acero", bass: "bajo_dedos", kit: "kit_estandar", crash: true,
    A: { bombo: "X.......X.x.....", caja: "....X.......X...", charles: "x.o.x.o.x.o.x.o.", bajo: "R.....R.5.....a.", acordes: "D...D.U...U.D.U." },
    B: { bombo: "X.....x.X.x.....", caja: "....X.......X..g", charles: "x.x.x.x.x.x.x.x.", bajo: "R...R.r.5...5.a.", acordes: "D.D.D.U.D.U.D.U." },
    R: F44 },
  { id: "balada_rock", name: "Balada rock / medio tiempo", group: "Pop y rock", beats: 4, steps: 16, chords: "acero", bass: "bajo_pua", kit: "kit_sala", crash: true,
    A: { bombo: "X.....x.X.......", caja: "....X.......X...", charles: "x.x.x.x.x.x.x.x.", bajo: "R.R.R.R.R.R.R.5.", acordes: "D...D.U...U.D.U." },
    B: { bombo: "X.....x.X.x.....", caja: "....X.......X..g", charles: "x.x.x.x.x.x.x.o.", charles_abierto: "..............x.", bajo: "R.R.R.R.5.5.8.5.", acordes: "D.D.D.U.D.U.D.U." },
    R: F44 },
  { id: "pop", name: "Pop", group: "Pop y rock", beats: 4, steps: 16, chords: "electrica", bass: "bajo_dedos", kit: "kit_estandar", crash: true,
    A: { bombo: "X.....x.X.x.....", caja: "....X.......X...", charles: "xoxoxoxoxoxoxoxo", bajo: "R.R...r.R.R...5.", acordes: "D...D.U.D...D.U." },
    B: { bombo: "X.....x.X.x...x.", caja: "....X..g....X..g", charles: "xoxoxoxoxoxoxoxo", palmas: "....x.......x...", bajo: "R.R.r.R.R.R.5.a.", acordes: "D.D.U.U.D.D.U.U." },
    R: F44 },
  { id: "rock", name: "Rock", group: "Pop y rock", beats: 4, steps: 16, chords: "electrica", bass: "bajo_pua", kit: "kit_sala", crash: true,
    A: { bombo: "X.......X.X.....", caja: "....X.......X...", charles: "x.x.x.x.x.x.x.x.", bajo: "R.R.R.R.R.R.R.R.", acordes: "D.D.D.D.D.D.D.D." },
    B: { bombo: "X.....X.X.X.....", caja: "....X.......X...", ride: "x.x.x.x.x.x.x.x.", bajo: "R.R.R.R.5.5.8.5.", acordes: "D.D.D.U.D.D.D.U." },
    R: F44 },
  { id: "rock_lento", name: "Rock lento 12/8", group: "Pop y rock", beats: 12, steps: 12, ts: "12/8", chords: "acero", bass: "bajo_dedos", kit: "kit_estandar", crash: true,
    A: { bombo: "X.....X.....", caja: "...X.....X..", charles: "xooxooxooxoo", bajo: "R.....5....a", acordes: "D..d..D..d.." },
    B: { bombo: "X....xX.....", caja: "...X.....X.g", ride: "xooxooxooxoo", bajo: "R..R..5..5.a", acordes: "D.dD.dD.dD.d" },
    R: { bombo: "X.....X.....", caja: "...X.....XXX", tom_grave: "..........xX" } },
  { id: "country", name: "Country", group: "Pop y rock", beats: 4, steps: 16, chords: "acero", bass: "bajo_acustico", kit: "kit_estandar",
    A: { bombo: "X.......X.......", caja: "....x.......x...", charles: "x.x.x.x.x.x.x.x.", bajo: "R.......5.......", acordes: "B...D.U.2...D.U." },
    B: { bombo: "X.......X.......", caja: "gogxgogxgogxgogx", bajo: "R...3...5...a...", acordes: "B...D.U.2...D.U." },
    R: F44_SUAVE },
  { id: "folk", name: "Folk acústico", group: "Pop y rock", beats: 4, steps: 16, chords: "acero", bass: "bajo_acustico", kit: "kit_estandar",
    A: { bombo: "o.......o.......", pandereta: "....x.......x...", bajo: "R.......5.......", acordes: "D...D.U...U.D.U." },
    B: { bombo: "x.......x.......", pandereta: "..o.x.o...o.x.o.", shaker: "x.o.x.o.x.o.x.o.", bajo: "R.....R.5...5...", acordes: "D.D.D.U.D.U.D.U." },
    R: { bombo: "x.......x.......", pandereta: "....x.......xxxx" } },
  { id: "reggae", name: "Reggae", group: "Pop y rock", beats: 4, steps: 16, chords: "electrica", bass: "bajo_dedos", kit: "kit_estandar", swing: 0.25,
    A: { bombo: "........X.......", aro: "........X.......", charles: "x.x.x.x.x.x.x.x.", bajo: "R.....R.5...3...", acordes: "....K.......K..." },
    B: { bombo: "X.......X.......", aro: "........X.......", charles: "x.xox.xox.xox.xo", bajo: "R...R..5....3.a.", acordes: "..K...K...K...K." },
    R: { bombo: "........X.......", caja: "............x.xx", charles: "x.x.x.x.x.x....." } },
  { id: "shuffle", name: "Shuffle / blues", group: "Pop y rock", beats: 4, steps: 8, swing: 1, chords: "electrica", bass: "bajo_dedos", kit: "kit_estandar", crash: true,
    A: { bombo: "X...X...", caja: "..X...X.", charles: "xoxoxoxo", bajo: "R.3.5.6.", acordes: "D.d.D.d." },
    B: { bombo: "X.x.X.x.", caja: "..X...X.", ride: "xoxoxoxo", bajo: "R3568653", acordes: "DdDdDdDd" },
    R: { bombo: "X...X...", caja: "..X..xXX", tom_grave: ".......X" } },
  { id: "blues_lento", name: "Blues lento 12/8", group: "Pop y rock", beats: 12, steps: 12, ts: "12/8", chords: "electrica", bass: "bajo_dedos", kit: "kit_estandar",
    A: { bombo: "X.....X.....", caja: "...X.....X..", ride: "xoox oox oox oo", bajo: "R..3..5..6..", acordes: "D..d..D..d.." },
    B: { bombo: "X..x..X..x..", caja: "...X.....X..", charles: "xooxooxooxoo", bajo: "R.R3.35.56.6", acordes: "D.dD.dD.dD.d" },
    R: { caja: "...X.....xXX", tom_grave: "...........X" } },
  // ---------------- Baladas, valses y punteos ----------------
  { id: "vals", name: "Vals", group: "Baladas y valses", beats: 3, steps: 12, ts: "3/4", chords: "acero", bass: "bajo_acustico", kit: "kit_escobillas",
    A: { bombo: "X...........", aro: "....o...o...", charles: "x...x...x...", bajo: "R...........", acordes: "....K...K..." },
    B: { bombo: "X...........", caja: "....o...o...", ride: "x...x.x.x...", bajo: "R.......5...", acordes: "B...D...D.U." },
    R: { bombo: "X...........", caja: "....o...x.xx" } },
  { id: "vals_lento", name: "Vals lento (arpegio)", group: "Baladas y valses", beats: 3, steps: 12, ts: "3/4", chords: "nylon", bass: "bajo_acustico", kit: "kit_escobillas",
    A: { bajo: "R...........", acordes: "B.3.4.5.4.3." },
    B: { ride: "o...o...o...", bajo: "R.......5...", acordes: "B.3.4.5.6.5." },
    R: {} },
  { id: "balada_68", name: "Balada 6/8", group: "Baladas y valses", beats: 6, steps: 12, ts: "6/8", chords: "acero", bass: "bajo_dedos", kit: "kit_estandar",
    A: { bombo: "X...........", caja: "......X.....", charles: "x.o.o.x.o.o.", bajo: "R.....5.....", acordes: "B.3.4.5.4.3." },
    B: { bombo: "X.......x...", caja: "......X.....", charles: "x.o.o.x.o.o.", bajo: "R.....5...a.", acordes: "D...d.D...d." },
    R: { bombo: "X...........", caja: "......X.x.xx", tom_grave: "..........xX" } },
  { id: "arpegio", name: "Arpegio", group: "Baladas y valses", beats: 4, steps: 16, chords: "nylon", bass: "bajo_acustico", kit: "kit_escobillas",
    A: { bajo: "R.......5.......", acordes: "B.3.4.5.B.3.4.5." },
    B: { shaker: "o.o.o.o.o.o.o.o.", bajo: "R.......5.....a.", acordes: "B.3.4.5.6.5.4.3." },
    R: {} },
  { id: "travis", name: "Punteo travis (fingerstyle)", group: "Baladas y valses", beats: 4, steps: 16, chords: "acero", bass: "", kit: "kit_escobillas",
    A: { acordes: "B.4.2.5.B.4.2.5." },
    B: { acordes: "B.4.2.5.B.6.2.4." },
    R: {} },
  { id: "balada_piano", name: "Balada al piano", group: "Baladas y valses", beats: 4, steps: 16, chords: "piano", bass: "bajo_acustico", kit: "kit_escobillas",
    A: { bajo: "R.......5.......", acordes: "B...3.4.5...4.3." },
    B: { aro: "....o.......o...", ride: "o...o...o...o...", bajo: "R.......5.....a.", acordes: "C.......c...c..." },
    R: {} },
  // ---------------- Latinos ----------------
  { id: "bolero", name: "Bolero", group: "Latinos", beats: 4, steps: 16, chords: "nylon", bass: "bajo_acustico", kit: "kit_estandar",
    A: { bongo_agudo: "x.o.o.o.x.o.o.o.", bongo_grave: "......x.......x.", maracas: "x.o.x.o.x.o.x.o.", bajo: "R.....5.5.......", acordes: "D...X.U.D...X.U." },
    B: { bongo_agudo: "x.o.o.o.x.o.o.o.", bongo_grave: "......x.......x.", maracas: "x.o.x.o.x.o.x.o.", claves: "x.....x.....x...", conga_grave: "............x...", bajo: "R.....5.5.....a.", acordes: "D.U.X.U.D.U.X.U." },
    R: { bongo_agudo: "x.o.o.o.x.xxxx..", bongo_grave: "..............xX", maracas: "x.o.x.o.x.o.x.o." } },
  { id: "bossa", name: "Bossa nova", group: "Latinos", beats: 4, steps: 16, chords: "nylon", bass: "bajo_acustico", kit: "kit_escobillas",
    A: { bombo: "X..xX..xX..xX..x", aro: "x..x..x...x..x..", charles: "x.o.x.o.x.o.x.o.", bajo: "R..5R...5..R5...", acordes: "C..c..c...c..c.." },
    B: { bombo: "X..xX..xX..xX..x", aro: "..x..x...x..x...", ride: "x.o.x.o.x.o.x.o.", bajo: "R..5R..55..R5..a", acordes: "..c..C...c..c..." },
    R: { bombo: "X..xX..xX.......", aro: "x..x..x...xxx.xx" } },
  { id: "chachacha", name: "Chachachá", group: "Latinos", beats: 4, steps: 16, chords: "piano", bass: "bajo_dedos", kit: "kit_estandar",
    A: { cencerro: "X...X...X...X...", guiro: "x.oox.oox.oox.oo", conga_apagada: "....x.......x...", conga_abierta: "............x.x.", bajo: "R.....5.5...5...", acordes: "C...C.c.....C.c." },
    B: { cencerro: "X...X...X.x.X.x.", guiro: "x.oox.oox.oox.oo", conga_apagada: "....x.......x...", conga_abierta: "......x.....x.x.", timbal_agudo: "............x.x.", bajo: "R.....5.5...5.a.", acordes: "C.c.C.c.c.C.c.C." },
    R: F44_LATINO },
  { id: "son", name: "Son / salsa suave", group: "Latinos", beats: 4, steps: 16, chords: "piano", bass: "bajo_dedos", kit: "kit_estandar",
    A: { claves: "x..x..x.....x.x.", conga_apagada: "x.......x.......", conga_abierta: "......x.x.....x.", cencerro: "x...x...x...x...", maracas: "x.x.x.x.x.x.x.x.", bajo: "......R.....5...", acordes: "C..c..c.C..c..c." },
    B: { claves: "x..x..x.....x.x.", conga_apagada: "x...x...x...x...", conga_abierta: "......xx......xx", campana: "x.xxx.xxx.xxx.xx", bajo: "......R...5.5...", acordes: "C.cC.c.cC.cC.c.c" },
    R: F44_LATINO },
  { id: "rumba", name: "Rumba flamenca", group: "Latinos", beats: 4, steps: 16, chords: "nylon", bass: "bajo_acustico", kit: "kit_estandar",
    A: { bombo: "X.....x.X.......", aro: "....x.......x...", palmas: "....X.......X...", bajo: "R.....5.R...5...", acordes: "D...X.U.D.U.X.U." },
    B: { bombo: "X.....x.X.....x.", aro: "....x.......x...", palmas: "..x.X...x.x.X...", castanuelas: "x.x.x.x.x.x.x.x.", bajo: "R.....5.R...5.a.", acordes: "D.U.X.U.D.U.X.U." },
    R: { bombo: "X.....x.X.......", aro: "....x.......xxxx", palmas: "....X.......X.X." } },
  { id: "cumbia", name: "Cumbia", group: "Latinos", beats: 4, steps: 16, chords: "acordeon", bass: "bajo_dedos", kit: "kit_estandar",
    A: { guiro: "x.xxx.xxx.xxx.xx", conga_apagada: "....x.......x...", conga_abierta: "......x.......x.", bombo: "X.......X.......", bajo: "R...5...R...5...", acordes: "..K...K...K...K." },
    B: { guiro: "x.xxx.xxx.xxx.xx", conga_apagada: "....x.......x...", conga_abierta: "......x.x.....x.", campana: "x.x.x.x.x.x.x.x.", bombo: "X.......X.......", bajo: "R...5...R...5.a.", acordes: "..K.K.K...K.K.K." },
    R: { guiro: "x.xxx.xxx.......", timbal_agudo: "........x.x.xx..", timbal_grave: "............x.xX" } },
  { id: "tango", name: "Tango", group: "Latinos", beats: 4, steps: 16, chords: "acordeon", bass: "bajo_acustico", kit: "kit_estandar",
    A: { bajo: "R...R...5...5...", acordes: "K...K...K...K..." },
    B: { bajo: "R..R....5..5..a.", acordes: "K..K....K...K.K." },
    R: {} },
  { id: "habanera", name: "Habanera", group: "Latinos", beats: 2, steps: 8, ts: "2/4", chords: "piano", bass: "bajo_acustico", kit: "kit_estandar",
    A: { bajo: "R..5R.5.", acordes: "C..cC.c.", claves: "x..xx.x." },
    B: { bajo: "R..5R.5.", acordes: "C..cC.c.", claves: "x..xx.x.", maracas: "x.x.x.x." },
    R: {} },
  // ---------------- Españoles y otros ----------------
  { id: "pasodoble", name: "Pasodoble", group: "Españoles y otros", beats: 2, steps: 8, ts: "2/4", chords: "acordeon", bass: "bajo_acustico", kit: "kit_estandar", crash: true,
    A: { bombo: "X...X...", caja: "..x...x.", bajo: "R...5...", acordes: "..K...K." },
    B: { bombo: "X...X...", caja: "..x.x.xx", charles: "x.x.x.x.", bajo: "R...5.a.", acordes: "..K...K." },
    R: { bombo: "X...X...", caja: "..x.xxxx" } },
  { id: "marcha", name: "Marcha / pasacalle", group: "Españoles y otros", beats: 4, steps: 16, chords: "acordeon", bass: "bajo_acustico", kit: "kit_estandar", crash: true,
    A: { bombo: "X.......X.......", caja: "x.ox..x.x.ox..x.", bajo: "R.......5.......", acordes: "....K.......K..." },
    B: { bombo: "X...X...X...X...", caja: "x.ox..x.x.ox..x.", bajo: "R...5...R...5...", acordes: "..K...K...K...K." },
    R: { bombo: "X.......X.......", caja: "x.ox..x.xxxxxxXX" } },
  { id: "swing", name: "Swing / jazz", group: "Españoles y otros", beats: 4, steps: 8, swing: 1, chords: "jazz", bass: "bajo_acustico", kit: "kit_jazz",
    A: { ride: "x.xxx.xx", charles_pie: "..x...x.", bombo: "g.g.g.g.", bajo: "R.3.5.a.", acordes: "K.K.K.K." },
    B: { ride: "x.xxx.xx", charles_pie: "..x...x.", caja: ".....g.g", bajo: "R.3.5.6.", acordes: "K..K.K.." },
    R: { ride: "x.x.....", caja: "..x.xxxx", bombo: "......X." } },
  { id: "gospel", name: "Gospel / soul lento", group: "Españoles y otros", beats: 12, steps: 12, ts: "12/8", chords: "organo", bass: "bajo_dedos", kit: "kit_estandar",
    A: { bombo: "X.....X.....", caja: "...X.....X..", charles: "xooxooxooxoo", palmas: "...X.....X..", bajo: "R.....5....a", acordes: "P..........." },
    B: { bombo: "X....xX.....", caja: "...X.....X..", charles: "xooxooxooxoo", palmas: "...X.....X..", bajo: "R..R..5..5.a", acordes: "C..c..C..c.." },
    R: { caja: "...X.....XXX" } },
];
export const BUILTIN_STYLES = S;

/* ================= Leer y comprobar un estilo (también los de «Mis estilos») ================= */
const DRUM_RE = /^[XxogG.]*$/, BASS_RE = /^[Rr5L83762ab\-._]*$/, CH_RE = /^[DUduXKCcPB1-6\-._]*$/;
export const clean = (s) => String(s || "").replace(/[\s|]/g, "");
// Devuelve { ok, errors[], style } con el estilo normalizado; nunca lanza
export function checkStyle(st) {
  const errors = [];
  const o = st && typeof st === "object" ? st : {};
  const beats = Math.round(Number(o.beats)), steps = Math.round(Number(o.steps));
  if (!(beats >= 1 && beats <= 16)) errors.push("Los pulsos deben ir de 1 a 16.");
  if (!(steps >= 1 && steps <= 48)) errors.push("Las casillas deben ir de 1 a 48.");
  const parts = {};
  for (const P of ["A", "B", "R"]) {
    const src = o[P] && typeof o[P] === "object" ? o[P] : {};
    const out = {};
    for (const [k, v0] of Object.entries(src)) {
      const v = clean(v0);
      if (!v) continue;
      const where = `${P === "R" ? "Redoble" : "Parte " + P}, «${k}»`;
      if (v.length !== steps) errors.push(`${where}: tiene ${v.length} casillas y deberían ser ${steps}.`);
      if (k === "bajo") { if (!BASS_RE.test(v)) errors.push(`${where}: signos no válidos (usa R r 5 L 8 3 7 6 2 a b - . _).`); }
      else if (k === "acordes") { if (!CH_RE.test(v)) errors.push(`${where}: signos no válidos (usa D U d u X K C c P B 1-6 - . _).`); }
      else if (DRUM_KEYS[k] != null) { if (!DRUM_RE.test(v)) errors.push(`${where}: signos no válidos (usa X x o g .).`); }
      else { errors.push(`${where}: no conozco ese instrumento.`); continue; }
      out[k] = v;
    }
    parts[P] = out;
  }
  if (!Object.keys(parts.A).length) errors.push("La parte A no tiene ninguna línea.");
  const pick = (v, list, d) => (list.some(([id]) => id === v) ? v : d);
  const style = {
    id: String(o.id || "").slice(0, 40), name: String(o.name || "Mi estilo").trim().slice(0, 50) || "Mi estilo", group: String(o.group || "Mis estilos").slice(0, 30),
    beats: clampN(beats, 1, 16, 4), steps: clampN(steps, 1, 48, 16), ts: /^\d{1,2}\/\d{1,2}$/.test(o.ts || "") ? o.ts : "",
    swing: clampN(Number(o.swing) || 0, 0, 1, 0), crash: Boolean(o.crash),
    chords: pick(o.chords, INSTRUMENTS.chords, "acero"), bass: o.bass === "" ? "" : pick(o.bass, INSTRUMENTS.bass, "bajo_dedos"), kit: pick(o.kit, INSTRUMENTS.drums, "kit_estandar"),
    A: parts.A, B: Object.keys(parts.B).length ? parts.B : parts.A, R: parts.R,
  };
  return { ok: !errors.length, errors, style };
}
function clampN(v, a, b, d) { return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d; }

// «Mis estilos» en texto (para editarlos en un cuadro de texto) y de vuelta
const PART_TITLES = { A: "[A]", B: "[B]", R: "[Redoble]" };
export function styleToText(st) {
  const lines = [];
  for (const P of ["A", "B", "R"]) {
    lines.push(PART_TITLES[P]);
    for (const [k, v] of Object.entries(st[P] || {})) lines.push(`${k.padEnd(16)}${group4(v, st.steps, st.beats)}`);
    lines.push("");
  }
  return lines.join("\n").trim() + "\n";
}
function group4(v, steps, beats) { // separa en pulsos para leerlo mejor: «x.o. x.o. …»
  let per = steps / beats;
  if (per === 1 && steps % 3 === 0) per = 3; // 6/8 y 12/8 en corcheas: de 3 en 3
  if (!Number.isInteger(per) || per < 2) return v;
  return v.match(new RegExp(`.{1,${per}}`, "g")).join(" ");
}
export function textToParts(text) {
  const parts = { A: {}, B: {}, R: {} }, errors = [];
  let cur = "A";
  String(text || "").split(/\r?\n/).forEach((raw, i) => {
    const line = raw.replace(/#.*$/, "").trim();
    if (!line) return;
    const h = line.match(/^\[(A|B|R|Redoble|Relleno)\]$/i);
    if (h) { cur = /^[ab]$/i.test(h[1]) ? h[1].toUpperCase() : "R"; return; }
    const m = line.match(/^([a-záéíóúñ_]+)\s+(.+)$/i);
    if (!m) { errors.push(`Línea ${i + 1}: no la entiendo (pon el instrumento y luego la cuadrícula).`); return; }
    const k = m[1].toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace("castanuelas", "castanuelas");
    parts[cur][k] = clean(m[2]);
  });
  return { parts, errors };
}
