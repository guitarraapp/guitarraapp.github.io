/* Cursos de guitarra · rasgueos, acordes y cajas de compás (Fase 6, Curso 4).
   - Patrones de rasgueo con flechas (↓ ↑), bajos con el pulgar, apagados y acentos.
   - Sonido: las mismas muestras de guitarra de nailon de Cursos (media/nylon.wav, MuseScore_General, MIT),
     cargadas en el reloj de audio del metrónomo (SND) para que rasgueo y clic vayan exactamente juntos.
   - Acordes: los de lib/diagramas.js y, si un acorde no está, se genera su forma con cejilla (forma de Mi o de La).
   - Cifrado americano (C, Am, F#m, Bb7) y español (Do, Lam, Fa#m, Sib7), en las dos direcciones, y transporte.
   - Dibujo: cajas de compás (una caja por compás, con el acorde, la letra repartida en pulsos y los pulsos debajo)
     y la línea del rasgueo. Sin librerías externas. */
(function(root){'use strict';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------------- patrones ----------------
   Símbolos por casilla: D abajo · U arriba · A abajo con acento · d/u suaves · B bajo (pulgar, la raíz)
   b bajo alterno (la 5.ª del acorde) · X apagado/chasquido (la palma cae sobre las cuerdas) · M abajo apagado
   con el canto de la mano (palm mute) · - la mano pasa sin tocar (el brazo no se para). */
const PAT={
 uno:{n:'Un golpe por compás',ts:'4/4',npb:1,s:'D - - -',d:'Un rasgueo en el «1» y tres pulsos para preparar el acorde siguiente.'},
 dos:{n:'Dos golpes por compás',ts:'4/4',npb:1,s:'D D - -',d:'Rasgueo en el 1 y en el 2; cambias durante el 3 y el 4.'},
 negras:{n:'Negras ↓ ↓ ↓ ↓',ts:'4/4',npb:1,s:'D D D D',d:'Un golpe hacia abajo en cada pulso.'},
 corcheas:{n:'Corcheas ↓↑ ↓↑',ts:'4/4',npb:2,s:'D U D U D U D U',d:'Abajo en el número, arriba en la «y».'},
 pop:{n:'Pop: ↓ ↓↑ ↑↓↑',ts:'4/4',npb:2,s:'D - D U - U D U',d:'Abajo, abajo-arriba, arriba-abajo-arriba: el patrón más usado en pop y baladas.'},
 popAcento:{n:'Pop con acentos en 2 y 4',ts:'4/4',npb:2,s:'D - A U - U A U',d:'El mismo patrón, más fuerte en los pulsos 2 y 4.'},
 palma:{n:'Pop con golpe de palma',ts:'4/4',npb:2,s:'D - X U - U X U',d:'La palma cae sobre las cuerdas en el 2 y en el 4: el golpe seco del pop.'},
 balada:{n:'Balada: bajo y rasgueo suave',ts:'4/4',npb:2,s:'B - d u d u d u',d:'El pulgar toca el bajo en el 1 y la mano rasguea suave el resto.'},
 vals:{n:'Vals: bajo, ↓, ↓',ts:'3/4',npb:1,s:'B D D',d:'Bajo en el 1 y rasgueo en el 2 y en el 3 («pum-chas-chas»).'},
 valsCorch:{n:'Vals con corcheas',ts:'3/4',npb:2,s:'B - D U D U',d:'Bajo en el 1 y abajo-arriba en el 2 y el 3.'},
 ranchera:{n:'Ranchera: bajo, ↓, bajo alterno, ↓',ts:'4/4',npb:1,s:'B D b D',d:'Bajo en el 1, rasgueo en el 2, bajo alterno en el 3 y rasgueo en el 4.'},
 bolero:{n:'Bolero básico',ts:'4/4',npb:2,s:'B - D U X - D U',d:'Bajo en el 1, abajo-arriba en el 2, chasquido en el 3 y abajo-arriba en el 4.'},
 rumba:{n:'Rumba básica',ts:'4/4',npb:2,s:'D - X U D U X U',d:'Abajo en el 1, chasquido en el 2, arriba, abajo-arriba en el 3 y chasquido en el 4.'},
 popModerno:{n:'Pop moderno: corcheas apagadas',ts:'4/4',npb:2,s:'M M D M M M D M',d:'Corcheas hacia abajo con el canto de la mano apoyado junto al puente; abiertas en el 2 y el 4.'},
 tres:{n:'3/4 en negras ↓ ↓ ↓',ts:'3/4',npb:1,s:'D D D',d:'Un golpe en cada pulso del compás de 3.'},
 /* Fase 6.1 · Curso 5 (fingerstyle): p = pulgar en el bajo, P = pulgar en el bajo alterno, i/m/a = cuerdas 3.ª/2.ª/1.ª; «+» = a la vez (pinzado) */
 bajos:{n:'Pulgar en negras (bajo)',ts:'4/4',npb:1,s:'p p p p',d:'El pulgar toca el bajo del acorde en cada pulso.',dedos:1},
 bajoAlt:{n:'Bajo alterno con el pulgar',ts:'4/4',npb:1,s:'p P p P',d:'El pulgar alterna entre la raíz y otra cuerda grave del acorde.',dedos:1},
 pima:{n:'Arpegio p-i-m-a',ts:'4/4',npb:2,s:'p i m a p i m a',d:'Bajo con el pulgar y después índice, medio y anular, una nota por corchea.',dedos:1},
 pimi:{n:'Arpegio p-i-m-i',ts:'4/4',npb:2,s:'p i m i p i m i',d:'Bajo, índice, medio, índice: el arpegio de balada más usado.',dedos:1},
 pinzado:{n:'Pinzado p-(i+m+a)',ts:'4/4',npb:1,s:'p i+m+a P i+m+a',d:'Pulgar en el bajo y los tres dedos a la vez en el pulso siguiente.',dedos:1},
 pulgarI:{n:'Bajo alterno + índice en la «y» del 2 y del 4',ts:'4/4',npb:2,s:'p - P i p - P i',d:'El pulgar no se para; el índice entra entre pulsos.',dedos:1},
 travis:{n:'Travis picking',ts:'4/4',npb:2,s:'p i P m p i P m',d:'Bajo alterno en negras con el pulgar e índice y medio en las «y».',dedos:1},
 travisPinz:{n:'Travis con pinzado en el 1',ts:'4/4',npb:2,s:'p+m i P m p i P m',d:'El mismo Travis, con el pulgar y el medio a la vez en el 1.',dedos:1},
 percusivo:{n:'Travis con golpe percusivo',ts:'4/4',npb:2,s:'p i X m p i X m',d:'En el 2 y el 4 el canto de la mano golpea las cuerdas como una caja.',dedos:1},
 arpVals:{n:'Arpegio en 3/4: p-i-m-i-m-i',ts:'3/4',npb:2,s:'p i m i m i',d:'Para valses y baladas en 3.',dedos:1},
 sincopa:{n:'Síncopa sobre el pulgar',ts:'4/4',npb:2,s:'p+m - P a p - P i',d:'El anular entra en la «y» del 2 y la nota se alarga por encima del 3.',dedos:1},
 /* Curso 6 (rumba y flamenco): I = índice hacia fuera, R = rasgueo de cuatro (a-m-i-i), C = palmas */
 golpe:{n:'Golpes en el 2 y el 4',ts:'4/4',npb:1,s:'- X - X',d:'Solo el golpe seco de la palma, sin notas: el «pa» de la rumba.'},
 rumbaLenta:{n:'Rumba lenta: ↓ ✕ ↑ ↓ ✕ ↑',ts:'4/4',npb:2,s:'D - X U D - X U',d:'Abajo en el 1, golpe en el 2, arriba en la «y»; igual en el 3 y el 4.'},
 indice:{n:'Rasgueo con el índice',ts:'4/4',npb:1,s:'I I I I',d:'El índice sale de dentro de la mano hacia fuera, una vez por pulso.'},
 indiceDos:{n:'Rasgueo de dos dedos (m-i)',ts:'4/4',npb:2,s:'I I I I I I I I',d:'Dos golpes hacia fuera seguidos en cada pulso: medio e índice.'},
 rasg4:{n:'Rasgueo de cuatro: un «trrrá» por compás',ts:'4/4',npb:1,s:'R - - -',d:'Anular, medio, índice e índice hacia arriba: el golpe llega justo en el 1.'},
 rasg4dos:{n:'Rasgueo de cuatro: dos por compás',ts:'4/4',npb:1,s:'R - R -',d:'Un «trrrá» en el 1 y otro en el 3.'},
 cadencia4:{n:'Índice y rasgueo de cuatro al final',ts:'4/4',npb:1,s:'I I I R',d:'Índice en el 1, 2 y 3 y un rasgueo de cuatro en el 4, antes de cambiar.'},
 palmas3:{n:'Palmas en 3/4',ts:'3/4',npb:1,s:'C C C',d:'Una palmada por pulso, más fuerte en el 1.'},
 sevillanas:{n:'Rasgueo de sevillanas',ts:'3/4',npb:1,s:'R I X',d:'Rasgueo de cuatro en el 1, índice en el 2 y golpe en el 3.'},
 compas12:{n:'Compás de 12 con palmas',ts:'12/8',npb:1,s:'- - C - - C - C - C - C',acc:[2,5,7,9,11],d:'Palmas en los acentos: 3, 6, 8, 10 y 12.'},
 solea:{n:'Soleá: rasgueos en los acentos',ts:'12/8',npb:1,s:'I I R I I R I R I R I R',acc:[2,5,7,9,11],d:'Índice suave en los tiempos sin acento y rasgueo de cuatro en 3, 6, 8, 10 y 12.'},
 /* Fase 6.2 · Curso 7 (bossa y bolero) */
 bossaPulgar:{n:'Pulgar de bossa: 1 y 3',ts:'4/4',npb:1,s:'p - P -',d:'El pulgar en el 1 y el 3, como un latido.',dedos:1},
 bossaDedos:{n:'Dedos de la bossa (sin pulgar)',ts:'4/4',npb:2,s:'i+m+a - - i+m+a - - i+m+a - - - i+m+a - - i+m+a - -',d:'i+m+a pinzados en síncopa: patrón fijo de 2 compases.',dedos:1},
 bossa:{n:'Bossa nova: pulgar y dedos',ts:'4/4',npb:2,s:'p+i+m+a - - i+m+a P - i+m+a - p - i+m+a - P i+m+a - -',d:'Pulgar en el 1 y el 3; dedos en síncopa (patrón de 2 compases).',dedos:1},
 bolero7:{n:'Bolero con pulgar y pinzado',ts:'4/4',npb:4,s:'p - - i+m+a i+m+a - i+m+a - P - - i+m+a i+m+a - i+m+a -',d:'Pulgar en el 1 y el 3; los dedos con la «corchea con puntillo» típica.',dedos:1},
 /* Cursos 8 y 11 (rock y blues): Q = raíz + quinta (power chord), S = raíz + sexta, T = raíz + séptima menor; minúscula = apagada */
 powerNegras:{n:'Power chords en negras',ts:'4/4',npb:1,s:'Q Q Q Q',d:'Un golpe de púa hacia abajo por pulso.'},
 powerCorch:{n:'Power chords en corcheas',ts:'4/4',npb:2,s:'Q Q Q Q Q Q Q Q',d:'Corcheas hacia abajo: el motor del rock.'},
 pmCorch:{n:'Corcheas con palm mute',ts:'4/4',npb:2,s:'q q q q q q q q',d:'El canto de la mano apoyado junto al puente: el «chug».'},
 pm3y1:{n:'Tres apagadas y una abierta',ts:'4/4',npb:2,s:'q q q Q q q q Q',d:'Tres corcheas apagadas y la cuarta abierta.'},
 paradas:{n:'Golpe y silencio',ts:'4/4',npb:2,s:'Q - Q - Q - Q -',d:'Cada golpe se corta aflojando la mano izquierda: silencios limpios.'},
 shuffleRock:{n:'Shuffle de rock and roll (quinta y sexta)',ts:'4/4',npb:3,s:'Q - Q S - S Q - Q S - S',d:'El patrón de Chuck Berry: quinta y sexta alternando, en shuffle.'},
 shuffleCuerda:{n:'Shuffle en una cuerda',ts:'4/4',npb:3,s:'p - p p - p p - p p - p',d:'Abajo en el pulso y arriba en la «a»: largo-corto.'},
 shuffle5:{n:'Shuffle con quintas',ts:'4/4',npb:3,s:'Q - Q Q - Q Q - Q Q - Q',d:'Dos cuerdas (raíz y quinta) en shuffle.'},
 boogie:{n:'Boogie (quinta y sexta)',ts:'4/4',npb:3,s:'Q - Q S - S Q - Q S - S',d:'La quinta en el 1 y el 3, la sexta en el 2 y el 4, en shuffle.'},
 boogie7:{n:'Boogie con séptima',ts:'4/4',npb:3,s:'Q - Q S - S T - T S - S',d:'Quinta, sexta, séptima menor y sexta: el boogie completo.'},
 shuffle7:{n:'Shuffle rasgueado (acordes 7)',ts:'4/4',npb:3,s:'D - U D - U D - U D - U',d:'Abajo en el pulso y arriba en la «a», con los acordes de séptima.'},
 tresilloPalmas:{n:'Palmas en tresillo',ts:'4/4',npb:3,s:'C C C C C C C C C C C C',d:'Tres palmas por pulso, iguales.'},
 shufflePalmas:{n:'Palmas en shuffle',ts:'4/4',npb:3,s:'C - C C - C C - C C - C',d:'El tresillo callando la del medio: largo-corto.'},
 alternada:{n:'Púa alternada en corcheas',ts:'4/4',npb:2,s:'p p p p p p p p',d:'Abajo en el número, arriba en la «y», en una cuerda.'},
 lento128:{n:'Blues lento en 12/8',ts:'12/8',npb:1,s:'Q q q S s s Q q q S s s',acc:[0,3,6,9],d:'Cada pulso dividido en tres corcheas: acento en 1, 4, 7 y 10.'},
 tangos:{n:'Tangos flamencos',ts:'4/4',npb:2,s:'R - X U D U X U',d:'Rasgueo en el 1, golpe en el 2 y el 4: el aire de los tangos, más pesado que la rumba.'}
};
const parse=s=>String(s||'').trim().split(/\s+/).map(x=>x||'-');
const SYMTXT={Q:'5',S:'6',T:'♭7',q:'5·',s:'6·',t:'♭7·',D:'↓',U:'↑',A:'↓',d:'↓',u:'↑',B:'B',b:'b',X:'✕',M:'↓','-':'·',p:'p',P:'P',i:'i',m:'m',a:'a',I:'↓i',R:'trr',C:'👏'};
const SYMDES={D:'abajo',U:'arriba',A:'abajo con acento',d:'abajo suave',u:'arriba suave',B:'bajo con el pulgar',b:'bajo alterno',X:'golpe de palma (apagado)',M:'abajo apagado (palm mute)','-':'la mano pasa sin tocar',p:'pulgar: bajo del acorde',P:'pulgar: bajo alterno',i:'índice: 3.ª cuerda',m:'medio: 2.ª cuerda',a:'anular: 1.ª cuerda',I:'índice hacia fuera (rasgueo flamenco)',R:'rasgueo de cuatro (a-m-i-i, «trrrá»)',C:'palmas',Q:'raíz y quinta (power chord)',S:'raíz y sexta',T:'raíz y séptima menor',q:'quinta apagada (palm mute)',s:'sexta apagada (palm mute)',t:'séptima apagada (palm mute)'};
function cuentas(ts,npb){const n=+String(ts||'4/4').split('/')[0],o=[];for(let b=0;b<n;b++){o.push(String(b+1));if(n>6&&npb===1)continue;if(npb===2)o.push('y');else if(npb===3)o.push('si','llo');else if(npb===4)o.push('i','y','a')}return o}

/* ---------------- notas y cifrado ---------------- */
const PCN={C:0,D:2,E:4,F:5,G:7,A:9,B:11},ES={Do:'C',Re:'D',Mi:'E',Fa:'F',Sol:'G',La:'A',Si:'B'},EN2ES={C:'Do',D:'Re',E:'Mi',F:'Fa',G:'Sol',A:'La',B:'Si'};
const SHARP=['C','C#','D','Eb','E','F','F#','G','G#','A','Bb','B'],FLAT=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
/* devuelve {root:'F#', pc, suf:'m7', bass:'E'|null} o null; acepta «Lam», «Fa#m», «Sib7», «Am», «Bb», «C/E», «Do/Mi» */
function leer(nombre){let s=String(nombre||'').trim().replace(/♯/g,'#').replace(/♭/g,'b');if(!s)return null;
 let bass=null;const k=s.indexOf('/');if(k>0){const b=leerRaiz(s.slice(k+1));if(b&&b.resto==='')bass=b.root;s=s.slice(0,k)}
 const r=leerRaiz(s);if(!r)return null;let suf=r.resto.replace(/^min/,'m').replace(/^-/,'m').replace(/^M7$/,'maj7').replace(/^Δ7?/,'maj7');
 return{root:r.root,pc:r.pc,suf,bass}}
function leerRaiz(s){let m=/^(Do|Re|Mi|Fa|Sol|La|Si)(#|b)?(.*)$/.exec(s),root;
 if(m){root=ES[m[1]]+(m[2]||'');return{root,pc:(PCN[ES[m[1]]]+(m[2]==='#'?1:m[2]==='b'?-1:0)+12)%12,resto:m[3]}}
 m=/^([A-G])(#|b)?(.*)$/.exec(s);if(!m)return null;root=m[1]+(m[2]||'');return{root,pc:(PCN[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)+12)%12,resto:m[3]}}
const SUFOK=/^(|m|7|m7|maj7|sus2|sus4|dim|dim7|aug|\+|6|m6|9|add9|7sus4|m7b5|°|5|m9|maj9|13|7b9|6\/9)$/;
const valido=n=>{const c=leer(n);return!!c&&SUFOK.test(c.suf)};
/* nombre canónico americano (para guardar y buscar formas) */
function canon(n){const c=leer(n);if(!c)return String(n||'');return c.root+c.suf+(c.bass?'/'+c.bass:'')}
/* para mostrar: notación 'es' (Do, Lam, Fa#m) o 'en' (C, Am, F#m) */
function mostrar(n,not){const c=leer(n);if(!c)return String(n||'');const r=x=>not==='es'?EN2ES[x[0]]+(x[1]||'').replace('#','♯').replace('b','♭'):x.replace('#','♯').replace(/^([A-G])b/,'$1♭');
 return r(c.root)+c.suf+(c.bass?'/'+r(c.bass):'')}
function transportar(n,semi,bemoles){const c=leer(n);if(!c||!semi)return canon(n);const T=bemoles?FLAT:SHARP,pc=(c.pc+semi%12+24)%12;
 let b='';if(c.bass){const bb=leer(c.bass);if(bb)b='/'+T[(bb.pc+semi%12+24)%12]}return T[pc]+c.suf+b}
/* en qué tono suena con cejuela en el traste t una forma «forma» */
const conCejuela=(forma,t)=>transportar(forma,t,false);

/* ---------------- formas de acorde ---------------- */
const OPEN=[40,45,50,55,59,64];        // cuerda 6 … 1 (midi)
/* forma de Mi (raíz en la 6.ª) y de La (raíz en la 5.ª) por tipo: trastes relativos (x = no se toca) y dedos */
const FE={'':['022100','134211'],m:['022000','134111'],'7':['020100','131211'],m7:['020000','131111'],maj7:['021100','132211'],sus4:['022200','134411'],'6':['022120','134241']};
const FA={'':['x02220','x13331'],m:['x02210','x13421'],'7':['x02020','x13141'],m7:['x02010','x13121'],maj7:['x02120','x13241'],sus4:['x02230','x13341'],sus2:['x02200','x13311'],'6':['x02222','x13333'],dim:['x0121x','x1243x'],m6:['x02212','x13234']};
function generar(c){const sx=c.suf;const suf=sx==='°'||sx==='dim7'||sx==='m7b5'?'dim':sx==='add9'||sx==='9'?'':sx==='7sus4'?'sus4':sx;
 const r6=(c.pc-4+12)%12,r5=(c.pc-9+12)%12,E=FE[suf],A=FA[suf];if(!E&&!A)return null;
 const usarE=!!E&&(!A||r6<=r5),[pat,fd]=usarE?E:A,r=usarE?r6:r5;
 const f=[...pat].map(x=>x==='x'?'x':String(+x+r));if(f.some(x=>x.length>1))return null;
 let d;if(r===0)d=[...pat].map((x,i)=>x==='x'?'x':x==='0'?'0':String(Math.max(1,+fd[i]-1))).join('');else d=fd;
 const o={f:f.join(''),d,gen:true};if(r>0&&[...fd].filter(x=>x==='1').length>=2)o.b={t:r,de:usarE?6:5,a:1};return o}
/* devuelve la forma {f:'x32010' o array, d, b} o null */
function forma(n){const C=root.DIAG&&DIAG.CH,cn=canon(n);if(C&&C[cn])return C[cn];const c=leer(n);if(!c)return null;
 const base=c.root+c.suf;if(C&&C[base])return C[base];if(C&&C[base.replace(/^([A-G][#b]?)\+$/,'$1aug')])return C[base.replace(/\+$/,'aug')];
 // enarmónicos (Db = C#…)
 const alt=(c.root.length>1?(c.root[1]==='#'?FLAT:SHARP)[c.pc]:null);if(alt&&C&&C[alt+c.suf])return C[alt+c.suf];
 const g=generar(c);if(g&&C)C[base]=g;return g}
const trastes=fm=>[...fm.f].map(x=>x==='x'?-1:+x);
/* notas midi del acorde (de grave a agudo) */
function midis(n){const fm=forma(n);if(!fm){const c=leer(n);if(!c)return[];const r=48+c.pc,iv=/m/.test(c.suf)&&!/maj/.test(c.suf)?[0,3,7,12]:[0,4,7,12];return iv.map(x=>r+x)}
 const fr=trastes(fm),o=[];fr.forEach((f,i)=>{if(f>=0)o.push(OPEN[i]+f)});
 const c=leer(n);if(c&&c.bass){const bb=leer(c.bass);if(bb){let m=40+((bb.pc-4+12)%12);if(m>o[0])m-=12;if(m<40)m+=12;return[m,...o.filter(x=>x>m)]}}
 return o}
function bajo(n){return midis(n)[0]}
function bajoAlt(n){const ms=midis(n);if(!ms.length)return null;const r=ms[0];
 // la 5.ª del acorde, en la cuerda de al lado (grave si se puede)
 const c=leer(n),q=c?(c.pc+7)%12:null,cand=ms.filter(m=>m%12===q&&m!==r);if(cand.length)return cand[0]>r+12?cand[0]-12:cand[0];
 return ms[1]||r}

/* ---------------- sonido (en el reloj del metrónomo) ---------------- */
const NY={j:null,buf:null,p:null};
function cargar(){if(NY.p)return NY.p;const S=root.SND;NY.p=(async()=>{try{const[j,b]=await Promise.all([fetch('media/sonidos.json').then(r=>r.json()),fetch('media/nylon.wav').then(r=>r.arrayBuffer())]);
 const ins=j.instruments.find(x=>x.id==='nylon');NY.j={sr:j.sr,ins};NY.buf=await new Promise((ok,ko)=>S.actx().decodeAudioData(b,ok,ko))}catch(e){NY.buf=null}})();return NY.p}
function nota(m,t,dur,vel,dest){const S=root.SND,ac=S.actx(),out=dest||S.out;if(t<ac.currentTime)t=ac.currentTime;
 if(!NY.buf){const o=ac.createOscillator(),g=ac.createGain(),f=440*2**((m-69)/12);o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.18*vel,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+Math.min(dur+.2,2));o.connect(g).connect(out);o.start(t);o.stop(t+dur+.3);return}
 const I=NY.j.ins;let zs=I.zones.filter(z=>m>=z.lo&&m<=z.hi);if(!zs.length)zs=[I.zones.reduce((a,z)=>Math.abs(z.root-m)<Math.abs(a.root-m)?z:a)];
 const z=zs[0],sr=NY.j.sr,s=ac.createBufferSource();s.buffer=NY.buf;const rate=2**((m-z.root+(z.tune||0)/100)/12);s.playbackRate.value=rate;
 const g=ac.createGain(),lvl=Math.min(6,Math.pow(vel,1.5)*10**((z.db||0)/20)*10**(-(I.norm||0)/20)*.9);g.gain.setValueAtTime(lvl,t);s.connect(g);g.connect(out);
 const lp=z.ls!=null;if(lp){s.loop=true;s.loopStart=(z.off+z.ls)/sr;s.loopEnd=(z.off+z.le)/sr;s.start(t,z.off/sr)}else s.start(t,z.off/sr,z.len/sr);
 const rel=Math.max(.06,Math.min(z.rel||.3,.6));g.gain.setTargetAtTime(0,t+dur,rel/4);s.stop(t+dur+rel*2+.05)}
/* un golpe del patrón: sym = D U A d u B b X M - ; dur = lo que dura la casilla (s) */
function cuerda(acorde,c){const fm=forma(acorde);if(!fm)return null;const f=trastes(fm)[6-c];return f<0?null:OPEN[6-c]+f}
function golpe(acorde,sym,t,dur,dest,vol){if(sym==='-')return;vol=vol==null?1:vol;
 if(sym==='C'){try{root.SND.hit('palmas',t,.9*vol,dest)}catch(e){}return}
 if(!acorde)return;
 if(sym.length>1&&sym.includes('+')){sym.split('+').forEach(x=>golpe(acorde,x,t,dur,dest,vol));return}
 if(sym==='p'||sym==='P'){const m=sym==='p'?bajo(acorde):bajoAlt(acorde);if(m)nota(m,t,Math.max(.5,dur*3),.9*vol,dest);return}
 if('QSTqst'.includes(sym)&&sym.length===1){const r=bajo(acorde);if(!r)return;const up=sym.toUpperCase(),iv={Q:7,S:9,T:10}[up],mute=sym!==up,dd=mute?Math.min(.12,dur*.7):Math.max(.3,dur*1.8);[r,r+iv].forEach((m,k)=>nota(m,t+k*.006,dd,(mute?.6:.85)*vol,dest));return}
 if(sym==='i'||sym==='m'||sym==='a'){const m=cuerda(acorde,{i:3,m:2,a:1}[sym]);if(m)nota(m,t,Math.max(.6,dur*4),.7*vol,dest);return}
 const ms=midis(acorde);if(!ms.length)return;
 if(sym==='I'){ms.forEach((m,i)=>nota(m,t+i*.006,Math.max(.3,dur*2),.95*vol,dest));return}
 if(sym==='R'){[[-.108,.5],[-.072,.6],[-.036,.7],[0,1.05]].forEach(([dt,v],k)=>{const tt=t+dt;(k===3?ms:ms.slice(1)).forEach((m,i)=>nota(m,tt+i*.004,k===3?Math.max(.4,dur*2):.08,v*vol,dest))});return}
 const sus=Math.max(.35,dur*2.2);
 if(sym==='B'||sym==='b'){const m=sym==='B'?bajo(acorde):bajoAlt(acorde);nota(m,t,Math.max(.4,dur*1.6),.95*vol,dest);return}
 if(sym==='X'){try{root.SND.hit('aro',t,.32*vol,dest)}catch(e){}ms.slice(-4).forEach((m,i)=>nota(m,t+i*.004,.035,.32*vol,dest));return}
 if(sym==='M'){ms.slice(0,3).forEach((m,i)=>nota(m,t+i*.008,.09,.62*vol,dest));return}
 if(sym==='U'||sym==='u'){const top=ms.slice(-4).reverse(),v=(sym==='u'?.42:.6)*vol;top.forEach((m,i)=>nota(m,t+i*.008,sus*.8,v,dest));return}
 const v=(sym==='A'?1.08:sym==='d'?.5:.82)*vol,lst=sym==='d'?ms.slice(1):ms;lst.forEach((m,i)=>nota(m,t+i*.011,sus,v,dest))}

/* ---------------- reproductor: metrónomo + rasgueo por compases ----------------
   compases: [{a:['C'] (un acorde) | ['F','G'] (dos, repartidos) | por pulso [['C',0],['G',2]]}]
   o.patron: id de PAT o {s,npb,ts}; o.metro: clic sí/no; o.guia: la app rasguea; o.entrada: compases de entrada;
   o.onEv(e): llamada en el momento exacto (para mover el cursor): e={bar,beat,slot,k,entrada,acorde};
   o.vueltas: repetir N veces (0 = sin fin); o.final: un golpe de cierre en el 1 del compás siguiente. */
function acordeEn(bar,beat,nb){if(!bar||!bar.a||!bar.a.length)return null;const a=bar.a;
 if(Array.isArray(a[0])){let cur=a[0][0];for(const[x,b]of a)if(b<=beat)cur=x;return cur}
 if(a.length===1)return a[0];const per=nb/a.length;return a[Math.min(a.length-1,Math.floor(beat/per))]}
function patronDe(p){if(!p)return PAT.negras;if(typeof p==='string')return PAT[p]||PAT.negras;return p}
function reproducir(o){const S=root.SND,ac=S.actx(),pat=patronDe(o.patron),ts=o.ts||pat.ts||'4/4',nb=+ts.split('/')[0],npb=pat.npb||1,slots=parse(pat.s);
 const bus=ac.createGain();bus.connect(S.out);const bd=60/o.bpm,sd=bd/npb,ent=o.entrada==null?1:o.entrada,nBars=o.compases.length,vmax=o.vueltas||1;
 const R={on:true,bus,Q:[],next:ac.currentTime+.18,k:0,bar:-ent,beat:0,step:0,vuelta:0,done:false,endT:null,startT:null};
 function sched(){if(!R.on||R.done)return;const hor=ac.currentTime+.18;
  while(R.next<hor){const t=R.next,entrada=R.bar<0,bar=entrada?null:o.compases[R.bar],ac0=entrada?null:acordeEn(bar,R.beat,nb);
   const lv=pat.acc?(pat.acc.includes(R.beat)?2:1):(R.beat===0?2:1);
   if(R.step===0&&o.metro!==false)S.metro(lv,t,bus);
   if(entrada&&R.step===0&&o.contar!==false&&o.metro===false)S.metro(lv,t,bus);
   const idx=((Math.max(0,R.bar)*nb+R.beat)*npb+R.step)%slots.length;
   if(!entrada&&o.guia!==false&&ac0){golpe(ac0,slots[idx],t,sd,bus,o.vol)}
   if(!entrada&&R.startT===null)R.startT=t;
   R.Q.push({t,bar:R.bar,beat:R.beat,step:R.step,slot:idx,entrada,acorde:ac0,vuelta:R.vuelta});
   R.next+=sd;
   if(++R.step>=npb){R.step=0;if(++R.beat>=nb){R.beat=0;R.bar++;
     if(R.bar>=nBars){R.vuelta++;if(vmax&&R.vuelta>=vmax){R.done=true;
       if(o.final){const last=acordeEn(o.compases[nBars-1],nb-1,nb);if(o.guia!==false&&last)golpe(last,'D',R.next,bd*2,bus,o.vol);S.metro(2,R.next,bus);R.endT=R.next+bd*1.2}else R.endT=R.next;return}
      R.bar=0}}}}}
 function frame(){if(!R.on)return;const t=ac.currentTime-S.outLat(ac);
  while(R.Q.length&&R.Q[0].t<=t){const e=R.Q.shift();try{o.onEv&&o.onEv(e)}catch(er){}}
  if(R.done&&t>=R.endT){R.stop(true,true);return}
  R.raf=requestAnimationFrame(frame)}
 R.stop=(silencio,natural)=>{if(!R.on)return;R.on=false;clearInterval(R.tm);cancelAnimationFrame(R.raf);try{bus.gain.setTargetAtTime(0,ac.currentTime,.03)}catch(e){}if(!silencio||natural){try{o.onFin&&o.onFin(!!natural)}catch(e){}}};
 R.tm=setInterval(sched,25);sched();R.raf=requestAnimationFrame(frame);return R}
/* oír un ejemplo corto (bloques «Aprende» y retos): devuelve la duración en segundos */
let EJ=null;
async function oir(x,onEv){try{const S=root.SND;S.load();await cargar();await S.actx().resume();if(EJ)EJ.stop(true);
 const comp=(x.compases||x.acordes||['Em']).map(a=>({a:Array.isArray(a)?a:[a]}));const vueltas=x.vueltas||1;
 EJ=reproducir({compases:comp,bpm:x.bpm||70,patron:x.patron||'negras',ts:x.ts,metro:x.clic!==false,guia:x.guia!==false,entrada:x.entrada==null?0:x.entrada,vueltas,final:!!x.final,onEv});
 const pat=patronDe(x.patron),nb=+String(x.ts||pat.ts||'4/4').split('/')[0];return (comp.length*vueltas+(x.entrada||0))*nb*60/(x.bpm||70)+.6}catch(e){return 0}}
const parar=()=>{if(EJ){EJ.stop(true);EJ=null}};

/* ---------------- dibujo ---------------- */
/* línea del rasgueo: flechas por casilla con la cuenta debajo; data-k = número de casilla */
function lineaSVG(patron,o){o=o||{};const pat=patronDe(patron),ts=o.ts||pat.ts||'4/4',npb=pat.npb||1,sl=parse(pat.s),cu1=cuentas(ts,npb),rep=Math.max(1,Math.round(sl.length/cu1.length)),cu=Array.from({length:rep},()=>cu1).flat(),n=cu.length,dx=npb>=2?34:48,W=n*dx+12,H=78;
 let s=`<svg viewBox="0 0 ${W} ${H}" class="rsvg" role="img" aria-label="Rasgueo: ${esc(pat.n||'')}" style="width:${Math.min(W*1.25,640)}px;max-width:100%">`;
 for(let k=0;k<n;k++){const x=6+k*dx+dx/2,sym=sl[k%sl.length],on=pat.acc?pat.acc.includes(k):k%npb===0;
  s+=`<g data-k="${k}" class="rk${sym==='-'?' rs':''}${sym==='A'?' racc':''}"><rect x="${x-dx/2+2}" y="2" width="${dx-4}" height="${H-6}" rx="8" class="rbg"/>`;
  if(sym==='D'||sym==='A'||sym==='d'||sym==='M'){s+=`<path d="M${x} 12 L${x} 40 M${x-7} 32 L${x} 42 L${x+7} 32" class="rar${sym==='d'?' rsoft':''}${sym==='M'?' rmute':''}" stroke-width="${sym==='A'?4.4:sym==='d'?2:3}"/>`;if(sym==='M')s+=`<text x="${x}" y="9" text-anchor="middle" class="rmt">pm</text>`;if(sym==='A')s+=`<text x="${x}" y="9" text-anchor="middle" class="rmt">&gt;</text>`}
  else if(sym==='U'||sym==='u')s+=`<path d="M${x} 42 L${x} 14 M${x-7} 22 L${x} 12 L${x+7} 22" class="rar${sym==='u'?' rsoft':''}" stroke-width="${sym==='u'?2:3}"/>`;
  else if(sym==='X')s+=`<path d="M${x-8} 18 L${x+8} 36 M${x+8} 18 L${x-8} 36" class="rar rx" stroke-width="3.4"/>`;
  else if(/^[pPima+]+$/.test(sym)){const ls=sym.split('+');ls.forEach((L,j)=>{const y=27+(j-(ls.length-1)/2)*13;s+=`<text x="${x}" y="${y+5}" text-anchor="middle" class="rfin${L==='p'||L==='P'?' rfp':''}">${L}</text>`})}
  else if(/^[QSTqst]$/.test(sym)){const up=sym.toUpperCase();s+=`<rect x="${x-12}" y="14" width="24" height="26" rx="6" class="rpw${up!==sym?' rpm':''}"/><text x="${x}" y="32" text-anchor="middle" class="rpwt">${{Q:'5',S:'6',T:'♭7'}[up]}</text>`;if(up!==sym)s+=`<text x="${x}" y="9" text-anchor="middle" class="rmt">pm</text>`}
  else if(sym==='I')s+=`<path d="M${x} 12 L${x} 40 M${x-7} 32 L${x} 42 L${x+7} 32" class="rar rfl" stroke-width="3.4"/><text x="${x+9}" y="20" class="rmt">i</text>`;
  else if(sym==='R')s+=`<path d="M${x-6} 12 L${x-6} 34 M${x} 12 L${x} 38 M${x+6} 12 L${x+6} 42 M${x-1} 34 L${x+6} 44 L${x+13} 34" class="rar rfl" stroke-width="2.4"/>`;
  else if(sym==='C')s+=`<text x="${x}" y="33" text-anchor="middle" style="font-size:18px">👏</text>`;
  else if(sym==='B'||sym==='b')s+=`<circle cx="${x}" cy="27" r="11" class="rbass"/><text x="${x}" y="31.5" text-anchor="middle" class="rbt">${sym==='B'?'B':'b'}</text>`;
  else s+=`<circle cx="${x}" cy="27" r="2.4" class="rdot"/>`;
  s+=`<text x="${x}" y="${H-12}" text-anchor="middle" class="rcu${on?' rnum':''}">${cu[k]}</text></g>`}
 return s+'</svg>'}
function leyenda(patron){const sl=new Set(parse(patronDe(patron).s).flatMap(x=>x.includes('+')?x.split('+'):[x]));return[...sl].filter(x=>x!=='-'&&SYMDES[x]).map(x=>`<span class="rley"><b>${SYMTXT[x]}</b> ${SYMDES[x]}</span>`).join('')}
/* caja de compás: {a:[...], slots:['Hoy','es un','dí-','a'] o texto:'…'} */
function cajaHTML(bar,i,o){o=o||{};const nb=o.nb||4,not=o.not||'en';const a=bar.a||[];let acs='';
 if(Array.isArray(a[0]))acs=a.map(([x,b])=>`<span class="cac" style="left:${(b/nb)*100}%">${esc(mostrar(x,not))}</span>`).join('');
 else if(a.length===2)acs=`<span class="cac">${esc(mostrar(a[0],not))}</span><span class="cdiag"></span><span class="cac c2">${esc(mostrar(a[1],not))}</span>`;
 else if(a.length>2)acs=a.map((x,k)=>`<span class="cac" style="left:${(k/a.length)*100}%">${esc(mostrar(x,not))}</span>`).join('');
 else if(a.length===1)acs=`<span class="cac">${esc(mostrar(a[0],not))}</span>`;
 else acs=`<span class="cac dim">%</span>`;
 const hasSl=bar.slots&&bar.slots.length;
 const letra=hasSl?`<div class="clt sl" style="grid-template-columns:repeat(${nb},1fr)">${Array.from({length:nb},(_,b)=>`<span>${esc(bar.slots[b]||'')}</span>`).join('')}</div>`
  :bar.texto?`<div class="clt">${esc(bar.texto)}</div>`:o.letra?'<div class="clt"> </div>':'';
 const pul=`<div class="cpul" style="grid-template-columns:repeat(${nb},1fr)">${Array.from({length:nb},(_,b)=>`<i data-b="${b}">${o.flechas&&o.flechas[b]?o.flechas[b]:b+1}</i>`).join('')}</div>`;
 return`<div class="caja${Array.isArray(a[0])||a.length>2?' cabs':''}" data-bar="${i}"><div class="cacs">${acs}</div>${letra}${pul}</div>`}
/* fila de cajas con letra; o.lineas = índices donde empieza cada línea (para la canción) */
function cajasHTML(bars,o){o=o||{};const nb=o.nb||4,hayLetra=bars.some(b=>b.texto||(b.slots&&b.slots.some(Boolean)));
 return`<div class="cajas">${bars.map((b,i)=>cajaHTML(b,i,{...o,nb,letra:hayLetra})).join('')}</div>`}
function marcar(el,bar,beat){if(!el)return;el.querySelectorAll('.caja.on').forEach(x=>x.classList.remove('on'));el.querySelectorAll('.cpul i.on').forEach(x=>x.classList.remove('on'));
 if(bar==null||bar<0)return;const c=el.querySelector(`.caja[data-bar="${bar}"]`);if(!c)return;c.classList.add('on');const i=c.querySelector(`.cpul i[data-b="${beat}"]`);if(i)i.classList.add('on');return c}
function marcarLinea(svg,k){if(!svg)return;svg.querySelectorAll('.rk.on').forEach(x=>x.classList.remove('on'));if(k==null||k<0)return;const g=svg.querySelector(`.rk[data-k="${k}"]`);if(g)g.classList.add('on')}

/* ---------------- texto de canción ----------------
   Una línea de la canción por renglón. «|» separa compases; «/» separa pulsos dentro del compás (opcional);
   los acordes van entre corchetes donde cambian: «[C]Hoy / es un / [Am]dí- / a |». «## Estrofa» empieza una sección.
   Un compás sin acorde sigue con el anterior. «%» repite el compás anterior. Líneas que empiezan por «#» y no son
   sección se ignoran (comentarios). */
function leerCancion(txt,nb){nb=nb||4;const out={secciones:[],compases:[],errores:[]};let sec={nombre:'',ini:0,lineas:[]};out.secciones.push(sec);let prev=null,ln=0;
 String(txt||'').split(/\r?\n/).forEach((raw,li)=>{const l=raw.trim();if(!l)return;
  if(/^##\s*/.test(l)){sec={nombre:l.replace(/^##\s*/,'').slice(0,40),ini:out.compases.length,lineas:[]};out.secciones.push(sec);return}
  if(/^#/.test(l))return;
  const segs=l.split('|').map(x=>x.trim()).filter(x=>x!=='');if(!segs.length)return;sec.lineas.push(out.compases.length);
  segs.forEach(sg=>{if(sg==='%'){if(prev)out.compases.push({...prev,texto:'',slots:null,sec:out.secciones.length-1,linea:ln});return}
   const partes=sg.includes('/')?sg.split('/'):[sg],porPulso=sg.includes('/');const acs=[],slots=[];
   partes.forEach((p,b)=>{let txt='';p.replace(/\[([^\]]{1,12})\]|([^\[]+)/g,(m,a,t)=>{if(a){if(!valido(a))out.errores.push(`Renglón ${li+1}: no conozco el acorde «${a}»`);acs.push([canon(a),porPulso?Math.min(b,nb-1):acs.length])}else txt+=t;return''});slots.push(txt.trim())});
   if(porPulso&&partes.length>nb)out.errores.push(`Renglón ${li+1}: un compás tiene ${partes.length} pulsos y el compás es de ${nb}`);
   let a;if(!acs.length)a=prev?[prev.ultimo]:[];else if(porPulso)a=acs[0][1]===0&&acs.length===1?[acs[0][0]]:(acs[0][1]===0?acs:[[prev?prev.ultimo:acs[0][0],0],...acs]);
   else a=acs.map(x=>x[0]);
   const ultimo=acs.length?acs[acs.length-1][0]:prev?prev.ultimo:null;
   const bar={a:a.filter(x=>Array.isArray(x)?x[0]:x),ultimo,sec:out.secciones.length-1,linea:ln};if(porPulso)bar.slots=slots.slice(0,nb);else bar.texto=slots.join(' ').trim();
   if(!acs.length&&prev)bar.sigue=true;out.compases.push(bar);prev=bar});ln++});
 return out}
/* acordes distintos de una canción, en orden de aparición */
function acordesDe(bars){const v=[];bars.forEach(b=>(b.a||[]).forEach(x=>{const n=Array.isArray(x)?x[0]:x;if(n&&!v.includes(n))v.push(n)}));return v}
/* transporta el texto de una canción (cambia lo que hay entre corchetes) */
function transportarTexto(txt,semi,bemoles){return String(txt||'').replace(/\[([^\]]{1,12})\]/g,(m,a)=>valido(a)?'['+transportar(a,semi,bemoles)+']':m)}

root.RAS={PAT,parse,cuentas,SYMTXT,SYMDES,leer,canon,mostrar,transportar,conCejuela,valido,forma,midis,bajo,bajoAlt,cargar,nota,golpe,reproducir,oir,parar,
 lineaSVG,leyenda,cajaHTML,cajasHTML,marcar,marcarLinea,leerCancion,acordesDe,transportarTexto,patronDe,acordeEn,SHARP,FLAT};
})(window);
