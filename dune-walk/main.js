'use strict';
const $=s=>document.querySelector(s),NS='http://www.w3.org/2000/svg';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
function el(tag,at,parent){const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);if(parent)parent.appendChild(e);return e}
const ease={out:k=>1-Math.pow(1-k,3),io:k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2};
function tween(ms,fn,ez=ease.out){return new Promise(res=>{if(RM){fn(1);return res()}const t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/ms);fn(ez(k));k<1?requestAnimationFrame(f):res()})(t0)})}
const scene=$('#scene'),stage=$('#stage'),gS=$('#gStatic'),gW=$('#gWater'),gB=$('#gBadges'),hitBtn=$('#hit');

/* ---------- isometric projection ---------- */
const SC=28,OX=108,OY=262,CK=.866;
const P=(x,y,z)=>[OX+(x-y)*CK*SC,OY+(x+y)*.5*SC-z*SC];
const pts=a=>a.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
function poly(g,a,at){return el('polygon',{points:pts(a),...at},g)}
function shade(c,k){return `color-mix(in srgb,${c} ${k}%,#000)`}
function box(g,x0,x1,y0,y1,z0,z1,c,extra){const e=extra||{};
 poly(g,[P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1)],{style:`fill:${c}`,...e});
 poly(g,[P(x0,y1,z0),P(x1,y1,z0),P(x1,y1,z1),P(x0,y1,z1)],{style:`fill:${shade(c,82)}`,...e});
 poly(g,[P(x1,y0,z0),P(x1,y1,z0),P(x1,y1,z1),P(x1,y0,z1)],{style:`fill:${shade(c,64)}`,...e})}

const X0=-.5,X1=10,YF=3.5,H=2.6,LW=4.2,LS=1.6,XC0=4.6,POSTX=7.2;
let cloudEls=[];
(()=>{const g=gS;
 for(let i=0;i<22;i++){const x=(i*97%380)+8,y=(i*53%190)+12;el('circle',{cx:x,cy:y,r:i%3?.9:1.4,fill:'#fff',opacity:.5+.4*((i*7)%5)/5,class:'star'},g)}
 el('circle',{cx:338,cy:62,r:30,fill:'url(#gSun)'},g);el('circle',{cx:338,cy:62,r:10,fill:'#FFF1CF'},g);
 const mk=(x,y,s)=>{const c=el('g',{class:'cl'},g);c._x=x;c._y=y;c._s=s;el('ellipse',{cx:0,cy:0,rx:24,ry:8.5},c);el('ellipse',{cx:13,cy:-5.5,rx:15,ry:7.5},c);el('ellipse',{cx:-14,cy:-4,rx:14,ry:6.5},c);c.setAttribute('transform',`translate(${x} ${y}) scale(${s})`);cloudEls.push(c)};
 mk(250,120,.8);mk(60,150,.6)})();
let done=0,cueN=0,cueBoost=false,animating=false;
const S={d:0,f:0,wind:0,gm:0,gv:0,crest:0,slide:0,ghost:0};
const ss=k=>k*k*(3-2*k);
function pu(x,d){const xc=XC0+d,a=xc-LW;if(x<=a)return 0;if(x<xc)return H*ss((x-a)/LW);if(x<xc+LS)return H*(1-(x-xc)/LS);return 0}
function prof(x,d){d=d===undefined?S.d:d;const a=pu(x,d);if(S.f<=0)return a;const b=pu(X0+X1-x,d);return a*(1-S.f)+b*S.f}
function crestX(){return XC0+S.d}
function lampPos(){return P(XC0,1.7,H+.1)}
function dune(g){const N=42,dx=(X1-X0)/N;const xs=[];for(let i=0;i<=N;i++)xs.push(X0+i*dx);
 box(g,X0,X1,0,YF,-1.6,0,'var(--sand)');
 // post, buried when the dune walks over it
 box(g,POSTX-.18,POSTX+.18,2.7,3.1,0,1.3,'var(--post)');
 for(let i=0;i<N;i++){const a=xs[i],b=xs[i+1],za=prof(a),zb=prof(b),s=(zb-za)/dx;
  const sh=Math.max(60,Math.min(100,93+s*13));
  poly(g,[P(a,0,za),P(b,0,zb),P(b,YF,zb),P(a,YF,za)],{style:`fill:${shade('var(--sand)',sh)}`})}
 // front face
 const fr=[P(X0,YF,0)];xs.forEach(x=>fr.push(P(x,YF,prof(x))));fr.push(P(X1,YF,0));
 poly(g,fr,{style:`fill:${shade('var(--sand)',80)}`});
 // ripples on the gentle side
 for(let k=0;k<3;k++){const y=.6+k*1.1;let d='';for(let i=0;i<=N;i++){const x=xs[i];const p=P(x,y,prof(x)+.02);d+=(i?'L':'M')+p[0].toFixed(1)+','+p[1].toFixed(1)}el('path',{d,class:'ripple'},g)}
 // ghost outline of where the dune stood
 if(S.ghost>0){let d='';const f0=S.f;S.f=0;for(let i=0;i<=N;i++){const x=xs[i];const p=P(x,YF,prof(x,0)+.01);d+=(i?'L':'M')+p[0].toFixed(1)+','+p[1].toFixed(1)}S.f=f0;el('path',{d,class:'ghost',opacity:S.ghost},g)}
 // crest line
 if(S.crest>0){const cx=S.f>.5?X0+X1-crestX():crestX();const a=P(cx,0,H+.02),b=P(cx,YF,H+.02);el('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],class:'crestline',opacity:S.crest},g)}
 // flowing grains
 const t=performance.now()/1000;
 if(S.gm>0&&S.gv>0){const n=S.gm===1?3:9;for(let i=0;i<n;i++){const y=.5+((i*37)%10)/10*2.5;let fr=(RM?i/n:(t*.35+i/n)%1);
   let x,z;if(S.gm===1){x=-.3+fr*2.6;z=prof(x)+.1+Math.abs(Math.sin(fr*Math.PI*3))*.55}
   else{const xc=crestX(),a=xc-LW;x=a+fr*(LW+LS);z=prof(x)+(x<xc?.08+Math.abs(Math.sin(fr*Math.PI*9))*.4:.06)}
   if(S.f>0)continue;
   const p=P(x,y,z);el('circle',{cx:p[0],cy:p[1],r:2.2,class:'grain',opacity:S.gv},g)}}
 // sliding sand on the steep side
 if(S.slide>0&&S.f<.5){const xc=crestX();for(let i=0;i<8;i++){const y=.35+i*.4;const fr=(RM?(i%4)/4:(t*.7+i*.31)%1);const x=xc+fr*LS*.95,z=prof(x)+.06;const p=P(x,y,z),p2=P(x+.18,y,Math.max(0,z-.28));el('line',{x1:p[0],y1:p[1],x2:p2[0],y2:p2[1],class:'slideln',opacity:S.slide},g)}}
}
function windArrows(g,dir,op){if(op<=0)return;const t=performance.now()/1000;
 for(let k=0;k<3;k++){const z=1.4+k*1.0+(k===1?.5:0),y=.9+k*.9;let xa=dir>0?-.4:X1-.1,xb=dir>0?3.4:X1-3.9;
  const a=P(xa,y,z+.9),b=P(xb,y,z+.9);
  el('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],class:'windln',opacity:op,style:`stroke-dashoffset:${RM?0:(-t*46*dir).toFixed(1)}`},g);
  const h=P(xb+.05*dir,y,z+.9),h1=P(xb-.35*dir,y-.25,z+.9),h2=P(xb-.35*dir,y+.25,z+.9);
  poly(g,[h,h1,h2],{class:'windhead',opacity:op})}}
function drawScene(){gW.innerHTML='';const g=gW;
 dune(g);
 windArrows(g,1,S.wind*(1-S.f));windArrows(g,-1,S.wind*S.f)}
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
 1:{b:P(-.4,1.0,4.3),lead:P(1.4,1.7,2.3),word:'wind',side:'r'},
 2:{b:P(2.0,-.4,4.0),lead:P(2.8,2.2,1.7),word:'climb',side:'r'},
 3:{b:P(4.6,-.5,4.4),lead:P(4.6,1.7,H+.05),word:'crest',side:'r'},
 4:{b:P(7.4,-.5,3.2),lead:P(5.4,1.7,1.35),word:'slip',side:'r'},
 5:{b:P(9.6,2.0,1.6),lead:P(7.2,3.0,1.3),word:'walk',side:'r'},
 6:{b:P(1.2,4.3,0),lead:P(1.4,2.2,1.2),word:'turn',side:'r'}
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
const A=(e,label,n,fn)=>async()=>{await go(async()=>{await fn();fin(e,'Next',n)})};
const cards=[
{cap:'A dune is a heap of sand, yet it moves. How?',guess:'Tap the dune.',analogy:'Wind pushes grains, and a hill is only grains.',
 build(e){armHint(e,cards[0].guess);setHit(LAMPHIT(),'Marked spot');
  hitBtn.onclick=A(e,'Next',0,()=>tween(1100,k=>{S.wind=k;drawScene()},ease.io))}},
{cap:'What can wind do to one grain of sand?',guess:'Tap \u2460',analogy:'Wind lifts a grain, and it hops along the ground.',
 build(e){armHint(e,cards[1].guess);setHit(STOPS[1].b,'Marked spot');
  hitBtn.onclick=A(e,'Next',1,async()=>{S.gm=1;await tween(1400,k=>{S.gv=k;drawScene()},ease.out);await sleep(RM?0:1400)})}},
{cap:'Why do grains climb the gentle side?',guess:'Tap \u2461',analogy:'Wind pushes grains up the slope that faces it.',
 build(e){armHint(e,cards[2].guess);setHit(STOPS[2].b,'Marked spot');
  hitBtn.onclick=A(e,'Next',2,async()=>{S.gm=2;S.gv=1;drawScene();await sleep(RM?0:2600)})}},
{cap:'What happens at the very top?',guess:'Tap \u2462',analogy:'At the top the wind lets go, and grains pile up.',
 build(e){armHint(e,cards[3].guess);setHit(STOPS[3].b,'Marked spot');
  hitBtn.onclick=A(e,'Next',3,async()=>{await tween(1200,k=>{S.crest=k;drawScene()},ease.out);await sleep(RM?0:1000)})}},
{cap:'Why is the far side so steep?',guess:'Tap \u2463',analogy:'The pile gets too steep and slides down.',
 build(e){armHint(e,cards[4].guess);setHit(STOPS[4].b,'Marked spot');
  hitBtn.onclick=A(e,'Next',4,async()=>{await tween(900,k=>{S.slide=k;drawScene()},ease.out);await sleep(RM?0:2600)})}},
{cap:'So how does the whole dune move?',guess:'Tap \u2464',analogy:'Grains leave one side and land on the other, so the dune creeps downwind.',
 build(e){armHint(e,cards[5].guess);setHit(STOPS[5].b,'Marked spot');
  hitBtn.onclick=A(e,'Next',5,async()=>{S.ghost=1;await tween(3400,k=>{S.d=2.2*k;drawScene()},ease.io);S.d=2.2;drawScene()})}},
{cap:'What if the wind turns around?',guess:'Tap \u2465',analogy:'The steep side always faces away from the wind.',
 build(e){armHint(e,cards[6].guess);setHit(STOPS[6].b,'Marked spot');
  hitBtn.onclick=A(e,'Next',6,async()=>{await tween(2600,k=>{S.f=k;drawScene()},ease.io);S.f=1;drawScene()})}},
{cap:'Which way will the dune walk?',guess:'',analogy:'Grains always land downwind, so the dune does too.',picks:true,
 build(e){slot.classList.add('pk');document.querySelector('#panel').classList.add('pk');const box=$('#picks');box.innerHTML='';
  const opts=[['Upwind','Grains travel with the wind.','Upwind'],['Downwind','','Downwind'],['Stay','Grains land on the far side.','It stays put']];
  for(let i=opts.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[opts[i],opts[j]]=[opts[j],opts[i]]}
  opts.forEach(([w,why,al])=>{const b=document.createElement('button');b.type='button';b.className='pick';b.textContent=w;b.setAttribute('aria-label',al);
   b.onclick=async()=>{if(tapBusy||e!==epoch)return;
    if(why){b.classList.add('no');coach(why);return}
    tapBusy=true;b.classList.add('ok');[...box.children].forEach(x=>{if(x!==b)x.style.visibility='hidden'});
    S.ghost=1;await tween(2200,k=>{S.d=2.2*k;drawScene()},ease.io);S.d=2.2;drawScene();
    if(e!==epoch)return;showNext('Next',()=>enter(8))};
   box.appendChild(b)})}},
{cap:'Wind, a gentle slope and a steep face: a dune that walks.',guess:'',analogy:'Grains climb one side and tumble down the other, so the hill creeps downwind.',finale:true,
 build(e){showNext('I get it! \u2192',async()=>{nextBtn.hidden=true;
   await tween(900,k=>{drawScene()});
   if(e!==epoch)return;nextBtn.hidden=false;nextBtn.querySelector('.lbl').textContent='Play again';nextBtn.onclick=()=>{nextBtn.onclick=null;enter(0)}},true)}}
];
function setState(n){
 S.f=0;
 S.d=(n===6||n===8)?2.2:0;S.ghost=(n===6||n===8)?1:0;
 S.wind=n>=1?1:0;S.gm=n>=3?2:n>=2?2:n===1?1:0;S.gv=n>=1?1:0;
 S.gm=n>=2?2:n===1?1:0;S.gv=n>=1?1:0;
 S.crest=n>=4?1:0;S.slide=n>=5?1:0;
 if(n===7){S.gm=2;S.gv=1;S.crest=1;S.slide=1}}
function enter(n){clearTimeout(hintTimer);epoch++;const e=epoch;step=n;tapBusy=false;animating=false;hideNext();hint('');coach('');curHit=null;hitBtn.style.display='none';hitBtn.onclick=null;
 backBtn.classList.toggle('notready',n===0);backBtn.setAttribute('aria-disabled',n===0?'true':'false');railDraw();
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
 slot.style.height=h+'px';
 capEl.style.minHeight='';cards.forEach(d=>{setCap(d.cap);ch=Math.max(ch,capEl.offsetHeight)});capEl.style.minHeight=(ch+6)+'px';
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

/* theme toggle */
(()=>{const b=$('#theme-btn'),r=document.documentElement;
 const set=d=>{if(d)r.setAttribute('data-theme','dark');else r.removeAttribute('data-theme');b.setAttribute('aria-pressed',d?'true':'false');b.setAttribute('aria-label',d?'Light mode':'Dark mode');try{localStorage.setItem('dune-theme',d?'dark':'light')}catch(e){}
  let t=document.querySelector('meta[name=theme-color]');if(t)t.content=d?'#0E1A33':'#EAF4F9'};
 set(r.getAttribute('data-theme')==='dark');
 b.addEventListener('click',()=>set(r.getAttribute('data-theme')!=='dark'))})();
