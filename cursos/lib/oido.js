/* Cursos de guitarra · sonido para oído y teoría (Fase 5).
   Copiado TAL CUAL del Entrenador auditivo 2.0.0 (index.html): nombres, intervalos, acordes, grados,
   progresiones, canciones de referencia, ac(), loadIns(), decayOf(), noteS(), noteSyn(), stopAll(),
   playEv(), mel/blk/chordEv, cadence() y dchord(). Cambia solo la cabecera: las muestras de guitarra de
   nailon (MuseScore_General, MIT; ver media/LICENCIA.txt) van dentro de Cursos (media/sonidos.json y
   media/nylon.wav) para que funcione sin conexión, y P (volumen y velocidad) es fijo. */
(function(root){'use strict';
let AC=null,OUT=null,MAN=null,LIVE=[];const SMP={},TRIM={},SBASE='media/',P={vol:1,spd:'normal'};
const toast=(m,ms)=>{try{window.toast&&window.toast(m,ms)}catch(e){}};

const NN=['Do','Do♯','Re','Re♯','Mi','Fa','Fa♯','Sol','Sol♯','La','La♯','Si'],NA=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const nName=m=>`${NN[((m%12)+12)%12]} (${NA[((m%12)+12)%12]})`;
const IV={1:'2.ª menor',2:'2.ª mayor',3:'3.ª menor',4:'3.ª mayor',5:'4.ª justa',6:'Tritono',7:'5.ª justa',8:'6.ª menor',9:'6.ª mayor',10:'7.ª menor',11:'7.ª mayor',12:'Octava'};
const ACO={M:{n:'Mayor',s:[0,4,7],f:'alegre, luminoso, estable'},m:{n:'Menor',s:[0,3,7],f:'triste, oscuro, melancólico'},'7':{n:'Séptima',s:[0,4,7,10],f:'mayor con tensión que pide resolver; blues'},maj7:{n:'Séptima mayor',s:[0,4,7,11],f:'suave, soñador; jazz y bossa nova'},m7:{n:'Menor séptima',s:[0,3,7,10],f:'triste pero suave, relajado'},dim:{n:'Disminuido',s:[0,3,6],f:'tenso, inestable, de misterio'},sus4:{n:'Suspendido 4',s:[0,5,7],f:'sin 3.ª: queda «en el aire» y pide ir al mayor'},aug:{n:'Aumentado',s:[0,4,8],f:'inquieto, de sueño o de cuento'}};

const DEG={1:{n:'1',l:'tónica',s:0},2:{n:'2',l:'supertónica',s:2},3:{n:'3',l:'mediante',s:4},4:{n:'4',l:'subdominante',s:5},5:{n:'5',l:'dominante',s:7},6:{n:'6',l:'superdominante',s:9},7:{n:'7',l:'sensible',s:11}};
const SCALE=[0,2,4,5,7,9,11];
const DQ={1:'M',2:'m',3:'m',4:'M',5:'M',6:'m'},RN={1:'I',2:'ii',3:'iii',4:'IV',5:'V',6:'vi'},R2D={I:1,ii:2,iii:3,IV:4,V:5,vi:6};
const RNF={I:'tónica',ii:'supertónica (menor)',iii:'mediante (menor)',IV:'subdominante',V:'dominante',vi:'relativo menor'};
const PROG={'I-IV-V-I':{d:[1,4,5,1],f:'blues y rock clásico'},'I-V-vi-IV':{d:[1,5,6,4],f:'la de mil canciones pop'},'I-vi-IV-V':{d:[1,6,4,5],f:'la de los años 50'},
 'vi-IV-I-V':{d:[6,4,1,5],f:'pop melancólico'},'I-ii-V-I':{d:[1,2,5,1],f:'con el ii, sabor a jazz'},'I-IV-vi-V':{d:[1,4,6,5],f:'pop y baladas'}};
const dName=(key,d)=>NN[(key+SCALE[d-1])%12]+(DQ[d]==='m'?'m':'');

const REF_DEF={
 a1:'Tiburón: las dos notas del tema',a2:'Cumpleaños feliz: 2.ª y 3.ª nota («-ple-a-»)',a3:'Smoke on the Water (Deep Purple): las dos primeras notas del riff',a4:'When the Saints Go Marching In: las dos primeras notas',
 a5:'Marcha nupcial (Wagner): las dos primeras notas',a6:'Los Simpson (sintonía): las dos primeras notas',a7:'Star Wars (tema principal): el gran salto del principio',a8:'El golpe («The Entertainer», Scott Joplin): el salto hacia arriba del comienzo',
 a9:'Brindis de La Traviata (Verdi): las dos primeras notas',a10:'Star Trek (serie original): las dos primeras notas',a11:'Take On Me (a-ha): el salto agudo del estribillo',a12:'El mago de Oz, «Over the Rainbow»: las dos primeras notas',
 d1:'Para Elisa (Beethoven): las dos primeras notas',d2:'Yesterday (The Beatles): las dos primeras notas',d3:'Hey Jude (The Beatles): las dos primeras notas',d4:'5.ª sinfonía de Beethoven: «ta-ta-ta-tááán»',
 d5:'',d6:'',d7:'Los Picapiedra (sintonía): las dos primeras notas',d8:'',d9:'',d10:'',d11:'',d12:''};

function ac(){try{if(!AC){AC=new(window.AudioContext||window.webkitAudioContext)();const c=AC.createDynamicsCompressor();c.threshold.value=-10;c.ratio.value=4;OUT=AC.createGain();OUT.connect(c);c.connect(AC.destination)}if(AC.state==='suspended')AC.resume();OUT.gain.value=Math.max(.1,Math.min(1.5,P.vol))}catch(e){AC=null}return AC}

async function loadIns(id){if(SMP[id])return SMP[id];SMP[id]=(async()=>{
 if(!MAN){const r=await fetch(SBASE+'sonidos.json',{cache:'no-cache'});if(!r.ok)throw'sinson';MAN=await r.json();if(!MAN||!Array.isArray(MAN.instruments)||!(MAN.sr>0))throw'sinson'}
 const ins=MAN.instruments.find(i=>i.id===id);if(!ins||!/^[a-z0-9_]+\.wav$/.test(ins.file)||!Array.isArray(ins.zones))throw'sinson';
 const r=await fetch(SBASE+ins.file+'?v='+(+MAN.version||1));if(!r.ok)throw'sinson';const ab=await r.arrayBuffer();
 if(ab.byteLength>60e6||String.fromCharCode(...new Uint8Array(ab,0,4))!=='RIFF')throw'sinson';
 const buf=await ac().decodeAudioData(ab);return{ins,buf,sr:MAN.sr,norm:10**((-ins.norm+(TRIM[id]||0))/20),dec:new Map()}})().catch(e=>{delete SMP[id];throw e});return SMP[id]}
function decayOf(S,z){if(S.dec.has(z))return S.dec.get(z);const d=S.buf.getChannelData(0),R=S.buf.sampleRate,k=R/S.sr,a0=Math.round(z.off*k),end=Math.round((z.off+(z.ls??z.len))*k);
 const rms=(i0,i1)=>{let q=0,n=0;for(let i=Math.max(a0,i0);i<Math.min(end,i1);i++){q+=d[i]*d[i];n++}return n?10*Math.log10(q/n+1e-12):-120};
 const T=(end-a0)/R,w=Math.min(.1,T/6);let rate=8;if(T>.25){const t1=Math.min(.12,T/4),t2=T-w,db1=rms(a0+Math.round(t1*R),a0+Math.round((t1+w)*R)),db2=rms(a0+Math.round(t2*R),end);if(t2>t1)rate=(db1-db2)/(t2-t1)}
 rate=Math.min(40,Math.max(5,rate||8));S.dec.set(z,rate);return rate}
/* una nota: midi, inicio, duración (s), cents de desafinación */
function noteS(S,m,t,dur,cents,vel){const ctx=AC;let zs=S.ins.zones.filter(z=>m>=z.lo&&m<=z.hi);if(!zs.length){const nr=S.ins.zones.reduce((b,z)=>{const dd=m<z.lo?z.lo-m:m-z.hi;return!b||dd<b.d?{z,d:dd}:b},null);if(nr)zs=[nr.z]}
 for(const z of zs){const s=ctx.createBufferSource();s.buffer=S.buf;const rate=2**((m-z.root+z.tune/100+(cents||0)/100)/12);s.playbackRate.value=rate;
  const g=ctx.createGain(),lvl=Math.min(8,Math.pow(vel||.8,1.5)*10**(z.db/20)*S.norm);g.gain.setValueAtTime(lvl,t);s.connect(g);g.connect(OUT);
  const lp=z.ls!=null;if(lp){s.loop=true;s.loopStart=(z.off+z.ls)/S.sr;s.loopEnd=(z.off+z.le)/S.sr;s.start(t,z.off/S.sr)}else s.start(t,z.off/S.sr,z.len/S.sr);
  const tEnd=t+(lp?z.ls:z.len)/S.sr/rate;if(lp)g.gain.setTargetAtTime(0,tEnd,8.686/decayOf(S,z));else g.gain.setTargetAtTime(0,Math.max(t,tEnd-.12),.04);
  const rel=Math.max(.05,Math.min(z.rel||.3,1)),off=t+dur;g.gain.setTargetAtTime(0,off,rel/4);s.stop(off+rel*2+.05);LIVE.push(s)}}
/* sonido de reserva (si aún no se han podido cargar las muestras) */
function noteSyn(m,t,dur,cents){const ctx=AC,f=440*2**((m-69+(cents||0)/100)/12);[[1,.5,'triangle'],[2,.18,'sine'],[3,.08,'sine']].forEach(([k,a,ty])=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=ty;o.frequency.value=f*k;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(a*.5,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+Math.min(dur+.4,2.5));o.connect(g).connect(OUT);o.start(t);o.stop(t+dur+.5);LIVE.push(o)})}
function stopAll(){LIVE.forEach(s=>{try{s.stop()}catch(e){}});LIVE=[]}
/* ev = [{t, n:[midi…], d, c:cents}] ; devuelve la duración total */
async function playEv(ev,inst){const ctx=ac();if(!ctx)return 0;stopAll();let S=null;if(!SMP[inst])toast('Cargando sonidos…',4000);
 try{S=await Promise.race([loadIns(inst),new Promise((_,rj)=>setTimeout(()=>rj('lento'),9000))]);toast('')}catch(e){if(!playEv.warned){playEv.warned=1;toast('No se pudieron cargar los sonidos: uso un sonido sencillo',3500)}}
 const t0=ctx.currentTime+.06;let end=0;for(const e of ev){for(const m of e.n){S?noteS(S,m,t0+e.t,e.d,e.c,e.v):noteSyn(m,t0+e.t,e.d,e.c)}end=Math.max(end,e.t+e.d)}return end}

const mel=(ns,step,d)=>ns.map((n,i)=>({t:i*step,n:[n],d:d||step*1.1}));
const blk=(ns,t,d)=>({t,n:ns,d});
const stp=()=>P.spd==='lento'?1.25:.85;
const chordEv=(r,s)=>{const st=stp()*.5,a=s.map((x,i)=>({t:i*st,n:[r+x],d:st*1.2}));a.push(blk(s.map(x=>r+x),s.length*st+.35,1.8));return a};
function cadence(k){const C=[[[0,4,7],-12],[[0,5,9],-7],[[-1,2,7],-5],[[0,4,7],-12]],st=stp()*.85;return C.map(([v,b],i)=>blk([k+b,...v.map(x=>k+12+x)],i*st,st*.95))}

function dchord(key,d){const r=key+12+SCALE[d-1];let tri=(DQ[d]==='M'?[0,4,7]:[0,3,7]).map(x=>r+x);if(SCALE[d-1]>5)tri=tri.map(x=>x-12);return[key-12+SCALE[d-1],...tri]}
const OPEN=[40,45,50,55,59,64];

root.OIDO={NN,NA,nName,IV,ACO,DEG,SCALE,DQ,RN,R2D,RNF,PROG,dName,REF_DEF,ac,playEv,stopAll,mel,blk,chordEv,cadence,dchord,loadIns,P,
 precarga:()=>loadIns('nylon').then(()=>true,()=>false)};
})(window);
