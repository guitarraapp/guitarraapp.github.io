/* Mi teoría de guitarra · motor (sin interfaz).
   Todo se CALCULA a partir de fórmulas: nombres de notas bien escritos (Fa♯, no Sol♭, en Re mayor),
   acordes, escalas y las 5 posiciones CAGED. Solo las formas de acorde de partida están escritas a mano.
   Funciona igual en el navegador (window.M) que en las pruebas con node (module.exports). */
(function(G){
'use strict';
const mod=(n,m=12)=>((n%m)+m)%m;
/* ---------- Notas ---------- */
const LET=['C','D','E','F','G','A','B'],LES=['Do','Re','Mi','Fa','Sol','La','Si'],NAT=[0,2,4,5,7,9,11];
const OPEN=[40,45,50,55,59,64];               // cuerdas al aire, de la 6ª (Mi grave) a la 1ª (Mi agudo), en MIDI
const CUERDA=['6ª','5ª','4ª','3ª','2ª','1ª'];
/* cómo se escribe cada tónica: la forma más habitual (Re♭ mayor, pero Do♯ menor) */
const RSP={0:[0,0],1:[1,-1],2:[1,0],3:[2,-1],4:[2,0],5:[3,0],6:[3,1],7:[4,0],8:[5,-1],9:[5,0],10:[6,-1],11:[6,0]};
const RSPm={1:[0,1],8:[4,1]};                  // en menor: Do♯m y Sol♯m
const rootSp=(pc,minor)=>{const x=(minor&&RSPm[pc])||RSP[mod(pc)];return{l:x[0],a:x[1]}};
const acc=a=>a>0?'♯'.repeat(a):a<0?'♭'.repeat(-a):'';
const nameSp=(sp,en)=>(en?LET:LES)[sp.l]+acc(sp.a);
const pcOf=sp=>mod(NAT[sp.l]+sp.a);
/* intervalos: etiqueta → [semitonos, grado] */
const IVT={'R':[0,1],'♭2':[1,2],'2':[2,2],'♯2':[3,2],'♭3':[3,3],'3':[4,3],'4':[5,4],'♯4':[6,4],'♭5':[6,5],'5':[7,5],'♯5':[8,5],'♭6':[8,6],'6':[9,6],
  '♭♭7':[9,7],'♭7':[10,7],'7':[11,7],'♭9':[1,9],'9':[2,9],'♯9':[3,9],'11':[5,11],'♯11':[6,11],'♭13':[8,13],'13':[9,13]};
function spell(sp,lab){const[s,d]=IVT[lab],l=(sp.l+d-1)%7,pc=mod(pcOf(sp)+s);let a=mod(pc-NAT[l]);if(a>6)a-=12;return{l,a}}
const semis=lab=>IVT[lab][0];
/* nombre de una nota suelta sin contexto (mástil, «nota»): sostenidos salvo Mi♭ y Si♭, como en el uso común */
const NS=[[0,0],[0,1],[1,0],[2,-1],[2,0],[3,0],[3,1],[4,0],[4,1],[5,0],[6,-1],[6,0]];
const pcName=(pc,en)=>{const x=NS[mod(pc)];return nameSp({l:x[0],a:x[1]},en)};
/* ---------- Intervalos (para la ficha de intervalos) ---------- */
const IV=[[0,'R','Unísono / fundamental','La nota que da nombre al acorde o a la escala; todo se mide desde ella.'],
 [1,'♭2','2ª menor','Medio tono (un traste). Muy tensa: roza la nota vecina.'],
 [2,'2','2ª mayor','Un tono (dos trastes). En los acordes se llama 9ª (sus2, add9).'],
 [3,'♭3','3ª menor','Da el carácter menor: triste, oscuro.'],
 [4,'3','3ª mayor','Da el carácter mayor: alegre, brillante.'],
 [5,'4','4ª justa','Estable pero pide resolver; en sus4 sustituye a la 3ª. En los acordes se llama 11ª.'],
 [6,'♭5','5ª disminuida (tritono)','Muy inestable. Base de los acordes dim y m7♭5 y de la «blue note».'],
 [7,'5','5ª justa','Fuerza sin decir mayor ni menor: la base del power chord.'],
 [8,'♯5','5ª aumentada (= 6ª menor)','Tensa y ambigua; es el acorde aumentado (aug).'],
 [9,'6','6ª mayor','Dulce y abierta. En el dim7 hace de 7ª disminuida. En los acordes se llama 13ª.'],
 [10,'♭7','7ª menor','Sabor a blues y a dominante: pide resolver.'],
 [11,'7','7ª mayor','Elegante y soñadora (maj7). Está a un traste de la fundamental.']];
/* ---------- Acordes ---------- */
const Q=[
 ['','','mayor','major|maj','R 3 5','Tres notas: fundamental, 3ª mayor y 5ª. El acorde «de toda la vida».'],
 ['m','m','menor','minor|min|-','R ♭3 5','Como el mayor pero con la 3ª un traste más baja: suena triste.'],
 ['5','5','quinta (power chord)','power chord|powerchord|quinta','R 5','Sin 3ª: ni mayor ni menor. Muy usado con distorsión.'],
 ['7','7','séptima (dominante)','dominante|séptima|septima|dom7','R 3 5 ♭7','Mayor con 7ª menor. Pide resolver a un acorde una 4ª por encima (Sol7 → Do).'],
 ['maj7','maj7','séptima mayor','Δ|7M|maj 7','R 3 5 7','Mayor con 7ª mayor: suave, jazz y bossa.'],
 ['m7','m7','menor séptima','min7|-7|menor 7','R ♭3 5 ♭7','Menor con 7ª menor: el menor «relajado».'],
 ['m7b5','m7♭5','semidisminuido','ø|half diminished|m7-5','R ♭3 ♭5 ♭7','Disminuido con 7ª menor. Es el ii de las tonalidades menores.'],
 ['dim','dim','disminuido','°|o|dism','R ♭3 ♭5','Dos 3ª menores apiladas: muy tenso.'],
 ['dim7','dim7','disminuido séptima','°7|o7','R ♭3 ♭5 ♭♭7','Todo 3ª menores: la misma forma se repite cada 3 trastes.'],
 ['aug','aug','aumentado','+|aumentada','R 3 ♯5','Dos 3ª mayores apiladas: la forma se repite cada 4 trastes.'],
 ['sus2','sus2','suspendido de 2ª','sus 2|suspendida 2','R 2 5','La 2ª ocupa el lugar de la 3ª: abierto, sin carácter mayor ni menor.'],
 ['sus4','sus4','suspendido de 4ª','sus|sus 4|suspendida 4','R 4 5','La 4ª ocupa el lugar de la 3ª y pide volver a ella.'],
 ['7sus4','7sus4','séptima suspendida','7sus|7 sus4','R 4 5 ♭7','Dominante con la 4ª en lugar de la 3ª.'],
 ['6','6','sexta','maj6','R 3 5 6','Mayor con 6ª: dulce, años 40-50.'],
 ['m6','m6','menor sexta','min6|-6','R ♭3 5 6','Menor con 6ª mayor: misterioso, tango y bossa.'],
 ['add9','add9','novena añadida','add 9|add2','R 3 5 9','Mayor con la 9ª (= 2ª) añadida, sin 7ª.'],
 ['9','9','novena (dominante)','dom9|novena','R 3 5 ♭7 9','Séptima de dominante con 9ª: funk, blues y soul.'],
 ['m9','m9','menor novena','min9|-9','R ♭3 5 ♭7 9','Menor séptima con 9ª.'],
 ['maj9','maj9','séptima mayor con novena','Δ9','R 3 5 7 9','Maj7 con 9ª.'],
 ['mMaj7','m(maj7)','menor con séptima mayor','mM7|m maj7|mmaj7','R ♭3 5 7','Menor con 7ª mayor: muy de cine de suspense.']
].map(([id,sy,name,al,l,d])=>({id,sy,name,al:[id,name,...al.split('|')].filter(Boolean).map(x=>x.toLowerCase()),l:l.split(' '),d,minor:/^m(?!aj)/.test(id)||id==='dim'||id==='dim7'}));
const qo=id=>Q.find(q=>q.id===id)||Q[0];
const chordName=(r,q,en)=>nameSp(rootSp(r,qo(q).minor),en)+qo(q).sy;
/* formas en las que se apoyan los diagramas (cuerda 6 → 1; x = no se toca). Se desplazan para otras tónicas */
const CAGED={M:[['C',0,'x32010'],['A',9,'x02220'],['G',7,'320003'],['E',4,'022100'],['D',2,'xx0232']],
             m:[['C',0,'x3101x'],['A',9,'x02210'],['G',7,'310033'],['E',4,'022000'],['D',2,'xx0231']]};
const POSN={E:1,D:2,C:3,A:4,G:5};             // numeración de posiciones: 1 = forma de E (fundamental en la 6ª)
const EF={'5':'022xxx','7':'020100',maj7:'021100',m7:'020000',aug:'032110',sus4:'022200','7sus4':'020200','6':'022120',m6:'022020',mMaj7:'021000'}; // forma de E (Mi)
const AF={'5':'x022xx','7':'x02020',maj7:'x02120',m7:'x02010',m7b5:'x0101x',dim:'x0121x',dim7:'x01212',aug:'x03221',sus2:'x02200',sus4:'x02230','7sus4':'x02030','6':'x02222',m6:'x02212',add9:'x02420','9':'x02423',mMaj7:'x02110',m9:'x05557',maj9:'x02424'}; // forma de A (La)
const CF={'9':'x32333',m9:'x3133x',maj9:'x3243x',add9:'x32030','7':'x32310',maj7:'x32000'};   // forma de C (Do)
const OP={'G|7':'320001','D|7':'xx0212','G|maj7':'320002','D|maj7':'xx0222','D|sus4':'xx0233','D|sus2':'xx0230','B|7':'x21202','D|m7':'xx0211','E|m7':'022030','A|m7':'x02010','G|6':'320000','E|9':'020132'};
const sh=(t,n)=>[...t].map(c=>c==='x'?-1:+c+n);
const LTR={0:'C',2:'D',4:'E',5:'F',7:'G',9:'A',11:'B'};
function voicings(r,q){
 const v=[],seen=new Set(),add=(o)=>{const k=o.f.join(',');if(!seen.has(k)){seen.add(k);v.push(o)}};
 if(q===''||q==='m'){const k=q?'m':'M';CAGED[k].forEach(([L,b,t])=>{const n=mod(r-b);add({shape:L,n,f:sh(t,n),open:n===0})})}
 else{const o=OP[(LTR[r]||'?')+'|'+q];if(o)add({shape:'',n:0,f:sh(o,0),open:true});
  [[EF,'E',4],[AF,'A',9],[CF,'C',0]].forEach(([T,L,b])=>{if(T[q]){const n=mod(r-b);add({shape:L,n,f:sh(T[q],n),open:n===0})}})}
 const low=o=>{const p=o.f.filter(x=>x>0);return p.length?Math.min(...p):0};
 return v.sort((a,b)=>low(a)-low(b));
}
/* dedos sugeridos: cejilla con el 1 en el traste más bajo si la forma está desplazada; el resto por orden */
function fingers(f,n){const fin={},pr=f.filter(x=>x>0);if(!pr.length)return fin;const lo=Math.min(...pr);let c=0;
 if(n>0){const ix=f.map((x,s)=>x===lo?s:-1).filter(s=>s>=0);ix.forEach(s=>fin[s]=1);c=1}
 f.map((x,s)=>({x,s})).filter(o=>o.x>0&&!fin[o.s]).sort((a,b)=>a.x-b.x||(n?b.s-a.s:a.s-b.s)).forEach(o=>fin[o.s]=Math.min(4,++c));
 return fin}
/* ---------- Escalas ---------- */
const SC=[
 ['mayor','Escala mayor','R 2 3 4 5 6 7','M','La escala de «do-re-mi». Base de toda la armonía.','jónica|ionian|major|mayor'],
 ['menor','Menor natural','R 2 ♭3 4 5 ♭6 ♭7','m','La escala mayor empezando en su 6º grado (eólica): La menor = notas de Do mayor.','eólica|eolica|aeolian|natural minor|menor natural|menor'],
 ['pentM','Pentatónica mayor','R 2 3 5 6','M','La escala mayor sin la 4ª ni la 7ª: cinco notas que nunca chocan. Country, pop.','pentatonica mayor|pentatónica mayor|major pentatonic'],
 ['pentm','Pentatónica menor','R ♭3 4 5 ♭7','m','La menor natural sin la 2ª ni la ♭6ª. La escala del rock y el blues.','pentatonica menor|pentatónica menor|minor pentatonic|pentatonica|pentatónica'],
 ['blues','Blues','R ♭3 4 ♭5 5 ♭7','m','Pentatónica menor más la ♭5 (la «blue note»).','blues'],
 ['armonica','Menor armónica','R 2 ♭3 4 5 ♭6 7','m','Menor natural con la 7ª subida: aire flamenco y clásico.','armonica|armónica|harmonic minor|menor armonica|menor armónica'],
 ['melodica','Menor melódica','R 2 ♭3 4 5 6 7','m','Menor con la 6ª y la 7ª subidas (forma de jazz, igual al subir y al bajar).','melodica|melódica|melodic minor|menor melodica|menor melódica'],
 ['dorica','Dórica','R 2 ♭3 4 5 6 ♭7','m','Menor con la 6ª mayor. Es la escala mayor empezando en su 2º grado.','dorica|dórica|dorian|dorico|dórico'],
 ['frigia','Frigia','R ♭2 ♭3 4 5 ♭6 ♭7','m','Menor con la 2ª menor: sonido español. Escala mayor desde su 3º grado.','frigia|phrygian|frigio'],
 ['lidia','Lidia','R 2 3 ♯4 5 6 7','M','Mayor con la 4ª aumentada: soñadora. Escala mayor desde su 4º grado.','lidia|lydian|lidio'],
 ['mixolidia','Mixolidia','R 2 3 4 5 6 ♭7','M','Mayor con la 7ª menor: rock y blues mayor. Escala mayor desde su 5º grado.','mixolidia|mixolydian|mixolidio'],
 ['locria','Locria','R ♭2 ♭3 4 ♭5 ♭6 ♭7','m','La más inestable: escala mayor desde su 7º grado.','locria|locrian|locrio']
].map(([id,n,l,k,d,al])=>({id,n,l:l.split(' '),k,d,al:al.split('|')}));
const so=id=>SC.find(s=>s.id===id)||SC[0];
/* ---------- Posiciones CAGED en el mástil ----------
   Cada posición se apoya en el acorde de su forma (E, D, C, A, G) en la tónica elegida.
   Se prueban las ventanas de 4 y 5 trastes alrededor de esa forma; en cada una, cuerda a cuerda de grave a agudo,
   se cogen las notas de la escala que quedan por debajo de la primera nota disponible en la cuerda siguiente.
   Se queda la ventana que da el dibujo de los libros: cada nota una sola vez y sin huecos, 2-3 notas por cuerda
   (2 en la pentatónica), el acorde de la forma dentro y la 1ª cuerda igual que la 6ª. Lo comprueban las pruebas. */
function shapeAt(r,kind,L){const[,b,t]=CAGED[kind].find(x=>x[0]===L),n=mod(r-b);return{L,n,f:sh(t,n),num:POSN[L]}}
function greedy(r,set,lo,hi){
 const cand=OPEN.map(o=>{const a=[];for(let f=lo;f<=hi;f++)if(set.has(mod(o+f-r)))a.push(f);return a});
 const notes=[];let prev=-1;
 for(let s=0;s<6;s++){const nx=s<5&&cand[s+1].length?OPEN[s+1]+cand[s+1][0]:1e9;
  cand[s].forEach(f=>{const m=OPEN[s]+f;if(m>prev&&m<nx){notes.push({s,f,m,lab:set.get(mod(m-r))});prev=m}})}
 return notes}
function pscore(r,deg,notes,sa,lo,hi){let sc=0;const len=deg.length;
 for(let i=1;i<notes.length;i++){const a=deg.indexOf(mod(notes[i-1].m-r)),b=deg.indexOf(mod(notes[i].m-r));if((a+1)%len!==b)sc+=100}
 const per=[0,1,2,3,4,5].map(s=>notes.filter(x=>x.s===s).length),want=len<=5?[2,2]:[2,3];
 per.forEach(c=>{if(c<want[0])sc+=30*(want[0]-c);if(c>want[1])sc+=30*(c-want[1])});
 sa.f.forEach((f,s)=>{if(f>=0&&!notes.some(x=>x.s===s&&x.f===f))sc+=40});
 const f6=notes.filter(x=>x.s===0).map(x=>x.f).join(),f1=notes.filter(x=>x.s===5).map(x=>x.f).join();if(f6!==f1)sc+=12;
 const fr=notes.map(x=>x.f),span=fr.length?Math.max(...fr)-Math.min(...fr):0;sc+=Math.max(0,span-3)*2;
 [0,1,2,3,4,5].forEach(s=>{const q=notes.filter(x=>x.s===s).map(x=>x.f);if(q.length&&Math.max(...q)-Math.min(...q)>=4)sc+=1}); // estiramientos de 5 trastes en una cuerda
 return sc}
function position1(r,lab,kind,L,up){
 const sa=shapeAt(r,kind,L);if(up){sa.n+=12;sa.f=sa.f.map(x=>x<0?x:x+12)}
 const set=new Map(lab.map(x=>[semis(x),x])),deg=lab.map(semis);let best=null;
 for(let W=sa.n-2;W<=sa.n+2;W++)for(const w of[3,4]){const lo=Math.max(0,W),hi=W+w;if(hi<1)continue;
  const notes=greedy(r,set,lo,hi),sc=pscore(r,deg,notes,sa,lo,hi)+Math.abs(W-sa.n)*.5+(w===4?1:0);
  if(!best||sc<best.sc)best={sc,notes}}
 const fr=best.notes.map(x=>x.f);
 return{...sa,lo:Math.min(...fr),hi:Math.max(...fr),notes:best.notes,ok:best.sc<10}}
/* posición de una forma: la más baja del mástil; si al aire queda incompleta, la misma 12 trastes más arriba (si cabe) */
function position(r,lab,kind,L,maxF=15){const a=position1(r,lab,kind,L,false);if(a.ok)return a;
 const b=position1(r,lab,kind,L,true);return b.ok&&b.hi<=maxF?b:a}
const positions=(r,lab,kind,maxF)=>['E','D','C','A','G'].map(L=>position(r,lab,kind,L,maxF));
/* todas las notas de un conjunto en el mástil (0..maxF) */
function neckNotes(r,lab,maxF){const set=new Map(lab.map(x=>[semis(x),x])),o=[];
 for(let s=0;s<6;s++)for(let f=0;f<=maxF;f++){const iv=mod(OPEN[s]+f-r);if(set.has(iv))o.push({s,f,m:OPEN[s]+f,lab:set.get(iv)})}return o}
/* color de cada intervalo: fundamental, 3ª, 5ª, 7ª, otros */
const pcl=l=>l==='R'?'r':/3$/.test(l)&&!/13/.test(l)?'t':/5$/.test(l)?'f':/7$/.test(l)?'s':'o';
/* ---------- Armonía (fase 2) ---------- */
const chordNameSp=(sp,q,en)=>nameSp(sp,en)+qo(q).sy;
/* qué acorde forman unos intervalos (en semitonos desde su fundamental) */
const QSIG=new Map(Q.map(q=>[[...new Set(q.l.map(l=>semis(l)%12))].sort((a,b)=>a-b).join(','),q.id]));
const qualityOf=sem=>QSIG.get([...new Set(sem.map(x=>mod(x)))].sort((a,b)=>a-b).join(','));
const ROM=['I','II','III','IV','V','VI','VII'];
function roman(i,q){const low=/^m|dim/.test(q)&&q!=='maj7'&&q!=='maj9',b=low?ROM[i].toLowerCase():ROM[i];
 return b+({dim:'°',m7b5:'ø7',dim7:'°7',aug:'+','7':'7',maj7:'maj7',m7:'7',mMaj7:'(maj7)'}[q]||'')}
const FUN={M:['T','S','T','S','D','T','D'],m:['T','S','T','S','D','S','D']};
const FUNN={T:'tónica',S:'subdominante',D:'dominante'};
/* acordes de una tonalidad (mayor o menor natural), tríadas o cuatríadas, con la fundamental bien escrita */
function keyChords(r,minor,sev){const sc=so(minor?'menor':'mayor'),K=rootSp(r,minor),st=sc.l.map(semis);
 return st.map((x,i)=>{const tones=[0,2,4].concat(sev?[6]:[]).map(k=>mod(st[(i+k)%7]-x)),q=qualityOf(tones),sp=spell(K,sc.l[i]);
  return{i,deg:i+1,sp,pc:pcOf(sp),q,rom:roman(i,q),fn:FUN[minor?'m':'M'][i]}})}
/* armadura: sostenidos o bemoles de la escala de la tonalidad */
function signature(r,minor){const K=rootSp(r,minor),n=so(minor?'menor':'mayor').l.map(l=>spell(K,l)),a=n.filter(x=>x.a);return{n:a.length,sharp:a.length?a[0].a>0:true,notes:a}}
/* leer un cifrado: «Lam7», «Fa#», «Bbmaj7», «Do/Mi», «G7sus4»… */
const RT={do:0,re:2,mi:4,fa:5,sol:7,la:9,si:11,c:0,d:2,e:4,f:5,g:7,a:9,b:11};
function parseChord(tok){const t=String(tok).trim().replace(/♯/g,'#').replace(/♭/g,'b'),m=t.match(/^(do|re|mi|fa|sol|la|si|[a-g])([#b]?)(.*?)(?:\/(do|re|mi|fa|sol|la|si|[a-g])([#b]?))?$/i);if(!m)return null;
 const ac=x=>x==='#'?1:x==='b'?-1:0,rest=m[3],low=rest.toLowerCase().replace(/^min/,'m').replace(/^-/,'m');let q=null;
 if(rest==='')q='';else{const f=Q.find(x=>x.id===rest||x.sy===rest.replace(/b/g,'♭').replace(/#/g,'♯'))||Q.find(x=>x.al.includes(low))||Q.find(x=>x.id.toLowerCase()===low||x.sy.toLowerCase()===low.replace(/b5/,'♭5'));q=f?f.id:null}
 return{r:mod(RT[m[1].toLowerCase()]+ac(m[2])),q,suf:q===null?rest:'',bass:m[4]?mod(RT[m[4].toLowerCase()]+ac(m[5])):null}}
function fmtChord(c,shift,en){const r=mod(c.r+shift),minor=c.q!==null&&qo(c.q).minor,root=nameSp(rootSp(r,minor),en);
 return root+(c.q!==null?qo(c.q).sy:c.suf)+(c.bass!==null?'/'+nameSp(rootSp(mod(c.bass+shift)),en):'')}
/* formas al aire fáciles (para proponer cejilla) */
const EASY=new Set(['0|','2|','4|','7|','9|','9|m','4|m','2|m','0|7','2|7','4|7','7|7','9|7','11|7','9|m7','4|m7','2|m7','0|maj7','2|maj7','5|maj7','9|maj7','9|sus2','9|sus4','2|sus2','2|sus4','4|sus4','9|5','4|5','2|5','0|add9','4|7sus4','9|7sus4']);
const easy=c=>c.q!==null&&EASY.has(c.r+'|'+c.q);
/* ¿qué acorde es? a partir de los trastes de cada cuerda (-1 = no se toca) */
function identify(frets){const ms=frets.map((f,s)=>f>=0?OPEN[s]+f:null).filter(x=>x!==null);if(ms.length<2)return[];
 const pcs=new Set(ms.map(m=>mod(m))),bass=mod(Math.min(...ms)),out=[];
 pcs.forEach(r=>Q.forEach((q,qi)=>{const set=new Set(q.l.map(l=>mod(semis(l))));if([...pcs].some(p=>!set.has(mod(p-r))))return;
  const miss=[...set].filter(x=>!pcs.has(mod(r+x)));if(miss.some(x=>x!==7)||(miss.length&&set.size<4))return;if(q.id==='5'&&pcs.size!==2)return;
  out.push({r,q:q.id,bass:bass===r?null:bass,miss:miss.length,sc:miss.length*2+(bass===r?0:1.5)+qi*.02})}));
 return out.sort((a,b)=>a.sc-b.sc).slice(0,6)}
/* ---------- 3 notas por cuerda (4.0) ----------
   Siete posiciones para las escalas de 7 notas: la posición N empieza en el grado N de la escala en la 6ª cuerda,
   en su traste más bajo, y cada cuerda lleva las tres notas siguientes de la escala, siempre hacia el agudo. */
function nps3(r,lab){if(lab.length!==7)return[];const st=lab.map(semis);
 return st.map((x,k)=>{let f0=mod(r+x-4);const ps=[];let m=40+f0;
  for(let j=0;j<18;j++){ps.push(m);const a=(k+j)%7,b=(k+j+1)%7;m+=mod(st[b]-st[a])||12}
  let notes=ps.map((m,j)=>{const s=Math.floor(j/3);return{s,f:m-OPEN[s],m,lab:lab[(k+j)%7]}});if(notes.some(n=>n.f<0))notes=notes.map(n=>({...n,f:n.f+12,m:n.m+12}));const fr=notes.map(n=>n.f);
  return{num:k+1,deg:k,L:null,n:Math.min(...fr),lo:Math.min(...fr),hi:Math.max(...fr),notes,ok:true}})}
/* ---------- Inversiones (4.0) ----------
   Tríadas en grupos de 3 cuerdas seguidas; cuatríadas en «drop 2» en grupos de 4. Se busca la colocación más baja del mástil
   con las notas en el orden de la inversión, de grave a agudo, abarcando como mucho 4 trastes. */
function invOrder(q,k){const l=qo(q).l.map(x=>mod(semis(x))),n=l.length;
 const rot=[...l.slice(k),...l.slice(0,k)];if(n===3)return rot;
 if(n===4)return[l[k],l[(k+2)%4],l[(k+3)%4],l[(k+1)%4]]; // drop 2 (la 2ª voz más aguda de la posición cerrada, una octava abajo), con la nota de la inversión en el bajo
 return null}
function invVoicing(r,q,k,s0,maxF=15){const ord=invOrder(q,k);if(!ord)return null;const n=ord.length;if(s0+n>6)return null;let best=null;
 for(let f=0;f<=maxF;f++){if(mod(OPEN[s0]+f-r)!==ord[0])continue;const fr=Array(6).fill(-1);fr[s0]=f;let prev=OPEN[s0]+f,ok=true;
  for(let i=1;i<n;i++){const s=s0+i;let g=null;for(let x=0;x<=maxF+4;x++){const m=OPEN[s]+x;if(m>prev&&mod(m-r)===ord[i]){g=x;break}}if(g===null){ok=false;break}fr[s]=g;prev=OPEN[s]+g}
  if(!ok)continue;const pr=fr.filter(x=>x>0);if(pr.length&&Math.max(...pr)-Math.min(...pr)>3)continue;if(fr.includes(0)&&Math.max(...fr)>4)continue;if(Math.max(...fr)>maxF)continue;
  best={f:fr,s0,k};break}
 return best}
const INVQ=['','m','dim','aug','sus2','sus4','7','maj7','m7','m7b5','dim7','mMaj7','6','m6','7sus4'];
function inversions(r,q){const n=qo(q).l.length;if(!INVQ.includes(q)||(n!==3&&n!==4))return[];const sets=n===3?[3,2,1,0]:[2,1,0];
 return[...Array(n).keys()].map(k=>({k,bass:mod(r+semis(qo(q).l[k])),lab:qo(q).l[k],vs:sets.map(s0=>invVoicing(r,q,k,s0)).filter(Boolean)}))}
const API={mod,OPEN,CUERDA,LET,LES,rootSp,nameSp,spell,semis,pcName,IV,IVT,Q,qo,chordName,CAGED,POSN,voicings,fingers,SC,so,shapeAt,position,positions,neckNotes,pcl,acc,pcOf,chordNameSp,qualityOf,keyChords,signature,parseChord,fmtChord,easy,identify,FUNN,roman,nps3,inversions,invOrder};
if(typeof module!=='undefined')module.exports=API;else G.M=API;
})(this);
