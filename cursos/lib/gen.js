/* Ritmos · generador por células (motor sin interfaz; se prueba aparte con Node).
   Unidad de tiempo: 24 «ticks» por negra (cabe la semicorchea = 6, el tresillo de corcheas = 8 y el de negras = 16).
   Una célula es un patrón escrito en una mini-notación y ocupa 1, 2, 3 o 4 pulsos:
     w redonda · h blanca · q negra · e corchea · s semicorchea · «.» puntillo · «r» delante = silencio
     «~» detrás = ligada a la siguiente · t( … ) = tresillo (sus figuras duran 2/3)
   Cada célula exige las «claves» de las figuras que usa; el generador solo elige células cuyas claves estén marcadas. */
(function (root) {
  'use strict';
  const TPQ = 24;
  const BASE = { w: 96, h: 48, q: 24, e: 12, s: 6 };

  /* ---- Claves que se pueden marcar (figuras, silencios y figuras combinadas) ---- */
  const KEYS = [
    { k: 'w', n: 'Redonda', g: 'n', snip: 'w' },
    { k: 'h', n: 'Blanca', g: 'n', snip: 'h' },
    { k: 'h.', n: 'Blanca con puntillo', g: 'n', snip: 'h.' },
    { k: 'q', n: 'Negra', g: 'n', snip: 'q' },
    { k: 'q.', n: 'Negra con puntillo', g: 'n', snip: 'q.' },
    { k: 'e', n: 'Corchea', g: 'n', snip: 'e' },
    { k: 'e.', n: 'Corchea con puntillo', g: 'n', snip: 'e.' },
    { k: 's', n: 'Semicorchea', g: 'n', snip: 's' },
    { k: 'rw', n: 'Silencio de redonda', g: 'r', snip: 'rw' },
    { k: 'rh', n: 'Silencio de blanca', g: 'r', snip: 'rh' },
    { k: 'rq', n: 'Silencio de negra', g: 'r', snip: 'rq' },
    { k: 'rq.', n: 'Silencio de negra con puntillo', g: 'r', snip: 'rq.' },
    { k: 're', n: 'Silencio de corchea', g: 'r', snip: 're' },
    { k: 'rs', n: 'Silencio de semicorchea', g: 'r', snip: 'rs' },
    { k: 'lig', n: 'Ligaduras', g: 'c', snip: 'e e~ e e' },
    { k: 'sinc', n: 'Síncopas', g: 'c', snip: 'e q e' },
    { k: 't3e', n: 'Tresillo de corcheas', g: 'c', snip: 't(e e e)' },
    { k: 't3q', n: 'Tresillo de negras', g: 'c', snip: 't(q q q)' }
  ];
  const KEYSET = new Set(KEYS.map(x => x.k));

  /* ---- Células: [patrón, peso, etiqueta extra] ---- */
  const SIMPLE = [
    // 1 pulso
    ['q', 10], ['rq', 3], ['e e', 10], ['e re', 3], ['re e', 3],
    ['s s s s', 6], ['e s s', 6], ['s s e', 6], ['s e s', 4, 'sinc'], ['e. s', 6], ['s e.', 2, 'sinc'],
    ['rs s s s', 2], ['re s s', 2], ['s s re', 2], ['e rs s', 2],
    ['t(e e e)', 6], ['t(e re e)', 2], ['t(q e)', 3], ['t(e q)', 2],
    // 2 pulsos
    ['h', 8], ['rh', 2], ['q. e', 8], ['rq. e', 2], ['e q e', 6, 'sinc'], ['e q.', 2, 'sinc'],
    ['e e~ e e', 3], ['q~ e e', 3], ['e e~ q', 3], ['e. s~ e e', 2], ['s s e~ e e', 2],
    ['t(q q q)', 5], ['t(q rq q)', 1], ['t(h q)', 1],
    // 3 pulsos
    ['h.', 6], ['q h', 3, 'sinc'],
    // 4 pulsos
    ['w', 5], ['rw', 1]
  ];
  const COMPOUND = [
    // 1 pulso = negra con puntillo
    ['q.', 10], ['rq.', 2], ['q e', 10], ['e q', 4], ['e e e', 10], ['e re e', 2], ['q re', 3], ['re e e', 2], ['e e re', 2],
    ['e. s e', 5], ['s s e e', 4], ['e s s e', 4], ['e e s s', 4], ['s s s s s s', 3], ['s s q', 3], ['re q', 2],
    // 2 pulsos
    ['h.', 6], ['q.~ q e', 2], ['q e~ e e e', 2]
  ];

  /* ---- Mini-notación → eventos ---- */
  function parse(str) {
    const ev = []; let tup = 0, tid = 0;
    const toks = str.replace(/t\(/g, ' t( ').replace(/\)/g, ' ) ').trim().split(/\s+/);
    for (const tk of toks) {
      if (tk === 't(') { tup = ++tid; continue; }
      if (tk === ')') { tup = 0; continue; }
      const m = tk.match(/^(r?)([whqes])(\.?)(~?)$/);
      if (!m) throw new Error('Célula mal escrita: ' + str);
      const dot = m[3] === '.' ? 1 : 0;
      let d = BASE[m[2]] * (dot ? 1.5 : 1);
      if (tup) d = d * 2 / 3;
      ev.push({ b: m[2], dot, r: !!m[1], tie: !!m[4], d, tp: tup || 0 });
    }
    return ev;
  }
  function reqOf(ev, tag) {
    const R = new Set();
    for (const x of ev) {
      if (x.tp) continue;
      R.add((x.r ? 'r' : '') + x.b + (x.dot ? '.' : ''));
      if (x.tie) R.add('lig');
    }
    const tps = new Set(ev.filter(x => x.tp));
    for (const x of tps) R.add(BASE[x.b] >= 24 ? 't3q' : 't3e');
    // tresillo mixto t(q e): exige el de corcheas; t(h q): el de negras
    if (ev.some(x => x.tp)) { const tot = ev.filter(x => x.tp).reduce((a, x) => a + x.d, 0); R.delete('t3q'); R.delete('t3e'); R.add(tot >= 48 ? 't3q' : 't3e'); }
    if (tag) R.add(tag);
    return R;
  }
  function build(list, bt) {
    return list.map(([s, w, tag]) => {
      const ev = parse(s), tot = ev.reduce((a, x) => a + x.d, 0);
      if (Math.abs(tot / bt - Math.round(tot / bt)) > 1e-9) throw new Error('Célula que no ocupa pulsos enteros: ' + s);
      return { s, w, ev, L: Math.round(tot / bt), req: reqOf(ev, tag), rest: ev.every(x => x.r) };
    });
  }
  const CELLS = { simple: build(SIMPLE, TPQ), compound: build(COMPOUND, 36) };

  /* ---- Compases ---- */
  const METERS = ['2/4', '3/4', '4/4', '6/8', '9/8', '12/8'];
  function meter(ts) {
    const [n, d] = String(ts).split('/').map(Number);
    if (d === 8 && n % 3 === 0) return { ts, n, d, comp: true, bt: 36, nb: n / 3, mt: 36 * n / 3 };
    return { ts, n, d: 4, comp: false, bt: 24, nb: n, mt: 24 * n };
  }
  // dónde puede empezar una célula de L pulsos para que se lea como en los libros
  function okStart(L, pos, nb) {
    if (L === 1) return true;
    if (L === 2) return nb % 2 === 0 ? pos % 2 === 0 : pos <= nb - 2;
    if (L === 3) return pos === 0 || (nb === 4 && pos === 1);
    if (L === 4) return pos === 0 && nb === 4;
    return false;
  }

  /* ---- Niveles (claves marcadas) ---- */
  const LEVELS = {
    simple: [
      { n: 'Negras y blancas', k: ['q', 'h', 'w', 'rq'] },
      { n: 'Corcheas', k: ['q', 'h', 'w', 'e', 'rq', 'rh'] },
      { n: 'Puntillos y ligaduras', k: ['q', 'h', 'w', 'e', 'h.', 'q.', 'rq', 'rh', 're', 'lig'] },
      { n: 'Semicorcheas', k: ['q', 'h', 'e', 's', 'q.', 'h.', 'rq', 're', 'lig'] },
      { n: 'Síncopas', k: ['q', 'h', 'e', 's', 'q.', 'e.', 'rq', 're', 'rs', 'lig', 'sinc'] },
      { n: 'Tresillos', k: ['q', 'h', 'e', 's', 'q.', 'e.', 'rq', 're', 'lig', 'sinc', 't3e', 't3q'] }
    ],
    compound: [
      { n: 'Negras y corcheas', k: ['q.', 'q', 'e', 'h.'] },
      { n: 'Con silencios', k: ['q.', 'q', 'e', 'h.', 'rq.', 're'] },
      { n: 'Semicorcheas y ligaduras', k: ['q.', 'q', 'e', 'h.', 's', 'e.', 'rq.', 're', 'lig'] }
    ]
  };

  /* ---- Generación ---- */
  function pickW(arr, rnd) {
    let t = 0; for (const a of arr) t += a.w2;
    let x = rnd() * t;
    for (const a of arr) { x -= a.w2; if (x <= 0) return a; }
    return arr[arr.length - 1];
  }
  function usable(M, keys) {
    const K = new Set(keys);
    return CELLS[M.comp ? 'compound' : 'simple'].filter(c => [...c.req].every(r => K.has(r)));
  }
  function genMeasure(M, cells, used, rnd, warn) {
    for (let tries = 0; tries < 12; tries++) {
      const out = []; let pos = 0, prev = null, ok = true; const usedNow = new Set();
      while (pos < M.nb) {
        const cand = cells.filter(c => c.L <= M.nb - pos && okStart(c.L, pos, M.nb));
        if (!cand.length) { ok = false; break; }
        cand.forEach(c => {
          let w = c.w;
          const nu = [...c.req].filter(r => !used.has(r) && !usedNow.has(r)).length;
          if (nu) w *= 1 + 9 * nu;                              // que salgan todas las figuras marcadas
          if (prev && c.s === prev.s) w *= .45;                 // variedad
          if (c.rest && prev && prev.rest) w *= .15;            // no encadenar silencios
          c.w2 = w;
        });
        const c = pickW(cand, rnd);
        out.push({ c, pos }); pos += c.L; prev = c; c.req.forEach(r => usedNow.add(r));
      }
      if (!ok) continue;
      if (out.every(o => o.c.rest) && tries < 11) continue;     // compás entero en silencio: otra vez
      out.forEach(o => o.c.req.forEach(r => used.add(r)));
      return toEvents(M, out);
    }
    // ninguna combinación llena el compás con lo marcado: negras (o negras con puntillo)
    warn.push('fill');
    const f = CELLS[M.comp ? 'compound' : 'simple'].find(c => c.s === (M.comp ? 'q.' : 'q'));
    return toEvents(M, Array.from({ length: M.nb }, (_, i) => ({ c: f, pos: i })));
  }
  function toEvents(M, out) {
    const ev = []; let tpBase = 0;
    for (const { c, pos } of out) {
      let t = pos * M.bt, maxTp = 0;
      for (const x of c.ev) {
        ev.push({ t, d: x.d, b: x.b, dot: x.dot, r: x.r, tie: x.tie, tp: x.tp ? tpBase + x.tp : 0, cell: c.s });
        t += x.d; if (x.tp > maxTp) maxTp = x.tp;
      }
      tpBase += maxTp;
    }
    return ev;
  }
  function generate(o) {
    const M = meter(o.meter || '4/4');
    const keys = (o.keys || []).filter(k => KEYSET.has(k));
    const rnd = o.rnd || Math.random;
    const cells = usable(M, keys);
    const used = new Set(), warn = [], measures = [];
    const nm = Math.max(1, Math.min(32, o.measures | 0 || 4));
    for (let i = 0; i < nm; i++) measures.push(genMeasure(M, cells, used, rnd, warn));
    const unused = keys.filter(k => !used.has(k) && cells.some(c => c.req.has(k)));
    const never = keys.filter(k => !cells.some(c => c.req.has(k)));
    return { meter: M.ts, measures, warn: [...new Set(warn)], unused, never };
  }
  // una célula suelta como «compás» (para los iconos de los botones)
  function snippet(s) {
    const ev = parse(s); let t = 0, out = [];
    for (const x of ev) { out.push({ t, d: x.d, b: x.b, dot: x.dot, r: x.r, tie: x.tie, tp: x.tp }); t += x.d; }
    return out;
  }

  const API = { TPQ, KEYS, LEVELS, METERS, CELLS, meter, generate, parse, snippet, usable, okStart };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.G = API;
})(typeof window !== 'undefined' ? window : globalThis);
