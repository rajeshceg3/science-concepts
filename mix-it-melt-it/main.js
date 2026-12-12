'use strict';
const $=s=>document.querySelector(s),NS='http://www.w3.org/2000/svg';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
function el(tag,at,parent){const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);if(parent)parent.appendChild(e);return e}
const ease={out:k=>1-Math.pow(1-k,3),io:k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,lin:k=>k};
function tween(ms,fn,ez=ease.out){return new Promise(res=>{if(RM){fn(1);return res()}const t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/ms);fn(ez(k));k<1?requestAnimationFrame(f):res()})(t0)})}
const scene=$('#scene'),stage=$('#stage'),gS=$('#gStatic'),gW=$('#gWater'),gB=$('#gBadges'),hitBtn=$('#hit');

/* ---------- scene geometry ---------- */
const GX=190;                                  // glass centre x
const GLASS='M122,212 L258,212 L249,441 Q247,453 236,453 L144,453 Q133,453 131,441 Z';
const WATER='M130,244 L250,244 L243,439 Q242,445 236,445 L146,445 Q140,445 139,439 Z';
const BUB=[300,184];                           // looking-glass centre
const FACE=[72,210];
const DISH=[75,438];
const BOWL=[330,424];
let bubEls=[],boEls=[];
(()=>{const g=gS;
 for(let i=0;i<9;i++){const x=(i*89%360)+20,y=(i*61%380)+30;const c=el('circle',{cx:x,cy:y,r:6+((i*7)%3)*4,class:'bokeh'},g);c._x=x;c._y=y;boEls.push(c)}
 const bg=el('g',{opacity:0},g);bg.id='gBub';
 for(let i=0;i<5;i++){const c=el('circle',{r:2.2,class:'bub'},bg);bubEls.push(c)}})();

/* ---------- state ---------- */
let done=0,cueN=0,cueBoost=false,animating=false;
const S={mode:'open',grainK:0,bowlK:1,pileK:0,dissK:0,spin:0,swirl:0,zoomK:0,sweetK:0,dryK:0,fastK:0,bubK:0,t:.5,s:.5};
const R=()=>(0.25+0.75*S.t)*(0.35+0.65*S.s);

function drawScene(){gW.innerHTML='';const g=gW;
 // counter
 el('rect',{x:0,y:452,width:400,height:28,class:'counter'},g);
 // looking glass (zoom bubble)
 const zk=S.zoomK;
 if(zk===0&&(step===1||step===2)&&!cards[step].lab)el('circle',{cx:BUB[0],cy:BUB[1],r:52,class:'zoomghost'},g);
 if(zk>0){
  el('line',{x1:318,y1:163,x2:344,y2:190,class:'zhandle'},g);
  el('circle',{cx:BUB[0],cy:BUB[1],r:52,class:'zoombg'},g);
  const wd=[[-22,-18],[10,-26],[30,-8],[-30,14],[4,18],[28,26],[-8,38]];
  wd.forEach(p=>el('circle',{cx:BUB[0]+p[0],cy:BUB[1]+p[1],r:3.4,class:'dotw'},g));
  if(zk<0.85){const sz=(11-7*Math.min(1,zk/0.85)).toFixed(1);
   [[-10,-4],[12,8],[-2,22]].forEach((p,i)=>{const s=sz*(1-i*0.18);
    el('polygon',{points:`${BUB[0]+p[0]-s},${BUB[1]+p[1]} ${BUB[0]+p[0]},${BUB[1]+p[1]-s} ${BUB[0]+p[0]+s},${BUB[1]+p[1]} ${BUB[0]+p[0]},${BUB[1]+p[1]+s}`,class:'chunk'},g)})}
  else{[[-14,-8],[8,-12],[22,4],[-22,20],[0,28],[14,20]].forEach(p=>el('circle',{cx:BUB[0]+p[0],cy:BUB[1]+p[1],r:2.1,class:'dots'},g))}
 }
 // glass + water
 el('path',{d:WATER,class:'waterin'},g);
 if(S.dissK>0.02)el('path',{d:WATER,class:'watersweet',opacity:(0.4*S.dissK).toFixed(2)},g);
 // ice cubes when cold
 if(S.t<0.3){const io=((0.3-S.t)/0.3).toFixed(2);
  el('rect',{x:158,y:298,width:22,height:22,rx:5,class:'ice',opacity:io},g);
  el('rect',{x:202,y:336,width:18,height:18,rx:4,class:'ice',opacity:io},g)}
 // swirl lines
 if(S.swirl>0.03){el('path',{d:'M150,300 Q190,288 230,300',class:'swirl',opacity:(S.swirl*.8).toFixed(2)},g);
  el('path',{d:'M152,352 Q190,364 228,352',class:'swirl',opacity:(S.swirl*.6).toFixed(2)},g)}
 // sugar pile inside glass
 if(S.pileK>0.02){const pk=S.pileK;
  el('ellipse',{cx:191,cy:(444-4*pk).toFixed(1),rx:(30*pk+6).toFixed(1),ry:(3+10*pk).toFixed(1),class:'pile'},g);
  for(let i=0;i<5;i++)el('circle',{cx:(172+i*9).toFixed(0),cy:(436-((i*7)%3)*6*pk).toFixed(1),r:1.9,class:'pile'},g)}
 // glass outline + shine
 el('path',{d:GLASS,class:'glassedge'},g);
 el('line',{x1:136,y1:226,x2:132,y2:424,class:'gshine'},g);
 // spoon
 const ang=(Math.sin(S.spin)*22).toFixed(1);
 const sp=el('g',{transform:`rotate(${ang} 232 316)`},g);
 el('line',{x1:244,y1:158,x2:228,y2:304,class:'spoonh'},sp);
 el('ellipse',{cx:224,cy:318,rx:8.5,ry:15,class:'spoonb',transform:`rotate(12 224 318)`},sp);
 // steam when warm
 const steamOp=Math.min(1,Math.max(0,(S.t-0.55)/0.45)+S.fastK*0.9);
 if(steamOp>0.04){[[170],[190],[210]].forEach((p,i)=>el('path',{d:`M${p[0]},200 q-7,-12 0,-22 q7,-10 0,-20`,class:'steam',opacity:(steamOp*(0.9-i*0.22)).toFixed(2)},g))}
 // falling grains
 if(S.grainK>0&&S.grainK<1){for(let i=0;i<6;i++){const ti=Math.max(0,Math.min(1,S.grainK*1.7-i*0.12));if(ti<=0||ti>=1)continue;
   const x=330+(i%3)*8- (330-185-(i-2.5)*6)*ti;
   const y=404+(236-404)*ti*ti;
   el('circle',{cx:x.toFixed(1),cy:y.toFixed(1),r:2.2,class:'grain'},g)}}
 // sugar bowl
 el('path',{d:'M302,414 Q302,448 330,448 Q358,448 358,414 Z',class:'bowl'},g);
 el('ellipse',{cx:330,cy:414,rx:28,ry:7,class:'bowlrim'},g);
 if(S.bowlK>0.02)el('ellipse',{cx:330,cy:411,rx:(20*S.bowlK).toFixed(1),ry:(6*S.bowlK).toFixed(1),class:'sugar'},g);
 // face
 const f=el('g',{},g);
 el('circle',{cx:FACE[0],cy:FACE[1],r:24,class:'skin'},f);
 el('path',{d:'M48,204 Q48,182 72,182 Q96,182 96,204 Q88,192 72,192 Q56,192 48,204 Z',class:'hair'},f);
 el('circle',{cx:64,cy:208,r:2.4,class:'feat'},f);
 el('circle',{cx:80,cy:208,r:2.4,class:'feat'},f);
 el('path',{d:`M63,218 Q72,${(219+5*S.sweetK).toFixed(1)} 81,218`,class:'smile'},f);
 if(S.sweetK>0.03){el('circle',{cx:57,cy:216,r:3,class:'blush',opacity:S.sweetK.toFixed(2)},f);
  el('circle',{cx:87,cy:216,r:3,class:'blush',opacity:S.sweetK.toFixed(2)},f);
  el('line',{x1:84,y1:216,x2:150,y2:262,class:'straw',opacity:S.sweetK.toFixed(2)},f);
  [[40,120],[32,168],[108,152]].forEach((p,i)=>el('polygon',{points:`${p[0]},${p[1]-6} ${p[0]+2},${p[1]-2} ${p[0]+6},${p[1]} ${p[0]+2},${p[1]+2} ${p[0]},${p[1]+6} ${p[0]-2},${p[1]+2} ${p[0]-6},${p[1]} ${p[0]-2},${p[1]-2}`,class:'spark',opacity:(S.sweetK*(1-i*0.2)).toFixed(2)},f))}
 // dish with crystals
 el('ellipse',{cx:DISH[0],cy:DISH[1],rx:40,ry:12,class:'dish'},g);
 if(S.dryK<0.98)el('ellipse',{cx:DISH[0],cy:(DISH[1]-2).toFixed(1),rx:33,ry:(8*(1-S.dryK)).toFixed(1),class:'dishwater'},g);
 if(S.dryK>0.15){const ck=S.dryK;
  [[-18,-4],[-4,-8],[10,-5],[22,-3]].forEach((p,i)=>{const s=(4+((i*3)%3))*Math.min(1,ck*1.2);
   el('polygon',{points:`${DISH[0]+p[0]-s},${DISH[1]+p[1]+2} ${DISH[0]+p[0]-s/2},${DISH[1]+p[1]-s} ${DISH[0]+p[0]+s/2},${DISH[1]+p[1]-s} ${DISH[0]+p[0]+s},${DISH[1]+p[1]+2}`,class:'crystal'},g)})}
 // opening cue ring
 if(S.mode==='open'&&S.grainK<1&&S.dissK<1){const o=Math.min(1,S.grainK+S.dissK);
  el('circle',{cx:GX,cy:330,r:120,class:'searing',opacity:(.45*(1-o)).toFixed(2)},g)}
}

/* ---------- callouts ---------- */
let FS=14,BR=12.5;
function calcScale(){const ls=matchMedia('(orientation:landscape) and (min-width:560px)').matches;let vb='0 0 400 480',vbW=400,vbH=480,kk=0;
 const slim=!ls&&innerWidth<=360&&matchMedia('(orientation:portrait)').matches&&cards[step]&&cards[step].lab;
 if(slim){if(innerWidth<=300){vb='0 150 400 330';vbH=330}else{vb='0 80 400 400';vbH=400}}
 else if(!ls&&innerWidth<=360&&matchMedia('(orientation:portrait)').matches&&cards[step]&&cards[step].finale){vb='0 -40 400 520';vbH=520}
 const pn=$('#panel');const sr=stage.getBoundingClientRect();
 if(ls){const W=sr.width,H=sr.height,pr=pn.getBoundingClientRect(),pw=pr.width+24,F=Math.max(240,W-pw);kk=Math.min(F/400,H/480);
  const x0=pr.left<W/2?200-(W-F/2)/kk:200-F/(2*kk);
  vb=x0.toFixed(2)+' '+(240-H/(2*kk)).toFixed(2)+' '+(W/kk).toFixed(2)+' '+(H/kk).toFixed(2)}
 scene.setAttribute('viewBox',vb);
 const k=kk>0?kk:Math.max(.05,Math.min(sr.width/vbW,sr.height/vbH));
 FS=Math.max(9,Math.ceil(14.8/k*10)/10);BR=Math.max(12.5,Math.round(FS*.62*10)/10);scene.style.setProperty('--fs',FS+'px')}
const STOPS={
 1:{b:[213,192],lead:[240,200],word:'smaller',side:'l'},
 2:{b:[238,132],lead:[251,137],word:'tiny',side:'l'},
 3:{b:[70,128],lead:[76,172],word:'sweet',side:'r'},
 4:{b:[138,442],lead:[106,428],word:'back',side:'r'},
 5:{b:[160,106],lead:[166,150],word:'faster',side:'t'}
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
 const slim=innerWidth<=360&&matchMedia('(orientation:portrait)').matches&&!matchMedia('(orientation:landscape) and (min-width:560px)').matches&&cards[step]&&(cards[step].lab||cards[step].finale);
 for(let k=1,seq=0;k<=done;k++){if(slim&&(k===2||k===5||(innerWidth<=300&&k===3)))continue;drawStopMark(gB,k,true,false,slim?++seq:0)}
 if(cueN)drawStopMark(gB,cueN,false,popCue!==false);
 if(cueBoost){const c=el('g',{class:'cue'},gB);el('circle',{cx:330,cy:418,r:42,class:'halo'},c)}}

/* ---------- ambient life ---------- */
(function loop(){requestAnimationFrame(loop);if(document.hidden)return;
 const t=performance.now()/1000;
 boEls.forEach((c,i)=>{if(!RM)c.setAttribute('transform',`translate(${Math.sin(t*.3+i*1.7)*6} ${Math.cos(t*.22+i*2.3)*5})`)});
 const bg=document.getElementById('gBub');
 if(bg){const on=S.bubK>0.02&&!RM;bg.setAttribute('opacity',on?S.bubK.toFixed(2):0);
  if(on)bubEls.forEach((c,i)=>{const yy=432-((t*36+i*43)%150);c.setAttribute('cx',172+((i*37)%46));c.setAttribute('cy',yy.toFixed(1));c.setAttribute('opacity',Math.max(0,Math.min(1,(432-yy)/30)).toFixed(2))})}})();

/* ---------- dissolve sequences ---------- */
async function pourAndDissolve(ms){
 await tween(700,k=>{S.grainK=k;S.bowlK=1-0.85*k;drawScene()},ease.io);
 S.grainK=1;S.bowlK=0.15;
 const rate=R(),dur=ms||(2200+(1-rate)*2600),spinTurns=S.s>0.4?6:1.5;
 await tween(dur,k=>{
  S.spin=k*Math.PI*2*spinTurns;
  S.swirl=S.s>0.4?1:0.25;
  S.pileK=k<0.18?k/0.18:1-(k-0.18)/0.82;
  S.dissK=k;
  S.bubK=k>0.15&&k<0.95?1:0;
  drawScene()},ease.io);
 S.pileK=0;S.dissK=1;S.swirl=0;S.bubK=0;drawScene()}

/* ---------- panel engine ---------- */
let step=0,epoch=0,tapBusy=false;
const capEl=$('#cap'),coachEl=$('#coach'),hintEl=$('#hint'),nextBtn=$('#next'),backBtn=$('#back'),resetBtn=$('#reset');
const slot=$('#slot'),lab=$('#lab'),sT=$('#sT'),sS=$('#sS'),dropBtn=$('#drop');
function setCap(s){capEl.innerHTML='';s.split(' ').forEach((w,i)=>{const sp=document.createElement('span');sp.style.setProperty('--i',i);sp.textContent=w+'\u00A0';capEl.appendChild(sp)})}
function coach(s){coachEl.textContent=s||'';coachEl.classList.toggle('show',!!s);requestAnimationFrame(fitPanel)}
function hint(s){hintEl.textContent=s||'';hintEl.classList.toggle('show',!!s);requestAnimationFrame(fitPanel)}
let curHit=null,hintTimer=0;
function armHint(e,s){clearTimeout(hintTimer);hintTimer=setTimeout(()=>{if(e===epoch&&!tapBusy&&!nextBtn.onclick)hint(s)},6000)}
scene.addEventListener('pointerdown',ev=>{const c=cards[step];if(!c||!c.guess||tapBusy||!hitBtn.onclick)return;hint(c.guess)});
function placeHit(){if(!curHit){hitBtn.style.display='none';return}
 const m=scene.getScreenCTM();if(!m)return;const p=new DOMPoint(curHit[0],curHit[1]).matrixTransform(m);const r=stage.getBoundingClientRect();
 hitBtn.style.display='block';hitBtn.style.left=Math.max(0,Math.min(r.width-56,p.x-r.left-28))+'px';hitBtn.style.top=Math.max(0,Math.min(r.height-56,p.y-r.top-28))+'px'}
function setHit(pt,label){curHit=pt;hitBtn.setAttribute('aria-label',label||'Marked spot');placeHit()}
function showNext(label,fn,doneFlag){coach(cards[step].analogy||'');nextBtn.hidden=false;nextBtn.classList.remove('pop','done');void nextBtn.offsetWidth;nextBtn.classList.add('pop');if(doneFlag)nextBtn.classList.add('done');nextBtn.querySelector('.lbl').textContent=label;nextBtn.onclick=()=>{nextBtn.onclick=null;fn()};hintEl.classList.remove('show')}
function hideNext(){nextBtn.hidden=true;nextBtn.onclick=null}
const rail=$('#rail');
function railDraw(){const pb=$('#prog');pb.style.width=(step/(cards.length-1)*100)+'%';pb.setAttribute('aria-valuenow',step+1);pb.setAttribute('aria-valuemax',cards.length);rail.innerHTML='';for(let i=0;i<cards.length;i++){const d=document.createElement('i');d.className=i<step?'on':i===step?'now':'';rail.appendChild(d)}}
const go=(fn)=>{if(tapBusy)return Promise.resolve();tapBusy=true;hitBtn.style.display='none';curHit=null;hint('');cueN=0;cueBoost=false;renderBadges();animating=true;return fn()};
const fin=(e,n)=>{animating=false;done=Math.max(done,n);renderBadges(false);if(e!==epoch)return;showNext('Next',()=>enter(n+1))};
const A2=(e,n,fn)=>async()=>{await go(async()=>{await fn();fin(e,n)})};
function labShow(on){slot.classList.toggle('lb',on);document.querySelector('#panel').classList.toggle('lb',on)}
sT.addEventListener('input',()=>{if(tapBusy)return;S.t=sT.value/100;drawScene()});
sS.addEventListener('input',()=>{if(tapBusy)return;S.s=sS.value/100;drawScene()});
function labRun(e,judge){return async()=>{if(tapBusy||e!==epoch)return;tapBusy=true;animating=true;coach('');
 S.grainK=0;S.dissK=0;S.pileK=0;S.bowlK=1;drawScene();await pourAndDissolve();
 animating=false;tapBusy=false;if(e!==epoch)return;judge(R())}}

const cards=[
{cap:'Where does the sugar go?',guess:'Tap the sugar bowl.',analogy:'It looks gone, but it is still in the water. It broke into pieces too small to see.',
 build(e){armHint(e,cards[0].guess);setHit([BOWL[0],BOWL[1]],'The sugar bowl');
  hitBtn.onclick=A2(e,0,async()=>{S.s=0.8;await pourAndDissolve(2600);S.s=0.5;drawScene()})}},
{cap:'What happens to the grains as you stir?',guess:'Tap the looking glass.',analogy:'Stirring breaks the grains into smaller and smaller bits.',
 build(e){armHint(e,cards[1].guess);setHit(BUB,'The looking glass');
  hitBtn.onclick=A2(e,1,()=>tween(900,k=>{S.zoomK=k*0.55;drawScene()},ease.io))}},
{cap:'How small do the bits get?',guess:'Tap the looking glass again.',analogy:'So tiny they hide between the water bits. That is what dissolving is.',
 build(e){armHint(e,cards[2].guess);setHit(BUB,'The looking glass');
  hitBtn.onclick=A2(e,2,()=>tween(900,k=>{S.zoomK=0.55+k*0.45;drawScene()},ease.io))}},
{cap:'Is the sugar still in the water?',guess:'Tap the glass.',analogy:'The water tastes sweet. The sugar never went away.',
 build(e){armHint(e,cards[3].guess);setHit([GX,320],'The glass');
  hitBtn.onclick=A2(e,3,()=>tween(900,k=>{S.sweetK=k;drawScene()},ease.io))}},
{cap:'Can we get the sugar back?',guess:'Tap the little dish.',analogy:'The water dries away, and the sugar is left behind as crystals.',
 build(e){armHint(e,cards[4].guess);setHit([DISH[0],DISH[1]-4],'The little dish');
  hitBtn.onclick=A2(e,4,()=>tween(1400,k=>{S.dryK=k;drawScene()},ease.io))}},
{cap:'What makes sugar dissolve faster?',guess:'Tap above the glass.',analogy:'Warm water and stirring make the bits spread much faster.',
 build(e){armHint(e,cards[5].guess);setHit([GX,168],'Above the glass');
  hitBtn.onclick=A2(e,5,()=>tween(1400,k=>{S.fastK=k;S.spin=k*Math.PI*8;S.swirl=k;
   S.pileK=k<0.25?k/0.25:Math.max(0,1-(k-0.25)/0.55);drawScene()},ease.io))}},
{cap:'Now you drive the dissolving.',guess:'Set the water, then tap Drop the sugar.',analogy:'Warm water and stirring speed it up. Cold and still slow it down. Try a few mixes.',lab:true,
 build(e){armHint(e,cards[6].guess);labShow(true);let ran=false;
  dropBtn.onclick=labRun(e,r=>{coach(r>=0.85?'Gone in a blink: warm water and stirring won.':r<=0.16?'So slow: cold water and no stirring dragged it out.':'In between. Move the sliders and drop the sugar again.');
   if(!ran){ran=true;showNext('Next',()=>enter(7))}})}},
{cap:'Can you make it dissolve fastest?',guess:'Make it vanish fast.',analogy:'Warm water plus stirring is the fastest mix.',lab:true,
 build(e){armHint(e,cards[7].guess);labShow(true);
  dropBtn.onclick=labRun(e,r=>{if(r>=0.9)showNext('Next',()=>enter(8));
   else coach('Not the fastest yet. Warm the water and stir well.')})}},
{cap:'Can you make it dissolve slowest?',guess:'Make it slow.',analogy:'Cold water, no stirring: the slowest mix.',lab:true,
 build(e){armHint(e,cards[8].guess);labShow(true);
  dropBtn.onclick=labRun(e,r=>{if(r<=0.16)showNext('Next',()=>enter(9));
   else coach('Not the slowest yet. Cool the water and let it sit.')})}},
{cap:'Smaller, tinier, sweet, back again.',guess:'',analogy:'Dissolving never destroys the sugar. It just spreads it out.',finale:true,
 build(e){labShow(false);showNext('I get it!',async()=>{hideNext();tapBusy=true;animating=true;
   sT.value=100;sS.value=100;S.t=1;S.s=1;S.grainK=0;S.dissK=0;S.pileK=0;S.bowlK=1;drawScene();
   await pourAndDissolve();if(e!==epoch)return;
   sT.value=0;sS.value=0;S.t=0;S.s=0;S.grainK=0;S.dissK=0;S.pileK=0;S.bowlK=1;drawScene();
   await pourAndDissolve();animating=false;tapBusy=false;
   if(e!==epoch)return;calcScale();renderBadges(false);nextBtn.hidden=false;nextBtn.querySelector('.lbl').textContent='Play again';nextBtn.onclick=()=>{nextBtn.onclick=null;enter(0)}},true)}}
];
function setState(n){
 S.mode=n===0?'open':'main';
 S.grainK=n===0?0:1;S.bowlK=n===0?1:0.15;
 S.pileK=0;S.dissK=n>=1?1:0;
 S.zoomK=n>=3?1:n>=2?0.55:0;
 S.sweetK=n>=4?1:0;
 S.dryK=n>=5?1:0;
 S.fastK=0;S.spin=0;S.swirl=0;S.bubK=0;S.t=.5;S.s=.5}
function enter(n){clearTimeout(hintTimer);epoch++;const e=epoch;step=n;tapBusy=false;animating=false;hideNext();hint('');coach('');curHit=null;hitBtn.style.display='none';hitBtn.onclick=null;dropBtn.onclick=null;labShow(false);
 backBtn.style.display=n===0?'none':'';railDraw();
 done=n===0?0:n>=6?5:n-1;cueN=(n>=1&&n<=5)?n:0;cueBoost=n===0;
 slot.style.height=(cards[n].lab?slotH.l:slotH.n)+'px';capEl.style.minHeight=(cards[n].lab?capH.l:capH.n)+'px';
 setState(n);drawScene();renderBadges(true);
 resetBtn.style.display=cards[n].finale?'none':'';
 setCap(cards[n].cap);cards[n].build(e);
 {const o=FS;calcScale();if(o!==FS){renderBadges(false)}placeHit()}
 requestAnimationFrame(()=>{const o=FS;calcScale();if(o!==FS){renderBadges(false)}placeHit();fitPanel()});
 setTimeout(()=>{if(e!==epoch)return;const o=FS;calcScale();if(o!==FS){renderBadges(false)}placeHit();fitPanel()},250);
 $('#app').classList.add('lead');setTimeout(()=>{if(epoch===e)$('#app').classList.remove('lead')},1500)}
backBtn.onclick=()=>{if(step>0)enter(step-1)};
resetBtn.onclick=()=>enter(0);
addEventListener('keydown',ev=>{if(ev.ctrlKey||ev.metaKey||ev.altKey||ev.shiftKey||ev.repeat)return;
 if(ev.target&&ev.target.closest&&ev.target.closest('button,input,select,textarea,[role="dialog"]'))return;
 if(ev.key==='ArrowRight'){if(cards[step].finale)return;if(!nextBtn.hidden&&nextBtn.onclick)nextBtn.click()}
 else if(ev.key==='ArrowLeft'&&step>0)enter(step-1)});
/* ---------- keep the floating panel from ever inner-scrolling ---------- */
function fitPanel(){const pn=document.querySelector('#panel');if(!pn)return;let h=parseFloat(slot.style.height);if(!(h>0))return;
 let g=26;while(g-->0&&pn.scrollHeight>pn.clientHeight&&h>110){h-=2;slot.style.height=h+'px'}
 slotH={n:h,l:h};pn.scrollTop=0}

/* ---------- reserve fixed heights so nothing moves under the finger ---------- */
const DYN=['Gone in a blink: warm water and stirring won.','So slow: cold water and no stirring dragged it out.','In between. Move the sliders and drop the sugar again.','Not the fastest yet. Warm the water and stir well.','Not the slowest yet. Cool the water and let it sit.'];
function reserve(){const sC=coachEl.textContent,sH=hintEl.textContent,sCap=capEl.innerHTML;let hN=0,hL=0;
 const pn=document.querySelector('#panel');
 capEl.style.minHeight='';let chN=0,chL=0;cards.forEach(d=>{setCap(d.cap);const h=capEl.scrollHeight;if(d.lab)chL=Math.max(chL,h);else chN=Math.max(chN,h)});
 const chU=Math.max(chN,chL)+2;capH={n:chU,l:chU};
 slot.style.height='auto';
 cards.forEach(d=>{coachEl.textContent=d.analogy||'';hintEl.textContent=d.guess||'';
  if(d.lab){slot.classList.add('lb');pn.classList.add('lb');hL=Math.max(hL,slot.offsetHeight);
   DYN.forEach(s=>{coachEl.textContent=s;hL=Math.max(hL,slot.offsetHeight)});
   slot.classList.remove('lb');pn.classList.remove('lb')}
  else hN=Math.max(hN,slot.offsetHeight)});
 let hU=Math.max(hN,hL);slot.style.height=hU+'px';
 fitPanel();
 capEl.style.minHeight=chU+'px';
 coachEl.textContent=sC;hintEl.textContent=sH;capEl.innerHTML=sCap}
let slotH={n:0,l:0},capH={n:0,l:0};
let rzT;addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(()=>{reserve();const o=FS;calcScale();if(o!==FS)renderBadges(false);placeHit()},120)});
reserve();calcScale();
enter(0);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{reserve();const o=FS;calcScale();if(o!==FS)renderBadges(false);placeHit()});
if(document.fonts&&document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',()=>{reserve();const o=FS;calcScale();if(o!==FS)renderBadges(false);placeHit()});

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
 const set=d=>{if(d)r.setAttribute('data-theme','dark');else r.removeAttribute('data-theme');b.setAttribute('aria-pressed',d?'true':'false');b.setAttribute('aria-label',d?'Light mode':'Dark mode');try{localStorage.setItem('mix-theme',d?'dark':'light')}catch(e){}
  let t=document.querySelector('meta[name=theme-color]');if(t)t.content=d?'#0E1B2E':'#FDF6EA'};
 set(r.getAttribute('data-theme')==='dark'||localStorage.getItem('mix-theme')==='dark');
 b.addEventListener('click',()=>set(r.getAttribute('data-theme')!=='dark'))})();
