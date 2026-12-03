// Catálogo de ejercicios. Cada ejercicio genera una «vuelta»: una lista de casillas (una por nota o silencio).
// Casilla: { s: cuerda 1-6, f: traste, fing: dedo 1-4 (0 = al aire), tech: "H" | "P" | null } o { rest: true }
export const OPEN_MIDI = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 };
export const midiOf = (s, f) => OPEN_MIDI[s] + f;

// Las 24 permutaciones de 1-2-3-4, de más fácil a más difícil (las que cruzan dedos, al final)
export const PERMS = (() => {
  const out = [], go = (a, r) => { if (!r.length) out.push(a.join("")); r.forEach((x, i) => go([...a, x], r.filter((_, j) => j !== i))); };
  go([], [1, 2, 3, 4]);
  const diff = (p) => { let d = 0; for (let i = 1; i < 4; i++) d += Math.abs(+p[i] - +p[i - 1]); return d + (p[0] === "1" || p[0] === "4" ? 0 : 1); };
  return out.sort((a, b) => diff(a) - diff(b) || a.localeCompare(b));
})();

const PAIRS = ["1-2", "1-3", "1-4", "2-3", "2-4", "3-4"];
const SPANS = { 4: [0, 1, 2, 3], 5: [0, 1, 3, 4], 6: [0, 2, 3, 5], 7: [0, 2, 4, 6] };

// Orden de cuerdas de una vuelta: de grave a aguda (6 → 1) y, si se pide, de vuelta
function stringOrder(p) {
  const up = [...p.strings].sort((a, b) => b - a); // 6,5,4…
  if (p.dir === "idavuelta" && up.length > 1) return { order: [...up, ...up.slice(0, -1).reverse()], back: up.length };
  return { order: up, back: Infinity };
}
// Traste de inicio de la vuelta n según cómo se mueve la mano por el mástil
function lapFret(p, lap, width = 4) {
  const lo = Math.max(1, p.fret), hi = Math.max(lo, 13 - width);
  const n = hi - lo + 1;
  if (p.shift === "sube") return lo + (lap % n);
  if (p.shift === "baja") return lo - (lap % lo); // del traste elegido hacia la cejuela (hasta el 1) y vuelta a empezar
  if (p.shift === "subebaja") { if (n === 1) return lo; const per = 2 * (n - 1), k = lap % per; return lo + (k < n ? k : per - k); }
  return lo;
}
const padTo = (ev, npb) => { while (ev.length % npb) ev.push({ rest: true }); return ev; };

// ---- Generadores ----
function fourFinger(p, lap, permFor) {
  const base = lapFret(p, lap, p.span ? SPANS[p.span][3] + 1 : 4), offs = p.span ? SPANS[p.span] : [0, 1, 2, 3];
  const { order, back } = stringOrder(p), ev = [];
  order.forEach((s, i) => {
    let perm = permFor(lap, i);
    if (i >= back && p.reverse) perm = [...perm].reverse().join("");
    for (const ch of perm) { const d = +ch; ev.push({ s, f: base + offs[d - 1], fing: d }); }
  });
  return ev;
}
function spider(p, lap) {
  const base = lapFret(p, lap), ev = [];
  const strs = [...p.strings].sort((a, b) => b - a);
  const pairs = []; for (let i = 0; i < strs.length - 1; i++) if (strs[i] - strs[i + 1] === 1) pairs.push([strs[i], strs[i + 1]]);
  if (!pairs.length) pairs.push([6, 5]);
  const seq = p.variant === "13-24" ? [[1, 0], [3, 0], [2, 1], [4, 1]] : [[1, 0], [2, 1], [3, 0], [4, 1]];
  const list = p.dir === "idavuelta" && pairs.length > 1 ? [...pairs, ...pairs.slice(0, -1).reverse()] : pairs;
  list.forEach(([a, b]) => { for (const [d, w] of seq) ev.push({ s: w ? b : a, f: base + d - 1, fing: d }); });
  return ev;
}
function slurs(p, lap, kind) {
  const base = lapFret(p, lap), [a, b] = p.pair.split("-").map(Number), ev = [];
  const { order } = stringOrder(p);
  for (const s of order) for (let r = 0; r < p.reps; r++) {
    if (kind === "H") ev.push({ s, f: base + a - 1, fing: a }, { s, f: base + b - 1, fing: b, tech: "H" });
    else ev.push({ s, f: base + b - 1, fing: b }, { s, f: base + a - 1, fing: a, tech: "P" });
  }
  return ev;
}
function trill(p, lap) {
  const base = lapFret(p, lap), [a, b] = p.pair.split("-").map(Number), ev = [], n = p.npb * 4;
  for (let i = 0; i < n; i++) { const up = i % 2 === 1; ev.push({ s: p.string, f: base + (up ? b : a) - 1, fing: up ? b : a, tech: i === 0 ? null : up ? "H" : "P" }); }
  return ev;
}

// ---- Parámetros que se pueden cambiar en cada ejercicio ----
// tipo: strings | select | number | toggle
const P_STRINGS = { k: "strings", t: "strings", label: "Cuerdas" };
const P_DIR = { k: "dir", t: "select", label: "Recorrido", opts: [["ida", "Grave → aguda"], ["idavuelta", "Ida y vuelta"]] };
const P_FRET = { k: "fret", t: "number", label: "Traste", min: 1, max: 12 };
const P_SHIFT = { k: "shift", t: "select", label: "Mano por el mástil", opts: [["no", "Quieta"], ["sube", "Sube un traste cada vuelta"], ["baja", "Baja un traste cada vuelta"], ["subebaja", "Sube y baja"]] };
const P_NPB = { k: "npb", t: "select", label: "Notas por pulso", opts: [["1", "1 (negras)"], ["2", "2 (corcheas)"], ["3", "3 (tresillos)"], ["4", "4 (semicorcheas)"]] };
const P_REV = { k: "reverse", t: "toggle", label: "Al volver, al revés (4-3-2-1)" };
const P_PAIR = { k: "pair", t: "select", label: "Dedos", opts: PAIRS.map(x => [x, x]) };

export const BLOCKS = [
  { id: "cal", name: "Calentamiento y flexibilidad", icon: "🤲", desc: "Siempre antes de tocar. Sin guitarra o con ella, con temporizador." },
  { id: "dedos", name: "Dedos · mano izquierda", icon: "✋", desc: "Fuerza, independencia, ligados y aperturas, con metrónomo." },
  { id: "md", name: "Mano derecha y velocidad", icon: "🎯", desc: "i-m, p-i-m-a, trémolo, púa alterna, escalas.", soon: "fase 2" },
  { id: "acordes", name: "Cambios de acorde y CAGED", icon: "🎸", desc: "Un minuto, progresiones y formas CAGED.", soon: "fase 3" },
  { id: "rutina", name: "Rutina diaria", icon: "📅", desc: "La app arma tu sesión de 10-30 minutos.", soon: "fase 4" },
];

export const EXERCISES = [
  {
    id: "crom", block: "dedos", name: "Cromático 1-2-3-4", short: "Un dedo por traste, cuerda a cuerda.",
    how: `<p>Un dedo por traste: el 1 en el primer traste, el 2 en el siguiente… Toca 1-2-3-4 en cada cuerda, de la 6.ª a la 1.ª.</p>
<ul><li>Dedos <b>en la punta</b> y justo detrás del traste. Pulsa con la fuerza justa para que suene limpio, ni más.</li>
<li><b>Deja los dedos puestos</b> mientras puedas (al poner el 4, el 1-2-3 siguen apoyados) y sepáralos poco de la cuerda.</li>
<li>Lento y limpio vale más que rápido y sucio. Sube el tempo solo cuando salga limpio.</li></ul>`,
    params: [P_STRINGS, P_DIR, P_REV, P_FRET, P_SHIFT, P_NPB],
    def: { strings: [6, 5, 4, 3, 2, 1], dir: "idavuelta", reverse: true, fret: 1, shift: "no", npb: "2" },
    key: (p) => `crom|${p.npb}`,
    gen: (p, lap) => fourFinger(p, lap, () => "1234"),
  },
  {
    id: "perm", block: "dedos", name: "Permutaciones", short: "Las 24 combinaciones de 1-2-3-4.",
    how: `<p>El mismo ejercicio cromático pero cambiando el orden de los dedos: 1-3-2-4, 2-4-1-3… Hay 24. Son el mejor ejercicio de <b>independencia</b>: los dedos dejan de moverse «en bloque».</p>
<ul><li>Empieza por las primeras de la lista (las más fáciles) y ve bajando.</li>
<li>Con «Una distinta cada vuelta» o «Al azar», la mano no se acomoda.</li>
<li>Mira el número de dedo encima de cada nota.</li></ul>`,
    params: [{ k: "perm", t: "select", label: "Orden", opts: [["rot", "Una distinta cada vuelta"], ["rnd", "Al azar"], ...PERMS.map(x => [x, x.split("").join("-")])] }, P_STRINGS, P_DIR, P_REV, P_FRET, P_SHIFT, P_NPB],
    def: { perm: "1324", strings: [6, 5, 4, 3, 2, 1], dir: "idavuelta", reverse: true, fret: 1, shift: "no", npb: "2" },
    key: (p) => `perm|${p.perm}|${p.npb}`,
    gen: (p, lap) => {
      const rnd = PERMS[Math.floor(Math.random() * PERMS.length)];
      return fourFinger(p, lap, () => p.perm === "rot" ? PERMS[lap % PERMS.length] : p.perm === "rnd" ? rnd : p.perm);
    },
    title: (p, lap) => p.perm === "rot" ? `Orden de esta vuelta: ${PERMS[lap % PERMS.length].split("").join("-")}` : "",
  },
  {
    id: "arana", block: "dedos", name: "La araña", short: "Dedos alternando entre dos cuerdas.",
    how: `<p>Los dedos «caminan» entre dos cuerdas vecinas: 1 en una cuerda, 2 en la de al lado, 3 en la primera, 4 en la segunda… y pasas al siguiente par de cuerdas.</p>
<ul><li>Cada dedo se queda puesto hasta que le toca moverse: es lo que entrena la independencia.</li>
<li>La variante «1-3 / 2-4» trabaja los saltos de cuerda.</li></ul>`,
    params: [{ k: "variant", t: "select", label: "Variante", opts: [["1234", "1-2-3-4 alternando cuerda"], ["13-24", "1-3 en una cuerda, 2-4 en la otra"]] }, P_STRINGS, P_DIR, P_FRET, P_SHIFT, P_NPB],
    def: { variant: "1234", strings: [6, 5, 4, 3, 2, 1], dir: "idavuelta", fret: 3, shift: "no", npb: "2" },
    key: (p) => `arana|${p.variant}|${p.npb}`,
    gen: spider,
  },
  {
    id: "ligA", block: "dedos", name: "Ligados ascendentes (H)", short: "Martilleo: suena la segunda nota sin pulsar.",
    how: `<p>Pulsa la primera nota y, sin volver a tocar la cuerda, <b>deja caer</b> el otro dedo con decisión sobre su traste (H, <i>hammer-on</i>). Las dos notas deben sonar igual de fuertes.</p>
<ul><li>El golpe sale del nudillo, con el dedo curvado, cerca del traste.</li>
<li>Mantén el primer dedo apoyado.</li></ul>`,
    params: [P_PAIR, { k: "reps", t: "select", label: "Veces en cada cuerda", opts: [["1", "1"], ["2", "2"], ["4", "4"]] }, P_STRINGS, P_DIR, P_FRET, P_SHIFT, P_NPB],
    def: { pair: "1-2", reps: "2", strings: [3, 2, 1], dir: "ida", fret: 5, shift: "no", npb: "2" },
    key: (p) => `ligA|${p.pair}|${p.npb}`,
    gen: (p, lap) => slurs({ ...p, reps: +p.reps }, lap, "H"),
  },
  {
    id: "ligD", block: "dedos", name: "Ligados descendentes (P)", short: "Tirón: el dedo que se va hace sonar la nota de abajo.",
    how: `<p>Pon los dos dedos. Pulsa la nota de arriba y <b>retira el dedo tirando un poco de la cuerda</b> hacia abajo (hacia el suelo), como si la pulsaras con la mano izquierda (P, <i>pull-off</i>). Suena la nota del dedo que se queda.</p>
<ul><li>El dedo que se queda tiene que estar bien firme para que la cuerda no se mueva.</li>
<li>No empujes la cuerda hacia arriba: desafina.</li></ul>`,
    params: [P_PAIR, { k: "reps", t: "select", label: "Veces en cada cuerda", opts: [["1", "1"], ["2", "2"], ["4", "4"]] }, P_STRINGS, P_DIR, P_FRET, P_SHIFT, P_NPB],
    def: { pair: "1-2", reps: "2", strings: [3, 2, 1], dir: "ida", fret: 5, shift: "no", npb: "2" },
    key: (p) => `ligD|${p.pair}|${p.npb}`,
    gen: (p, lap) => slurs({ ...p, reps: +p.reps }, lap, "P"),
  },
  {
    id: "trino", block: "dedos", name: "Trino (ligados seguidos)", short: "H y P sin parar en una cuerda.",
    how: `<p>Solo pulsas la primera nota: luego alternas H y P sin volver a pulsar, todo con la mano izquierda. Es el mejor ejercicio de <b>resistencia</b> de los ligados.</p>
<ul><li>Empieza con 2 notas por pulso y mantén el sonido; si se apaga, vuelve a pulsar al empezar cada vuelta.</li>
<li>Si notas cansancio en el antebrazo, para y descansa.</li></ul>`,
    params: [P_PAIR, { k: "string", t: "select", label: "Cuerda", opts: [["1", "1.ª"], ["2", "2.ª"], ["3", "3.ª"], ["4", "4.ª"], ["5", "5.ª"], ["6", "6.ª"]] }, P_FRET, P_SHIFT, P_NPB],
    def: { pair: "1-2", string: "3", fret: 5, shift: "no", npb: "2" },
    key: (p) => `trino|${p.pair}|${p.npb}`,
    gen: (p, lap) => trill({ ...p, string: +p.string, npb: +p.npb }, lap),
  },
  {
    id: "apert", block: "dedos", name: "Aperturas", short: "Separar los dedos más de un traste.",
    how: `<p>Los cuatro dedos abarcan más de cuatro trastes. Se empieza arriba (trastes estrechos) y se va bajando poco a poco hacia la cejuela, donde los trastes son más anchos.</p>
<ul><li><b>Nunca fuerces</b>: si notas tirantez o dolor, sube de traste o reduce la separación. La apertura se gana con semanas, no con fuerza.</li>
<li>El pulgar, detrás del mástil, a la altura del dedo 2; la muñeca algo adelantada.</li></ul>`,
    params: [{ k: "span", t: "select", label: "Separación", opts: [["5", "5 trastes"], ["6", "6 trastes"], ["7", "7 trastes"]] }, P_STRINGS, P_DIR, P_FRET, P_SHIFT, P_NPB],
    def: { span: "5", strings: [6, 5, 4, 3, 2, 1], dir: "ida", fret: 7, shift: "baja", npb: "1" },
    key: (p) => `apert|${p.span}|${p.npb}`,
    gen: (p, lap) => fourFinger(p, lap, () => "1234"),
  },
];

// Calentamiento: pasos con temporizador (sin metrónomo)
export const WARMUPS = [
  {
    id: "cal-antes", name: "Antes de tocar", mins: "≈ 4 min", short: "Muñecas, dedos y antebrazos, suave.",
    steps: [
      { t: "Sacude las manos", d: "Brazos relajados a los lados. Sacude las manos suavemente, como si te las secaras.", s: 20 },
      { t: "Círculos de muñeca", d: "Puños flojos. Gira las muñecas despacio, 10 veces hacia un lado y 10 hacia el otro.", s: 30 },
      { t: "Abrir y cerrar", d: "Cierra las manos sin apretar y ábrelas del todo, separando bien los dedos. Despacio.", s: 30 },
      { t: "Pulgar con cada dedo", d: "Toca con la punta del pulgar la punta de cada dedo: índice, medio, anular, meñique… y vuelta. Las dos manos.", s: 40 },
      { t: "Separar los dedos", d: "Manos abiertas sobre la mesa. Levanta cada dedo uno a uno, sin que se muevan los demás.", s: 40 },
      { t: "Estirar flexores · mano izquierda", d: "Brazo izquierdo al frente, palma hacia arriba. Con la otra mano lleva los dedos suavemente hacia abajo. Sin dolor: solo tirantez ligera.", s: 20 },
      { t: "Estirar flexores · mano derecha", d: "Lo mismo con el brazo derecho.", s: 20 },
      { t: "Estirar extensores · las dos", d: "Brazo al frente, palma hacia abajo; con la otra mano lleva la mano suavemente hacia ti. Diez segundos cada una.", s: 25 },
      { t: "Con la guitarra: notas largas", d: "Toca notas sueltas muy despacio, apretando lo justo, cualquier traste. Las manos se calientan tocando suave.", s: 45 },
    ],
  },
  {
    id: "cal-pausa", name: "Pausa entre ejercicios", mins: "≈ 1 min", short: "Para descargar la mano izquierda.",
    steps: [
      { t: "Suelta la guitarra", d: "Deja caer los brazos y sacude las manos.", s: 15 },
      { t: "Abrir y cerrar", d: "Abre y cierra las manos despacio.", s: 20 },
      { t: "Estirar flexores", d: "Palma arriba, lleva los dedos suavemente hacia abajo con la otra mano. Una y otra.", s: 25 },
    ],
  },
];
export const SAFETY = "Nada de esto debe doler. Si notas dolor, hormigueo o pinchazos, para y descansa; si se repite, consúltalo con tu médico o fisioterapeuta.";

export const byId = (id) => EXERCISES.find(e => e.id === id);
