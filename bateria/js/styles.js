// Estilos de fábrica. Cada línea es un instrumento; cada grupo separado por espacio es un pulso.
// «.» nada · «o» flojo · «x» normal · «X» fuerte. A y B: ritmo; R: redoble; F: final (si falta, se crea uno sencillo).
// Estos ritmos no se pueden cambiar: «Copiar para editar» crea una copia tuya en «Mis ritmos».
const S = [];
const add = (o) => S.push(o);

/* ---------------- Rock y pop ---------------- */
add({ id: "f-rock", name: "Rock", cat: "Rock y pop", ts: "4/4", tempo: 100, kit: "potente", desc: "Rock básico: charles a corcheas; B con ride.",
  parts: {
    A: { charles: "x.x. X.x. x.x. X.x.", caja: ".... X... .... X...", bombo: "X... ..x. x.x. ...." },
    B: { ride: "x.x. x.x. x.x. x.x.", campana: "x... x... x... x...", caja: "o... X... .... X..o", bombo: "X... ..x. x.x. ..x." },
    R: { charles: "x.x. x.x. .... ....", caja: ".... X... XxXx ....", toma: ".... .... .... xx..", tomg: ".... .... .... ..xX", bombo: "X... .... X... X..." },
  } });
add({ id: "f-rock-duro", name: "Rock duro", cat: "Rock y pop", ts: "4/4", tempo: 120, kit: "potente", desc: "Bombo más movido y charles abierto en B.",
  parts: {
    A: { charles: "X.x. X.x. X.x. X.x.", caja: ".... X... .... X...", bombo: "X.x. ..xx X.x. ...." },
    B: { charlesab: "X.x. X.x. X.x. X.x.", caja: ".... X... .... X...", bombo: "X.x. ..xx X.x. ..x.", crash: "X... .... .... ...." },
    R: { caja: "X.x. X.x. XxXx XxXx", toma: ".... .... x... ....", tomm: ".... .... ..x. ....", tomg: ".... .... .... x.x.", bombo: "X... X... X... X..." },
  } });
add({ id: "f-pop", name: "Pop", cat: "Rock y pop", ts: "4/4", tempo: 100, kit: "estandar", desc: "Charles a semicorcheas suave; B con palmas.",
  parts: {
    A: { charles: "xoxo xoxo xoxo xoxo", caja: ".... X... .... X...", bombo: "X... ...x x.x. ...." },
    B: { charles: "X.x. X.x. X.x. X.x.", caja: ".... X... .... X...", palmada: ".... x... .... x...", bombo: "X... ...x x.x. ..x." },
    R: { charles: "xoxo xoxo .... ....", caja: ".... X... x.x. XxXx", bombo: "X... .... X... ...." },
  } });
add({ id: "f-pop-rock", name: "Pop rock (charles abierto)", cat: "Rock y pop", ts: "4/4", tempo: 110, kit: "sala",
  parts: {
    A: { charles: "x.x. x.x. x.x. x.x.", charlesab: ".... .... .... ..x.", caja: ".... X... .... X...", bombo: "X... ..X. X... ...." },
    B: { ride: "x.x. x.x. x.x. x.x.", caja: ".... X... .... X...", bombo: "X... ..X. X.x. ...." },
  } });
add({ id: "f-balada", name: "Balada", cat: "Rock y pop", ts: "4/4", tempo: 70, kit: "sala", desc: "A con golpe de aro, B con caja.",
  parts: {
    A: { charles: "x.x. x.x. x.x. x.x.", aro: ".... x... .... x...", bombo: "X... .... ..x. ...." },
    B: { ride: "x.x. x.x. x.x. x.x.", caja: ".... X... .... X...", bombo: "X... ...x ..x. ...." },
    R: { charles: "x.x. x.x. .... ....", caja: ".... x... .... ....", toma: ".... .... x.x. ....", tomm: ".... .... .... x...", tomg: ".... .... .... ..x." , bombo: "X... .... .... ...." },
  } });
add({ id: "f-balada-128", name: "Balada 12/8", cat: "Rock y pop", ts: "12/8", tempo: 60, kit: "sala", desc: "Balada lenta en tresillos (como «Ti amo» o un blues lento).",
  parts: {
    A: { charles: "xoo xoo xoo xoo", caja: "... X.. ... X..", bombo: "X.. ..x X.. ..." },
    B: { ride: "xoo xoo xoo xoo", caja: "... X.. ... X..", bombo: "X.. ..x X.. ..x" },
    R: { charles: "xoo xoo ... ...", caja: "... X.. xxx ...", toma: "... ... ... xx.", tomg: "... ... ... ..X", bombo: "X.. ... ... ..." },
  } });
add({ id: "f-disco", name: "Disco", cat: "Rock y pop", ts: "4/4", tempo: 118, kit: "estandar", desc: "Bombo en cada pulso y charles abierto a contratiempo.",
  parts: {
    A: { charles: "x... x... x... x...", charlesab: "..x. ..x. ..x. ..x.", caja: ".... X... .... X...", bombo: "X... X... X... X..." },
    B: { charles: "xoxo xoxo xoxo xoxo", charlesab: "..x. ..x. ..x. ..x.", caja: ".... X... .... X...", palmada: ".... x... .... x...", bombo: "X... X... X... X..." },
  } });
add({ id: "f-funk", name: "Funk", cat: "Rock y pop", ts: "4/4", tempo: 95, kit: "estandar", swing: 15, swMode: "16",
  parts: {
    A: { charles: "x.x. x.x. x.x. x.x.", charlesab: ".... .... .... ..x.", caja: ".... X..o .o.. X..o", bombo: "X... ..x. ..x. .x.." },
    B: { charles: "xoxo xoxo xoxo xoxo", caja: ".... X..o .o.. X...", bombo: "X..x ..x. ..x. ...." },
    R: { charles: "x.x. x.x. .... ....", caja: ".... X..o XoXo xXxX", bombo: "X... ..x. .... ...." },
  } });
add({ id: "f-hiphop", name: "Hip hop / R&B", cat: "Rock y pop", ts: "4/4", tempo: 88, kit: "electronica", swing: 35, swMode: "16",
  parts: {
    A: { charles: "x.x. x.x. x.x. x.x.", caja: ".... X... .... X...", bombo: "X... ..x. ..X. ...." },
    B: { charles: "xxxx x.x. xxxx x.x.", caja: ".... X... .... X...", palmada: ".... X... .... X...", bombo: "X..x ..x. ..X. ...." },
  } });

/* ---------------- Blues, jazz y country ---------------- */
add({ id: "f-shuffle", name: "Blues shuffle", cat: "Blues, jazz y country", ts: "12/8", tempo: 80, kit: "sala", desc: "Shuffle de blues; B con ride.",
  parts: {
    A: { charles: "x.x x.x x.x x.x", caja: "... X.. ... X..", bombo: "X.. ..x X.. ..." },
    B: { ride: "x.x x.x x.x x.x", caja: "..o X.o ..o X..", bombo: "X.x ..x X.x ...", charlespie: "... x.. ... x.." },
    R: { charles: "x.x x.x ... ...", caja: "... X.. xxx xxX", bombo: "X.. ... ... ..." },
  } });
add({ id: "f-shuffle-rapido", name: "Shuffle rápido (rock and roll)", cat: "Blues, jazz y country", ts: "4/4", tempo: 150, kit: "estandar", swing: 100, swMode: "8",
  parts: {
    A: { charles: "x.x. x.x. x.x. x.x.", caja: ".... X... .... X...", bombo: "X... ..x. X... ..x." },
    B: { ride: "x.x. x.x. x.x. x.x.", caja: ".... X... .... X...", bombo: "X... ..x. X.x. ..x." },
  } });
add({ id: "f-jazz", name: "Jazz swing", cat: "Blues, jazz y country", ts: "4/4", tempo: 140, kit: "jazz", swing: 100, swMode: "8", desc: "Ride de jazz y charles en 2 y 4; B con la caja «comping».",
  parts: {
    A: { ride: "X... x.x. X... x.x.", charlespie: ".... x... .... x...", bombo: "o... o... o... o..." },
    B: { ride: "X... x.x. X... x.x.", charlespie: ".... x... .... x...", caja: "..o. .... ..o. o...", bombo: "o... o... o..x o..." },
    R: { ride: "X... .... .... ....", caja: "..x. x.x. X.x. X...", bombo: "o... .... .... ..x." },
  } });
add({ id: "f-escobillas", name: "Balada con escobillas", cat: "Blues, jazz y country", ts: "4/4", tempo: 66, kit: "escobillas", swing: 100, swMode: "8",
  parts: {
    A: { caja: "oooo xooo oooo xooo", charlespie: ".... x... .... x...", bombo: "x... .... x... ...." },
    B: { ride: "x... x.x. x... x.x.", caja: ".... x... .... x...", charlespie: ".... x... .... x...", bombo: "x... .... x... ...." },
  } });
add({ id: "f-country", name: "Country (tren)", cat: "Blues, jazz y country", ts: "4/4", tempo: 140, kit: "estandar", desc: "El ritmo de tren: caja a semicorcheas con acentos.",
  parts: {
    A: { caja: "oxoo Xooo oxoo Xooo", charlespie: ".... x... .... x...", bombo: "X... .... X... ...." },
    B: { charles: "x.x. x.x. x.x. x.x.", caja: ".... X... .... X...", bombo: "X... x... X... x..." },
  } });
add({ id: "f-vals", name: "Vals", cat: "Blues, jazz y country", ts: "3/4", tempo: 120, kit: "sala",
  parts: {
    A: { bombo: "X... .... ....", aro: ".... x... x...", charles: "x... x... x..." },
    B: { bombo: "X... .... ....", caja: ".... x... x...", ride: "x... x.x. x.x." },
    R: { caja: "x... x.x. XxXx", tomg: ".... .... ....", bombo: "X... .... ...." },
  } });

/* ---------------- Latinos ---------------- */
add({ id: "f-rumba", name: "Rumba", cat: "Latinos", ts: "4/4", tempo: 110, kit: "estandar", desc: "Rumba con palmas a contratiempo y bongós.",
  parts: {
    A: { palmada: "..x. ..x. ..x. ..x.", aro: ".... X... .... X...", bombo: "X... ..x. X... ..x.", shaker: "xoxo xoxo xoxo xoxo" },
    B: { palmada: "..x. X.x. ..x. X.x.", bongoa: "x.x. ..x. x.x. ..x.", bongog: "...x x... ...x x...", bombo: "X... ..x. X... ..x.", shaker: "xoxo xoxo xoxo xoxo" },
  } });
add({ id: "f-bossa", name: "Bossa nova", cat: "Latinos", ts: "4/4", tempo: 130, kit: "jazz", bars: 2, desc: "Bossa con su clave de dos compases en el aro.",
  parts: {
    A: { charles: "x.x. x.x. x.x. x.x. | x.x. x.x. x.x. x.x.", aro: "x..x ..x. ..x. .x.. | ..x. .x.. x... ....", bombo: "x..x x..x x..x x..x | x..x x..x x..x x..x" },
    B: { ride: "x.x. x.x. x.x. x.x. | x.x. x.x. x.x. x.x.", aro: "x..x ..x. ..x. .x.. | ..x. .x.. x... ....", bombo: "x..x x..x x..x x..x | x..x x..x x..x x..x", shaker: "xoxo xoxo xoxo xoxo | xoxo xoxo xoxo xoxo" },
  } });
add({ id: "f-bolero", name: "Bolero", cat: "Latinos", ts: "4/4", tempo: 90, kit: "sala", desc: "Bolero con bongós y maracas (como «Perfidia»).",
  parts: {
    A: { maracas: "xoxo xoxo xoxo xoxo", bongoa: "x... x.x. x... x.x.", bongog: ".... ..x. .... ..xx", aro: ".... x... .... x...", bombo: "X... .... X... ...." },
    B: { maracas: "xoxo xoxo xoxo xoxo", congaa: "..x. ..xx ..x. ..xx", congam: "x... x... x... x...", aro: ".... x... .... x...", bombo: "X... ..x. X... ...." },
  } });
add({ id: "f-cumbia", name: "Cumbia", cat: "Latinos", ts: "4/4", tempo: 95, kit: "estandar",
  parts: {
    A: { shaker: "xoxo xoxo xoxo xoxo", charlesab: "..x. ..x. ..x. ..x.", aro: ".... x... .... x...", bombo: "X... .... X... ...." },
    B: { shaker: "xoxo xoxo xoxo xoxo", congaa: "..x. ..x. ..x. ..xx", congam: "x... x... x... x...", aro: ".... x... .... x...", bombo: "X... .... X... ...." },
  } });
add({ id: "f-son", name: "Son / salsa (clave 3-2)", cat: "Latinos", ts: "4/4", tempo: 100, kit: "estandar", bars: 2,
  parts: {
    A: { claves: "x..x ..x. .... .... | .... x... x... ....", cencerro: "X.x. x.x. X.x. x.x. | X.x. x.x. X.x. x.x.", congam: "x... .... x... .... | x... .... x... ....", congaa: ".... ..xx .... ..xx | .... ..xx .... ..xx", bombo: ".... .... .... x... | .... .... .... x..." },
    B: { claves: "x..x ..x. .... .... | .... x... x... ....", campana: "x.x. x.x. x.x. x.x. | x.x. x.x. x.x. x.x.", congam: "x... .... x... .... | x... .... x... ....", congaa: ".... ..xx .... ..xx | .... ..xx .... ..xx", bongoa: "x.x. x.x. x.x. x.x. | x.x. x.x. x.x. x.x.", bombo: ".... .... .... x... | .... .... .... x..." },
  } });
add({ id: "f-regueton", name: "Reguetón (dembow)", cat: "Latinos", ts: "4/4", tempo: 92, kit: "electronica",
  parts: {
    A: { bombo: "X... X... X... X...", caja: "...x ..x. ...x ..x.", charles: "x.x. x.x. x.x. x.x." },
    B: { bombo: "X... X... X... X...", caja: "...x ..x. ...x ..x.", palmada: "...x ..x. ...x ..x.", charles: "xxxx x.x. xxxx x.x." },
  } });
add({ id: "f-reggae", name: "Reggae (one drop)", cat: "Latinos", ts: "4/4", tempo: 76, kit: "estandar", swing: 40, swMode: "8",
  parts: {
    A: { charles: "x.x. x.x. x.x. x.x.", aro: ".... .... X... ....", bombo: ".... .... X... ...." },
    B: { charles: "x.x. x.x. x.x. x.x.", aro: ".... .... X... ....", bombo: "X... X... X... X..." },
  } });

/* ---------------- Otros ---------------- */
add({ id: "f-68", name: "6/8 lento", cat: "Otros", ts: "6/8", tempo: 56, kit: "sala",
  parts: {
    A: { charles: "xoo xoo", aro: "... X..", bombo: "X.. ..." },
    B: { ride: "xoo xoo", caja: "... X..", bombo: "X.. ..x" },
  } });
add({ id: "f-pasodoble", name: "Marcha / pasodoble", cat: "Otros", ts: "2/4", tempo: 110, kit: "estandar",
  parts: {
    A: { bombo: "X... x...", caja: "..x. ..x.", crash: "..o. ..o." },
    B: { bombo: "X... x...", caja: "XxXx xxx.", crash: "..o. ..o." },
  } });
add({ id: "f-54", name: "5/4", cat: "Otros", ts: "5/4", tempo: 100, kit: "estandar", desc: "Compás de cinco (3 + 2).",
  parts: {
    A: { charles: "x.x. x.x. x.x. x.x. x.x.", caja: ".... .... X... .... X...", bombo: "X... ..x. .... X... ...." },
  } });
add({ id: "f-metronomo", name: "Metrónomo (claves)", cat: "Otros", ts: "4/4", tempo: 80, kit: "estandar", desc: "Un clic por pulso, el primero más fuerte.",
  parts: {
    A: { claves: "X... x... x... x..." },
    B: { claves: "X.x. x.x. x.x. x.x." },
    R: { claves: "X... x... x... x..." },
    F: { claves: "X... .... .... ...." },
  } });

export const BUILTIN = S;
