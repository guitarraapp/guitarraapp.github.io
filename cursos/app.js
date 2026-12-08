/* Cursos de guitarra · app principal (Fase 1).
   Datos solo en IndexedDB propia «cursosDB». No abre ni toca las bases de datos de otras apps. */
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const APP='cursos',VER='2.0.0';
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* ---------- catálogo de cursos (el contenido vive en cursos/*.json) ---------- */
const CAT=[
 {id:'c01',num:1,titulo:'Técnica de guitarra clásica',llega:'Fase 3'},
 {id:'c02',num:2,titulo:'Ritmo y tempo: tocar con metrónomo',file:'cursos/c02-ritmo.json'},
 {id:'c03',num:3,titulo:'Cómo estudiar una pieza (con Romance)',llega:'Fase 3'},
 {id:'c04',num:4,titulo:'Acompañar canciones'},
 {id:'c05',num:5,titulo:'Fingerstyle'},
 {id:'c06',num:6,titulo:'Rumba y flamenco'},
 {id:'c07',num:7,titulo:'Bossa nova y bolero'},
 {id:'c08',num:8,titulo:'Rock (módulo del blues)'},
 {id:'c09',num:9,titulo:'Armonía práctica',llega:'Fase 5'},
 {id:'c10',num:10,titulo:'Oído',llega:'Fase 5'},
 {id:'c11',num:11,titulo:'Blues en guitarra eléctrica'}
];
const CC={};
async function curso(id){if(CC[id])return CC[id];const m=CAT.find(c=>c.id===id);if(!m||!m.file)return null;
 try{const j=await fetch(m.file).then(r=>r.json());CC[id]=j;return j}catch(e){return null}}

/* ---------- datos (IndexedDB) ---------- */
let db;const STORES=['kv','progreso','intentos','ideas','sesiones'];
const idbOpen=()=>new Promise((ok,ko)=>{if(!window.indexedDB)return ko(0);const r=indexedDB.open('cursosDB',2);r.onupgradeneeded=()=>STORES.forEach(n=>r.result.objectStoreNames.contains(n)||r.result.createObjectStore(n,{keyPath:'id'}));r.onsuccess=()=>{db=r.result;ok()};r.onerror=()=>ko(r.error)});
const idbAll=n=>new Promise(ok=>{try{const q=db.transaction(n).objectStore(n).getAll();q.onsuccess=()=>ok(q.result||[]);q.onerror=()=>ok([])}catch(e){ok([])}});
const idbPut=(n,o)=>{try{db&&db.transaction(n,'readwrite').objectStore(n).put(JSON.parse(JSON.stringify(o)))}catch(e){}};
const idbDel=(n,id)=>{try{db&&db.transaction(n,'readwrite').objectStore(n).delete(id)}catch(e){}};
const idbClear=n=>new Promise(ok=>{try{const t=db.transaction(n,'readwrite');t.objectStore(n).clear();t.oncomplete=()=>ok();t.onerror=()=>ok()}catch(e){ok()}});
const DEF={minG:60,minT:30,activos:['c01','c02','c03'],sM:'clic',vM:.8,sR:'taco_agudo',vR:.9,tapSnd:true,cal:0,margen:'normal',theme:'auto',bkM:1,bkC:1};
let A={...DEF},PROG={},INT=[],IDEAS=[],PIEZAS={},BK={t:0,n:0},SES=null,SESS=[];
const kvPut=(id,v)=>idbPut('kv',{id,v});
const savA=()=>{kvPut('ajustes',A);applySnd()};
const bump=()=>{BK.n=(BK.n||0)+1;kvPut('bk',BK)};
function applySnd(){SND.sM=A.sM;SND.vM=A.vM;SND.sR=A.sR;SND.vR=A.vR}
const applyTheme=()=>{A.theme==='auto'?document.documentElement.removeAttribute('data-theme'):document.documentElement.dataset.theme=A.theme};

/* ---------- utilidades de interfaz ---------- */
function toast(t,ms=2600){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',ms)}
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
function estados(C){let cur=null;return C.lecciones.map((L,i)=>{const ok=sup(L.id),open=i===0||sup(C.lecciones[i-1].id);let e=ok?'ok':open?'cur':'lock';if(e==='cur'){if(cur)e='lock';else cur=L.id}return{L,e}})}
const actual=C=>C.lecciones.find((L,i)=>!sup(L.id)&&(i===0||sup(C.lecciones[i-1].id)));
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
async function render(){const h=location.hash.slice(1)||'hoy',[r,arg]=h.split('/');
 stopAll(true);ovClose();ROUTE=r;const m=$('#main');m.scrollTop=0;
 const top=['hoy','cursos','progreso','mas'].includes(r);$('#hback').hidden=top;$('#tabs').hidden=r==='lec';$('#lbar').hidden=r!=='lec';$('#hsub').textContent='';
 $$('#tabs a').forEach(a=>a.classList.toggle('sel',a.dataset.tab===(top?r:r==='curso'||r==='apuntes'?'cursos':'mas')));
 document.title='Cursos de guitarra';
 try{
  if(r==='hoy')await vHoy(m);
  else if(r==='cursos')vCursos(m);
  else if(r==='progreso')vProgreso(m);
  else if(r==='curso')await vCurso(m,arg);
  else if(r==='lec')await vLec(m,arg);
  else if(r==='apuntes')await vApuntes(m,arg);
  else if(r==='mas')vMas(m);
  else if(r==='ajustes')vAjustes(m);
  else if(r==='pedal')vPedal(m);
  else if(r==='ideas')vIdeas(m);
  else if(r==='copia')vCopia(m);
  else{location.hash='hoy'}
 }catch(e){m.innerHTML=`<div class="wrap"><div class="card">No se ha podido mostrar esta pantalla. ${esc(e.message)}</div></div>`}}
const title=(t,s)=>{$('#ht').textContent=t;$('#hsub').textContent=s||''};
$('#hback').onclick=()=>{if(history.length>1)history.back();else go('hoy')};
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
 const sup=[];conC.forEach(C=>C.lecciones.forEach(L=>{if(PROG[L.id]&&PROG[L.id].estado==='superada')sup.push(L)}));
 const ultima=SESS.map(s=>s.id).sort().pop(),pausa=ultima&&diasEntre(ultima,hoyISO())>=3;
 if(modo==='g'){
  add({tipo:'calent',titulo:'Afinar y calentar',sub:'Afina con el Afinador y calienta los dedos despacio (la rutina del Curso 1 llegará con su contenido).',min:take(min>=30?5:3)});
  if(pausa&&sup.length){const L=sup.slice().sort((a,b)=>(PROG[b.id].fecha||0)-(PROG[a.id].fecha||0))[0];add({tipo:'repaso',titulo:'Retomar: '+L.num+' '+L.titulo,sub:'Llevas unos días sin practicar: repasa lo último que superaste.',lec:L.id,min:take(5)})}
  const c2=CC.c02&&A.activos.includes('c02')?actual(CC.c02):null;
  if(c2)add({tipo:'lec',titulo:'Curso 2 · '+c2.num+' '+c2.titulo,sub:c2.criterio,lec:c2.id,min:take(min>=45?10:5)});
  conC.filter(C=>C.id!=='c02').slice(0,2).forEach(C=>{const L=actual(C);if(L&&rest>=5)add({tipo:'lec',titulo:'Curso '+C.num+' · '+L.num+' '+L.titulo,sub:L.criterio,lec:L.id,min:take(10)})});
  const rep=sup.filter(L=>!B.some(b=>b.lec===L.id)).sort((a,b)=>lastTry(a.id)-lastTry(b.id)||(PROG[a.id].fecha||0)-(PROG[b.id].fecha||0))[0];
  if(rep&&rest>=5)add({tipo:'repaso',titulo:'Repaso: '+rep.num+' '+rep.titulo,sub:'Una lección ya superada que hace tiempo que no tocas.',lec:rep.id,min:take(5)});
  if(rest>=5){const pz=PIEZAS.romance||{},t=pz.tempoMetodo||pz.tempoReal;add({tipo:'pieza',titulo:'Pieza: Romance',sub:(t?`Con metrónomo a ${t} bpm. `:'')+'Empieza por los compases que más te cuestan; después, la pieza seguida.',bpm:t||50,min:take(rest)})}
  else if(rest>0&&B.length)B[B.length-1].min+=rest;
 }else{
  const c2=CC.c02&&A.activos.includes('c02')?actual(CC.c02):null;
  if(c2)add({tipo:'lectura',titulo:'Leer la lección actual',sub:c2.num+' '+c2.titulo+': explicación y ejercicio, sin prisa.',lec:c2.id,min:take(5)});
  const rit=c2&&c2.tipo==='ritmo'?c2:sup.filter(L=>L.tipo==='ritmo').sort((a,b)=>lastTry(a.id)-lastTry(b.id))[0];
  if(rit&&rest>=5)add({tipo:rit===c2?'lec':'repaso',titulo:(rit===c2?'Ritmo: ':'Repaso de ritmo: ')+rit.num+' '+rit.titulo,sub:'Se hace sin guitarra: tocando el botón grande o el pedal.',lec:rit.id,min:take(10)});
  if(rest>=5)add({tipo:'mental',titulo:'Repaso mental de Romance',sub:'Mira la partitura y cántala por dentro contando los pulsos («1-si-llo»), sin la guitarra.',min:take(5)});
  if(rest>=5)add({tipo:'apuntes',titulo:'Apuntes del Curso 2',sub:'Lee las próximas lecciones. La teoría y el oído (Cursos 9 y 10) llegarán en la Fase 5.',curso:'c02',min:take(rest)});
  else if(rest>0&&B.length)B[B.length-1].min+=rest;
 }
 return{fecha:hoyISO(),modo,min,bloques:B,run:null}}
function sesHoy(){if(!SES||SES.fecha!==hoyISO()){SES=plan(SES&&SES.fecha===hoyISO()?SES.modo:'g',A.minG);savSes()}return SES}
const bloqueAct=()=>SES&&SES.run?SES.bloques[SES.run.i]:null;
const restMs=()=>{const r=SES&&SES.run;if(!r)return 0;return r.pausa!=null?r.pausa:Math.max(0,r.endAt-Date.now())};
function sesStart(i){const b=SES.bloques[i];if(!b)return;SES.run={i,endAt:Date.now()+b.min*6e4,beep:false,t0:Date.now()};savSes();wlOn();tick()}
function sesPausa(){const r=SES.run;if(!r)return;if(r.pausa!=null){r.endAt=Date.now()+r.pausa;r.pausa=null}else r.pausa=Math.max(0,r.endAt-Date.now());savSes();tick()}
/* bloque hecho: se guarda en el registro del día lo que de verdad se ha practicado */
function sesHecho(saltar){const r=SES.run,b=bloqueAct();if(!b)return;const usado=Math.round((b.min*6e4-restMs())/6e4);
 b.estado=saltar?'saltado':'hecho';if(!saltar&&usado>0)regSes(b,usado);
 const nx=SES.bloques.findIndex(x=>x.estado==='pend');SES.run=null;savSes();if(nx>=0){sesStart(nx);toast('Siguiente: '+SES.bloques[nx].titulo,3000)}else{wlOff();toast('🎉 Sesión de hoy terminada',3500)}if(ROUTE==='hoy')render();else tick()}
function regSes(b,min){const id=SES.fecha;let s=SESS.find(x=>x.id===id);if(!s){s={id,min:0,bloques:[]};SESS.push(s)}s.min+=min;s.bloques.push({t:b.titulo,tipo:b.tipo,min,modo:SES.modo});idbPut('sesiones',s);bump()}
/* reloj de la sesión: pita una vez al acabar el bloque, también si estás dentro de una lección */
let TICK=null;function tick(){clearInterval(TICK);if(!SES||!SES.run){$$('.sesbar').forEach(x=>x.remove());return}
 const f=()=>{if(!SES||!SES.run){clearInterval(TICK);return}const ms=restMs(),b=bloqueAct();
  if(ms<=0&&!SES.run.beep&&SES.run.pausa==null){SES.run.beep=true;savSes();if(!RUN)SND.fin();toast('⏰ Tiempo del bloque cumplido: «'+b.titulo+'»',4000)}
  $$('[data-sesclock]').forEach(x=>x.textContent=ms>0?fmt(ms/1000):'0:00 ✓');
  const sb=$('.sesbar');if(ROUTE==='lec'&&!sb)sesBar();};
 f();TICK=setInterval(f,500)}
function sesBar(){if(ROUTE!=='lec'||!SES||!SES.run)return;const b=bloqueAct(),n=SES.bloques.length;const d=document.createElement('div');d.className='sesbar';
 d.innerHTML=`<span>Sesión · ${SES.run.i+1}/${n} · <b data-sesclock>${fmt(restMs()/1000)}</b>${SES.run.pausa!=null?' (en pausa)':''}</span><button class="btn s" data-ses="hoy">Ver sesión</button><button class="btn s pri" data-ses="hecho">✓ Siguiente</button>`;
 $('#main').prepend(d)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ses]');if(!b)return;const a=b.dataset.ses,i=+b.dataset.i;
 if(a==='hoy')go('hoy');else if(a==='hecho')sesHecho(false);else if(a==='saltar')sesHecho(true);else if(a==='pausa'){sesPausa();render()}
 else if(a==='start'){const nx=SES.bloques.findIndex(x=>x.estado==='pend');if(nx>=0){sesStart(nx);render()}}
 else if(a==='abrir'){const x=SES.bloques[i]||bloqueAct();if(x.lec)go('lec/'+x.lec);else if(x.curso)go('apuntes/'+x.curso)}
 else if(a==='up'||a==='down'){const B=SES.bloques,j=a==='up'?i-1:i+1;if(j<0||j>=B.length||SES.run&&(SES.run.i===i||SES.run.i===j))return;[B[i],B[j]]=[B[j],B[i]];savSes();render()}
 else if(a==='skip'){const x=SES.bloques[i];if(x&&!(SES.run&&SES.run.i===i)){x.estado=x.estado==='saltado'?'pend':'saltado';savSes();render()}}
 else if(a==='modo'){if(SES.run&&!confirm('Hay un bloque en marcha. ¿Rehacer la sesión?'))return;SES=plan(b.dataset.m,b.dataset.m==='g'?A.minG:A.minT);savSes();tick();render()}
 else if(a==='min'){if(SES.run&&!confirm('Hay un bloque en marcha. ¿Rehacer la sesión?'))return;SES=plan(SES.modo,+b.dataset.m);savSes();tick();render()}
 else if(a==='rehacer'){if(SES.run&&!confirm('Hay un bloque en marcha. ¿Rehacer la sesión?'))return;SES=plan(SES.modo,SES.min);savSes();tick();render()}});
const ICO={calent:'🔥',lec:'▶',repaso:'↺',pieza:'🎼',lectura:'📖',mental:'🧠',apuntes:'📄'};
async function vHoy(m){title('Hoy');const S=sesHoy(),r=S.run,tot=S.bloques.filter(b=>b.estado!=='saltado').reduce((a,b)=>a+b.min,0);
 const hecho=SESS.find(x=>x.id===S.fecha),def=S.modo==='g'?A.minG:A.minT;
 const opts=[...new Set([15,20,30,45,60,90,def])].sort((a,b)=>a-b);
 let h=`<div class="wrap"><div id="bkw"></div>
 <div class="row" style="margin-top:10px"><div class="seg"><button data-ses="modo" data-m="g" class="${S.modo==='g'?'sel':''}">🎸 Con guitarra</button><button data-ses="modo" data-m="t" class="${S.modo==='t'?'sel':''}">📱 Sin guitarra</button></div></div>
 <div class="row" style="margin-top:8px"><span class="dim">Hoy:</span>${opts.map(x=>`<button class="tog${S.min===x?' sel':''}" data-ses="min" data-m="${x}">${x} min</button>`).join('')}</div>
 <p class="dim" style="margin-top:8px">${S.bloques.length} bloques · ${tot} min${hecho?` · hoy llevas ${hecho.min} min practicados`:''}. Puedes saltar o cambiar el orden de los bloques; lo que no hagas no cuenta como fallo.</p>`;
 if(r){const b=bloqueAct();h+=`<div class="card now"><div class="dim">Ahora · bloque ${r.i+1} de ${S.bloques.length}</div><h3 style="margin:4px 0">${ICO[b.tipo]||''} ${esc(b.titulo)}</h3><p class="dim">${esc(b.sub||'')}</p>
  <div class="bigc"><b data-sesclock>${fmt(restMs()/1000)}</b><small>${r.pausa!=null?'En pausa':'de '+b.min+' min'}</small></div>
  <div class="tools">${b.lec||b.curso?`<button class="btn pri" data-ses="abrir">${b.lec?'Abrir la lección':'Abrir los apuntes'}</button>`:''}${b.tipo==='pieza'?`<a class="btn" href="../metronomo/?bpm=${b.bpm}&ts=3/4">Metrónomo a ${b.bpm} bpm ↗</a>`:''}<button class="btn" data-ses="pausa">${r.pausa!=null?'▶ Seguir':'⏸ Pausa'}</button><button class="btn" data-ses="saltar">Saltar</button><button class="btn pri" data-ses="hecho">✓ Hecho, siguiente</button></div></div>`}
 h+=S.bloques.map((b,i)=>`<div class="blq ${b.estado}${r&&r.i===i?' act':''}"><span class="ico">${b.estado==='hecho'?'✓':ICO[b.tipo]||'·'}</span><div class="sp"><b>${esc(b.titulo)}</b><div class="dim">${b.min} min${b.estado==='saltado'?' · saltado':''}</div></div>
  ${b.estado==='pend'&&!(r&&r.i===i)?`<button class="ic" data-ses="up" data-i="${i}" aria-label="Subir">↑</button><button class="ic" data-ses="down" data-i="${i}" aria-label="Bajar">↓</button>`:''}${b.estado!=='hecho'&&!(r&&r.i===i)?`<button class="btn s" data-ses="skip" data-i="${i}">${b.estado==='saltado'?'Recuperar':'Saltar'}</button>`:''}</div>`).join('');
 const pend=S.bloques.some(b=>b.estado==='pend');
 if(!r)h+=pend?`<button class="btn pri big" style="margin-top:14px" data-ses="start">▶ Empezar ${S.bloques.some(b=>b.estado!=='pend')?'el siguiente bloque':'la sesión'}</button>`:`<div class="card" style="margin-top:14px">🎉 Sesión de hoy terminada.${hecho?' Has practicado '+hecho.min+' min.':''}</div>`;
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
 const pz=PIEZAS.romance;h+=`<h3>Tus piezas</h3><div class="card">Romance: ${pz&&pz.tempoReal?`tempo real ${pz.tempoReal} bpm${pz.tempoMetodo?` · subido a ${pz.tempoMetodo} bpm`:''}`:'aún sin tempo real (lección 5.1 del Curso 2)'}</div>`;
 const c41=stOf('c02-4.1').best;if(c41){const ps=(lecById('c02-4.1')||{c:{pasos:[]}}).c.pasos;h+=`<h3>Minuto de cambios (mejor marca)</h3><div class="card">${ps.map((p,i)=>`${esc(p.t)}: <b>${c41[i]||0}</b>`).join(' · ')}</div>`}
 const ult=INT.slice(-12).reverse();h+=`<h3>Últimos intentos</h3>${ult.length?ult.map(x=>{const L=lecById(x.lec);return`<div class="lrow"><span>${new Date(x.fecha).toLocaleDateString('es-ES',{day:'numeric',month:'short'})}</span><span class="sp">${L?esc(L.num+' '+L.titulo):esc(x.lec)}</span><span class="dim">${x.bpm?x.bpm+' bpm':''}${x.val!=null?' · '+x.val+(x.res==='crono'?' cambios':' %'):''}</span><b style="color:${x.res==='limpio'?'var(--ok)':x.res==='fallo'?'var(--dg)':'var(--tx)'}">${x.res==='limpio'?'✓':x.res==='fallo'?'✗':'·'}</b></div>`}).join(''):'<p class="dim">Aún no hay intentos.</p>'}</div>`;
 m.innerHTML=h}

/* ---------- Cursos ---------- */
function vCursos(m){title('Cursos');
 const act=CAT.filter(c=>A.activos.includes(c.id)),rest=CAT.filter(c=>!A.activos.includes(c.id));
 const card=c=>{const C=CC[c.id];const n=C?C.lecciones.filter(x=>sup(x.id)).length:0,t=C?C.lecciones.length:0;
  return C?`<div class="card tap" data-go="curso/${c.id}"><div class="row"><span class="tag">Curso ${c.num}</span><b>${esc(c.titulo)}</b></div><div class="dim" style="margin-top:6px">${n} de ${t} lecciones superadas</div><div class="bar"><i style="width:${t?100*n/t:0}%"></i></div></div>`
   :`<div class="card"><div class="row"><span class="tag g">Curso ${c.num}</span><b>${esc(c.titulo)}</b></div><div class="dim" style="margin-top:6px">Contenido: ${esc(c.llega||'se añadirá más adelante')}.</div></div>`};
 m.innerHTML=`<div class="wrap"><h2>Cursos activos</h2>${act.map(card).join('')}<h2>Otros cursos</h2><p class="dim">Se irán añadiendo de uno en uno. Los activas o pausas en Más › Ajustes.</p>${rest.map(card).join('')}</div>`;
 act.forEach(async c=>{if(!CC[c.id]&&c.file){await curso(c.id);if(ROUTE==='cursos')vCursos(m)}})}
async function vCurso(m,id){const C=await curso(id);if(!C){m.innerHTML='<div class="wrap"><div class="card">Este curso aún no tiene contenido.</div></div>';return}
 title('Curso '+C.num,C.corto);const E=estados(C),n=E.filter(x=>x.e==='ok').length;
 let html=`<div class="wrap"><h2>${esc(C.titulo)}</h2><p>${esc(C.objetivo)}</p><p class="dim" style="margin-top:6px"><b>Requisitos:</b> ${esc(C.requisitos)}</p><p class="dim" style="margin-top:4px">${esc(C.rutina)}</p>
  <div class="bar"><i style="width:${100*n/C.lecciones.length}%"></i></div><div class="dim" style="margin-top:4px">${n} de ${C.lecciones.length} lecciones superadas</div>
  <details class="ex"><summary>Cómo funciona el curso</summary>${C.comoSeUsa.map(p=>`<p>${esc(p)}</p>`).join('')}</details>
  <div class="row"><button class="btn" data-go="apuntes/${C.id}">🖨 Apuntes del curso en PDF</button></div>`;
 C.niveles.forEach(N=>{html+=`<div class="lv"><h3>Nivel ${N.n}<span class="dim" style="font-weight:500">${esc(N.titulo)}</span></h3>`;
  E.filter(x=>x.L.nivel===N.n).forEach(({L,e})=>{html+=`<button class="ll ${e}" data-go="lec/${L.id}"><span class="st">${e==='ok'?'✓':e==='lock'?'🔒':'▶'}</span><span class="nm">${esc(L.num)} · ${esc(L.titulo)}<div class="mn">${esc(L.criterio)}</div></span><span class="mn">${L.min} min</span></button>`});html+='</div>'});
 m.innerHTML=html+'</div>'}

/* ======================================================================
   LECCIÓN
   ====================================================================== */
let LS=null;   // estado de la lección abierta
async function vLec(m,lid){const C=await curso(lid.split('-')[0]);const L=C&&C.lecciones.find(x=>x.id===lid);if(!L){m.innerHTML='<div class="wrap"><div class="card">Lección no encontrada.</div></div>';return}
 const E=estados(C),e=E.find(x=>x.L.id===lid).e;title(L.num+' · '+L.titulo,'Curso '+C.num);
 LS={C,L,e,bpm:null};const p=L.p,st=stOf(L.id);LS.bpm=tgtBpm();
 const done=e==='ok';
 const vis=L.tipo==='ritmo'?`<div class="score" id="score"></div><div class="res" id="res"></div>`
  :L.tipo==='cronometro'?`<div id="crono"></div>`
  :L.tipo==='leer'?'':`<div class="beats" id="beats"></div><div class="bigc"><b id="cnum">&nbsp;</b><small id="cinfo"></small></div><div id="pvis"></div>`;
 const abierta=innerWidth>=900||(!done&&!INT.some(x=>x.lec===L.id));
 m.innerHTML=`<div class="lec"><div class="side">
  ${done?`<div class="goal">✓ Superada el ${fecha(PROG[L.id].fecha)}. Puedes repasarla cuando quieras.</div>`:e==='lock'?`<div class="goal">🔒 Aún no está abierta: antes hay que superar la lección anterior. Puedes leerla.</div>`:''}
  <div class="goal"><b>Para superarla:</b> ${esc(L.criterio)}</div><div class="pr">${vis}</div><div id="stbox"></div></div><div>
  <details class="ex" ${abierta?'open':''}><summary>Explicación y ejercicio</summary>${L.explicacion.map(x=>`<p>${esc(x)}</p>`).join('')}<p><b>Ejercicio:</b> ${esc(L.ejercicio)}</p></details>
  ${e!=='ok'&&e!=='lock'?`<button class="lnk" id="skip">Ya lo domino: darla por superada</button>`:''}
 </div></div>`;
sesBar();
 if(L.tipo==='leer'){$('#lbar').innerHTML=`<button class="btn pri play" id="leido" ${e==='lock'?'disabled':''}>Entendido</button>`;$('#leido').onclick=()=>{superar(L);celebrate()};return}
 if(L.tipo==='pulso')pSetup();else if(L.tipo==='ritmo')rSetup();else if(L.tipo==='cronometro')cSetup();
 const sk=$('#skip');if(sk)sk.onclick=async()=>{const k=await dlg('<h3>¿Darla por superada?</h3><p class="dim" style="margin-top:6px">Úsalo solo si ya lo dominas de verdad. Se abrirá la lección siguiente.</p>',[['n','Cancelar'],['s','Darla por superada',1]]);if(k==='s'){superar(L,{saltada:true});render()}}}
/* tempo objetivo de la lección (o del paso actual) */
function tgtBpm(){const{L}=LS,p=L.p,c=L.c,st=stOf(L.id);
 if(c.modo==='pasos'){const ps=c.pasos[Math.min(st.paso||0,c.pasos.length-1)];return ps.bpm||p.bpm}
 if(c.modo==='escalera')return st.bpm||c.desde;
 if(c.modo==='metodo')return st.bpm||((PIEZAS[p.pieza]||{}).tempoReal)||p.bpm;
 return p.bpm}
const locked=()=>['escalera','metodo'].includes(LS.L.c.modo);
function lbar(running){const t=LS.bpm,lk=locked();
 const tempo=`<div class="tempo${lk||running?' lock':''}"><button data-bpm="-5" aria-label="Bajar 5">−5</button><span>${t}<small>bpm</small></span><button data-bpm="5" aria-label="Subir 5">+5</button></div>`;
 if(LS.L.tipo==='ritmo'&&running){$('#lbar').innerHTML=`<button class="btn" id="stop" aria-label="Parar" style="width:64px">■</button><button id="pad">TOCA</button>`;
  $('#pad').addEventListener('pointerdown',e=>{e.preventDefault();tapAt(e.timeStamp)});$('#stop').onclick=()=>stopAll();return}
 $('#lbar').innerHTML=tempo+`<button class="btn pri play" id="play" ${LS.e==='lock'?'disabled':''}>${running?'■ Parar':'▶ Empezar'}</button>`;
 $('#play').onclick=()=>running?stopAll():startLesson()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-bpm]');if(!b||!LS)return;LS.bpm=Math.max(30,Math.min(220,LS.bpm+ +b.dataset.bpm));lbar(false);showSt()});
function startLesson(){if(!LS||LS.e==='lock')return;if(LS.L.tipo==='pulso')pStart();else if(LS.L.tipo==='ritmo')rStart();else if(LS.L.tipo==='cronometro')cStart()}
function stopAll(quiet){if(!RUN)return;const r=RUN;RUN=null;try{r.stop(quiet)}catch(e){}}
const countsNote=()=>LS.bpm<tgtBpm()&&!locked()?`<p class="dim" style="margin-top:6px">Estás a ${LS.bpm} bpm: el intento se guarda pero no cuenta para superarla hasta ${tgtBpm()} bpm.</p>`:'';
const dots=(k,n)=>`<span class="dots">${Array.from({length:n},(_,i)=>`<i class="${i<k?'f':''}"></i>`).join('')}</span>`;

/* ---------- estado del criterio ---------- */
function showSt(){const b=$('#stbox');if(!b||!LS)return;const{L}=LS,c=L.c,st=stOf(L.id);let h='';
 if(c.modo==='limpias')h=`<div class="row"><b>Limpias seguidas</b>${dots(Math.min(st.seg||0,c.n),c.n)}</div>`;
 else if(c.modo==='pasos'){const pi=st.paso||0;h=`<ul class="stp">${c.pasos.map((ps,i)=>`<li class="${i<pi||sup(L.id)?'ok':i===pi?'cur':''}"><b>${i<pi||sup(L.id)?'✓':i===pi?'▶':'·'}</b>${esc(ps.t)}${i===pi&&!sup(L.id)&&ps.n>1?' '+dots(st.seg||0,ps.n):''}</li>`).join('')}</ul>`}
 else if(c.modo==='ritmo')h=`<div class="row"><b>${c.sinFallo?'Vueltas seguidas sin fallo':'Vueltas seguidas al '+c.min+' %'}</b><span>${RUN&&RUN.its?RUN.seg:(LS.lastSeg||0)} de ${c.seguidos}</span></div>`;
 else if(c.modo==='crono')h='';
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
 intento(L,{bpm:LS.bpm,res:v});
 if(!cuenta){toast('Guardado. Para que cuente, sube a '+tgtBpm()+' bpm');return}
 if(c.modo==='limpias'){st.seg=v==='limpio'?(st.seg||0)+1:0;setSt(L.id,st);if(st.seg>=c.n)return passed()}
 else if(c.modo==='pasos'){const ps=c.pasos[st.paso||0];st.seg=v==='limpio'?(st.seg||0)+1:0;
  if(st.seg>=(ps.n||1)){st.paso=(st.paso||0)+1;st.seg=0;setSt(L.id,st);if(st.paso>=c.pasos.length)return passed();toast('✓ '+ps.t+'. Siguiente: '+c.pasos[st.paso].t,3200);LS.bpm=tgtBpm();pSetup();return}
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
 lbar(false);showSt()}
async function passed(msg){const{L,C}=LS;superar(L);showSt();celebrate(msg)}
async function celebrate(msg){const{L,C}=LS;const i=C.lecciones.findIndex(x=>x.id===L.id),nx=C.lecciones[i+1];
 const nivelFin=nx&&nx.nivel!==L.nivel;
 const k=await dlg(`<h3>🎉 ¡Lección superada!</h3><p style="margin-top:6px">${esc(msg||L.num+' · '+L.titulo)}</p>${nivelFin?`<p class="dim" style="margin-top:6px">Has terminado el nivel ${L.nivel}. Se abre el nivel ${nx.nivel}.</p>`:''}`,nx?[['c','Quedarme aquí'],['n','Siguiente lección',1]]:[['c','Volver al curso',1]]);
 if(k==='n')go('lec/'+nx.id);else if(!nx)go('curso/'+C.id);else render()}

/* ======================================================================
   TIPO «pulso»: metrónomo con compases, cambios de acorde y valoración
   ====================================================================== */
function pCfg(){const{L}=LS,p=L.p,c=L.c,st=stOf(L.id);let ts=p.ts||'4/4',sub=p.sub||1,partitura=p.partitura;
 if(c.modo==='pasos'){const ps=c.pasos[Math.min(st.paso||0,c.pasos.length-1)];if(ps.ts)ts=ps.ts;if(ps.sub)sub=ps.sub;if(ps.partitura)partitura=ps.partitura}
 const segs=p.seg?Array.from({length:p.vueltas||1},()=>p.seg).flat():[{ts,bars:p.compases||Infinity}];
 return{ts,sub,partitura,segs,dur:p.dur||0,acento:p.acento!==false,acordes:p.acordes||null}}
const nBeats=ts=>+ts.split('/')[0];
function pSetup(){const cf=pCfg(),{L}=LS;
 $('#beats').innerHTML=Array.from({length:nBeats(cf.segs[0].ts)},(_,i)=>`<div class="beat${i===0&&cf.acento?' acc':''}">${i+1}</div>`).join('');
 $('#cnum').textContent='\u00a0';
 const tot=cf.segs.reduce((a,s)=>a+s.bars,0);
 $('#cinfo').textContent=cf.dur?`${fmt(cf.dur)} · compás ${cf.ts}`:isFinite(tot)?`${tot} compases`+(L.p.seg?' ('+L.p.seg.map(s=>s.bars+' en '+s.ts).join(' + ')+')':' en '+cf.ts):'';
 let v='';
 if(cf.acordes)v+=`<div class="chords" id="chs">${cf.acordes.map((a,i)=>`<div class="chd" data-i="${i}">${DIAG.chord(a)}</div>`).join('')}</div>`;
 if(cf.partitura)v+=`<div class="snip">${PART.snippetSVG(cf.partitura,cf.ts)}</div>`;
 if(L.p.diagrama)v+=DIAG.mastil(L.p.diagrama);
 if(L.p.pieza)v+=`<p class="dim" style="margin-top:8px">Usa tu partitura de ${esc(L.p.piezaNombre)} (PDF o editor). La app marca el tempo y cuenta los 8 compases (con un compás de entrada).</p>`;
 $('#pvis').innerHTML=v;lbar(false);showSt()}
async function pStart(){stopAll(true);const cf=pCfg(),ac=SND.actx();try{await ac.resume()}catch(e){}if(!SND.buf){toast('Cargando sonidos…',1200);await SND.load()}
 const bus=ac.createGain();bus.connect(SND.out);const bd=60/LS.bpm;
 const R={on:true,bus,cf,si:0,bis:0,bar:-1,beat:0,step:0,next:ac.currentTime+.15,bd,Q:[],startT:null,endT:null,done:false};
 const tsNow=()=>R.bar<0?cf.segs[0].ts:cf.segs[R.si].ts;
 function sched(){if(!R.on||R.done)return;const hor=ac.currentTime+.15;
  while(R.next<hor){const ts=tsNow(),n=nBeats(ts);
   if(cf.dur&&R.startT!==null&&R.next>=R.startT+cf.dur-1e-3){R.done=true;R.endT=R.startT+cf.dur;return}
   const lvl=R.step>0?.5:(R.beat===0&&cf.acento?2:1);if(R.step===0||cf.sub>1)SND.metro(lvl,R.next,bus);
   if(R.step===0){if(R.bar===0&&R.beat===0&&R.startT===null)R.startT=R.next;R.Q.push({t:R.next,bar:R.bar,beat:R.beat,n})}
   R.next+=R.bd/cf.sub;
   if(++R.step>=cf.sub){R.step=0;if(++R.beat>=n){R.beat=0;
     if(R.bar<0){R.bar=0}else{R.bar++;R.bis++;if(R.bis>=cf.segs[R.si].bars){R.si++;R.bis=0;if(R.si>=cf.segs.length){R.done=true;R.endT=R.next;return}}}
     if(R.bar===0&&R.startT===null)R.startT=R.next}}}}
 let lastN=0;
 function frame(){if(!R.on)return;const t=ac.currentTime-SND.outLat(ac);
  while(R.Q.length&&R.Q[0].t<=t){const e=R.Q.shift();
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
  RUN=null;$$('#beats .beat').forEach(b=>b.classList.remove('on'));$$('#chs .chd').forEach(d=>d.classList.remove('cur'));$('#cnum').textContent='\u00a0';lbar(false);
  if(natural)SND.fin();
  if(R.startT===null||ac.currentTime<R.startT+.5){pSetup();return}
  const v=await valorar(natural?`Has llegado al final a ${LS.bpm} bpm.`:`Un intento solo puede ser limpio si llega hasta el final. ¿Lo cuento como fallo?`,!natural);await aplicarValor(v);if(ROUTE==='lec'&&!sup(LS.L.id))pSetup()}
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
 const tg=(e.target.tagName||'').toLowerCase();if(['input','select','textarea'].includes(tg)&&e.key!=='Escape')return;
 const der=K_DER.includes(e.key),izq=K_IZQ.includes(e.key);
 if(OVK){if(e.repeat)return;if(der&&OVK.limpio){e.preventDefault();OVK.limpio()}else if(izq&&OVK.fallo){e.preventDefault();OVK.fallo()}else if(e.key==='Escape'&&OVK.Escape)OVK.Escape();return}
 if(ROUTE!=='lec'||!LS)return;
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
  <a href="#ideas"><span>💡</span><b>Ideas de mejora</b><span class="dim">${IDEAS.filter(i=>!i.done).length||''}</span>›</a>
  <a href="#copia"><span>💾</span><b>Copia de seguridad</b>›</a>
 </div>
 <h3>Instalar</h3><p class="dim" id="instT">En el móvil o la tablet: menú del navegador (⋮) → «Instalar app» o «Añadir a pantalla de inicio».</p><button class="btn pri" id="inst" hidden>Instalar como app</button>
 <h3>Acerca de</h3><p class="dim">Cursos de guitarra · versión ${VER} (Fase 2: sesión de Hoy, Progreso y copia en Drive). Tus datos se guardan solo en este navegador, en su propia base de datos (cursosDB); no toca los datos de tus otras apps. Funciona sin conexión una vez instalada.</p>
 <p class="dim ver">Sonidos: MuseScore_General (licencia MIT).</p></div>`;
 if(matchMedia('(display-mode: standalone)').matches)$('#instT').textContent='Ya la estás usando instalada ✓';
 if(BIP)$('#inst').hidden=false;$('#inst').onclick=async()=>{if(!BIP)return;BIP.prompt();try{await BIP.userChoice}catch(e){}BIP=null;$('#inst').hidden=true}}
let BIP=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();BIP=e;const b=$('#inst');if(b)b.hidden=false});

function vAjustes(m){title('Ajustes');
 const sel=(k,opts)=>`<div class="seg">${opts.map(([v,t])=>`<button data-a="${k}" data-v="${v}" class="${String(A[k])===String(v)?'sel':''}">${t}</button>`).join('')}</div>`;
 m.innerHTML=`<div class="wrap">
 <h3>Tiempo de práctica diario</h3>
 <div class="row"><label class="chk">Con guitarra <input type="number" id="minG" min="5" max="240" value="${A.minG}"> min</label><label class="chk">Sin guitarra <input type="number" id="minT" min="0" max="240" value="${A.minT}"> min</label></div>
 <p class="dim">La pantalla Hoy repartirá este tiempo cuando llegue la Fase 2.</p>
 <h3>Cursos activos</h3>${CAT.map(c=>`<label class="chk"><input type="checkbox" data-act="${c.id}" ${A.activos.includes(c.id)?'checked':''}> Curso ${c.num}. ${esc(c.titulo)}${c.file?'':' <span class="dim">(sin contenido aún)</span>'}</label>`).join('')}
 <h3>Metrónomo</h3>${sel('sM',[['clic','Clic y campana'],['taco','Taco de madera'],['aro','Aro de caja']])}
 <label class="lb">Volumen del metrónomo</label><input type="range" id="vM" min="0" max="1" step=".05" value="${A.vM}">
 <div class="row" style="margin-top:8px"><button class="btn s" id="testM">▶ Probar</button></div>
 <h3>Toques en las lecciones de ritmo</h3>
 <label class="chk"><input type="checkbox" id="tapSnd" ${A.tapSnd?'checked':''}> Sonido al tocar el botón grande o el pedal</label>
 <label class="lb">Margen para contar un toque «a tiempo»</label>${sel('margen',[['normal','Normal (45 ms)'],['amplio','Amplio (70 ms)']])}
 <p class="dim" style="margin-top:6px">Con «amplio» es más fácil en pantallas táctiles lentas. El criterio de cada lección no cambia.</p>
 <label class="lb">Calibración de tus toques: ${A.cal} ms</label><div class="row"><button class="btn" id="cal">Calibrar</button>${A.cal?'<button class="btn s" id="cal0">Poner a 0</button>':''}</div>
 <h3>Apariencia</h3>${sel('theme',[['auto','Automática'],['light','Clara'],['dark','Oscura']])}
 </div>`;
 $$('[data-a]').forEach(b=>b.onclick=()=>{const k=b.dataset.a;A[k]=b.dataset.v;savA();applyTheme();vAjustes(m)});
 ['minG','minT'].forEach(k=>$('#'+k).onchange=e=>{const n=parseInt(e.target.value);if(n>=0&&n<=240){A[k]=n;savA();toast('Guardado')}});
 $$('[data-act]').forEach(c=>c.onchange=()=>{const s=new Set(A.activos);c.checked?s.add(c.dataset.act):s.delete(c.dataset.act);A.activos=CAT.map(x=>x.id).filter(x=>s.has(x));savA()});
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
const bkObj=()=>({app:APP,v:2,ver:VER,date:new Date().toISOString(),data:{ajustes:A,piezas:PIEZAS,ses:SES,progreso:Object.values(PROG),intentos:INT,ideas:IDEAS,sesiones:SESS}});
function dlJSON(o,name){const u=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
function expJSON(){if(!confirm('Esta copia NO va cifrada: tu progreso y tus ideas quedan legibles. Guárdala en un sitio seguro. ¿Descargarla en abierto?'))return;const o=bkObj();dlJSON(o,'cursos_v'+VER+'_completa_abierta_'+o.date.slice(0,10)+'.json');BK={t:Date.now(),n:0};kvPut('bk',BK);toast('Copia descargada')}
/* superposición que usa el bloque del puente */
function show(html){ovClose();$('#shBody').innerHTML=html;$('#sh').hidden=false}
function closeSh(){$('#shBody').querySelectorAll('input').forEach(i=>i.value='');$('#shBody').innerHTML='';$('#sh').hidden=true;DX=null}
/* enganches del bloque SP */
const okIdea=i=>i&&typeof i.id==='string'&&typeof i.text==='string';
const bkData=o=>o&&o.app===APP&&o.data&&typeof o.data==='object'?o.data:o;
async function spData(){return JSON.parse(JSON.stringify(bkObj()))}
function spValid(o){const d=bkData(o);return!!d&&typeof d==='object'&&Array.isArray(d.progreso)&&Array.isArray(d.intentos)&&Array.isArray(d.ideas)&&d.ideas.every(okIdea)&&(d.sesiones===undefined||Array.isArray(d.sesiones))}
async function spHas(){return Object.keys(PROG).length>0||INT.length>0||IDEAS.length>0||SESS.length>0}
async function spApply(o){const d=bkData(o);stopAll(true);
 A={...DEF,...(d.ajustes&&typeof d.ajustes==='object'?d.ajustes:{})};PIEZAS=d.piezas&&typeof d.piezas==='object'?d.piezas:{};SES=d.ses&&typeof d.ses==='object'?d.ses:null;
 PROG={};d.progreso.filter(p=>p&&typeof p.id==='string').forEach(p=>PROG[p.id]=p);INT=d.intentos.filter(x=>x&&typeof x.id==='string');
 IDEAS=d.ideas.map(i=>({id:String(i.id),text:String(i.text).slice(0,4000),done:!!i.done,date:+i.date||Date.now()}));SESS=(d.sesiones||[]).filter(x=>x&&typeof x.id==='string');
 for(const n of ['progreso','intentos','ideas','sesiones'])await idbClear(n);
 Object.values(PROG).forEach(p=>idbPut('progreso',p));INT.forEach(x=>idbPut('intentos',x));IDEAS.forEach(x=>idbPut('ideas',x));SESS.forEach(x=>idbPut('sesiones',x));
 savA();kvPut('piezas',PIEZAS);kvPut('ses',SES);BK={t:Date.now(),n:0};kvPut('bk',BK);applyTheme();render()}
async function spDone(){BK={t:Date.now(),n:0};kvPut('bk',BK)}
function vCopia(m){title('Copia de seguridad');
 m.innerHTML=`<div class="wrap"><p style="margin-top:10px">La copia guarda tu progreso, tus intentos, tus sesiones, los tempos de tus piezas, tus ajustes y tus ideas. El contenido de los cursos viene con la app y no hace falta copiarlo.</p>
 <p class="dim" style="margin-top:8px">Última copia: ${BK.t?fecha(BK.t):'nunca'} · cambios sin copiar: ${BK.n||0}. Las copias son siempre manuales: tú decides cuándo subir y cuándo restaurar.</p>
 ${drvUI()}
 <div class="sec"><b>Archivo</b><p class="dim" style="margin-top:4px">Restaurar acepta copias cifradas (.gdc) y en abierto (.json, también las de la versión 1). Antes de sustituir nada se descarga una copia previa.</p>
 <div class="tools" style="margin-top:8px"><button class="btn" id="imp">Restaurar desde un archivo</button><button class="btn" id="expo">Descargar en abierto (.json)</button></div></div>
 <h3>Aviso al entrar</h3><div class="row"><span>Proponer copia si pasa</span><input type="number" id="bkM" min="1" max="24" value="${A.bkM}"><span>mes(es) o hay</span><input type="number" id="bkC" min="1" max="999" value="${A.bkC}"><span>cambio(s) sin copiar.</span></div>
 <h3>Si cambias de aparato</h3><p class="dim">En el aparato donde has practicado: «Subir copia ahora». En el otro: «Ver copias y restaurar». Así no se mezclan datos entre el móvil y la tablet.</p></div>`;
 $('#imp').onclick=()=>$('#impf').click();$('#expo').onclick=()=>{expJSON();vCopia(m)};
 ['bkM','bkC'].forEach(k=>$('#'+k).onchange=e=>{const n=parseInt(e.target.value);if(n>=1&&n<=999){A[k]=n;savA();toast('Guardado')}})}
$('#impf').onchange=e=>impSp(e);
function bkBanner(){const w=$('#bkw');if(!w||bkBanner.no)return;const hay=Object.keys(PROG).length||INT.length||IDEAS.length;if(!hay)return;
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
 for(const N of C.niveles){h+=`<h2>Nivel ${N.n}. ${esc(N.titulo)}</h2>`;
  for(const L of C.lecciones.filter(x=>x.nivel===N.n)){h+=`<div class="lcn"><h3>${esc(L.num)} ${esc(L.titulo)}</h3>${L.explicacion.map(x=>`<p>${esc(x)}</p>`).join('')}<p><span class="k">Ejercicio:</span> ${esc(L.ejercicio)}</p><p><span class="k">Superado cuando:</span> ${esc(L.criterio)}</p>`;
   let v='';const p=L.p;
   if(L.tipo==='ritmo'){try{const ex=p.patrones?PART.fixedEx(p.meter,p.patrones):G.generate({meter:p.meter,measures:p.compases||4,keys:p.keys,rnd:seedRnd(parseInt(L.num.replace('.',''))||7)});const r=PART.render(ex,W,{count:true,maxPL:4});v+=`<div class="score" style="width:100%">${r.html}</div>${p.patrones?'':'<p class="dim">Ejemplo: la app genera uno distinto en cada vuelta.</p>'}`}catch(e){}}
   const parts=[p.partitura,...((L.c.pasos||[]).map(x=>x.partitura))].filter(Boolean);
   [...new Set(parts)].forEach(pt=>v+=`<div class="snip">${PART.snippetSVG(pt,p.ts||'4/4')}</div>`);
   const chs=[...(p.acordes||[]),...((L.c.pasos||[]).flatMap(x=>x.acordes||[]))];if(chs.length)v+=`<div class="chords">${[...new Set(chs)].map(a=>`<div class="chd">${DIAG.chord(a)}</div>`).join('')}</div>`;
   if(p.diagrama)v+=DIAG.mastil(p.diagrama);
   if(v)h+=`<div class="vis">${v}</div>`;h+='</div>'}}
 m.innerHTML=h+'</div>';$('#print').onclick=()=>window.print()}

/* ---------- clics de navegación genéricos ---------- */
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){e.preventDefault();go(g.dataset.go)}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(b)setTimeout(()=>b.blur(),0)});

/* ---------- arranque ---------- */
(async()=>{try{await idbOpen();const kv={};(await idbAll('kv')).forEach(r=>kv[r.id]=r.v);
  A={...DEF,...(kv.ajustes||{})};PIEZAS=kv.piezas||{};BK=kv.bk||{t:0,n:0};SES=kv.ses||null;SESS=await idbAll('sesiones');
  (await idbAll('progreso')).forEach(p=>PROG[p.id]=p);INT=(await idbAll('intentos')).sort((a,b)=>a.fecha-b.fecha);IDEAS=await idbAll('ideas')}
 catch(e){toast('No se puede usar el almacenamiento: los cambios no se guardarán',5000)}
 applySnd();applyTheme();await spLoad();await Promise.all(CAT.filter(c=>c.file).map(c=>curso(c.id)));render();SND.load();if(SES&&SES.run&&SES.fecha===hoyISO())tick();
 try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
 if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})})();
