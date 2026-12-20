/* Cursos de guitarra · preguntas de los Cursos 5 (fingerstyle) y 6 (rumba y flamenco). Fase 6.1.
   Se añaden a QZ.TEST con el formato de lib/quiz.js. Usan DIAG y RAS. */
(function(root){'use strict';
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),pick=a=>a[Math.floor(Math.random()*a.length)];
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function mc(ans,malas){const o=[ans];for(const m of shuf(malas))if(o.length<4&&!o.includes(m))o.push(m);return shuf(o).map(t=>[t,t])}
/* el Mi «flamenco»: Mi mayor con la 1.ª cuerda en el traste 1 (Fa) */
DIAG.CH['E(♭9)']={f:'022101',d:'023104'};
const OPEN=[40,45,50,55,59,64];
const notasDe=a=>{const c=DIAG.CH[a];return[...c.f].map((x,i)=>x==='x'?null:OPEN[i]+ +x).filter(x=>x!=null)};
const rasg=(ms,t0)=>ms.map((m,i)=>({t:(t0||0)+i*.03,n:[m],d:2.2}));
const CU={6:'6.ª',5:'5.ª',4:'4.ª'};
const BAJO={C:5,G:6,Am:5,Em:6,D:4,Dm:4,A:5,E:6,F:6,Fmaj7:4};
const G={
 /* Curso 5 · el bajo de cada acorde */
 bajo(p,R){const ks=Object.keys(BAJO).filter(k=>k!=='F');if(!R.deck)R.deck=shuf(ks.concat(ks));const a=R.deck[R.i%R.deck.length],c=BAJO[a];
  return{txt:`¿En qué cuerda está el <b>bajo</b> de <b>${a}</b>? (la nota que le da nombre, la más grave que suena)`,fig:`<div class="qchd">${DIAG.chord(a)}</div>`,
   opts:['6.ª','5.ª','4.ª'].map(x=>[x,x]),ans:CU[c],why:`El bajo de ${a} está en la ${CU[c]} cuerda. Repaso: C y Am en la 5.ª; G, Em y E en la 6.ª; D y Dm en la 4.ª; A en la 5.ª.`}},
 /* Curso 5 · qué dedo va a qué cuerda */
 dedos(p){const d=pick(['p','i','m','a']),r={p:'El bajo del acorde (6.ª, 5.ª o 4.ª)',i:'3.ª cuerda',m:'2.ª cuerda',a:'1.ª cuerda'};
  return{txt:`En los arpegios de acompañamiento, ¿qué cuerda toca el dedo <b>${d}</b> (${{p:'pulgar',i:'índice',m:'medio',a:'anular'}[d]})?`,opts:Object.values(r).map(x=>[x,x]),ans:r[d],why:'Regla de partida: el pulgar se ocupa de los bajos y cada dedo tiene su cuerda: i la 3.ª, m la 2.ª, a la 1.ª.'}},
 /* Curso 6 · Mi normal o Mi flamenco, de oído */
 miflamenco(p,R){const fl=Math.random()<.5,a=fl?'E(♭9)':'E',ev=rasg(notasDe(a));
  return{txt:'Escucha: ¿qué Mi suena?',ev,opts:[['n','Mi mayor normal','luminoso'],['f','Mi flamenco (1.ª en el traste 1)','tenso, «moruno»']],ans:fl?'f':'n',
   alt:k=>rasg(notasDe(k==='f'?'E(♭9)':'E')),why:fl?'Es el Mi flamenco: el Fa de la 1.ª cuerda roza el Mi del bajo y da la tensión típica.':'Es el Mi mayor de siempre: limpio y abierto, sin el roce del Fa.'}},
 /* Curso 6 · el compás de 12 */
 compas12(p){const m=ri(0,2);
  if(m===0)return{txt:'En el compás de 12 (soleá, alegrías), ¿qué tiempos se acentúan?',opts:mc('3, 6, 8, 10 y 12',['1, 4, 7 y 10','2, 4, 6, 8, 10 y 12','3, 6, 9 y 12','1, 3, 6, 8 y 10']),ans:'3, 6, 8, 10 y 12',why:'Se cuentan 12 tiempos con acentos en 3, 6, 8, 10 y 12: primero de tres en tres y después de dos en dos.'};
  if(m===1){const a=pick([3,6,8,10]),n={3:6,6:8,8:10,10:12}[a];return{txt:`Contando el compás de 12, después del acento del <b>${a}</b>, ¿cuál es el siguiente?`,opts:mc(String(n),[String(a+1),String(a+3),String(a+2===n?a+1:a+2),'12']),ans:String(n),why:'Acentos: 3, 6, 8, 10, 12. Del 3 al 6 y del 6 al 8… primero cada 3 y luego cada 2.'}}
  return{txt:'¿Qué palo flamenco se cuenta en 4, más cerca de la rumba?',opts:mc('Tangos',['Soleá','Alegrías','Sevillanas']),ans:'Tangos',why:'Los tangos van en 4; la soleá y las alegrías, en 12; las sevillanas, en 3.'}},
 /* Curso 6 · la cadencia andaluza */
 cadencia(p,R){const m=R.i%2;
  if(m===0){const k=ri(0,3),seq=['Am','G','F','E'];return{txt:`En la cadencia andaluza <b>${seq.map((x,i)=>i===k?'?':x).join(' – ')}</b>, ¿qué acorde falta?`,opts:mc(seq[k],['C','Dm','E7','Em','A'].concat(seq.filter(x=>x!==seq[k]))),ans:seq[k],why:'La cadencia andaluza baja nota a nota: La menor – Sol – Fa – Mi (Am – G – F – E).'}}
  return{txt:'¿En qué acorde termina (y «descansa») la cadencia andaluza?',opts:mc('E (Mi mayor)',['Am (La menor)','G (Sol)','F (Fa)']),ans:'E (Mi mayor)',why:'Baja hasta Mi y se queda ahí: en el flamenco el Mi es la casa, aunque suene a final abierto.'}}
};
Object.assign(QZ.TEST,G);QZ.tipos.push(...Object.keys(G));
})(window);
