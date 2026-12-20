/* Cursos · diagramas de acordes y de mástil (SVG propio, sin librerías).
   Formato de un acorde: trastes de la cuerda 6 a la 1 (x = no se toca, 0 = al aire) y dedos. */
(function(root){'use strict';
const CH={
 'Am':{f:'x02210',d:'x02310'},
 'Em':{f:'022000',d:'023000'},
 'C': {f:'x32010',d:'x32010'},
 'G': {f:'320003',d:'210003'},
 'Dm':{f:'xx0231',d:'xx0231'},
 'A': {f:'x02220',d:'x01230'},
 'E': {f:'022100',d:'023100'},
 'D': {f:'xx0232',d:'xx0132'},
 'Bm':{f:'x24432',d:'x13421',b:{t:2,de:5,a:1}},
 'F#':{f:'244322',d:'134211',b:{t:2,de:6,a:1}}
};
const COLS=['currentColor'];
function chord(name,opt){opt=opt||{};const c=CH[name];if(!c)return`<div class="chd"><b>${name}</b></div>`;
 const fr=[...c.f].map(x=>x==='x'?-1:+x),dd=[...c.d];
 const used=fr.filter(x=>x>0),maxF=Math.max(3,...used),base=maxF>4?Math.min(...used):1,nF=4;
 const W=104,H=134,x0=18,y0=38,dx=(W-2*x0+8)/5,dy=20;
 let s=`<svg viewBox="0 0 ${W} ${H}" class="chsvg" role="img" aria-label="Acorde ${name}">`;
 s+=`<text x="${W/2}" y="14" class="chn">${name}</text>`;
 for(let i=0;i<6;i++)s+=`<line x1="${x0+i*dx}" x2="${x0+i*dx}" y1="${y0}" y2="${y0+nF*dy}" stroke="currentColor" stroke-width="1.2"/>`;
 for(let j=0;j<=nF;j++)s+=`<line x1="${x0}" x2="${x0+5*dx}" y1="${y0+j*dy}" y2="${y0+j*dy}" stroke="currentColor" stroke-width="${j===0&&base===1?4:1.2}"/>`;
 if(base>1)s+=`<text x="${x0-5}" y="${y0+dy*.7}" class="chf" text-anchor="end">${base}</text>`;
 if(c.b){const i1=6-c.b.de,i2=5,y=y0+(c.b.t-base+.5)*dy;s+=`<rect x="${x0+i1*dx-6}" y="${y-6}" width="${(i2-i1)*dx+12}" height="12" rx="6" fill="currentColor"/>`;}
 fr.forEach((f,i)=>{const x=x0+i*dx;
  if(f<0)s+=`<text x="${x}" y="${y0-6}" class="chm" text-anchor="middle">×</text>`;
  else if(f===0)s+=`<circle cx="${x}" cy="${y0-10}" r="4" fill="none" stroke="currentColor" stroke-width="1.4"/>`;
  else{const y=y0+(f-base+.5)*dy,isB=c.b&&f===c.b.t&&i>=6-c.b.de;if(!isB||dd[i]!==String(c.b.a))s+=`<circle cx="${x}" cy="${y}" r="7.5" fill="currentColor"/>`;
   if(dd[i]&&dd[i]!=='0'&&dd[i]!=='x'&&!(isB&&i>6-c.b.de))s+=`<text x="${x}" y="${y+3.8}" class="chd2" text-anchor="middle">${dd[i]}</text>`}});
 return s+'</svg>'}
/* escala en el mástil: notas [{c:cuerda 1-6, t:traste, n:'Do'}] en orden */
const ESCALAS={
 escalaDo:{titulo:'Escala de Do mayor en primera posición',notas:[{c:5,t:3,n:'Do'},{c:4,t:0,n:'Re'},{c:4,t:2,n:'Mi'},{c:4,t:3,n:'Fa'},{c:3,t:0,n:'Sol'},{c:3,t:2,n:'La'},{c:2,t:0,n:'Si'},{c:2,t:1,n:'Do'}]}
};
function mastil(id){const e=ESCALAS[id];if(!e)return'';const nF=4,W=330,H=150,x0=50,y0=22,dx=(W-x0-14)/nF,dy=20;
 let s=`<svg viewBox="0 0 ${W} ${H}" class="msvg" role="img" aria-label="${e.titulo}">`;
 for(let c=1;c<=6;c++){const y=y0+(c-1)*dy;s+=`<line x1="${x0}" x2="${W-14}" y1="${y}" y2="${y}" stroke="currentColor" stroke-width="${.8+c*.25}"/><text x="2" y="${y+4}" class="chf">${c}ª</text>`}
 for(let f=0;f<=nF;f++){const x=x0+f*dx;s+=`<line x1="${x}" x2="${x}" y1="${y0}" y2="${y0+5*dy}" stroke="currentColor" stroke-width="${f===0?4:1.2}"/>`;if(f)s+=`<text x="${x-dx/2}" y="${y0+5*dy+18}" class="chf" text-anchor="middle">${f}</text>`}
 e.notas.forEach((n,k)=>{const y=y0+(n.c-1)*dy,x=n.t===0?x0-16:x0+(n.t-.5)*dx;
  s+=n.t===0?`<circle cx="${x}" cy="${y}" r="9" fill="var(--pn)" stroke="currentColor" stroke-width="1.6"/>`:`<circle cx="${x}" cy="${y}" r="9" fill="var(--ac)"/>`;
  s+=`<text x="${x}" y="${y+3.5}" class="mn" text-anchor="middle" style="fill:${n.t===0?'currentColor':'var(--on)'}">${n.n}</text>`});
 return s+`</svg><div class="dim" style="text-align:center">${e.titulo}: cuerdas 1ª (arriba, la más fina) a 6ª; números de abajo = trastes; círculo vacío = al aire.</div>`}
root.DIAG={chord,mastil,CH,ESCALAS};
})(window);
DIAG.CH['F']={f:'133211',d:'134211',b:{t:1,de:6,a:1}};
DIAG.CH['G7']={f:'320001',d:'320001'};   /* Fase 5: Curso 9, lección 2.5 */
/* 5.2: acordes de séptima y alguno más para las lecciones de armonía */
Object.assign(DIAG.CH,{
 'E7':{f:'020100',d:'020100'},'A7':{f:'x02020',d:'x01020'},'D7':{f:'xx0212',d:'xx0213'},'B7':{f:'x21202',d:'x21304'},
 'C7':{f:'x32310',d:'x32410'},'Cmaj7':{f:'x32000',d:'x32000'},'Am7':{f:'x02010',d:'x02010'},'Em7':{f:'022030',d:'012030'},
 'Dm7':{f:'xx0211',d:'xx0211'},'Fmaj7':{f:'xx3210',d:'xx3210'},'Cm':{f:'x35543',d:'x13421',b:{t:3,de:5,a:1}},'F#m':{f:'244222',d:'134111',b:{t:2,de:6,a:1}}
});
