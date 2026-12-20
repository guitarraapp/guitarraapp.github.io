/* Cursos · sonido. Copiado y adaptado de Ritmos v3.0 (motor de muestras).
   Muestras reales de MuseScore_General (MIT) en media/ritmos.wav. Si no cargan, suena un clic sintético. */
(function(root){'use strict';
const S={ac:null,buf:null,j:null,p:null,out:null,vM:.8,vR:.9,sM:'clic',sR:'taco_agudo'};
function actx(){if(!S.ac){S.ac=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
 const c=S.ac.createDynamicsCompressor();c.threshold.value=-12;c.ratio.value=3;const g=S.ac.createGain();g.gain.value=1.2;g.connect(c);c.connect(S.ac.destination);S.out=g}return S.ac}
function load(){if(S.p)return S.p;S.p=(async()=>{try{const[j,b]=await Promise.all([fetch('media/ritmos.json').then(r=>r.json()),fetch('media/ritmos.wav').then(r=>r.arrayBuffer())]);
 S.j=j;S.buf=await new Promise((ok,ko)=>actx().decodeAudioData(b,ok,ko))}catch(e){S.buf=null}})();return S.p}
function hit(name,t,vel,dest,dur){const ac=actx(),z=S.buf&&S.j.zones[name];const g=ac.createGain();g.connect(dest||S.out);
 if(!z){const o=ac.createOscillator();o.frequency.value=name==='campana'?1760:1200;g.gain.setValueAtTime(.25*vel,t);g.gain.exponentialRampToValueAtTime(.001,t+.06);o.connect(g);o.start(t);o.stop(t+.07);return}
 const sr=S.j.sr,src=ac.createBufferSource(),gtr=name==='guitarra';src.buffer=S.buf;
 const norm=gtr?S.j.norm.nylon*2.2:S.j.norm.kit*2.4,vol=norm*10**((z.db||0)/20)*vel;
 if(gtr)src.playbackRate.value=2**(-(z.tune||0)/1200);
 const len=z.len/sr,maxL=gtr?Math.min(len,Math.max(.15,dur||.5)+.25):name==='aro'?.4:name==='campana'?.5:len;
 g.gain.setValueAtTime(vol,t);g.gain.setTargetAtTime(0,t+maxL-.06,.03);
 src.connect(g);src.start(t,z.off/sr,Math.min(len,maxL+.1))}
/* metrónomo: acc 2 = acento (campana), 1 = pulso, 0.5 = subdivisión (más flojo) */
function metro(acc,t,dest){const v=S.vM;if(v<=0)return;const s=S.sM;
 if(s==='taco')hit(acc===2?'taco_agudo':'taco_grave',t,v*(acc===2?1:acc===1?.8:.45),dest);
 else if(s==='aro')hit('aro',t,v*(acc===2?1:acc===1?.6:.35),dest);
 else{if(acc===2)hit('campana',t,v*.9,dest);hit('clic',t,v*(acc===2?1:acc===1?.75:.4),dest)}}
function rhy(acc,t,dur,dest){hit(S.sR,t,S.vR*(acc?1:.72),dest,dur)}
/* aviso de fin: tres pitidos claros y más fuertes que el metrónomo */
function fin(){const ac=actx(),g=ac.createGain();g.gain.value=.5;g.connect(S.out);
 for(let i=0;i<3;i++){const o=ac.createOscillator(),e=ac.createGain(),t=ac.currentTime+.05+i*.28;o.type='square';o.frequency.value=i===2?1320:880;
  e.gain.setValueAtTime(.0001,t);e.gain.linearRampToValueAtTime(.6,t+.01);e.gain.exponentialRampToValueAtTime(.0001,t+.2);o.connect(e);e.connect(g);o.start(t);o.stop(t+.22)}
 try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}}
const outLat=ac=>(ac.outputLatency||ac.baseLatency||.02);
/* hora de un toque (evento del navegador) en el reloj del audio */
function ctxAt(ts){const ac=actx();try{const o=ac.getOutputTimestamp&&ac.getOutputTimestamp();if(o&&o.performanceTime>0)return o.contextTime+(ts-o.performanceTime)/1000}catch(e){}
 return ac.currentTime-outLat(ac)-(performance.now()-ts)/1000}
root.SND=Object.assign(S,{actx,load,hit,metro,rhy,fin,ctxAt,outLat});
})(window);
