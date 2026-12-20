/* Cursos de guitarra · «Aprende»: bloques interactivos de las lecciones (5.2).
   Una lección describe sus bloques en JSON (campo «aprende») y aquí se dibujan:
   h/p/nota (texto) · oir (botones que suenan) · mastil (tocable) · acordes (diagramas que suenan)
   penta (pentagrama que suena) · tab (tablatura con cursor) · tabla · reto (práctica guiada) · paso (separa pasos).
   El sonido es el de lib/oido.js (guitarra de nailon del Entrenador auditivo), los diagramas los de lib/diagramas.js
   y el pentagrama el de lib/pentagrama.js (Solfeo). */
(function(root){'use strict';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const md=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/_(.+?)_/g,'<i>$1</i>');
const O=()=>root.OIDO;
const OPEN=[64,59,55,50,45,40];                     // cuerda 1 … 6 (midi)
const midiCF=(c,f)=>OPEN[c-1]+f;
const NN=['Do','Do♯','Re','Re♯','Mi','Fa','Fa♯','Sol','Sol♯','La','La♯','Si'],NB={1:'Re♭',3:'Mi♭',6:'Sol♭',8:'La♭',10:'Si♭'};
const nombre=m=>{const pc=((m%12)+12)%12;return NB[pc]?NN[pc]+' / '+NB[pc]:NN[pc]};
const corto=m=>NN[((m%12)+12)%12];
const play=ev=>{try{O().ac();return O().playEv(ev,'nylon')}catch(e){return 0}};
const melEv=(ns,paso,d)=>ns.map((n,i)=>({t:i*(paso||.6),n:Array.isArray(n)?n:[n],d:d||1.1}));
const rasgueo=ms=>ms.map((m,i)=>({t:i*.035,n:[m],d:2.2}));
/* nota escrita «C4», «F#4», «Bb3» → {l,a,oct,midi} */
const LETS='CDEFGAB',NAT=[0,2,4,5,7,9,11];
function nota(s){const m=/^([A-G])(##|#|bb|b)?(-?\d)$/.exec(s);if(!m)return null;const l=LETS.indexOf(m[1]),a={'#':1,'##':2,b:-1,bb:-2}[m[2]]||0,oct=+m[3];return{l,a,oct,midi:12*(oct+1)+NAT[l]+a}}
const SPN=['Do','Re','Mi','Fa','Sol','La','Si'],ACC={'-2':'𝄫','-1':'♭',0:'',1:'♯',2:'𝄪'};
const nomNota=n=>SPN[n.l]+ACC[n.a];

/* ---------- sonidos de los ejemplos ---------- */
function evDe(x){if(x.tipo==='ev')return x.ev;if(x.tipo==='midi')return x.junto?[{t:0,n:x.n,d:2.2}]:melEv(x.n,x.paso,x.d);
 if(x.tipo==='trastes'){const ms=x.notas.map(([c,f])=>midiCF(c,f));return x.junto?rasgueo(ms):melEv(ms,x.paso,x.d)}
 if(x.tipo==='acordeG'){return rasgueo(acordeMidis(x.a))}
 if(x.tipo==='notas'&&x.n&&typeof x.n[0]==='string'){const ms=x.n.map(s=>nota(s).midi);return x.junto?[{t:0,n:ms,d:2.2}]:melEv(ms,x.paso)}
 return root.QZ?QZ.ejemplo(x):[]}
function acordeMidis(a){if(root.RAS&&!(root.DIAG&&DIAG.CH[a]))RAS.forma(a);const c=root.DIAG&&DIAG.CH[a];if(!c)return root.RAS?RAS.midis(a):[];const out=[];[...c.f].forEach((ch,i)=>{if(ch!=='x')out.push(midiCF(6-i,+ch))});return out}

/* ritmo: {tipo:'ritmo', bpm, ts:'4/4', compases, golpes:[posiciones en pulsos], clic:true, notas:[[pos,midi]], sub:2}
   el clic es el del metrónomo de Cursos (media/ritmos.wav) y las palmadas, su sonido de ritmo */
function tocarRitmo(x){try{const S=root.SND;S.load();const ac=S.actx(),bpm=x.bpm||60,b=60/bpm,ts=x.ts||'4/4',n=+ts.split('/')[0],nc=x.compases||1,t0=ac.currentTime+.12;
 if(x.clic!==false)for(let i=0;i<n*nc;i++){S.metro(i%n===0&&x.acento!==false?2:1,t0+i*b);if(x.sub)for(let k=1;k<x.sub;k++)S.metro(.5,t0+i*b+k*b/x.sub)}
 (x.golpes||[]).forEach(g=>S.rhy(false,t0+g*b,.12));
 if(x.notas&&x.notas.length){O().ac();O().playEv(x.notas.map(([g,m,v])=>({t:g*b+.06,n:Array.isArray(m)?m:[m],d:b*.9,v:v||.8})),'nylon')}
 return n*nc*b}catch(e){return 0}}
const sonar=x=>x.tipo==='rasgueo'&&root.RAS?RAS.oir(x):x.tipo==='ritmo'?tocarRitmo(x):play(evDe(x));
/* ---------- rasgueo: línea del patrón y cajas que suenan con cursor ---------- */
function rasHTML(b,id){const pat=RAS.patronDe(b.patron);return`<figure class="afig"><div class="ascr rfig" data-rl="${id}">${RAS.lineaSVG(b.patron,{ts:b.ts})}</div>${b.cajas?`<div data-rc="${id}">${RAS.cajasHTML(b.cajas.map(a=>({a:Array.isArray(a)?a:[a]})),{nb:+String(b.ts||pat.ts||'4/4').split('/')[0],not:b.not||'en'})}</div>`:''}<figcaption>${b.x?`<span class="dim">${md(b.x)}</span> `:''}<div class="rleys">${RAS.leyenda(b.patron)}</div><div class="row" style="margin-top:6px"><button class="chip" data-rplay="${id}">▶ Oír${b.bpm?' a '+b.bpm+' bpm':''}</button>${b.lento!==false?`<button class="chip" data-rplay="${id}" data-lento="1">🐢 Más despacio</button>`:''}<button class="chip" data-rstop>■</button></div></figcaption></figure>`}
function cajasBloque(b,id){const nb=+String(b.ts||'4/4').split('/')[0];let bars;if(b.texto){const c=RAS.leerCancion(b.texto,nb);bars=c.compases}else bars=b.lista.map(x=>typeof x==='string'||Array.isArray(x)?{a:Array.isArray(x)?x:[x]}:x);
 REGC[id]=bars;return`<figure class="afig"><div data-rc="${id}">${RAS.cajasHTML(bars,{nb,not:b.not||'en'})}</div><figcaption>${b.x?`<span class="dim">${md(b.x)}</span> `:''}${b.oir!==false?`<div class="row" style="margin-top:6px"><button class="chip" data-rplay="${id}">▶ Oír con el cursor</button><button class="chip" data-rstop>■</button></div>`:''}</figcaption></figure>`}
const REGC={};
async function rasPlay(id,lento){const b=REG[id];if(!b)return;const bars=REGC[id]||(b.cajas||b.acordes||['Em']).map(a=>({a:Array.isArray(a)?a:[a]}));const pat=RAS.patronDe(b.patron||'negras'),nb=+String(b.ts||pat.ts||'4/4').split('/')[0],npb=pat.npb||1;
 const rl=document.querySelector(`[data-rl="${id}"] svg`),rc=document.querySelector(`[data-rc="${id}"]`);RAS.parar();
 const bpm=Math.round((b.bpm||70)*(lento?.75:1)),comp=bars.map(x=>({a:x.a&&x.a.length?x.a:['Em']}));
 await RAS.oir({compases:comp.map(x=>x.a),bpm,patron:b.patron||'negras',ts:b.ts,vueltas:b.vueltas||(REGC[id]?1:2),entrada:1,final:true,clic:b.clic!==false},e=>{if(e.entrada){RAS.marcarLinea(rl,-1);RAS.marcar(rc,null);return}RAS.marcarLinea(rl,e.slot);if(e.step===0)RAS.marcar(rc,e.bar,e.beat)});
 }
/* ---------- mástil tocable ---------- */
function mastilSVG(b,id){const d=b.desde||0,h=b.hasta==null?12:b.hasta,nF=h-d,fw=44,x0=34,y0=16,dy=22,W=x0+(nF+1)*fw+10,H=y0+5*dy+30;
 let s=`<svg viewBox="0 0 ${W} ${H}" class="amst" data-mid="${id}" style="width:${Math.max(W,320)}px;max-width:none">`;
 for(let c=1;c<=6;c++){const y=y0+(c-1)*dy;s+=`<text x="4" y="${y+4}" class="chf">${c}ª</text><line x1="${x0}" x2="${W-6}" y1="${y}" y2="${y}" stroke="currentColor" stroke-width="${.6+c*.25}"/>`}
 for(let f=d;f<=h;f++){const x=x0+(f-d+1)*fw;s+=`<line x1="${x}" x2="${x}" y1="${y0}" y2="${y0+5*dy}" stroke="currentColor" stroke-width="${f===0?4:1.1}"/>`;
  s+=`<text x="${x-fw/2}" y="${y0+5*dy+18}" class="chf" text-anchor="middle">${f}</text>`;
  if([3,5,7,9].includes(f))s+=`<circle cx="${x-fw/2}" cy="${y0+2.5*dy}" r="3" fill="currentColor" opacity=".25"/>`;
  if(f===12)s+=`<circle cx="${x-fw/2}" cy="${y0+1.5*dy}" r="3" fill="currentColor" opacity=".25"/><circle cx="${x-fw/2}" cy="${y0+3.5*dy}" r="3" fill="currentColor" opacity=".25"/>`}
 // zonas tocables
 for(let c=1;c<=6;c++)for(let f=d;f<=h;f++){const x=x0+(f-d)*fw,y=y0+(c-1)*dy-dy/2;s+=`<rect x="${x}" y="${y}" width="${fw}" height="${dy}" fill="transparent" data-c="${c}" data-f="${f}" class="az"/>`}
 // marcas
 (b.marcas||[]).forEach(m=>{const x=x0+(m.f-d)*fw+fw/2,y=y0+(m.c-1)*dy,lab=m.x!=null?m.x:(b.etiquetas===false?'':corto(midiCF(m.c,m.f)));
  s+=`<g class="amk ${m.col||''}" pointer-events="none"><circle cx="${x}" cy="${y}" r="10"/>${lab?`<text x="${x}" y="${y+3.6}" text-anchor="middle">${esc(lab)}</text>`:''}</g>`});
 if(b.todas){for(let c=1;c<=6;c++)for(let f=d;f<=h;f++){const m=midiCF(c,f);if(NB[m%12]&&!b.alteradas)continue;if((b.marcas||[]).some(k=>k.c===c&&k.f===f))continue;const x=x0+(f-d)*fw+fw/2,y=y0+(c-1)*dy;s+=`<text x="${x}" y="${y+3.6}" text-anchor="middle" class="amt" pointer-events="none">${corto(m)}</text>`}}
 return s+'<g class="acur"></g></svg>'}
function marcaTemp(svg,c,f,col){const g=svg.querySelector('.acur'),z=svg.querySelector(`[data-c="${c}"][data-f="${f}"]`);if(!g||!z)return;const x=+z.getAttribute('x')+(+z.getAttribute('width'))/2,y=+z.getAttribute('y')+(+z.getAttribute('height'))/2;
 g.innerHTML=`<circle cx="${x}" cy="${y}" r="11" class="${col||'tap'}"/><text x="${x}" y="${y+3.6}" text-anchor="middle" class="acurt">${corto(midiCF(c,f))}</text>`}

/* ---------- tablatura propia, sencilla: grupos de [c,f] por pulso ---------- */
function tabSVG(b,id){const G=b.notas.map(g=>Array.isArray(g[0])?g:[g]),dx=40,x0=26,y0=14,dy=14,W=x0+G.length*dx+14,H=y0+5*dy+(b.dedos?26:14);
 let s=`<svg viewBox="0 0 ${W} ${H}" class="atab" data-tid="${id}" style="width:${Math.max(W*1.15,300)}px;max-width:none"><text x="2" y="${y0+2.5*dy+4}" class="chf">TAB</text>`;
 for(let c=1;c<=6;c++)s+=`<line x1="${x0}" x2="${W-6}" y1="${y0+(c-1)*dy}" y2="${y0+(c-1)*dy}" stroke="currentColor" stroke-width=".9"/>`;
 G.forEach((g,i)=>{const x=x0+i*dx+dx/2;s+=`<rect class="tcol" data-i="${i}" x="${x-dx/2+3}" y="${y0-9}" width="${dx-6}" height="${5*dy+18}" rx="6" fill="transparent"/>`;
  g.forEach(([c,f])=>{const y=y0+(c-1)*dy;s+=`<rect x="${x-9}" y="${y-7}" width="18" height="14" fill="var(--pn)"/><text x="${x}" y="${y+4.5}" text-anchor="middle" class="tn">${f}</text>`});
  if(b.dedos&&b.dedos[i])s+=`<text x="${x}" y="${y0+5*dy+20}" text-anchor="middle" class="chf">${esc(b.dedos[i])}</text>`});
 return s+'</svg>'}
async function tocarTab(b,el){const G=b.notas.map(g=>Array.isArray(g[0])?g:[g]),paso=b.paso||.55;const ev=[];G.forEach((g,i)=>g.forEach(([c,f],k)=>ev.push({t:i*paso+k*.02,n:[midiCF(c,f)],d:paso*1.6})));
 play(ev);const cols=el.querySelectorAll('.tcol');G.forEach((_,i)=>setTimeout(()=>{cols.forEach(r=>r.classList.toggle('on',+r.dataset.i===i))},i*paso*1000+60));setTimeout(()=>cols.forEach(r=>r.classList.remove('on')),G.length*paso*1000+500)}

/* ---------- pentagrama ---------- */
function pentaHTML(b){const ns=(b.notas||[]).map(nota).filter(Boolean);if(!root.PENTA)return'';
 const st=ns.map(n=>({step:PENTA.stepOf(n.l,n.oct),sign:b.alteraciones===false?null:(n.a?n.a:null)}));
 const mn=Math.min(7,...st.map(x=>x.step)),mx=Math.max(15,...st.map(x=>x.step));
 return `<div class="qfig">${PENTA.staff(b.firma||0,st,{range:[mn,mx],aria:b.x||'Pentagrama'})}</div>`+(b.nombres===false||!ns.length?'':`<div class="apn">${ns.map(n=>`<span>${nomNota(n)}</span>`).join('')}</div>`)}

/* ---------- render de un bloque ---------- */
let UID=0;
function bloque(b){const id='a'+(++UID);let h='';
 switch(b.t){
  case'h':return`<h3 class="ah">${md(b.x)}</h3>`;
  case'p':return`<p class="ap">${md(b.x)}</p>`;
  case'nota':return`<div class="anota">💡 ${md(b.x)}</div>`;
  case'lista':return`<ul class="ul">${b.items.map(x=>`<li>${md(x)}</li>`).join('')}</ul>`;
  case'oir':return`<div class="aoir">${b.x?`<p class="ap">${md(b.x)}</p>`:''}<div class="aoirb">${b.items.map((x,i)=>`<button class="chip big" data-oir="${id}:${i}">🔊 ${esc(x.t)}</button>`).join('')}</div></div>`;
  case'mastil':return`<figure class="afig"><div class="ascr">${mastilSVG(b,id)}</div><figcaption><span class="dim">${b.x?md(b.x)+' · ':''}Toca el mástil para oír cada nota${(b.hasta==null?12:b.hasta)-(b.desde||0)>6?' (desliza para ver más trastes)':''}.</span> <b data-mst="${id}"></b>${b.marcas&&b.marcas.length&&b.sonarMarcas!==false?` <button class="chip" data-mplay="${id}">🔊 Las marcadas</button>`:''}</figcaption></figure>`;
  case'acordes':if(root.RAS)b.lista.forEach(a=>RAS.forma(a));return`<figure class="afig"><div class="aacs">${b.lista.map(a=>`<button class="aac" data-acor="${esc(a)}" aria-label="Oír ${esc(a)}">${root.DIAG?DIAG.chord(a):a}${b.notas!==false?`<small>${acordeMidis(a).map(corto).join(' · ')}</small>`:''}<span class="dim">🔊</span></button>`).join('')}</div>${b.x?`<figcaption class="dim">${md(b.x)}</figcaption>`:''}</figure>`;
  case'penta':return`<figure class="afig">${pentaHTML(b)}<figcaption>${b.x?`<span class="dim">${md(b.x)}</span> `:''}<button class="chip" data-pplay="${id}">🔊 Oír</button>${b.junto!==false&&(b.notas||[]).length>1&&b.acorde?` <button class="chip" data-pplayj="${id}">🔊 A la vez</button>`:''}</figcaption></figure>`;
  case'tab':return`<figure class="afig"><div class="ascr">${tabSVG(b,id)}</div><figcaption>${b.x?`<span class="dim">${md(b.x)}</span> `:''}<button class="chip" data-tplay="${id}">▶ Oír con cursor</button></figcaption></figure>`;
  case'tabla':return`<div class="ascr"><table class="ttab">${b.cab?`<tr>${b.cab.map(x=>`<th>${md(x)}</th>`).join('')}</tr>`:''}${b.filas.map(f=>`<tr>${f.map(x=>`<td>${md(x)}</td>`).join('')}</tr>`).join('')}</table></div>${b.x?`<p class="dim">${md(b.x)}</p>`:''}`;
  case'reto':return`<div class="areto" data-reto="${id}"></div>`;
  case'rasgueo':return root.RAS?rasHTML(b,id):'';
  case'cajas':return root.RAS?cajasBloque(b,id):'';
 }return''}
const REG={};
function render(el,blocks){const ids=[];el.innerHTML=blocks.map(b=>{const h=bloque(b);const id='a'+UID;REG[id]=b;ids.push(id);return h}).join('');
 el.querySelectorAll('[data-reto]').forEach(r=>reto(r,REG[r.dataset.reto]));}
/* un único escuchador para todos los bloques */
document.addEventListener('click',e=>{const t=e.target;
 const o=t.closest('[data-oir]');if(o){const[id,i]=o.dataset.oir.split(':');const b=REG[id];if(b){o.classList.add('on');const it=b.items[+i],d=sonar(it);Promise.resolve(d).then(dd=>setTimeout(()=>o.classList.remove('on'),(dd||1)*1000))}return}
 const rp=t.closest('[data-rplay]');if(rp){rasPlay(rp.dataset.rplay,!!rp.dataset.lento);return}
 if(t.closest('[data-rstop]')){root.RAS&&RAS.parar();document.querySelectorAll('.rk.on,.caja.on,.cpul i.on').forEach(x=>x.classList.remove('on'));return}
 const a=t.closest('[data-acor]');if(a){play(rasgueo(acordeMidis(a.dataset.acor)));return}
 const z=t.closest('.amst .az');if(z){const svg=z.closest('svg'),id=svg.dataset.mid,c=+z.dataset.c,f=+z.dataset.f,m=midiCF(c,f);play([{t:0,n:[m],d:1.6}]);
  if(svg.dataset.reto){svg.dispatchEvent(new CustomEvent('toque',{detail:{c,f,m}}));return}
  marcaTemp(svg,c,f);const lb=document.querySelector(`[data-mst="${id}"]`);if(lb)lb.textContent=`Cuerda ${c}, ${f?'traste '+f:'al aire'}: ${nombre(m)}`;return}
 const mp=t.closest('[data-mplay]');if(mp){const b=REG[mp.dataset.mplay];if(b)play(melEv(b.marcas.map(k=>midiCF(k.c,k.f)),b.paso||.55));return}
 const pp=t.closest('[data-pplay]');if(pp){const b=REG[pp.dataset.pplay];if(b)play(melEv(b.notas.map(s=>nota(s).midi),b.paso||.6));return}
 const pj=t.closest('[data-pplayj]');if(pj){const b=REG[pj.dataset.pplayj];if(b)play([{t:0,n:b.notas.map(s=>nota(s).midi),d:2.4}]);return}
 const tp=t.closest('[data-tplay]');if(tp){const b=REG[tp.dataset.tplay],svg=document.querySelector(`[data-tid="${tp.dataset.tplay}"]`);if(b&&svg)tocarTab(b,svg);return}
});

/* ---------- práctica guiada ---------- */
const PCN=['Do','Do♯/Re♭','Re','Re♯/Mi♭','Mi','Fa','Fa♯/Sol♭','Sol','Sol♯/La♭','La','La♯/Si♭','Si'];
function reto(el,b){let i=0;const fin=()=>{el.innerHTML=`<div class="qok">✓ ${md(b.fin||'¡Hecho! Ya puedes pasar al paso siguiente.')}</div><button class="chip" data-otra>↻ Repetir</button>`;el.querySelector('[data-otra]').onclick=()=>{i=0;paso()}};
 const cab=()=>`<div class="aretoh"><b>Prueba tú</b> <span class="dim">${i+1} de ${b.pide.length}</span></div><p class="ap">${md(b.pide[i].x)}</p>`;
 function paso(){if(i>=b.pide.length)return fin();const p=b.pide[i];
  if(b.tipo==='mastil'){const id='r'+(++UID);el.innerHTML=cab()+`<div class="ascr">${mastilSVG({desde:b.desde||0,hasta:b.hasta==null?12:b.hasta,marcas:p.marcas||b.marcas||[]},id)}</div><p class="dim" data-rmsg></p>`;
   const svg=el.querySelector('svg');svg.dataset.reto='1';let fallos=0;
   svg.addEventListener('toque',ev=>{const{c,f,m}=ev.detail,ok=(p.c==null||p.c===c)&&(p.f==null||p.f===f)&&(p.pc==null||((m%12)+12)%12===p.pc);marcaTemp(svg,c,f,ok?'ok':'ko');const msg=el.querySelector('[data-rmsg]');
    if(ok){msg.innerHTML=`<span class="qok">✓ ${nombre(m)} (cuerda ${c}, ${f?'traste '+f:'al aire'})</span>`;i++;setTimeout(paso,1100)}
    else{fallos++;msg.innerHTML=`✗ Eso es ${nombre(m)}.${fallos>=2&&p.pista?' Pista: '+md(p.pista):''}`}})}
  else if(b.tipo==='notas'){let sel=new Set();const dib=()=>{el.innerHTML=cab()+`<div class="qopts c3">${PCN.map((t,k)=>`<button class="qo ${sel.has(k)?'sel':''}" data-pc="${k}"><b>${t}</b></button>`).join('')}</div><div class="row"><button class="btn pri" data-comp>Comprobar</button><button class="chip" data-oirsel>🔊 Oír lo marcado</button></div><p data-rmsg class="dim"></p>`;
    el.querySelectorAll('[data-pc]').forEach(x=>x.onclick=()=>{const k=+x.dataset.pc;sel.has(k)?sel.delete(k):sel.add(k);play([{t:0,n:[60+k],d:1}]);x.classList.toggle('sel')});
    el.querySelector('[data-oirsel]').onclick=()=>{const ks=[...sel].sort((a,b)=>a-b);play(melEv(ks.map(k=>60+k),.4).concat([{t:ks.length*.4+.2,n:ks.map(k=>60+k),d:2}]))};
    el.querySelector('[data-comp]').onclick=()=>{const want=new Set(p.pcs),ok=want.size===sel.size&&[...want].every(k=>sel.has(k));const msg=el.querySelector('[data-rmsg]');
     if(ok){msg.innerHTML=`<span class="qok">✓ Bien: ${p.pcs.map(k=>PCN[k]).join(' – ')}</span>`;play(melEv(p.pcs.map(k=>60+k),.35).concat([{t:p.pcs.length*.35+.2,n:p.pcs.map(k=>60+k),d:2}]));i++;setTimeout(paso,1800)}
     else msg.innerHTML=`✗ No es eso.${p.pista?' Pista: '+md(p.pista):''}`}};dib()}
  else if(b.tipo==='elige'){el.innerHTML=cab()+`${p.oir?`<button class="chip big" data-roir>🔊 Escuchar</button>`:''}<div class="qopts c2">${p.ops.map((t,k)=>`<button class="qo" data-op="${k}"><b>${md(t)}</b></button>`).join('')}</div><p data-rmsg></p>`;
   const ro=el.querySelector('[data-roir]');const suena=()=>sonar(p.oir);if(ro){ro.onclick=suena;suena()}
   el.querySelectorAll('[data-op]').forEach(x=>x.onclick=()=>{const k=+x.dataset.op,msg=el.querySelector('[data-rmsg]');if(k===p.ok){x.classList.add('ok');msg.innerHTML=`<span class="qok">✓ ${md(p.por||'Bien.')}</span>`;i++;setTimeout(paso,1500)}else{x.classList.add('ko');msg.innerHTML=`✗ ${md(p.pista||'Prueba otra vez.')}`}})}}
 paso()}
root.APR={tocarRitmo,render,nota,midiCF,acordeMidis,evDe,play};
})(window);
