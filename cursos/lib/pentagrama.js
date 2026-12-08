/* Cursos de guitarra · pentagrama en clave de Sol (Fase 5).
   Copiado TAL CUAL de Solfeo · Guitarra 3.0.0 (index.html): glifos (clave, sostenido, bemol, becuadro),
   alturas escritas, armaduras, accGlyph(), noteSvg() y drawStaff(). Solo se añade la envoltura PENTA.
   Altura escrita de la guitarra: step 0 = Mi3 (6.ª al aire); la 1.ª línea del pentagrama es Mi4 (step 7). */
(function(root){'use strict';
const G_CLEF="M434 2Q464 -103 464 -170Q464 -223 427.0 -257.0Q390 -291 337 -291Q287 -291 250.0 -261.5Q213 -232 213 -190Q213 -160 233.5 -133.5Q254 -107 283.5 -107.0Q313 -107 331.5 -128.5Q350 -150 350 -178Q350 -240 280 -240Q298 -268 338 -268Q353 -268 368.5 -263.5Q384 -259 401.0 -248.0Q418 -237 428.5 -213.5Q439 -190 439 -157Q439 -136 411 -6Q389 -12 356 -12Q259 -12 189.5 60.0Q120 132 120 232Q120 267 131.5 303.0Q143 339 157.5 366.5Q172 394 200.5 428.5Q229 463 248.5 483.5Q268 504 303 539Q280 621 280 689Q280 779 313.0 839.5Q346 900 379 900Q389 900 401.5 887.0Q414 874 426.0 851.0Q438 828 446.5 790.5Q455 753 455 710Q455 551 342 447L368 329Q384 332 397 332Q458 332 500.0 282.5Q542 233 542 162Q542 44 434 2ZM426 746Q426 801 394 801Q358 801 333.0 748.0Q308 695 308 630Q308 588 321 557Q359 580 392.5 639.5Q426 699 426 746ZM498 128Q498 183 466.0 216.0Q434 249 383 249L428 23Q498 52 498 128ZM407 17 361 247Q334 241 311.5 214.0Q289 187 289 158Q289 143 295.0 128.5Q301 114 309.5 104.0Q318 94 327.0 86.0Q336 78 342.0 74.5Q348 71 348 71L340 66Q307 75 277.5 106.0Q248 137 248 184Q248 231 277.5 270.5Q307 310 343 323L325 430Q168 299 168 177Q168 104 223.0 55.0Q278 6 348 6Q365 6 407 17Z";
const G_SHARP="M365 24 319 6V-193L275 -209V-10L138 -63V-262L94 -279V-80L50 -96V0L94 17V262L50 245V341L94 358V589L138 606V376L275 429V659L319 675V446L365 464V366L319 348V104L365 122ZM275 88V332L138 279V34Z";
const G_FLAT="M222 441Q275 441 302.0 408.0Q329 375 329 317Q329 273 299.5 234.0Q270 195 192.5 117.0Q115 39 56 -34V783L99 802V402Q148 441 222 441ZM232 308Q232 373 183 373Q159 373 134.5 358.5Q110 344 99 319V87Q159 155 195.5 214.5Q232 274 232 308Z";
const G_NAT="M324 -273 280 -290V3L56 -87V656L99 675V344L324 433ZM280 93V328L99 254V19Z";


const LET=['Mi','Fa','Sol','La','Si','Do','Re'];
const SEMI=[1,2,2,2,1,2,2];
const NAT=[],NAT2STEP={};
(()=>{let m=52;for(let s=0;s<=27;s++){NAT[s]=m;NAT2STEP[m]=s;m+=SEMI[s%7];}})();

const KEYS={C:{n:'Do M / La m (sin alteraciones)',s:0},G:{n:'Sol M / Mi m (1 ♯)',s:1},D:{n:'Re M / Si m (2 ♯)',s:2},A:{n:'La M / Fa♯ m (3 ♯)',s:3},
  E:{n:'Mi M / Do♯ m (4 ♯)',s:4},F:{n:'Fa M / Re m (1 ♭)',s:-1},Bb:{n:'Si♭ M / Sol m (2 ♭)',s:-2},Eb:{n:'Mi♭ M / Do m (3 ♭)',s:-3}};
const SH_ORD=['Fa','Do','Sol','Re','La','Mi'],FL_ORD=['Si','Mi','La','Re','Sol','Do'];
const SH_STEP=[15,12,16,13,10,14],FL_STEP=[11,14,10,13,9,12];

const STY=st=>110-(st-7)*5;   // 1ª línea (Mi4, step 7) en y=110
const A_SC=.028;

function accGlyph(sign,x,y,col){
  if(sign===1)return`<path transform="translate(${x},${y+195*A_SC}) scale(${A_SC},${-A_SC})" d="${G_SHARP}" fill="${col}"/>`;
  if(sign===-1)return`<path transform="translate(${x+2},${y+150*A_SC}) scale(${A_SC},${-A_SC})" d="${G_FLAT}" fill="${col}"/>`;
  return`<path transform="translate(${x+2},${y+192*A_SC}) scale(${A_SC},${-A_SC})" d="${G_NAT}" fill="${col}"/>`;
}

function noteSvg(n,x,col,small){
  const y=STY(n.step),lw=small?10:12;let h='';
  for(let s=5;s>=n.step;s-=2)h+=`<line x1="${x-lw}" y1="${STY(s)}" x2="${x+lw}" y2="${STY(s)}" stroke="#334155" stroke-width="1.4"/>`;
  for(let s=17;s<=n.step;s+=2)h+=`<line x1="${x-lw}" y1="${STY(s)}" x2="${x+lw}" y2="${STY(s)}" stroke="#334155" stroke-width="1.4"/>`;
  if(n.sign!=null&&n.sign!==undefined)h+=accGlyph(n.sign,x-25,y,col);
  h+=`<ellipse cx="${x}" cy="${y}" rx="7.4" ry="5.1" fill="${col}"/><ellipse cx="${x}" cy="${y}" rx="3.6" ry="2.5" transform="rotate(-38 ${x} ${y})" fill="#fff"/>`;
  return h;
}

function drawStaff(svg,o){
  const k=KEYS[o.key].s,ks=Math.abs(k),sp=o.compact?36:78,x0=62+ks*9+(o.compact?6:16),n=o.notes.length;
  const W=Math.max(330,x0+n*sp+22);
  const top=Math.min(60,STY(o.range[1])-10)-(o.labels?18:6),bot=Math.max(120,STY(o.range[0])+10)+(o.labels?22:6);
  svg.setAttribute('viewBox',`0 ${top} ${W} ${bot-top}`);
  let h='';
  for(let i=0;i<5;i++){const y=70+i*10;h+=`<line x1="6" y1="${y}" x2="${W-6}" y2="${y}" stroke="#334155" stroke-width="1.3"/>`;}
  h+=`<line x1="6" y1="70" x2="6" y2="110" stroke="#334155" stroke-width="1.3"/>`;
  const c=.065;h+=`<path transform="translate(10,${100+187*c}) scale(${c},${-c})" d="${G_CLEF}" fill="#0f172a"/>`;
  for(let i=0;i<ks;i++){const st=k>0?SH_STEP[i]:FL_STEP[i];h+=accGlyph(k>0?1:-1,52+i*9,STY(st),'#0f172a');}
  h+=`<line x1="${W-12}" y1="70" x2="${W-12}" y2="110" stroke="#334155" stroke-width="1.3"/><line x1="${W-7}" y1="70" x2="${W-7}" y2="110" stroke="#334155" stroke-width="3.5"/>`;
  o.notes.forEach((it,i)=>{
    const x=x0+sp*(i+.5),cur=i===o.cur;
    if(o.bars&&i>0)h+=`<line x1="${x-sp/2}" y1="70" x2="${x-sp/2}" y2="110" stroke="#94a3b8" stroke-width="1"/>`;
    if(cur)h+=`<rect x="${x-(o.compact?17:24)}" y="${top+3}" width="${o.compact?34:48}" height="${bot-top-6}" rx="8" fill="rgba(37,99,235,.09)" stroke="#2563eb" stroke-width="1.4" stroke-dasharray="4,3"/>`;
    const col=it.status==='ok'?'#16a34a':it.status==='err'?'#dc2626':it.status==='done'?'#15803d':cur?'#1d4ed8':'#0f172a';
    if(it.hidden){if(cur)h+=`<text x="${x}" y="98" text-anchor="middle" font-size="30" font-weight="800" fill="#2563eb">?</text>`;return;}
    h+=noteSvg(it.note,x,col,o.compact);
    if(o.labels&&(it.status==='ok'||it.status==='err')){
      h+=`<text x="${x}" y="${bot-5}" text-anchor="middle" font-size="14" font-weight="800" fill="${col}">${labO(it.note)}</text>`;
      h+=`<text x="${x}" y="${top+14}" text-anchor="middle" font-size="15" font-weight="900" fill="${col}">${it.status==='ok'?'✓':'✗'}</text>`;}
  });
  svg.innerHTML=h;
}


/* ---- envoltura de Cursos ---- */
const FIRMA={0:'C',1:'G',2:'D',3:'A',4:'E','-1':'F','-2':'Bb','-3':'Eb'};
/* svg con la armadura (número de ♯ positivo, de ♭ negativo) y notas {step,sign} opcionales */
function staff(firma,notes,opt){opt=opt||{};const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 const ns=(notes||[]).map(n=>({note:n,status:''}));
 drawStaff(svg,{notes:ns,cur:-1,key:FIRMA[firma]||'C',compact:!!opt.compact,range:opt.range||[7,15],labels:false,bars:!!opt.bars});
 svg.setAttribute('class','penta');svg.setAttribute('role','img');svg.setAttribute('aria-label',opt.aria||'Pentagrama');return svg.outerHTML}
/* step escrito de una nota natural por su letra (0=Do … 6=Si) en la octava 4 (Do4 = step 5) */
const stepOf=(letra,oct)=>5+letra+(oct-4)*7;
root.PENTA={staff,stepOf,KEYS};
})(window);
