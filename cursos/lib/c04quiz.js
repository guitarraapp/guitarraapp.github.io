/* Cursos de guitarra · preguntas del Curso 4 (Acompañar canciones). Fase 6.
   Se añaden a los generadores de lib/quiz.js (QZ.TEST) con el mismo formato de pregunta. Usan DIAG y RAS. */
(function(root){'use strict';
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),pick=a=>a[Math.floor(Math.random()*a.length)];
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function mc(ans,malas){const o=[ans];for(const m of shuf(malas))if(o.length<4&&!o.includes(m))o.push(m);return shuf(o).map(t=>[t,t])}
const ES=n=>RAS.mostrar(n,'es'),EN=n=>RAS.mostrar(n,'en');
const fig=a=>`<div class="qchd">${DIAG.chord(a)}</div>`;
const CUERDA=['6.ª (Mi grave)','5.ª (La)','4.ª (Re)','3.ª (Sol)','2.ª (Si)','1.ª (Mi agudo)'];
const ABIERTOS=['Am','Em','C','G','Dm','A','E','D'];

const G={
 /* 1.1 leer un diagrama */
 diagrama(p,R){const set=p.acordes||ABIERTOS;if(!R.deck)R.deck=shuf(set.concat(set));const a=R.deck[R.i%R.deck.length],c=DIAG.CH[a],fr=[...c.f],dd=[...c.d],modo=R.i%3;
  if(modo===0)return{txt:'¿Qué acorde es este diagrama?',fig:`<div class="qchd nm">${DIAG.chord(a).replace(/<text[^>]*class="chn"[^>]*>[^<]*<\/text>/,'')}</div>`,opts:mc(a,set.filter(x=>x!==a)),ans:a,why:`Es ${a} (${ES(a)}). Fíjate en qué cuerdas tienen ×, cuáles van al aire (○) y dónde caen los dedos.`};
  if(modo===1){const xs=fr.map((x,i)=>x==='x'?i:-1).filter(i=>i>=0),ans=xs.length?xs.map(i=>6-i+'.ª').join(' y '):'Ninguna: se tocan las 6';
   return{txt:`En <b>${a}</b>, ¿qué cuerdas <b>no</b> se tocan?`,fig:fig(a),opts:mc(ans,['Ninguna: se tocan las 6','6.ª','6.ª y 5.ª','1.ª','5.ª']),ans,why:`La × encima de una cuerda quiere decir que esa cuerda no suena. En ${a}: ${ans.toLowerCase()}.`}}
  const pis=fr.map((x,i)=>x!=='x'&&x!=='0'?i:-1).filter(i=>i>=0),i=pick(pis),f=+fr[i],d=dd[i];
  return{txt:`En <b>${a}</b>, ¿qué dedo pisa la cuerda <b>${CUERDA[i]}</b> y en qué traste?`,fig:fig(a),opts:mc(`Dedo ${d}, traste ${f}`,[`Dedo ${d}, traste ${f+1}`,`Dedo ${(+d%4)+1}, traste ${f}`,`Dedo ${d==='1'?2:1}, traste ${Math.max(1,f-1)}`,`Dedo ${(+d%4)+1}, traste ${f+1}`]),ans:`Dedo ${d}, traste ${f}`,why:`El número del círculo es el dedo (1 índice, 2 medio, 3 anular, 4 meñique) y la fila es el traste. En ${a}, la cuerda ${CUERDA[i]} se pisa con el dedo ${d} en el traste ${f}.`}},
 /* 1.2 cifrado americano y español, m, 7, sostenidos y bemoles */
 cifrado(p,R){const pool=['Am','Em','C','G','Dm','A','E','D','F','Bm','F#m','Bb','E7','A7','D7','G7','Cmaj7','Am7','C#m','Eb'];if(!R.deck)R.deck=shuf(pool);const a=R.deck[R.i%R.deck.length],modo=R.i%3;
  const otros=n=>shuf(pool.filter(x=>x!==n)).slice(0,6);
  if(modo===0)return{txt:`¿Cómo se escribe <b>${EN(a)}</b> en cifrado español?`,opts:mc(ES(a),otros(a).map(ES).concat([ES(a).replace('m','')||'Do',ES(a)+'m'])),ans:ES(a),why:`${EN(a)} = ${ES(a)}. A La, B Si, C Do, D Re, E Mi, F Fa, G Sol.${/m/.test(a)&&!/maj/.test(a)?' La «m» quiere decir menor.':''}${/7/.test(a)?' El 7 es la séptima.':''}`};
  if(modo===1)return{txt:`¿Cómo se escribe <b>${ES(a)}</b> en cifrado americano?`,opts:mc(EN(a),otros(a).map(EN)),ans:EN(a),why:`${ES(a)} = ${EN(a)}. Es el cifrado que verás en casi todos los cancioneros de internet.`};
  const t=pick([['Am','menor (la «m»)'],['C','mayor (sin nada detrás)'],['E7','de séptima (el «7»)'],['Cmaj7','de séptima mayor («maj7»)'],['F#m','menor con la raíz sostenida (♯ = medio tono arriba)'],['Bb','mayor con la raíz bemol (♭ = medio tono abajo)']]);
  return{txt:`¿Qué tipo de acorde es <b>${EN(t[0])}</b>?`,opts:mc(t[1],['menor (la «m»)','mayor (sin nada detrás)','de séptima (el «7»)','de séptima mayor («maj7»)','menor con la raíz sostenida (♯ = medio tono arriba)','mayor con la raíz bemol (♭ = medio tono abajo)'].filter(x=>x!==t[1])),ans:t[1],why:`${EN(t[0])}: ${t[1]}. Lo que va detrás de la letra dice el tipo de acorde.`}},
 /* 1.3 cajas de compás: cuánto dura cada acorde y cuándo cambia */
 caja(p,R){const progs=[['Am','Am','Dm','E'],['C','G','Am','F'],['G','D','Em','C'],['Em','C','G','D'],['D','A','Bm','G']];const pr=pick(progs);
  const bars=pr.map(a=>({a:[a]}));const mitad=Math.random()<.5;if(mitad){const k=ri(1,3);bars[k]={a:[pr[k],pick(['G','C','D','Am','E'].filter(x=>x!==pr[k]))]}}
  const figura=RAS.cajasHTML(bars,{nb:4,not:'en'}),modo=R.i%3;
  if(modo===0){const a=pr[0];let n=0;for(const b of bars){if(b.a.length===1&&b.a[0]===a)n++;else break}
   const ans=n===1?'1 compás (4 pulsos)':`${n} compases (${n*4} pulsos)`;return{txt:`¿Cuánto tiempo seguido dura el primer acorde, <b>${a}</b>?`,fig:figura,opts:mc(ans,['1 compás (4 pulsos)','2 compases (8 pulsos)','3 compases (12 pulsos)','Medio compás (2 pulsos)']),ans,why:`Cada caja es un compás de 4 pulsos. Una caja con el mismo acorde que la anterior quiere decir que el acorde sigue.`}}
  if(modo===1&&mitad){const k=bars.findIndex(b=>b.a.length===2),b=bars[k];return{txt:`En el compás ${k+1} hay dos acordes, <b>${b.a[0]}</b> y <b>${b.a[1]}</b>. ¿En qué pulso cambias a ${b.a[1]}?`,fig:figura,opts:mc('En el pulso 3',['En el pulso 2','En el pulso 4','En el pulso 1 del compás siguiente']),ans:'En el pulso 3',why:'Dos acordes en una caja de 4/4 se reparten el compás a medias: el primero en los pulsos 1 y 2, el segundo en el 3 y el 4.'}}
  const tot=bars.length*4;return{txt:'Si rasgueas en negras (un golpe por pulso), ¿cuántos golpes das en total en estas cajas?',fig:figura,opts:mc(String(tot),[String(tot-4),String(tot+4),String(bars.length),String(tot*2)]),ans:String(tot),why:`${bars.length} compases × 4 pulsos = ${tot} golpes.`}},
 /* 5.3 y 6.x: cejuela (capo) */
 cejuela(p,R){const formas=['C','G','D','Am','Em','E','A','Dm'],modo=R.i%3,f=pick(formas),t=ri(1,5),cc=(x,k)=>EN(RAS.conCejuela(x,k)),suena=cc(f,t);
  if(modo===0)return{txt:`Pones la cejuela en el <b>traste ${t}</b> y haces la forma de <b>${f}</b>. ¿Qué acorde suena?`,opts:mc(suena,[cc(f,t+1),cc(f,t-1),f,cc(f,t+2)]),ans:suena,why:`Cada traste sube medio tono: ${f} subido ${t} semitono${t>1?'s':''} = ${suena}. La forma no cambia; el sonido sí.`};
  if(modo===1)return{txt:`La canción está en <b>${suena}</b> y tú quieres tocarla con la forma de <b>${f}</b>. ¿En qué traste pones la cejuela?`,opts:mc(`Traste ${t}`,[`Traste ${t+1}`,`Traste ${Math.max(1,t-1)}`,`Traste ${t+2}`,`Traste ${t+3}`]),ans:`Traste ${t}`,why:`De ${f} a ${suena} hay ${t} semitono${t>1?'s':''}: la cejuela va en el traste ${t}.`};
  const prog=pick([['G','C','D'],['C','F','G'],['D','G','A'],['Am','Dm','E'],['Em','C','G']]),orig=prog.map(x=>cc(x,t));const k=ri(0,prog.length-1);
  return{txt:`Con cejuela en el <b>traste ${t}</b> tocas las formas <b>${prog.join(' – ')}</b>. ¿Qué acorde suena de verdad cuando haces <b>${prog[k]}</b>?`,opts:mc(orig[k],[cc(prog[k],t+1),cc(prog[k],t-1),prog[k],orig[(k+1)%orig.length]]),ans:orig[k],why:`Todo sube ${t} semitono${t>1?'s':''}: ${prog.map((x,i)=>x+' → '+orig[i]).join(', ')}.`}},
 /* 3.x: leer un patrón de rasgueo */
 patron(p,R){const ids=p.patrones||['negras','corcheas','pop','popAcento','palma'];if(!R.deck)R.deck=shuf(ids.concat(ids));const id=R.deck[R.i%R.deck.length],P=RAS.PAT[id],sl=RAS.parse(P.s),cu=RAS.cuentas(P.ts,P.npb),modo=R.i%2;
  if(modo===0)return{txt:'¿Qué patrón es este?',fig:`<div class="rfig">${RAS.lineaSVG(id)}</div>`,opts:mc(P.n,ids.filter(x=>x!==id).map(x=>RAS.PAT[x].n)),ans:P.n,why:`${P.n}: ${P.d}`};
  const k=sl.map((s,i)=>s!=='-'?i:-1).filter(i=>i>=0),i=pick(k),s=sl[i],des=RAS.SYMDES[s];
  return{txt:`En este patrón, ¿qué hace la mano en la cuenta <b>«${cu[i]}»</b>${P.npb===2&&i%2?` (la «y» después del ${cu[i-1]})`:''}?`,fig:`<div class="rfig">${RAS.lineaSVG(id)}</div>`,opts:mc(des,Object.values(RAS.SYMDES).filter(x=>x!==des)),ans:des,why:`En «${cu[i]}» toca ${des}. La mano sube y baja siempre; solo cambia si toca las cuerdas o pasa por encima.`}}
};
Object.assign(QZ.TEST,G);QZ.tipos.push(...Object.keys(G));
})(window);
