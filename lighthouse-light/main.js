'use strict';
const $=s=>document.querySelector(s),NS='http://www.w3.org/2000/svg';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
function el(tag,at,parent){const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);if(parent)parent.appendChild(e);return e}
const ease={out:k=>1-Math.pow(1-k,3),io:k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2};
function tween(ms,fn,ez=ease.out){return new Promise(res=>{if(RM){fn(1);return res()}const t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/ms);fn(ez(k));k<1?requestAnimationFrame(f):res()})(t0)})}
const scene=$('#scene'),stage=$('#stage'),gS=$('#gStatic'),gW=$('#gWater'),gB=$('#gBadges'),hitBtn=$('#hit');

/* ---------- isometric projection ---------- */
const SC=28,OX=108,OY=232,CK=.866;
const P=(x,y,z)=>[OX+(x-y)*CK*SC,OY+(x+y)*.5*SC-z*SC];
const pts=a=>a.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
function poly(g,a,at){return el('polygon',{points:pts(a),...at},g)}
function shade(c,k){return `color-mix(in srgb,${c} ${k}%,#000)`}
function box(g,x0,x1,y0,y1,z0,z1,c,extra){const e=extra||{};
 poly(g,[P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1)],{style:`fill:${c}`,...e});
 poly(g,[P(x0,y1,z0),P(x1,y1,z0),P(x1,y1,z1),P(x0,y1,z1)],{style:`fill:${shade(c,82)}`,...e});
 poly(g,[P(x1,y0,z0),P(x1,y1,z0),P(x1,y1,z1),P(x1,y0,z1)],{style:`fill:${shade(c,64)}`,...e})}
const TX=2.2,TY=1.5,ZT=5.4,ZL0=5.4,ZL1=6.35,ZBEAM=5.9,SX=8.2,SY=2.2;
const SHIPA=Math.atan2(SY-TY,SX-TX),SHIPD=Math.hypot(SX-TX,SY-TY);
let cloudEls=[];
(()=>{const g=gS;
 for(let i=0;i<22;i++){const x=(i*97%380)+8,y=(i*53%190)+12;el('circle',{cx:x,cy:y,r:i%3?.9:1.4,fill:'#fff',opacity:.5+.4*((i*7)%5)/5},g)}
 el('circle',{cx:338,cy:62,r:30,fill:'url(#gSun)'},g);el('circle',{cx:338,cy:62,r:10,fill:'#FFF1CF'},g);
 const mk=(x,y,s)=>{const c=el('g',{class:'cl'},g);c._x=x;c._y=y;c._s=s;el('ellipse',{cx:0,cy:0,rx:24,ry:8.5},c);el('ellipse',{cx:13,cy:-5.5,rx:15,ry:7.5},c);el('ellipse',{cx:-14,cy:-4,rx:14,ry:6.5},c);c.setAttribute('transform',`translate(${x} ${y}) scale(${s})`);cloudEls.push(c)};
 mk(250,120,.8);mk(60,150,.6);
 // rock and sea
 box(g,-.5,4.6,-.5,3.5,-2.6,0,'var(--earth)');
 box(g,4.6,10.5,-.5,3.5,-2.6,-.6,'var(--seab)');
 // rocks
 box(g,3.3,4.4,.2,1.2,-.4,.3,'var(--ink2)');box(g,.2,1.0,2.4,3.2,-.3,.4,'var(--ink2)');
})();
let done=0,cueN=0,cueBoost=false,animating=false;
const S={phi:SHIPA,R:5.5,beams:1,lens:0,rings:0,rays:0,lamp:0,t:0};
function lampPos(){return P(TX,TY,(ZL0+ZL1)/2)}
function tower(g){
 // tapered tower with bands: 4 bands
 const bands=['var(--lh1)','var(--lh2)','var(--lh1)','var(--lh2)'];const hz=ZT/4;
 for(let i=0;i<4;i++){const z0=i*hz,z1=(i+1)*hz,w0=.85-.4*(i/4)*.7,w1=.85-.4*((i+1)/4)*.7;
  const c=bands[i];
  // left/right faces as trapezoids
  poly(g,[P(TX-w0,TY+w0,z0),P(TX+w0,TY+w0,z0),P(TX+w1,TY+w1,z1),P(TX-w1,TY+w1,z1)],{style:`fill:${shade(c,86)}`});
  poly(g,[P(TX+w0,TY-w0,z0),P(TX+w0,TY+w0,z0),P(TX+w1,TY+w1,z1),P(TX+w1,TY-w1,z1)],{style:`fill:${shade(c,66)}`})}
 // gallery
 box(g,TX-.62,TX+.62,TY-.62,TY+.62,ZT,ZT+.08,'var(--ink2)')}
function lantern(g){const x0=TX-.42,x1=TX+.42,y0=TY-.42,y1=TY+.42;
 // lamp
 if(S.lamp>0){const p=lampPos();el('circle',{cx:p[0],cy:p[1],r:26*S.lamp,fill:'url(#gSun)',opacity:.9},g)}
 // lens
 if(S.lens){
  const n=5,gap=.04+.12*S.rings,hh=(ZL1-ZL0-.12)/n-gap;
  if(S.rings<.02){poly(g,[P(x0+.1,y1-.1,ZL0+.05),P(x1-.1,y1-.1,ZL0+.05),P(x1-.1,y1-.1,ZL1-.05),P(x0+.1,y1-.1,ZL1-.05)],{style:'fill:var(--glass)',class:'lens'});poly(g,[P(x1-.1,y0+.1,ZL0+.05),P(x1-.1,y1-.1,ZL0+.05),P(x1-.1,y1-.1,ZL1-.05),P(x1-.1,y0+.1,ZL1-.05)],{style:`fill:${shade('var(--glass)',70)}`,class:'lens'})}
  else for(let i=0;i<n;i++){const z0=ZL0+.06+i*(hh+gap),z1=z0+hh;
   poly(g,[P(x0+.1,y1-.1,z0),P(x1-.1,y1-.1,z0),P(x1-.1,y1-.1,z1),P(x0+.1,y1-.1,z1)],{style:'fill:var(--glass)',class:'lens'});
   poly(g,[P(x1-.1,y0+.1,z0),P(x1-.1,y1-.1,z0),P(x1-.1,y1-.1,z1),P(x1-.1,y0+.1,z1)],{style:`fill:${shade('var(--glass)',70)}`,class:'lens'})}}
 // glass room frame
 const f=(a,b)=>el('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:'var(--ink2)','stroke-width':1.6,'stroke-linecap':'round'},g);
 [[x0,y1],[x1,y1],[x1,y0]].forEach(([x,y])=>f(P(x,y,ZL0),P(x,y,ZL1)));
 f(P(x0,y1,ZL1),P(x1,y1,ZL1));f(P(x1,y1,ZL1),P(x1,y0,ZL1));
 // roof
 poly(g,[P(x0-.1,y1+.1,ZL1),P(x1+.1,y1+.1,ZL1),P(TX+.1,TY,ZL1+.55)],{style:'fill:var(--roof)'});
 poly(g,[P(x1+.1,y1+.1,ZL1),P(x1+.1,y0-.1,ZL1),P(TX+.1,TY,ZL1+.55)],{style:`fill:${shade('var(--roof)',70)}`})}
function beamPoly(g,phi,front){const A=.11,R=S.R,zb=ZBEAM,a0=phi-A,a1=phi+A;
 const q=(a,r,z)=>P(TX+Math.cos(a)*r,TY+Math.sin(a)*r,z);
 poly(g,[q(phi,.3,zb),q(a0,R,-.5),q(a1,R,-.5)],{class:'beam'});
 // patch of light on the sea at the far end
 const e=P(TX+Math.cos(phi)*R,TY+Math.sin(phi)*R,-.6);el('ellipse',{cx:e[0],cy:e[1],rx:14,ry:6,class:'seaglow'},g)}
function ship(g){const p=P(SX,SY,-.6);const bob=RM||animating?0:1.2*Math.sin(performance.now()/800);
 const lit=beamHits();
 const q=(dx,dy,dz)=>P(SX+dx,SY+dy,-.6+dz+bob/28);
 poly(g,[q(-.6,-.25,.05),q(.6,-.25,.05),q(.8,0,.35),q(-.8,0,.35)].reverse(),{style:'fill:var(--hull)'});
 box(g,SX-.55,SX+.55,SY-.2,SY+.2,-.6+bob/28,-.6+.35+bob/28,'var(--hull)');
 box(g,SX-.1,SX+.3,SY-.15,SY+.15,-.25+bob/28,.3+bob/28,'var(--cab)');
 if(lit>0){const c=q(0,0,.4);el('circle',{cx:c[0],cy:c[1],r:20,fill:'url(#gSun)',opacity:lit,class:'shipglow'},g)}}
function angd(a,b){let d=(a-b)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return Math.abs(d)}
function beamHits(){if(!S.lens||!S.beams||S.R<SHIPD-.2)return 0;let m=9;for(let b=0;b<S.beams;b++)m=Math.min(m,angd(S.phi+b*Math.PI,SHIPA));return m<.16?1-m/.16:0}
function drawScene(){gW.innerHTML='';const g=gW;
 // sea waves
 for(let i=0;i<4;i++){const a=P(5.4+i*1.2,.4+((i*5)%3)*.8,-.6),t=performance.now()/900;el('path',{d:`M${a[0]-9},${a[1]} q4.5,-3 9,0 t9,0`,class:'wave',transform:`translate(${RM?0:Math.sin(t+i)*2.5},0)`},g)}
 const away=[];const beams=[];if(S.lens&&S.beams)for(let b=0;b<S.beams;b++){const ph=S.phi+b*Math.PI;(Math.cos(ph)+Math.sin(ph)<0?away:beams).push(ph)}
 away.forEach(p=>beamPoly(g,p));
 tower(g);
 ship(g);
 lantern(g);
 beams.forEach(p=>beamPoly(g,p));
 if(S.rays>0){for(let i=0;i<14;i++){const a=i/14*Math.PI*2+.2,r0=.5,r1=.5+2.6*S.rays;el('line',{x1:P(TX+Math.cos(a)*r0,TY+Math.sin(a)*r0,ZBEAM+Math.sin(a*2)*.5)[0],y1:P(TX+Math.cos(a)*r0,TY+Math.sin(a)*r0,ZBEAM+Math.sin(a*2)*.5)[1],x2:P(TX+Math.cos(a)*r1,TY+Math.sin(a)*r1,ZBEAM+Math.sin(a*2)*.5+Math.cos(a)*.6*S.rays)[0],y2:P(TX+Math.cos(a)*r1,TY+Math.sin(a)*r1,ZBEAM+Math.sin(a*2)*.5+Math.cos(a)*.6*S.rays)[1],class:'ray',opacity:.85-.5*S.rays},g)}}}
function shipPos(){return lampPos()}

/* ---------- callouts ---------- */
let FS=14,BR=12.5;
function calcScale(){const ls=matchMedia('(orientation:landscape) and (min-width:560px)').matches;let vb='0 0 400 480';
 const pn=$('#panel');
 if(ls){const r=stage.getBoundingClientRect(),W=r.width,H=r.height,pw=pn.getBoundingClientRect().width+24,F=Math.max(240,W-pw),kk=Math.min(F/400,H/480);
  vb=(200-F/(2*kk)).toFixed(2)+' '+(240-H/(2*kk)).toFixed(2)+' '+(W/kk).toFixed(2)+' '+(H/kk).toFixed(2)}
 scene.setAttribute('viewBox',vb);
 const m=scene.getScreenCTM();const k=m&&m.a>0?m.a:1;FS=Math.max(9,Math.round(14.6/k*10)/10);BR=Math.max(12.5,Math.round(FS*.62*10)/10);scene.style.setProperty('--fs',FS+'px')}
const STOPS={
 1:{b:P(5.6,-.2,6.2),lead:P(2.7,1.2,6.0),word:'spread',side:'r'},
 2:{b:P(3.6,-1.4,7.0),lead:P(2.2,1.0,6.0),word:'lens',side:'r'},
 3:{b:P(-.2,.4,6.2),lead:P(1.9,1.7,5.8),word:'rings',side:'l'},
 4:{b:P(6.0,-.3,4.6),lead:P(4.2,1.4,4.6),word:'turn',side:'r'},
 5:{b:P(9.9,.4,3.2),lead:P(8.2,2.2,.3),word:'reach',side:'b'},
 6:{b:P(.3,3.3,4.6),lead:P(1.9,2.0,5.8),word:'code',side:'r'}
};
function drawStopMark(g,k,withLabel,pop){const s=STOPS[k];
 el('line',{x1:s.b[0],y1:s.b[1],x2:s.lead[0],y2:s.lead[1],class:'lead'},g);
 el('circle',{cx:s.lead[0],cy:s.lead[1],r:2.6,class:'leaddot'},g);
 const bg=el('g',{class:'badgeg'+(pop?' pop-in':'')},g);
 if(pop)el('circle',{cx:s.b[0],cy:s.b[1],r:BR+.5,class:'halo'},bg);
 el('circle',{cx:s.b[0],cy:s.b[1],r:BR,class:'badge'},bg);
 const t=el('text',{x:s.b[0],y:s.b[1]+FS*.35,class:'bnum'},bg);t.textContent=k;
 if(pop)bg.classList.add('cue');
 if(!withLabel)return;
 let x=s.b[0],y=s.b[1]+FS*.35,an='middle';
 if(s.side==='l'){x-=BR+6;an='end'}else if(s.side==='r'){x+=BR+6;an='start'}else if(s.side==='t'){y=s.b[1]-BR-7}else{y=s.b[1]+BR+FS*.85}
 const lt=el('text',{x,y,class:'lab','text-anchor':an},g);lt.textContent=s.word}
function renderBadges(popCue){gB.innerHTML='';
 for(let k=1;k<=done;k++)drawStopMark(gB,k,true,false);
 if(cueN)drawStopMark(gB,cueN,false,popCue!==false);
 if(cueBoost){const p=shipPos(),c=el('g',{class:'cue'},gB);el('circle',{cx:p[0],cy:p[1],r:34,class:'halo'},c)}}

/* ---------- ambient life ---------- */
let fr=0;(function loop(){requestAnimationFrame(loop);if(document.hidden)return;
 const t=performance.now()/1000;
 cloudEls.forEach((c,i)=>{if(!RM)c.setAttribute('transform',`translate(${c._x+Math.sin(t*.14+i*2.1)*7} ${c._y}) scale(${c._s})`)});
 if(!animating&&!RM&&(++fr%3===0))drawScene()})();

/* ---------- panel engine ---------- */
let step=0,epoch=0,tapBusy=false;
const capEl=$('#cap'),coachEl=$('#coach'),hintEl=$('#hint'),nextBtn=$('#next'),backBtn=$('#back'),resetBtn=$('#reset');
function setCap(s){capEl.innerHTML='';s.split(' ').forEach((w,i)=>{const sp=document.createElement('span');sp.style.setProperty('--i',i);sp.textContent=w+'\u00a0';capEl.appendChild(sp)})}
function coach(s){coachEl.textContent=s||'';coachEl.classList.toggle('show',!!s)}
function hint(s){hintEl.textContent=s||'';hintEl.classList.toggle('show',!!s)}
let curHit=null,hintTimer=0;
function armHint(e,s){clearTimeout(hintTimer);hintTimer=setTimeout(()=>{if(e===epoch&&!tapBusy&&!nextBtn.onclick)hint(s)},6000)}
scene.addEventListener('pointerdown',ev=>{const c=cards[step];if(!c||!c.guess||tapBusy||!hitBtn.onclick)return;hint(c.guess)});
stage.addEventListener('pointerdown',ev=>{});

function placeHit(){if(!curHit){hitBtn.style.display='none';return}
 const m=scene.getScreenCTM();if(!m)return;const p=new DOMPoint(curHit[0],curHit[1]).matrixTransform(m);const r=stage.getBoundingClientRect();
 hitBtn.style.display='block';hitBtn.style.left=(p.x-r.left-28)+'px';hitBtn.style.top=(p.y-r.top-28)+'px'}
function setHit(pt,label){curHit=pt;hitBtn.setAttribute('aria-label',label||'Marked spot');placeHit()}
function showNext(label,fn,doneFlag){coach(cards[step].analogy||'');nextBtn.hidden=false;nextBtn.classList.remove('pop','done');void nextBtn.offsetWidth;nextBtn.classList.add('pop');if(doneFlag)nextBtn.classList.add('done');nextBtn.querySelector('.lbl').textContent=label;nextBtn.onclick=()=>{nextBtn.onclick=null;fn()};hintEl.classList.remove('show')}
function hideNext(){nextBtn.hidden=true;nextBtn.onclick=null}
const rail=$('#rail');
function railDraw(){const pb=$('#prog');pb.style.width=(step/(cards.length-1)*100)+'%';pb.setAttribute('aria-valuenow',step+1);pb.setAttribute('aria-valuemax',cards.length);rail.innerHTML='';for(let i=0;i<cards.length;i++){const d=document.createElement('i');d.className=i<step?'on':i===step?'now':'';rail.appendChild(d)}}
const go=(fn)=>{if(tapBusy)return;tapBusy=true;hitBtn.style.display='none';curHit=null;hint('');cueN=0;cueBoost=false;renderBadges();animating=true;return fn()};
const fin=(e,label,n)=>{animating=false;done=Math.max(done,n);renderBadges(false);if(e!==epoch)return;showNext(label,()=>enter(n+1))};

const LAMPHIT=()=>lampPos();
const cards=[
{cap:'A lighthouse lamp is small, yet ships see it from twenty miles out. How?',guess:'Tap the lamp.',analogy:'A lamp, a ring of glass and a slow turn.',
 build(e){armHint(e,cards[0].guess);setHit(LAMPHIT(),'Marked spot');
  hitBtn.onclick=async()=>{await go(async()=>{await tween(1100,k=>{S.lamp=k;drawScene()},ease.io);fin(e,'Next',0)})}}},
{cap:'Why isn\u2019t a bare lamp enough?',guess:'Tap \u2460',analogy:'Its light flies off in every direction. Most of it never touches the sea.',
 build(e){armHint(e,cards[1].guess);setHit(STOPS[1].b,'Marked spot');
  hitBtn.onclick=async()=>{await go(async()=>{done=1;await tween(1400,k=>{S.rays=k;drawScene()},ease.out);fin(e,'Next',1)})}}},
{cap:'How do we gather it into one push of light?',guess:'Tap \u2461',analogy:'Glass bends light. A thick lens turns all that scattered glow into one beam.',
 build(e){armHint(e,cards[2].guess);setHit(STOPS[2].b,'Marked spot');
  hitBtn.onclick=async()=>{await go(async()=>{S.lens=1;await tween(1200,k=>{S.rays=1-k;drawScene()},ease.io);S.rays=0;drawScene();fin(e,'Next',2)})}}},
{cap:'A solid glass lens would weigh tons. What is the trick?',guess:'Tap \u2462',analogy:'Slice the glass into thin rings. Each ring still bends light the same way.',
 build(e){armHint(e,cards[3].guess);setHit(STOPS[3].b,'Marked spot');
  hitBtn.onclick=async()=>{await go(async()=>{await tween(1800,k=>{S.rings=k;drawScene()},ease.io);S.rings=1;fin(e,'Next',3)})}}},
{cap:'One beam lights one direction. How does it reach all around?',guess:'Tap \u2463',analogy:'The lens turns slowly, so the beam sweeps the whole sea.',
 build(e){armHint(e,cards[4].guess);setHit(STOPS[4].b,'Marked spot');
  hitBtn.onclick=async()=>{await go(async()=>{const p0=S.phi;await tween(3200,k=>{S.phi=p0+k*Math.PI*2;drawScene()},ease.io);S.phi=p0;drawScene();fin(e,'Next',4)})}}},
{cap:'How does the light get so far?',guess:'Tap \u2464',analogy:'A tight beam keeps its strength. The ship far out sees the flash.',
 build(e){armHint(e,cards[5].guess);setHit(STOPS[5].b,'Marked spot');
  hitBtn.onclick=async()=>{await go(async()=>{const r0=S.R,p0=S.phi;await tween(900,k=>{S.R=r0+(9.4-r0)*k;drawScene()},ease.io);S.R=9.4;await tween(2600,k=>{S.phi=p0-.5+k*.5+0;drawScene()},ease.out);S.phi=SHIPA;drawScene();fin(e,'Next',5)})}}},
{cap:'How does a ship know which lighthouse it is?',guess:'Tap \u2465',analogy:'Each lighthouse flashes in its own pattern. Two beams means two flashes a turn.',
 build(e){armHint(e,cards[6].guess);setHit(STOPS[6].b,'Marked spot');
  hitBtn.onclick=async()=>{await go(async()=>{S.beams=2;const p0=S.phi;await tween(3600,k=>{S.phi=p0+k*Math.PI*2;drawScene()},ease.io);S.phi=SHIPA;drawScene();fin(e,'Next',6)})}}},
{cap:'Which change makes the beam reach farther?',guess:'',analogy:'Squeezed into a thin line, light goes farther.',picks:true,
 build(e){slot.classList.add('pk');document.querySelector('#panel').classList.add('pk');const box=$('#picks');box.innerHTML='';
  const opts=[['Dim','Less light, shorter reach.','Dimmer lamp'],['Tight','','Tighter beam'],['Wide','Wide thins the light out.','Wider beam']];
  for(let i=opts.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[opts[i],opts[j]]=[opts[j],opts[i]]}
  opts.forEach(([w,why,al])=>{const b=document.createElement('button');b.type='button';b.className='pick';b.textContent=w;b.setAttribute('aria-label',al);
   b.onclick=async()=>{if(tapBusy||e!==epoch)return;
    if(why){b.classList.add('no');coach(why);return}
    tapBusy=true;b.classList.add('ok');[...box.children].forEach(x=>{if(x!==b)x.style.visibility='hidden'});
    await tween(1300,k=>{S.R=5.5+(9.4-5.5)*k;drawScene()},ease.io);S.R=9.4;drawScene();
    if(e!==epoch)return;showNext('Next',()=>enter(8))};
   box.appendChild(b)})}},
{cap:'A turning lens, a lamp and a ship that can find its way home.',guess:'',analogy:'Thin rings of glass turn a small lamp into a light you can see for miles.',finale:true,
 build(e){showNext('I get it! \u2192',async()=>{nextBtn.hidden=true;
   await tween(900,k=>{drawScene()});
   if(e!==epoch)return;nextBtn.hidden=false;nextBtn.querySelector('.lbl').textContent='Play again';nextBtn.onclick=()=>{nextBtn.onclick=null;enter(0)}},true)}}
];
function setState(n){
 S.phi=SHIPA;S.R=n>=6?9.4:5.5;if(n>=5)S.R=9.4;
 S.lamp=n>=1?1:0;S.rays=n===2?1:0;S.lens=n>=3?1:0;S.rings=n>=4?1:0;S.beams=n>=7?2:1;if(n===7)S.R=5.5;
 if(n===3){S.lens=1;S.rings=0}
 if(n===2){S.lens=0}}
function enter(n){clearTimeout(hintTimer);epoch++;const e=epoch;step=n;tapBusy=false;animating=false;hideNext();hint('');coach('');curHit=null;hitBtn.style.display='none';hitBtn.onclick=null;
 backBtn.classList.toggle('notready',n===0);backBtn.inert=n===0;railDraw();
 done=n===0?0:n>=7?6:n-1;if(n!==7){slot.classList.remove('pk');document.querySelector('#panel').classList.remove('pk');$('#picks').innerHTML=''};cueN=(n>=1&&n<=6)?n:0;cueBoost=n===0;
 setState(n);drawScene();renderBadges(true);
 resetBtn.style.display=cards[n].finale?'none':'';
 setCap(cards[n].cap);cards[n].build(e);
 requestAnimationFrame(()=>{const o=FS;calcScale();if(o!==FS){renderBadges(false)}placeHit()});setTimeout(placeHit,250);
 $('#app').classList.add('lead');setTimeout(()=>{if(epoch===e)$('#app').classList.remove('lead')},1500)}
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
 /* r15: the picks card needs its answer row too, so reserve the slot for it and the stage never resizes on that card */
 const pc=cards.find(d=>d.picks),pnl=document.querySelector('#panel'),pbox=$('#picks'),wasPk=slot.classList.contains('pk'),keep=[...pbox.childNodes];
 if(pc){slot.classList.add('pk');pnl.classList.add('pk');
  pbox.replaceChildren(...['Dim','Tight','Wide'].map(w=>{const b=document.createElement('button');b.type='button';b.className='pick';b.textContent=w;return b}));
  coachEl.textContent=pc.analogy||'';hintEl.textContent='';h=Math.max(h,slot.offsetHeight);
  pbox.replaceChildren(...keep);if(!wasPk){slot.classList.remove('pk');pnl.classList.remove('pk')}}
 slot.style.height=h+'px';
 capEl.style.minHeight='';cards.forEach(d=>{setCap(d.cap);ch=Math.max(ch,capEl.offsetHeight)});capEl.style.minHeight=ch+'px';
 coachEl.textContent=sC;hintEl.textContent=sH;capEl.innerHTML=sCap}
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

(()=>{const KEY='learning-playground-theme-v2',root=document.documentElement,b=document.getElementById('theme-btn'),ab=document.getElementById('about-btn'),mt=document.querySelector('meta[name=theme-color]');
 const cur=()=>root.dataset.theme==='dark'?'dark':'light';
 const paint=()=>{const d=cur()==='dark';b.textContent=d?'\u2600':'\u263e';b.setAttribute('aria-label','Color mode: '+(d?'Dark':'Light')+'. Switch to '+(d?'Light':'Dark'));b.title='Change color mode';root.style.colorScheme=d?'dark':'light';if(mt)mt.setAttribute('content',d?'#0E1A33':'#EAF4F9')};
 b.addEventListener('click',()=>{const n=cur()==='dark'?'light':'dark';root.dataset.theme=n;try{localStorage.setItem(KEY,n)}catch(e){}paint()});
 paint();
 window.__theme={get mode(){return cur()}}})();
