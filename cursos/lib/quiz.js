/* Cursos de guitarra · preguntas de teoría (Curso 9) y de oído (Curso 10). Fase 5.
   Cada generador devuelve una pregunta: {txt, fig?, ev?, opts:[[clave,texto,subtexto]], ans, why, seq?, self?, alt?, after?}
   - ev: sonido (formato de OIDO.playEv). alt(k): cómo sonaría la respuesta k. after(): lo que suena al acertar.
   - seq: número de toques en orden (la respuesta es la lista unida con «-»).
   - self: lo marcas tú (cantar).
   Usa OIDO (lib/oido.js, copiado del Entrenador auditivo), PENTA (lib/pentagrama.js, de Solfeo) y DIAG. */
(function(root){'use strict';
const O=()=>root.OIDO;
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),pick=a=>a[Math.floor(Math.random()*a.length)];
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ======================= TEORÍA: notas con su nombre escrito ======================= */
const LET=['Do','Re','Mi','Fa','Sol','La','Si'],LETA=['C','D','E','F','G','A','B'],NATS=[0,2,4,5,7,9,11];
const ACC={'-2':'𝄫','-1':'♭',0:'',1:'♯',2:'𝄪'};
/* nota escrita = {l: letra 0-6 (Do…Si), a: alteración −2…2} */
const pcOf=n=>(((NATS[n.l]+n.a)%12)+12)%12;
const nm=n=>LET[n.l]+ACC[n.a];                 // «Fa♯»
const en=n=>LETA[n.l]+ACC[n.a];                // «F♯»
const PCN=['Do','Do♯ / Re♭','Re','Re♯ / Mi♭','Mi','Fa','Fa♯ / Sol♭','Sol','Sol♯ / La♭','La','La♯ / Si♭','Si'];
const PCS=['Do','Do♯','Re','Mi♭','Mi','Fa','Fa♯','Sol','La♭','La','Si♭','Si'];
/* la nota que está «k letras» por encima y a «st» semitonos */
function up(n,k,st){const l=(n.l+k)%7,pc=(pcOf(n)+st)%12;let a=pc-NATS[l];if(a>6)a-=12;if(a<-6)a+=12;return{l,a}}
const T={M:[[2,4],[4,7]],m:[[2,3],[4,7]],dim:[[2,3],[4,6]],aug:[[2,4],[4,8]],'7':[[2,4],[4,7],[6,10]],maj7:[[2,4],[4,7],[6,11]],m7:[[2,3],[4,7],[6,10]],sus4:[[3,5],[4,7]]};
const SUF={M:'',m:'m',dim:'°',aug:'+','7':'7',maj7:'maj7',m7:'m7',sus4:'sus4'};
const TNOM={M:'mayor',m:'menor',dim:'disminuido',aug:'aumentado','7':'séptima (7)',maj7:'séptima mayor (maj7)',m7:'menor séptima (m7)',sus4:'suspendido 4'};
const acordeN=(r,t)=>[r,...T[t].map(([k,s])=>up(r,k,s))];
const sym=(r,t)=>en(r)+SUF[t];
const lista=ns=>ns.map(nm).join(' – ');
/* tonalidades mayores con su tónica escrita */
const KEY={C:{l:0,a:0},G:{l:4,a:0},D:{l:1,a:0},A:{l:5,a:0},E:{l:2,a:0},F:{l:3,a:0},Bb:{l:6,a:-1},Eb:{l:2,a:-1}};
const FIRMA={C:0,G:1,D:2,A:3,E:4,F:-1,Bb:-2,Eb:-3};
const KNOM=k=>nm(KEY[k])+' mayor';
const MAJ=[[0,0],[1,2],[2,4],[3,5],[4,7],[5,9],[6,11]];
const escala=k=>MAJ.map(([kk,s])=>up(KEY[k],kk,s));
const CAMPO=['M','m','m','M','M','m','dim'],ROM=['I','ii','iii','IV','V','vi','vii°'],ROMM=['I','II','III','IV','V','VI','VII'];
const grado=(k,d)=>{const e=escala(k);return{r:e[d-1],t:CAMPO[d-1]}};      // d 1-7
const gSym=(k,d)=>{const g=grado(k,d);return sym(g.r,g.t)};
const F7=['F','C','G','D','A','E','B'],FB=['B','E','A','D','G','C','F'];
const firmaTxt=k=>{const f=FIRMA[k];if(!f)return'sin alteraciones';return f>0?`${f} sostenido${f>1?'s':''} (${F7.slice(0,f).map(x=>LET[LETA.indexOf(x)]+'♯').join(', ')})`:`${-f} bemol${f<-1?'es':''} (${FB.slice(0,-f).map(x=>LET[LETA.indexOf(x)]+'♭').join(', ')})`};
const OPEN=[[2,0,40],[5,0,45],[1,0,50],[4,0,55],[6,0,59],[2,0,64]]; // cuerda 6…1: letra, alteración, midi
const pcNat=pc=>[0,2,4,5,7,9,11].indexOf(pc);
/* mástil con una nota marcada (cuerda 1-6, traste 0-12) */
function mastil(cuerda,traste){const W=340,H=112,x0=30,y0=14,dy=16,nF=12,dx=(W-x0-8)/nF;let s=`<svg viewBox="0 0 ${W} ${H}" class="msvg" role="img" aria-label="Mástil: cuerda ${cuerda}, traste ${traste}">`;
 for(let c=1;c<=6;c++){const y=y0+(c-1)*dy;s+=`<line x1="${x0}" x2="${W-8}" y1="${y}" y2="${y}" stroke="currentColor" stroke-width="${c===cuerda?2.6:.6+c*.2}" ${c===cuerda?'style="stroke:var(--ac)"':''}/><text x="2" y="${y+4}" class="chf">${c}ª</text>`}
 for(let f=0;f<=nF;f++){const x=x0+f*dx;s+=`<line x1="${x}" x2="${x}" y1="${y0}" y2="${y0+5*dy}" stroke="currentColor" stroke-width="${f===0?4:1}"/>`;if(f)s+=`<text x="${x-dx/2}" y="${y0+5*dy+14}" class="chf" text-anchor="middle">${f}</text>`}
 [3,5,7,9].forEach(f=>s+=`<circle cx="${x0+(f-.5)*dx}" cy="${y0+2.5*dy}" r="2.5" fill="currentColor" opacity=".35"/>`);s+=`<circle cx="${x0+11.5*dx}" cy="${y0+1.5*dy}" r="2.5" fill="currentColor" opacity=".35"/><circle cx="${x0+11.5*dx}" cy="${y0+3.5*dy}" r="2.5" fill="currentColor" opacity=".35"/>`;
 const y=y0+(cuerda-1)*dy,x=traste===0?x0-12:x0+(traste-.5)*dx;s+=traste===0?`<circle cx="${x}" cy="${y}" r="7" fill="none" stroke="var(--ac)" stroke-width="2.4"/>`:`<circle cx="${x}" cy="${y}" r="7" fill="var(--ac)"/>`;
 return s+'</svg>'}
const opt12=()=>PCN.map((t,i)=>[String(i),t]);
const opt7=()=>LET.map((t,i)=>[String(i),t]);
/* 4 opciones: la buena y 3 distintas, barajadas */
function mc(ans,malas){const o=[ans];for(const m of shuf(malas))if(o.length<4&&!o.includes(m))o.push(m);return shuf(o).map(t=>[t,t])}
const PROGS=[[1,4,5,1],[1,5,6,4],[1,6,4,5],[6,4,1,5],[1,2,5,1],[1,4,6,5],[1,4,1,5],[1,5,4,1],[1,6,2,5]];

const TEST={
 /* 1.1 Do ↔ C */
 nombres(p){const l=ri(0,6);if(Math.random()<.5)return{txt:`¿Cómo se escribe <b>${LET[l]}</b> en letras?`,opts:LETA.map((t,i)=>[String(i),t]),ans:String(l),why:`${LET[l]} = ${LETA[l]}. Orden: Do Re Mi Fa Sol La Si = C D E F G A B.`};
  return{txt:`¿Qué nota es <b>${LETA[l]}</b>?`,opts:opt7(),ans:String(l),why:`${LETA[l]} = ${LET[l]}. Truco: A es La (la nota del diapasón) y a partir de ahí se sigue el abecedario.`}},
 /* 1.2 sostenidos y bemoles */
 enarmonia(p){const ne=[1,3,6,8,10];if(Math.random()<.6){const pc=pick(ne),sh=Math.random()<.5;const nat=sh?pc-1:(pc+1)%12,n={l:pcNat(nat),a:sh?1:-1},o={l:sh?(n.l+1)%7:(n.l+6)%7,a:sh?-1:1};
   return{txt:`<b>${nm(n)}</b> es la misma nota (la misma tecla, el mismo traste) que…`,opts:mc(nm(o),[nm({l:o.l,a:-o.a}),nm({l:(o.l+1)%7,a:o.a}),nm({l:(o.l+6)%7,a:o.a}),nm({l:n.l,a:-n.a})]),ans:nm(o),why:`${nm(n)} y ${nm(o)} suenan igual: ${sh?'el ♯ sube':'el ♭ baja'} medio tono desde ${LET[n.l]}.`}}
  const l=ri(0,6),dir=Math.random()<.5?1:-1,pc=(NATS[l]+dir+12)%12;
  return{txt:`Desde <b>${LET[l]}</b>, ${dir>0?'sube':'baja'} medio tono (un traste). ¿Qué nota sale?`,opts:opt12(),ans:String(pc),why:`${LET[l]} ${dir>0?'+':'−'} medio tono = ${PCN[pc]}.${[2,6].includes(l)&&dir>0||[3,0].includes(l)&&dir<0?' Ojo: entre Mi y Fa, y entre Si y Do, solo hay medio tono.':''}`}},
 /* 1.3 notas de una cuerda (cada traste una vez) */
 cuerda(p,R){if(!R.deck)R.deck=shuf([...Array(13)].map((_,i)=>i));const f=R.deck[R.i%R.deck.length],c=p.cuerda||5,o=OPEN[6-c],pc=(o[2]+f)%12;
  return{txt:`Cuerda ${c} (${LET[o[0]]} al aire), <b>traste ${f}</b>: ¿qué nota es?`,fig:mastil(c,f),opts:opt12(),ans:String(pc),why:`${LET[o[0]]} + ${f} semitono${f===1?'':'s'} = ${PCN[pc]}.${f===12?' En el traste 12 vuelve a empezar: la misma nota, una octava más aguda.':''}`}},
 /* 1.4 las 12 notas en orden */
 serie(p){const s=ri(0,11),seq=[...Array(12)].map((_,i)=>String((s+i)%12));
  return{txt:`Toca las 12 notas en orden, <b>subiendo de medio en medio tono</b>, empezando por <b>${PCN[s]}</b>.`,opts:opt12(),seq:12,ans:seq.join('-'),ansLab:seq.map(x=>PCS[x]).join(' · '),lab:k=>PCS[k],why:`Desde ${PCN[s]}: ${seq.map(x=>PCS[x]).join(' · ')}. Entre Mi-Fa y Si-Do no hay nota en medio.`}},
 /* 2.1 intervalos entre notas naturales */
 intervalo(p){const a={l:ri(0,6),a:0},k=ri(1,7),b={l:(a.l+k)%7,a:0},st=((NATS[b.l]-NATS[a.l])%12+12)%12||12;
  const num=k+1,nomb=st===6?'Tritono':O().IV[st];
  return{txt:`De <b>${LET[a.l]}</b> subiendo a <b>${LET[b.l]}</b>: ¿qué intervalo es?`,opts:Object.entries(O().IV).map(([s,t])=>[s,t,s+' st']),ans:String(st),why:`Se cuentan las notas: ${[...Array(num)].map((_,i)=>LET[(a.l+i)%7]).join('-')} = ${num}.ª. Y los semitonos: ${st}, así que es ${nomb.toLowerCase()}.`}},
 /* 2.2 / 2.3 tríadas: notas de un acorde o qué acorde forman unas notas */
 triada(p){const ts=p.tipos||['M'],t=pick(ts),r=pick(Object.values(KEY).concat([{l:5,a:0},{l:2,a:0},{l:6,a:0},{l:1,a:0}])),ns=acordeN(r,t);
  const malas=[lista(acordeN(r,t==='M'?'m':'M')),lista(acordeN(r,t==='M'?'aug':'dim')),lista(acordeN(r,'sus4')),lista([r,up(r,2,t==='M'?4:3),up(r,5,9)])];
  if(Math.random()<.65)return{txt:`¿Qué notas forman <b>${sym(r,t)}</b> (${nm(r)} ${TNOM[t]})?`,opts:mc(lista(ns),malas),ans:lista(ns),why:`${nm(r)} ${TNOM[t]} = raíz ${nm(ns[0])} + 3.ª ${t==='m'?'menor':'mayor'} ${nm(ns[1])} (${t==='m'?3:4} semitonos) + 5.ª justa ${nm(ns[2])} (7 semitonos).`};
  const otro=t==='M'?'m':'M';return{txt:`¿Qué acorde forman <b>${lista(ns)}</b>?`,opts:mc(sym(r,t),[sym(r,otro),sym(ns[1],'m'),sym(ns[2],'M'),sym(ns[1],'M')]),ans:sym(r,t),why:`La raíz es ${nm(r)}; de ${nm(r)} a ${nm(ns[1])} hay ${t==='m'?3:4} semitonos: 3.ª ${t==='m'?'menor':'mayor'}, así que es ${sym(r,t)}.`}},
 /* 2.4 séptimas */
 septima(p){const r=pick(Object.values(KEY)),t=pick(['7','maj7','m7']),ns=acordeN(r,t),otros=['7','maj7','m7'].filter(x=>x!==t);
  if(Math.random()<.5)return{txt:`¿Qué acorde forman <b>${lista(ns)}</b>?`,opts:mc(sym(r,t),[...otros.map(x=>sym(r,x)),sym(r,'M'),sym(r,'m')]),ans:sym(r,t),why:`Tríada ${t==='m7'?'menor':'mayor'} + 7.ª ${t==='maj7'?'mayor (11 semitonos)':'menor (10 semitonos)'}: ${sym(r,t)} (${TNOM[t]}).`};
  return{txt:`¿Qué notas forman <b>${sym(r,t)}</b>?`,opts:mc(lista(ns),otros.map(x=>lista(acordeN(r,x))).concat([lista(acordeN(r,t==='m7'?'m':'M'))])),ans:lista(ns),why:`${sym(r,t)}: ${TNOM[t]} = ${t==='m7'?'tríada menor':'tríada mayor'} + ${t==='maj7'?'7.ª mayor':'7.ª menor'}.`}},
 /* 2.5 notas de cada cuerda en C, Am y G7 (con el diagrama) */
 cuerdas_acorde(p,R){const AC={C:'x32010',Am:'x02210',G7:'320001'};if(!R.deck){R.deck=[];Object.entries(AC).forEach(([a,f])=>[...f].forEach((x,i)=>{if(x!=='x')R.deck.push([a,6-i,+x])}));R.deck=shuf(R.deck)}
  const[a,c,f]=R.deck[R.i%R.deck.length],o=OPEN[6-c],pc=(o[2]+f)%12;
  return{txt:`En <b>${a}</b>, ¿qué nota suena en la <b>cuerda ${c}</b> (${f?'traste '+f:'al aire'})?`,fig:`<div class="qchd">${root.DIAG?DIAG.chord(a):''}</div>`,opts:opt7(),ans:String(pcNat(pc)),why:`Cuerda ${c} = ${LET[o[0]]}; ${f?'+'+f+' traste'+(f>1?'s':'')+' = ':''}${LET[pcNat(pc)]}.`}},
 /* 3.1 escala mayor */
 escala(p,R){const ks=p.tonos||['C','G','D'];if(!R.deck)R.deck=shuf(ks.concat(ks));const k=R.deck[R.i%R.deck.length],e=escala(k);
  const mal1=e.map((n,i)=>i===6?{l:n.l,a:n.a-1}:n),mal2=e.map((n,i)=>i===3?{l:n.l,a:n.a+1}:n),mal3=e.map((n,i)=>i===2?{l:n.l,a:n.a-1}:n),mal4=e.map((n,i)=>i===5?{l:n.l,a:n.a-1}:n);
  return{txt:`¿Cuál es la escala de <b>${KNOM(k)}</b>?`,opts:mc(lista(e),[lista(mal1),lista(mal2),lista(mal3),lista(mal4)]),ans:lista(e),why:`Tono-tono-semitono-tono-tono-tono-semitono desde ${nm(KEY[k])}: ${lista(e)}.`}},
 /* 3.2 tonalidad por el primer y el último acorde */
 tonalidad(p){const k=pick(['C','G','D','F','A']),pr=pick(PROGS.filter(x=>x[0]===1)),ch=[...pr,1].map(d=>gSym(k,d));
  return{txt:`Una canción sencilla: <b>${ch.join(' – ')}</b>. ¿En qué tonalidad está?`,opts:mc(KNOM(k),['C','G','D','F','A','E','Bb'].filter(x=>x!==k).map(KNOM)),ans:KNOM(k),why:`Empieza y termina en ${gSym(k,1)}: esa es la casa. Todos sus acordes salen de la escala de ${KNOM(k)}.`}},
 /* 3.3 transportar de Do a Sol y a Re */
 transporte(p,R){if(!R.deck){const songs=shuf(PROGS).slice(0,2);R.deck=[];[['G',songs[0]],['D',songs[1]]].forEach(([k,s])=>s.forEach((d,i)=>R.deck.push({k,s,i})))}
  const{k,s,i}=R.deck[R.i%R.deck.length],d=s[i],orig=s.map(x=>gSym('C',x)).join(' – ');
  return{txt:`Esta canción está en Do: <b>${orig}</b>. Pásala a <b>${KNOM(k)}</b>: ¿en qué se convierte <b>${gSym('C',d)}</b> (el ${i+1}.º acorde)?`,tabla:1,
   opts:mc(gSym(k,d),[1,2,3,4,5,6].filter(x=>x!==d).map(x=>gSym(k,x)).concat([gSym('C',d),gSym(k==='G'?'D':'G',d)])),ans:gSym(k,d),why:`${gSym('C',d)} es el grado ${ROM[d-1]} de Do; el grado ${ROM[d-1]} de ${KNOM(k)} es ${gSym(k,d)}.`}},
 /* 3.4 armaduras */
 armadura(p,R){const ks=p.tonos||['C','G','D','F','Bb'];if(!R.deck)R.deck=shuf(ks.concat(ks));const k=R.deck[R.i%R.deck.length];
  return{txt:'¿De qué tonalidad mayor es esta armadura?',fig:root.PENTA?PENTA.staff(FIRMA[k],[],{aria:'Armadura'}):'',opts:ks.map(x=>[KNOM(x),KNOM(x)]),ans:KNOM(k),why:`${KNOM(k)}: ${firmaTxt(k)}.${FIRMA[k]>0?' Truco: con sostenidos, la tónica está medio tono por encima del último.':FIRMA[k]<0?' Truco: con bemoles, la tónica es el penúltimo bemol (con uno solo, Fa).':''}`}},
 /* 4.1 campo armónico */
 campo(p){const k=pick(p.tonos||['C','G','D']),d=ri(1,7),g=gSym(k,d);
  return{txt:`En <b>${KNOM(k)}</b>, ¿qué acorde es el grado <b>${ROM[d-1]}</b>?`,opts:mc(g,[sym(grado(k,d).r,CAMPO[d-1]==='M'?'m':'M'),gSym(k,d%7+1),gSym(k,(d+5)%7+1),sym(grado('C',d).r,CAMPO[d-1])]),ans:g,why:`Escala de ${KNOM(k)}: ${lista(escala(k))}. Grados: ${[1,2,3,4,5,6,7].map(x=>ROM[x-1]+' '+gSym(k,x)).join(', ')}.`}},
 /* 4.3 grado de un acorde dentro de una progresión */
 grados(p){const k=pick(['C','G','D','A','F']),pr=pick(PROGS),i=ri(0,3),d=pr[i];
  return{txt:`En <b>${KNOM(k)}</b>: ${pr.map((x,j)=>j===i?`<b class="hlq">${gSym(k,x)}</b>`:gSym(k,x)).join(' – ')}. ¿Qué grado es el marcado?`,opts:ROM.slice(0,6).map(x=>[x,x,{I:'reposo',IV:'alejamiento',V:'tensión'}[x]||'']),ans:ROM[d-1],why:`${gSym(k,d)} es el grado ${ROM[d-1]} de ${KNOM(k)}${d===1?' (reposo)':d===4?' (se aleja)':d===5?' (tensión: pide volver al I)':''}.`}},
 /* 4.5 analizar con números romanos */
 analisis(p){const k=pick(['C','G','D','A','E','F']),pr=pick(PROGS),ans=pr.map(d=>ROM[d-1]);
  return{txt:`Analiza en <b>${KNOM(k)}</b>: <b>${pr.map(d=>gSym(k,d)).join(' – ')}</b>. Toca los 4 grados en orden.`,opts:ROM.slice(0,6).map(x=>[x,x]),seq:4,ans:ans.join('-'),why:`${pr.map(d=>gSym(k,d)+' = '+ROM[d-1]).join(', ')}.`}},
 /* 5.1 la tonalidad menor */
 menor(p){const t=ri(0,2);
  if(t===0){const k=pick(['C','G','D','F','A']),rel=escala(k)[5];return{txt:`¿Cuál es la relativa menor de <b>${KNOM(k)}</b>?`,opts:mc(nm(rel)+' menor',[nm(escala(k)[1])+' menor',nm(escala(k)[2])+' menor',nm(KEY[k])+' menor',nm(escala(k)[3])+' menor']),ans:nm(rel)+' menor',why:`La relativa menor empieza en el grado 6 y usa las mismas notas: ${nm(rel)} menor (misma armadura: ${firmaTxt(k)}).`}}
  if(t===1){const m=pick([['Am','C'],['Em','G'],['Dm','F'],['Bm','D']]),r=m[0].slice(0,-1);return{txt:`¿Cuál es la relativa mayor de <b>${m[0]}</b>?`,opts:mc(KNOM(m[1]),['C','G','D','F','A','E'].filter(x=>x!==m[1]).map(KNOM)),ans:KNOM(m[1]),why:`Desde la tónica menor se suben 3 semitonos (una 3.ª menor): ${m[0]} → ${m[1]}.`}}
  const q=pick([['Am','I'],['Dm','IV'],['E','V']]);return{txt:`En <b>La menor</b> (Am – Dm – E – Am), ¿qué grado es <b>${q[0]}</b>?`,opts:['I','III','IV','V','VI','VII'].map(x=>[x,x]),ans:q[1],why:`Am = I, Dm = IV, E = V. El V es mayor (E y no Em) porque se sube el Sol a Sol♯: así tiene una nota a medio tono de La que pide volver a casa (la «sensible»). Es la misma cadencia andaluza del Curso 6 al revés.`}},
 /* 5.2 blues de 12 compases */
 blues(p,R){if(!R.deck)R.deck=shuf([...Array(12)].map((_,i)=>i));const B=[1,1,1,1,4,4,1,1,5,4,1,5],k=R.i<6?'A':'E',c=R.deck[R.i%12],ch=d=>gSym(k,d)+'7';
  return{txt:`Blues de 12 compases en <b>${KNOM(k).replace(' mayor','')}</b>: ¿qué acorde va en el <b>compás ${c+1}</b>?`,opts:[1,4,5].map(d=>[ch(d),ch(d),ROMM[d-1]]),ans:ch(B[c]),why:`I I I I · IV IV I I · V IV I V. En ${LET[KEY[k].l]}: ${B.map(d=>ch(d)).join(' · ')}.`}},
 /* 5.3 II-V-I */
 iivi(p,R){const ks=['C','F','G','D','Bb'];if(!R.deck)R.deck=shuf(ks);const k=R.deck[R.i%ks.length],r2=escala(k)[1],r5=escala(k)[4],r1=KEY[k],ok=`${sym(r2,'m7')} – ${sym(r5,'7')} – ${sym(r1,'maj7')}`;
  return{txt:`¿Cuál es el <b>II-V-I</b> de ${KNOM(k)}?`,opts:mc(ok,[`${sym(r2,'7')} – ${sym(r5,'m7')} – ${sym(r1,'maj7')}`,`${sym(escala(k)[3],'maj7')} – ${sym(r5,'7')} – ${sym(r1,'maj7')}`,`${sym(r2,'m7')} – ${sym(escala(k)[5],'7')} – ${sym(r1,'maj7')}`,`${sym(r1,'m7')} – ${sym(r2,'7')} – ${sym(r5,'maj7')}`]),ans:ok,why:`II (menor, m7) – V (séptima, 7) – I (maj7). En ${KNOM(k)}: ${ok}. Sin séptimas: ${gSym(k,2)} – ${gSym(k,5)} – ${gSym(k,1)}.`}},
 /* 6.1 la tonalidad de una melodía por la armadura y la nota final */
 tonmel(p){const k=pick(['C','G','D','F']),e=escala(k),base=root.PENTA?PENTA.stepOf:(()=>0);
  const notas=[];let d=pick([2,4,0]);for(let i=0;i<4;i++){notas.push(d);d=Math.max(0,Math.min(6,d+pick([-2,-1,1,2])))}notas.push(0);
  const st=notas.map(dd=>{const n=e[dd];let s=base(n.l,4);if(s<7)s+=7;return{step:s,sign:null}});
  return{txt:'Melodía con su armadura. Por la armadura y la nota final, ¿en qué tonalidad está?',fig:root.PENTA?PENTA.staff(FIRMA[k],st,{range:[5,17],aria:'Melodía'}):'',opts:['C','G','D','F'].map(x=>[KNOM(x),KNOM(x)]),ans:KNOM(k),why:`Armadura: ${firmaTxt(k)}, y termina en ${nm(KEY[k])}: ${KNOM(k)}.`}}
};

/* ======================= OÍDO ======================= */
const IVK=k=>O().IV[k];
const refOf=(k,dir)=>(O().REF_DEF[(dir==='desc'?'d':'a')+k]||'');
/* acordes «de guitarra»: posiciones abiertas (cuerdas en midi) */
const VOZ={C:[48,52,55,60,64],G:[43,47,50,55,59,67],D:[50,57,62,66],A:[45,52,57,61,64],E:[40,47,52,56,59,64],Am:[45,52,57,60,64],Em:[40,47,52,55,59,64],Dm:[50,57,62,65],F:[41,48,53,57,60,65],Cm:[48,55,60,63,67]};
function pesado(items,nuevo){if(nuevo!=null&&items.includes(nuevo)&&Math.random()<.35)return nuevo;return pick(items)}
const OIDOG={
 /* ¿cuál es más aguda? dist fija {a,b} o que baja a lo largo de la ronda (p.baja) */
 aguda(p,R){const sch=[6,6,5,5,4,4,3,3,3,2,2,2,2,2,2,2,2,2,2,2],d=p.baja?sch[Math.min(R.i,sch.length-1)]:ri(p.a||13,p.b||24),r=ri(p.baja?52:45,p.baja?66:52),up=Math.random()<.5,n2=up?r+d:r-d;
  return{txt:'Suenan dos notas. ¿Cuál es más aguda?',ev:O().mel([r,n2],.85),opts:[['1','La primera'],['2','La segunda']],ans:up?'2':'1',why:`La ${up?'segunda':'primera'} estaba ${d} semitono${d>1?'s':''} más aguda (${d} traste${d>1?'s':''}).`,alt:null}},
 /* ¿sube o baja? melodía de 3 notas */
 contorno(p){const f=pick(['sube','baja','subebaja','bajasube']),r=ri(50,62),a=ri(2,5),b=ri(2,5);
  const ns={sube:[r,r+a,r+a+b],baja:[r+a+b,r+b,r],subebaja:[r,r+a+b,r+b],bajasube:[r+a+b,r+b,r+a+b+ri(-1,1)]}[f];
  const L={sube:'Sube',baja:'Baja',subebaja:'Sube y baja',bajasube:'Baja y sube'};
  return{txt:'Suena una melodía de 3 notas. ¿Qué dibujo hace?',ev:O().mel(ns,.7),opts:Object.entries(L).map(([k,t])=>[k,t]),ans:f,why:`Era «${L[f].toLowerCase()}». Dibújala con la mano mientras suena: arriba cuando sube, abajo cuando baja.`,alt:k=>O().mel({sube:[r,r+a,r+a+b],baja:[r+a+b,r+b,r],subebaja:[r,r+a+b,r+b],bajasube:[r+a+b,r+b,r+a+b]}[k],.7)}},
 /* cantar la nota: lo marcas tú */
 cantar(p){const n=pick([45,47,48,50,52,53,55,57]);
  return{txt:'Escucha la nota y cántala (un «la» o un «mmm»). Después pulsa 🔊 para volver a oírla y compara: ¿coincidía?',ev:[{t:0,n:[n],d:2}],self:1,opts:[['ok','✓ Afinada'],['no','✗ No coincidía']],ans:'ok',why:'Si no coincide, cántala más despacio y deja que la nota «se pose». El micrófono para comprobarlo solo llegará en la Fase 7.'}},
 /* mayor, menor, 7… p.items, p.raiz 'fija'|'azar', p.modo 'ambos'|'bloque'|'arpegio', p.guitarra */
 acorde(p){const items=p.items||['M','m'],k=pesado(items,p.nuevo),r=p.raiz==='fija'?48:ri(45,57);
  const evOf=t=>{if(p.guitarra){const nm=pick(t==='M'?['C','G','D','A','E','F']:['Am','Em','Dm','Cm']);return{ev:[{t:0,n:VOZ[nm],d:2.2}],nm}}
   const s=O().ACO[t].s;if(p.modo==='bloque')return{ev:[O().blk(s.map(x=>r+x),0,2)]};if(p.modo==='arpegio')return{ev:O().mel(s.map(x=>r+x).concat([r+12]),.45,.9)};return{ev:O().chordEv(r,s)}};
  const e=evOf(k);
  return{txt:p.guitarra?'Suena un acorde de guitarra. ¿Es mayor o menor?':p.modo==='arpegio'?'Suena un acorde nota a nota (arpegiado). ¿De qué tipo es?':'Suena un acorde. ¿De qué tipo es?',ev:e.ev,opts:items.map(t=>[t,O().ACO[t].n,O().ACO[t].f.split(',')[0]]),ans:k,
   why:`Era ${e.nm?e.nm+' (':''}${O().ACO[k].n.toLowerCase()}${e.nm?')':''}: ${O().ACO[k].f}.`,alt:p.guitarra?null:x=>evOf(x).ev}},
 /* intervalos p.items (semitonos), p.dir 'asc'|'desc' */
 intervalo(p){const items=p.items||[12,7],k=pesado(items,p.nuevo),desc=p.dir==='desc',r=desc?ri(57,69):ri(45,57),n2=desc?r-k:r+k,ref=refOf(k,p.dir);
  return{txt:`Suenan dos notas, la segunda más ${desc?'grave':'aguda'}. ¿Qué intervalo es?`,ev:O().mel([r,n2],.85),opts:items.slice().sort((a,b)=>a-b).map(x=>[String(x),IVK(x),refOf(x,p.dir).split(':')[0]]),ans:String(k),
   why:`${O().nName(r)} → ${O().nName(n2)}: ${k} semitonos = ${IVK(k).toLowerCase()}.${ref?' Referencia: '+ref+'.':''}`,alt:x=>O().mel([r,desc?r-(+x):r+(+x)],.85)}},
 /* I-V o V-I */
 prog2(p){const key=pick([48,50,52,53,55,57]),f=pick(['I-V','V-I']),st=1.1,ev=x=>(x==='I-V'?[1,5]:[5,1]).map((d,i)=>O().blk(O().dchord(key,d),i*st,st*.95));
  return{txt:'Suenan dos acordes. ¿Es I → V (se queda en el aire) o V → I (vuelve a casa)?',ev:ev(f),opts:[['I-V','I → V','termina en tensión'],['V-I','V → I','termina en reposo']],ans:f,why:`Era ${f.replace('-',' → ')}: ${f==='V-I'?'el segundo acorde suena a final, a «casa»':'el segundo acorde se queda en el aire, pide seguir'}.`,alt:ev}},
 /* progresiones de 4 acordes p.items (en grados) */
 prog4(p){const items=p.items,k=pesado(items,p.nuevo),key=pick([48,50,52,53,55,57]),st=1.05,D={I:1,ii:2,iii:3,IV:4,V:5,vi:6},ev=x=>x.split('-').map((g,i)=>O().blk(O().dchord(key,D[g]),i*st,st*.95));
  return{txt:'Suenan cuatro acordes. ¿Qué progresión es?',ev:ev(k),opts:items.map(x=>[x,x.replace(/-/g,' – ')]),ans:k,why:`Era ${k.replace(/-/g,' – ')}: en ${O().NN[key%12]} mayor, ${k.split('-').map(g=>O().dName(key,D[g])).join(' – ')}. Fíjate en el bajo: el I suena a casa y el V pide volver.`,alt:ev}}
};

/* ejemplos que se pueden oír en la explicación: {t, tipo, …} */
function ejemplo(x){const o=O();if(!o)return[];
 if(x.tipo==='notas')return o.mel(x.n,x.paso||.8);
 if(x.tipo==='acorde'){const r=x.r||48,s=o.ACO[x.a].s;return x.modo==='arpegio'?o.mel(s.map(y=>r+y),.45,.9):o.chordEv(r,s)}
 if(x.tipo==='intervalo'){const r=x.r||(x.dir==='desc'?60:48);return o.mel([r,x.dir==='desc'?r-x.k:r+x.k],.85)}
 if(x.tipo==='prog'){const key=x.key||48,D={I:1,ii:2,iii:3,IV:4,V:5,vi:6};return x.g.split('-').map((g,i)=>o.blk(o.dchord(key,D[g]),i*1.05,1))}
 if(x.tipo==='guitarra')return[{t:0,n:VOZ[x.a],d:2.2}];
 return[]}
/* tabla de transporte (para el Curso 9, 3.3) */
function tablaTransporte(){const ks=['C','G','D','A','E','F'];return`<table class="ttab"><tr><th></th>${ROM.map(x=>`<th>${x}</th>`).join('')}</tr>${ks.map(k=>`<tr><th>${LET[KEY[k].l]}${ACC[KEY[k].a]}</th>${[1,2,3,4,5,6,7].map(d=>`<td>${gSym(k,d)}</td>`).join('')}</tr>`).join('')}</table>`}
function gen(p,R,tipo){const f=tipo==='oido'?OIDOG[p.gen]:tipo==='test'?TEST[p.gen]:(TEST[p.gen]||OIDOG[p.gen]);if(!f)throw new Error('Tipo de pregunta desconocido: '+p.gen);return f(p,R)}
root.QZ={TEST,gen,ejemplo,tablaTransporte,esOido:g=>g in OIDOG,tipos:Object.keys(TEST).concat(Object.keys(OIDOG)),_t:{escala,acordeN,gSym,KEY,lista,up,nm}};
})(window);
