/* Cursos de guitarra · app principal (Fase 1).
   Datos solo en IndexedDB propia «cursosDB». No abre ni toca las bases de datos de otras apps. */
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const APP='cursos',VER='6.3.0';
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* ---------- catálogo de cursos (el contenido vive en cursos/*.json) ---------- */
const CAT=[
 {id:'c01',num:1,titulo:'Técnica de guitarra clásica',file:'cursos/c01-tecnica.json'},
 {id:'c02',num:2,titulo:'Ritmo y tempo: tocar con metrónomo',file:'cursos/c02-ritmo.json'},
 {id:'c03',num:3,titulo:'Cómo estudiar una pieza (con Romance)',file:'cursos/c03-pieza.json'},
 {id:'c04',num:4,titulo:'Acompañar canciones',file:'cursos/c04-acompanar.json'},
 {id:'c05',num:5,titulo:'Fingerstyle',file:'cursos/c05-fingerstyle.json'},
 {id:'c06',num:6,titulo:'Rumba y flamenco',file:'cursos/c06-flamenco.json'},
 {id:'c07',num:7,titulo:'Bossa nova y bolero',file:'cursos/c07-bossa-bolero.json'},
 {id:'c08',num:8,titulo:'Rock clásico en eléctrica (módulo del blues)',file:'cursos/c08-rock.json'},
 {id:'c09',num:9,titulo:'Armonía práctica',file:'cursos/c09-armonia.json'},
 {id:'c10',num:10,titulo:'Oído musical',file:'cursos/c10-oido.json'},
 {id:'c11',num:11,titulo:'Blues en guitarra eléctrica',file:'cursos/c11-blues.json'}
];
const CC={};
async function curso(id){if(CC[id])return CC[id];const m=CAT.find(c=>c.id===id);if(!m||!m.file)return null;
 try{const j=await fetch(m.file).then(r=>r.json());CC[id]=j;return j}catch(e){return null}}

/* ---------- datos (IndexedDB) ---------- */
let db;const STORES=['kv','progreso','intentos','ideas','sesiones','obras','pdfs','edimgs','canciones'];
/* Si otra ventana de Cursos (por ejemplo, la app instalada con una versión anterior) tiene la base abierta,
   la apertura queda «bloqueada» hasta que esa ventana se cierre: se avisa en pantalla en vez de quedarse en blanco.
   Y esta versión cierra su conexión cuando otra más nueva la necesita (onversionchange), para no bloquearla. */
let DBEST='abriendo';
const idbOpen=()=>new Promise((ok,ko)=>{if(!window.indexedDB)return ko(new Error('Este navegador no permite guardar datos (IndexedDB).'));let r;try{r=indexedDB.open('cursosDB',5)}catch(e){return ko(e)}
 r.onupgradeneeded=()=>STORES.forEach(n=>r.result.objectStoreNames.contains(n)||r.result.createObjectStore(n,{keyPath:'id'}));
 r.onblocked=()=>{DBEST='bloqueada';dbAviso()};
 r.onsuccess=()=>{db=r.result;DBEST='ok';dbAviso();db.onversionchange=()=>{try{db.close()}catch(e){}DBEST='cerrada';dbAviso()};ok()};r.onerror=()=>ko(r.error)});
function dbAviso(){let b=document.getElementById('dbav');const msg={bloqueada:'⚠️ Cursos no puede abrir tus datos porque hay <b>otra ventana de Cursos abierta</b> (seguramente la app instalada con una versión anterior). Ciérrala del todo (también desde «apps recientes») y esta pantalla seguirá sola.',
 error:'⚠️ Cursos no ha podido abrir sus datos en este navegador: '+esc(DBERR||'')+'. Lo que hagas ahora no se guardará.',cerrada:'Se ha abierto una versión más nueva de Cursos en otra ventana. Recarga esta para seguir.'}[DBEST];
 if(!msg){if(b)b.remove();return}if(!b){b=document.createElement('div');b.id='dbav';b.className='dbav';document.body.prepend(b)}b.innerHTML=msg+' <button class="btn s" data-recargar="1">Recargar</button>'}
document.addEventListener('click',e=>{if(e.target.closest('[data-recargar]'))location.reload()});
let DBERR='';const sinDb=()=>!db||DBEST!=='ok';
const idbAll=n=>new Promise(ok=>{try{const q=db.transaction(n).objectStore(n).getAll();q.onsuccess=()=>ok(q.result||[]);q.onerror=()=>ok([])}catch(e){ok([])}});
const idbPut=(n,o)=>{try{db&&db.transaction(n,'readwrite').objectStore(n).put(JSON.parse(JSON.stringify(o)))}catch(e){}};
const idbDel=(n,id)=>{try{db&&db.transaction(n,'readwrite').objectStore(n).delete(id)}catch(e){}};
/* archivos (PDF e imágenes): se guardan como bytes (ArrayBuffer), no como Blob. Algunos navegadores
   (por ejemplo, Brave en ciertos modos) no dejan guardar Blob en IndexedDB. Se leen los dos formatos. */
const aBytes=async b=>({buf:await b.arrayBuffer(),type:b.type||'application/octet-stream',size:b.size});
const deBytes=r=>!r?null:r.buf?new Blob([r.buf],{type:r.type||'application/octet-stream'}):r.blob||null;
const errTxt=e=>{const n=e&&(e.name||'')||'',m=e&&(e.message||'')||String(e||'');return n==='QuotaExceededError'?'No queda espacio para la app en este aparato.':(n?n+': ':'')+(m||'error desconocido')};
/* escribe registros en uno o varios almacenes en UNA transacción; si falla, rechaza con el error real */
const idbPutMany=(stores,items)=>new Promise((ok,ko)=>{if(sinDb())return ko(new Error(DBEST==='bloqueada'?'hay otra ventana de Cursos abierta que bloquea los datos: ciérrala y vuelve a intentarlo':'la base de datos de Cursos no está abierta; recarga la app'));let t;try{t=db.transaction(stores,'readwrite');items.forEach(([n,o])=>t.objectStore(n).put(o))}catch(e){return ko(e)}t.oncomplete=()=>ok();t.onerror=()=>ko(t.error);t.onabort=()=>ko(t.error||new Error('Transacción cancelada'))});
/* partituras guardadas en este aparato: claves «p:id» (almacén pdfs) e «i:id» (almacén edimgs).
   Sirve para saber, sin abrir nada, si a una pieza le falta su partitura (por ejemplo, tras restaurar en otro aparato). */
let ARCH=new Set();
const idbKeys=n=>new Promise(ok=>{try{const q=db.transaction(n).objectStore(n).getAllKeys();q.onsuccess=()=>ok(q.result||[]);q.onerror=()=>ok([])}catch(e){ok([])}});
const idbGet=(n,id)=>new Promise(ok=>{try{const q=db.transaction(n).objectStore(n).get(id);q.onsuccess=()=>ok(q.result||null);q.onerror=()=>ok(null)}catch(e){ok(null)}});
async function archCargar(){ARCH=new Set([...(await idbKeys('pdfs')).map(k=>'p:'+k),...(await idbKeys('edimgs')).map(k=>'i:'+k)])}
const archEd=o=>o&&o.ed?[...(o.ed.pdfs||[]).map(x=>'p:'+x),...(o.ed.imgs||[]).map(x=>'i:'+x)]:[];
const archDe=o=>o?[...(o.pdf?['p:'+o.pdf]:[]),...archEd(o)]:[];
const edOk=o=>!!(o&&o.ed&&archEd(o).every(k=>ARCH.has(k)));
const pdfOk=o=>!!(o&&o.pdf&&ARCH.has('p:'+o.pdf));
const partFalta=o=>!!(o&&((o.ed&&!edOk(o))||(o.pdf&&!pdfOk(o))));
const ab2b64=buf=>{const u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
const b642ab=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer};
const idbClear=n=>new Promise(ok=>{try{const t=db.transaction(n,'readwrite');t.objectStore(n).clear();t.oncomplete=()=>ok();t.onerror=()=>ok()}catch(e){ok()}});
const DEF={minG:60,minT:30,activos:['c01','c02','c03','c09','c10'],sM:'clic',vM:.8,sR:'taco_agudo',vR:.9,tapSnd:true,cal:0,margen:'normal',theme:'auto',bkM:1,bkC:1,notacion:'es'};
let A={...DEF},PROG={},INT=[],IDEAS=[],PIEZAS={},BK={t:0,n:0},SES=null,SESS=[],OBRAS={};
const kvPut=(id,v)=>idbPut('kv',{id,v});
const savA=()=>{kvPut('ajustes',A);applySnd()};
const bump=()=>{BK.n=(BK.n||0)+1;kvPut('bk',BK)};
function applySnd(){SND.sM=A.sM;SND.vM=A.vM;SND.sR=A.sR;SND.vR=A.vR}
const applyTheme=()=>{A.theme==='auto'?document.documentElement.removeAttribute('data-theme'):document.documentElement.dataset.theme=A.theme};

/* ---------- utilidades de interfaz ---------- */
function toast(t,ms=2600){const e=$('#toast');e.textContent=t;e.style.display=t?'block':'none';if(!t){clearTimeout(toast.t);return}clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',ms)}
let OVK=null;   // teclas mientras hay una superposición abierta
function ov(html,keys){$('#ovb').innerHTML=html;$('#ov').hidden=false;OVK=keys||null}
function ovClose(){$('#ov').hidden=true;$('#ovb').innerHTML='';OVK=null}
function dlg(html,btns){return new Promise(ok=>{const pri=(btns.find(b=>b[2])||btns[btns.length-1])[0];
 ov(html+`<div class="end">${btns.map(([k,t,p])=>`<button class="btn${p?' pri':''}" data-dk="${k}">${t}</button>`).join('')}</div>`,{Escape:()=>{ovClose();ok(null)},limpio:()=>{ovClose();ok(pri)}});
 $('#ovb').onclick=e=>{const k=e.target.closest('[data-dk]');if(k){ovClose();ok(k.dataset.dk)}}})}
const fmt=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const fecha=t=>new Date(t).toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'});

/* ---------- estado de las lecciones ---------- */
const sup=id=>PROG[id]&&PROG[id].estado==='superada';
/* 5.2: todas las lecciones están abiertas. 'cur' = la recomendada (la primera sin superar); 'libre' = las demás. */
function estados(C){const rec=C.lecciones.find(L=>!sup(L.id));return C.lecciones.map(L=>({L,e:sup(L.id)?'ok':rec&&L.id===rec.id?'cur':'libre'}))}
const actual=C=>C.lecciones.find(L=>!sup(L.id));
const stOf=id=>(PROG[id]&&PROG[id].st)||{};
function setSt(id,st){const p=PROG[id]||{id};p.st=st;PROG[id]=p;idbPut('progreso',p);bump()}
function superar(L,extra){const p=PROG[L.id]||{id:L.id};p.estado='superada';p.fecha=Date.now();Object.assign(p,extra||{});PROG[L.id]=p;idbPut('progreso',p);bump()}
function intento(L,o){const r={id:uid('t'),lec:L.id,fecha:Date.now(),...o};INT.push(r);idbPut('intentos',r);bump();
 if(INT.length>6000){const old=INT.splice(0,INT.length-5000);old.forEach(x=>idbDel('intentos',x.id))}}

/* ======================================================================
   NAVEGACIÓN
   ====================================================================== */
let ROUTE='',RUN=null;
function go(h){if(location.hash==='#'+h)render();else location.hash=h}
let LISTO=false;
async function render(){if(!LISTO)return;const h=location.hash.slice(1)||'hoy',[r,arg]=h.split('/');
 stopAll(true);ovClose();ROUTE=r;QR=null;PS=null;if(r!=='fichas')FX=null;try{window.OIDO&&OIDO.stopAll()}catch(e){}try{window.RAS&&RAS.parar()}catch(e){}if(r!=='tocar')TK=null;const m=$('#main');m.scrollTop=0;
 const top=['hoy','cursos','piezas','progreso','mas'].includes(r);if(r!=='ver'&&VIS){vMet(false);VIS=null;wlOff()}$('#hback').hidden=top;$('#tabs').hidden=r==='lec'||r==='ver'||r==='tocar';$('#lbar').hidden=r!=='lec';$('#hsub').textContent='';
 $$('#tabs a').forEach(a=>a.classList.toggle('sel',a.dataset.tab===(top?r:r==='curso'||r==='apuntes'||r==='tema'||r==='glosario'||r==='fichas'?'cursos':r==='obra'||r==='ver'||r==='edlista'||r==='canciones'||r==='cancion'||r==='tocar'?'piezas':'mas')));
 document.title='Cursos de guitarra';
 try{
  if(r==='hoy')await vHoy(m);
  else if(r==='cursos')vCursos(m);
  else if(r==='progreso')vProgreso(m);
  else if(r==='piezas')vPiezas(m);
  else if(r==='obra')vObra(m,arg);
  else if(r==='ver')await vVer(m,arg,h.split('/')[2]);
  else if(r==='edlista')await vEdLista(m);
  else if(r==='canciones')vCanciones(m);
  else if(r==='cancion')vCancion(m,arg);
  else if(r==='tocar')vTocar(m,arg);
  else if(r==='curso')await vCurso(m,arg);
  else if(r==='lec')await vLec(m,arg);
  else if(r==='apuntes')await vApuntes(m,arg);
  else if(r==='tema')await vTema(m,arg,h.split('/')[2]);
  else if(r==='glosario')await vGlosario(m,arg);
  else if(r==='fichas')await vFichas(m,arg,h.split('/')[2]);
  else if(r==='mas')vMas(m);
  else if(r==='ajustes')vAjustes(m);
  else if(r==='pedal')vPedal(m);
  else if(r==='ideas')vIdeas(m);
  else if(r==='copia')vCopia(m);
  else{location.hash='hoy'}
 }catch(e){m.innerHTML=`<div class="wrap"><div class="card">No se ha podido mostrar esta pantalla. ${esc(e.message)}</div></div>`}}
const title=(t,s)=>{$('#ht').textContent=t;$('#hsub').textContent=s||''};
/* «←» siempre sube un nivel (lección → su curso → Cursos), nunca depende del historial del navegador:
   así no se queda dando vueltas entre lecciones ni sale de la app. */
function padre(){const h=location.hash.slice(1)||'hoy',[r,a,b]=h.split('/');
 if(r==='lec'){const bl=SES&&SES.run&&bloqueAct();if(bl&&bl.lec===a)return'hoy';return'curso/'+(a||'').split('-')[0]}
 if(r==='curso')return'cursos';if(r==='apuntes'||r==='tema')return'curso/'+a;
 if(r==='glosario')return a?'curso/'+a:'mas';if(r==='fichas'){const bl=SES&&SES.run&&bloqueAct();if(bl&&bl.ruta)return'hoy';return a?'curso/'+a:'mas'}
 if(r==='obra'||r==='edlista'||r==='canciones')return'piezas';if(r==='cancion'||r==='tocar')return'canciones';if(r==='ver')return'obra/'+a;
 if(['ajustes','pedal','ideas','copia'].includes(r))return'mas';return'hoy'}
$('#hback').onclick=()=>go(padre());
addEventListener('hashchange',render);

/* ======================================================================
   HOY: sesión del día preparada con tu tiempo (Fase 2)
   El temporizador guarda la HORA DE FIN de cada bloque, no un contador: si sales de la app
   y vuelves, el tiempo que ves es el real.
   ====================================================================== */
const hoyISO=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const diasEntre=(a,b)=>Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5);
const lecById=id=>{const C=CC[id.split('-')[0]];return C&&C.lecciones.find(x=>x.id===id)};
const lastTry=id=>{let t=0;for(const x of INT)if(x.lec===id&&x.fecha>t)t=x.fecha;return t};
function savSes(){kvPut('ses',SES)}
/* reglas de reparto, en este orden: calentamiento, transversales (Curso 2), lecciones nuevas, repaso en espiral, pieza */
function plan(modo,min){const B=[],add=(o)=>B.push({id:uid('b'),estado:'pend',...o});let rest=min;
 const take=m=>{m=Math.min(m,rest);rest-=m;return m};
 const conC=CAT.filter(c=>A.activos.includes(c.id)&&CC[c.id]).map(c=>CC[c.id]);
 const supL=[];conC.forEach(C=>C.lecciones.forEach(L=>{if(PROG[L.id]&&PROG[L.id].estado==='superada')supL.push(L)}));
 const ultima=SESS.map(s=>s.id).sort().pop(),pausa=ultima&&diasEntre(ultima,hoyISO())>=3;
 if(modo==='g'){
  const c1=CC.c01&&A.activos.includes('c01')?CC.c01:null,ar=c1&&c1.lecciones.find(x=>x.id==='c01-2.2'),cal=ar&&sup(ar.id)?ar:c1&&actual(c1);
  add({tipo:'calent',titulo:cal?'Calentar: '+cal.num+' '+cal.titulo:'Afinar y calentar',sub:'Afina con el Afinador y calienta despacio'+(cal?' con la rutina del Curso 1.':'.'),lec:cal?cal.id:null,min:take(min>=30?5:3)});
  if(pausa&&supL.length){const L=supL.slice().sort((a,b)=>(PROG[b.id].fecha||0)-(PROG[a.id].fecha||0))[0];add({tipo:'repaso',titulo:'Retomar: '+L.num+' '+L.titulo,sub:'Llevas unos días sin practicar: repasa lo último que superaste.',lec:L.id,min:take(5)})}
  const c2=CC.c02&&A.activos.includes('c02')?actual(CC.c02):null;
  if(c2)add({tipo:'lec',titulo:'Curso 2 · '+c2.num+' '+c2.titulo,sub:c2.criterio,lec:c2.id,min:take(min>=45?10:5)});
  conC.filter(C=>!['c02','c09','c10'].includes(C.id)).map(C=>[C,C.lecciones.reduce((a,L)=>Math.max(a,lastTry(L.id)),0)]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]).filter(C=>{const L=actual(C);return L&&!B.some(b=>b.lec===L.id)}).slice(0,min>=60?3:2).forEach(C=>{const L=actual(C);if(L&&rest>=5&&!B.some(b=>b.lec===L.id))add({tipo:'lec',titulo:'Curso '+C.num+' · '+L.num+' '+L.titulo,sub:L.criterio,lec:L.id,min:take(min>=60?8:10)})});
  {const o=CC.c10&&A.activos.includes('c10')?actual(CC.c10):null;if(o&&rest>=10&&min>=45)add({tipo:'lec',titulo:'Oído · '+o.num+' '+o.titulo,sub:o.criterio,lec:o.id,min:take(5)});
   const a9=CC.c09&&A.activos.includes('c09')?actual(CC.c09):null;if(a9&&a9.guitarra&&rest>=10)add({tipo:'lec',titulo:'Armonía con la guitarra · '+a9.num+' '+a9.titulo,sub:a9.criterio,lec:a9.id,min:take(a9.min||10)})}
  if(['c04','c05','c06'].some(c=>CC[c]&&A.activos.includes(c))&&rest>=5&&Object.keys(CANC).length){const ks=cancList(),k=ks.filter(x=>!x.preparada).sort((a,b)=>(a.ultima||0)-(b.ultima||0))[0]||ks.sort((a,b)=>(a.ultima||0)-(b.ultima||0))[0];if(k)add({tipo:'cancion',titulo:'Canción: '+k.titulo,sub:k.preparada?'Una de tu repertorio, para no perderla.':'Tócala con el reproductor; cuando salga entera sin pararte, márcala como preparada.',ruta:'tocar/'+k.id,min:take(5)})}
  const rep=supL.filter(L=>!B.some(b=>b.lec===L.id)&&L.tipo!=='tarea'&&!(L.tipo==='pieza'&&['secDef','rojos','digit'].includes(L.c.modo))).sort((a,b)=>lastTry(a.id)-lastTry(b.id)||(PROG[a.id].fecha||0)-(PROG[b.id].fecha||0))[0];
  if(rep&&rest>=5)add({tipo:'repaso',titulo:'Repaso: '+rep.num+' '+rep.titulo,sub:'Una lección ya superada que hace tiempo que no tocas.',lec:rep.id,min:take(5)});
  if(rest>=5&&A.activos.includes('c03')){const pz=PIEZAS.romance||{},t=pz.tempoMetodo||pz.tempoReal;const ob=OBRAS.romance,rj=ob&&ob.rojos.length?' Empieza por los compases rojos ('+ob.rojos.map(r=>r.c).sort((a,b)=>a-b).join(', ')+')':' Empieza por los compases que más te cuestan';add({tipo:'pieza',titulo:'Pieza: Romance',sub:(t?`Con metrónomo a ${t} bpm.`:'')+rj+'; después, la pieza seguida.',bpm:t||50,obra:'romance',min:take(rest)})}
  else if(rest>0&&B.length)B[B.length-1].min+=rest;
 }else{
  /* sin guitarra: oído, armonía, ritmo con el botón o el pedal, un repaso y la pieza de memoria */
  const cur=id=>CC[id]&&A.activos.includes(id)?actual(CC[id]):null,rondaQ=L=>L&&(L.tipo==='test'||L.tipo==='oido'),hecho=new Set();
  const repDe=ids=>supL.filter(L=>ids.includes(L.id.split('-')[0])&&rondaQ(L)&&!hecho.has(L.id)&&!B.some(b=>b.lec===L.id)).sort((x,y)=>lastTry(x.id)-lastTry(y.id))[0];
  const curso2=[['c10','Oído',5],['c09','Armonía',10]];
  curso2.forEach(([id,nom,mm])=>{if(rest<3)return;const L=cur(id);
   if(L&&!L.guitarra)add({tipo:'lec',titulo:nom+' · '+L.num+' '+L.titulo,sub:L.criterio,lec:L.id,min:take(Math.min(mm,rest))});
   else if(L){const r=repDe([id]);if(r)add({tipo:'repaso',titulo:'Repaso de '+nom.toLowerCase()+': '+r.num+' '+r.titulo,sub:`La lección actual (${L.num}) se hace con la guitarra: queda para la sesión con guitarra.`,lec:r.id,min:take(Math.min(mm,rest))})}});
  const c2=cur('c02'),rit=c2&&c2.tipo==='ritmo'?c2:supL.filter(L=>L.tipo==='ritmo').sort((a,b)=>lastTry(a.id)-lastTry(b.id))[0];
  if(rit&&rest>=5)add({tipo:rit===c2?'lec':'repaso',titulo:(rit===c2?'Ritmo: ':'Repaso de ritmo: ')+rit.num+' '+rit.titulo,sub:'Sin guitarra: tocando el botón grande o el pedal (con auriculares).',lec:rit.id,min:take(5)});
  const rp=repDe(['c09','c10']);if(rp&&rest>=5)add({tipo:'repaso',titulo:'Repaso: '+rp.num+' '+rp.titulo,sub:'Una ronda de algo ya superado que hace tiempo que no practicas.',lec:rp.id,min:take(5)});
  if(rest>=5&&A.activos.includes('c03')){const m3=CC.c03&&CC.c03.lecciones.find(x=>x.id==='c03-4.3'),ab=m3&&estados(CC.c03).find(x=>x.L.id===m3.id).e!=='lock';
   add(ab?{tipo:'mental',titulo:'Romance de memoria: '+m3.num+' '+m3.titulo,sub:'Recórrela mentalmente viendo los dedos, con la partitura cerrada.',lec:m3.id,min:take(5)}:{tipo:'mental',titulo:'Repaso mental de Romance',sub:'Mira la partitura y cántala por dentro contando los pulsos («1-si-llo»), sin la guitarra.',min:take(5)})}
  if(rest>=5&&['c09','c10'].some(x=>A.activos.includes(x)))add({tipo:'fichas',titulo:'Fichas de repaso',sub:'Teoría de tus cursos en preguntas y respuestas: primero las que tocan repasar.',ruta:'fichas',min:take(5)});
  if(rest>=5){const L=cur('c10')||cur('c09');if(L&&!L.guitarra&&rondaQ(L))add({tipo:'lec',titulo:'Otra ronda: '+L.num+' '+L.titulo,sub:'Con lo que queda de tiempo, otra ronda de la lección actual.',lec:L.id,min:take(rest)})}
  if(rest>=5){const id=['c09','c10','c02'].find(x=>A.activos.includes(x));if(id)add({tipo:'apuntes',titulo:'Apuntes del Curso '+CAT.find(c=>c.id===id).num,sub:'Lee las próximas lecciones con calma.',curso:id,min:take(rest)})}
  if(rest>0&&B.length)B[B.length-1].min+=rest;
 }
 return{fecha:hoyISO(),modo,min,bloques:B,run:null}}
function sesHoy(){if(!SES||SES.fecha!==hoyISO()){SES=plan(SES&&SES.fecha===hoyISO()?SES.modo:'g',A.minG);savSes()}return SES}
const bloqueAct=()=>SES&&SES.run?SES.bloques[SES.run.i]:null;
const restMs=()=>{const r=SES&&SES.run;if(!r)return 0;return r.pausa!=null?r.pausa:Math.max(0,r.endAt-Date.now())};
function sesStart(i){const b=SES.bloques[i];if(!b)return;SES.run={i,endAt:Date.now()+b.min*6e4,beep:false,t0:Date.now()};savSes();wlOn();tick()}
function sesPausa(){const r=SES.run;if(!r)return;if(r.pausa!=null){r.endAt=Date.now()+r.pausa;r.pausa=null}else r.pausa=Math.max(0,r.endAt-Date.now());savSes();tick()}
/* bloque hecho: se guarda en el registro del día lo que de verdad se ha practicado */
/* cierra el bloque en marcha y pasa al siguiente. Si no ha pasado ni un minuto de práctica, queda como saltado
   (no cuenta, y se puede recuperar desde Hoy). Desde una lección, «Siguiente» te lleva al bloque siguiente. */
function sesHecho(saltar){const r=SES.run,b=bloqueAct();if(!b)return;const ms=Math.max(0,b.min*6e4-restMs()),usado=Math.round(ms/6e4);
 const vacio=!saltar&&ms<6e4;b.estado=saltar||vacio?'saltado':'hecho';if(b.estado==='hecho'&&usado>0)regSes(b,usado);
 const nx=SES.bloques.findIndex(x=>x.estado==='pend');SES.run=null;savSes();
 if(nx>=0){sesStart(nx);const n=SES.bloques[nx];toast((vacio?'Sin tiempo practicado: queda como saltado. ':'')+'Siguiente: '+n.titulo,3200);
  if(ROUTE!=='hoy'){if(n.lec)go('lec/'+n.lec);else if(n.ruta)go(n.ruta);else if(n.curso)go('apuntes/'+n.curso);else go('hoy')}else render();return}
 wlOff();const alguno=SES.bloques.some(x=>x.estado==='hecho');toast(alguno?'🎉 Sesión de hoy terminada':'No has completado ningún bloque: puedes recuperarlos en Hoy',3500);if(ROUTE==='hoy')render();else go('hoy')}
function regSes(b,min){const id=SES.fecha;let s=SESS.find(x=>x.id===id);if(!s){s={id,min:0,bloques:[]};SESS.push(s)}s.min+=min;s.bloques.push({t:b.titulo,tipo:b.tipo,min,modo:SES.modo});idbPut('sesiones',s);bump()}
/* reloj de la sesión: pita una vez al acabar el bloque, también si estás dentro de una lección */
let TICK=null;function tick(){clearInterval(TICK);if(!SES||!SES.run){$$('.sesbar').forEach(x=>x.remove());return}
 const f=()=>{if(!SES||!SES.run){clearInterval(TICK);return}const ms=restMs(),b=bloqueAct();
  if(ms<=0&&!SES.run.beep&&SES.run.pausa==null){SES.run.beep=true;savSes();if(!RUN)SND.fin();toast('⏰ Tiempo del bloque cumplido: «'+b.titulo+'»',4000)}
  $$('[data-sesclock]').forEach(x=>x.textContent=ms>0?fmt(ms/1000):'0:00 ✓');
  const sb=$('.sesbar');if(['lec','fichas','apuntes','tema'].includes(ROUTE)&&!sb)sesBar();};
 f();TICK=setInterval(f,500)}
function sesBar(){if(!['lec','fichas','apuntes','tema'].includes(ROUTE)||!SES||!SES.run)return;const b=bloqueAct(),n=SES.bloques.length;const d=document.createElement('div');d.className='sesbar';
 d.innerHTML=`<span>Sesión · ${SES.run.i+1}/${n} · <b data-sesclock>${fmt(restMs()/1000)}</b>${SES.run.pausa!=null?' (en pausa)':''}</span><button class="btn s" data-ses="hoy">Ver sesión</button><button class="btn s pri" data-ses="hecho">✓ Siguiente</button>`;
 $('#main').prepend(d)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ses]');if(!b)return;const a=b.dataset.ses,i=+b.dataset.i;
 if(a==='hoy')go('hoy');else if(a==='hecho')sesHecho(false);else if(a==='saltar')sesHecho(true);else if(a==='pausa'){sesPausa();render()}
 else if(a==='start'){const nx=SES.bloques.findIndex(x=>x.estado==='pend');if(nx>=0){sesStart(nx);render()}}
 else if(a==='go'){const x=SES.bloques[i];if(x&&!SES.run){x.estado='pend';sesStart(i);render()}}
 else if(a==='recuperar'){SES.bloques.forEach(x=>{if(x.estado==='saltado')x.estado='pend'});savSes();render()}
 else if(a==='reabrir'){SES.bloques.forEach(x=>x.estado='pend');savSes();render()}
 else if(a==='abrir'){const x=SES.bloques[i]||bloqueAct();if(x.lec)go('lec/'+x.lec);else if(x.ruta)go(x.ruta);else if(x.curso)go('apuntes/'+x.curso)}
 else if(a==='up'||a==='down'){const B=SES.bloques,j=a==='up'?i-1:i+1;if(j<0||j>=B.length||SES.run&&(SES.run.i===i||SES.run.i===j))return;[B[i],B[j]]=[B[j],B[i]];savSes();render()}
 else if(a==='skip'){const x=SES.bloques[i];if(x&&!(SES.run&&SES.run.i===i)){x.estado=x.estado==='saltado'?'pend':'saltado';savSes();render()}}
 else if(a==='modo'){if(SES.run&&!confirm('Hay un bloque en marcha. ¿Rehacer la sesión?'))return;SES=plan(b.dataset.m,b.dataset.m==='g'?A.minG:A.minT);savSes();tick();render()}
 else if(a==='min'){if(SES.run&&!confirm('Hay un bloque en marcha. ¿Rehacer la sesión?'))return;SES=plan(SES.modo,+b.dataset.m);savSes();tick();render()}
 else if(a==='rehacer'){if(SES.run&&!confirm('Hay un bloque en marcha. ¿Rehacer la sesión?'))return;SES=plan(SES.modo,SES.min);savSes();tick();render()}});
const ICO={cancion:'🎵',fichas:'🃏',calent:'🔥',lec:'▶',repaso:'↺',pieza:'🎼',lectura:'📖',mental:'🧠',apuntes:'📄'};
async function vHoy(m){title('Hoy');const S=sesHoy(),r=S.run,tot=S.bloques.filter(b=>b.estado!=='saltado').reduce((a,b)=>a+b.min,0);
 const hecho=SESS.find(x=>x.id===S.fecha),def=S.modo==='g'?A.minG:A.minT;
 const opts=[...new Set([15,20,30,45,60,90,def])].sort((a,b)=>a-b);
 let h=`<div class="wrap"><div id="bkw"></div>
 <div class="row" style="margin-top:10px"><div class="seg"><button data-ses="modo" data-m="g" class="${S.modo==='g'?'sel':''}">🎸 Con guitarra</button><button data-ses="modo" data-m="t" class="${S.modo==='t'?'sel':''}">📱 Sin guitarra</button></div></div>
 <div class="row" style="margin-top:8px"><span class="dim">Hoy:</span>${opts.map(x=>`<button class="tog${S.min===x?' sel':''}" data-ses="min" data-m="${x}">${x} min</button>`).join('')}</div>
 <p class="dim" style="margin-top:8px">${S.bloques.length} bloques · ${tot} min${hecho?` · hoy llevas ${hecho.min} min practicados`:''}. Puedes saltar o cambiar el orden de los bloques; lo que no hagas no cuenta como fallo.</p>`;
 if(r){const b=bloqueAct();h+=`<div class="card now"><div class="dim">Ahora · bloque ${r.i+1} de ${S.bloques.length}</div><h3 style="margin:4px 0">${ICO[b.tipo]||''} ${esc(b.titulo)}</h3><p class="dim">${esc(b.sub||'')}</p>
  <div class="bigc"><b data-sesclock>${fmt(restMs()/1000)}</b><small>${r.pausa!=null?'En pausa':'de '+b.min+' min'}</small></div>
  <div class="tools">${b.lec||b.curso||b.ruta?`<button class="btn pri" data-ses="abrir">${b.lec?'Abrir la lección':b.ruta==='fichas'?'Abrir las fichas':b.ruta?'Abrir la canción':'Abrir los apuntes'}</button>`:''}${b.tipo==='pieza'?(tienePart(OBRAS[b.obra])?`<a class="btn pri" href="#ver/${b.obra}">📄 Partitura con metrónomo</a>`:`<a class="btn" href="#obra/${b.obra}">Cargar la partitura</a><a class="btn" href="../metronomo/?bpm=${b.bpm}&ts=3/4">Metrónomo a ${b.bpm} bpm ↗</a>`):''}<button class="btn" data-ses="pausa">${r.pausa!=null?'▶ Seguir':'⏸ Pausa'}</button><button class="btn" data-ses="saltar">Saltar</button><button class="btn pri" data-ses="hecho">✓ Hecho, siguiente</button></div></div>`}
 h+=S.bloques.map((b,i)=>`<div class="blq ${b.estado}${r&&r.i===i?' act':''}"><span class="ico">${b.estado==='hecho'?'✓':ICO[b.tipo]||'·'}</span><div class="sp"><b>${esc(b.titulo)}</b><div class="dim">${b.min} min${b.estado==='saltado'?' · saltado':''}</div></div>
  ${!r?`<button class="ic" data-ses="go" data-i="${i}" aria-label="Empezar este bloque" title="Empezar este bloque">▶</button>`:''}${b.estado==='pend'&&!(r&&r.i===i)?`<button class="ic" data-ses="up" data-i="${i}" aria-label="Subir">↑</button><button class="ic" data-ses="down" data-i="${i}" aria-label="Bajar">↓</button>`:''}${b.estado!=='hecho'&&!(r&&r.i===i)?`<button class="btn s" data-ses="skip" data-i="${i}">${b.estado==='saltado'?'Recuperar':'Saltar'}</button>`:''}</div>`).join('');
 const pend=S.bloques.some(b=>b.estado==='pend');
 const nSal=S.bloques.filter(b=>b.estado==='saltado').length,alguno=S.bloques.some(b=>b.estado==='hecho');
 if(!r)h+=pend?`<button class="btn pri big" style="margin-top:14px" data-ses="start">▶ Empezar ${S.bloques.some(b=>b.estado!=='pend')?'el siguiente bloque':'la sesión'}</button>`
  :`<div class="card" style="margin-top:14px">${alguno?`🎉 Sesión de hoy terminada.${hecho?' Has practicado '+hecho.min+' min.':''}`:'No has completado ningún bloque de esta sesión.'}
   <div class="row" style="margin-top:10px">${nSal?`<button class="btn pri" data-ses="recuperar">↺ Recuperar ${nSal===1?'el bloque saltado':'los '+nSal+' bloques saltados'}</button>`:''}<button class="btn" data-ses="reabrir">Hacer otra vez toda la sesión</button></div></div>`;
 h+=`<div class="row" style="margin-top:10px"><button class="lnk" data-ses="rehacer">Rehacer el plan de hoy</button></div></div>`;
 m.innerHTML=h;bkBanner();tick()}

/* ---------- Progreso ---------- */
function vProgreso(m){title('Progreso');const hoy=hoyISO(),dias=[];for(let i=13;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);dias.push(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'))}
 const minDe=id=>(SESS.find(s=>s.id===id)||{}).min||0,ins=new Set(INT.map(x=>{const d=new Date(x.fecha);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}));
 const activo=id=>minDe(id)>0||ins.has(id);let racha=0;{const d=new Date(),k=()=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');if(!activo(k()))d.setDate(d.getDate()-1);while(activo(k())&&racha<3650){racha++;d.setDate(d.getDate()-1)}}
 const sem=dias.slice(-7).reduce((a,d)=>a+minDe(d),0),d30=(()=>{let n=0;for(let i=0;i<30;i++){const d=new Date();d.setDate(d.getDate()-i);const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');if(activo(k))n++}return n})();
 const mx=Math.max(30,...dias.map(minDe));
 const dn=['D','L','M','X','J','V','S'];
 let h=`<div class="wrap"><div class="kpi"><div><b>${sem}</b>min esta semana</div><div><b>${d30}</b>días con práctica (30 días)</div><div><b>${racha}</b>días seguidos</div></div>
 <h3>Minutos por día (últimas 2 semanas)</h3><div class="chart">${dias.map(d=>{const v=minDe(d),dt=new Date(d+'T12:00');return`<div class="col${d===hoy?' hoy':''}" title="${d}: ${v} min"><span class="v">${v||''}</span><i style="height:${Math.round(100*v/mx)}%"></i><span class="d">${dn[dt.getDay()]}</span></div>`}).join('')}</div>
 <p class="dim">Cuentan los bloques de la sesión de Hoy marcados como hechos. Los días con intentos en lecciones también suman para la racha.</p>`;
 h+='<h3>Cursos</h3>';CAT.filter(c=>CC[c.id]).forEach(c=>{const C=CC[c.id],n=C.lecciones.filter(x=>sup(x.id)).length,L=actual(C);
  h+=`<div class="card tap" data-go="curso/${c.id}"><div class="row"><span class="tag">Curso ${c.num}</span><b>${esc(C.corto)}</b><span class="sp"></span><span class="dim">${n}/${C.lecciones.length}</span></div><div class="bar"><i style="width:${100*n/C.lecciones.length}%"></i></div>
  <div class="dim" style="margin-top:6px">${C.niveles.map(N=>{const ls=C.lecciones.filter(x=>x.nivel===N.n),k=ls.filter(x=>sup(x.id)).length;return`Nivel ${N.n}: ${k===ls.length?'✓':k+'/'+ls.length}`}).join(' · ')}</div>${L?`<div style="margin-top:6px">Ahora: <b>${esc(L.num)} ${esc(L.titulo)}</b></div>`:''}</div>`});
 h+=`<h3>Tus piezas</h3>`+Object.values(OBRAS).map(o=>{const pz=PIEZAS[o.id]||{};return`<div class="card tap" data-go="obra/${o.id}"><b>${esc(o.nombre)}</b><div class="dim" style="margin-top:4px">${pz.tempoReal?`Tempo real ${pz.tempoReal} bpm${pz.tempoMetodo?` · subido a ${pz.tempoMetodo} bpm`:''}`:'Sin tempo real (Curso 2, lección 5.1)'} · ${pl(o.secciones.length,'sección','secciones')}${o.secciones.some(x=>x.tempo)?' ('+o.secciones.map(x=>x.nombre+' '+(x.tempo||'–')).join(', ')+')':''} · ${pl(o.rojos.length,'compás rojo','compases rojos')}</div></div>`}).join('');
 const c41=stOf('c02-4.1').best;if(c41){const ps=(lecById('c02-4.1')||{c:{pasos:[]}}).c.pasos;h+=`<h3>Minuto de cambios (mejor marca)</h3><div class="card">${ps.map((p,i)=>`${esc(p.t)}: <b>${c41[i]||0}</b>`).join(' · ')}</div>`}
 const ult=INT.slice(-12).reverse();h+=`<h3>Últimos intentos</h3>${ult.length?ult.map(x=>{const L=lecById(x.lec);return`<div class="lrow"><span>${new Date(x.fecha).toLocaleDateString('es-ES',{day:'numeric',month:'short'})}</span><span class="sp">${L?esc(L.num+' '+L.titulo):esc(x.lec)}</span><span class="dim">${x.bpm?x.bpm+' bpm':''}${x.val!=null?' · '+x.val+(x.res==='crono'?' cambios':' %'):''}</span><b style="color:${x.res==='limpio'?'var(--ok)':x.res==='fallo'?'var(--dg)':'var(--tx)'}">${x.res==='limpio'?'✓':x.res==='fallo'?'✗':'·'}</b></div>`}).join(''):'<p class="dim">Aún no hay intentos.</p>'}</div>`;
 m.innerHTML=h}

/* ---------- Cursos ---------- */
function vCursos(m){title('Cursos');
 const con=CAT.filter(c=>c.file),sin=CAT.filter(c=>!c.file);
 const card=c=>{const C=CC[c.id];if(!C)return`<div class="card"><b>Curso ${c.num}. ${esc(c.titulo)}</b><div class="dim">Cargando…</div></div>`;const n=C.lecciones.filter(x=>sup(x.id)).length,t=C.lecciones.length,L=actual(C),act=A.activos.includes(c.id);
  return`<div class="card"><div class="row tap" data-go="curso/${c.id}"><span class="tag">Curso ${c.num}</span><b class="sp">${esc(c.titulo)}</b><span class="dim">${n}/${t}</span></div><div class="bar"><i style="width:${100*n/t}%"></i></div>
   <div class="row" style="margin-top:8px">${L?`<button class="btn pri s" data-go="lec/${L.id}">▶ ${n?'Seguir':'Empezar'}: ${esc(L.num)} ${esc(L.titulo)}</button>`:'<span class="dim sp">✓ Curso completado</span>'}<button class="btn s" data-go="curso/${c.id}">Ver lecciones</button>
   <button class="btn s ${act?'on':''}" data-plan="${c.id}" title="Que entre en la sesión de Hoy">${act?'✓ En el plan de Hoy':'＋ Al plan de Hoy'}</button></div></div>`};
 m.innerHTML=`<div class="wrap"><p class="dim" style="margin-top:10px">Entra en el curso y la lección que quieras. El orden recomendado está marcado (▶), pero no es obligatorio. «En el plan de Hoy» solo decide qué cursos entran en la sesión automática.</p>${con.map(card).join('')}${sin.length?'<h2>Más adelante</h2>':''}${sin.map(c=>`<div class="card"><div class="row"><span class="tag g">Curso ${c.num}</span><b>${esc(c.titulo)}</b></div><div class="dim" style="margin-top:6px">Se añadirá en una fase próxima.</div></div>`).join('')}</div>`;
 $$('[data-plan]').forEach(b=>b.onclick=e=>{e.stopPropagation();const id=b.dataset.plan;A.activos=A.activos.includes(id)?A.activos.filter(x=>x!==id):[...A.activos,id];savA();if(SES&&!SES.run&&!SES.bloques.some(x=>x.estado!=='pend')){SES=plan(SES.modo,SES.min);savSes()}vCursos(m)});
 con.forEach(async c=>{if(!CC[c.id]){await curso(c.id);if(ROUTE==='cursos')vCursos(m)}})}
async function vCurso(m,id){const C=await curso(id);if(!C){m.innerHTML='<div class="wrap"><div class="card">Este curso aún no tiene contenido.</div></div>';return}
 title('Curso '+C.num,C.corto);const E=estados(C),n=E.filter(x=>x.e==='ok').length;
 let html=`<div class="wrap"><h2>${esc(C.titulo)}</h2><p>${esc(C.objetivo)}</p><p class="dim" style="margin-top:6px"><b>Requisitos:</b> ${esc(C.requisitos)}</p><p class="dim" style="margin-top:4px">${esc(C.rutina)}</p>
  <div class="bar"><i style="width:${100*n/C.lecciones.length}%"></i></div><div class="dim" style="margin-top:4px">${n} de ${C.lecciones.length} lecciones superadas</div>
  <details class="ex"><summary>Cómo funciona el curso</summary>${C.comoSeUsa.map(p=>`<p>${esc(p)}</p>`).join('')}</details>
  <div class="row"><button class="btn" data-go="apuntes/${C.id}">🖨 Apuntes del curso en PDF</button>${C.glosario?`<button class="btn" data-go="glosario/${C.id}">📚 Glosario</button><button class="btn" data-go="fichas/${C.id}">🃏 Fichas de repaso</button>`:''}</div>`;
 C.niveles.forEach(N=>{html+=`<div class="lv"><h3>Nivel ${N.n}<span class="dim" style="font-weight:500">${esc(N.titulo)}</span></h3>${N.tema&&N.tema.length?`<button class="ll tema" data-go="tema/${C.id}/${N.n}"><span class="st">📖</span><span class="nm">Tema del nivel: ${esc(N.titulo)}<div class="mn">Lectura${N.fichas&&N.fichas.length?' y fichas de repaso':''}</div></span></button>`:''}`;
  E.filter(x=>x.L.nivel===N.n).forEach(({L,e})=>{html+=`<button class="ll ${e}" data-go="lec/${L.id}"><span class="st">${e==='ok'?'✓':e==='cur'?'▶':'·'}</span><span class="nm">${esc(L.num)} · ${esc(L.titulo)}${L.guitarra&&['c09','c10'].includes(C.id)?' 🎸':''}<div class="mn">${esc(L.criterio)}</div></span><span class="mn">${L.min} min</span></button>`});html+='</div>'});
 m.innerHTML=html+'</div>'}

/* ======================================================================
   LECCIÓN
   ====================================================================== */
let LS=null;   // estado de la lección abierta
async function vLec(m,lid){const C=await curso(lid.split('-')[0]);const L=C&&C.lecciones.find(x=>x.id===lid);if(!L){m.innerHTML='<div class="wrap"><div class="card">Lección no encontrada.</div></div>';return}
 const E=estados(C),e=E.find(x=>x.L.id===lid).e;title(L.num+' · '+L.titulo,'Curso '+C.num);
 LS={C,L,e,bpm:null};const p=L.p,st=stOf(L.id);LS.bpm=tgtBpm();
 const done=e==='ok';
 const metro=`<div class="beats" id="beats"></div><div class="bigc"><b id="cnum">&nbsp;</b><small id="cinfo"></small><div id="rot" class="rot"></div></div><div id="tabbox" class="tabbox"></div><div id="pvis"></div>`;
 const vis=L.tipo==='ritmo'?`<div class="score" id="score"></div><div class="res" id="res"></div>`
  :L.tipo==='cronometro'?`<div id="crono"></div>`
  :L.tipo==='tarea'?`<div id="tarea"></div>`
  :esQuiz(L)?`<div id="qz"></div>`
  :L.tipo==='pieza'?`<div id="pz"></div>`+metro
  :L.tipo==='rasgueo'?`<div id="rasv"></div>`
  :L.tipo==='cancion'?`<div id="cnl"></div>`
  :L.tipo==='leer'?'':metro;
 const abierta=innerWidth>=900||(!done&&!INT.some(x=>x.lec===L.id));
 m.innerHTML=`<div class="lec"><div class="side">
  ${done?`<div class="goal">✓ Superada el ${fecha(PROG[L.id].fecha)}. Puedes repasarla cuando quieras.</div>`:e==='libre'?(()=>{const r=actual(C);return r?`<div class="goal dim">Por orden te tocaría la ${esc(r.num)} (<a href="#lec/${r.id}">${esc(r.titulo)}</a>), pero puedes hacer esta cuando quieras.</div>`:''})():''}
  <div class="goal"><b>Para superarla:</b> ${esc(L.criterio)}</div><div class="pr">${vis}</div><div id="stbox"></div></div><div>
  <details class="ex" ${abierta?'open':''}><summary>Explicación y ejercicio</summary>${L.explicacion.map(x=>`<p>${esc(x)}</p>`).join('')}<p><b>Ejercicio:</b> ${esc(L.ejercicio)}</p>${masHTML(L)}${(C.niveles.find(N=>N.n===L.nivel)||{}).tema?`<p style="margin-top:10px"><a href="#tema/${C.id}/${L.nivel}">📖 Tema del nivel ${L.nivel}: ${esc(C.niveles.find(N=>N.n===L.nivel).titulo)}</a></p>`:''}</details>
  ${e!=='ok'&&e!=='lock'?`<button class="lnk" id="skip">Ya lo domino: darla por superada</button>`:''}${done?`<button class="lnk" id="unsup">Quitarle el «superada» (volver a hacerla)</button>`:''}
  ${(()=>{const i=C.lecciones.indexOf(L),a=C.lecciones[i-1],s=C.lecciones[i+1];return`<div class="row" style="margin-top:12px">${a?`<a class="btn s" href="#lec/${a.id}">‹ ${esc(a.num)} ${esc(a.titulo)}</a>`:''}<span class="sp"></span>${s?`<a class="btn s" href="#lec/${s.id}">${esc(s.num)} ${esc(s.titulo)} ›</a>`:''}</div>`})()}
 </div></div>`;
sesBar();
 if(L.tipo==='leer'){$('#lbar').innerHTML=`<button class="btn pri play" id="leido" ${e==='lock'?'disabled':''}>Entendido</button>`;$('#leido').onclick=()=>{superar(L);celebrate()};return}
 LS.item=null;if(L.aprende&&L.aprende.length)psSetup();else tipoSetup();
 const un=$('#unsup');if(un)un.onclick=async()=>{if(await dlg('<h3>¿Volver a hacerla?</h3><p class="dim" style="margin-top:6px">Deja de contar como superada y empieza de cero su progreso (tempos, pasos y rondas). Tus intentos anteriores se conservan en el historial.</p>',[['n','Cancelar'],['s','Quitar «superada»',1]])!=='s')return;
  const p={id:L.id,st:{}};PROG[L.id]=p;idbPut('progreso',p);bump();render()};
 const sk=$('#skip');if(sk)sk.onclick=async()=>{const k=await dlg('<h3>¿Darla por superada?</h3><p class="dim" style="margin-top:6px">Úsalo solo si ya lo dominas de verdad. El orden recomendado pasará a la lección siguiente; puedes quitárselo después.</p>',[['n','Cancelar'],['s','Darla por superada',1]]);if(k==='s'){superar(L,{saltada:true});render()}}}
/* tempo objetivo de la lección (o del paso actual) */
function tgtBpm(){const{L}=LS,p=L.p,c=L.c,st=stOf(L.id);
 if(c.modo==='pasos'){const ps=c.pasos[Math.min(st.paso||0,c.pasos.length-1)];return ps.bpm||p.bpm}
 if(c.modo==='metodoP'){const i=mpIdx(),ps=c.pasos[i];return((st.mp||[])[i]||{}).bpm||ps.desde}
 if(L.tipo==='pieza')return LS.item?LS.item.bpm:zBase();
 if(c.modo==='escalera')return st.bpm||c.desde;
 if(c.modo==='metodo')return st.bpm||((PIEZAS[p.pieza]||{}).tempoReal)||p.bpm;
 return p.bpm}
const locked=()=>['escalera','metodo','metodoP','secMetodo'].includes(LS.L.c.modo);
function lbar(running){const t=LS.bpm,lk=locked();
 const tempo=`<div class="tempo${lk||running?' lock':''}"><button data-bpm="-5" aria-label="Bajar 5">−5</button><span>${t}<small>bpm</small></span><button data-bpm="5" aria-label="Subir 5">+5</button></div>`;
 if(LS.L.tipo==='ritmo'&&running){$('#lbar').innerHTML=`<button class="btn" id="stop" aria-label="Parar" style="width:64px">■</button><button id="pad">TOCA</button>`;
  $('#pad').addEventListener('pointerdown',e=>{e.preventDefault();tapAt(e.timeStamp)});$('#stop').onclick=()=>stopAll();return}
 $('#lbar').innerHTML=tempo+`<button class="btn pri play" id="play" ${LS.e==='lock'?'disabled':''}>${running?'■ Parar':'▶ Empezar'}</button>`;
 $('#play').onclick=()=>running?stopAll():startLesson()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-bpm]');if(!b||!LS)return;LS.bpm=Math.max(30,Math.min(220,LS.bpm+ +b.dataset.bpm));lbar(false);showSt()});
function startLesson(){if(!LS||LS.e==='lock')return;if(LS.L.tipo==='pieza'){if(LS.item)pStart();else toast('Elige primero un trozo de la lista');return}if(LS.L.tipo==='pulso')pStart();else if(LS.L.tipo==='ritmo')rStart();else if(LS.L.tipo==='cronometro')cStart()}
function stopAll(quiet){if(!RUN)return;const r=RUN;RUN=null;try{r.stop(quiet)}catch(e){}}
const countsNote=()=>LS.bpm<tgtBpm()&&!locked()?`<p class="dim" style="margin-top:6px">Estás a ${LS.bpm} bpm: el intento se guarda pero no cuenta para superarla hasta ${tgtBpm()} bpm.</p>`:'';
const dots=(k,n)=>`<span class="dots">${Array.from({length:n},(_,i)=>`<i class="${i<k?'f':''}"></i>`).join('')}</span>`;

/* ---------- estado del criterio ---------- */
function showSt(){const b=$('#stbox');if(!b||!LS)return;const{L}=LS,c=L.c,st=stOf(L.id);let h='';
 if(c.modo==='limpias')h=`<div class="row"><b>Limpias seguidas</b>${dots(Math.min(st.seg||0,c.n),c.n)}</div>`;
 else if(c.modo==='pasos'){const pi=st.paso||0;h=`<ul class="stp">${c.pasos.map((ps,i)=>`<li class="${i<pi||sup(L.id)?'ok':i===pi?'cur':''}"><b>${i<pi||sup(L.id)?'✓':i===pi?'▶':'·'}</b>${esc(ps.t)}${i===pi&&!sup(L.id)&&ps.n>1?' '+dots(st.seg||0,ps.n):''}</li>`).join('')}</ul>`}
 else if(c.modo==='ritmo')h=`<div class="row"><b>${c.sinFallo?'Vueltas seguidas sin fallo':'Vueltas seguidas al '+c.min+' %'}</b><span>${RUN&&RUN.its?RUN.seg:(LS.lastSeg||0)} de ${c.seguidos}</span></div>`;
 else if(c.modo==='crono'||c.modo==='tarea'||L.tipo==='pieza')h='';
 else if(c.modo==='metodoP'){const mp=st.mp||[],cur=mpIdx();h=`<ul class="stp">${c.pasos.map((ps,i)=>{const o=mp[i]||{};return`<li class="${o.ok?'ok':i===cur?'cur':''}" data-mp="${i}" style="cursor:pointer"><b>${o.ok?'✓':i===cur?'▶':'·'}</b>${esc(ps.t)}: ${o.bpm||ps.desde} → ${ps.meta} bpm${i===cur&&!o.ok?' · limpias '+dots(o.seg||0,3)+(o.fail?' · 1 fallo':''):''}</li>`}).join('')}</ul><p class="dim">Toca un ejercicio para cambiar a él.</p>`}
 else if(c.modo==='escalera'){const pz=PIEZAS[L.p.pieza]||{};h=`<div><b>Tempo que toca ahora:</b> ${st.bpm||c.desde} bpm${st.ok?` · último que salió: ${st.ok} bpm`:''}${pz.tempoReal?`<div class="dim">Tempo real de ${esc(L.p.piezaNombre)} apuntado: ${pz.tempoReal} bpm</div>`:''}</div>`}
 else if(c.modo==='metodo'){const base=(PIEZAS[L.p.pieza]||{}).tempoReal;h=base?`<div><b>Tempo real:</b> ${base} bpm → <b>meta:</b> ${base+c.sube} bpm<div class="row" style="margin-top:6px">Ahora a <b>${st.bpm||base} bpm</b> · limpias ${dots(st.seg||0,3)}${st.fail?` · <span style="color:var(--cs)">1 fallo</span>`:''}</div></div>`
  :`<div class="dim">Aún no tienes apuntado tu tempo real de ${esc(L.p.piezaNombre)} (lección 5.1). Se usará ${L.p.bpm} bpm como punto de partida.</div>`}
 b.innerHTML=h?`<div class="card">${h}${countsNote()}</div>`:''}

/* ---------- valoración al terminar un intento (Limpio / Fallo), con pedal ---------- */
function valorar(info,parcial){return new Promise(ok=>{const fin=v=>{ovClose();ok(v)};
 ov(`<h3>${parcial?'Has parado antes del final':'¿Cómo ha salido?'}</h3><p class="dim">${esc(info||'')}</p><div class="two"><button class="ko" data-v="fallo">✗ Fallo<small>pedal izquierdo · ←</small></button>${parcial?`<button class="ok" data-v="nada" style="background:var(--dm)">No contarlo<small>pedal derecho · →</small></button>`:`<button class="ok" data-v="limpio">✓ Limpio<small>pedal derecho · →</small></button>`}</div>${parcial?'':'<div class="end"><button class="btn s" data-v="nada">No contar este intento</button></div>'}`,
  {limpio:()=>fin(parcial?'nada':'limpio'),fallo:()=>fin('fallo'),Escape:()=>fin('nada')});
 $('#ovb').onclick=e=>{const b=e.target.closest('[data-v]');if(b)fin(b.dataset.v)}})}
async function aplicarValor(v){const{L}=LS,c=L.c;if(v==='nada'||!v)return;const st={...stOf(L.id)},cuenta=LS.bpm>=tgtBpm()||locked();
 intento(L,{bpm:LS.bpm,res:v,...(LS.item?{trozo:LS.item.label}:{})});
 if(!cuenta){toast('Guardado. Para que cuente, sube a '+tgtBpm()+' bpm');return}
 if(c.modo==='limpias'){st.seg=v==='limpio'?(st.seg||0)+1:0;setSt(L.id,st);if(st.seg>=c.n)return passed()}
 else if(c.modo==='pasos'){const ps=c.pasos[st.paso||0];st.seg=v==='limpio'?(st.seg||0)+1:0;
  if(st.seg>=(ps.n||1)){st.paso=(st.paso||0)+1;st.seg=0;setSt(L.id,st);if(st.paso>=c.pasos.length)return passed();toast('✓ '+ps.t+'. Siguiente: '+c.pasos[st.paso].t,3200);LS.bpm=tgtBpm();tipoSetup();return}
  setSt(L.id,st)}
 else if(c.modo==='escalera'){const b=st.bpm||c.desde;
  if(v==='limpio'){st.ok=b;st.bpm=b+c.paso;setSt(L.id,st);LS.bpm=st.bpm;toast('✓ Sale a '+b+' bpm. Prueba a '+st.bpm,3000)}
  else if(st.ok){PIEZAS[L.p.pieza]={...(PIEZAS[L.p.pieza]||{}),tempoReal:st.ok,fecha:Date.now()};kvPut('piezas',PIEZAS);setSt(L.id,{});return passed(`Tu tempo real de ${L.p.piezaNombre} es ${st.ok} bpm. Queda apuntado para la lección siguiente.`)}
  else{st.bpm=Math.max(30,b-5);setSt(L.id,st);LS.bpm=st.bpm;toast('Empezamos más abajo: '+st.bpm+' bpm',3000)}}
 else if(c.modo==='metodo'){const base=(PIEZAS[L.p.pieza]||{}).tempoReal||L.p.bpm,b=st.bpm||base;
  if(v==='limpio'){st.seg=(st.seg||0)+1;st.fail=0;
   if(st.seg>=3){if(b>=base+c.sube){setSt(L.id,{});PIEZAS[L.p.pieza]={...(PIEZAS[L.p.pieza]||{}),tempoMetodo:b};kvPut('piezas',PIEZAS);return passed(`3 limpias a ${b} bpm: has subido ${b-base} bpm desde tu tempo real.`)}
    st.bpm=b+5;st.seg=0;toast('3 limpias: sube a '+st.bpm+' bpm',3000)}}
  else{st.seg=0;st.fail=(st.fail||0)+1;if(st.fail>=2){st.bpm=Math.max(30,b-10);st.fail=0;toast('Dos fallos seguidos: baja a '+st.bpm+' bpm',3200)}else toast('Un fallo: mantén el tempo',2200)}
  setSt(L.id,st);LS.bpm=st.bpm||b}
 else if(c.modo==='metodoP'){const i=mpIdx(),ps=c.pasos[i],mp=(st.mp||[]).slice();const o={bpm:ps.desde,...(mp[i]||{})};const r=metStep(o,v,ps.meta);mp[i]=o;st.mp=mp;setSt(L.id,st);LS.bpm=o.bpm;
  if(r==='ok'){if(c.pasos.every((x,k)=>(mp[k]||{}).ok))return passed('Has llegado a la meta en todos los ejercicios.');st.sel=null;setSt(L.id,st);toast('✓ '+ps.t+' en la meta. Sigue con el otro.',3200);LS.bpm=tgtBpm();pSetup();return}
  metToast(r,o)}
 else if(L.tipo==='pieza')return zValor(v,st);
 lbar(false);showSt()}
function metStep(o,v,meta){if(v==='limpio'){o.seg=(o.seg||0)+1;o.fail=0;if(o.seg>=3){if(o.bpm>=meta){o.ok=true;return'ok'}o.bpm=Math.min(meta,o.bpm+5);o.seg=0;return'up'}return'seg'}
 o.seg=0;o.fail=(o.fail||0)+1;if(o.fail>=2){o.bpm=Math.max(30,o.bpm-10);o.fail=0;return'down'}return'hold'}
function metToast(r,o){if(r==='up')toast('3 limpias: sube a '+o.bpm+' bpm',3000);else if(r==='down')toast('Dos fallos seguidos: baja a '+o.bpm+' bpm',3200);else if(r==='hold')toast('Un fallo: mantén el tempo',2200)}
function mpIdx(){const{L}=LS,c=L.c,st=stOf(L.id),mp=st.mp||[];if(st.sel!=null&&c.pasos[st.sel]&&!(mp[st.sel]||{}).ok)return st.sel;const i=c.pasos.findIndex((x,k)=>!(mp[k]||{}).ok);return i<0?0:i}
document.addEventListener('click',e=>{const li=e.target.closest('[data-mp]');if(!li||!LS||RUN)return;const st={...stOf(LS.L.id),sel:+li.dataset.mp};setSt(LS.L.id,st);LS.bpm=tgtBpm();pSetup()});
async function passed(msg){const{L,C}=LS;superar(L);showSt();celebrate(msg)}
async function celebrate(msg){const{L,C}=LS;const i=C.lecciones.findIndex(x=>x.id===L.id),nx=C.lecciones[i+1];
 const nivelFin=nx&&nx.nivel!==L.nivel;
 const k=await dlg(`<h3>🎉 ¡Lección superada!</h3><p style="margin-top:6px">${esc(msg||L.num+' · '+L.titulo)}</p>${nivelFin?`<p class="dim" style="margin-top:6px">Has llegado al final del nivel ${L.nivel}. La siguiente es del nivel ${nx.nivel}.</p>`:''}`,nx?[['c','Quedarme aquí'],['n','Siguiente lección',1]]:[['c','Volver al curso',1]]);
 if(k==='n')go('lec/'+nx.id);else if(!nx)go('curso/'+C.id);else render()}

/* ======================================================================
   TIPO «pulso»: metrónomo con compases, cambios de acorde y valoración
   ====================================================================== */
function curOver(){const{L}=LS,c=L.c,st=stOf(L.id);if(c.modo==='pasos')return c.pasos[Math.min(st.paso||0,c.pasos.length-1)];if(c.modo==='metodoP')return c.pasos[mpIdx()];if(LS.item)return LS.item.over;return{}}
function pCfg(){const{L}=LS,p={...L.p,...curOver()},ts=p.ts||'4/4',tab=p.tab?parseTab(p.tab):null,sub=tab?tab.npb:(p.sub||1);
 const segs=p.seg?Array.from({length:p.vueltas||1},()=>p.seg).flat():[{ts,bars:p.compases||Infinity}];
 return{ts,sub,partitura:p.partitura,segs,dur:p.dur||0,acento:p.acento!==false,acordes:p.acordes||null,tab,rotulos:p.rotulos||null,mudo:!!p.mudo,p}}
/* tablatura en notación corta: «cuerda-traste:dedoDerecho@dedoIzquierdo^h|p», «+» = a la vez, «-» = silencio */
function parseTab(t){const ev=[],rh=[];(t.notas||[]).forEach(tok=>{if(tok==='-'){ev.push({rest:true});rh.push(null);return}
 const ps=tok.split('+').map(x=>{const m=x.match(/^(\d)-(\d+)(?::([pima]))?(?:@(\d))?(?:\^([hp]))?$/);if(!m)throw new Error('Nota mal escrita: '+x);return{s:+m[1],f:+m[2],r:m[3]||null,fing:m[4]?+m[4]:null,tech:m[5]||null}});
 const a=ps[0],e={s:a.s,f:a.f,fing:a.fing,tech:a.tech};if(ps.length>1)e.extra=ps.slice(1).map(x=>({s:x.s,f:x.f}));ev.push(e);rh.push(ps.map(x=>x.r).filter(Boolean).join('+')||null)});
 return{npb:t.npb||1,ev,rh}}
function drawTab(box,tab,ts){if(!box)return null;box.innerHTML='';if(!tab)return null;try{return TAB.renderLap(box,tab.ev,tab.rh,{npb:tab.npb,staff:false,fingers:tab.ev.some(e=>e.fing),width:Math.max(260,(box.clientWidth||parseInt(box.style.width)||(box.parentElement&&box.parentElement.clientWidth)||364)-4),beatsPerBar:nBeats(ts)})}catch(e){box.textContent='';return null}}
const nBeats=ts=>+ts.split('/')[0];
function pSetup(){const cf=pCfg(),{L}=LS;
 $('#beats').innerHTML=Array.from({length:nBeats(cf.segs[0].ts)},(_,i)=>`<div class="beat${i===0&&cf.acento?' acc':''}">${i+1}</div>`).join('');
 $('#cnum').textContent='\u00a0';
 const tot=cf.segs.reduce((a,s)=>a+s.bars,0);
 $('#cinfo').textContent=cf.dur?`${fmt(cf.dur)} · compás ${cf.ts}`:isFinite(tot)?`${tot} compases`+(L.p.seg?' ('+L.p.seg.map(s=>s.bars+' en '+s.ts).join(' + ')+')':' en '+cf.ts):'';
 let v='';
 if(cf.acordes)v+=`<div class="chords" id="chs">${cf.acordes.map((a,i)=>`<div class="chd" data-i="${i}">${DIAG.chord(a)}</div>`).join('')}</div>`;
 if(cf.partitura)v+=`<div class="snip">${PART.snippetSVG(cf.partitura,cf.ts)}</div>`;
 if(cf.p.diagrama)v+=DIAG.mastil(cf.p.diagrama);
 if(cf.p.pieza){const o=OBRAS[cf.p.pieza];v+=`<p class="dim" style="margin-top:8px">Usa tu partitura de ${esc(cf.p.piezaNombre)}${tienePart(o)?'':' (en papel, o cárgala en la pestaña Piezas)'}. La app marca el tempo y cuenta ${isFinite(tot)?tot+' compases':'el tiempo'} con un compás de entrada.</p>${tienePart(o)?`<a class="btn s" href="#ver/${o.id}">📄 Ver la partitura</a>`:''}`}
 $('#pvis').innerHTML=v;LS.tview=drawTab($('#tabbox'),cf.tab,cf.ts);$('#rot').textContent=cf.rotulos?cf.rotulos[0]:'';lbar(false);showSt()}
async function pStart(){stopAll(true);const cf=pCfg(),ac=SND.actx();try{await ac.resume()}catch(e){}if(!SND.buf){toast('Cargando sonidos…',1200);await SND.load()}
 const bus=ac.createGain();bus.connect(SND.out);const bd=60/LS.bpm;
 const R={on:true,bus,cf,k:0,si:0,bis:0,bar:-1,beat:0,step:0,next:ac.currentTime+.15,bd,Q:[],startT:null,endT:null,done:false};
 const tsNow=()=>R.bar<0?cf.segs[0].ts:cf.segs[R.si].ts;
 function sched(){if(!R.on||R.done)return;const hor=ac.currentTime+.15;
  while(R.next<hor){const ts=tsNow(),n=nBeats(ts);
   if(cf.dur&&R.startT!==null&&R.next>=R.startT+cf.dur-1e-3){R.done=true;R.endT=R.startT+cf.dur;return}
   const lvl=R.step>0?.5:(R.beat===0&&cf.acento?2:1);if(!cf.mudo&&(R.step===0||cf.sub>1))SND.metro(lvl,R.next,bus);
   if(R.bar===0&&R.beat===0&&R.step===0&&R.startT===null)R.startT=R.next;R.Q.push({t:R.next,bar:R.bar,beat:R.beat,n,step:R.step,k:R.bar<0?-1:R.k++});
   R.next+=R.bd/cf.sub;
   if(++R.step>=cf.sub){R.step=0;if(++R.beat>=n){R.beat=0;
     if(R.bar<0){R.bar=0}else{R.bar++;R.bis++;if(R.bis>=cf.segs[R.si].bars){R.si++;R.bis=0;if(R.si>=cf.segs.length){R.done=true;R.endT=R.next;return}}}
     if(R.bar===0&&R.startT===null)R.startT=R.next}}}}
 let lastN=0;
 function frame(){if(!R.on)return;const t=ac.currentTime-SND.outLat(ac);
  while(R.Q.length&&R.Q[0].t<=t){const e=R.Q.shift();
   if(LS.tview){if(e.k>=0)LS.tview.setCursor(e.k%cf.tab.ev.length)}
   if(e.step>0)continue;
   if(cf.rotulos&&e.bar>=0)$('#rot').textContent=cf.rotulos[e.bar%cf.rotulos.length]||'';
   if(e.n!==lastN){lastN=e.n;$('#beats').innerHTML=Array.from({length:e.n},(_,i)=>`<div class="beat${i===0&&cf.acento?' acc':''}">${i+1}</div>`).join('')}
   $$('#beats .beat').forEach((b,i)=>b.classList.toggle('on',i===e.beat));
   $('#cnum').textContent=e.bar<0?'Entrada':String(e.beat+1);
   if(cf.acordes&&e.bar>=0){const ci=e.bar%cf.acordes.length;$$('#chs .chd').forEach((d,i)=>d.classList.toggle('cur',i===ci))}
   R.lastBar=e.bar}
  const el=R.startT!==null&&t>=R.startT?t-R.startT:0;
  $('#cinfo').textContent=R.startT===null||t<R.startT?'Compás de entrada':cf.dur?`Quedan ${fmt(cf.dur-el)}`:`Compás ${Math.max(1,(R.lastBar||0)+1)}${isFinite(totBars)?' de '+totBars:''} · ${fmt(el)}`;
  if(R.done&&t>=R.endT){finish(true);return}
  R.raf=requestAnimationFrame(frame)}
 const totBars=cf.segs.reduce((a,s)=>a+s.bars,0);
 async function finish(natural){if(!R.on)return;R.on=false;clearInterval(R.tm);cancelAnimationFrame(R.raf);try{bus.gain.setTargetAtTime(0,ac.currentTime,.02)}catch(e){}wlOff();
  RUN=null;if(LS.tview)LS.tview.clear();$$('#beats .beat').forEach(b=>b.classList.remove('on'));$$('#chs .chd').forEach(d=>d.classList.remove('cur'));$('#cnum').textContent='\u00a0';lbar(false);
  if(natural)SND.fin();
  if(R.startT===null||ac.currentTime<R.startT+.5){pSetup();return}
  const v=await valorar(natural?`Has llegado al final a ${LS.bpm} bpm.`:`Un intento solo puede ser limpio si llega hasta el final. ¿Lo cuento como fallo?`,!natural);await aplicarValor(v);if(ROUTE==='lec'&&!sup(LS.L.id))(LS.L.tipo==='pieza'?zSetup():pSetup())}
 R.stop=q=>{if(q){R.on=false;clearInterval(R.tm);cancelAnimationFrame(R.raf);try{bus.gain.setTargetAtTime(0,ac.currentTime,.02)}catch(e){}wlOff()}else finish(false)};
 RUN=R;R.tm=setInterval(sched,25);sched();R.raf=requestAnimationFrame(frame);wlOn();lbar(true)}

/* ======================================================================
   TIPO «ritmo»: lectura con partitura, cursor y comprobación de los toques
   (copiado y adaptado de Ritmos v3.0)
   ====================================================================== */
const seedRnd=s=>()=>{s=(s*1664525+1013904223)%4294967296;return s/4294967296};
function rEx(rnd){const p=LS.L.p;return p.patrones?PART.fixedEx(p.meter,p.patrones):G.generate({meter:p.meter,measures:p.compases||4,keys:p.keys,rnd:rnd||Math.random})}
let EX=null,LAY=null,MARKS=null;
function rDraw(){const box=$('#score');if(!box||!EX)return;const r=PART.render(EX,box.clientWidth-12,{id:'e',count:true});LAY=r.LAY;
 box.innerHTML=r.html+'<div class="cursor"></div><div class="cin"></div>';box._hl=null;applyMarks()}
function rSetup(){EX=rEx();MARKS=null;rDraw();
 $('#res').innerHTML=`<span class="dim">Pulsa «Empezar» (o el pedal). Suena un compás de entrada y después tocas en el botón grande o con el pedal${LS.L.p.patrones?'':'. Cada vuelta es un ritmo nuevo'}.</span>`;lbar(false);showSt()}
let rzT;addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(()=>{if(ROUTE==='lec'&&LS&&LS.L.tipo==='ritmo')rDraw()},150)});
function evsOf(ex){const M=G.meter(ex.meter),L=[];
 ex.measures.forEach((m,mi)=>{const base=mi*M.mt;
  for(let b=0;b<M.nb;b++)L.push({tk:base+b*M.bt,k:'m',acc:b===0});
  m.forEach((ev,i)=>{if(ev.r||(i>0&&m[i-1].tie))return;let d=ev.d,j=i;while(m[j].tie&&m[j+1]){j++;d+=m[j].d}L.push({tk:base+ev.t,k:'r',acc:ev.t===0,d,id:`e${mi}-${i}`})})});
 return L.sort((a,b)=>a.tk-b.tk||(a.k==='m'?-1:1))}
const exTot=ex=>G.meter(ex.meter).mt*ex.measures.length;
async function rStart(){stopAll(true);const ac=SND.actx();try{await ac.resume()}catch(e){}if(!SND.buf){toast('Cargando sonidos…',1200);await SND.load()}
 const M=G.meter(EX.meter),bus=ac.createGain();bus.connect(SND.out);
 const t0=ac.currentTime+.15,beat=60/LS.bpm;for(let b=0;b<M.nb;b++)SND.metro(b===0?2:1,t0+b*beat,bus);
 const R={on:true,bus,cinStart:t0,cinEnd:t0+M.nb*beat,beat,nb:M.nb,its:[{st:t0+M.nb*beat,ts:beat/M.bt,ex:EX,evs:evsOf(EX),next:0,n:0,done:false}],taps:[],passes:0,seg:0,stopAfter:null};
 MARKS=null;applyMarks();$('#res').innerHTML='<span class="dim">Toca cada nota en el botón grande (o con el pedal). Al acabar cada vuelta verás cómo te ha ido.</span>';
 function sched(){if(!R.on)return;const hor=ac.currentTime+.15;
  for(let guard=0;guard<4;guard++){const it=R.its[R.its.length-1];
   while(it.next<it.evs.length){const e=it.evs[it.next],w=it.st+e.tk*it.ts;if(w>hor)return;
    if(w>=ac.currentTime-.01&&e.k==='m')SND.metro(e.acc?2:1,w,bus);it.next++}
   if(R.stopAfter!==null&&it.n>=R.stopAfter)return;
   const end=it.st+exTot(it.ex)*it.ts;if(end>hor)return;
   const ex=LS.L.p.patrones?it.ex:rEx();R.its.push({st:end,ts:60/LS.bpm/G.meter(ex.meter).bt,ex,evs:evsOf(ex),next:0,n:it.n+1,done:false});if(R.its.length>5)R.its.shift()}}
 function frame(){if(!R.on)return;const t=ac.currentTime-SND.outLat(ac),box=$('#score'),cin=box&&box.querySelector('.cin');
  if(t<R.cinEnd){if(cin){cin.style.display=t>=R.cinStart?'flex':'none';cin.textContent=String(Math.max(0,Math.floor((t-R.cinStart)/R.beat))%R.nb+1)}PART.cursorAt(box,LAY,-1,'e')}
  else{if(cin)cin.style.display='none';let it=R.its[0];for(const x of R.its)if(x.st<=t)it=x;
   if(it.ex!==EX){EX=it.ex;MARKS=null;rDraw()}
   const tk=(t-it.st)/it.ts;PART.cursorAt(box,LAY,tk<exTot(it.ex)?tk:-1,'e')}
  for(const it of R.its){const end=it.st+exTot(it.ex)*it.ts;if(!it.done&&t>end+.25){it.done=true;R.passes++;evaluate(it);
    if(R.stopAfter!==null&&it.n>=R.stopAfter){finish();return}}}
  R.raf=requestAnimationFrame(frame)}
 function finish(){if(!R.on)return;R.on=false;clearInterval(R.tm);cancelAnimationFrame(R.raf);try{bus.gain.setTargetAtTime(0,ac.currentTime,.02)}catch(e){}wlOff();RUN=null;PART.cursorAt($('#score'),LAY,-1,'e');
  const cin=$('#score .cin');if(cin)cin.style.display='none';
  if(R.win){passed(`${R.seg} vuelta${R.seg>1?'s':''} seguida${R.seg>1?'s':''} a ${LS.bpm} bpm.`)}else{lbar(false);showSt()}}
 R.stop=q=>finish();R.finish=finish;
 RUN=R;R.tm=setInterval(sched,25);sched();R.raf=requestAnimationFrame(frame);wlOn();lbar(true);showSt()}
function tapAt(ts){const R=RUN;if(!R||!R.its||!R.on)return;R.taps.push(SND.ctxAt(ts)-(A.cal||0)/1000);
 if(A.tapSnd)SND.hit(A.sR==='claves'?'taco_grave':'claves',SND.actx().currentTime,.45);
 const p=$('#pad');if(p){p.classList.add('hit');setTimeout(()=>p.classList.remove('hit'),80)}}
function evaluate(it){const R=RUN;if(!R)return;const{L}=LS,c=L.c;
 const TOL_OK=A.margen==='amplio'?.07:.045,TOL_CASI=A.margen==='amplio'?.13:.1;
 const exp=it.evs.filter(e=>e.k==='r').map(e=>({t:it.st+e.tk*it.ts,id:e.id}));if(!exp.length)return;
 const end=it.st+exTot(it.ex)*it.ts,lo=exp[0].t-.25,hi=Math.min(end-.08,exp[exp.length-1].t+.3);
 const taps=R.taps.filter(x=>x>=lo&&x<hi).sort((a,b)=>a-b),used=new Set(),marks={};let ok=0,casi=0,mal=0,errs=[];
 exp.forEach((e,k)=>{const gp=k?e.t-exp[k-1].t:1,gn=k<exp.length-1?exp[k+1].t-e.t:1,win=Math.min(.2,.48*Math.min(gp,gn));
  let best=-1,bd=1e9;taps.forEach((x,j)=>{if(used.has(j))return;const d=Math.abs(x-e.t);if(d<=win&&d<bd){bd=d;best=j}});
  if(best<0){mal++;marks[e.id]={c:'mal'};return}used.add(best);const err=taps[best]-e.t;errs.push(err);
  if(Math.abs(err)<=TOL_OK){ok++;marks[e.id]={c:'ok'}}else if(Math.abs(err)<=TOL_CASI){casi++;marks[e.id]={c:'casi'}}else{mal++;marks[e.id]={c:'mal'}}});
 const extra=taps.length-used.size,n=exp.length,pct=Math.max(0,Math.round(100*(ok+.5*casi-.5*extra)/n));
 R.taps=R.taps.filter(x=>x>=hi);MARKS={ex:it.ex,m:marks};applyMarks();
 const bien=c.sinFallo?(mal===0&&extra===0):pct>=c.min,cuenta=LS.bpm>=tgtBpm();
 if(bien&&cuenta)R.seg++;else R.seg=0;LS.lastSeg=R.seg;
 intento(L,{bpm:LS.bpm,res:bien?'limpio':'fallo',val:pct,ok,casi,mal,extra});
 const avg=errs.length?errs.reduce((a,b)=>a+b,0)/errs.length*1000:0;
 const tend=Math.abs(avg)<15?'Vas bien de tiempo.':avg<0?`Tiendes a ir ${Math.round(-avg)} ms adelantado.`:`Tiendes a ir ${Math.round(avg)} ms retrasado.`;
 $('#res').innerHTML=`<div class="row"><span class="pc" style="color:${bien?'var(--ok)':pct>=60?'var(--cs)':'var(--dg)'}">${pct} %</span><span class="dim">vuelta ${R.passes} · ${bien?(cuenta?'✓ cuenta':'✓ pero a menos tempo del necesario'):'no cuenta'} · seguidas ${R.seg} de ${c.seguidos}</span></div>
  <div style="margin-top:4px"><span class="lg"><i style="background:var(--ok)"></i>${ok} a tiempo</span><span class="lg"><i style="background:var(--cs)"></i>${casi} casi</span><span class="lg"><i style="background:var(--dg)"></i>${mal} fallada${mal===1?'':'s'}</span>${extra?`<span class="lg">+${extra} de más</span>`:''}</div>
  <div class="dim" style="margin-top:4px">${errs.length?tend:'No se ha registrado ningún toque a tiempo.'}</div>`;
 showSt();
 if(R.seg>=c.seguidos&&!R.win){R.win=true;R.stopAfter=it.n}}
function applyMarks(){$$('#score .ev.ok,#score .ev.casi,#score .ev.mal').forEach(g=>g.classList.remove('ok','casi','mal'));
 if(!MARKS||MARKS.ex!==EX)return;Object.entries(MARKS.m).forEach(([id,v])=>{const g=document.getElementById(id);if(g)g.classList.add(v.c)})}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&RUN&&RUN.its)stopAll()});

/* ======================================================================
   TIPO «cronómetro»: minuto de cambios
   ====================================================================== */
function cSetup(){const{L}=LS,c=L.c,st=stOf(L.id),best=st.best||{};const cur=st.sel??c.pasos.findIndex((p,i)=>!((best[i]||0)>=p.obj));const sel=cur<0?0:cur;LS.sel=sel;
 const ps=c.pasos[sel];
 $('#crono').innerHTML=`<div class="seg" style="display:flex;margin-bottom:8px">${c.pasos.map((p,i)=>`<button data-sel="${i}" class="${i===sel?'sel':''}" style="flex:1">${esc(p.t)}${(best[i]||0)>=p.obj?' ✓':''}</button>`).join('')}</div>
  <div class="chords big">${ps.acordes.map(a=>`<div class="chd">${DIAG.chord(a)}</div>`).join('')}</div>
  <div class="bigc"><b id="ctime">${fmt(L.p.seg)}</b><small>Mejor marca: ${best[sel]||0} · objetivo ${ps.obj} cambios</small></div>
  <ul class="stp">${c.pasos.map((p,i)=>`<li class="${(best[i]||0)>=p.obj?'ok':''}"><b>${(best[i]||0)>=p.obj?'✓':'·'}</b>${esc(p.t)}: mejor ${best[i]||0} / ${p.obj}</li>`).join('')}</ul>`;
 $$('#crono [data-sel]').forEach(b=>b.onclick=()=>{const s={...stOf(L.id),sel:+b.dataset.sel};setSt(L.id,s);cSetup()});
 const lb=`<button class="btn pri play" id="play" ${LS.e==='lock'?'disabled':''}>▶ Empezar el minuto</button>`;$('#lbar').innerHTML=lb;$('#play').onclick=()=>cStart();showSt()}
async function cStart(){stopAll(true);const ac=SND.actx();try{await ac.resume()}catch(e){}await SND.load();const{L}=LS,dur=L.p.seg;
 const R={on:true};RUN=R;let t0=null;const cnt0=performance.now();
 $('#lbar').innerHTML=`<button class="btn play" id="stop">■ Parar</button>`;$('#stop').onclick=()=>stopAll();
 [0,1,2].forEach(i=>SND.hit('clic',ac.currentTime+.1+i*.6,.8));SND.hit('campana',ac.currentTime+.1+1.8,1);
 const endAt=Date.now()+1900+dur*1000;  // hora de fin (no un contador): si sales y vuelves, el tiempo es el real
 function frame(){if(!R.on)return;const now=Date.now(),rest=(endAt-now)/1000;
  $('#ctime').textContent=rest>dur?String(Math.ceil(rest-dur)):fmt(rest);
  if(rest<=0){done(true);return}R.raf=requestAnimationFrame(frame)}
 async function done(nat){if(!R.on)return;R.on=false;cancelAnimationFrame(R.raf);wlOff();RUN=null;if(nat)SND.fin();
  if(!nat){cSetup();return}
  const ps=L.c.pasos[LS.sel],st={...stOf(L.id)},best={...(st.best||{})};
  const v=await pedirNumero(`¿Cuántos cambios completos ${ps.t}?`,best[LS.sel]||ps.obj-10);
  if(v!=null){intento(L,{res:'crono',val:v,par:ps.t});best[LS.sel]=Math.max(best[LS.sel]||0,v);st.best=best;
   const next=L.c.pasos.findIndex((p,i)=>!((best[i]||0)>=p.obj));st.sel=next<0?LS.sel:next;setSt(L.id,st);
   if(next<0)return passed('30 cambios por minuto o más en todas las parejas.');toast(v>=ps.obj?'✓ Objetivo conseguido con '+ps.t:'Apuntado: '+v+' cambios',2800)}
  cSetup()}
 R.stop=q=>{if(q){R.on=false;cancelAnimationFrame(R.raf);wlOff()}else done(false)};
 wlOn();R.raf=requestAnimationFrame(frame)}
function pedirNumero(q,def){return new Promise(ok=>{let v=Math.max(0,def|0);
 const fin=x=>{ovClose();ok(x)};
 ov(`<h3>${esc(q)}</h3><div class="num"><button data-n="-1">−</button><input type="number" id="nv" inputmode="numeric" value="${v}" min="0" max="200"><button data-n="1">+</button></div><div class="end"><button class="btn" data-x="no">No apuntar</button><button class="btn pri" data-x="ok">Guardar</button></div>`,{Escape:()=>fin(null)});
 const inp0=$('#nv');inp0.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const n=parseInt(inp0.value);fin(isNaN(n)?null:Math.max(0,Math.min(200,n)))}});
 $('#ovb').onclick=e=>{const b=e.target.closest('[data-n],[data-x]');if(!b)return;const inp=$('#nv');
  if(b.dataset.n){inp.value=Math.max(0,(+inp.value||0)+ +b.dataset.n);return}
  if(b.dataset.x==='ok'){const n=parseInt(inp.value);fin(isNaN(n)?null:Math.max(0,Math.min(200,n)))}else fin(null)}})}

/* ======================================================================
   TIPO «tarea»: lista de comprobación (y notas) para lo que se hace fuera de la app
   ====================================================================== */
function tSetup(){const{L,e}=LS,c=L.c,st=stOf(L.id),t=st.t||[],o=L.p.obra&&OBRAS[L.p.obra];
 $('#tarea').innerHTML=`${c.items.map((x,i)=>`<label class="chk"><input type="checkbox" data-ti="${i}" ${t[i]||sup(L.id)?'checked':''} ${e==='lock'?'disabled':''}> ${esc(x)}</label>`).join('')}
  ${c.nota?`<label class="lb">Notas (por ejemplo, las 3 cosas a mejorar)</label><textarea id="tnota" ${e==='lock'?'disabled':''}>${esc(st.nota||'')}</textarea>`:''}
  ${o?`<div class="row" style="margin-top:10px"><a class="btn" href="#obra/${o.id}">🎼 ${esc(o.nombre)} en Piezas</a>${tienePart(o)?`<a class="btn" href="#ver/${o.id}${LS&&LS.item?'/'+LS.item.de+'-'+LS.item.a:''}">📄 Ver la partitura</a>`:''}</div>`:''}`;
 $('#lbar').hidden=true;
 $$('[data-ti]').forEach(cb=>cb.onchange=()=>{const s2={...stOf(L.id)},a=(s2.t||[]).slice();a[+cb.dataset.ti]=cb.checked;s2.t=a;setSt(L.id,s2);
  if(c.items.every((_,i)=>a[i])&&!sup(L.id)){intento(L,{res:'limpio'});passed()}});
 const tn=$('#tnota');if(tn)tn.onchange=()=>{const s2={...stOf(L.id),nota:tn.value.slice(0,4000)};setSt(L.id,s2);toast('Notas guardadas')}}

/* ======================================================================
   TIPOS «test» (teoría, Curso 9) y «oido» (Curso 10): rondas de preguntas
   Las preguntas salen de lib/quiz.js; el sonido, de lib/oido.js (copiado del Entrenador auditivo).
   Superada: c.pct % de aciertos en una ronda de c.n preguntas (c.rondas rondas buenas, si lo pide).
   ====================================================================== */
let QR=null;
const esQuiz=L=>L&&(L.tipo==='test'||L.tipo==='oido');
function qEjemplos(L){const x=L.p.ejemplos;if(!x||!x.length)return'';return`<div class="qej"><b>Escucha antes:</b> ${x.map((e,i)=>`<button class="chip" data-qej="${i}">🔊 ${esc(e.t)}</button>`).join('')}</div>`}
function tipoSetup(){const{L}=LS;if(L.tipo==='pulso')pSetup();else if(L.tipo==='ritmo')rSetup();else if(L.tipo==='cronometro')cSetup();else if(L.tipo==='tarea')tSetup();else if(L.tipo==='pieza')zSetup();else if(esQuiz(L))qSetup();}
/* ---------- lección por pasos (5.2): Aprende → … → Practica → Compruébalo ---------- */
let PS=null;
function pasosDe(L){const st=[];let cur=null;(L.aprende||[]).forEach(b=>{if(b.t==='paso'){cur={t:b.x,b:[]};st.push(cur)}else{if(!cur){cur={t:'Aprende',b:[]};st.push(cur)}cur.b.push(b)}});
 if(esQuiz(L))st.push({t:'Practica',prac:1});st.push({t:esQuiz(L)?'Compruébalo':L.tipo==='tarea'?'Hazlo':L.tipo==='pieza'?'Trabájalo':'Tócalo',fin:1});return st}
function psSetup(){const{L}=LS;PS={L,st:pasosDe(L)};const pr=$('.pr');pr.insertAdjacentHTML('beforebegin','<div class="psnav" id="psnav"></div><div id="apr" class="apr"></div>');psGo(0)}
function psGo(i){if(!PS||!LS)return;OIDO.stopAll();try{RAS.parar()}catch(e){}QR=null;stopAll(true);PS.i=i;const p=PS.st[i],n=PS.st.length;
 $('#psnav').innerHTML=PS.st.map((x,k)=>`<button class="psc ${k===i?'on':''} ${k<i?'ya':''}" data-ps="${k}"><i>${k+1}</i>${esc(x.t)}</button>`).join('');
 $$('[data-ps]').forEach(b=>b.onclick=()=>{psGo(+b.dataset.ps);$('#main').scrollTop=0});
 const apr=$('#apr'),pr=$('.pr'),stb=$('#stbox');
 if(p.fin||p.prac){apr.hidden=true;pr.hidden=false;if(stb)stb.hidden=!p.fin;$('#lbar').hidden=false;
  if(p.prac){qSetup(true)}else tipoSetup();return}
 apr.hidden=false;pr.hidden=true;if(stb)stb.hidden=true;APR.render(apr,p.b);
 $('#lbar').hidden=false;$('#lbar').innerHTML=`${i>0?`<button class="btn" id="psant" style="width:64px" aria-label="Paso anterior">‹</button>`:''}<button class="btn pri play" id="pssig">${PS.st[i+1].prac?'Practicar ›':PS.st[i+1].fin?esc(PS.st[i+1].t)+' ›':'Siguiente: '+esc(PS.st[i+1].t)+' ›'}</button>`;
 $('#pssig').onclick=()=>{psGo(i+1);$('#main').scrollTop=0};const a=$('#psant');if(a)a.onclick=()=>{psGo(i-1);$('#main').scrollTop=0}}
function qSetup(prac){const{L,e}=LS,c=L.c,st=stOf(L.id);QR=null;if(prac){$('#qz').innerHTML=`<div class="qhead"><b>Práctica: 5 preguntas que no cuentan.</b><div class="dim">Para coger el truco antes de la comprobación. Al fallar verás y oirás la explicación.</div></div>${qEjemplos(L)}`;$$('[data-qej]').forEach(b=>b.onclick=()=>{OIDO.ac();OIDO.playEv(QZ.ejemplo(L.p.ejemplos[+b.dataset.qej]),'nylon')});$('#lbar').innerHTML=`<button class="btn pri play" id="qgo">▶ Practicar</button>`;$('#qgo').onclick=()=>qStart(true);if(L.tipo==='oido')OIDO.precarga();return}
 const mejor=INT.filter(x=>x.lec===L.id&&x.pct!=null).reduce((a,x)=>Math.max(a,x.pct),-1);
 $('#qz').innerHTML=`<div class="qhead"><b>${c.n} preguntas</b> · hace falta un ${c.pct} %${c.pct===100?' (ninguna fallada)':` (${Math.ceil(c.n*c.pct/100)} de ${c.n})`}${c.rondas>1?` en ${c.rondas} rondas`:''}.
  ${c.rondas>1?`<div>Rondas superadas: ${dots(Math.min(st.rondas||0,c.rondas),c.rondas)}</div>`:''}${mejor>=0?`<div class="dim">Tu mejor ronda: ${mejor} %</div>`:''}</div>
  ${qEjemplos(L)}${L.p.tabla?`<details class="qtab"><summary>Tabla de transporte</summary>${QZ.tablaTransporte()}</details>`:''}
  ${L.tipo==='oido'?'<p class="dim">Con auriculares se oye mejor (y no molestas en el avión). Funciona sin conexión.</p>':''}`;
 $$('[data-qej]').forEach(b=>b.onclick=()=>{OIDO.ac();OIDO.playEv(QZ.ejemplo(L.p.ejemplos[+b.dataset.qej]),'nylon')});
 $('#lbar').hidden=false;$('#lbar').innerHTML=`<button class="btn pri play" id="qgo" ${e==='lock'?'disabled':''}>▶ Empezar</button>`;$('#qgo').onclick=()=>qStart();
 if(L.tipo==='oido')OIDO.precarga()}
function qStart(prac){const{L}=LS;OIDO.ac();QR={n:prac===true?5:L.c.n,prac:prac===true,i:0,ok:0,fallos:[],q:null,answered:false,seq:[]};qNext()}
function qNext(){const{L}=LS;if(!QR)return;if(QR.i>=QR.n){qFin();return}
 try{QR.q=QZ.gen(L.p,QR,L.tipo)}catch(er){toast('Error en la pregunta: '+er.message,5000);QR=null;return}
 QR.answered=false;QR.seq=[];qDraw();if(QR.q.ev)setTimeout(()=>qOir(),180)}
async function qOir(ev){if(!QR||!QR.q)return;const b=$('#qplay');b&&b.classList.add('on');const d=await OIDO.playEv(ev||QR.q.ev,'nylon');setTimeout(()=>{const x=$('#qplay');x&&x.classList.remove('on')},d*1000+150);return d}
function qDraw(){const{L}=LS,q=QR.q,c=L.c,perdida=!QR.prac&&(c.pct===100&&QR.fallos.length>0||(QR.fallos.length>QR.n-Math.ceil(QR.n*c.pct/100)));
 const lab=k=>{const o=q.opts.find(x=>x[0]===k);return q.lab?q.lab(k):o?o[1]:k};
 const res=QR.answered?(QR.last.ok?`<div class="qok">✓ ¡Bien!${q.self?'':' '+q.why}</div>`:`<div class="qko">✗ Era: <b>${esc(q.ansLab||lab(q.ans))}</b>${q.seq?`<div class="dim">Tú: ${esc(QR.last.k.split('-').map(lab).join(' · '))}</div>`:''}<p>${q.why}</p>${q.alt&&!q.self?`<button class="chip" id="qalt">🔊 Cómo sonaría «${esc(lab(QR.last.k))}»</button> <button class="chip" id="qbien">🔊 La buena otra vez</button>`:''}</div>`):'';
 const cols=q.opts.length>8?'c3':q.opts.length>4?'c2':q.opts.length>2?'c2':'c1';
 $('#qz').innerHTML=`<div class="qhead row"><b>${QR.prac?'Práctica · ':''}Pregunta ${QR.i+1} de ${QR.n}</b><span class="sp"></span><span>✓ ${QR.ok} · ✗ ${QR.fallos.length}</span></div>
  ${perdida?`<div class="dim" style="margin:4px 0">Esta ronda ya no llega al ${c.pct} %: termínala para practicar o vuelve a empezar.</div>`:''}
  <div class="qtxt">${q.txt}</div>${q.tabla?`<details class="qtab" ${QR.tabOpen?'open':''}><summary>Tabla de transporte</summary>${QZ.tablaTransporte()}</details>`:''}${q.fig?`<div class="qfig">${q.fig}</div>`:''}
  ${q.ev?`<div class="row" style="justify-content:center;margin:8px 0"><button class="btn" id="qplay">🔊 Otra vez</button></div>`:''}
  ${q.seq?`<div class="qseq">${[...Array(q.seq)].map((_,i)=>`<span class="${QR.seq[i]!=null?'f':''}">${QR.seq[i]!=null?esc(lab(QR.seq[i])):'·'}</span>`).join('')}</div>`:''}
  <div class="qopts ${cols}">${q.opts.map(([k,t,s],i)=>{let cl='';if(QR.answered){if(k===q.ans&&!q.seq)cl='ok';else if(QR.last&&k===QR.last.k&&!QR.last.ok&&!q.seq)cl='ko'}
   return`<button class="qo ${cl}" data-qo="${esc(k)}" ${QR.answered?'disabled':''}><b>${esc(t)}</b>${s?`<small>${esc(s)}</small>`:''}${i<9&&!q.seq?`<i>${i+1}</i>`:''}</button>`}).join('')}</div>
  ${q.seq&&!QR.answered?`<div class="row" style="justify-content:center"><button class="chip" id="qdel" ${QR.seq.length?'':'disabled'}>⌫ Borrar</button></div>`:''}
  ${res}`;
 const pl=$('#qplay');if(pl)pl.onclick=()=>qOir();const tb=$('#qz .qtab');if(tb&&q.tabla)tb.ontoggle=()=>{QR.tabOpen=tb.open};
 $$('[data-qo]').forEach(b=>b.onclick=()=>qResp(b.dataset.qo));
 const dl=$('#qdel');if(dl)dl.onclick=()=>{QR.seq.pop();qDraw()};
 const al=$('#qalt');if(al)al.onclick=()=>OIDO.playEv(q.alt(QR.last.k),'nylon');const bi=$('#qbien');if(bi)bi.onclick=()=>OIDO.playEv(q.ev,'nylon');
 $('#lbar').innerHTML=QR.answered?`<button class="btn" id="qstop" style="width:64px" aria-label="Terminar">■</button><button class="btn pri play" id="qsig">${QR.i+1>=QR.n?'Ver el resultado':'Siguiente ›'}</button>`
  :`<button class="btn" id="qstop" style="width:64px" aria-label="Terminar">■</button><span class="dim sp" style="text-align:center">Elige una respuesta${q.ev?' · pedal = repetir':''}</span>`;
 const sg=$('#qsig');if(sg)sg.onclick=()=>{QR.i++;qNext()};$('#qstop').onclick=qParar}
function qResp(k){if(!QR||QR.answered)return;const q=QR.q;
 if(q.seq){QR.seq.push(k);if(QR.seq.length<q.seq){qDraw();return}k=QR.seq.join('-')}
 const ok=q.self?k==='ok':k===q.ans;QR.answered=true;QR.last={k,ok};if(ok)QR.ok++;else QR.fallos.push({txt:q.txt,tu:k,ans:q.ansLab||((q.opts.find(x=>x[0]===q.ans)||[])[1]||q.ans)});
 qDraw();if(ok&&q.after)setTimeout(()=>OIDO.playEv(q.after(),'nylon'),250);
 if(ok){const tok=QR;setTimeout(()=>{if(QR===tok&&QR.answered&&QR.last.ok){QR.i++;qNext()}},q.after?2400:q.self?500:1300)}
 else if(q.alt===undefined&&q.ev){}}
async function qParar(){if(!QR)return;OIDO.stopAll();const hechas=QR.i+(QR.answered?1:0);
 if(!hechas){QR=null;qSetup();return}
 const k=await dlg(`<h3>¿Terminar la ronda?</h3><p class="dim" style="margin-top:6px">Llevas ${hechas} de ${QR.n}. Una ronda a medias no cuenta para superarla.</p>`,[['n','Seguir'],['s','Terminar',1]]);
 if(k==='s'){QR=null;qSetup()}}
function qFin(){const{L}=LS,c=L.c,pct=Math.round(QR.ok*100/QR.n),bien=pct>=c.pct;OIDO.stopAll();
 if(QR.prac){const r=QR;QR=null;$('#qz').innerHTML=`<div class="qres ${r.ok>=4?'ok':''}"><b>${r.ok} de ${r.n}</b><div>Práctica terminada (no cuenta).</div></div>`;const nx=PS?PS.st.findIndex(x=>x.fin):-1;
  $('#lbar').innerHTML=`<button class="btn" id="qgo" style="flex:0 0 auto">↻ Otra práctica</button>${nx>=0?'<button class="btn pri play" id="qcomp">Compruébalo ›</button>':''}`;$('#qgo').onclick=()=>qStart(true);const qc=$('#qcomp');if(qc)qc.onclick=()=>psGo(nx);return}
 intento(L,{res:bien?'limpio':'fallo',pct,n:QR.n,ok:QR.ok});
 let st={...stOf(L.id)};if(bien){st.rondas=(st.rondas||0)+1;setSt(L.id,st)}
 const falta=c.rondas>1&&bien&&st.rondas<c.rondas;
 const fl=QR.fallos;QR=null;
 $('#qz').innerHTML=`<div class="qres ${bien?'ok':''}"><b>${pct} %</b><div>${QR===null?'':''}${bien?(falta?`¡Ronda superada! Llevas ${st.rondas} de ${c.rondas}.`:'¡Superado!'):`Hacía falta un ${c.pct} %. Repasa los fallos y vuelve a intentarlo.`}</div></div>
  ${fl.length?`<h3>Fallos</h3><ul class="qfl">${fl.slice(0,12).map(f=>`<li><span>${f.txt.replace(/<[^>]+>/g,'')}</span><b>${esc(f.ans)}</b></li>`).join('')}</ul>`:''}`;
 $('#lbar').innerHTML=`<button class="btn pri play" id="qgo">↻ Otra ronda</button>`;$('#qgo').onclick=()=>qStart();
 if(bien&&!falta&&!sup(L.id))passed();else if(bien&&!falta)toast('Ronda superada')}

/* ======================================================================
   TIPO «pieza»: trabajo por trozos de una obra de la pestaña Piezas (Curso 3)
   ====================================================================== */
const zObra=()=>OBRAS[LS.L.p.obra];
const zBase=()=>{const p=LS.L.p,pz=PIEZAS[p.obra]||{};return p.trabajo?(pz.tempoReal||50):(p.bpm||50)};
const secsOk=o=>o&&o.compases>0&&o.secciones.length>=2&&o.secciones.every(x=>x.nombre&&x.de>=1&&x.a>=x.de&&x.a<=o.compases);
function zCheck(modo,o){if(!o)return'No se encuentra la pieza.';
 if(modo==='secDef')return secsOk(o)?'':'Faltan: el número de compases y al menos 2 secciones con nombre, primer y último compás.';
 if(!(o.compases>0))return'Primero escribe en Piezas cuántos compases tiene la pieza.';
 {const fu=o.rojos.filter(r=>r.c>o.compases).map(r=>r.c);if(fu.length&&['rojos','digit','bucle','rojos3'].includes(modo))return'Hay compases rojos fuera de la pieza ('+fu.join(', ')+'): la pieza tiene '+o.compases+' compases. Corrígelo en Piezas.'}
 if(modo==='rojos')return o.rojos.length||o.sinRojos?'':'Aún no has marcado ningún compás rojo.';
 if(modo==='digit')return!o.rojos.length&&!o.sinRojos?'Primero marca los compases rojos (lección 1.3).':o.rojos.every(r=>r.dig)?'':'Hay compases rojos sin la digitación decidida.';
 if(['bucle','rojos3'].includes(modo))return o.rojos.length?'':'Primero marca los compases rojos en Piezas (lección 1.3).';
 if(['secs3','enlaces','uniones','secMetodo','azar'].includes(modo))return secsOk(o)?'':'Primero divide la pieza en secciones en Piezas (lección 1.2).';
 return''}
function zItems(){const{L}=LS,c=L.c,o=zObra(),N=o.compases,S=o.secciones,b=zBase(),mk=(key,label,de,a,bpm)=>({key,label,de,a:Math.min(N,Math.max(de,a)),bpm:bpm||b});
 const R=o.rojos.slice().sort((x,y)=>x.c-y.c);
 if(c.modo==='bucle'){const r=R[0];return[mk('b'+r.c,`Compás rojo ${r.c}: compases ${r.c}–${r.c+1} + enlace`,r.c,r.c+2)]}
 if(c.modo==='rojos3')return R.map(r=>mk('r'+r.c,`Compás rojo ${r.c}${r.nota?' · '+r.nota:''}`,r.c,r.c+2));
 if(c.modo==='secs3'){const l=S.map(x=>mk((c.clave||'s')+x.id,`Sección ${x.nombre} (${x.de}–${x.a})`,x.de,x.a));return c.inverso?l.reverse():l}
 if(c.modo==='enlaces')return S.slice(0,-1).map((x,i)=>mk('e'+x.id,`Enlace ${x.nombre} → ${S[i+1].nombre} (${x.a}–${S[i+1].de})`,x.a,S[i+1].de));
 if(c.modo==='uniones'){const l=S.slice(0,-1).map((x,i)=>mk('u'+x.id,`${x.nombre} + ${S[i+1].nombre} (${x.de}–${S[i+1].a})`,x.de,S[i+1].a));if(S.length>2)l.push(mk('uall','Todas seguidas (1–'+N+')',1,N));return l}
 if(c.modo==='dias')return[mk('dia','La pieza entera (1–'+N+')',1,N)];
 if(c.modo==='secMetodo'){const st=stOf(L.id),it=st.it||{},base=(PIEZAS[o.id]||{}).tempoReal||50;return S.map(x=>{const k='m'+x.id;return mk(k,`Sección ${x.nombre} (${x.de}–${x.a})`,x.de,x.a,(it[k]||{}).bpm||base)})}
 if(c.modo==='azar'){const st=stOf(L.id),x=S.find(q=>q.id===st.az)||S[0];return[mk('azar',`Sección al azar: ${x.nombre} (${x.de}–${x.a})`,x.de,x.a)]}
 return[]}
function zDone(it,o){if(!it)return false;return!!it.ok}
function zSetup(){const{L,e}=LS,c=L.c,o=zObra(),box=$('#pz'),st=stOf(L.id),err=zCheck(c.modo,o);
 const enlace=o?`<div class="row" style="margin-top:8px"><a class="btn" href="#obra/${o.id}">🎼 ${esc(o.nombre)} en Piezas</a>${tienePart(o)?`<a class="btn" href="#ver/${o.id}${LS&&LS.item?'/'+LS.item.de+'-'+LS.item.a:''}">📄 Ver la partitura</a>`:''}</div>`:'';
 const metro=['beats','tabbox','pvis'].map(i=>$('#'+i));const showMetro=v=>{metro.forEach(x=>x&&(x.hidden=!v));$('.bigc')&&($('.bigc').hidden=!v)};
 if(['secDef','rojos','digit'].includes(c.modo)){showMetro(false);$('#lbar').hidden=true;
  box.innerHTML=(err?`<p>${esc(err)}</p>`:`<p>✓ Hecho en Piezas.</p>${!sup(L.id)&&e!=='lock'?'<button class="btn pri big" id="zok" style="margin-top:8px">Darla por superada</button>':''}`)+enlace+zResumen(o);
  const zb=$('#zok');if(zb)zb.onclick=()=>{intento(L,{res:'limpio'});passed()};return}
 if(err){showMetro(false);$('#lbar').hidden=true;box.innerHTML=`<p>${esc(err)}</p>`+enlace;return}
 $('#lbar').hidden=false;showMetro(true);
 if(c.modo==='azar'&&(!st.az||!o.secciones.some(x=>x.id===st.az))){const x=o.secciones[Math.floor(Math.random()*o.secciones.length)];setSt(L.id,{...stOf(L.id),az:x.id})}
 const its=zItems(),itS=stOf(L.id).it||{};
 let sel=its.find(x=>LS.item&&x.key===LS.item.key&&!zDone(itS[x.key]))||its.find(x=>!zDone(itS[x.key]))||its[0];
 LS.item=sel?{...sel,over:{ts:o.compas,compases:sel.a-sel.de+1,tab:null,partitura:null,acordes:null,dur:0}}:null;
 const prog=c.modo==='dias'?`<p>Días seguidos con una pasada sin parar: <b>${zRacha(st.dias||[])}</b> de ${c.n}</p>`:c.modo==='azar'?`<p>Arranques seguidos bien: ${dots(st.azn||0,c.n)}</p>`:'';
 box.innerHTML=`${prog}<div class="items">${its.map(x=>{const s2=itS[x.key]||{},ok=zDone(s2);return`<button class="itm${ok?' ok':''}${LS.item&&LS.item.key===x.key?' sel':''}" data-zi="${x.key}"><span>${ok?'✓':LS.item&&LS.item.key===x.key?'▶':'·'}</span><span class="sp">${esc(x.label)}${c.modo==='secMetodo'?` · <b>${x.bpm} bpm</b>`:''}</span>${!ok&&c.modo!=='dias'&&c.modo!=='azar'?dots(Math.min(s2.seg||0,c.modo==='secMetodo'?3:c.n),c.modo==='secMetodo'?3:c.n):''}</button>`}).join('')}</div>${enlace}`;
 $$('[data-zi]').forEach(b=>b.onclick=()=>{if(RUN)return;const x=its.find(q=>q.key===b.dataset.zi);LS.item={...x,over:{ts:o.compas,compases:x.a-x.de+1,tab:null,partitura:null,acordes:null,dur:0}};LS.bpm=tgtBpm();zSetup()});
 if(LS.item){if(LS.bpmItem!==LS.item.key||locked())LS.bpm=tgtBpm();LS.bpmItem=LS.item.key}
 pSetup();$('#cinfo').textContent=LS.item?`${LS.item.label} · ${LS.item.a-LS.item.de+1} compases en ${o.compas}`:''}
const pl=(n,a,b)=>n+' '+(n===1?a:b);
function zResumen(o){if(!o)return'';return`<div class="dim" style="margin-top:10px">${o.compases?o.compases+' compases en '+o.compas:'Sin número de compases'} · ${pl(o.secciones.length,'sección','secciones')} · ${pl(o.rojos.length,'compás rojo','compases rojos')}${o.rojos.length?' ('+o.rojos.filter(r=>r.dig).length+' con digitación)':''}</div>`}
const dIso=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function zRacha(dias){const set=new Set(dias);let n=0;const d=new Date();if(!set.has(dIso(d)))d.setDate(d.getDate()-1);while(set.has(dIso(d))){n++;d.setDate(d.getDate()-1)}return n}
function zValor(v,st){const{L}=LS,c=L.c,o=zObra(),it={...(st.it||{})},k=LS.item.key,x={...(it[k]||{})};
 if(c.modo==='dias'){if(v==='limpio'){const d=new Set(st.dias||[]);d.add(hoyISO());st.dias=[...d].sort().slice(-30)}setSt(L.id,st);if(zRacha(st.dias||[])>=c.n)return passed(c.n+' días seguidos tocándola entera sin pararte.');toast(v==='limpio'?'✓ Pasada de hoy apuntada':'Apuntado. Mañana otra pasada',2600);return zSetup()}
 if(c.modo==='azar'){st.azn=v==='limpio'?(st.azn||0)+1:0;const sx=o.secciones[Math.floor(Math.random()*o.secciones.length)];st.az=sx.id;setSt(L.id,st);if(st.azn>=c.n)return passed(c.n+' arranques seguidos desde secciones al azar.');toast('Siguiente sección al azar: '+sx.nombre,2600);LS.item=null;return zSetup()}
 if(c.modo==='secMetodo'){const base=(PIEZAS[o.id]||{}).tempoReal||50,meta=base+c.sube;x.bpm=x.bpm||base;const r=metStep(x,v,meta);it[k]=x;st.it=it;setSt(L.id,st);LS.bpm=x.bpm;
  const sec=o.secciones.find(q=>'m'+q.id===k);if(sec){sec.tempo=x.bpm;obraPut(o)}
  if(o.secciones.every(q=>(it['m'+q.id]||{}).ok))return passed(`Todas las secciones a ${meta} bpm.`);if(r==='ok')toast('✓ Sección en la meta ('+meta+' bpm)',3000);else metToast(r,x);return zSetup()}
 x.seg=v==='limpio'?(x.seg||0)+1:0;if(x.seg>=c.n)x.ok=true;it[k]=x;st.it=it;setSt(L.id,st);
 const its=zItems();if(its.every(q=>(it[q.key]||{}).ok))return passed();if(x.ok){toast('✓ '+LS.item.label+': '+c.n+' limpias',3000);LS.item=null}
 zSetup()}

/* ======================================================================
   PIEZAS: obras con PDF, secciones, compases rojos y tempos
   ====================================================================== */
const OBRA0=[{id:'romance',nombre:'Romance anónimo',compas:'3/4'},{id:'cavatina',nombre:'Cavatina',compas:'4/4'}];
const nuevaObra=o=>({id:o.id||uid('o'),nombre:o.nombre||'Pieza nueva',compas:o.compas||'4/4',compases:0,pdf:null,pdfNombre:'',secciones:[],rojos:[],sinRojos:false,pag:1});
function obraPut(o){OBRAS[o.id]=o;idbPut('obras',o);bump()}
function vPiezas(m){title('Piezas');const L=Object.values(OBRAS);
 m.innerHTML=`<div class="wrap"><p class="dim" style="margin-top:10px">Tus piezas con su partitura en PDF, sus secciones, compases rojos y tempos. La partitura va también en las copias de seguridad.</p>
 ${L.map(o=>{const pz=PIEZAS[o.id]||{};return`<div class="card"><div class="row"><b class="sp">${esc(o.nombre)}</b>${partFalta(o)?'<span class="tag g">⚠️ falta la partitura</span>':o.ed?'<span class="tag">Editor</span>':o.pdf?'<span class="tag">PDF</span>':'<span class="tag g">sin partitura</span>'}</div><div class="dim" style="margin-top:4px">${o.compases?o.compases+' compases en '+o.compas:'compás '+o.compas} · ${pl(o.secciones.length,'sección','secciones')} · ${pl(o.rojos.length,'compás rojo','compases rojos')}${pz.tempoReal?' · tempo real '+pz.tempoReal+' bpm':''}</div>
  <div class="row" style="margin-top:8px"><a class="btn" href="#obra/${o.id}">Editar</a>${tienePart(o)?`<a class="btn pri" href="#ver/${o.id}">📄 Ver partitura</a>`:''}</div></div>`}).join('')}
 <div class="card tap" data-go="canciones"><div class="row"><b class="sp">🎵 Canciones</b><span class="dim">${Object.keys(CANC).length} · ${Object.values(CANC).filter(x=>x.preparada).length} preparadas</span></div><div class="dim" style="margin-top:4px">Tu cancionero para acompañar (Curso 4): letra en cajas de compás, con metrónomo y rasgueo.</div></div>
 <div class="row" style="margin-top:6px"><button class="btn" id="onew">+ Añadir pieza</button><a class="btn" href="#edlista">🎼 Importar del editor de Partituras</a></div></div>`;
 $('#onew').onclick=async()=>{const o=nuevaObra({});obraPut(o);go('obra/'+o.id)}}
function vObra(m,id){const o=OBRAS[id];if(!o){m.innerHTML='<div class="wrap"><div class="card">Pieza no encontrada.</div></div>';return}title(o.nombre,'Piezas');const pz=PIEZAS[o.id]||{};
 m.innerHTML=`<div class="wrap">
 <label class="lb">Nombre</label><input type="text" id="o_n" value="${esc(o.nombre)}" style="width:100%">
 <div class="row" style="margin-top:6px"><label class="chk">Compás <select id="o_c">${['2/4','3/4','4/4','6/8'].map(x=>`<option ${o.compas===x?'selected':''}>${x}</option>`).join('')}</select></label>
 <label class="chk">Compases <input type="number" id="o_k" min="0" max="999" value="${o.compases||''}"></label>
 <label class="chk">Tempo real <input type="number" id="o_t" min="30" max="240" value="${pz.tempoReal||''}"> bpm</label></div>
 ${partFalta(o)?`<div class="card" style="margin-top:10px">⚠️ <b>La partitura de esta pieza no está en este aparato.</b><div class="dim" style="margin-top:4px">Pasa cuando se restaura una copia que no la llevaba (las de antes de la versión 6.3) o se borró aquí. ${o.ed?'Vuelve a importarla desde el archivo .ptbak del editor':'Vuelve a cargar el PDF'}; las secciones, los compases rojos y los tempos se conservan.</div></div>`:''}
 ${edBloque(o)}
 <h3>${o.ed?'O un PDF suelto':'Partitura (PDF)'}</h3>${pdfOk(o)?`<div class="row"><span class="dim sp">${esc(o.pdfNombre||'PDF cargado')}</span><a class="btn pri" href="#ver/${o.id}">📄 Ver</a><button class="btn" id="o_pdf">Cambiar</button><button class="btn s dng" id="o_pdx">Quitar</button></div>`:`<button class="btn" id="o_pdf">Cargar PDF</button>`}<input type="file" id="o_file" accept="application/pdf,.pdf" hidden>
 <h3>Secciones</h3><p class="dim">Trozos de 4 u 8 compases con sentido propio (A1, A2, B1…). ${o.compases?'':'Escribe primero cuántos compases tiene la pieza.'}</p>
 <div id="o_secs">${o.secciones.map((x,i)=>`<div class="srow" data-si="${i}"><input type="text" class="sn" value="${esc(x.nombre)}" placeholder="Nombre"><input type="number" class="sd" value="${x.de||''}" min="1" placeholder="De"><input type="number" class="sa" value="${x.a||''}" min="1" placeholder="A"><span class="dim">${x.tempo?x.tempo+' bpm':''}</span><button class="ic" data-sdel="${i}" aria-label="Borrar">🗑</button></div>`).join('')||'<p class="dim">Sin secciones.</p>'}</div>
 <div class="row" style="margin-top:6px"><button class="btn" id="o_sadd">+ Sección</button>${o.compases?`<button class="btn s" data-auto="4">Repartir de 4 en 4</button><button class="btn s" data-auto="8">De 8 en 8</button>`:''}</div>
 <h3>Compases rojos</h3><p class="dim">Los que te cuestan (cejilla, saltos, cambios difíciles). Marca «digitación» cuando hayas decidido los dedos.</p>
 <div id="o_rojos">${o.rojos.slice().sort((a,b)=>a.c-b.c).map(r=>`<div class="srow"><b style="min-width:48px">${r.c}</b><input type="text" class="rn" data-rc="${r.c}" value="${esc(r.nota||'')}" placeholder="Por qué es difícil"><label class="chk" style="min-height:0"><input type="checkbox" data-rd="${r.c}" ${r.dig?'checked':''}> digitación</label><button class="ic" data-rdel="${r.c}" aria-label="Borrar">🗑</button></div>`).join('')||'<p class="dim">Ninguno.</p>'}</div>
 <div class="row" style="margin-top:6px"><input type="number" id="o_rc" min="1" placeholder="Compás"><button class="btn" id="o_radd">+ Compás rojo</button></div>
 <label class="chk"><input type="checkbox" id="o_sin" ${o.sinRojos?'checked':''}> Esta pieza no tiene compases rojos</label>
 ${OBRA0.some(x=>x.id===o.id)?'':'<div style="margin-top:20px"><button class="btn dng" id="o_del">Borrar esta pieza</button></div>'}</div>`;
 const save=()=>{obraPut(o)};
 $('#o_n').onchange=e=>{o.nombre=e.target.value.trim().slice(0,80)||o.nombre;save();title(o.nombre,'Piezas')};
 $('#o_c').onchange=e=>{o.compas=e.target.value;save()};
 $('#o_k').onchange=e=>{const n=parseInt(e.target.value);o.compases=n>0&&n<1000?n:0;save();const fr=o.compases?o.rojos.filter(r=>r.c>o.compases).length+o.secciones.filter(x=>x.a>o.compases).length:0;if(fr)toast('⚠️ Hay secciones o compases rojos más allá del compás '+o.compases+': revísalos',4000);setTimeout(()=>{if(ROUTE==='obra')vObra(m,id)},0)};
 $('#o_t').onchange=e=>{const n=parseInt(e.target.value);PIEZAS[o.id]={...(PIEZAS[o.id]||{}),tempoReal:n>=30&&n<=240?n:undefined};kvPut('piezas',PIEZAS);bump();toast('Guardado')};
 $('#o_pdf').onclick=()=>$('#o_file').click();
 $('#o_file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(!/pdf$/i.test(f.type)&&!/\.pdf$/i.test(f.name))return toast('Elige un archivo PDF');
  const head=new Uint8Array(await f.slice(0,5).arrayBuffer());if(String.fromCharCode(...head)!=='%PDF-')return toast('Ese archivo no es un PDF válido');
  const pid=o.pdf||uid('pdf');toast('Guardando el PDF…',6e4);
  try{await idbPutMany(['pdfs'],[['pdfs',{id:pid,...(await aBytes(f)),nombre:f.name}]])}catch(er){toast('');await dlg(`<h3>No se pudo guardar el PDF</h3><p class="dim" style="margin-top:6px">${esc(errTxt(er))}</p><p class="dim">No se ha cambiado nada.</p>`,[['ok','Vale',1]]);return}
  o.pdf=pid;o.pdfNombre=f.name;o.pag=1;save();ARCH.add('p:'+pid);PDFC.delete(pid);toast('PDF guardado en este aparato');vObra(m,id)};
 const px=$('#o_pdx');if(px)px.onclick=async()=>{if(await dlg('<h3>¿Quitar el PDF de esta pieza?</h3><p class="dim">Se borra solo de esta app; tu archivo original no cambia.</p>',[['n','Cancelar'],['s','Quitar',1]])!=='s')return;idbDel('pdfs',o.pdf);ARCH.delete('p:'+o.pdf);PDFC.delete(o.pdf);o.pdf=null;o.pdfNombre='';save();vObra(m,id)};
 $$('#o_secs .srow').forEach(r=>{const i=+r.dataset.si,x=o.secciones[i];r.querySelector('.sn').onchange=e=>{x.nombre=e.target.value.trim().slice(0,20);save()};
  r.querySelector('.sd').onchange=e=>{x.de=parseInt(e.target.value)||0;save()};r.querySelector('.sa').onchange=e=>{x.a=parseInt(e.target.value)||0;save()}});
 $$('[data-sdel]').forEach(b=>b.onclick=()=>{o.secciones.splice(+b.dataset.sdel,1);save();vObra(m,id)});
 $('#o_sadd').onclick=()=>{const last=o.secciones[o.secciones.length-1],de=last&&last.a?last.a+1:1;o.secciones.push({id:uid('s'),nombre:'S'+(o.secciones.length+1),de,a:Math.min(o.compases||de+3,de+3)});save();vObra(m,id)};
 $$('[data-auto]').forEach(b=>b.onclick=async()=>{const n=+b.dataset.auto;if(o.secciones.length&&await dlg('<h3>¿Sustituir las secciones?</h3>',[['n','Cancelar'],['s','Sustituir',1]])!=='s')return;o.secciones=[];for(let d=1,i=1;d<=o.compases;d+=n,i++)o.secciones.push({id:uid('s'),nombre:'S'+i,de:d,a:Math.min(o.compases,d+n-1)});save();vObra(m,id)});
 $('#o_radd').onclick=()=>{const c=parseInt($('#o_rc').value);if(!(c>=1)||(o.compases&&c>o.compases))return toast('Escribe un número de compás válido');if(o.rojos.some(r=>r.c===c))return toast('Ese compás ya está');o.rojos.push({c,nota:'',dig:false});o.sinRojos=false;save();vObra(m,id)};
 $$('[data-rc]').forEach(i=>i.onchange=()=>{const r=o.rojos.find(x=>x.c===+i.dataset.rc);r.nota=i.value.trim().slice(0,80);save()});
 $$('[data-rd]').forEach(i=>i.onchange=()=>{const r=o.rojos.find(x=>x.c===+i.dataset.rd);r.dig=i.checked;save()});
 $$('[data-rdel]').forEach(b=>b.onclick=()=>{o.rojos=o.rojos.filter(x=>x.c!==+b.dataset.rdel);save();vObra(m,id)});
 $('#o_sin').onchange=e=>{o.sinRojos=e.target.checked;save()};
 edEnganchar(m,o);
 const od=$('#o_del');if(od)od.onclick=async()=>{if(await dlg(`<h3>¿Borrar «${esc(o.nombre)}»?</h3>`,[['n','Cancelar'],['s','Borrar',1]])!=='s')return;if(o.pdf){idbDel('pdfs',o.pdf);ARCH.delete('p:'+o.pdf)}if(o.ed)edBorrarCopias(o);delete OBRAS[o.id];idbDel('obras',o.id);bump();go('piezas')}}

/* ======================================================================
   FASE 4: partituras del editor de Partituras (solo lectura) → copia de trabajo en Cursos
   Nunca se escribe en la base del editor; el lector está en lib/edlector.js.
   ====================================================================== */
const tienePart=o=>edOk(o)||pdfOk(o);
let EDLM=null;const EDL=async()=>EDLM||(EDLM=await import(new URL('lib/edlector.js',location.href).href));
const EDBC=new Map();function EDBARS(o){if(!o.ed||!EDLM)return[];const k=o.id+':'+(o.ed.updatedAt||0);if(!EDBC.has(k)){try{EDBC.set(k,EDLM?EDLM.compases(o.ed):[])}catch(e){return[]}}return EDBC.get(k)}
const edIdLoc=id=>'ed_'+id;
function edBorrarCopias(o){if(!o||!o.ed)return;(o.ed.pdfs||[]).forEach(p=>{idbDel('pdfs',p);ARCH.delete('p:'+p);PDFC.delete(p)});(o.ed.imgs||[]).forEach(i=>{idbDel('edimgs',i);ARCH.delete('i:'+i)})}
/* trae (o actualiza) una pieza del editor a una obra de Cursos; las secciones y compases rojos de Cursos se conservan */
async function edTraer(c,obraId){const L=await EDL();toast('Guardando la copia…',6e4);
 const P=c.piece,mapP=new Map(c.pdfs.map(x=>[x.id,edIdLoc(x.id)])),mapI=new Map(c.imgs.map(x=>[x.id,edIdLoc(x.id)]));
 const pages=P.pages.map(pg=>{const q=JSON.parse(JSON.stringify(pg));if(q.src&&q.src.kind==='pdf')q.src.pdfId=mapP.get(q.src.pdfId||P.pdfId)||null;
  (q.objs||[]).forEach(ob=>{if(ob.t==='clip'&&ob.src&&ob.src.pdfId)ob.src.pdfId=mapP.get(ob.src.pdfId)||ob.src.pdfId;if(ob.t==='image'&&ob.imgId)ob.imgId=mapI.get(ob.imgId)||ob.imgId});return q});
 /* se escribe todo en Cursos en una transacción; solo después se borran las copias antiguas que ya no se usan */
 const o=obraId?OBRAS[obraId]:nuevaObra({nombre:P.title,compas:(P.practice&&P.practice.ts)||'4/4'}),viejo=o.ed;
 const items=[];try{for(const x of c.pdfs)items.push(['pdfs',{id:mapP.get(x.id),...(await aBytes(x.blob)),nombre:x.nombre}]);for(const x of c.imgs)items.push(['edimgs',{id:mapI.get(x.id),...(await aBytes(x.blob))}]);
  await idbPutMany(['pdfs','edimgs'],items);items.forEach(([n,r])=>ARCH.add((n==='pdfs'?'p:':'i:')+r.id))}catch(e){toast('');await dlg(`<h3>No se pudo guardar la copia</h3><p class="dim" style="margin-top:6px">${esc(errTxt(e))}</p><p class="dim">No se ha cambiado nada.</p>`,[['ok','Vale',1]]);return null}
 const pr=P.practice||{},ed={id:P.id,title:P.title,updatedAt:+P.updatedAt||0,copiada:Date.now(),pages,chords:{...((viejo&&viejo.chords)||{}),...(c.chords||{})},ts:pr.ts||'4/4',bpm:pr.bpm||0,orig:pr.orig||0,pdfs:[...mapP.values()],imgs:[...mapI.values()]};
 o.ed=ed;o.compas=ed.ts;o.pag=Math.min(o.pag||1,pages.length)||1;
 const bars=L.compases(ed).length,antes=o.compases;if(bars)o.compases=bars;obraPut(o);
 if(viejo){const usa=new Set([...ed.pdfs,...ed.imgs]);[...(viejo.pdfs||[])].filter(x=>!usa.has(x)).forEach(x=>{idbDel('pdfs',x);ARCH.delete('p:'+x)});(viejo.imgs||[]).filter(x=>!usa.has(x)).forEach(x=>{idbDel('edimgs',x);ARCH.delete('i:'+x)})}
 PDFC.clear();toast('');
 let aviso='';if(antes&&bars&&antes!==bars&&o.secciones.length)aviso=`<p style="margin-top:6px">⚠️ Antes tenía ${antes} compases y ahora ${bars}. Revisa que las secciones y los compases rojos siguen en su sitio.</p>`;
 if(!bars)aviso+=`<p class="dim" style="margin-top:6px">Esta pieza no tiene compases marcados en el editor (herramienta «Compases»): se verá la partitura, pero el número de compases lo escribes tú.</p>`;
 await dlg(`<h3>✓ ${viejo?'Copia actualizada':'Partitura traída'}</h3><p class="dim" style="margin-top:6px">«${esc(P.title)}» · ${pages.length} hoja${pages.length>1?'s':''}${bars?' · '+bars+' compases':''}. Sale del archivo que elegiste: el editor no se ha tocado.</p>${aviso}`,[['ok','Vale',1]]);
 return o}
let EDF=null;
async function vEdLista(m){title('Importar del editor','Piezas');
 const vinc={};Object.values(OBRAS).forEach(o=>{if(o.ed)vinc[o.ed.id]=o});
 m.innerHTML=`<div class="wrap"><p class="dim" style="margin-top:10px">Cursos no abre los datos del editor: importa el archivo que tú exportas desde él. Así funciona en cualquier aparato.</p>
 <div class="card"><b>1. En el editor de Partituras</b><div class="dim" style="margin-top:4px">En el menú de la pieza elige <b>«Exportar pieza (.ptbak)»</b>. Vale también la copia completa del editor: luego eliges la pieza.</div>
 <b style="display:block;margin-top:10px">2. Aquí</b><div class="row" style="margin-top:6px"><button class="btn pri" id="edpick">📂 Elegir archivo .ptbak</button></div><input type="file" id="edf" accept=".ptbak,application/octet-stream" hidden></div>
 <div id="edres"></div></div>`;
 $('#edpick').onclick=()=>$('#edf').click();
 $('#edf').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;toast('Leyendo el archivo…',6e4);
  try{EDF=await(await EDL()).leerArchivo(f);EDF.nombre=f.name;toast('')}catch(er){EDF=null;toast('');await dlg(`<h3>No se pudo leer</h3><p class="dim">${esc(er.message||er)}</p>`,[['ok','Vale',1]]);return}
  edPintarLista()};
 if(EDF)edPintarLista();
 function edPintarLista(){const r=$('#edres');if(!r||!EDF)return;
  r.innerHTML=`<h3>En «${esc(EDF.nombre)}»</h3>`+EDF.piezas.map((c,i)=>{const p=c.piece,v=vinc[p.id],ts=(p.practice&&p.practice.ts)||'4/4';
   const viejo=v&&(+p.updatedAt||0)<(v.ed.updatedAt||0);
   return`<div class="card edp"><div class="row">${p.thumb?`<img src="${p.thumb}" alt="" class="edth">`:''}<div class="sp"><b>${esc(p.title)}</b><div class="dim">${p.pages.length} hoja${p.pages.length>1?'s':''} · ${c.compases?c.compases+' compases':'sin compases marcados'} · ${ts} · editada el ${fecha(p.updatedAt)}</div>${v?`<div class="dim">✓ Ya está en Cursos como «${esc(v.nombre)}» (copia del ${fecha(v.ed.updatedAt)})</div>`:''}${viejo?'<div style="margin-top:4px">⚠️ Este archivo es más antiguo que la copia que ya tienes.</div>':''}</div></div>
   <div class="row" style="margin-top:8px">${c.falta?'<span class="dim">⚠️ A esta pieza le faltan PDF o imágenes en el archivo (copia ligera). Exporta el archivo de la pieza sola.</span>':v?`<button class="btn pri" data-edup="${i}">Actualizar «${esc(v.nombre)}»</button>`:`<label class="chk">Para <select data-edsel="${i}">${Object.values(OBRAS).filter(o=>!o.ed).map(o=>`<option value="${o.id}" ${o.nombre.toLowerCase().split(' ')[0]===p.title.toLowerCase().split(' ')[0]?'selected':''}>${esc(o.nombre)}</option>`).join('')}<option value="">Una pieza nueva</option></select></label><button class="btn pri" data-edadd="${i}">Importar</button>`}</div></div>`}).join('');
  $$('[data-edadd]').forEach(b=>b.onclick=async()=>{const i=+b.dataset.edadd,sel=$(`[data-edsel="${i}"]`),ob=sel&&sel.value||null;
   if(ob&&OBRAS[ob].pdf&&await dlg(`<h3>«${esc(OBRAS[ob].nombre)}» ya tiene un PDF</h3><p class="dim">Se usará la partitura del editor; el PDF suelto se conserva por si quieres volver a él.</p>`,[['n','Cancelar'],['s','Seguir',1]])!=='s')return;
   const o=await edTraer(EDF.piezas[i],ob);if(o){EDF=null;go('obra/'+o.id)}});
  $$('[data-edup]').forEach(b=>b.onclick=async()=>{const c=EDF.piezas[+b.dataset.edup],o=vinc[c.piece.id];if(!o)return;
   if(edOk(o)&&(+c.piece.updatedAt||0)<(o.ed.updatedAt||0)&&await dlg('<h3>Este archivo es más antiguo</h3><p class="dim">La copia que ya tienes en Cursos es más reciente. ¿Sustituirla igualmente?</p>',[['n','Cancelar'],['s','Sustituir',1]])!=='s')return;
   const r2=await edTraer(c,o.id);if(r2){EDF=null;go('obra/'+o.id)}})}}
function edBloque(o){if(!o.ed)return`<h3>Partitura del editor</h3><p class="dim">Puedes usar una pieza de tu editor de Partituras (con tus anotaciones y sus compases) importando su archivo .ptbak. <a href="#edlista">Importar del editor</a>.</p>`;
 return`<h3>Partitura del editor${edOk(o)?'':' <span class="tag g">⚠️ falta en este aparato</span>'}</h3><div class="card"><b>${esc(o.ed.title)}</b><div class="dim">${pl(o.ed.pages.length,'hoja','hojas')} · ${EDBARS(o).length||'sin'} compases marcados · editada el ${fecha(o.ed.updatedAt)} · importada el ${fecha(o.ed.copiada)}</div>
 <div class="dim" style="margin-top:4px">Si la cambias en el editor, vuelve a exportarla e impórtala aquí con «Actualizar».</div>
 <div class="row" style="margin-top:8px">${edOk(o)?`<a class="btn pri" href="#ver/${o.id}">📄 Ver</a>`:''}<a class="btn${edOk(o)?'':' pri'}" href="#edlista">${edOk(o)?'Actualizar desde un archivo':'Importar otra vez desde el archivo'}</a><button class="btn s dng" id="ed_off">Dejar de usarla</button></div></div>`}
function edEnganchar(m,o){
 const off=$('#ed_off');if(off)off.onclick=async()=>{if(await dlg('<h3>¿Dejar de usar la partitura del editor?</h3><p class="dim">Se borra la copia de Cursos. El editor no cambia.</p>',[['n','Cancelar'],['s','Dejar de usarla',1]])!=='s')return;edBorrarCopias(o);delete o.ed;obraPut(o);vObra(m,o.id)};
 if(o.ed&&!EDLM)EDL().then(()=>{if(ROUTE==='obra')vObra(m,o.id)})}
/* recursos del dibujo: acordes propios, imágenes y recortes (desde las copias de Cursos) */
const IMGU=new Map(),CLIPU=new Map();
async function edPreparar(o){const L=await EDL();await L.acordes(o.ed.chords);
 L.fuentes({img:id=>{if(!IMGU.has(id))IMGU.set(id,new Promise(ok=>{try{const q=db.transaction('edimgs').objectStore('edimgs').get(id);q.onsuccess=()=>{const bl=deBytes(q.result);ok(bl?URL.createObjectURL(bl):null)};q.onerror=()=>ok(null)}catch(e){ok(null)}}));return IMGU.get(id)},
  clip:ob=>{const k=[ob.src.pdfId,ob.src.index,ob.sx,ob.sy,ob.sw,ob.sh].join(':');if(!CLIPU.has(k))CLIPU.set(k,(async()=>{const K=3,d=await pdfDocId(ob.src.pdfId),p=await d.getPage(ob.src.index+1),vp=p.getViewport({scale:K}),pc=document.createElement('canvas');pc.width=Math.floor(vp.width);pc.height=Math.floor(vp.height);const cx=pc.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,pc.width,pc.height);await p.render({canvasContext:cx,viewport:vp}).promise;
   const c=document.createElement('canvas');c.width=Math.max(1,Math.round(ob.sw*K));c.height=Math.max(1,Math.round(ob.sh*K));c.getContext('2d').drawImage(pc,ob.sx*K,ob.sy*K,ob.sw*K,ob.sh*K,0,0,c.width,c.height);pc.width=pc.height=0;return URL.createObjectURL(await new Promise(r=>c.toBlob(r,'image/png')))})().catch(()=>null));return CLIPU.get(k)}});
 VIS.bars=EDBARS(o)}

/* ---------- visor de la partitura: PDF a pantalla completa, pedal para pasar página y metrónomo encima ---------- */
let PDFJS=null;const PDFC=new Map();
async function pdfLib(){if(PDFJS)return PDFJS;const base=new URL('vendor/pdfjs/',location.href).href;PDFJS=await import(base+'pdf.min.js');PDFJS.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.js';return PDFJS}
async function pdfDocId(pid){if(PDFC.has(pid))return PDFC.get(pid);const p=(async()=>{const rec=await new Promise(ok=>{try{const q=db.transaction('pdfs').objectStore('pdfs').get(pid);q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(null)}catch(e){ok(null)}});
 const blb=deBytes(rec);if(!blb)throw new Error('nopdf');const lib=await pdfLib(),base=new URL('vendor/pdfjs/',location.href).href;return lib.getDocument({data:new Uint8Array(await blb.arrayBuffer()),isEvalSupported:false,standardFontDataUrl:base+'standard_fonts/',wasmUrl:base+'wasm/',enableXfa:false}).promise})();
 PDFC.set(pid,p);p.catch(()=>PDFC.delete(pid));return p}
const pdfDoc=o=>pdfDocId(o.pdf);
let VIS=null;
/* rango opcional «de-a» (compases): se resalta y se abre en su hoja */
async function vVer(m,id,rango){const o=OBRAS[id];if(!tienePart(o)){m.innerHTML=`<div class="wrap"><div class="card">${partFalta(o)?'La partitura de esta pieza no está en este aparato.':'Esta pieza no tiene partitura.'} Cárgala en <a href="#obra/${esc(id)}">Piezas › Editar</a> (un PDF o una pieza del editor de Partituras).</div></div>`;return}
 title(o.nombre,edOk(o)?'Partitura del editor':'Partitura');const pz=PIEZAS[o.id]||{},usaEd=edOk(o);if(usaEd)try{await EDL()}catch(e){}
 const rg=/^(\d+)-(\d+)$/.exec(rango||'');
 VIS={o,ed:usaEd,pag:o.pag||1,n:usaEd?o.ed.pages.length:1,bpm:pz.tempoMetodo||pz.tempoReal||(usaEd&&o.ed.bpm)||60,met:null,res:rg?{de:+rg[1],a:+rg[2]}:null,bars:usaEd?EDBARS(o):[]};
 const secs=o.secciones.filter(x=>x.de&&x.a);
 m.innerHTML=`<div class="visor"><div class="vbar"><button class="btn s" data-vv="prev">◀</button><span id="vpg">…</span><button class="btn s" data-vv="next">▶</button>
  ${usaEd&&VIS.bars.length?`<select id="vres" aria-label="Resaltar"><option value="">Resaltar…</option>${VIS.res?`<option value="${VIS.res.de}-${VIS.res.a}" selected>Compases ${VIS.res.de}–${VIS.res.a}</option>`:''}${secs.map(x=>`<option value="${x.de}-${x.a}">Sección ${esc(x.nombre)} (${x.de}–${x.a})</option>`).join('')}</select>`:''}
  <span class="sp"></span><div class="tempo mini"><button data-vv="b-">−</button><span id="vbpm">${VIS.bpm}</span><button data-vv="b+">+</button></div><button class="btn s pri" data-vv="met" id="vmet">▶ Metrónomo</button></div>
  <div class="vpage" id="vpage"><div class="vlay" id="vlay"><canvas id="vcan"></canvas></div><div class="vtap l" data-vv="prev"></div><div class="vtap r" data-vv="next"></div></div>
  <p class="dim" style="text-align:center">Pedal: derecho = página siguiente · izquierdo = anterior. Toca los bordes de la página para pasar.${usaEd?' Los compases rojos se ven en rojo.':''}</p></div>`;
 const vr=$('#vres');if(vr)vr.onchange=()=>{const g=/^(\d+)-(\d+)$/.exec(vr.value);VIS.res=g?{de:+g[1],a:+g[2]}:null;if(VIS.res){const b=VIS.bars[VIS.res.de-1];if(b)VIS.pag=b.pi+1}vRender()};
 if(VIS.res&&usaEd){const b=VIS.bars[VIS.res.de-1];if(b)VIS.pag=b.pi+1}
 try{if(usaEd){await edPreparar(o)}else{const d=await pdfDoc(o);VIS.doc=d;VIS.n=d.numPages}VIS.pag=Math.max(1,Math.min(VIS.pag,VIS.n));await vRender()}
 catch(e){$('#vpage').innerHTML='<p style="padding:20px;color:#111">No se pudo abrir la partitura'+(e.message==='nopdf'?(usaEd?' (falta su PDF en este aparato: vuelve a traerla del editor en Piezas › Editar)':' (no está en este aparato: vuelve a cargarla en Editar)'):'')+'.</p>'}
 wlOn()}
async function vRender(){if(!VIS||ROUTE!=='ver')return;const c=$('#vcan'),lay=$('#vlay'),box=$('#vpage');if(!c||!lay)return;
 let pg,W0,H0,pdfPage=null;
 if(VIS.ed){pg=VIS.o.ed.pages[VIS.pag-1];W0=pg.w;H0=pg.h;if(pg.src&&pg.src.kind==='pdf'){const d=await pdfDocId(pg.src.pdfId);pdfPage=await d.getPage(pg.src.index+1)}}
 else{pdfPage=await VIS.doc.getPage(VIS.pag);const v=pdfPage.getViewport({scale:1});W0=v.width;H0=v.height}
 const W=box.clientWidth,H=Math.max(300,innerHeight-160),k=Math.min(W/W0,(innerWidth>innerHeight?H:1e9)/H0),dpr=devicePixelRatio||1;
 lay.style.width=Math.floor(W0*k)+'px';lay.style.height=Math.floor(H0*k)+'px';
 c.width=Math.floor(W0*k*dpr);c.height=Math.floor(H0*k*dpr);const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
 if(VIS.task)try{VIS.task.cancel()}catch(e){}
 if(pdfPage){const v1=pdfPage.getViewport({scale:1}),vp=pdfPage.getViewport({scale:c.width/v1.width});VIS.task=pdfPage.render({canvasContext:ctx,viewport:vp});try{await VIS.task.promise}catch(e){}}
 const old=lay.querySelector('svg');if(old)old.remove();
 if(VIS.ed){const NS='http://www.w3.org/2000/svg',sv=document.createElementNS(NS,'svg');sv.setAttribute('viewBox',`0 0 ${W0} ${H0}`);sv.setAttribute('preserveAspectRatio','none');sv.setAttribute('class','vsvg');
  const hl=document.createElementNS(NS,'g'),R=new Set(VIS.o.rojos.map(r=>r.c));
  VIS.bars.forEach((b,i)=>{if(b.pi!==VIS.pag-1)return;const n=i+1,enR=VIS.res&&n>=VIS.res.de&&n<=VIS.res.a;if(!enR&&!R.has(n))return;
   const r=document.createElementNS(NS,'rect');r.setAttribute('x',b.x);r.setAttribute('y',b.y);r.setAttribute('width',b.w);r.setAttribute('height',b.h);r.setAttribute('class',enR?'hl-sel':'hl-rojo');hl.append(r);
   const t=document.createElementNS(NS,'text');t.setAttribute('x',b.x+2);t.setAttribute('y',b.y+9);t.setAttribute('class','hl-num');t.textContent=n;hl.append(t)});
  try{(await EDL()).pintar(sv,pg)}catch(e){}sv.append(hl);lay.append(sv)}
 $('#vpg').textContent=VIS.pag+' / '+VIS.n;VIS.o.pag=VIS.pag;idbPut('obras',VIS.o);$('#main').scrollTop=0}
function vPag(d){if(!VIS||(!VIS.doc&&!VIS.ed))return;const p=Math.max(1,Math.min(VIS.n,VIS.pag+d));if(p!==VIS.pag){VIS.pag=p;vRender()}}
/* metrónomo continuo del visor (mismos sonidos que las lecciones) */
async function vMet(on){const b=$('#vmet');if(!on){if(VIS&&VIS.met){clearInterval(VIS.met.tm);try{VIS.met.bus.gain.setTargetAtTime(0,SND.actx().currentTime,.02)}catch(e){}VIS.met=null}if(b){b.textContent='▶ Metrónomo';b.classList.add('pri')}return}
 const ac=SND.actx();try{await ac.resume()}catch(e){}await SND.load();const bus=ac.createGain();bus.connect(SND.out);const n=nBeats(VIS.o.compas||'4/4');
 const M={bus,next:ac.currentTime+.1,beat:0};M.tm=setInterval(()=>{while(M.next<ac.currentTime+.15){SND.metro(M.beat===0?2:1,M.next,bus);M.next+=60/VIS.bpm;M.beat=(M.beat+1)%n}},25);VIS.met=M;if(b){b.textContent='■ Parar';b.classList.remove('pri')}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-vv]');if(!b||!VIS)return;const a=b.dataset.vv;
 if(a==='prev')vPag(-1);else if(a==='next')vPag(1);else if(a==='met')vMet(!VIS.met);
 else if(a==='b-'||a==='b+'){VIS.bpm=Math.max(30,Math.min(240,VIS.bpm+(a==='b+'?5:-5)));$('#vbpm').textContent=VIS.bpm}});
addEventListener('resize',()=>{if(ROUTE==='ver'){clearTimeout(vRender.t);vRender.t=setTimeout(vRender,200)}});

/* ---------- pantalla encendida mientras se practica ---------- */
let WL=null;async function wlOn(){try{if('wakeLock' in navigator&&!WL){WL=await navigator.wakeLock.request('screen');WL.addEventListener('release',()=>WL=null)}}catch(e){}}
function wlOff(){try{WL&&WL.release()}catch(e){}WL=null}

/* ======================================================================
   PEDAL Y TECLADO
   Derecho (→ ↓ Av Pág Intro Espacio) = empezar / limpio / toque · Izquierdo (← ↑ Re Pág) = fallo / toque
   ====================================================================== */
const K_DER=['ArrowRight','ArrowDown','PageDown','Enter',' '],K_IZQ=['ArrowLeft','ArrowUp','PageUp'];
const KNAME={ArrowRight:'Flecha derecha',ArrowLeft:'Flecha izquierda',ArrowUp:'Flecha arriba',ArrowDown:'Flecha abajo',PageDown:'Avanzar página',PageUp:'Retroceder página',Enter:'Intro',' ':'Espacio'};
document.addEventListener('keydown',e=>{
 if(ROUTE==='pedal'){pedalShow(e);return}
 if(ROUTE==='ver'&&!OVK){if(e.repeat)return;if(K_DER.includes(e.key)){e.preventDefault();vPag(1)}else if(K_IZQ.includes(e.key)){e.preventDefault();vPag(-1)}return}
 const tg=(e.target.tagName||'').toLowerCase();if(['input','select','textarea'].includes(tg)&&e.key!=='Escape')return;
 const der=K_DER.includes(e.key),izq=K_IZQ.includes(e.key);
 if(OVK){if(e.repeat)return;if(der&&OVK.limpio){e.preventDefault();OVK.limpio()}else if(izq&&OVK.fallo){e.preventDefault();OVK.fallo()}else if(e.key==='Escape'&&OVK.Escape)OVK.Escape();return}
 if(ROUTE!=='lec'||!LS)return;
 if(esQuiz(LS.L)){if(e.repeat||OVK)return;if(QR&&QR.q){if(QR.answered){if(der){e.preventDefault();$('#qsig')&&$('#qsig').click()}return}
  if(/^[1-9]$/.test(e.key)&&!QR.q.seq){const o=QR.q.opts[+e.key-1];if(o){e.preventDefault();qResp(o[0])}return}
  if(der||izq){e.preventDefault();if(QR.q.ev)qOir();return}}else if(der&&$('#qgo')){e.preventDefault();$('#qgo').click()}return}
 if(RUN&&RUN.its&&RUN.on){if(e.key==='Escape'){stopAll();return}if(e.repeat||['Shift','Control','Alt','Meta','Tab'].includes(e.key))return;e.preventDefault();tapAt(e.timeStamp);return}
 if(e.repeat)return;
 if(RUN){if(der||izq||e.key==='Escape'){e.preventDefault();stopAll()}return}
 if(der){e.preventDefault();startLesson()}});

/* ======================================================================
   MÁS: ajustes, pedal, ideas, copia, apuntes
   ====================================================================== */
function vMas(m){title('Más');
 m.innerHTML=`<div class="wrap"><div class="menu">
  <a href="#ajustes"><span>⚙️</span><b>Ajustes</b>›</a>
  <a href="#pedal"><span>🦶</span><b>Prueba del pedal</b>›</a>
  <a href="#glosario"><span>📚</span><b>Glosario</b>›</a>
  <a href="#fichas"><span>🃏</span><b>Fichas de repaso</b>›</a>
  <a href="#ideas"><span>💡</span><b>Ideas de mejora</b><span class="dim">${IDEAS.filter(i=>!i.done).length||''}</span>›</a>
  <a href="#copia"><span>💾</span><b>Copia de seguridad</b>›</a>
 </div>
 <h3>Instalar</h3><p class="dim" id="instT">En el móvil o la tablet: menú del navegador (⋮) → «Instalar app» o «Añadir a pantalla de inicio».</p><button class="btn pri" id="inst" hidden>Instalar como app</button>
 <h3>Acerca de</h3><p class="dim">Cursos de guitarra · versión ${VER}. Tus datos se guardan solo en este navegador, en su propia base de datos (cursosDB); no toca los datos de tus otras apps. Funciona sin conexión una vez instalada.</p>
 <p class="dim ver">Sonidos: MuseScore_General (licencia MIT).</p></div>`;
 if(matchMedia('(display-mode: standalone)').matches)$('#instT').textContent='Ya la estás usando instalada ✓';
 if(BIP)$('#inst').hidden=false;$('#inst').onclick=async()=>{if(!BIP)return;BIP.prompt();try{await BIP.userChoice}catch(e){}BIP=null;$('#inst').hidden=true}}
let BIP=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();BIP=e;const b=$('#inst');if(b)b.hidden=false});

function vAjustes(m){title('Ajustes');
 const sel=(k,opts)=>`<div class="seg">${opts.map(([v,t])=>`<button data-a="${k}" data-v="${v}" class="${String(A[k])===String(v)?'sel':''}">${t}</button>`).join('')}</div>`;
 m.innerHTML=`<div class="wrap">
 <h3>Tiempo de práctica diario</h3>
 <div class="row"><label class="chk">Con guitarra <input type="number" id="minG" min="5" max="240" value="${A.minG}"> min</label><label class="chk">Sin guitarra <input type="number" id="minT" min="0" max="240" value="${A.minT}"> min</label></div>
 <p class="dim">La pantalla Hoy reparte este tiempo entre los cursos activos.</p>
 <h3>Cursos activos</h3>${CAT.map(c=>`<label class="chk"><input type="checkbox" data-act="${c.id}" ${A.activos.includes(c.id)?'checked':''}> Curso ${c.num}. ${esc(c.titulo)}${c.file?'':' <span class="dim">(sin contenido aún)</span>'}</label>`).join('')}
 <h3>Metrónomo</h3>${sel('sM',[['clic','Clic y campana'],['taco','Taco de madera'],['aro','Aro de caja']])}
 <label class="lb">Volumen del metrónomo</label><input type="range" id="vM" min="0" max="1" step=".05" value="${A.vM}">
 <div class="row" style="margin-top:8px"><button class="btn s" id="testM">▶ Probar</button></div>
 <h3>Toques en las lecciones de ritmo</h3>
 <label class="chk"><input type="checkbox" id="tapSnd" ${A.tapSnd?'checked':''}> Sonido al tocar el botón grande o el pedal</label>
 <label class="lb">Margen para contar un toque «a tiempo»</label>${sel('margen',[['normal','Normal (45 ms)'],['amplio','Amplio (70 ms)']])}
 <p class="dim" style="margin-top:6px">Con «amplio» es más fácil en pantallas táctiles lentas. El criterio de cada lección no cambia.</p>
 <label class="lb">Calibración de tus toques: ${A.cal} ms</label><div class="row"><button class="btn" id="cal">Calibrar</button>${A.cal?'<button class="btn s" id="cal0">Poner a 0</button>':''}</div>
 <h3>Acordes y canciones</h3><label class="lb">Cifrado de los acordes en las canciones y las cajas</label>${sel('notacion',[['es','Español (Do, Lam)'],['en','Americano (C, Am)']])}
 <p class="dim" style="margin-top:6px">Las canciones se pueden escribir de las dos formas: esto solo cambia cómo se ven.</p>
 <h3>Apariencia</h3>${sel('theme',[['auto','Automática'],['light','Clara'],['dark','Oscura']])}
 </div>`;
 $$('[data-a]').forEach(b=>b.onclick=()=>{const k=b.dataset.a;A[k]=b.dataset.v;savA();applyTheme();vAjustes(m)});
 ['minG','minT'].forEach(k=>$('#'+k).onchange=e=>{const n=parseInt(e.target.value);if(n>=0&&n<=240){A[k]=n;savA();toast('Guardado')}});
 $$('[data-act]').forEach(c=>c.onchange=()=>{const s=new Set(A.activos);c.checked?s.add(c.dataset.act):s.delete(c.dataset.act);A.activos=CAT.map(x=>x.id).filter(x=>s.has(x));savA();if(SES&&!SES.run&&!SES.bloques.some(x=>x.estado!=='pend')){SES=plan(SES.modo,SES.min);savSes()}});
 $('#vM').onchange=e=>{A.vM=+e.target.value;savA()};$('#tapSnd').onchange=e=>{A.tapSnd=e.target.checked;savA()};
 $('#testM').onclick=async()=>{const ac=SND.actx();try{await ac.resume()}catch(e){}await SND.load();const t=ac.currentTime+.05;[0,.5,1,1.5].forEach((x,i)=>SND.metro(i===0?2:1,t+x))};
 $('#cal').onclick=calibrar;const c0=$('#cal0');if(c0)c0.onclick=()=>{A.cal=0;savA();vAjustes(m)}}
async function calibrar(){const ac=SND.actx();try{await ac.resume()}catch(e){}await SND.load();
 ov(`<h3>Calibrar</h3><p class="dim">Toca el botón a la vez que cada clic (12 clics). No mires el botón: escucha.</p><button id="calpad" style="width:100%;height:130px;margin-top:12px;border:0;border-radius:16px;background:var(--ac);color:var(--on);font-size:1.3rem;font-weight:800;touch-action:none">TOCA</button><div class="end"><button class="btn" id="calx">Cancelar</button></div>`,{});
 const beat=.75,t0=ac.currentTime+.6,clicks=[],taps=[];for(let i=0;i<12;i++){clicks.push(t0+i*beat);SND.hit('clic',t0+i*beat,A.vM||.8)}
 $('#calpad').addEventListener('pointerdown',e=>{e.preventDefault();taps.push(SND.ctxAt(e.timeStamp))});
 const res=await new Promise(ok=>{const tm=setTimeout(()=>ok('fin'),(.6+12*beat+.6)*1000);$('#calx').onclick=()=>{clearTimeout(tm);ok('x')}});ovClose();if(res==='x')return;
 const diffs=[];clicks.slice(2).forEach(c=>{let b=null;taps.forEach(t=>{if(Math.abs(t-c)<.3&&(b===null||Math.abs(t-c)<Math.abs(b-c)))b=t});if(b!==null)diffs.push(b-c)});
 if(diffs.length<6){await dlg('<h3>No ha salido</h3><p class="dim" style="margin-top:6px">Hacen falta al menos 6 toques cerca de los clics. Prueba otra vez.</p>',[['ok','Vale',1]]);return}
 diffs.sort((a,b)=>a-b);A.cal=Math.round(diffs[diffs.length>>1]*1000);savA();
 await dlg(`<h3>Calibrado: ${A.cal} ms</h3><p class="dim" style="margin-top:6px">${Math.abs(A.cal)<15?'Tus toques coinciden con el sonido.':A.cal>0?'Tocas (o te llega el sonido) '+A.cal+' ms tarde: lo descuento al puntuar.':'Tocas '+(-A.cal)+' ms antes: lo descuento al puntuar.'}</p>`,[['ok','Vale',1]]);if(ROUTE==='ajustes')render()}

function vPedal(m){title('Prueba del pedal');
 m.innerHTML=`<div class="wrap"><p style="margin-top:10px">Conecta el pedal por Bluetooth y pisa cada lado. Aquí verás qué tecla envía y qué hará en las lecciones.</p>
 <div class="card"><div class="key" id="pk">Pisa el pedal…</div><p class="dim" id="pd" style="text-align:center"></p></div>
 <h3>Cómo lo usa la app</h3>
 <p class="dim">• <b>Lado derecho</b> (→, ↓, Av Pág, Intro o Espacio): empezar el ejercicio y, al acabar, marcar <b>Limpio</b>.<br>• <b>Lado izquierdo</b> (←, ↑ o Re Pág): marcar <b>Fallo</b>.<br>• Mientras suena el metrónomo, cualquier lado lo para.<br>• En las lecciones de ritmo, mientras tocas, cada pisada es un toque.</p>
 <p class="dim" style="margin-top:8px">El Tavsou tiene 5 modos. El más cómodo aquí es el de flechas izquierda/derecha o el de Re Pág/Av Pág, porque cada lado hace una cosa distinta. Si un lado no aparece aquí, cambia de modo en el pedal.</p></div>`}
function pedalShow(e){if(['Shift','Control','Alt','Meta','Tab'].includes(e.key))return;e.preventDefault();const k=$('#pk'),d=$('#pd');if(!k)return;
 k.textContent=KNAME[e.key]||e.key;d.textContent=K_DER.includes(e.key)?'Lado derecho: empezar · Limpio · toque':K_IZQ.includes(e.key)?'Lado izquierdo: Fallo · toque':'Esta tecla solo sirve como toque en las lecciones de ritmo.'}

let IDRAFT='';
function vIdeas(m){title('Ideas de mejora');const L=IDEAS.slice().sort((a,b)=>(a.done-b.done)||(b.date-a.date));
 m.innerHTML=`<div class="wrap"><textarea id="ideain" placeholder="Escribe una idea… (admite varias líneas)">${esc(IDRAFT)}</textarea><div class="row" style="margin-top:8px"><button class="btn pri" id="iadd">Guardar idea</button></div>
 ${L.map(i=>`<div class="card ${i.done?'done':''}" data-i="${i.id}"><div class="idea">${esc(i.text)}</div><div class="row" style="margin-top:8px"><span class="dim sp">${fecha(i.date)}${i.done?' · implementada':''}</span><button class="btn s" data-ia="tog">${i.done?'↺ Pendiente':'✓ Implementada'}</button><button class="btn s" data-ia="ed" aria-label="Editar">✎</button><button class="btn s dng" data-ia="del" aria-label="Borrar">🗑</button></div></div>`).join('')||'<p class="dim" style="margin-top:12px">Aún no hay ideas.</p>'}</div>`;
 $('#ideain').oninput=e=>IDRAFT=e.target.value;
 $('#iadd').onclick=()=>{const t=$('#ideain').value.trim();if(!t)return toast('Escribe la idea primero');const it={id:uid('i'),text:t.slice(0,4000),done:false,date:Date.now()};IDEAS.push(it);idbPut('ideas',it);IDRAFT='';bump();vIdeas(m);toast('Idea guardada')};
 $$('[data-ia]').forEach(b=>b.onclick=async()=>{const card=b.closest('[data-i]'),it=IDEAS.find(x=>x.id===card.dataset.i),a=b.dataset.ia;
  if(a==='tog'){it.done=!it.done;idbPut('ideas',it);bump();vIdeas(m)}
  else if(a==='del'){if(await dlg('<h3>¿Borrar la idea?</h3>',[['n','Cancelar'],['s','Borrar',1]])==='s'){IDEAS=IDEAS.filter(x=>x!==it);idbDel('ideas',it.id);bump();vIdeas(m)}}
  else if(a==='ed'){card.innerHTML=`<textarea>${esc(it.text)}</textarea><div class="row" style="margin-top:6px;justify-content:flex-end"><button class="btn" data-x="c">Cancelar</button><button class="btn pri" data-x="s">Guardar</button></div>`;
   card.querySelector('[data-x="c"]').onclick=()=>vIdeas(m);card.querySelector('[data-x="s"]').onclick=()=>{const v=card.querySelector('textarea').value.trim();if(v){it.text=v.slice(0,4000);idbPut('ideas',it);bump()}vIdeas(m)}}})}

/* ---------- copia de seguridad: archivo (cifrado o en abierto) y Drive (lib/puente.js), siempre manual ---------- */
const APPS=[APP],FN='cursos';
const bkObj=()=>({app:APP,v:2,ver:VER,date:new Date().toISOString(),data:{ajustes:A,piezas:PIEZAS,ses:SES,progreso:Object.values(PROG),intentos:INT,ideas:IDEAS,sesiones:SESS,obras:Object.values(OBRAS),fichas:FICH,canciones:Object.values(CANC)}});
function dlJSON(o,name){const u=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
async function expJSON(){if(!confirm('Esta copia NO va cifrada: tu progreso y tus ideas quedan legibles. Guárdala en un sitio seguro. ¿Descargarla en abierto?'))return;const o=await bkCompleta();dlJSON(o,'cursos_v'+VER+'_completa_abierta_'+o.date.slice(0,10)+'.json');BK={t:Date.now(),n:0};kvPut('bk',BK);toast('Copia descargada')}
/* superposición que usa el bloque del puente */
function show(html){ovClose();$('#shBody').innerHTML=html;$('#sh').hidden=false}
function closeSh(){$('#shBody').querySelectorAll('input').forEach(i=>i.value='');$('#shBody').innerHTML='';$('#sh').hidden=true;DX=null}
/* enganches del bloque SP */
const okIdea=i=>i&&typeof i.id==='string'&&typeof i.text==='string';
const bkData=o=>o&&o.app===APP&&o.data&&typeof o.data==='object'?o.data:o;
/* las partituras (PDF y recortes del editor) de las piezas van en la copia, en base64 */
async function bkArchivos(){const out=[],vis=new Set();for(const o of Object.values(OBRAS))for(const k of archDe(o)){if(vis.has(k))continue;vis.add(k);
 const s=k[0]==='p'?'pdfs':'edimgs',id=k.slice(2),r=await idbGet(s,id),bl=deBytes(r);if(!bl)continue;out.push({s,id,type:bl.type,nombre:(r&&r.nombre)||'',b64:ab2b64(await bl.arrayBuffer())})}return out}
async function bkCompleta(){const o=JSON.parse(JSON.stringify(bkObj()));if(A.bkPdf!==false)o.data.archivos=await bkArchivos();return o}
async function spData(){return bkCompleta()}
/* hay datos propios que perder (para la copia previa y el aviso de copia) */
const esObra0=o=>OBRA0.some(x=>x.id===o.id)&&!o.secciones.length&&!o.rojos.length&&!o.pdf&&!o.ed&&!o.compases;
const hayDatos=()=>Object.keys(PROG).length>0||INT.length>0||IDEAS.length>0||SESS.length>0||Object.values(CANC).some(x=>!x.ejemplo)||Object.values(OBRAS).some(o=>!esObra0(o))||Object.keys(PIEZAS).length>0||Object.keys(FICH).length>0;
/* resumen de lo que lleva una copia (se enseña antes de restaurar) */
function spResumen(o){const d=bkData(o)||{},ob=Array.isArray(d.obras)?d.obras.filter(x=>x&&!(OBRA0.some(y=>y.id===x.id)&&!(x.secciones||[]).length&&!(x.rojos||[]).length&&!x.pdf&&!x.ed&&!x.compases)):[],ar=Array.isArray(d.archivos)?d.archivos:null,ids=new Set((ar||[]).map(a=>(a.s==='pdfs'?'p:':'i:')+a.id));
 const conP=ob.filter(x=>archDe(x).length&&archDe(x).every(k=>ids.has(k))).length,sinP=ob.filter(x=>archDe(x).length&&!archDe(x).every(k=>ids.has(k))).length;
 const sup=(d.progreso||[]).filter(p=>p&&p.estado==='superada').length,kc=(d.canciones||[]).filter(x=>x&&!x.ejemplo).length,mb=ar?ar.reduce((a,x)=>a+(x.b64||'').length*.75,0)/1048576:0;
 return`Lleva: ${sup} lecciones superadas, ${(d.intentos||[]).length} intentos, ${(d.sesiones||[]).length} días de práctica, ${ob.length} pieza${ob.length===1?'':'s'}${conP?` (${conP} con su partitura${mb>=.05?', '+mb.toLocaleString('es-ES',{maximumFractionDigits:1})+' MB':''})`:''}, ${kc} canciones tuyas y ${(d.ideas||[]).length} ideas.${sinP?`\n⚠️ ${sinP} pieza${sinP===1?'':'s'} sin partitura en la copia: ${ar?'no estaba en el aparato donde se hizo':'es una copia de antes de la versión 6.3'}. Si este aparato la tiene, se conserva.`:''}`}
const okArch=a=>a&&(a.s==='pdfs'||a.s==='edimgs')&&typeof a.id==='string'&&a.id&&typeof a.b64==='string';
function spValid(o){const d=bkData(o);return!!d&&typeof d==='object'&&Array.isArray(d.progreso)&&Array.isArray(d.intentos)&&Array.isArray(d.ideas)&&d.ideas.every(okIdea)&&(d.sesiones===undefined||Array.isArray(d.sesiones))&&(d.canciones===undefined||Array.isArray(d.canciones))&&(d.obras===undefined||Array.isArray(d.obras))&&(d.archivos===undefined||Array.isArray(d.archivos)&&d.archivos.every(okArch))}
async function spHas(){return hayDatos()}
async function spApply(o){const d=bkData(o);stopAll(true);let errArch='';
 if(Array.isArray(d.archivos)&&d.archivos.length){toast('Restaurando las partituras…',6e4);try{const items=d.archivos.filter(okArch).map(a=>[a.s,{id:a.id,buf:b642ab(a.b64),type:a.type||(a.s==='pdfs'?'application/pdf':'application/octet-stream'),size:Math.floor(a.b64.length*.75),...(a.s==='pdfs'?{nombre:String(a.nombre||'').slice(0,200)}:{})}]);
  for(let i=0;i<items.length;i+=8)await idbPutMany(['pdfs','edimgs'],items.slice(i,i+8))}catch(e){errArch=errTxt(e)}toast('')}
 A={...DEF,...(d.ajustes&&typeof d.ajustes==='object'?d.ajustes:{})};PIEZAS=d.piezas&&typeof d.piezas==='object'?d.piezas:{};SES=d.ses&&typeof d.ses==='object'?d.ses:null;
 PROG={};d.progreso.filter(p=>p&&typeof p.id==='string').forEach(p=>PROG[p.id]=p);INT=d.intentos.filter(x=>x&&typeof x.id==='string');
 IDEAS=d.ideas.map(i=>({id:String(i.id),text:String(i.text).slice(0,4000),done:!!i.done,date:+i.date||Date.now()}));SESS=(d.sesiones||[]).filter(x=>x&&typeof x.id==='string');
 if(Array.isArray(d.obras)){const okO=d.obras.filter(o=>o&&typeof o.id==='string'&&Array.isArray(o.secciones)&&Array.isArray(o.rojos));await idbClear('obras');OBRAS={};okO.forEach(o=>{OBRAS[o.id]={...nuevaObra(o),...o};idbPut('obras',OBRAS[o.id])});OBRA0.forEach(x=>{if(!OBRAS[x.id]){OBRAS[x.id]=nuevaObra(x);idbPut('obras',OBRAS[x.id])}})}
 if(Array.isArray(d.canciones)){await idbClear('canciones');CANC={};d.canciones.filter(okCanc).forEach(o=>{CANC[o.id]={...nuevaCanc({}),...o,texto:String(o.texto).slice(0,20000),titulo:String(o.titulo).slice(0,80)};idbPut('canciones',CANC[o.id])})}
 for(const n of ['progreso','intentos','ideas','sesiones'])await idbClear(n);
 Object.values(PROG).forEach(p=>idbPut('progreso',p));INT.forEach(x=>idbPut('intentos',x));IDEAS.forEach(x=>idbPut('ideas',x));SESS.forEach(x=>idbPut('sesiones',x));
 FICH=d.fichas&&typeof d.fichas==='object'?d.fichas:{};savA();kvPut('piezas',PIEZAS);kvPut('ses',SES);kvPut('fichas',FICH);BK={t:Date.now(),n:0};kvPut('bk',BK);
 /* si la copia trae las partituras, sobran las de este aparato que ya no usa ninguna pieza (restaurar = sustituir) */
 await archCargar();if(Array.isArray(d.archivos)&&!errArch){const usa=new Set(Object.values(OBRAS).flatMap(archDe));[...ARCH].filter(k=>!usa.has(k)).forEach(k=>{idbDel(k[0]==='p'?'pdfs':'edimgs',k.slice(2));ARCH.delete(k)})}
 PDFC.clear();EDBC.clear();IMGU.clear();CLIPU.clear();applyTheme();render();
 const faltan=Object.values(OBRAS).filter(partFalta).map(x=>'«'+x.nombre+'»');
 if(errArch||faltan.length)setTimeout(()=>dlg(`<h3>Copia restaurada${errArch?' (sin partituras)':''}</h3>${errArch?`<p class="dim" style="margin-top:6px">No se pudieron guardar las partituras: ${esc(errArch)}</p>`:''}${faltan.length?`<p style="margin-top:6px">Falta la partitura de ${esc(faltan.join(', '))}. Cárgala otra vez en Piezas (las secciones, compases rojos y tempos sí se han restaurado).</p>`:''}`,[['ok','Vale',1]]),400)}
async function spDone(){BK={t:Date.now(),n:0};kvPut('bk',BK)}
function vCopia(m){title('Copia de seguridad');
 m.innerHTML=`<div class="wrap"><p style="margin-top:10px">La copia guarda tu progreso, tus intentos, tus sesiones, tus piezas (secciones, compases rojos, tempos y su partitura), tus canciones, tus ajustes y tus ideas. El contenido de los cursos viene con la app y no hace falta copiarlo.</p>
 <div class="card" id="bkres" style="margin-top:8px"><span class="dim">Calculando qué lleva la copia…</span></div>
 <label class="chk"><input type="checkbox" id="bkPdf" ${A.bkPdf!==false?'checked':''}> Incluir las partituras (PDF) en la copia</label>
 <p class="dim" style="margin-top:8px">Última copia: ${BK.t?fecha(BK.t):'nunca'} · cambios sin copiar: ${BK.n||0}. Las copias son siempre manuales: tú decides cuándo subir y cuándo restaurar.</p>
 ${drvUI()}
 <div class="sec"><b>Archivo</b><p class="dim" style="margin-top:4px">Restaurar acepta copias cifradas (.gdc) y en abierto (.json, también las de la versión 1). Antes de sustituir nada se descarga una copia previa.</p>
 <div class="tools" style="margin-top:8px"><button class="btn" id="imp">Restaurar desde un archivo</button><button class="btn" id="expo">Descargar en abierto (.json)</button></div></div>
 <h3>Aviso al entrar</h3><div class="row"><span>Proponer copia si pasa</span><input type="number" id="bkM" min="1" max="24" value="${A.bkM}"><span>mes(es) o hay</span><input type="number" id="bkC" min="1" max="999" value="${A.bkC}"><span>cambio(s) sin copiar.</span></div>
 <h3>Si cambias de aparato</h3><p class="dim">En el aparato donde has practicado: «Subir copia ahora». En el otro: «Ver copias y restaurar». Así no se mezclan datos entre el móvil y la tablet.</p></div>`;
 $('#imp').onclick=()=>$('#impf').click();$('#expo').onclick=async()=>{await expJSON();vCopia(m)};
 ['bkM','bkC'].forEach(k=>$('#'+k).onchange=e=>{const n=parseInt(e.target.value);if(n>=1&&n<=999){A[k]=n;savA();toast('Guardado')}});
 $('#bkPdf').onchange=e=>{A.bkPdf=e.target.checked;savA();vCopia(m)};
 (async()=>{let mb=0;if(A.bkPdf!==false)for(const k of new Set(Object.values(OBRAS).flatMap(archDe))){const r=await idbGet(k[0]==='p'?'pdfs':'edimgs',k.slice(2));if(r)mb+=(r.size||(r.buf&&r.buf.byteLength)||0)/1048576}
  const b=$('#bkres');if(!b||ROUTE!=='copia')return;const d=bkObj().data;b.innerHTML=spResumen({app:APP,data:{...d,archivos:undefined}}).replace(/\n.*$/s,'').replace(/^Lleva:/,'<b>Ahora la copia lleva:</b>')+(A.bkPdf!==false&&mb>=.05?` Partituras: ${mb.toLocaleString('es-ES',{maximumFractionDigits:1})} MB.`:'')+(Object.values(OBRAS).some(partFalta)?'<div class="dim" style="margin-top:4px">⚠️ Hay piezas sin su partitura en este aparato: esas irán sin ella.</div>':'')})()}
$('#impf').onchange=e=>impSp(e);
function bkBanner(){const w=$('#bkw');if(!w||bkBanner.no)return;if(!hayDatos())return;
 const meses=BK.t?(Date.now()-BK.t)/(30.44*864e5):1e9;if(meses<A.bkM&&(BK.n||0)<A.bkC)return;
 w.innerHTML=`<div id="bk">💾 ${BK.t?'Tu última copia es del '+fecha(BK.t):'Aún no has hecho ninguna copia'}${BK.n?' y hay '+BK.n+' cambio'+(BK.n>1?'s':'')+' sin copiar':''}.<div class="row" style="margin-top:8px"><button class="btn s" id="bkno">Ahora no</button>${spOn()?'<button class="btn s" id="bkdl">Descargar cifrada</button><button class="btn s pri" id="bkup">☁️ Subir a Drive</button>':'<button class="btn s pri" id="bkdl">Descargar copia cifrada</button>'}</div></div>`;
 $('#bkno').onclick=()=>{bkBanner.no=true;w.innerHTML=''};$('#bkdl').onclick=async()=>{await expSp();w.innerHTML=''};const u=$('#bkup');if(u)u.onclick=async()=>{await drvUp();w.innerHTML=''}}

/* ---------- apuntes del curso (se guardan como PDF con Imprimir) ---------- */
async function vApuntes(m,id){const C=await curso(id);if(!C){m.innerHTML='<div class="wrap"><div class="card">Curso sin contenido.</div></div>';return}
 title('Apuntes','Curso '+C.num);document.title=`Apuntes - Curso ${C.num} - ${C.corto}`;
 const W=Math.min(760,m.clientWidth-40);let h=`<div class="noprint wrap"><p class="dim" style="margin-top:8px">Pulsa «Guardar como PDF» y en la ventana de impresión elige «Guardar como PDF» como impresora.</p><div class="row" style="margin:8px 0"><button class="btn pri" id="print">🖨 Guardar como PDF</button></div></div>
 <div class="apu"><h1>Curso ${C.num}. ${esc(C.titulo)}</h1><p class="dim">Apuntes generados por la app Cursos de guitarra · ${fecha(Date.now())}</p>
 <h2>Objetivo</h2><p>${esc(C.objetivo)}</p><p><span class="k">Requisitos:</span> ${esc(C.requisitos)}</p><p>${esc(C.rutina)}</p>
 <h3>Cómo funciona el curso</h3>${C.comoSeUsa.map(p=>`<p>${esc(p)}</p>`).join('')}`;
 for(const N of C.niveles){h+=`<h2>Nivel ${N.n}. ${esc(N.titulo)}</h2>${N.tema&&N.tema.length?`<div class="tema">${temaHTML(N)}</div>`:''}`;
  for(const L of C.lecciones.filter(x=>x.nivel===N.n)){h+=`<div class="lcn"><h3>${esc(L.num)} ${esc(L.titulo)}</h3>${L.explicacion.map(x=>`<p>${esc(x)}</p>`).join('')}<p><span class="k">Ejercicio:</span> ${esc(L.ejercicio)}</p><p><span class="k">Superado cuando:</span> ${esc(L.criterio)}</p>${aprApuntes(L)}${masHTML(L)}`;
   let v='';const p=L.p;
   if(L.tipo==='ritmo'){try{const ex=p.patrones?PART.fixedEx(p.meter,p.patrones):G.generate({meter:p.meter,measures:p.compases||4,keys:p.keys,rnd:seedRnd(parseInt(L.num.replace('.',''))||7)});const r=PART.render(ex,W,{count:true,maxPL:4});v+=`<div class="score" style="width:100%">${r.html}</div>${p.patrones?'':'<p class="dim">Ejemplo: la app genera uno distinto en cada vuelta.</p>'}`}catch(e){}}
   const parts=[p.partitura,...((L.c.pasos||[]).map(x=>x.partitura))].filter(Boolean);
   [...new Set(parts)].forEach(pt=>v+=`<div class="snip">${PART.snippetSVG(pt,p.ts||'4/4')}</div>`);
   const chs=[...(p.acordes||[]),...((L.c.pasos||[]).flatMap(x=>x.acordes||[]))];if(chs.length)v+=`<div class="chords">${[...new Set(chs)].map(a=>`<div class="chd">${DIAG.chord(a)}</div>`).join('')}</div>`;
   if(p.diagrama)v+=DIAG.mastil(p.diagrama);
   if(L.tipo==='rasgueo'&&window.RAS){const pats=[...new Set([p.patron,...((L.c.pasos||[]).map(x=>x.patron))].filter(Boolean))];pats.forEach(k=>{const P=RAS.PAT[k];if(P)v+=`<div style="width:100%"><p class="dim">${esc(P.n)}${P.ts!=='4/4'?' ('+P.ts+')':''}</p>${RAS.lineaSVG(k)}<div class="rleys">${RAS.leyenda(k)}</div></div>`})}
   const tabs=[p.tab,...((L.c.pasos||[]).map(x=>x.tab))].filter(Boolean),vistos=new Set();
   tabs.forEach((t,i)=>{const k=JSON.stringify(t);if(vistos.has(k))return;vistos.add(k);const d=document.createElement('div');d.className='tabbox';document.body.appendChild(d);d.style.width=W+'px';
    try{drawTab(d,parseTab(t),((L.c.pasos||[])[i-1]||{}).ts||p.ts||'4/4');const ttl=i>0&&L.c.pasos?`<p class="dim">${esc(L.c.pasos[i-1].t)}</p>`:'';v+=`<div style="width:100%">${ttl}${d.innerHTML}</div>`}catch(e){}d.remove()});
   if(L.tipo==='test'){try{const q=QZ.gen(p,{i:0},'test'),a=q.ansLab||((q.opts.find(o=>o[0]===q.ans)||[])[1]||q.ans);v+=`<div class="qap"><p class="dim">Ejemplo de pregunta:</p><p>${q.txt}</p>${q.fig?`<div class="qfig">${q.fig}</div>`:''}<p><span class="k">Respuesta:</span> ${esc(a)}. ${q.why}</p></div>`}catch(e){}}
   if(p.tabla)v+=`<div style="width:100%">${QZ.tablaTransporte()}</div>`;
   if(L.tipo==='oido'&&p.gen==='intervalo')v+=`<table class="ttab"><tr><th>Intervalo</th><th>Semitonos</th><th>Canción de referencia (${p.dir==='desc'?'bajando':'subiendo'})</th></tr>${p.items.map(k=>`<tr><td>${OIDO.IV[k]}</td><td>${k}</td><td>${esc(OIDO.REF_DEF[(p.dir==='desc'?'d':'a')+k]||'—')}</td></tr>`).join('')}</table>`;
   if(L.tipo==='oido'&&p.gen==='acorde')v+=`<table class="ttab"><tr><th>Acorde</th><th>Notas (semitonos)</th><th>Cómo suena</th></tr>${p.items.map(k=>`<tr><td>${OIDO.ACO[k].n}</td><td>${OIDO.ACO[k].s.join('-')}</td><td>${esc(OIDO.ACO[k].f)}</td></tr>`).join('')}</table>`;
   if(L.c.items)v+=`<ul style="margin-left:20px">${L.c.items.map(x=>`<li>☐ ${esc(x)}</li>`).join('')}</ul>`;
   if(v)h+=`<div class="vis">${v}</div>`;h+='</div>'}}
 const FF=C.niveles.filter(N=>N.fichas&&N.fichas.length);if(FF.length)h+=`<h2>Fichas de repaso</h2>${FF.map(N=>`<h3>Nivel ${N.n}</h3><dl class="fx">${N.fichas.map(f=>`<dt>${esc(f.q)}</dt><dd>${esc(f.a)}</dd>`).join('')}</dl>`).join('')}`;
 if(C.glosario&&C.glosario.length)h+=`<h2>Glosario</h2><dl class="fx">${C.glosario.slice().sort((a,b)=>a.t.localeCompare(b.t,'es')).map(g=>`<dt>${esc(g.t)}</dt><dd>${esc(g.d)}</dd>`).join('')}</dl>`;
 m.innerHTML=h+'</div>';$('#print').onclick=()=>window.print()}

/* ======================================================================
   TEORÍA AMPLIADA (Fase 5.1): tema de cada nivel, glosario y fichas de repaso
   ====================================================================== */
let FICH={};   // repaso de fichas: {clave:{b:caja 0-4, t:último repaso}}
const parrafos=a=>(a||[]).map(x=>`<p>${esc(x)}</p>`).join('');
const lista=(t,a)=>a&&a.length?`<h4>${t}</h4><ul class="ul">${a.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'';
/* en los apuntes: los bloques de «Aprende» que se pueden imprimir (texto, tablas, diagramas, mástil, tablatura y pentagrama) */
function aprApuntes(L){if(!L.aprende||!window.APR)return'';const bl=L.aprende.filter(b=>!['paso','oir','reto'].includes(b.t));if(!bl.length)return'';const d=document.createElement('div');APR.render(d,bl);d.querySelectorAll('button.chip,[data-mplay],[data-pplay],[data-tplay]').forEach(x=>x.remove());return`<div class="aprap">${d.innerHTML}</div>`}
function masHTML(L){const x=L.mas;if(!x)return'';return`${x.fondo?`<h4>A fondo</h4>${parrafos(x.fondo)}`:''}${lista('Ejemplos',x.ejemplos)}${lista('Errores típicos',x.errores)}${lista('Consejos',x.consejos)}`}
const temaHTML=N=>(N.tema||[]).map(s=>`<h3>${esc(s.h)}</h3>${parrafos(s.p)}`).join('');
async function vTema(m,cid,n){const C=await curso(cid),N=C&&C.niveles.find(x=>x.n===+n);if(!N){m.innerHTML='<div class="wrap"><div class="card">Tema no encontrado.</div></div>';return}
 title('Tema del nivel '+N.n,'Curso '+C.num);const ls=C.lecciones.filter(x=>x.nivel===N.n),i=C.niveles.indexOf(N);
 m.innerHTML=`<div class="wrap teo"><h2>Nivel ${N.n}. ${esc(N.titulo)}</h2><p class="dim">Curso ${C.num} · ${esc(C.titulo)} · lectura de unos ${Math.max(2,Math.round(temaHTML(N).replace(/<[^>]+>/g,'').split(/\s+/).length/180))} min</p>
  ${temaHTML(N)||'<p class="dim">Este nivel aún no tiene tema de lectura.</p>'}
  <h3>Las lecciones de este nivel</h3><div>${ls.map(L=>`<button class="ll ${sup(L.id)?'ok':''}" data-go="lec/${L.id}"><span class="st">${sup(L.id)?'✓':'▶'}</span><span class="nm">${esc(L.num)} · ${esc(L.titulo)}</span></button>`).join('')}</div>
  <div class="row" style="margin-top:12px">${N.fichas&&N.fichas.length?`<button class="btn pri" data-go="fichas/${cid}/${N.n}">🃏 Fichas de repaso del nivel</button>`:''}<button class="btn" data-go="glosario/${cid}">📚 Glosario</button></div>
  <div class="row" style="margin-top:8px">${i>0?`<button class="btn s" data-go="tema/${cid}/${C.niveles[i-1].n}">‹ Nivel ${C.niveles[i-1].n}</button>`:''}${i<C.niveles.length-1?`<button class="btn s" data-go="tema/${cid}/${C.niveles[i+1].n}">Nivel ${C.niveles[i+1].n} ›</button>`:''}</div></div>`}
async function glosarioDe(ids){const out=[];for(const id of ids){const C=await curso(id);if(C&&C.glosario)C.glosario.forEach(g=>out.push({...g,c:C.num,cid:id}))}return out.sort((a,b)=>a.t.localeCompare(b.t,'es'))}
async function vGlosario(m,cid){const ids=cid?[cid]:CAT.filter(c=>c.file).map(c=>c.id),G=await glosarioDe(ids);title('Glosario',cid?'Curso '+CAT.find(c=>c.id===cid).num:'Todos los cursos');
 m.innerHTML=`<div class="wrap"><input type="search" id="gq" placeholder="Buscar un término…" style="margin-top:10px;width:100%">
  ${cid?`<p class="dim" style="margin-top:6px"><a href="#glosario">Ver el glosario de todos los cursos</a></p>`:''}<div id="gl"></div></div>`;
 const pinta=()=>{const q=($('#gq').value||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,''),norm=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  const L=G.filter(g=>!q||norm(g.t+' '+g.d).includes(q));
  $('#gl').innerHTML=L.length?L.map(g=>`<div class="glo"><b>${esc(g.t)}</b><p>${esc(g.d)}</p><a class="dim" href="#lec/${g.lec}">Curso ${g.c} · lección ${esc(g.lec.split('-')[1])} ›</a></div>`).join(''):'<p class="dim">Ningún término coincide.</p>'};
 $('#gq').oninput=pinta;pinta()}
/* fichas: de un nivel, de un curso o de todos los activos; primero las que tocan repasar */
async function fichasDe(cid,n){const ids=cid?[cid]:CAT.filter(c=>c.file&&A.activos.includes(c.id)).map(c=>c.id),out=[];
 for(const id of ids){const C=await curso(id);if(!C)continue;C.niveles.forEach(N=>{if(n&&N.n!==+n)return;(N.fichas||[]).forEach((f,i)=>out.push({k:`${id}.${N.n}.${i}`,q:f.q,a:f.a,o:`Curso ${C.num} · nivel ${N.n}`}))});
  if(!n)(C.glosario||[]).forEach(g=>out.push({k:`${id}.g.${g.t}`,q:`¿Qué es «${g.t}»?`,a:g.d,o:`Curso ${C.num} · glosario`}))}
 const due=f=>{const s=FICH[f.k];if(!s)return 0;return s.t+[0,1,3,7,21][Math.min(s.b,4)]*864e5};
 return out.sort((a,b)=>due(a)-due(b)||Math.random()-.5)}
let FX=null;
async function vFichas(m,cid,n){const F=await fichasDe(cid,n);title('Fichas de repaso',cid?'Curso '+CAT.find(c=>c.id===cid).num+(n?' · nivel '+n:''):'Cursos activos');
 if(!F.length){m.innerHTML='<div class="wrap"><div class="card">No hay fichas aquí todavía.</div></div>';return}
 FX={F:F.slice(0,20),i:0,ok:0,vuelta:false};fDraw()}
function fDraw(){const m=$('#main');if(!FX)return;const f=FX.F[FX.i];
 if(!f){m.innerHTML=`<div class="wrap"><div class="qres ok" style="margin-top:14px"><b>${FX.ok} / ${FX.F.length}</b><div>fichas que te sabías</div></div><p class="dim">Las que no te sabías volverán antes. Las que sí, cada vez más espaciadas (1, 3, 7 y 21 días).</p><div class="row"><button class="btn pri" id="fotra">↻ Otra tanda</button><button class="btn" data-go="hoy">Volver a Hoy</button></div></div>`;$('#fotra').onclick=()=>render();return}
 m.innerHTML=`<div class="wrap"><div class="row" style="margin-top:10px"><b>Ficha ${FX.i+1} de ${FX.F.length}</b><span class="sp"></span><span class="dim">${esc(f.o)}</span></div>
  <button class="ficha${FX.vuelta?' v':''}" id="fcard"><span class="fq">${esc(f.q)}</span>${FX.vuelta?`<span class="fa">${esc(f.a)}</span>`:'<span class="dim">Piénsalo y toca para ver la respuesta</span>'}</button>
  ${FX.vuelta?`<div class="row" style="margin-top:10px"><button class="btn sp" data-fr="0">✗ No me la sabía</button><button class="btn pri sp" data-fr="1">✓ Me la sabía</button></div>`:''}</div>`;
 $('#fcard').onclick=()=>{if(!FX.vuelta){FX.vuelta=true;fDraw()}};
 $$('[data-fr]').forEach(b=>b.onclick=()=>fResp(b.dataset.fr==='1'))}
function fResp(bien){const f=FX.F[FX.i],s=FICH[f.k]||{b:0,t:0};s.b=bien?Math.min(4,s.b+1):0;s.t=Date.now();FICH[f.k]=s;kvPut('fichas',FICH);bump();if(bien)FX.ok++;FX.i++;FX.vuelta=false;fDraw()}

/* ---------- clics de navegación genéricos ---------- */
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){e.preventDefault();go(g.dataset.go)}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(b)setTimeout(()=>b.blur(),0)});

/* ---------- arranque ---------- */
const arrancar=async()=>{{const m=$('#main');if(m&&!m.innerHTML.trim())m.innerHTML='<div class="wrap"><p class="dim" style="margin-top:20px;text-align:center">Cargando…</p></div>'}try{await idbOpen();const kv={};(await idbAll('kv')).forEach(r=>kv[r.id]=r.v);
  A={...DEF,...(kv.ajustes||{})};if(kv.ajustes&&!A.f5){A.f5=1;['c09','c10'].forEach(x=>{if(!A.activos.includes(x))A.activos.push(x)});kvPut('ajustes',A)}PIEZAS=kv.piezas||{};FICH=kv.fichas&&typeof kv.fichas==='object'?kv.fichas:{};BK=kv.bk||{t:0,n:0};SES=kv.ses||null;SESS=await idbAll('sesiones');(await idbAll('obras')).forEach(o=>OBRAS[o.id]=o);OBRA0.forEach(x=>{if(!OBRAS[x.id]){OBRAS[x.id]=nuevaObra(x);idbPut('obras',OBRAS[x.id])}});
  (await idbAll('progreso')).forEach(p=>PROG[p.id]=p);INT=(await idbAll('intentos')).sort((a,b)=>a.fecha-b.fecha);IDEAS=await idbAll('ideas');await cancLoad();await archCargar()}
 catch(e){DBEST='error';DBERR=errTxt(e);dbAviso()}
 applySnd();applyTheme();await spLoad();await Promise.all(CAT.filter(c=>c.file).map(c=>Promise.race([curso(c.id),new Promise(r=>setTimeout(r,8000))])));LISTO=true;render();SND.load();if(SES&&SES.run&&SES.fecha===hoyISO())tick();
 try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
 if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})};
/* se espera a que estén cargados todos los scripts (puente.js va detrás) */
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arrancar,{once:true});else arrancar();
