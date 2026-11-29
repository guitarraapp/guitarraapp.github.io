/**
 * PUENTE DRIVE PARA COPIAS · versión 2 (compatible con la versión 1)
 *
 * Qué hace: recibe trozos de archivos de la app y los guarda en
 *   Mi unidad / Apps / Backups / <carpeta de la app> / [<subcarpeta> /] <copia> / 0001.part, 0002.part…
 * Novedades de la versión 2 (las apps de la versión 1 siguen funcionando igual):
 *   - «sub» (opcional): subcarpeta dentro de la carpeta de la app (p. ej. general, piezas, pdf).
 *   - «keep: 0» en «fin»: no borrar copias antiguas de esa subcarpeta (piezas, PDF originales).
 *   - «file» y «mime» en «fin»: junta los trozos en un solo archivo (p. ej. un PDF para verlo en Drive).
 *   - No tiene en cuenta lo que está en la papelera de Drive (más robusto que la versión 1).
 * Seguridad:
 *   - Todo va por HTTPS (script.google.com no admite HTTP).
 *   - La clave del puente (SECRET) NO viaja nunca, ni en la URL ni en el cuerpo:
 *     cada petición lleva una firma HMAC-SHA256 que se calcula con ella.
 *   - Hora y número de un solo uso (nonce): una petición capturada no se puede repetir.
 *   - Solo toca Apps/Backups/<carpeta>/…; la retención solo borra carpetas con la descripción propia del puente.
 * Clave SECRET: Configuración del proyecto (engranaje) > Propiedades de la secuencia de
 *   comandos > Añadir propiedad: nombre SECRET, valor = la clave que genera la app (mín. 16).
 * Implementación: Implementar > Nueva implementación > Aplicación web >
 *   Ejecutar como: Yo · Quién tiene acceso: Cualquier usuario.
 * Para actualizar desde la versión 1: pegar este código en el mismo proyecto y
 *   Implementar > Gestionar implementaciones > Editar > Versión: Nueva versión > Implementar
 *   (la dirección /exec y la clave no cambian).
 */
const VERSION = 2;
const ROOT = ['Apps', 'Backups'];
const SKEW = 600000;       // margen de hora: 10 min
const MAXD = 6000000;      // máx. caracteres base64 por petición (~4,5 MB)
const MAXJ = 31457280;     // máx. 30 MB para juntar trozos en un solo archivo
const SUB = '_subiendo_';  // prefijo de copias a medio subir
const ID = /^[0-9A-Za-z_-]{6,80}$/;
const SUBN = /^[a-z0-9_-]{1,30}$/;
const FNAME = /^[^\/\\:*?"<>|\u0000-\u001f]{1,120}$/;
const MIMES = ['application/pdf', 'application/octet-stream'];

function doGet() { return out_({ ok: 0, e: 'post' }); }

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function hex_(b) {
  return b.map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join('');
}
function sha_(s) {
  return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8));
}
function same_(a, b) {
  if (a.length !== b.length) return false;
  var r = 0;
  for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
function nm_(i) { return ('0000' + i).slice(-4) + '.part'; }
function int_(x, a, b) { return typeof x === 'number' && (x | 0) === x && x >= a && x <= b; }

function rootF_() {
  var f = DriveApp.getRootFolder();
  ROOT.forEach(function (n) {
    var x = live_(f.getFoldersByName(n));
    f = x || f.createFolder(n);
  });
  return f;
}
function appF_(app) {
  var r = rootF_(), f = live_(r.getFoldersByName(app));
  return f || r.createFolder(app);
}
// Primer elemento que no está en la papelera (DriveApp también puede devolver los de la papelera)
function live_(it) { while (it.hasNext()) { var x = it.next(); if (!x.isTrashed()) return x; } return null; }
function sub_(af, name, create) {
  var f = live_(af.getFoldersByName(name));
  if (f) return f;
  return create ? af.createFolder(name) : null;
}
function desc_(f) {
  try { var d = JSON.parse(f.getDescription() || ''); return d && d.t ? d : null; } catch (x) { return null; }
}
// Carpeta de trabajo: la de la app o, si viene «sub», su subcarpeta (nunca una copia)
function baseF_(app, p) {
  var af = appF_(app);
  if (p.sub === undefined || p.sub === '') return af;
  if (typeof p.sub !== 'string' || !SUBN.test(p.sub)) return null;
  var it = af.getFoldersByName(p.sub);
  while (it.hasNext()) { var f = it.next(); if (!f.isTrashed() && !desc_(f)) return f; }
  return af.createFolder(p.sub);
}

function doPost(e) {
  try {
    var q;
    try { q = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: 0, e: 'bad' }); }
    if (!q || q.v !== 1 || typeof q.a !== 'string' || typeof q.app !== 'string' || typeof q.ts !== 'number' ||
        typeof q.n !== 'string' || typeof q.ps !== 'string' || typeof q.s !== 'string') return out_({ ok: 0, e: 'bad' });
    var sec = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!sec || sec.length < 16) return out_({ ok: 0, e: 'nosecret' });
    var d = typeof q.d === 'string' ? q.d : '';
    if (d.length > MAXD) return out_({ ok: 0, e: 'big' });
    // 1) firma (todo lo firmado es ASCII)
    var msg = ['1', q.a, q.app, q.ts, q.n, q.ps, d ? sha_(d) : ''].join('|');
    var sig = hex_(Utilities.computeHmacSha256Signature(msg, sec));
    if (!same_(sig, q.s)) { Utilities.sleep(1500); return out_({ ok: 0, e: 'auth' }); }
    // 2) hora y repetición
    if (Math.abs(Date.now() - q.ts) > SKEW) return out_({ ok: 0, e: 'ts' });
    var cache = CacheService.getScriptCache();
    if (!/^[0-9a-f]{32}$/.test(q.n) || cache.get('n' + q.n)) return out_({ ok: 0, e: 'rep' });
    cache.put('n' + q.n, '1', 1500);
    if (!/^[a-z0-9_-]{2,40}$/.test(q.app)) return out_({ ok: 0, e: 'app' });
    var p;
    try { p = JSON.parse(q.ps); } catch (x) { return out_({ ok: 0, e: 'bad' }); }
    if (!p || typeof p !== 'object') p = {};
    // 3) acción (de una en una)
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(25000)) return out_({ ok: 0, e: 'busy' });
    try { return act_(q.a, q.app, p, d); } finally { try { lock.releaseLock(); } catch (x) { } }
  } catch (err) {
    return out_({ ok: 0, e: 'int', m: String(err && err.message || err).slice(0, 120) });
  }
}

function act_(a, app, p, d) {
  var af, sf, it, f, i;
  af = baseF_(app, p);
  if (!af) return out_({ ok: 0, e: 'bad' });
  switch (a) {
    case 'ping':
      return out_({ ok: 1, v: VERSION, folder: ROOT.join('/') + '/' + app + (p.sub ? '/' + p.sub : '') });

    case 'put':
      if (!ID.test(p.id || '') || !int_(p.i, 1, 9999) || !d) return out_({ ok: 0, e: 'bad' });
      sf = sub_(af, SUB + p.id, true);
      it = sf.getFilesByName(nm_(p.i));
      while (it.hasNext()) { f = it.next(); if (!f.isTrashed()) f.setTrashed(true); }
      f = sf.createFile(Utilities.newBlob(Utilities.base64Decode(d), 'application/octet-stream', nm_(p.i)));
      if (typeof p.sz === 'number' && f.getSize() !== p.sz) { f.setTrashed(true); return out_({ ok: 0, e: 'sz' }); }
      return out_({ ok: 1, i: p.i });

    case 'fin': {
      if (!ID.test(p.id || '') || !int_(p.total, 1, 9999) || typeof p.size !== 'number') return out_({ ok: 0, e: 'bad' });
      var join = p.file !== undefined;
      if (join && (typeof p.file !== 'string' || !FNAME.test(p.file) || MIMES.indexOf(p.mime) < 0 || p.size > MAXJ)) return out_({ ok: 0, e: 'bad' });
      sf = sub_(af, SUB + p.id, false);
      if (!sf) { // ¿ya estaba terminada? (respuesta perdida en un reintento)
        if (join) {
          var jf = live_(af.getFilesByName(p.file));
          return jf && jf.getSize() === p.size ? out_({ ok: 1, again: 1 }) : out_({ ok: 0, e: 'nf' });
        }
        var fin = sub_(af, p.id, false), ds = fin && desc_(fin);
        return ds && ds.t === p.total && ds.s === p.size ? out_({ ok: 1, again: 1 }) : out_({ ok: 0, e: 'nf' });
      }
      var n = 0, sum = 0, seen = {};
      it = sf.getFiles();
      while (it.hasNext()) {
        f = it.next();
        if (f.isTrashed()) continue;
        var nm = f.getName();
        if (/^\d{4}\.part$/.test(nm)) { seen[nm] = 1; n++; sum += f.getSize(); }
      }
      for (i = 1; i <= p.total; i++) if (!seen[nm_(i)]) return out_({ ok: 0, e: 'miss', m: 'falta ' + nm_(i) });
      if (n !== p.total || sum !== p.size) return out_({ ok: 0, e: 'miss', m: n + '/' + p.total + ' trozos · ' + sum + '/' + p.size + ' bytes' });
      if (join) { // un solo archivo legible en Drive; la versión anterior del mismo nombre va a la papelera
        var bytes = [];
        for (i = 1; i <= p.total; i++) bytes = bytes.concat(live_(sf.getFilesByName(nm_(i))).getBlob().getBytes());
        it = af.getFilesByName(p.file);
        while (it.hasNext()) { f = it.next(); if (!f.isTrashed()) f.setTrashed(true); }
        af.createFile(Utilities.newBlob(bytes, p.mime, p.file));
        sf.setTrashed(true);
        clean_(af);
        return out_({ ok: 1, file: p.file });
      }
      sf.setDescription(JSON.stringify({ t: p.total, s: p.size, n: String(p.name || '').slice(0, 120), d: new Date().toISOString() }));
      it = af.getFoldersByName(p.id);
      while (it.hasNext()) { var old = it.next(); if (!old.isTrashed() && desc_(old)) old.setTrashed(true); }
      sf.setName(p.id);
      var keep = p.keep === 0 ? 0 : (int_(p.keep, 2, 50) ? p.keep : 10);
      var tr = keep ? retain_(af, keep) : 0;
      clean_(af);
      return out_({ ok: 1, trashed: tr });
    }

    case 'list': {
      var r = [];
      it = af.getFolders();
      while (it.hasNext()) {
        f = it.next();
        if (f.isTrashed() || f.getName().indexOf(SUB) === 0) continue;
        var dd = desc_(f);
        if (dd) r.push({ id: f.getName(), t: dd.t, s: dd.s, n: dd.n, d: f.getDateCreated().toISOString() });
      }
      r.sort(function (x, y) { return x.d < y.d ? 1 : -1; });
      return out_({ ok: 1, l: r });
    }

    case 'get':
      if (!ID.test(p.id || '') || !int_(p.i, 1, 9999)) return out_({ ok: 0, e: 'bad' });
      sf = sub_(af, p.id, false);
      if (!sf || !desc_(sf)) return out_({ ok: 0, e: 'nf' });
      f = live_(sf.getFilesByName(nm_(p.i)));
      if (!f) return out_({ ok: 0, e: 'nf' });
      return out_({ ok: 1, i: p.i, d: Utilities.base64Encode(f.getBlob().getBytes()) });

    case 'del':
      if (!ID.test(p.id || '')) return out_({ ok: 0, e: 'bad' });
      sf = sub_(af, p.id, false);
      if (!sf || !desc_(sf)) return out_({ ok: 0, e: 'nf' });
      sf.setTrashed(true);
      return out_({ ok: 1 });
  }
  return out_({ ok: 0, e: 'bad' });
}

// Solo toca copias creadas por este puente (las que llevan descripción propia).
function retain_(af, keep) {
  var a = [], it = af.getFolders(), f;
  while (it.hasNext()) { f = it.next(); if (!f.isTrashed() && f.getName().indexOf(SUB) !== 0 && desc_(f)) a.push(f); }
  a.sort(function (x, y) { return y.getDateCreated() - x.getDateCreated(); });
  var k = 0;
  for (var i = keep; i < a.length; i++) { a[i].setTrashed(true); k++; }
  return k;
}
// Copias a medio subir de hace más de un día: a la papelera.
function clean_(af) {
  var it = af.getFolders(), f;
  while (it.hasNext()) {
    f = it.next();
    if (!f.isTrashed() && f.getName().indexOf(SUB) === 0 && Date.now() - f.getDateCreated().getTime() > 864e5) f.setTrashed(true);
  }
}
