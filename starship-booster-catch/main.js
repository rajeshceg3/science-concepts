'use strict';
const $=s=>document.querySelector(s),NS='http://www.w3.org/2000/svg';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
function el(tag,at,parent){const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);if(parent)parent.appendChild(e);return e}
const ease={out:k=>1-Math.pow(1-k,3),io:k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2};
function tween(ms,fn,ez=ease.out){return new Promise(res=>{if(RM){fn(1);return res()}const t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/ms);fn(ez(k));k<1?requestAnimationFrame(f):res()})(t0)})}
const scene=$('#scene'),stage=$('#stage'),gS=$('#gStatic'),gD=$('#gDyn'),hitBtn=$('#hit');

/* ---------- static world: sky props, slab, tower ---------- */
let cloudEls=[];
(()=>{const g=gS;
 el('circle',{cx:46,cy:46,r:44,fill:'url(#gSun)'},g);
 el('circle',{cx:46,cy:46,r:15,fill:'#FFE9A8'},g);
 const mkCloud=(x,y,s)=>{const c=el('g',{class:'cl'},g);c._x=x;c._y=y;c._s=s;
  el('ellipse',{cx:0,cy:0,rx:24,ry:8.5},c);el('ellipse',{cx:13,cy:-5.5,rx:15,ry:7.5},c);el('ellipse',{cx:-14,cy:-4,rx:14,ry:6.5},c);
  c.setAttribute('transform',`translate(${x} ${y}) scale(${s})`);cloudEls.push(c)};
 mkCloud(66,100,1);mkCloud(338,48,.72);mkCloud(214,34,.55);
 // slab
 el('polygon',{points:'200,326 344,389 200,452 56,389',class:'slabT'},g);
 el('polygon',{points:'56,389 200,452 200,476 56,413',class:'slabL'},g);
 el('polygon',{points:'200,452 344,389 344,413 200,476',class:'slabR'},g);
 el('ellipse',{cx:150,cy:398,rx:52,ry:16,class:'padring'},g);
 // small tanks
 const tank=(x,y,w,h)=>{el('polygon',{points:`${x},${y-w*.36} ${x+w},${y} ${x},${y+w*.36} ${x-w},${y}`,class:'tank'},g);
  el('polygon',{points:`${x-w},${y} ${x},${y+w*.36} ${x},${y+w*.36+h} ${x-w},${y+h}`,class:'tank'},g);
  el('polygon',{points:`${x},${y+w*.36} ${x+w},${y} ${x+w},${y+h} ${x},${y+w*.36+h}`,class:'tank'},g)};
 tank(96,402,11,12);tank(124,414,8,9);
 // person for scale
 const p=el('g',{class:'person'},g);el('circle',{cx:236,cy:380.5,r:1.7},p);el('rect',{x:234.9,y:382.5,width:2.2,height:5.5,rx:1},p);
 // tower
 const T={x0:258,x1:286,top:104,bot:364};
 el('polygon',{points:`${T.x1},${T.top} 296,98 296,358 ${T.x1},${T.bot}`,class:'tside'},g);
 el('rect',{x:T.x0,y:T.top,width:T.x1-T.x0,height:T.bot-T.top,class:'tface'},g);
 for(let y=116;y<T.bot-10;y+=32){
  el('line',{x1:T.x0,y1:y,x2:T.x1,y2:y,class:'tbrace'},g);
  el('line',{x1:T.x0,y1:y,x2:T.x1,y2:y+32,class:'tbrace'},g);
  el('line',{x1:T.x1,y1:y,x2:T.x0,y2:y+32,class:'tbrace'},g)}
 el('line',{x1:T.x0,y1:T.top,x2:T.x0,y2:T.bot,class:'tedge'},g);
 el('line',{x1:T.x1,y1:T.top,x2:T.x1,y2:T.bot,class:'tedge'},g);
 el('rect',{x:250,y:124,width:44,height:36,rx:3,class:'tbase',opacity:.92},g);
 el('rect',{x:250,y:364,width:52,height:26,class:'tbase'},g);
 el('polygon',{points:'250,364 302,364 312,371 260,371',class:'tside'},g);
 el('line',{x1:272,y1:98,x2:272,y2:80,class:'tmast'},g);
 el('circle',{cx:272,cy:77,r:3,class:'beacon'},g);
 el('text',{x:300,y:86,class:'dimt','text-anchor':'start'},g).textContent='146 m';
 // booster height dimension
 el('line',{x1:112,y1:120,x2:112,y2:260,class:'dim'},g);
 el('line',{x1:107,y1:120,x2:117,y2:120,class:'dim'},g);
 el('line',{x1:107,y1:260,x2:117,y2:260,class:'dim'},g);
 const dt=el('text',{x:0,y:0,class:'dimt','text-anchor':'middle',transform:'translate(101 190) rotate(-90)'},g);dt.textContent='71 m';
})();

/* ---------- dynamic world state ---------- */
let done=0,cueN=0,cueBoost=false,boostG=null,armB=null,armF=null,flameEls=[],finL=null,finR=null,pinEls=[],animBoost=false,animFlame=false;
let FS=14,BR=12.5;
function calcScale(){const ls=matchMedia('(orientation:landscape) and (min-width:560px)').matches;let vb='0 0 400 480';
 const pn=$('#panel');
 if(ls){const r=stage.getBoundingClientRect(),W=r.width,H=r.height,pw=pn.getBoundingClientRect().width+24,F=Math.max(240,W-pw),kk=Math.min(F/400,H/480);
  vb=(200-F/(2*kk)).toFixed(2)+' '+(240-H/(2*kk)).toFixed(2)+' '+(W/kk).toFixed(2)+' '+(H/kk).toFixed(2)}
 scene.setAttribute('viewBox',vb);
 const m=scene.getScreenCTM();const k=m&&m.a>0?m.a:1;FS=Math.max(9,Math.round(14.6/k*10)/10);BR=Math.max(12.5,Math.round(FS*.62*10)/10);scene.style.setProperty('--fs',FS+'px')}
const STOPS={
 1:{b:[104,128],lead:[134,124],dot:[138,122],word:'return',side:'l'},
 2:{b:[104,256],lead:[132,252],dot:[136,252],word:'burn',side:'l'},
 3:{b:[150,84],lead:[150,112],dot:[150,113],word:'steer',side:'t'},
 4:{b:[326,176],lead:[240,150],dot:[236,149],word:'arms',side:'r'},
 5:{b:[210,168],lead:[166,131],dot:[163,129],word:'pins',side:'b'},
 6:{b:[104,330],lead:[188,300],dot:[187,301],word:'reuse',side:'l'}
};
function drawBackArm(g){const a=el('g',{},g);
 el('polygon',{points:'266,120 150,120 150,127 266,127',class:'armB'},a);
 el('polygon',{points:'266,127 150,127 150,132 266,132',class:'armS',opacity:.8},a);
 el('rect',{x:150,y:118.4,width:116,height:2.2,class:'armrail',opacity:.85},a);
 return a}
function drawFrontArm(g){const a=el('g',{},g);
 el('polygon',{points:'258,134 130,134 130,142 258,142',class:'armT'},a);
 el('polygon',{points:'130,142 258,142 258,148 130,148',class:'armS'},a);
 el('rect',{x:130,y:132.2,width:128,height:2.4,class:'armrail'},a);
 return a}
function drawBooster(g,finAng){const B=el('g',{},g);
 // flames (behind body, below skirt)
 flameEls=[];
 if(done>=2){[[141,4.5],[150,6],[159,4.5]].forEach(([cx,w],i)=>{
  const f=el('g',{transform:`translate(${cx} 262)`},B);
  const p=el('path',{d:`M${-w},0 Q${-w},20 0,34 Q${w},20 ${w},0 Z`,class:'flame'},f);
  const c=el('path',{d:`M${-w*.45},0 Q${-w*.45},11 0,19 Q${w*.45},11 ${w*.45},0 Z`,class:'flcore'},f);
  flameEls.push(p,c)})}
 // body
 el('rect',{x:137,y:120,width:26,height:126,class:'body'},B);
 el('ellipse',{cx:150,cy:120,rx:13,ry:5,class:'nose'},B);
 el('rect',{x:137,y:158,width:26,height:9,class:'band'},B);
 el('polygon',{points:'137,246 163,246 168,260 132,260',class:'skirt'},B);
 for(let i=0;i<7;i++){const x=136+i*4.7;el('polygon',{points:`${x},260 ${x+3.4},260 ${x+2.6},267 ${x+.8},267`,class:'nozzle'},B)}
 // grid fins
 finL=el('g',{transform:`rotate(${finAng} 137 133)`},B);
 el('polygon',{points:'137,124 130,122 130,142 137,140',class:'fin'},finL);
 el('line',{x1:134,y1:123,x2:134,y2:141,class:'finl'},finL);el('line',{x1:130,y1:132,x2:137,y2:132,class:'finl'},finL);
 finR=el('g',{transform:`rotate(${-finAng} 163 133)`},B);
 el('polygon',{points:'163,124 170,122 170,142 163,140',class:'fin'},finR);
 el('line',{x1:166,y1:123,x2:166,y2:141,class:'finl'},finR);el('line',{x1:163,y1:132,x2:170,y2:132,class:'finl'},finR);
 // catch pin (near side, rests on the near rail; drawn over the front arm in renderState)
 return B}
function drawStopMark(g,k,withLabel,pop){const s=STOPS[k];
 el('line',{x1:s.b[0],y1:s.b[1],x2:s.lead[0],y2:s.lead[1],class:'lead'},g);
 el('circle',{cx:s.dot[0],cy:s.dot[1],r:2.6,class:'leaddot'},g);
 const bg=el('g',{class:'badgeg'+(pop?' pop-in':'')},g);
 if(pop)el('circle',{cx:s.b[0],cy:s.b[1],r:BR+.5,class:'halo'},bg);
 el('circle',{cx:s.b[0],cy:s.b[1],r:BR,class:'badge'},bg);
 const t=el('text',{x:s.b[0],y:s.b[1]+FS*.35,class:'bnum'},bg);t.textContent=k;
 if(pop)bg.classList.add('cue');
 if(!withLabel)return;
 let x=s.b[0],y=s.b[1]+FS*.35,an='middle';
 if(s.side==='l'){x-=BR+6;an='end'}else if(s.side==='r'){x+=BR+6;an='start'}else if(s.side==='t'){y=s.b[1]-BR-7}else{y=s.b[1]+BR+FS*.85}
 const lt=el('text',{x,y,class:'lab','text-anchor':an},g);lt.textContent=s.word;
 if(k===2){const d=el('g',{},g);for(let i=0;i<33;i++)el('circle',{cx:20+(i%11)*5.4,cy:270+Math.floor(i/11)*5.4,r:1.7,class:'idot'},d)}}
function drawLoopArrow(g,full){const p=el('path',{d:'M190.3,283.5 A17 17 0 1 1 189,297.8',class:'loop',pathLength:100},g);
 el('polygon',{points:'189,303.5 183.4,295.4 194,294.6',class:'loophead',opacity:full?1:0},g);return p}
function renderState(popCue){gD.innerHTML='';flameEls=[];boostG=null;
 if(done>=1){const d=el('path',{d:'M36,30 Q62,84 132,112',class:'dash',id:'dashes',pathLength:100},gD)}
 if(done>=2){el('ellipse',{cx:150,cy:394,rx:44,ry:12,class:'dust',id:'dust1'},gD);
  el('ellipse',{cx:150,cy:388,rx:27,ry:8,class:'dust',id:'dust2'},gD)}
 armB=drawBackArm(gD);
 boostG=drawBooster(gD,done>=3?5:0);
 if(done>=5)boostG.setAttribute('transform','translate(0 6)');
 armF=drawFrontArm(gD);
 pinEls=[el('rect',{x:155.5,y:126,width:8.5,height:6.5,rx:1.5,class:'pin'},gD)];
 if(done>=4){armB.setAttribute('transform','translate(-6 0)');armF.setAttribute('transform','translate(-6 0)')}
 if(done>=6)drawLoopArrow(gD,true);
 for(let k=1;k<=done;k++)drawStopMark(gD,k,true,false);
 if(cueN)drawStopMark(gD,cueN,false,popCue!==false);
 if(cueBoost){const c=el('g',{class:'cue'},gD);el('circle',{cx:150,cy:190,r:36,class:'halo'},c)}}

/* ---------- ambient life ---------- */
calcScale();
const t0=performance.now();
(function loop(){requestAnimationFrame(loop);if(RM||document.hidden)return;
 const t=(performance.now()-t0)/1000;
 if(boostG&&!animBoost)boostG.setAttribute('transform',`translate(0 ${done>=5?6:2*Math.sin(t*1.6)})`);
 if(flameEls.length&&!animFlame)flameEls.forEach((f,i)=>f.setAttribute('transform',`scale(1 ${.92+.14*Math.sin(t*9+i*1.7)})`));
 cloudEls.forEach((c,i)=>c.setAttribute('transform',`translate(${c._x+Math.sin(t*.14+i*2.1)*7} ${c._y}) scale(${c._s})`))})();

/* ---------- panel engine ---------- */
let step=0,epoch=0,tapLock=false;
const capEl=$('#cap'),coachEl=$('#coach'),hintEl=$('#hint'),nextBtn=$('#next'),backBtn=$('#back'),resetBtn=$('#reset');
function setCap(s){capEl.innerHTML='';s.split(' ').forEach((w,i)=>{const sp=document.createElement('span');sp.style.setProperty('--i',i);sp.textContent=w+'\u00a0';capEl.appendChild(sp)})}
function coach(s){coachEl.textContent=s||'';coachEl.classList.toggle('show',!!s)}
function hint(s){hintEl.textContent=s||'';hintEl.classList.toggle('show',!!s)}
let curHit=null;
function placeHit(){if(!curHit){hitBtn.style.display='none';return}
 const m=scene.getScreenCTM();if(!m)return;const p=new DOMPoint(curHit[0],curHit[1]).matrixTransform(m);const r=stage.getBoundingClientRect();
 hitBtn.style.display='block';hitBtn.style.left=(p.x-r.left-28)+'px';hitBtn.style.top=(p.y-r.top-28)+'px'}
function setHit(sx,sy,label){curHit=[sx,sy];hitBtn.setAttribute('aria-label',label||'Tap the marked spot');placeHit()}
function showNext(label,fn,doneFlag){coach(cards[step].analogy||'');nextBtn.hidden=false;nextBtn.classList.remove('pop','done');void nextBtn.offsetWidth;nextBtn.classList.add('pop');if(doneFlag)nextBtn.classList.add('done');nextBtn.querySelector('.lbl').textContent=label;nextBtn.onclick=()=>{nextBtn.onclick=null;fn()};hintEl.classList.remove('show')}
function hideNext(){nextBtn.hidden=true;nextBtn.onclick=null}
const rail=$('#rail');
function railDraw(){const pb=$('#prog');pb.style.width=(step/(cards.length-1)*100)+'%';pb.setAttribute('aria-valuenow',step+1);rail.innerHTML='';for(let i=0;i<cards.length;i++){const d=document.createElement('i');d.className=i<step?'on':i===step?'now':'';rail.appendChild(d)}}

const cards=[
{cap:'A 71-metre booster is falling back from space. What could possibly catch it?',guess:'The booster',analogy:'Not the ground, and not legs. Its own launch tower catches it in mid-air.',
 build(e){hint(cards[0].guess);setHit(150,190,cards[0].guess);
  hitBtn.onclick=async()=>{if(tapLock)return;tapLock=true;hitBtn.style.display='none';curHit=null;hint('');
   animBoost=true;await tween(850,k=>{if(boostG)boostG.setAttribute('transform',`translate(0 ${5*Math.sin(k*Math.PI)})`)},ease.io);animBoost=false;
   if(e!==epoch)return;showNext('Next',()=>enter(1))}}},
{cap:'Why bring a used booster home at all?',guess:'Spot \u2460',analogy:'Every booster thrown away is a fortune lost. This one flies back, so it can fly again.',
 build(e){hint(cards[1].guess);setHit(...STOPS[1].b,cards[1].guess);
  hitBtn.onclick=async()=>{if(tapLock)return;tapLock=true;hitBtn.style.display='none';curHit=null;hint('');
   done=1;renderState(false);const d=$('#dashes');d.style.strokeDasharray='100';d.style.strokeDashoffset='100';
   await tween(750,k=>d.style.strokeDashoffset=100*(1-k),ease.io);
   if(e!==epoch)return;showNext('Next',()=>enter(2))}}},
{cap:'Falling faster than a race car, how does it slow down?',guess:'Spot \u2461',analogy:'Three of its 33 engines relight. The braking burn wipes out the fall in the last seconds.',
 build(e){hint(cards[2].guess);setHit(...STOPS[2].b,cards[2].guess);
  hitBtn.onclick=async()=>{if(tapLock)return;tapLock=true;hitBtn.style.display='none';curHit=null;hint('');
   done=2;renderState(false);animFlame=true;flameEls.forEach(f=>f.setAttribute('transform','scale(1 .01)'));
   const d1=$('#dust1'),d2=$('#dust2');
   await tween(600,k=>{flameEls.forEach(f=>f.setAttribute('transform',`scale(1 ${k})`));d1.setAttribute('opacity',.5*k);d2.setAttribute('opacity',.35*k)});
   animFlame=false;if(e!==epoch)return;showNext('Next',()=>enter(3))}}},
{cap:'How does a falling cylinder steer?',guess:'Spot \u2462',analogy:'Four grid fins bite the air and aim it at the tower, like feathers on a giant dart.',
 build(e){hint(cards[3].guess);setHit(...STOPS[3].b,cards[3].guess);
  hitBtn.onclick=async()=>{if(tapLock)return;tapLock=true;hitBtn.style.display='none';curHit=null;hint('');
   done=3;renderState(false);
   await tween(800,k=>{const a=5+11*Math.sin(k*Math.PI*2)*(1-k);finL.setAttribute('transform',`rotate(${a} 137 133)`);finR.setAttribute('transform',`rotate(${-a} 163 133)`)},ease.io);
   if(e!==epoch)return;showNext('Next',()=>enter(4))}}},
{cap:'What is waiting for it at the tower?',guess:'Spot \u2463',analogy:'Two huge arms swing out to meet it in the air, the chopsticks.',
 build(e){hint(cards[4].guess);setHit(...STOPS[4].b,cards[4].guess);
  hitBtn.onclick=async()=>{if(tapLock)return;tapLock=true;hitBtn.style.display='none';curHit=null;hint('');
   await tween(850,k=>{const o=k<.75?1.09*(k/.75):1.09-.09*((k-.75)/.25);armB.setAttribute('transform',`translate(${-6*o} 0)`);armF.setAttribute('transform',`translate(${-6*o} 0)`)},ease.io);
   done=4;renderState(false);if(e!==epoch)return;showNext('Next',()=>enter(5))}}},
{cap:'What actually holds two hundred tonnes?',guess:'Spot \u2464',analogy:'Two small steel pins set down on rails along the arms. That is the whole catch.',
 build(e){hint(cards[5].guess);setHit(...STOPS[5].b,cards[5].guess);
  hitBtn.onclick=async()=>{if(tapLock)return;tapLock=true;hitBtn.style.display='none';curHit=null;hint('');
   animBoost=true;await tween(900,k=>{const ty=6*ease.io(k)+1.8*Math.sin(k*Math.PI*2)*(1-k);if(boostG)boostG.setAttribute('transform',`translate(0 ${ty})`);pinEls.forEach(p=>p.setAttribute('opacity',1-.6*Math.sin(k*Math.PI)))});
   done=5;renderState(false);animBoost=false;if(e!==epoch)return;showNext('Next',()=>enter(6))}}},
{cap:'Why not simply land on legs?',guess:'Spot \u2465',analogy:'Legs are dead weight on every flight. Caught at its tower, it is refuelled and flown again.',
 build(e){hint(cards[6].guess);setHit(...STOPS[6].b,cards[6].guess);
  hitBtn.onclick=async()=>{if(tapLock)return;tapLock=true;hitBtn.style.display='none';curHit=null;hint('');
   done=6;renderState(false);const lp=gD.querySelector('.loop');lp.style.strokeDasharray='100';lp.style.strokeDashoffset='100';
   await tween(900,k=>lp.style.strokeDashoffset=100*(1-k),ease.io);
   const gp=el('ellipse',{cx:150,cy:396,rx:56,ry:17,class:'glowpad'},gD);
   if(e!==epoch)return;showNext('Next',()=>enter(7));
   await tween(800,k=>gp.setAttribute('opacity',.4*Math.sin(k*Math.PI)));gp.remove()}}},
{cap:'Catch it. Refuel it. Fly it again.',guess:'',analogy:'A booster that comes home is a booster that flies again.',finale:true,
 build(e){showNext('I get it! \u2192',async()=>{nextBtn.hidden=true;
   const gp=el('ellipse',{cx:150,cy:396,rx:56,ry:17,class:'glowpad'},gD);
   await tween(900,k=>gp.setAttribute('opacity',.5*Math.sin(k*Math.PI)));gp.remove();
   if(e!==epoch)return;nextBtn.hidden=false;nextBtn.querySelector('.lbl').textContent='Play again';nextBtn.onclick=()=>{nextBtn.onclick=null;enter(0)}},true)}}
];

function enter(n){epoch++;const e=epoch;step=n;tapLock=false;hideNext();hint('');coach('');curHit=null;hitBtn.style.display='none';hitBtn.onclick=null;
 backBtn.classList.toggle('notready',n===0);backBtn.setAttribute('aria-disabled',n===0?'true':'false');railDraw();
 done=n===0?0:n>=7?6:n-1;cueN=(n>=1&&n<=6)?n:0;cueBoost=n===0;animBoost=false;animFlame=false;
 renderState(true);
 resetBtn.style.display=cards[n].finale?'none':'';
 setCap(cards[n].cap);cards[n].build(e);
 requestAnimationFrame(placeHit);setTimeout(placeHit,250)}
backBtn.onclick=()=>{if(step>0)enter(step-1)};
resetBtn.onclick=()=>enter(0);
addEventListener('keydown',ev=>{if(ev.ctrlKey||ev.metaKey||ev.altKey||ev.shiftKey||ev.repeat)return;
 if(ev.target&&ev.target.closest&&ev.target.closest('button,input,select,textarea,[role="dialog"]'))return;
 if(ev.key==='ArrowRight'){if(cards[step].finale)return;if(!nextBtn.hidden&&nextBtn.onclick)nextBtn.click()}
 else if(ev.key==='ArrowLeft'&&step>0)enter(step-1)});
/* ---------- reserve fixed heights so nothing moves under the finger ---------- */
const slot=$('#slot');
function reserve(){const sC=coachEl.textContent,sH=hintEl.textContent,sCap=capEl.innerHTML;let h=0,ch=0;
 slot.style.height='auto';
 cards.forEach(d=>{coachEl.textContent=d.analogy||'';hintEl.textContent=d.guess||'';h=Math.max(h,slot.offsetHeight)});
 slot.style.height=h+'px';
 capEl.style.minHeight='';cards.forEach(d=>{setCap(d.cap);ch=Math.max(ch,capEl.offsetHeight)});capEl.style.minHeight=ch+'px';
 coachEl.textContent=sC;hintEl.textContent=sH;capEl.innerHTML=sCap}
let rzT;addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(()=>{reserve();const o=FS;calcScale();if(o!==FS)renderState(false);placeHit()},120)});
reserve();calcScale();
enter(0);

/* theme: light by default, a manual dark choice that persists */
(function(){const KEY='sbc-theme',tb=document.getElementById('theme-toggle'),meta=document.querySelector('meta[name="theme-color"]');
 const rd=()=>{try{return localStorage.getItem(KEY)}catch(e){return null}},wr=v=>{try{localStorage.setItem(KEY,v)}catch(e){}};
 const apply=d=>{document.documentElement.dataset.theme=d?'dark':'';tb.setAttribute('aria-pressed',d?'true':'false');tb.textContent=d?'\u2600':'\u263e';const t=d?'Switch to light':'Switch to dark';tb.setAttribute('aria-label',t);tb.title=t;if(meta)meta.setAttribute('content',d?'#0E1A33':'#EAF4F9')};
 apply(rd()==='dark');tb.addEventListener('click',()=>{const d=document.documentElement.dataset.theme!=='dark';apply(d);wr(d?'dark':'light')})})();
