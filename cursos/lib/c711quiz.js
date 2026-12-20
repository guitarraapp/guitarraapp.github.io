/* Cursos de guitarra · acordes y preguntas de los Cursos 7 (bossa y bolero), 8 (rock) y 11 (blues). Fase 6.2.
   Formas nuevas en DIAG.CH (power chords y formas móviles de jazz sin cuerdas al aire) y generadores para QZ.TEST. */
(function(root){'use strict';
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),pick=a=>a[Math.floor(Math.random()*a.length)];
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function mc(ans,malas){const o=[ans];for(const m of shuf(malas))if(o.length<4&&!o.includes(m))o.push(m);return shuf(o).map(t=>[t,t])}
Object.assign(DIAG.CH,{
 /* power chords: solo raíz y quinta (y la octava en las de tres cuerdas) */
 'E5':{f:'022xxx',d:'013xxx'},'A5':{f:'x022xx',d:'x013xx'},'D5':{f:'xx023x',d:'xx013x'},
 'F5':{f:'133xxx',d:'134xxx'},'F#5':{f:'244xxx',d:'134xxx'},'G5':{f:'355xxx',d:'134xxx'},'A5 (V)':{f:'577xxx',d:'134xxx'},'C5':{f:'x355xx',d:'x134xx'},'B5':{f:'x244xx',d:'x134xx'},'D5 (V)':{f:'x577xx',d:'x134xx'},'E5 (VII)':{f:'x799xx',d:'x134xx'},
 /* formas móviles sin cuerdas al aire (el número romano es el traste) */
 'Am7 (V)':{f:'5x555x',d:'2x333x'},'Dm7 (V)':{f:'x5756x',d:'x1312x'},'Bm7 (II)':{f:'x2423x',d:'x1312x'},'Cm7 (III)':{f:'x3534x',d:'x1312x'},'Em7 (VII)':{f:'x7978x',d:'x1312x'},
 'Gmaj7 (III)':{f:'3x443x',d:'2x341x'},'Cmaj7 (III)':{f:'x3545x',d:'x1243x'},'G7 (III)':{f:'3x343x',d:'2x341x'},'C7 (III)':{f:'x3535x',d:'x1314x'},'Fmaj7 (I)':{f:'1x221x',d:'1x342x'},'A7 (V)':{f:'5x565x',d:'2x341x'}
});
const OPEN=[40,45,50,55,59,64];
const notasDe=a=>{const c=DIAG.CH[a];if(!c)return RAS.midis(a);return[...c.f].map((x,i)=>x==='x'?null:OPEN[i]+(x==='a'?10:+x)).filter(x=>x!=null)};
const arp=ms=>ms.map((m,i)=>({t:i*.12,n:[m],d:2.6})).concat([{t:ms.length*.12+.35,n:ms,d:2.2}]);
const PCN=['Do','Do♯','Re','Mi♭','Mi','Fa','Fa♯','Sol','La♭','La','Si♭','Si'];
const G={
 /* Curso 7 · mayor, maj7 o 7 de oído */
 septimas(p,R){const r=pick(['C','F','G','D']),t=pick(['','maj7','7']),a=r+t,ev=arp(notasDe(a));
  const nom={'':'Mayor (sin séptima)',maj7:'Séptima mayor (maj7)',7:'Séptima (7)'};
  return{txt:'Escucha: ¿qué acorde es?',ev,opts:[['','Mayor (sin séptima)','luminoso, estable'],['maj7','Séptima mayor (maj7)','suave, soñador'],['7','Séptima (7)','tenso, pide resolver']],ans:t,
   alt:k=>arp(notasDe(r+k)),why:`Era ${a}: ${nom[t].toLowerCase()}. ${t==='maj7'?'La séptima está a medio tono de la octava: suena suave.':t==='7'?'La séptima menor crea tensión: pide ir a otro acorde.':'Solo tres notas: raíz, tercera y quinta.'}`}},
 /* Curso 7 · el II-V-I */
 iivi(p){const T={C:['Dm7','G7','Cmaj7'],F:['Gm7','C7','Fmaj7'],G:['Am7','D7','Gmaj7'],D:['Em7','A7','Dmaj7'],'B♭':['Cm7','F7','B♭maj7']},k=pick(Object.keys(T)),pr=T[k],i=ri(0,2);
  return{txt:`El II-V-I de <b>${k}</b> es ${pr.map((x,j)=>j===i?'<b>?</b>':x).join(' – ')}. ¿Qué acorde falta?`,opts:mc(pr[i],[].concat(...Object.values(T)).filter(x=>x!==pr[i]&&x.endsWith(pr[i].replace(/^[A-G]♭?/,'')))),ans:pr[i],why:`En ${k}: II = ${pr[0]} (menor con séptima), V = ${pr[1]} (séptima), I = ${pr[2]} (séptima mayor).`}},
 /* Curso 11 · el blues de 12 compases */
 blues12(p,R){const K=pick([['La','A7','D7','E7'],['Mi','E7','A7','B7'],['Sol','G7','C7','D7']]),est=[1,1,1,1,4,4,1,1,5,4,1,5],n=ri(1,12),g=est[n-1],ac=g===1?K[1]:g===4?K[2]:K[3];
  return{txt:`Blues de 12 compases en <b>${K[0]}</b>: ¿qué acorde suena en el <b>compás ${n}</b>?`,opts:[[K[1],K[1],'I'],[K[2],K[2],'IV'],[K[3],K[3],'V']],ans:ac,why:`Estructura: 4 de I, 2 de IV, 2 de I, 1 de V, 1 de IV, 2 de I (el 12 suele ir al V para volver a empezar). Compás ${n} = ${g===1?'I':g===4?'IV':'V'} = ${ac}.`}},
 /* Curso 11 · leer tablatura */
 tablatura(p){const c=ri(1,6),f=ri(0,12),m=ri(0,1);
  if(m===0)return{txt:`En una tablatura aparece un <b>${f}</b> en la <b>${['','1.ª línea (la de arriba)','2.ª línea','3.ª línea','4.ª línea','5.ª línea','6.ª línea (la de abajo)'][c]}</b>. ¿Qué tocas?`,opts:mc(`Cuerda ${c}, traste ${f}`,[`Cuerda ${7-c===c?(c%6)+1:7-c}, traste ${f}`,`Cuerda ${c}, traste ${f+1}`,`Cuerda ${c}, dedo ${Math.min(4,f||1)}`]),ans:`Cuerda ${c}, traste ${f}`,why:'Cada línea es una cuerda (la de arriba la 1.ª, la más fina; la de abajo la 6.ª) y el número es el traste; 0 = al aire.'};
  return{txt:'En la tablatura, ¿qué quiere decir un <b>0</b>?',opts:mc('Cuerda al aire',['Silencio','Dedo pulgar','No tocar esa cuerda']),ans:'Cuerda al aire',why:'0 es la cuerda al aire, sin pisar.'}},
 /* Curso 8 · power chords */
 power(p){const R5=pick([['E','6.ª al aire'],['G','6.ª traste 3'],['A','6.ª traste 5 (o 5.ª al aire)'],['C','5.ª traste 3'],['D','5.ª traste 5 (o 4.ª al aire)']]),q={E:'Si',G:'Re',A:'Mi',C:'Sol',D:'La'}[R5[0]],es={E:'Mi',G:'Sol',A:'La',C:'Do',D:'Re'}[R5[0]],m=ri(0,1);
  if(m===0)return{txt:`¿Qué notas tiene <b>${R5[0]}5</b>?`,opts:mc(`${es} y ${q} (raíz y quinta)`,[`${es}, ${PCN[(PCN.indexOf(es)+4)%12]} y ${q} (acorde mayor)`,`${es} y ${PCN[(PCN.indexOf(es)+3)%12]}`,`${q} y ${es}, más la séptima`]),ans:`${es} y ${q} (raíz y quinta)`,why:`Un power chord solo tiene raíz y quinta (y a veces la raíz repetida arriba): ${es} y ${q}. No es mayor ni menor.`};
  return{txt:`¿Dónde está la raíz de <b>${R5[0]}5</b>?`,opts:mc(R5[1],['6.ª al aire','6.ª traste 3','5.ª traste 3','6.ª traste 5 (o 5.ª al aire)','5.ª traste 5 (o 4.ª al aire)'].filter(x=>x!==R5[1])),ans:R5[1],why:`La raíz de ${R5[0]}5 está en la ${R5[1]}. La quinta, dos trastes más arriba en la cuerda siguiente.`}},
 /* Curso 11 · la pentatónica menor de La */
 penta(p){const P=[[6,5,'La'],[6,8,'Do'],[5,5,'Re'],[5,7,'Mi'],[4,5,'Sol'],[4,7,'La'],[3,5,'Do'],[3,7,'Re'],[2,5,'Mi'],[2,8,'Sol'],[1,5,'La'],[1,8,'Do']],x=pick(P),m=ri(0,2);
  if(m===0)return{txt:`Pentatónica menor de La, primera posición: ¿qué nota es la <b>cuerda ${x[0]}, traste ${x[1]}</b>?`,opts:['La','Do','Re','Mi','Sol'].map(t=>[t,t]),ans:x[2],why:`Cuerda ${x[0]}, traste ${x[1]} = ${x[2]}. Notas de la escala: La, Do, Re, Mi, Sol.`};
  if(m===1)return{txt:'¿Qué notas forman la pentatónica menor de La?',opts:mc('La, Do, Re, Mi, Sol',['La, Si, Do, Re, Mi','La, Do♯, Mi, Fa♯, Sol','La, Do, Mi, Sol, Si']),ans:'La, Do, Re, Mi, Sol',why:'Cinco notas: La (raíz), Do (3.ª menor), Re (4.ª), Mi (5.ª) y Sol (7.ª menor).'};
  return{txt:'¿Dónde están los tres La (la raíz) de la primera posición?',opts:mc('6.ª traste 5, 4.ª traste 7 y 1.ª traste 5',['6.ª traste 5, 3.ª traste 5 y 1.ª traste 8','5.ª traste 5, 4.ª traste 5 y 2.ª traste 5','6.ª traste 8, 4.ª traste 7 y 1.ª traste 8']),ans:'6.ª traste 5, 4.ª traste 7 y 1.ª traste 5',why:'La raíz está en el traste 5 de la 6.ª y la 1.ª cuerda y en el 7 de la 4.ª.'}}
};
Object.assign(QZ.TEST,G);QZ.tipos.push(...Object.keys(G));
})(window);
