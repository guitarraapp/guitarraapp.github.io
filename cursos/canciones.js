/* Cursos de guitarra · Fase 6 (v6.0.0)
   - Canciones: tu cancionero con la letra repartida en compases y los pulsos debajo; reproductor con metrónomo,
     rasgueo guía, cursor por pulso, transporte y cejuela. Se guardan en el almacén «canciones» de cursosDB.
   - Tipos de lección nuevos del Curso 4: «rasgueo» (patrón + progresión con metrónomo) y «cancion» (una canción tuya).
   Va detrás de app.js y usa sus funciones (idbPut, go, title, valorar, aplicarValor…). Sin librerías externas. */
'use strict';
let CANC={};
const EJ_CANC=[
 {id:'ej-tarde',titulo:'Tarde de domingo (ejemplo)',artista:'Inventada para practicar',ts:'4/4',bpm:72,patron:'pop',tono:'Do',cejuela:0,tr:0,ejemplo:true,
  texto:`## Estrofa
[C]Tar- / de de / do- / min- | [Am]go en / la / pla- / za |
[F]sue- / na u- / na gui- / ta- | [G]rra / le- / jos / ya |
## Estribillo
[C]Can- / ta / con- / mi- | [G]go / sin / pri- / sa |
[Am]to- / do / lo que / ten- | [F]go / ca- / be en / [G]ti |
## Final
[C]Tar- / de / de do- / min- | [C]go |`},
 {id:'ej-vals',titulo:'Vals del portal (ejemplo)',artista:'Inventada para practicar',ts:'3/4',bpm:96,patron:'vals',tono:'Sol',cejuela:0,tr:0,ejemplo:true,
  texto:`## Estrofa
[G]Por / el / por- | [G]tal / pa- / sa | [D]la / luz / de | [D]la / tar- / de |
[D]bai- / lan / las | [D]ho- / jas / del | [G]sauz / al / com- | [G]pás |
## Estribillo
[C]Vuel- / ve el / ve- | [G]ra- / no o- / tra | [D]vez / a / mi | [G]puer- / ta |
## Final
[D]u- / no / dos | [G]tres |`},
 {id:'ej-balada',titulo:'Luces del puerto (ejemplo)',artista:'Inventada para practicar',ts:'4/4',bpm:66,patron:'balada',tono:'Lam',cejuela:0,tr:0,ejemplo:true,
  texto:`## Estrofa
[Am]Lu- / ces / del / puer- | [Dm]to, / bar- / cos / que se |
[G]van, / na- / die / me es- | [C]pe- / ra / [E]ya |
## Estribillo
[F]Si / vuel- / vo / ma- | [G]ña- / na, / trae- / ré |
[Am]sal / del / mar / y | [E]lu- / ces / [Am]sin / fin |
## Final
[Am]Lu- / ces / del / puer- | [Am]to |`},
 {id:'ej-rumba',titulo:'Rumba de la plaza (ejemplo)',artista:'Inventada para practicar',ts:'4/4',bpm:92,patron:'rumba',tono:'Lam',cejuela:0,tr:0,ejemplo:true,f7:true,
  texto:`## Estrofa
[Am]Bai- / la / la / ni- | [G]ña / en / la / pla- | [F]za / del / ba- / rrio | [E]to- / do el / mun- / do |
[Am]da / pal- / mas / ya | [G]sue- / na / la gui- / ta- | [F]rra / y el / ca- / jón | [E]¡ay, / ay, / ay, / ay! |
## Estribillo
[Am]Rum- / ba, / rum- / ba | [G]de / la / ca- / lle | [F]rum- / ba / que / no | [E]se / va / a a- / ca- |
## Final
[Am]bar |`},
 {id:'ej-sevillana',titulo:'Sevillana de la feria (ejemplo)',artista:'Inventada para practicar',ts:'3/4',bpm:120,patron:'sevillanas',tono:'Mi',cejuela:0,tr:0,ejemplo:true,f7:true,
  texto:`## Salida
[E]O- / le / o- | [E]le | [Am]o- / le | [E]o- / le |
## Copla
[E]Por / la / ca- | [E]lle / de / la | [Am]fe- / ria / va | [Am]u- / na / no- |
[G]via / con / su | [C]man- / tón / de | [F]mil / co- / lo- | [E]res |
## Estribillo
[Am]A- / ma- / ne- | [G]ce / so- / bre el | [F]rí- / o / y la | [E]no- / che / se va |`},
 {id:'ej-bossa',titulo:'Bossa de la terraza (ejemplo)',artista:'Inventada para practicar',ts:'4/4',bpm:80,patron:'bossa',tono:'Do',cejuela:0,tr:0,ejemplo:true,f8:true,
  texto:`## A
[Dm7]Ca- / e la / tar- / de | [G7]so- / bre el / mar / | [Cmaj7]Tu / voz / y el / sol | [Cmaj7] |
[Dm7]Mi- / ro / pa- / sar | [G7]el / úl- / ti- / mo | [Cmaj7]bar- / co / de la / luz | [Cmaj7] |
## B
[Fmaj7]Si / no / vuel- / ves | [Fmaj7] | [Em7]yo / te es- / pe- / ro | [Am7]aquí |
[Dm7]bos- / sa / de la / tar- | [G7]de | [Cmaj7] | [Cmaj7] |`},
 {id:'ej-bolero',titulo:'Bolero de la luna (ejemplo)',artista:'Inventada para practicar',ts:'4/4',bpm:72,patron:'bolero7',tono:'Lam',cejuela:0,tr:0,ejemplo:true,f8:true,
  texto:`## Estrofa
[Am]Lu- / na / que / mi- | [Am]ras / mi / ven- / ta- | [Dm]na / ca- / lla- / da | [Dm] |
[E7]di- / le / que / la es- | [E7]pe- / ro / to- / da- | [Am]ví- / a / | [Am] |
## Estribillo
[A7]Lu- / na, / lu- / na | [Dm]llé- / va- / me / con- | [E7]ti- / go a / bus- / car- | [Am]la |`},
 {id:'ej-blues',titulo:'Blues del lunes (ejemplo)',artista:'Inventada para practicar',ts:'4/4',bpm:80,patron:'boogie',tono:'La',cejuela:0,tr:0,ejemplo:true,f8:true,
  texto:`## Blues de 12 compases en La
[A7]Me le- / van- / té el / lunes | [A7] | [A7]sin / ca- / fé / | [A7] |
[D7]Me le- / van- / té el / lunes | [D7] | [A7]y / sin / ca- / fé | [A7] |
[E7]El au- / to- / bús se / fue | [D7]y yo / a pie / | [A7]otra / vez | [E7] |`},
 {id:'ej-rock',titulo:'Carretera (ejemplo)',artista:'Inventada para practicar',ts:'4/4',bpm:110,patron:'powerCorch',tono:'La',cejuela:0,tr:0,ejemplo:true,f8:true,
  texto:`## Estrofa
[A5]Ca- / rre- / te- / ra | [A5]sin / fin | [D5]mo- / tor / en / mar- | [A5]cha |
[A5]ra- / dio / a / tope | [A5] | [E5]no / mi- / res / a- | [D5]trás |
## Estribillo
[D5]Ca- / rre- / te- / ra | [E5] | [A5]ca- / rre- / te- / ra | [A5] |`}
];
const nuevaCanc=o=>({id:uid('k'),titulo:'Canción nueva',artista:'',ts:'4/4',bpm:70,patron:'pop',tono:'',cejuela:0,tr:0,preparada:false,nota:'',texto:'## Estrofa\n[C]Pri- / me- / ra / lí- | [G]ne- / a / de / tu |\n[Am]can- / ción / en / cajas | [F]de / cua- / tro / pul- / sos |',creada:Date.now(),mod:Date.now(),...o});
const cancPut=o=>{o.mod=Date.now();CANC[o.id]=o;idbPut('canciones',o);bump()};
const cancList=()=>Object.values(CANC).sort((a,b)=>(a.ejemplo?1:0)-(b.ejemplo?1:0)||String(a.titulo).localeCompare(b.titulo,'es'));
const okCanc=o=>o&&typeof o.id==='string'&&typeof o.texto==='string'&&typeof o.titulo==='string';
const NOT=()=>A.notacion==='en'?'en':'es';
const nbDe=ts=>+String(ts||'4/4').split('/')[0];
/* acorde que hay que tocar (forma) y el que suena, con transporte (tr) y cejuela (cj) */
const formaDe=(a,tr,cj)=>RAS.transportar(a,(tr||0)-(cj||0),/b/.test(a.slice(1,2)));
async function cancLoad(){try{(await idbAll('canciones')).forEach(o=>{if(okCanc(o))CANC[o.id]=o})}catch(e){}
 if(!A.f6||!A.f7||!A.f8){EJ_CANC.filter(x=>!A.f6||(x.f7&&!A.f7)||(x.f8&&!A.f8)).forEach(x=>{if(!CANC[x.id]){const o={...nuevaCanc(x),...x};delete o.f7;delete o.f8;CANC[x.id]=o;idbPut('canciones',o)}});
  [...(!A.f6?['c04']:[]),...(!A.f7?['c05','c06']:[]),...(!A.f8?['c07','c08','c11']:[])].forEach(c=>{if(!A.activos.includes(c))A.activos.push(c)});A.f6=1;A.f7=1;A.f8=1;kvPut('ajustes',A)}}

/* ---------- lista (dentro de la pestaña Piezas) ---------- */
function vCanciones(m){title('Canciones','Piezas');const L=cancList(),np=L.filter(x=>x.preparada).length;
 m.innerHTML=`<div class="wrap"><p class="dim" style="margin-top:10px">Tu cancionero: la letra repartida en cajas de compás, con los pulsos debajo para saber en qué sílaba cambia el acorde. Las canciones van en las copias de seguridad. Las de «(ejemplo)» son inventadas, para practicar sin copiar letras de nadie.</p>
 <div class="row" style="margin:6px 0"><span class="tag">${L.length} canciones</span><span class="tag ${np?'':'g'}">${np} preparadas</span></div>
 ${L.map(o=>`<div class="card"><div class="row"><b class="sp">${esc(o.titulo)}</b>${o.preparada?'<span class="cprep">✓ preparada</span>':''}</div><div class="dim" style="margin-top:4px">${o.artista?esc(o.artista)+' · ':''}${o.ts} · ${o.bpm} bpm · ${esc(RAS.PAT[o.patron]?RAS.PAT[o.patron].n:o.patron)}${o.cejuela?' · cejuela en el '+o.cejuela:''}${o.tr?' · transportada '+(o.tr>0?'+':'')+o.tr:''}</div>
  <div class="row" style="margin-top:8px"><a class="btn pri" href="#tocar/${o.id}">▶ Tocar</a><a class="btn" href="#cancion/${o.id}">Editar</a></div></div>`).join('')}
 <div class="row" style="margin-top:6px"><button class="btn pri" id="knew">+ Canción nueva</button><button class="btn" id="kimp">Pegar de un cancionero</button></div>
 <details class="ex" style="margin-top:12px"><summary>Cómo se escribe una canción</summary>${AYUDA_CANC}</details></div>`;
 $('#knew').onclick=()=>{const o=nuevaCanc({});cancPut(o);go('cancion/'+o.id)};
 $('#kimp').onclick=()=>importarCanc()}
const AYUDA_CANC=`<p>Una línea de la canción por renglón. <b>|</b> separa los compases (cada caja). Dentro de un compás, <b>/</b> separa los pulsos: así la sílaba queda debajo del pulso en que se canta. Los acordes van entre corchetes justo donde cambian: <code>[C]Tar- / de de / [Am]do- / min- |</code>.</p>
<p>Un compás sin acorde sigue con el anterior. <code>%</code> repite el compás anterior. Una línea que empieza por <code>##</code> es una sección (Estrofa, Estribillo, Puente…). Si no pones <b>/</b>, la letra del compás se escribe seguida y el acorde (o los dos acordes, que se reparten el compás) va arriba.</p>
<p>Acordes en americano (C, Am, F#m, Bb7) o en español (Do, Lam, Fa#m, Sib7): la app los entiende y te los enseña como prefieras (Ajustes → Cifrado).</p>
<p>Si pegas una canción de un cancionero de internet (acordes en una línea y la letra debajo), usa «Pegar de un cancionero»: la app pone cada acorde entre corchetes encima de su sílaba y tú solo tienes que poner las <b>|</b> de los compases escuchando la canción.</p>`;
/* convierte el formato «acordes encima de la letra» en «[acorde]letra» (sin compases: los pone el usuario) */
function deCancionero(t){const ls=String(t||'').split(/\r?\n/),out=[];const esAc=l=>{const w=l.trim().split(/\s+/).filter(Boolean);return w.length>0&&w.every(x=>RAS.valido(x.replace(/[()]/g,''))||/^[|%x\d/-]+$/.test(x))};
 for(let i=0;i<ls.length;i++){const l=ls[i];if(!l.trim()){out.push('');continue}
  if(esAc(l)){const nx=ls[i+1];const pos=[];l.replace(/\S+/g,(w,k)=>{pos.push([k,w.replace(/[()]/g,'')]);return w});
   if(nx!=null&&nx.trim()&&!esAc(nx)){let s=nx;pos.slice().reverse().forEach(([k,w])=>{if(!RAS.valido(w))return;const kk=Math.min(k,s.length);s=s.slice(0,kk)+'['+w+']'+s.slice(kk)});out.push(s.trim());i++}
   else out.push(pos.filter(([,w])=>RAS.valido(w)).map(([,w])=>'['+w+']').join(' | ')+' |');continue}
  if(/^\s*\[?(estrofa|estribillo|coro|puente|intro|final|verso|pre|outro|interludio|solo)/i.test(l)&&l.trim().length<30){out.push('## '+l.replace(/[\[\]:]/g,'').trim());continue}
  out.push(l.trim())}
 return out.join('\n').replace(/\n{3,}/g,'\n\n')}
async function importarCanc(){show(`<h3>Pegar de un cancionero</h3><p class="dim">Pega la canción tal como la ves (acordes en una línea y la letra debajo). Solo se guarda en este aparato y en tus copias: es para tu uso personal.</p>
 <label class="lb">Título</label><input type="text" id="ki_t" style="width:100%"><label class="lb">Texto</label><textarea id="ki_x" style="min-height:220px;font-family:ui-monospace,monospace"></textarea>
 <div class="row" style="margin-top:10px"><button class="btn pri" id="ki_ok">Convertir y editar</button></div>`);
 $('#ki_ok').onclick=()=>{const t=$('#ki_x').value;if(!t.trim()){toast('Pega primero el texto');return}const o=nuevaCanc({titulo:$('#ki_t').value.trim()||'Canción pegada',texto:deCancionero(t)});cancPut(o);closeSh();go('cancion/'+o.id);toast('Ahora pon las | de los compases',3500)}}

/* ---------- editor ---------- */
function vCancion(m,id){const o=CANC[id];if(!o){m.innerHTML='<div class="wrap"><div class="card">Canción no encontrada.</div></div>';return}title(o.titulo,'Canción');
 const pats=Object.entries(RAS.PAT).filter(([,p])=>p.ts===o.ts||!o.ts);
 m.innerHTML=`<div class="wrap cncfrm">
 <div><label class="lb">Título</label><input type="text" id="k_t" value="${esc(o.titulo)}" style="width:100%" maxlength="80"></div>
 <div class="two2"><div><label class="lb">Artista o nota</label><input type="text" id="k_a" value="${esc(o.artista||'')}" style="width:100%" maxlength="80"></div><div><label class="lb">Tono (texto libre)</label><input type="text" id="k_to" value="${esc(o.tono||'')}" style="width:100%" maxlength="20"></div></div>
 <div class="three"><div><label class="lb">Compás</label><select id="k_ts">${['4/4','3/4','2/4','6/8'].map(x=>`<option ${x===o.ts?'selected':''}>${x}</option>`).join('')}</select></div>
  <div><label class="lb">Tempo (bpm)</label><input type="number" id="k_b" min="30" max="220" value="${o.bpm}"></div>
  <div><label class="lb">Cejuela</label><select id="k_cj">${[0,1,2,3,4,5,6,7].map(x=>`<option value="${x}" ${x===(o.cejuela||0)?'selected':''}>${x?'Traste '+x:'Sin cejuela'}</option>`).join('')}</select></div></div>
 <div><label class="lb">Rasgueo</label><select id="k_p" style="width:100%">${pats.map(([k,p])=>`<option value="${k}" ${k===o.patron?'selected':''}>${esc(p.n)}</option>`).join('')}</select></div>
 <div><label class="lb">Letra y acordes</label><textarea id="k_x" spellcheck="false">${esc(o.texto)}</textarea><div id="k_err" class="cncerr"></div></div>
 <div><b>Vista previa</b><div id="k_pre" class="cnc" style="margin-top:6px"></div></div>
 <div><label class="lb">Notas (dónde cuesta, qué falta)</label><textarea id="k_n" maxlength="2000">${esc(o.nota||'')}</textarea></div>
 <label class="chk"><input type="checkbox" id="k_pr" ${o.preparada?'checked':''}> Preparada: la toco entera, a tempo y sin pararme</label>
 <div class="row" style="margin:8px 0 20px"><a class="btn pri" href="#tocar/${o.id}">▶ Tocar</a><button class="btn" id="k_tr">Transportar el texto…</button><button class="btn dng" id="k_del">Borrar</button></div>
 <details class="ex"><summary>Cómo se escribe una canción</summary>${AYUDA_CANC}</details></div>`;
 const pre=()=>{const nb=nbDe($('#k_ts').value),c=RAS.leerCancion($('#k_x').value,nb);$('#k_err').innerHTML=c.errores.slice(0,4).map(esc).join('<br>');$('#k_pre').innerHTML=cancHTML(c,{nb,tr:0,cj:0,letra:true})};
 let tm;const sav=()=>{clearTimeout(tm);tm=setTimeout(()=>{Object.assign(o,{titulo:$('#k_t').value.trim().slice(0,80)||'Sin título',artista:$('#k_a').value.slice(0,80),tono:$('#k_to').value.slice(0,20),ts:$('#k_ts').value,bpm:Math.max(30,Math.min(220,+$('#k_b').value||70)),cejuela:+$('#k_cj').value,patron:$('#k_p').value,texto:$('#k_x').value.slice(0,20000),nota:$('#k_n').value.slice(0,2000),preparada:$('#k_pr').checked});if(o.ejemplo&&o.texto!==(EJ_CANC.find(x=>x.id===o.id)||{}).texto)o.ejemplo=false;cancPut(o);title(o.titulo,'Canción')},400)};
 $$('.cncfrm input,.cncfrm select,.cncfrm textarea').forEach(x=>x.addEventListener('input',()=>{sav();if(x.id==='k_x'||x.id==='k_ts')pre()}));
 $('#k_ts').addEventListener('change',()=>{const ts=$('#k_ts').value;const ok=Object.entries(RAS.PAT).filter(([,p])=>p.ts===ts);$('#k_p').innerHTML=ok.map(([k,p])=>`<option value="${k}">${esc(p.n)}</option>`).join('');sav()});
 $('#k_del').onclick=async()=>{const k=await dlg(`<h3>¿Borrar «${esc(o.titulo)}»?</h3><p class="dim" style="margin-top:6px">No se puede deshacer (salvo que la tengas en una copia).</p>`,[['n','Cancelar'],['s','Borrar',1]]);if(k==='s'){delete CANC[o.id];idbDel('canciones',o.id);bump();go('canciones')}};
 $('#k_tr').onclick=async()=>{const n=await pedirNumero('¿Cuántos semitonos? (positivo sube, negativo baja: escribe 0 para cancelar)',0);/* pedirNumero no admite negativos: se pregunta el sentido */
  if(!n)return;const k=await dlg(`<h3>Transportar ${n} semitono${n>1?'s':''}</h3>`,[['b','Bajar'],['s','Subir',1]]);if(!k)return;const v=k==='s'?n:-n;$('#k_x').value=RAS.transportarTexto($('#k_x').value,v,v<0);sav();pre();toast('Texto transportado')};
 pre()}

/* ---------- dibujo de una canción en cajas, por secciones y líneas ---------- */
function cancHTML(c,o){const nb=o.nb||4,not=o.not||NOT();let h='',i=0;
 c.secciones.forEach((S,si)=>{const bars=c.compases.map((b,k)=>[b,k]).filter(([b])=>b.sec===si);if(!bars.length)return;if(S.nombre)h+=`<div class="csec">${esc(S.nombre)}</div>`;
  const porLinea={};bars.forEach(([b,k])=>{(porLinea[b.linea]=porLinea[b.linea]||[]).push([b,k])});
  Object.values(porLinea).forEach(ln=>{h+=`<div class="clin">${ln.map(([b,k])=>{const bb={...b,a:(b.a||[]).map(x=>Array.isArray(x)?[formaDe(x[0],o.tr,o.cj),x[1]]:formaDe(x,o.tr,o.cj))};if(b.sigue)bb.a=[];return RAS.cajaHTML(bb,k,{nb,not,letra:o.letra!==false})}).join('')}</div>`})});
 return h||'<p class="dim">Escribe la letra con los acordes y aparecerá aquí.</p>'}
const formasDe=(c,tr,cj)=>RAS.acordesDe(c.compases).map(a=>formaDe(a,tr,cj)).filter((x,i,v)=>v.indexOf(x)===i);
function diagramas(lista){return`<div class="cformas">${lista.map(a=>{RAS.forma(a);return`<div class="chd">${DIAG.CH[RAS.canon(a)]||DIAG.CH[a]?DIAG.chord(DIAG.CH[RAS.canon(a)]?RAS.canon(a):a).replace(/(class="chn"[^>]*>)[^<]*/,'$1'+esc(RAS.mostrar(a,NOT()))):`<b>${esc(RAS.mostrar(a,NOT()))}</b>`}</div>`}).join('')}</div>`}

/* ---------- reproductor ---------- */
let TK=null;
function vTocar(m,id){const o=CANC[id];if(!o){m.innerHTML='<div class="wrap"><div class="card">Canción no encontrada.</div></div>';return}title(o.titulo,o.artista||'Canción');
 TK={o,bpm:o.bpm,tr:o.tr||0,cj:o.cejuela||0,patron:o.patron,metro:A.kMetro!==false,guia:A.kGuia!==false,letra:A.kLetra!==false,fs:A.kFs||1};
 const nb=nbDe(o.ts),c=RAS.leerCancion(o.texto,nb);TK.c=c;TK.nb=nb;
 const pats=Object.entries(RAS.PAT).filter(([,p])=>p.ts===o.ts);
 m.innerHTML=`<div class="wrap">
 <div class="ctools"><div class="tempo mini"><button data-k="b-" aria-label="Más lento">−5</button><span id="kbpm">${TK.bpm}<small>bpm</small></span><button data-k="b+" aria-label="Más rápido">+5</button></div>
  <div class="tempo mini"><button data-k="t-" aria-label="Bajar medio tono">♭</button><span id="ktr">${TK.tr?(TK.tr>0?'+':'')+TK.tr:'0'}<small>tono</small></span><button data-k="t+" aria-label="Subir medio tono">♯</button></div>
  <select id="kcj" aria-label="Cejuela">${[0,1,2,3,4,5,6,7].map(x=>`<option value="${x}" ${x===TK.cj?'selected':''}>${x?'Cejuela '+x:'Sin cejuela'}</option>`).join('')}</select></div>
 <details class="ex kmas"><summary>Rasgueo, sonido y letra</summary>
  <div class="ctools"><select id="kp" aria-label="Rasgueo" style="width:100%">${pats.map(([k,p])=>`<option value="${k}" ${k===TK.patron?'selected':''}>${esc(p.n)}</option>`).join('')}</select></div>
  <div class="ctools"><label class="chk"><input type="checkbox" id="kme" ${TK.metro?'checked':''}> Metrónomo</label><label class="chk"><input type="checkbox" id="kgu" ${TK.guia?'checked':''}> La app rasguea</label><label class="chk"><input type="checkbox" id="kle" ${TK.letra?'checked':''}> Letra</label><span class="sp"></span><button class="chip" data-k="f-" aria-label="Letra más pequeña">A−</button><button class="chip" data-k="f+" aria-label="Letra más grande">A+</button></div>
  <div class="rfig" id="kline"></div></details>
 <div id="kinfo" class="dim"></div>
 <div id="kfor"></div>
 <div id="kbody" class="cnc" style="--cfs:${TK.fs}rem"></div>
 <div class="row" style="margin:16px 0 8px"><label class="chk"><input type="checkbox" id="kprep" ${o.preparada?'checked':''}> Preparada</label><span class="sp"></span><a class="btn s" href="#cancion/${o.id}">Editar</a></div>
 <div style="height:70px"></div></div>
 <div class="kbar" id="kbar"><button class="btn pri big" id="kplay">▶ Tocar</button></div>`;
 tkDraw();
 m.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k;if(TK.run)tkStop();
  if(k==='b-')TK.bpm=Math.max(30,TK.bpm-5);if(k==='b+')TK.bpm=Math.min(220,TK.bpm+5);if(k==='t-')TK.tr=Math.max(-11,TK.tr-1);if(k==='t+')TK.tr=Math.min(11,TK.tr+1);
  if(k==='f-')TK.fs=Math.max(.8,+(TK.fs-.1).toFixed(1));if(k==='f+')TK.fs=Math.min(1.8,+(TK.fs+.1).toFixed(1));
  if(k==='f-'||k==='f+'){A.kFs=TK.fs;savA()}if(k==='t-'||k==='t+'){o.tr=TK.tr;cancPut(o)}tkDraw()});
 $('#kp').onchange=()=>{TK.patron=$('#kp').value;tkDraw()};$('#kcj').onchange=()=>{TK.cj=+$('#kcj').value;o.cejuela=TK.cj;cancPut(o);tkDraw()};
 $('#kme').onchange=()=>{TK.metro=A.kMetro=$('#kme').checked;savA()};$('#kgu').onchange=()=>{TK.guia=A.kGuia=$('#kgu').checked;savA()};$('#kle').onchange=()=>{TK.letra=A.kLetra=$('#kle').checked;savA();tkDraw()};
 $('#kprep').onchange=()=>{o.preparada=$('#kprep').checked;cancPut(o);toast(o.preparada?'✓ Marcada como preparada':'Quitada de preparadas')};
 $('#kplay').onclick=()=>TK.run?tkStop():tkPlay()}
function tkDraw(){if(!TK)return;const{o,c,nb}=TK;$('#kbpm').innerHTML=`${TK.bpm}<small>bpm</small>`;$('#ktr').innerHTML=(TK.tr?(TK.tr>0?'+':'')+TK.tr:'0')+'<small>tono</small>';
 const suena=RAS.acordesDe(c.compases).map(a=>RAS.transportar(a,TK.tr));
 $('#kinfo').innerHTML=`${c.compases.length} compases de ${o.ts}${TK.cj?` · con cejuela en el traste ${TK.cj}: tocas las formas de abajo y suena ${suena.slice(0,4).map(x=>RAS.mostrar(x,NOT())).join(', ')}${suena.length>4?'…':''}`:''}${c.errores.length?` · <span class="cncerr">${c.errores.length} aviso${c.errores.length>1?'s':''}: revisa el texto en Editar</span>`:''}`;
 $('#kline').innerHTML=RAS.lineaSVG(TK.patron,{ts:o.ts});
 $('#kfor').innerHTML=diagramas(formasDe(c,TK.tr,TK.cj));
 const b=$('#kbody');b.style.setProperty('--cfs',TK.fs+'rem');b.classList.toggle('sinletra',!TK.letra);b.innerHTML=cancHTML(c,{nb,tr:TK.tr,cj:TK.cj,letra:TK.letra})}
async function tkPlay(){if(!TK||!TK.c.compases.length){toast('La canción no tiene compases');return}stopAll(true);const ac=SND.actx();try{await ac.resume()}catch(e){}
 if(!SND.buf){toast('Cargando sonidos…',1200);await SND.load()}await RAS.cargar();
 const{c}=TK,comp=c.compases.map(b=>({a:(b.a||[]).length?b.a.map(x=>Array.isArray(x)?[RAS.transportar(x[0],TK.tr),x[1]]:RAS.transportar(x,TK.tr)):[]}));
 // un compás sin acorde reconocido (o inicial vacío) suena sin rasgueo
 const body=$('#kbody'),line=$('#kline svg');let last=-1;
 TK.run=RAS.reproducir({compases:comp,bpm:TK.bpm,patron:TK.patron,ts:TK.o.ts,metro:TK.metro,guia:TK.guia,entrada:1,final:true,
  onEv:e=>{if(e.entrada){$('#kplay').textContent='■ Parar · entrada '+(e.beat+1);return}$('#kplay').textContent='■ Parar · compás '+(e.bar+1)+' de '+comp.length;RAS.marcarLinea(line,e.slot);
   if(e.step===0){const el=RAS.marcar(body,e.bar,e.beat);if(el&&e.bar!==last){last=e.bar;const r=el.getBoundingClientRect(),mn=$('#main'),mr=mn.getBoundingClientRect();if(r.top<mr.top+60||r.bottom>mr.bottom-110)mn.scrollTo({top:mn.scrollTop+r.top-mr.top-mr.height*.3,behavior:'smooth'})}}},
  onFin:nat=>{TK&&(TK.run=null);RUN=null;wlOff();RAS.marcar(body,null);RAS.marcarLinea(line,-1);const b=$('#kplay');if(b)b.textContent='▶ Tocar';if(nat)SND.fin()}});
 RUN={stop:()=>tkStop()};wlOn();$('#kplay').textContent='■ Parar'}
function tkStop(){if(TK&&TK.run){const r=TK.run;TK.run=null;r.stop()}RUN=null}
document.addEventListener('keydown',e=>{if(ROUTE!=='tocar'||OVK)return;const tg=(e.target.tagName||'').toLowerCase();if(['input','select','textarea'].includes(tg))return;
 if(e.repeat)return;if(K_DER.includes(e.key)||K_IZQ.includes(e.key)){e.preventDefault();TK&&TK.run?tkStop():tkPlay()}});

/* ======================================================================
   TIPO «rasgueo»: patrón de rasgueo sobre una progresión, con metrónomo y la app rasgueando contigo
   p = {bpm, patron, acordes:[un acorde por compás], compases (total), ts}; c = limpias | pasos (cada paso sobreescribe p)
   Un paso con «cancion:true» usa una canción tuya (la que elijas) con el patrón del paso.
   ====================================================================== */
function rgCfg(){const{L}=LS,p={...L.p,...curOver()},pat=RAS.patronDe(p.patron),ts=p.ts||pat.ts||'4/4',nb=nbDe(ts);let bars,can=null;
 if(p.cancion||L.tipo==='cancion'){can=CANC[stOf(L.id).kc]||null;if(!can||nbDe(can.ts)!==nb)can=cancList().find(x=>nbDe(x.ts)===nb&&x.id===(stOf(L.id).kc))||null;
  if(can){const c=RAS.leerCancion(can.texto,nb);bars=c.compases.map(b=>({a:(b.a||[]).length?b.a:[],slots:b.slots,texto:b.texto,sigue:b.sigue}))}else bars=[]}
 else{const ac=p.acordes||['Em'],n=p.compases||ac.length;bars=Array.from({length:n},(_,i)=>{const x=ac[i%ac.length];return{a:Array.isArray(x)?x:[x]}})}
 return{p,pat,ts,nb,bars,can,patron:p.cancion||L.tipo==='cancion'?(p.patron||(can&&can.patron)||'negras'):p.patron}}
function rgSetup(){const cf=rgCfg(),{L}=LS,box=$(L.tipo==='cancion'?'#cnl':'#rasv');if(!box)return;
 const elegir=(L.tipo==='cancion'||cf.p.cancion)?`<label class="lb">Canción</label><select id="rgk" style="width:100%"><option value="">Elige una canción…</option>${cancList().filter(x=>nbDe(x.ts)===cf.nb).map(x=>`<option value="${x.id}" ${cf.can&&cf.can.id===x.id?'selected':''}>${esc(x.titulo)}${x.preparada?' ✓':''}</option>`).join('')}</select><div class="row" style="margin:6px 0"><a class="btn s" href="#canciones">🎵 Mis canciones</a>${cf.can?`<a class="btn s" href="#tocar/${cf.can.id}">Abrir en el reproductor</a>`:''}</div>`:'';
 const uni=[...new Set(cf.bars.flatMap(b=>(b.a||[]).map(x=>Array.isArray(x)?x[0]:x)))].filter(Boolean);
 box.innerHTML=`${elegir}<div class="beats" id="beats">${Array.from({length:cf.nb},(_,i)=>`<div class="beat${i===0?' acc':''}">${i+1}</div>`).join('')}</div><div class="bigc"><b id="cnum">&nbsp;</b><small id="cinfo">${cf.bars.length} compases de ${cf.ts}</small></div>
  <div class="rfig" id="rgl">${RAS.lineaSVG(cf.patron,{ts:cf.ts})}</div><div class="rleys">${RAS.leyenda(cf.patron)}</div>
  ${uni.length&&uni.length<=8?diagramas(uni):''}
  <div id="rgc" class="${cf.can?'cnc':''}">${cf.can?cancHTML(RAS.leerCancion(cf.can.texto,cf.nb),{nb:cf.nb,tr:0,cj:0}):RAS.cajasHTML(cf.bars.slice(0,16),{nb:cf.nb,not:NOT()})+(cf.bars.length>16?`<div class="dim">… y así hasta ${cf.bars.length} compases.</div>`:'')}</div>
  <label class="chk" style="margin-top:8px"><input type="checkbox" id="rgg" ${A.rgGuia!==false?'checked':''}> La app toca conmigo (quítalo cuando ya te salga: solo el metrónomo)</label>`;
 const s=$('#rgk');if(s)s.onchange=()=>{const st={...stOf(L.id),kc:s.value||null};setSt(L.id,st);const k=CANC[s.value];if(k&&L.tipo==='cancion')LS.bpm=Math.max(tgtBpm(),k.bpm);rgSetup()};
 $('#rgg').onchange=()=>{A.rgGuia=$('#rgg').checked;savA()};
 if(L.tipo==='cancion'&&cf.can&&LS.bpm===tgtBpm()&&cf.can.bpm>LS.bpm)LS.bpm=cf.can.bpm;
 lbar(false);showSt()}
async function rgStart(){stopAll(true);const cf=rgCfg(),{L}=LS;if(!cf.bars.length){toast('Elige primero una canción (o crea una en Mis canciones)',3200);return}
 const ac=SND.actx();try{await ac.resume()}catch(e){}if(!SND.buf){toast('Cargando sonidos…',1200);await SND.load()}await RAS.cargar();
 const rl=$('#rgl svg'),rc=$('#rgc');let t0=null;
 const comp=cf.bars.map(b=>({a:b.a&&b.a.length?b.a:[]}));
 const R=RAS.reproducir({compases:comp,bpm:LS.bpm,patron:cf.patron,ts:cf.ts,metro:true,guia:A.rgGuia!==false,entrada:1,final:true,
  onEv:e=>{if(e.step===0){$$('#beats .beat').forEach((b,i)=>b.classList.toggle('on',i===e.beat));$('#cnum').textContent=e.entrada?'Entrada':String(e.beat+1)}
   if(e.entrada){$('#cinfo').textContent='Compás de entrada';return}if(t0===null)t0=e.t;
   $('#cinfo').textContent=`Compás ${e.bar+1} de ${comp.length}`;RAS.marcarLinea(rl,e.slot);if(e.step===0){const el=RAS.marcar(rc,e.bar,e.beat);if(el&&cf.can){const r=el.getBoundingClientRect();if(r.bottom>innerHeight-120||r.top<80)el.scrollIntoView({block:'center',behavior:'smooth'})}}},
  onFin:async nat=>{RUN=null;wlOff();$$('#beats .beat').forEach(b=>b.classList.remove('on'));RAS.marcarLinea(rl,-1);RAS.marcar(rc,null);$('#cnum').textContent='\u00a0';lbar(false);
   if(nat)SND.fin();if(t0===null){rgSetup();return}
   const v=await valorar(nat?`Has llegado al final a ${LS.bpm} bpm.`:'Un intento solo puede ser limpio si llega hasta el final. ¿Lo cuento como fallo?',!nat);
   if(v&&v!=='nada'&&cf.can)intentoCanc(cf.can,v);
   await aplicarValor(v);if(ROUTE==='lec'&&LS&&LS.L===L&&!sup(L.id))rgSetup()}});
 /* parar a mano = intento no terminado (onFin lo valora); parar al salir de la pantalla = en silencio */
 RUN={stop:q=>{wlOff();R.stop(!!q,false)}};
 wlOn();lbar(true)}
function intentoCanc(o,v){o.intentos=(o.intentos||0)+1;if(v==='limpio')o.limpias=(o.limpias||0)+1;o.ultima=Date.now();cancPut(o)}

/* ======================================================================
   TIPO «cancion»: modo «limpias» (una canción tuya entera, n veces limpias) o «repertorio» (n canciones preparadas)
   ====================================================================== */
function cnSetup(){const{L}=LS,c=L.c;if(c.modo!=='repertorio')return rgSetup();
 const L2=cancList(),np=L2.filter(x=>x.preparada&&!x.ejemplo).length,npe=L2.filter(x=>x.preparada).length;
 $('#cnl').innerHTML=`<p>Marca como <b>preparada</b> cada canción que ya tocas entera, a tempo y sin pararte (en el reproductor o al editarla). Cuentan también las de ejemplo, pero lo suyo es que sean tuyas.</p>
  <ul class="stp">${L2.map(x=>`<li class="${x.preparada?'ok':''}"><b>${x.preparada?'✓':'·'}</b><a href="#tocar/${x.id}">${esc(x.titulo)}</a>${x.limpias?` <span class="dim">· ${x.limpias} limpia${x.limpias>1?'s':''}</span>`:''}</li>`).join('')}</ul>
  <div class="card"><b>${npe} de ${c.n}</b> canciones preparadas${np<npe?` (${npe-np} de ejemplo)`:''}.${dots(Math.min(npe,c.n),c.n)}</div>
  <div class="row"><a class="btn" href="#canciones">🎵 Mis canciones</a><button class="btn" id="cnnew">+ Canción nueva</button></div>`;
 $('#cnnew').onclick=()=>{const o=nuevaCanc({});cancPut(o);go('cancion/'+o.id)};
 $('#lbar').innerHTML=`<button class="btn pri play" id="cnchk">Comprobar mi repertorio</button>`;$('#cnchk').onclick=()=>{const n=cancList().filter(x=>x.preparada).length;if(n>=c.n){intento(L,{res:'limpio',val:n});passed(`Tienes ${n} canciones preparadas: ya puedes acompañar un rato largo sin repetir.`)}else toast(`Llevas ${n} de ${c.n}. Prepara ${c.n-n} más.`,3000)};showSt()}

/* ---------- enganches con app.js ---------- */
{const _ts=tipoSetup;tipoSetup=function(){const{L}=LS;if(L.tipo==='rasgueo')return rgSetup();if(L.tipo==='cancion')return cnSetup();return _ts()}}
{const _sl=startLesson;startLesson=function(){if(LS&&(LS.L.tipo==='rasgueo'||LS.L.tipo==='cancion')){if(LS.e==='lock')return;if(LS.L.c.modo==='repertorio'){$('#cnchk')&&$('#cnchk').click();return}return rgStart()}return _sl()}}
{const _ss=showSt;showSt=function(){_ss();if(LS&&LS.L.tipo==='cancion'&&LS.L.c.modo==='repertorio'){const b=$('#stbox');if(b)b.innerHTML=''}}}
