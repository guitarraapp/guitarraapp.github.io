/* Cursos · partitura de ritmo. Dibujo en SVG copiado y adaptado de Ritmos v3.0 (sin librerías).
   Necesita lib/gen.js (G). */
(function(root){'use strict';
const Y0=60;
const SPAN=d=>19+27*Math.pow(d/24,.6),SPMIN=d=>9+17*Math.pow(d/24,.55);
const PADL=12,PADR=8;
const isBeam=x=>!x.r&&(x.b==='e'||x.b==='s');
function beamGroups(m,bt){const G2=[];let cur=null;
 m.forEach((x,i)=>{const beat=Math.floor(x.t/bt+1e-9);if(isBeam(x)&&cur&&cur.beat===beat&&cur.tp===(x.tp?1:0))cur.ix.push(i);else{if(cur&&cur.ix.length>1)G2.push(cur.ix);cur=isBeam(x)?{beat,ix:[i],tp:x.tp?1:0}:null}});
 if(cur&&cur.ix.length>1)G2.push(cur.ix);return G2}
function syl(t,M){const bt=M.bt,p=Math.round(t%bt),n=Math.floor(t/bt+1e-9)+1;
 if(p===0)return String(n);
 if(!M.comp)return({12:'y',6:'i',18:'a',8:'si',16:'llo'})[p]||'·';
 return({12:'y',24:'a'})[p]||'·'}
function drawMeasure(m,M,x0,scale,o){let g='',xs=[],x=x0+PADL;
 m.forEach(ev=>{xs.push(x+6.5);x+=SPAN(ev.d)*scale});
 const xEnd=x+PADR,bg=beamGroups(m,M.bt),inBeam=new Map();bg.forEach((ix,gi)=>ix.forEach(i=>inBeam.set(i,gi)));
 const BY=Y0-35,STEM=Y0-32;
 m.forEach((ev,i)=>{const hx=xs[i],id=o.id?` id="${o.id}-${i}"`:'';let s='';
  if(!ev.r){const hollow=ev.b==='h'||ev.b==='w';
   s+=ev.b==='w'?`<ellipse cx="${hx}" cy="${Y0}" rx="7.2" ry="4.8" fill="none" stroke="currentColor" stroke-width="2.2"/>`
     :`<ellipse cx="${hx}" cy="${Y0}" rx="6.3" ry="4.6" transform="rotate(-20 ${hx} ${Y0})" fill="${hollow?'none':'currentColor'}" stroke="currentColor" stroke-width="${hollow?1.9:1.2}"/>`;
   if(ev.b!=='w'){const sx=hx+5.6,top=inBeam.has(i)?BY:STEM;s+=`<line x1="${sx}" x2="${sx}" y1="${Y0-1}" y2="${top}" stroke="currentColor" stroke-width="1.5"/>`;
    if(!inBeam.has(i)&&(ev.b==='e'||ev.b==='s'))for(let k=0;k<(ev.b==='s'?2:1);k++){const yy=STEM+k*7;s+=`<path d="M${sx},${yy} c2,7 11,9 7,19 c2,-8 -3,-11 -7,-13 z" fill="currentColor"/>`}}
   if(ev.dot)s+=`<circle cx="${hx+11.5}" cy="${Y0-3.5}" r="2.1" fill="currentColor"/>`;
  }else{const b=ev.b,pt=o.penta;
   if(b==='w')s+=`<rect x="${hx-6}" y="${pt?Y0-10:Y0}" width="12" height="5" fill="currentColor"/>`;
   else if(b==='h')s+=`<rect x="${hx-6}" y="${Y0-5}" width="12" height="5" fill="currentColor"/>`;
   else if(b==='q')s+=`<path d="M${hx-2},${Y0-15} l5.5,6.5 l-5.5,5.5 l5.5,6.5 c-6,-2 -8.5,3 -3.5,7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`;
   else{const n=b==='e'?1:2;s+=`<line x1="${hx+4+n}" x2="${hx-2}" y1="${Y0-7}" y2="${Y0+9+n*5}" stroke="currentColor" stroke-width="1.6"/>`;
    for(let k=0;k<n;k++){const cy=Y0-6+k*7,cx=hx-2.5+k*1.3;s+=`<circle cx="${cx}" cy="${cy}" r="2.5" fill="currentColor"/><path d="M${cx},${cy+1} q4,1.5 ${7.5-k*1.3},-3" fill="none" stroke="currentColor" stroke-width="1.4"/>`}}
   if(ev.dot)s+=`<circle cx="${hx+11}" cy="${Y0-5}" r="2" fill="currentColor"/>`}
  g+=`<g class="ev${ev.r?' rest':''}"${id}>${s}</g>`});
 bg.forEach(ix=>{const sx=i=>xs[i]+5.6,a=sx(ix[0]),b=sx(ix[ix.length-1]);g+=`<rect x="${a-.75}" y="${BY}" width="${b-a+1.5}" height="4.6" fill="var(--nt)"/>`;
  ix.forEach((i,k)=>{if(m[i].b!=='s')return;const nx=ix[k+1],pv=ix[k-1];
   if(nx!==undefined&&m[nx].b==='s')g+=`<rect x="${sx(i)-.75}" y="${BY+7}" width="${sx(nx)-sx(i)+1.5}" height="4.6" fill="var(--nt)"/>`;
   else if(!(pv!==undefined&&m[pv].b==='s')){const L=9,toL=nx===undefined;g+=`<rect x="${toL?sx(i)-L:sx(i)-.75}" y="${BY+7}" width="${L+.75}" height="4.6" fill="var(--nt)"/>`}})});
 m.forEach((ev,i)=>{if(ev.tie&&m[i+1]){const a=xs[i]+3,b=xs[i+1]-3;g+=`<path d="M${a},${Y0+7} Q${(a+b)/2},${Y0+15} ${b},${Y0+7} Q${(a+b)/2},${Y0+12} ${a},${Y0+7}" fill="var(--nt)" stroke="var(--nt)" stroke-width=".8"/>`}});
 const tps={};m.forEach((ev,i)=>{if(ev.tp)(tps[ev.tp]=tps[ev.tp]||[]).push(i)});
 Object.values(tps).forEach(ix=>{const a=xs[ix[0]]-6,b=xs[ix[ix.length-1]]+10,mid=(a+b)/2,beamed=bg.some(g2=>g2.length===ix.length&&g2.every((v,k)=>v===ix[k]));
  if(beamed)g+=`<text x="${mid}" y="${BY-5}" style="font:italic 700 12px Georgia,serif;fill:var(--nt);text-anchor:middle">3</text>`;
  else{const y=Y0-46;g+=`<path d="M${a},${y+5} v-5 h${mid-a-7} M${mid+7},${y} h${b-mid-7} v5" fill="none" stroke="var(--nt)" stroke-width="1"/><text x="${mid}" y="${y+4}" style="font:italic 700 12px Georgia,serif;fill:var(--nt);text-anchor:middle">3</text>`}});
 if(o.count)m.forEach((ev,i)=>{const prevTie=i>0&&m[i-1].tie,txt=syl(ev.t,M),dimmed=ev.r||prevTie;g+=`<text class="cnt" x="${xs[i]}" y="${Y0+34}"${o.id?` id="${o.id}-c${i}"`:''} style="${dimmed?'opacity:.45':''}">${dimmed?'('+txt+')':txt}</text>`});
 return{g,xs,xEnd}}
const staffLine=(x1,x2)=>`<line x1="${x1}" x2="${x2}" y1="${Y0}" y2="${Y0}" stroke="var(--dm)" stroke-width="1"/>`;
const clef=x=>`<rect x="${x}" y="${Y0-11}" width="4" height="22" fill="var(--nt)"/><rect x="${x+7}" y="${Y0-11}" width="4" height="22" fill="var(--nt)"/>`;
function tsig(x,M){const f='font:800 19px Georgia,serif;fill:var(--nt);text-anchor:middle';return`<text x="${x+9}" y="${Y0-3}" style="${f}">${M.n}</text><text x="${x+9}" y="${Y0+17}" style="${f}">${M.comp?8:4}</text>`}

/* compases fijos escritos en la mini-notación de Ritmos («q rq e e», «t(e e e)»…) */
function fixedEx(meter,pats){const M=G.meter(meter);let tpBase=0;
 const measures=pats.map(s=>{const ev=G.parse(s);let t=0,maxTp=0;const out=ev.map(x=>{const o={t,d:x.d,b:x.b,dot:x.dot,r:x.r,tie:x.tie,tp:x.tp?tpBase+x.tp:0};t+=x.d;if(x.tp>maxTp)maxTp=x.tp;return o});
  tpBase+=maxTp;if(Math.abs(t-M.mt)>1e-6)throw new Error('Compás incompleto: '+s);return out});
 return{meter:M.ts,measures}}

/* dibuja el ejercicio en líneas que caben en el ancho. Devuelve {html,LAY} */
function render(ex,Wpx,opt){opt=opt||{};const M=G.meter(ex.meter),cnt=opt.count!==false,z=opt.zoom||.85;
 Wpx=Math.max(240,Wpx);const W=Wpx/z,H=Y0+(cnt?44:26),clefW=18,tsW=24;
 const nat=ex.measures.map(m=>PADL+PADR+m.reduce((a,x)=>a+SPAN(x.d),0)),mins=ex.measures.map((m,i)=>Math.max(PADL+PADR+m.reduce((a,x)=>a+SPMIN(x.d),0),(W>600?.85:0)*nat[i]));
 const maxPL=opt.maxPL||(Wpx<600?Math.max(1,Math.floor(192/M.mt)):99);
 const lines=[];let cur=[],acc=0;
 ex.measures.forEach((m,i)=>{const pfx=clefW+(lines.length===0?tsW:0);
  if(cur.length&&(pfx+acc+mins[i]>W-4||cur.length>=maxPL)){lines.push(cur);cur=[];acc=0}cur.push(i);acc+=mins[i]});
 if(cur.length)lines.push(cur);
 if(lines.length>1){const n=ex.measures.length,k=lines.length,per=Math.ceil(n/k),bal=[];for(let i=0;i<n;i+=per)bal.push([...Array(Math.min(per,n-i)).keys()].map(j=>i+j));
  if(bal.length===k&&bal.every(ix=>ix.length<=maxPL)&&bal.every((ix,li)=>clefW+(li===0?tsW:0)+ix.reduce((a,i)=>a+mins[i],0)<=W-4))lines.splice(0,k,...bal)}
 let html='';const LAY={lines:[],M,ev:[],tot:M.mt*ex.measures.length,H,scale:Wpx/W};
 lines.forEach((ix,li)=>{const pfx=4+clefW+(li===0?tsW:0),avail=W-pfx-6,sumNat=ix.reduce((a,i)=>a+nat[i],0);
  let sc=avail/sumNat;const isLast=li===lines.length-1;if(sc>1.6)sc=isLast&&lines.length>1?Math.min(sc,1.25):1.6;
  let g=clef(6);if(li===0)g+=tsig(4+clefW,M);let x=pfx;
  ix.forEach(mi=>{const r=drawMeasure(ex.measures[mi],M,x,sc,{id:opt.id?opt.id+mi:null,count:cnt});g+=r.g;
   ex.measures[mi].forEach((ev,k)=>{LAY.ev.push({mi,k,li,x:r.xs[k],t0:mi*M.mt+ev.t,t1:mi*M.mt+ev.t+ev.d,xe:k<ex.measures[mi].length-1?r.xs[k+1]:r.xEnd})});
   const last=mi===ex.measures.length-1;
   g+=last?`<line x1="${r.xEnd-5}" x2="${r.xEnd-5}" y1="${Y0-14}" y2="${Y0+14}" stroke="var(--nt)" stroke-width="1.2"/><rect x="${r.xEnd-2}" y="${Y0-14}" width="4" height="28" fill="var(--nt)"/>`
     :`<line x1="${r.xEnd}" x2="${r.xEnd}" y1="${Y0-14}" y2="${Y0+14}" stroke="var(--nt)" stroke-width="1.2"/>`;
   x=r.xEnd});
  html+=`<div class="ln" data-li="${li}"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMinYMin meet">${staffLine(4,x)}${g}</svg></div>`});
 return{html,LAY}}

/* cursor y resaltado (la caja debe tener position:relative y un #cursor dentro) */
function cursorAt(box,LAY,tk,idp){const cu=box.querySelector('.cursor');if(!LAY||!cu)return null;
 if(tk<0){cu.style.display='none';hl(box,null,idp);return null}
 const e=LAY.ev.find(x=>tk>=x.t0-1e-6&&tk<x.t1);if(!e){cu.style.display='none';return null}
 const ln=box.querySelector(`.ln[data-li="${e.li}"]`);if(!ln)return null;
 const xs=e.x+(e.xe-e.x)*(tk-e.t0)/(e.t1-e.t0)-9,s=LAY.scale;
 cu.style.display='block';cu.style.left=(ln.offsetLeft+xs*s)+'px';cu.style.top=(ln.offsetTop+(Y0-44)*s)+'px';cu.style.height=(64*s)+'px';
 hl(box,e,idp);return e}
function hl(box,e,idp){const id=e?`${idp}${e.mi}-${e.k}`:null;if(box._hl===id)return;
 const sw=(i,on)=>{const a=document.getElementById(i),c=document.getElementById(i.replace(/-(\d+)$/,'-c$1'));a&&a.classList.toggle('on',on);c&&c.classList.toggle('on',on)};
 if(box._hl)sw(box._hl,false);box._hl=id;if(id)sw(id,true)}

/* icono pequeño de una célula (para mostrar un patrón suelto) */
function snippetSVG(pat,meter){try{const ex=fixedEx(meter||'4/4',[pat]),M=G.meter(ex.meter),r=drawMeasure(ex.measures[0],M,0,1,{count:true});const w=r.xEnd+4;
 return`<svg viewBox="0 6 ${w} ${Y0+44}" style="height:84px;max-width:100%">${staffLine(0,w)}${r.g}</svg>`}catch(e){return''}}

root.PART={Y0,render,fixedEx,cursorAt,snippetSVG,syl};
})(window);
