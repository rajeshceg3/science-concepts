'use strict';
const $=s=>document.querySelector(s),NS='http://www.w3.org/2000/svg';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
function el(tag,at,parent){const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);if(parent)parent.appendChild(e);return e}
const ease={out:k=>1-Math.pow(1-k,3),io:k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2};
function tween(ms,fn,ez=ease.out){return new Promise(res=>{if(RM){fn(1);return res()}const t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/ms);fn(ez(k));k<1?requestAnimationFrame(f):res()})(t0)})}
const scene=$('#scene'),gOrbit=$('#gOrbit'),gMap=$('#gMap');
let seed=23;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const allTaps=[];
function mkTap(g,shape,at){const t=el('g',{class:'tap',style:'display:none'},g);el(shape,{...at,class:'halo'},t);el(shape,{...at,fill:'transparent','pointer-events':'all',class:'hit'},t);allTaps.push(t);return t}
function setTap(t,at){t.querySelectorAll('circle,rect').forEach(c=>{for(const k in at)c.setAttribute(k,at[k]);delete c._b})}

/* ---------- orbit diagram + sky window ---------- */
const SX=200,SY=250,R=70,NX=200,K=90;
const ow={};
const S={th:0,d:100,both:false,wedge:0,ghost:0,trail:0,star:1,ghost1:0};
(()=>{const g=gOrbit;
 seed=5;for(let i=0;i<46;i++)el('circle',{cx:rnd()*400,cy:rnd()*300,r:.6+rnd()*1.2,fill:'#fff',opacity:.35+rnd()*.5},g);
 el('ellipse',{cx:SX,cy:SY,rx:R,ry:R,fill:'none',stroke:'#7F95C8','stroke-width':1.8,'stroke-dasharray':'3 6'},g);
 ow.wedge=el('polygon',{points:'0,0 0,0 0,0',fill:'#FFD36B',opacity:0,stroke:'#FFD36B','stroke-width':1.5},g);
 ow.lineA=el('path',{d:'',stroke:'#BFE7F2','stroke-width':2,fill:'none'},g);
 ow.extA=el('path',{d:'',stroke:'#BFE7F2','stroke-width':1.6,fill:'none','stroke-dasharray':'3 5',opacity:.7},g);
 ow.lineB=el('path',{d:'',stroke:'#BFE7F2','stroke-width':2,fill:'none',opacity:0},g);
 ow.extB=el('path',{d:'',stroke:'#BFE7F2','stroke-width':1.6,fill:'none','stroke-dasharray':'3 5',opacity:0},g);
 el('circle',{cx:SX,cy:SY,r:30,fill:'url(#gSun)'},g);el('circle',{cx:SX,cy:SY,r:12,fill:'#FFD36B'},g);
 ow.star=el('g',{},g);el('circle',{cx:0,cy:0,r:16,fill:'url(#gSun)'},ow.star);ow.starC=el('circle',{cx:0,cy:0,r:6.5,fill:'#FFFFFF'},ow.star);
 ow.pulse=el('circle',{cx:0,cy:0,r:8,fill:'none',stroke:'#fff','stroke-width':2,opacity:0},ow.star);
 ow.e2=el('g',{opacity:0},g);el('circle',{cx:0,cy:0,r:9,fill:'#3FA7E0',opacity:.55},ow.e2);
 ow.e=el('g',{},g);el('circle',{cx:0,cy:0,r:9,fill:'#3FA7E0'},ow.e);el('path',{d:'M-5 -2 q3 -4 6 -1 q2 3 -1 5 q-4 1 -5 -4z',fill:'#4EC38A'},ow.e);
 // sky window
 el('rect',{x:24,y:318,width:352,height:134,rx:16,fill:'#050A1C',stroke:'#7F95C8','stroke-width':2},g);
 const cp=el('clipPath',{id:'skyClip'},scene.querySelector('defs'));el('rect',{x:26,y:320,width:348,height:130,rx:14},cp);
 ow.sky=el('g',{'clip-path':'url(#skyClip)'},g);
 seed=77;for(let i=0;i<60;i++)el('circle',{cx:30+rnd()*340,cy:324+rnd()*122,r:.8+rnd()*1.4,fill:'#fff',opacity:.4+rnd()*.5},ow.sky);
 ow.brace=el('path',{d:'',stroke:'#FFD36B','stroke-width':2.5,fill:'none',opacity:0,'stroke-linecap':'round'},ow.sky);
 ow.gh=[el('circle',{cx:0,cy:385,r:6.5,fill:'none',stroke:'#fff','stroke-width':1.6,'stroke-dasharray':'3 3',opacity:0},ow.sky),el('circle',{cx:0,cy:385,r:6.5,fill:'none',stroke:'#fff','stroke-width':1.6,'stroke-dasharray':'3 3',opacity:0},ow.sky)];
 ow.trail=el('line',{x1:0,y1:385,x2:0,y2:385,stroke:'#FFE9A8','stroke-width':5,'stroke-linecap':'round',opacity:0},ow.sky);
 ow.sd=el('circle',{cx:200,cy:385,r:6.5,fill:'#fff'},ow.sky);
 ow.sg=el('circle',{cx:200,cy:385,r:16,fill:'url(#gSun)'},ow.sky);
 ow.tapStar=mkTap(g,'circle',{cx:NX,cy:SY-100,r:26});
 ow.tapEarth=mkTap(g,'circle',{cx:SX+R,cy:SY,r:26});
})();
const skyX=(ex,d)=>200-K*(ex-SX)/d;
function ePos(th){return [SX+R*Math.cos(th),SY-R*Math.sin(th)]}
function ray(ex,ey,ny){const dx=NX-ex,dy=ny-ey,l=Math.hypot(dx,dy);return [`M${ex} ${ey} L${NX} ${ny}`,`M${NX} ${ny} l${dx/l*46} ${dy/l*46}`]}
function render(){
 const ny=SY-S.d,[ex,ey]=ePos(S.th);
 ow.star.setAttribute('transform',`translate(${NX} ${ny})`);ow.star.setAttribute('opacity',S.star);
 ow.e.setAttribute('transform',`translate(${ex} ${ey})`);
 const [a,b]=ray(ex,ey,ny);ow.lineA.setAttribute('d',a);ow.extA.setAttribute('d',b);
 const [e2x,e2y]=ePos(Math.PI-S.th>=0?Math.PI:Math.PI);
 const bo=S.both?1:0;
 ow.e2.setAttribute('opacity',S.both?.9:0);ow.e2.setAttribute('transform',`translate(${SX-R} ${SY})`);
 const [c,dd]=ray(SX-R,SY,ny);ow.lineB.setAttribute('d',c);ow.extB.setAttribute('d',dd);ow.lineB.setAttribute('opacity',bo);ow.extB.setAttribute('opacity',bo*.7);
 ow.wedge.setAttribute('points',`${NX},${ny} ${SX+R},${SY} ${SX-R},${SY}`);ow.wedge.setAttribute('opacity',S.wedge*.28);ow.wedge.setAttribute('stroke-opacity',S.wedge);
 const x=skyX(ex,S.d);ow.sd.setAttribute('cx',x);ow.sg.setAttribute('cx',x);ow.sd.setAttribute('opacity',S.star);ow.sg.setAttribute('opacity',S.star);
 const xr=skyX(SX+R,S.d),xl=skyX(SX-R,S.d);
 if(S.ghost1){ow.gh[0].setAttribute('cx',xr);ow.gh[0].setAttribute('opacity',S.ghost1)}else ow.gh[0].setAttribute('opacity',0);
 if(S.both){ow.gh[0].setAttribute('cx',xr);ow.gh[1].setAttribute('cx',xl);ow.gh[0].setAttribute('opacity',.9);ow.gh[1].setAttribute('opacity',.9);
  ow.brace.setAttribute('d',`M${xr} 412 L${xl} 412 M${xr} 406 v12 M${xl} 406 v12`);ow.brace.setAttribute('opacity',S.wedge)}else{ow.gh[1].setAttribute('opacity',0);ow.brace.setAttribute('opacity',0)}
 ow.trail.setAttribute('x1',xr);ow.trail.setAttribute('x2',xl);ow.trail.setAttribute('opacity',S.trail*.5);
 ow.tapStar.querySelectorAll('circle').forEach(c=>{c.setAttribute('cx',NX);c.setAttribute('cy',ny);delete c._b});
 ow.tapEarth.querySelectorAll('circle').forEach(c=>{c.setAttribute('cx',ex);c.setAttribute('cy',ey);delete c._b});
 if(typeof fitHits==='function')fitHits()}
function setS(o){Object.assign(S,{th:0,d:100,both:false,wedge:0,ghost1:0,trail:0,star:1},o);render()}

/* ---------- galaxy map ---------- */
const mp={dots:[]};
(()=>{const g=gMap;
 seed=41;
 el('ellipse',{cx:200,cy:240,rx:150,ry:150,fill:'url(#gSun)',opacity:.35},g);
 const SUN={x:200,y:340};mp.sun=SUN;
 for(let i=0;i<300;i++){const arm=i%2,t=.06+Math.pow(rnd(),.8)*.94,r=14+t*172,th=arm*Math.PI+t*4.4+(rnd()-.5)*.5,rr=r+(rnd()-.5)*14;
  const x=200+rr*Math.cos(th),y=240+rr*Math.sin(th);
  const c=el('circle',{cx:x,cy:y,r:.9+rnd()*1.7,fill:rnd()<.2?'#FFE9A8':rnd()<.5?'#BFE7F2':'#FFFFFF',opacity:0},g);
  mp.dots.push({c,d:Math.hypot(x-SUN.x,y-SUN.y),o:.55+rnd()*.45})}
 mp.sunG=el('g',{transform:`translate(${SUN.x} ${SUN.y})`},g);el('circle',{cx:0,cy:0,r:20,fill:'url(#gSun)'},mp.sunG);el('circle',{cx:0,cy:0,r:6,fill:'#FFD36B'},mp.sunG);
 mp.ring=el('circle',{cx:SUN.x,cy:SUN.y,r:30,fill:'none',stroke:'#7F95C8','stroke-width':1.5,'stroke-dasharray':'3 5',opacity:.9},g);
 mp.tapSun=mkTap(g,'circle',{cx:SUN.x,cy:SUN.y,r:30});
})();
function mapReveal(rad){mp.dots.forEach(p=>p.c.setAttribute('opacity',p.d<=rad?p.o:0));mp.ring.setAttribute('r',Math.max(30,rad));mp.ring.setAttribute('opacity',rad>300?0:.7)}

/* ---------- glyphs: orbit, shift, angle, map ---------- */
const anch=$('#anchor');
function glyph(svg,i){
 el('rect',{x:0,y:0,width:46,height:36,rx:8,fill:i%2?'#2B4C9B':'#1F3A7E'},svg);
 if(i===0){el('circle',{cx:23,cy:18,r:11,fill:'none',stroke:'#9FB4E8','stroke-width':1.6,'stroke-dasharray':'2 3'},svg);el('circle',{cx:23,cy:18,r:3.4,fill:'#FFD36B'},svg);el('circle',{cx:34,cy:18,r:3.2,fill:'#3FA7E0'},svg)}
 if(i===1){el('circle',{cx:13,cy:13,r:3.2,fill:'none',stroke:'#fff','stroke-width':1.4,'stroke-dasharray':'2 2'},svg);el('circle',{cx:33,cy:13,r:3.6,fill:'#fff'},svg);el('path',{d:'M12 26 h22 m-4 -4 l4 4 l-4 4 M16 22 l-4 4 l4 4',fill:'none',stroke:'#FFD36B','stroke-width':2,'stroke-linecap':'round','stroke-linejoin':'round'},svg)}
 if(i===2){el('path',{d:'M23 6 L7 30 L39 30 Z',fill:'#FFD36B','fill-opacity':.35,stroke:'#FFD36B','stroke-width':2,'stroke-linejoin':'round'},svg);el('circle',{cx:23,cy:6.5,r:2.6,fill:'#fff'},svg)}
 if(i===3){[[23,18],[14,12],[32,10],[10,24],[30,26],[20,28],[36,19],[18,7],[27,15]].forEach(([x,y],k)=>el('circle',{cx:x,cy:y,r:k?1.7:2.6,fill:k?'#BFE7F2':'#FFD36B'},svg))}
}
const GLYPH_NAMES=['Earth circles the Sun','The star shifts','The angle','The map'];
(()=>{[0,1,2,3].forEach(i=>{const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 46 36');s.setAttribute('class','st');glyph(s,i);anch.appendChild(s)})})();
function anchorSet(active,doneAll){[...anch.children].forEach((s,i)=>{s.classList.toggle('now',!doneAll&&i===active);s.classList.toggle('done',doneAll||i<active)})}

/* ---------- engine ---------- */
let step=0,epoch=0,tapLock=false;
const capEl=$('#cap'),coachEl=$('#coach'),hintEl=$('#hint'),nextBtn=$('#next'),backBtn=$('#back'),resetBtn=$('#reset'),qwrap=$('#qwrap');
function setCap(s){capEl.innerHTML='';s.split(' ').forEach((w,i)=>{const sp=document.createElement('span');sp.style.setProperty('--i',i);sp.textContent=w+'\u00a0';capEl.appendChild(sp)})}
function coach(s){coachEl.textContent=s||'';coachEl.classList.toggle('show',!!s)}
function hint(s){hintEl.textContent=s||'';hintEl.classList.toggle('show',!!s)}
function show(g){[gOrbit,gMap].forEach(x=>x.classList.toggle('vis',x===g))}
function cue(list){document.querySelectorAll('.cue').forEach(e=>e.classList.remove('cue'));list.forEach(e=>e&&e.classList.add('cue'))}
function showNext(label,fn,done){coach(cards[step].analogy||'');nextBtn.hidden=false;nextBtn.classList.remove('pop','done');void nextBtn.offsetWidth;nextBtn.classList.add('pop');if(done)nextBtn.classList.add('done');nextBtn.querySelector('.lbl').textContent=label;nextBtn.onclick=()=>{nextBtn.onclick=null;fn()};hintEl.classList.remove('show')}
function hideNext(){nextBtn.hidden=true;nextBtn.onclick=null}
function onTap(g,fn){g.onclick=async()=>{if(tapLock)return;tapLock=true;cue([]);try{await fn()}finally{tapLock=false}}}
const rail=$('#rail');
function railDraw(){const pb=$('#prog');pb.style.width=(step/(cards.length-1)*100)+'%';pb.setAttribute('aria-valuenow',step+1);rail.innerHTML='';for(let i=0;i<cards.length;i++){const d=document.createElement('i');d.className=i<step?'on':i===step?'now':'';rail.appendChild(d)}}
function tapsOff(){allTaps.forEach(t=>t.style.display='none')}
const done1=(e,n)=>{if(e!==epoch)return;showNext('Next',()=>enter(n))};

const cards=[
{cap:'Parallax measures how far a star is, by how much it seems to shift when Earth moves. How?',guess:'Tap the star.',
 build(e){show(gOrbit);setS({});ow.tapStar.style.display='';fitHits();cue([ow.tapStar]);
  onTap(ow.tapStar,async()=>{hint('');await tween(1200,k=>{ow.pulse.setAttribute('r',8+22*k);ow.pulse.setAttribute('opacity',1-k)});done1(e,1)});hint(cards[0].guess)}},
{cap:'Why does a near star seem to shift?',analogy:'Your point of view changed, so the near star slides across the far ones.',guess:'Tap Earth.',anchor:0,
 build(e){show(gOrbit);setS({th:0,ghost1:.9});ow.tapEarth.style.display='';fitHits();cue([ow.tapEarth]);
  onTap(ow.tapEarth,async()=>{hint('');await tween(2400,k=>{S.th=Math.PI*k;render()},ease.io);done1(e,2)});hint(cards[1].guess)}},
{cap:'What happens as Earth keeps circling the Sun?',analogy:'The star swings back and forth across the sky, once every year.',guess:'Tap Earth.',anchor:1,
 build(e){show(gOrbit);setS({th:Math.PI,ghost1:0});ow.tapEarth.style.display='';fitHits();cue([ow.tapEarth]);
  onTap(ow.tapEarth,async()=>{hint('');await tween(4200,k=>{S.th=Math.PI+Math.PI*2*k;S.trail=Math.min(1,k*3);render()},ease.io);S.th=Math.PI;render();done1(e,3)});hint(cards[2].guess)}},
{cap:'How does the shift give the distance?',analogy:'The shift makes an angle at the star. A small angle means far away.',guess:'Tap the star.',anchor:2,
 build(e){show(gOrbit);setS({th:0,both:true,trail:0});ow.tapStar.style.display='';fitHits();cue([ow.tapStar]);
  onTap(ow.tapStar,async()=>{hint('');await tween(1400,k=>{S.wedge=k;render()});done1(e,4)});hint(cards[3].guess)}},
{cap:'What if the star is twice as far?',analogy:'Twice as far, half the shift, half the angle.',guess:'Tap the star.',anchor:2,
 build(e){show(gOrbit);setS({th:0,both:true,wedge:1});ow.tapStar.style.display='';fitHits();cue([ow.tapStar]);
  onTap(ow.tapStar,async()=>{hint('');await tween(2400,k=>{S.d=100+100*k;render()},ease.io);done1(e,5)});hint(cards[4].guess)}},
{cap:'What do billions of measured shifts make?',analogy:'A map: each star gets a distance and a direction.',guess:'Tap the Sun.',anchor:3,
 build(e){show(gMap);mapReveal(34);mp.tapSun.style.display='';fitHits();cue([mp.tapSun]);
  onTap(mp.tapSun,async()=>{hint('');await tween(3600,k=>mapReveal(34+330*k),ease.io);if(e!==epoch)return;showNext('Next',()=>enter(6))});hint(cards[5].guess)}},
{question:true,q:'What is the order, from Earth to map? Tap the four steps.',analogy:'Orbit, shift, angle, map. That is parallax.',next:7,
 build(e){show(gMap);mapReveal(400)}},
{cap:'You measured the stars.',guess:'',analogy:'Shift, angle, distance, map.',finale:true,
 build(e){show(gMap);mapReveal(34);
  tween(2600,k=>mapReveal(34+330*k),ease.io);
  showNext('I did it! →',async()=>{nextBtn.hidden=true;await tween(700,k=>{});
   nextBtn.hidden=false;nextBtn.classList.remove('pop');nextBtn.querySelector('.lbl').textContent='Play again';againBtn.hidden=true;nextBtn.onclick=()=>{nextBtn.onclick=null;enter(0)}},true)}}
];

function enter(n){epoch++;const e=epoch;step=n;tapLock=false;hideNext();hint('');coach('');cue([]);qwrap.hidden=true;tapsOff();
 backBtn.hidden=n===0;railDraw();const def=cards[n];
 anchorSet(def.anchor===undefined?(n>=6?4:-1):def.anchor,n>=6);
 resetBtn.style.display=def.finale?'none':'';againBtn.hidden=true;
 if(def.question){setCap('');capEl.style.display='none';qwrap.hidden=false;def.build(e);askQuestion(def,e)}else{capEl.style.display='';setCap(def.cap);def.build(e)}}
const againBtn=document.createElement('button');againBtn.id='again';againBtn.textContent='Start again';againBtn.hidden=true;againBtn.onclick=()=>enter(0);$('#panel').insertBefore(againBtn,$('#dock'));
const HINTS=['Start with Earth moving.','Next, what the star seems to do.','Then, the angle it makes.','Last, what the distances build.'];
function askQuestion(def,e){const q=$('#qtext'),ch=$('#chips'),sl=$('#slots');q.textContent=def.q;ch.innerHTML='';sl.innerHTML='';[0,1,2,3].forEach(()=>sl.appendChild(document.createElement('i')));
 let order=[0,1,2,3];do{order.sort(()=>Math.random()-.5)}while(order.every((v,i)=>v===i));
 let need=0;
 order.forEach(k=>{const b=document.createElement('button');b.className='tile';b.dataset.k=k;b.setAttribute('aria-label',GLYPH_NAMES[k]);
  const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 46 36');glyph(s,k);b.appendChild(s);
  b.onclick=()=>{if(tapLock||b.classList.contains('used'))return;ch.querySelectorAll('.wrong').forEach(x=>x.classList.remove('wrong'));
   if(k===need){b.classList.remove('wrong');b.classList.add('used','right');sl.children[need].classList.add('on');need++;coach('');
    if(need===4){if(e===epoch)showNext('Next',()=>enter(def.next))}}
   else{b.classList.remove('wrong');void b.offsetWidth;b.classList.add('wrong');coach(HINTS[need])}};
  ch.appendChild(b)})}
backBtn.onclick=()=>{if(step>0)enter(step-1)};
resetBtn.onclick=()=>enter(0);
addEventListener('keydown',ev=>{if(ev.ctrlKey||ev.metaKey||ev.altKey||ev.shiftKey||ev.repeat)return;
 if(ev.target&&ev.target.closest&&ev.target.closest('button,input,select,textarea,[role="dialog"]'))return;
 if(ev.key==='ArrowRight'){if(cards[step].finale)return;if(!nextBtn.hidden&&nextBtn.onclick)nextBtn.click()}
 else if(ev.key==='ArrowLeft'&&step>0)enter(step-1)});
/* ---------- reserve fixed heights so nothing moves under the finger ---------- */
const slot=$('#slot');
function reserve(){const sC=coachEl.textContent,sH=hintEl.textContent,sCap=capEl.innerHTML,sD=capEl.style.display;let h=0,ch=0;
 slot.style.height='auto';
 const trial=(c,t)=>{coachEl.textContent=c;hintEl.textContent=t;h=Math.max(h,slot.offsetHeight)};
 cards.forEach(d=>{if(d.question){HINTS.forEach(t=>trial(t,''));trial(d.analogy||'','')}else trial(d.analogy||'',d.guess||'')});
 slot.style.height=h+'px';
 capEl.style.minHeight='';capEl.style.display='';
 cards.forEach(d=>{if(!d.question){setCap(d.cap);ch=Math.max(ch,capEl.offsetHeight)}});
 capEl.style.minHeight=ch+'px';
 coachEl.textContent=sC;hintEl.textContent=sH;capEl.innerHTML=sCap;capEl.style.display=sD}
let rzT;addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(reserve,120)});
reserve();
enter(0);

/* ---------- hit zones: keep every tap zone at least 48 CSS px ---------- */
function fitHits(){const m=scene.getScreenCTM();if(!m)return;const sc=m.a||1,MIN=48/sc;
 document.querySelectorAll('#scene .hit').forEach(h=>{
  if(!h._b){h._b=h.tagName==='circle'?{cx:+h.getAttribute('cx'),cy:+h.getAttribute('cy'),r:+h.getAttribute('r')}:{x:+h.getAttribute('x'),y:+h.getAttribute('y'),w:+h.getAttribute('width'),h:+h.getAttribute('height')}}
  const b=h._b;
  if(h.tagName==='circle'){h.setAttribute('r',Math.max(b.r,MIN/2))}
  else{const w=Math.max(b.w,MIN),ht=Math.max(b.h,MIN);h.setAttribute('x',b.x+b.w/2-w/2);h.setAttribute('y',b.y+b.h/2-ht/2);h.setAttribute('width',w);h.setAttribute('height',ht)}
 })}
addEventListener('resize',fitHits);if(window.ResizeObserver)new ResizeObserver(fitHits).observe(scene);fitHits();setTimeout(fitHits,300);
