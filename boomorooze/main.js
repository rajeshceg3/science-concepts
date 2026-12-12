'use strict';
const $=s=>document.querySelector(s),NS='http://www.w3.org/2000/svg';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
function el(tag,at,parent){const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);if(parent)parent.appendChild(e);return e}
const ease={out:k=>1-Math.pow(1-k,3),io:k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2};
function tween(ms,fn,ez=ease.out){return new Promise(res=>{if(RM){fn(1);return res()}const t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/ms);fn(ez(k));k<1?requestAnimationFrame(f):res()})(t0)})}
const scene=$('#scene'),stage=$('#stage'),gS=$('#gStatic'),gW=$('#gWater'),gB=$('#gBadges'),hitBtn=$('#hit');

/* ---------- scene geometry ---------- */
const GY=330,CH={x:200,y:412,rx:92,ry:42},CR={x:200,y:206},CD={x0:188,x1:212,top:206,bot:378};
const LAV_L='M178,210 C160,252 122,290 84,326',LAV_R='M222,210 C240,252 278,290 316,326';
const LAV_LL=182,LAV_RL=182;
let cloudEls=[];
(()=>{const g=gS;
 const sf=el('g',{class:'starfield'},g);
 for(let i=0;i<22;i++){const x=(i*97%380)+8,y=(i*53%150)+10;el('circle',{cx:x,cy:y,r:i%3?.9:1.4,fill:'#fff',opacity:.5+.4*((i*7)%5)/5},sf)}
 el('circle',{cx:330,cy:64,r:26,fill:'#FFE9A8',opacity:.3},g);el('circle',{cx:330,cy:64,r:15,fill:'#FFF1CF',opacity:.55},g);el('circle',{cx:330,cy:64,r:9.5,fill:'#FFF6D2'},g);
 const mk=(x,y,s)=>{const c=el('g',{class:'cl'},g);c._x=x;c._y=y;c._s=s;el('ellipse',{cx:0,cy:0,rx:24,ry:8.5},c);el('ellipse',{cx:13,cy:-5.5,rx:15,ry:7.5},c);el('ellipse',{cx:-14,cy:-4,rx:14,ry:6.5},c);c.setAttribute('transform',`translate(${x} ${y}) scale(${s})`);cloudEls.push(c)};
 mk(80,104,.8);mk(286,148,.6)})();

/* ---------- state ---------- */
let done=0,cueN=0,cueBoost=false,animating=false;
const S={mode:'open',openK:0,chamber:0,bub:0,rise:0,esc:0,lavaL:0,lavaR:0,cool:0,fountain:0,swell:0,plume:0,bombs:0,shake:0,v:.22,g:.7};
const fract=n=>n-Math.floor(n);
const seed=(i,p)=>fract(Math.sin(i*127.1+p*311.7)*43758.5453);

function drawBubbles(g,cx,cy,rx,ry,n,t,op,rMax){
 for(let i=0;i<n;i++){
  const ph=seed(i,2),sp=.06+seed(i,3)*.10;
  const fr=RM?ph:fract(t*sp+ph);
  const y=cy+ry*.62-fr*ry*1.15;
  const w=Math.sqrt(Math.max(0,1-Math.pow((y-cy)/ry,2)))*rx*.72;
  const x=cx+(seed(i,1)*2-1)*w+Math.sin(t*1.3+i)*2;
  const r=(1.6+seed(i,4)*rMax)*(0.55+0.45*Math.min(1,fr*3));
  el('circle',{cx:x.toFixed(1),cy:y.toFixed(1),r:r.toFixed(1),class:'bub',opacity:op},g)}}

function conePath(g,blx,rlx,rrx,brx,ry,base){
 el('polygon',{points:`${blx},${base} ${rlx},${ry} ${rrx},${ry} ${brx},${base}`,class:'cone'},g)}
function miniPlume(g,cx,cy,k,t,tall){
 if(k<=0)return;const n=7;
 for(let i=0;i<n;i++){const fr=RM?i/n:fract(t*.16+i/n);
  const y=cy-8-fr*(tall?230:120);
  const rx=(tall?14:9)+fr*(tall?66:34),ry=rx*.42;
  el('ellipse',{cx:cx+Math.sin(i*2.1+t*.5)*10*fr,cy:y,rx,ry,class:'puff',opacity:(k*(1-fr)*.55).toFixed(2)},g)}}
function miniFlow(g,cx,cy,k,t,side){
 if(k<=0)return;
 const d=side?`M${cx+10},${cy+4} C ${cx+30},${cy+40} ${cx+52},${cy+70} ${cx+66},${cy+122}`:`M${cx-10},${cy+4} C ${cx-28},${cy+42} ${cx-48},${cy+72} ${cx-60},${cy+122}`;
 el('path',{d,class:'lavaglow',pathLength:'100',style:`stroke-dasharray:${(k*100).toFixed(1)} 100`},g);
 el('path',{d,class:'lava',pathLength:'100',style:`stroke-dasharray:${(k*100).toFixed(1)} 100`},g)}
function fountainAt(g,cx,cy,k,t,hMax,spread){
 if(k<=0)return;const n=22;
 for(let i=0;i<n;i++){const ph=seed(i,7),fr=RM?ph:fract(t*(0.55+seed(i,8)*.5)+ph);
  const h=(0.35+seed(i,9)*.65)*hMax;
  const y=cy-(h*fr-0.42*h*fr*fr);
  const x=cx+Math.sin(i*2.7)*(spread*fr+2)+Math.sin(t*3+i)*1.5;
  el('circle',{cx:x.toFixed(1),cy:y.toFixed(1),r:(1.8+seed(i,10)*2.6).toFixed(1),class:'fdrop',opacity:(k*(1-fr*.55)).toFixed(2)},g)}}
function bombsAt(g,cx,cy,k,t){
 if(k<=0)return;const n=11;
 for(let i=0;i<n;i++){const ph=seed(i,12),fr=RM?ph:fract(t*.4+ph);
  const vx=(seed(i,13)*2-1)*150,vy=120+seed(i,14)*150;
  const x=cx+vx*fr,y=cy-(vy*fr-300*fr*fr);
  const x2=cx+vx*Math.max(0,fr-.06),y2=cy-(vy*Math.max(0,fr-.06)-300*Math.max(0,fr-.06)**2);
  el('line',{x1:x2.toFixed(1),y1:y2.toFixed(1),x2:x.toFixed(1),y2:y.toFixed(1),class:'bombtrail',opacity:(k*(1-fr)).toFixed(2)},g);
  el('circle',{cx:x.toFixed(1),cy:y.toFixed(1),r:(2.4+seed(i,15)*2.8).toFixed(1),class:'bomb',opacity:(k*(1-fr*.4)).toFixed(2)},g)}}

function drawOpener(g,t){
 el('rect',{x:0,y:GY,width:400,height:160,class:'earth'},g);
 // left: the oozer
 conePath(g,30,86,114,162,252,GY);
 el('ellipse',{cx:100,cy:252,rx:16,ry:5,class:'rim'},g);
 miniFlow(g,100,252,S.openK,t,0);miniFlow(g,100,252,S.openK*.8,t,1);
 fountainAt(g,100,250,S.openK*.5,t,42,10);
 // right: the blaster
 conePath(g,238,296,324,372,252,GY);
 el('ellipse',{cx:310,cy:252,rx:16,ry:5,class:'rim'},g);
 miniPlume(g,310,250,S.openK,t,true);
 bombsAt(g,310,250,S.openK*.7,t);
 if(S.openK>0){el('ellipse',{cx:100,cy:252,rx:16,ry:5,class:'rimglow',opacity:S.openK},g);
  el('ellipse',{cx:310,cy:252,rx:16,ry:5,class:'rimglow',opacity:S.openK*.8},g)}}

function drawMain(g,t){
 // earth with the chamber cut in
 el('rect',{x:0,y:GY,width:400,height:160,class:'earth'},g);
 el('rect',{x:0,y:GY+58,width:400,height:102,class:'earthd'},g);
 el('line',{x1:0,y1:GY+58,x2:400,y2:GY+58,class:'seam'},g);
 if(S.chamber>0){
  el('ellipse',{cx:CH.x,cy:CH.y,rx:CH.rx+12,ry:CH.ry+10,class:'chamberrock'},g);
  const sw=1+S.swell*.14;
  const cg=el('g',{transform:`translate(${CH.x} ${CH.y}) scale(${sw.toFixed(3)}) translate(${-CH.x} ${-CH.y})`},g);
  el('ellipse',{cx:CH.x,cy:CH.y,rx:CH.rx,ry:CH.ry,class:'chamber',opacity:S.chamber},cg);
  const nb=Math.round(4+S.g*13);
  if(S.bub>0)drawBubbles(cg,CH.x,CH.y,CH.rx,CH.ry,nb,t,S.bub*.95,3.6)}
 // cone
 conePath(g,44,156,244,356,206,GY);
 el('polygon',{points:`156,206 244,206 356,330 290,330 200,250 110,330 44,330`,class:'conesh',opacity:.35},g);
 // conduit channel and magma
 el('rect',{x:CD.x0,y:CD.top,width:CD.x1-CD.x0,height:CD.bot-CD.top,class:'conduit'},g);
 if(S.rise>0){const h=(CD.bot-CD.top)*S.rise;
  el('rect',{x:CD.x0+3,y:(CD.bot-h).toFixed(1),width:CD.x1-CD.x0-6,height:h.toFixed(1),class:'conduitmag'},g)}
 if(S.dust>0)el('polygon',{points:`44,${GY} 156,206 244,206 356,${GY}`,fill:'var(--ash)',opacity:(S.dust*.4).toFixed(2)},g);
 // crater rim
 el('ellipse',{cx:CR.x,cy:CR.y,rx:46,ry:11,class:'rim'},g);
 const hot=Math.max(S.rise>.92?1:0,S.esc,S.lavaL,S.fountain,S.plume);
 if(hot>0)el('ellipse',{cx:CR.x,cy:CR.y,rx:40,ry:8.5,class:'conduitmag',opacity:Math.min(1,hot)},g);
 if(S.swell>0)el('ellipse',{cx:CR.x,cy:CR.y,rx:46,ry:11,class:'rimglow',opacity:S.swell},g);
 // lava flows
 const coolC=S.cool;
 if(S.lavaL>0||coolC>0){
  const oL=Math.max(S.lavaL,coolC>0?S._prevL||0:0);
  if(oL>0){
   el('path',{d:LAV_L,class:'lavaglow',pathLength:'100',style:`stroke-dasharray:${(oL*100).toFixed(1)} 100;opacity:${(0.3*(1-coolC*.7)).toFixed(2)}`},g);
   el('path',{d:LAV_L,class:'lava',pathLength:'100',style:`stroke-dasharray:${(oL*100).toFixed(1)} 100;opacity:${(1-coolC*.75).toFixed(2)}`},g)}
  const oR=Math.max(S.lavaR,coolC>0?S._prevR||0:0);
  if(oR>0){
   el('path',{d:LAV_R,class:'lavaglow',pathLength:'100',style:`stroke-dasharray:${(oR*100).toFixed(1)} 100;opacity:${(0.3*(1-coolC*.7)).toFixed(2)}`},g);
   el('path',{d:LAV_R,class:'lava',pathLength:'100',style:`stroke-dasharray:${(oR*100).toFixed(1)} 100;opacity:${(1-coolC*.75).toFixed(2)}`},g)}}
 // escaping fizz
 if(S.esc>0){const n=8;
  for(let i=0;i<n;i++){const ph=seed(i,20),fr=RM?ph:fract(t*(0.4+seed(i,21)*.3)+ph);
   const y=CR.y-6-fr*54,x=CR.x+Math.sin(i*2.9)*16*(0.4+fr);
   el('circle',{cx:x.toFixed(1),cy:y.toFixed(1),r:(2.5+fr*3.4).toFixed(1),class:'esc',opacity:(S.esc*(1-fr)*.9).toFixed(2)},g)}}
 fountainAt(g,CR.x,CR.y-4,S.fountain,t,60+S.g*70,16);
 // plume
 if(S.plume>0){const n=9;
  for(let i=0;i<n;i++){const fr=RM?i/n:fract(t*.14+i/n);
   const y=CR.y-10-fr*250,rx=16+fr*72,ry=rx*.44;
   el('ellipse',{cx:CR.x+Math.sin(i*1.9+t*.4)*14*fr,cy:y.toFixed(1),rx:rx.toFixed(1),ry:ry.toFixed(1),class:'puff',opacity:(S.plume*(1-fr)*.6).toFixed(2)},g)}
  el('ellipse',{cx:CR.x,cy:CR.y-16,rx:20,ry:9,class:'plumeglow',opacity:(S.plume*.5).toFixed(2)},g)}
 bombsAt(g,CR.x,CR.y-6,S.bombs,t);
 // a few grounded embers after a boom
 if(S.ember>0){for(let i=0;i<6;i++){const x=70+seed(i,30)*260,y=GY-2-seed(i,31)*8;
  el('circle',{cx:x.toFixed(1),cy:y.toFixed(1),r:2.1,class:'fdrop',opacity:(S.ember*.8).toFixed(2)},g)}}
}

function drawScene(){gW.innerHTML='';const g=gW;const t=performance.now()/1000;
 if(S.mode==='open')drawOpener(g,t);else drawMain(g,t);
 if(S.shake>0&&!RM)gW.setAttribute('transform',`translate(${(Math.sin(t*47)*3.4*S.shake).toFixed(2)} ${(Math.sin(t*39)*2.6*S.shake).toFixed(2)})`);
 else gW.removeAttribute('transform')}

/* ---------- callouts ---------- */
let FS=14,BR=12.5;
function calcScale(){const ls=matchMedia('(orientation:landscape) and (min-width:560px)').matches;let vb='0 0 400 480',vbW=400,vbH=480,kk=0;
 const slim=!ls&&innerWidth<=360&&matchMedia('(orientation:portrait)').matches&&cards[step]&&cards[step].lab;
 if(slim){if(innerWidth<=300){vb='0 150 400 330';vbH=330}else{vb='0 90 400 390';vbH=390}}
 else if(!ls&&innerWidth<=360&&matchMedia('(orientation:portrait)').matches&&cards[step]&&cards[step].finale){vb='0 -40 400 520';vbH=520}
 const pn=$('#panel');const sr=stage.getBoundingClientRect();
 if(ls){const W=sr.width,H=sr.height,pr=pn.getBoundingClientRect(),pw=pr.width+24,F=Math.max(240,W-pw);kk=Math.min(F/400,H/480);
  const x0=pr.left<W/2?200-(W-F/2)/kk:200-F/(2*kk);
  vb=x0.toFixed(2)+' '+(240-H/(2*kk)).toFixed(2)+' '+(W/kk).toFixed(2)+' '+(H/kk).toFixed(2)}
 scene.setAttribute('viewBox',vb);
 const k=kk>0?kk:Math.max(.05,Math.min(sr.width/vbW,sr.height/vbH));
 FS=Math.max(9,Math.ceil(14.8/k*10)/10);BR=Math.max(12.5,Math.round(FS*.62*10)/10);scene.style.setProperty('--fs',FS+'px')}
const STOPS={
 1:{b:[112,428],lead:[168,416],word:'magma',side:'l'},
 2:{b:[296,432],lead:[238,422],word:'gas',side:'r'},
 3:{b:[252,300],lead:[214,298],word:'bubbles',side:'r'},
 4:{b:[86,258],lead:[142,252],word:'ooze',side:'l'},
 5:{b:[292,118],lead:[228,140],word:'boom',side:'r'}
};
function drawStopMark(g,k,withLabel,pop,num){const s=STOPS[k];
 el('line',{x1:s.b[0],y1:s.b[1],x2:s.lead[0],y2:s.lead[1],class:'lead'},g);
 el('circle',{cx:s.lead[0],cy:s.lead[1],r:2.6,class:'leaddot'},g);
 const bg=el('g',{class:'badgeg'+(pop?' pop-in':'')},g);
 if(pop)el('circle',{cx:s.b[0],cy:s.b[1],r:BR+.5,class:'halo'},bg);
 el('circle',{cx:s.b[0],cy:s.b[1],r:BR,class:'badge'},bg);
 const t=el('text',{x:s.b[0],y:s.b[1]+FS*.35,class:'bnum'},bg);t.textContent=num||k;
 if(pop)bg.classList.add('cue');
 if(!withLabel)return;
 let x=s.b[0],y=s.b[1]+FS*.35,an='middle';
 if(s.side==='l'){x-=BR+6;an='end'}else if(s.side==='r'){x+=BR+6;an='start'}else if(s.side==='t'){y=s.b[1]-BR-7}else{y=s.b[1]+BR+FS*.85}
 const lt=el('text',{x,y,class:'lab','text-anchor':an},g);lt.textContent=s.word}
function renderBadges(popCue){gB.innerHTML='';
 const slim=innerWidth<=360&&matchMedia('(orientation:portrait)').matches&&!matchMedia('(orientation:landscape) and (min-width:560px)').matches&&cards[step]&&cards[step].lab;
 for(let k=1,seq=0;k<=done;k++){if(slim&&(k===3||k===5||(innerWidth<=300&&k===4)))continue;drawStopMark(gB,k,true,false,slim?++seq:0)}
 if(cueN)drawStopMark(gB,cueN,false,popCue!==false);
 if(cueBoost){const c=el('g',{class:'cue'},gB);el('circle',{cx:200,cy:292,r:34,class:'halo'},c)}}

/* ---------- ambient life ---------- */
let fr=0;(function loop(){requestAnimationFrame(loop);if(document.hidden)return;
 const t=performance.now()/1000;
 cloudEls.forEach((c,i)=>{if(!RM)c.setAttribute('transform',`translate(${c._x+Math.sin(t*.14+i*2.1)*7} ${c._y}) scale(${c._s})`)});
 if(!animating&&!RM&&(++fr%2===0))drawScene()})();

/* ---------- eruption ---------- */
function trap(v,g){return v*(0.25+0.75*g)}
async function erupt(v,g){
 S._prevL=S.lavaL;S._prevR=S.lavaR;
 if(S.lavaL>0||S.lavaR>0)await tween(520,k=>{S.cool=k;drawScene()});
 S.cool=0;S._prevL=0;S._prevR=0;S.lavaL=0;S.lavaR=0;S.esc=0;S.fountain=0;S.plume=0;S.bombs=0;S.swell=0;S.ember=0;S.shake=0;S.dust=0;
 if(S.rise>0)await tween(420,k=>{S.rise=1-k;drawScene()});
 await tween(950,k=>{S.rise=k;drawScene()},ease.io);
 const T=trap(v,g);
 if(T>0.5){
  await tween(950,k=>{S.swell=k;drawScene()},ease.io);
  S.shake=1;
  await tween(430,k=>{S.plume=k;S.bombs=k;drawScene()});
  await tween(1700,k=>{S.shake=1-k;S.swell=.9*(1-k);drawScene()},ease.out);
  S.shake=0;S.swell=0;S.bombs=0;S.plume=.62;S.ember=.9;
  await tween(600,k=>{S.dust=k;drawScene()});
  return 'boom'}
 await tween(820,k=>{S.esc=k;S.fountain=k*(0.22+0.6*g*(1-v));drawScene()});
 await tween(1500,k=>{S.lavaL=k*(0.4+0.6*(1-v));S.lavaR=k*(0.4+0.6*(1-v))*0.82;drawScene()},ease.io);
 await tween(720,k=>{S.fountain=S.fountain*(1-k);drawScene()});
 S.fountain=0;S.esc=.55;drawScene();
 return 'ooze'}

/* ---------- panel engine ---------- */
let step=0,epoch=0,tapBusy=false;
const capEl=$('#cap'),coachEl=$('#coach'),hintEl=$('#hint'),nextBtn=$('#next'),backBtn=$('#back'),resetBtn=$('#reset');
const slot=$('#slot'),lab=$('#lab'),sV=$('#sV'),sG=$('#sG'),eruptBtn=$('#erupt');
function setCap(s){capEl.innerHTML='';s.split(' ').forEach((w,i)=>{const sp=document.createElement('span');sp.style.setProperty('--i',i);sp.textContent=w+' ';capEl.appendChild(sp)})}
function coach(s){coachEl.textContent=s||'';coachEl.classList.toggle('show',!!s)}
function hint(s){hintEl.textContent=s||'';hintEl.classList.toggle('show',!!s)}
let curHit=null,hintTimer=0;
function armHint(e,s){clearTimeout(hintTimer);hintTimer=setTimeout(()=>{if(e===epoch&&!tapBusy&&!nextBtn.onclick)hint(s)},6000)}
scene.addEventListener('pointerdown',ev=>{const c=cards[step];if(!c||!c.guess||tapBusy||!hitBtn.onclick)return;hint(c.guess)});

function placeHit(){if(!curHit){hitBtn.style.display='none';return}
 const m=scene.getScreenCTM();if(!m)return;const p=new DOMPoint(curHit[0],curHit[1]).matrixTransform(m);const r=stage.getBoundingClientRect();
 hitBtn.style.display='block';hitBtn.style.left=(p.x-r.left-28)+'px';hitBtn.style.top=(p.y-r.top-28)+'px'}
function setHit(pt,label){curHit=pt;hitBtn.setAttribute('aria-label',label||'Marked spot');placeHit()}
function showNext(label,fn,doneFlag){coach(cards[step].analogy||'');nextBtn.hidden=false;nextBtn.classList.remove('pop','done');void nextBtn.offsetWidth;nextBtn.classList.add('pop');if(doneFlag)nextBtn.classList.add('done');nextBtn.querySelector('.lbl').textContent=label;nextBtn.onclick=()=>{nextBtn.onclick=null;fn()};hintEl.classList.remove('show')}
function hideNext(){nextBtn.hidden=true;nextBtn.onclick=null}
const rail=$('#rail');
function railDraw(){const pb=$('#prog');pb.style.width=(step/(cards.length-1)*100)+'%';pb.setAttribute('aria-valuenow',step+1);pb.setAttribute('aria-valuemax',cards.length);rail.innerHTML='';for(let i=0;i<cards.length;i++){const d=document.createElement('i');d.className=i<step?'on':i===step?'now':'';rail.appendChild(d)}}
const go=(fn)=>{if(tapBusy)return Promise.resolve();tapBusy=true;hitBtn.style.display='none';curHit=null;hint('');cueN=0;cueBoost=false;renderBadges();animating=true;return fn()};
const fin=(e,n)=>{animating=false;done=Math.max(done,n);renderBadges(false);if(e!==epoch)return;showNext('Next',()=>enter(n+1))};
const A=(e,n,fn)=>async()=>{await go(async()=>{await fn();fin(e,n)})};

function labShow(on){slot.classList.toggle('lb',on);document.querySelector('#panel').classList.toggle('lb',on)}
function magmaTint(){const v=S.v;
 const m1=document.querySelector('.stM1'),m2=document.querySelector('.stM2');
 if(m1)m1.style.stopColor=`color-mix(in srgb,#FF9E4A ${(100-v*55).toFixed(0)}%,#C23A14)`;
 if(m2)m2.style.stopColor=`color-mix(in srgb,#E8541E ${(100-v*35).toFixed(0)}%,#7E1E08)`}
sV.addEventListener('input',()=>{if(tapBusy)return;S.v=sV.value/100;magmaTint();drawScene()});
sG.addEventListener('input',()=>{if(tapBusy)return;S.g=sG.value/100;drawScene()});

const cards=[
{cap:'Two volcanoes, two moods. One oozes, one explodes. Why?',guess:'Tap the mountains.',analogy:'Same hot rock, opposite behavior. The secret hides underground.',
 build(e){armHint(e,cards[0].guess);setHit([200,292],'The two volcanoes');
  hitBtn.onclick=A(e,0,()=>tween(1700,k=>{S.openK=k;drawScene()},ease.io))}},
{cap:'Where does an eruption begin?',guess:'Tap the glow deep down.',analogy:'Deep below sits a pool of molten rock. That is magma.',
 build(e){armHint(e,cards[1].guess);setHit([CH.x,CH.y],'The magma chamber');
  hitBtn.onclick=A(e,1,async()=>{S.mode='main';await tween(1100,k=>{S.chamber=k;S.bub=k*.35;drawScene()},ease.io)})}},
{cap:'What is hiding inside magma?',guess:'Tap the magma.',analogy:'Gas, dissolved like fizz sealed in a soda bottle.',
 build(e){armHint(e,cards[2].guess);setHit([CH.x,CH.y],'The magma chamber');
  hitBtn.onclick=A(e,2,()=>tween(1300,k=>{S.bub=.35+k*.65;drawScene()},ease.io))}},
{cap:'What happens as magma climbs?',guess:'Tap the channel.',analogy:'Rising eases the squeeze, so the fizz swells into bubbles.',
 build(e){armHint(e,cards[3].guess);setHit([200,296],'The channel to the crater');
  hitBtn.onclick=A(e,3,()=>tween(1500,k=>{S.rise=k;drawScene()},ease.io))}},
{cap:'What if the magma is runny?',guess:'Tap the crater.',analogy:'Runny like honey: the fizz slips out and lava flows.',
 build(e){armHint(e,cards[4].guess);setHit([CR.x,CR.y],'The crater');
  hitBtn.onclick=A(e,4,async()=>{await erupt(0.12,0.45)})}},
{cap:'What if the magma is thick?',guess:'Tap the crater.',analogy:'Thick like paste: the fizz is trapped until it bursts.',
 build(e){armHint(e,cards[5].guess);setHit([CR.x,CR.y],'The crater');
  hitBtn.onclick=A(e,5,async()=>{await erupt(0.92,0.88)})}},
{cap:'Now you drive the volcano.',guess:'Set the mix, then tap Erupt.',analogy:'Thickness and gas set the mood. Try a few mixes.',lab:true,
 build(e){armHint(e,cards[6].guess);labShow(true);let ran=false;
  eruptBtn.onclick=async()=>{if(tapBusy||e!==epoch)return;tapBusy=true;animating=true;coach('');
   const r=await erupt(sV.value/100,sG.value/100);
   animating=false;tapBusy=false;if(e!==epoch)return;
   coach(r==='boom'?'That mix went boom.':'That mix poured out as lava.');
   if(!ran){ran=true;showNext('Next',()=>enter(7))}}}},
{cap:'Can you make it ooze?',guess:'The fizz needs an easy way out.',analogy:'Gas slipped out and the lava flowed. That is an ooze.',lab:true,
 build(e){armHint(e,cards[7].guess);labShow(true);
  eruptBtn.onclick=async()=>{if(tapBusy||e!==epoch)return;tapBusy=true;animating=true;coach('');
   const v=sV.value/100,g=sG.value/100;const r=await erupt(v,g);
   animating=false;tapBusy=false;if(e!==epoch)return;
   if(r==='ooze'){showNext('Next',()=>enter(8))}
   else coach('That one burst. Loosen the mix so the fizz can get out.')}}},
{cap:'Can you make it boom?',guess:'Trap the fizz.',analogy:'Trapped fizz blew the top off. That is a boom.',lab:true,
 build(e){armHint(e,cards[8].guess);labShow(true);
  eruptBtn.onclick=async()=>{if(tapBusy||e!==epoch)return;tapBusy=true;animating=true;coach('');
   const v=sV.value/100,g=sG.value/100;const r=await erupt(v,g);
   animating=false;tapBusy=false;if(e!==epoch)return;
   if(r==='boom'){showNext('Next',()=>enter(9))}
   else coach('That flowed out. Thicken the magma and add more fizz.')}}},
{cap:'Runny lets gas slip out. Thick traps it. That is the whole story.',guess:'',analogy:'Kilauea oozes. Mount St. Helens boomed. Same recipe, different mix.',finale:true,
 build(e){labShow(false);showNext('I get it!',async()=>{hideNext();tapBusy=true;animating=true;
   await erupt(0.1,0.4);if(e!==epoch)return;
   await erupt(0.95,0.9);animating=false;tapBusy=false;
   if(e!==epoch)return;calcScale();renderBadges(false);nextBtn.hidden=false;nextBtn.querySelector('.lbl').textContent='Play again';nextBtn.onclick=()=>{nextBtn.onclick=null;enter(0)}},true)}}
];
function setState(n){
 S.mode=n===0?'open':'main';S.openK=0;
 S.chamber=n>=1?1:0;S.bub=n>=2?1:n>=1?.35:0;S.rise=n>=3?1:0;
 S.cool=0;S._prevL=0;S._prevR=0;S.ember=0;S.shake=0;S.swell=0;S.bombs=0;S.fountain=0;S.esc=0;S.plume=0;S.lavaL=0;S.lavaR=0;S.dust=0;
 if(n===4||n===5){S.rise=1}
 if(n>=9){S.chamber=1;S.bub=1;S.rise=1;S.lavaL=.8;S.lavaR=.66;S.plume=.5;S.ember=.7;S.dust=1}}
function enter(n){clearTimeout(hintTimer);epoch++;const e=epoch;step=n;tapBusy=false;animating=false;hideNext();hint('');coach('');curHit=null;hitBtn.style.display='none';hitBtn.onclick=null;eruptBtn.onclick=null;labShow(false);
 backBtn.classList.toggle('notready',n===0);backBtn.setAttribute('aria-disabled',n===0?'true':'false');railDraw();
 done=n===0?0:n>=6?5:n-1;cueN=(n>=1&&n<=5)?n:0;cueBoost=n===0;
 slot.style.height=(cards[n].lab?slotH.l:slotH.n)+'px';capEl.style.minHeight=(cards[n].lab?capH.l:capH.n)+'px';
 setState(n);magmaTint();drawScene();renderBadges(true);
 resetBtn.style.display=cards[n].finale?'none':'';
 setCap(cards[n].cap);cards[n].build(e);
 {const o=FS;calcScale();if(o!==FS){renderBadges(false)}placeHit()}
 requestAnimationFrame(()=>{const o=FS;calcScale();if(o!==FS){renderBadges(false)}placeHit()});
 setTimeout(()=>{if(e!==epoch)return;const o=FS;calcScale();if(o!==FS){renderBadges(false)}placeHit()},250);
 $('#app').classList.add('lead');setTimeout(()=>{if(epoch===e)$('#app').classList.remove('lead')},1500)}
backBtn.onclick=()=>{if(step>0)enter(step-1)};
resetBtn.onclick=()=>enter(0);
addEventListener('keydown',ev=>{if(ev.ctrlKey||ev.metaKey||ev.altKey||ev.shiftKey||ev.repeat)return;
 if(ev.target&&ev.target.closest&&ev.target.closest('button,input,select,textarea,[role="dialog"]'))return;
 if(ev.key==='ArrowRight'){if(cards[step].finale)return;if(!nextBtn.hidden&&nextBtn.onclick)nextBtn.click()}
 else if(ev.key==='ArrowLeft'&&step>0)enter(step-1)});
/* ---------- reserve fixed heights so nothing moves under the finger ---------- */
const DYN=['That mix went boom.','That mix poured out as lava.','That one burst. Loosen the mix so the fizz can get out.','That flowed out. Thicken the magma and add more fizz.'];
function reserve(){const sC=coachEl.textContent,sH=hintEl.textContent,sCap=capEl.innerHTML;let hN=0,hL=0;
 slot.style.height='auto';
 cards.forEach(d=>{coachEl.textContent=d.analogy||'';hintEl.textContent=d.guess||'';
  if(d.lab){slot.classList.add('lb');hL=Math.max(hL,slot.offsetHeight);
   DYN.forEach(s=>{coachEl.textContent=s;hL=Math.max(hL,slot.offsetHeight)});
   slot.classList.remove('lb')}
  else hN=Math.max(hN,slot.offsetHeight)});
 slotH={n:hN,l:hL};slot.style.height=(cards[step]&&cards[step].lab?hL:hN)+'px';
 capEl.style.minHeight='';let chN=0,chL=0;cards.forEach(d=>{setCap(d.cap);const h=capEl.offsetHeight;if(d.lab)chL=Math.max(chL,h);else chN=Math.max(chN,h)});
 capH={n:chN+6,l:(chL||chN)+6};capEl.style.minHeight=(cards[step]&&cards[step].lab?capH.l:capH.n)+'px';
 coachEl.textContent=sC;hintEl.textContent=sH;capEl.innerHTML=sCap}
let slotH={n:0,l:0},capH={n:0,l:0};
let rzT;addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(()=>{reserve();const o=FS;calcScale();if(o!==FS)renderBadges(false);placeHit()},120)});
reserve();calcScale();
enter(0);

/* about */
(()=>{const ab=$('#about'),btn=$('#about-btn'),x=$('#about-x');ab.hidden=false;
 const open=()=>{ab.classList.add('open');document.documentElement.style.overflow='hidden';const bx=ab.querySelector('.box');bx.scrollTop=0;ab.querySelector('.bd').scrollTop=0;bx.focus({preventScroll:true})};
 const close=()=>{ab.classList.remove('open');document.documentElement.style.overflow='';btn.focus()};
 btn.addEventListener('click',open);x.addEventListener('click',close);
 ab.addEventListener('click',e=>{if(e.target===ab)close()});
 document.addEventListener('keydown',e=>{if((e.key==='Escape'||e.key==='Esc')&&ab.classList.contains('open')){e.preventDefault();close()}});
 window.__about={open,close,get isOpen(){return ab.classList.contains('open')}}})();

/* theme toggle */
(()=>{const b=$('#theme-btn'),r=document.documentElement;
 const set=d=>{if(d)r.setAttribute('data-theme','dark');else r.removeAttribute('data-theme');b.setAttribute('aria-pressed',d?'true':'false');b.setAttribute('aria-label',d?'Light mode':'Dark mode');try{localStorage.setItem('magma-theme',d?'dark':'light')}catch(e){}
  let t=document.querySelector('meta[name=theme-color]');if(t)t.content=d?'#1D1310':'#F4EBDD'};
 set(r.getAttribute('data-theme')==='dark'||localStorage.getItem('magma-theme')==='dark');
 b.addEventListener('click',()=>set(r.getAttribute('data-theme')!=='dark'))})();
