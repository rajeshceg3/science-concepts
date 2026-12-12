'use strict';
const $=s=>document.querySelector(s),NS='http://www.w3.org/2000/svg';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
function el(tag,at,parent){const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);if(parent)parent.appendChild(e);return e}
const ease={out:k=>1-Math.pow(1-k,3),io:k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2};
function tween(ms,fn,ez=ease.out){return new Promise(res=>{if(RM){fn(1);return res()}const t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/ms);fn(ez(k));k<1?requestAnimationFrame(f):res()})(t0)})}
const scene=$('#scene'),stage=$('#stage'),gS=$('#gStatic'),gW=$('#gWater'),gB=$('#gBadges'),hitBtn=$('#hit');

/* ---------- isometric projection ---------- */
const SC=28,OX=108,OY=190,CK=.866;
const P=(x,y,z)=>[OX+(x-y)*CK*SC,OY+(x+y)*.5*SC-z*SC];
const pts=a=>a.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
function poly(g,a,at){return el('polygon',{points:pts(a),...at},g)}
function shade(c,k){return `color-mix(in srgb,${c} ${k}%,#000)`}
function box(g,x0,x1,y0,y1,z0,z1,c,extra){const e=extra||{};
 poly(g,[P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1)],{style:`fill:${c}`,...e});
 poly(g,[P(x0,y1,z0),P(x1,y1,z0),P(x1,y1,z1),P(x0,y1,z1)],{style:`fill:${shade(c,82)}`,...e});
 poly(g,[P(x1,y0,z0),P(x1,y1,z0),P(x1,y1,z1),P(x1,y0,z1)],{style:`fill:${shade(c,64)}`,...e})}
const ZB=-1.5,ZL=0,ZU=3,ZUB=1.5,XA=-.5,XB=10.5,YW=3;
const HLOW=.7,HCH=3.5,HUP=3.4;

/* ---------- static world ---------- */
let cloudEls=[];
(()=>{const g=gS;
 el('circle',{cx:350,cy:46,r:42,fill:'url(#gSun)'},g);el('circle',{cx:350,cy:46,r:14,fill:'#FFE9A8'},g);
 const mk=(x,y,s)=>{const c=el('g',{class:'cl'},g);c._x=x;c._y=y;c._s=s;el('ellipse',{cx:0,cy:0,rx:24,ry:8.5},c);el('ellipse',{cx:13,cy:-5.5,rx:15,ry:7.5},c);el('ellipse',{cx:-14,cy:-4,rx:14,ry:6.5},c);c.setAttribute('transform',`translate(${x} ${y}) scale(${s})`);cloudEls.push(c)};
 mk(70,44,1);mk(236,26,.6);mk(30,118,.7);
 // ground slab with channel floor
 box(g,XA,XB,-.5,3.5,-2.6,ZB,'var(--earth)');
 poly(g,[P(XA,0,ZB),P(XB,0,ZB),P(XB,YW,ZB),P(XA,YW,ZB)],{style:'fill:var(--bedc)'});
 // raised bed under the high canal
 box(g,7,XB,0,YW,ZB,ZUB,'var(--bedc)');
 // far walls (y -0.5..0)
 box(g,XA,3,-.5,0,ZB,HLOW,'var(--conc)');
 box(g,3,7,-.5,0,ZB,HCH,'var(--conc)');
 box(g,7,XB,-.5,0,ZB,HUP,'var(--conc)');
 // quay rail on the far walls
 el('polyline',{points:pts([P(3,0,HCH+.02),P(7,0,HCH+.02)]),stroke:'var(--ink2)','stroke-width':2.4,fill:'none','stroke-linecap':'round'},g);
 // bollards
 [[.2,-.25],[2.4,-.25]].forEach(([x,y])=>box(g,x-.12,x+.12,y-.12,y+.12,HLOW,HLOW+.28,'var(--ink2)'));
 // scale people (Isotype row of 3 on the quay)
 [[7.7,-.25],[8.2,-.25],[8.7,-.25]].forEach(([x,y])=>{const a=P(x,y,HUP),pp=el('g',{},g);el('circle',{cx:a[0],cy:a[1]-8.5,r:2.2,fill:'var(--ink2)'},pp);el('rect',{x:a[0]-1.7,y:a[1]-6,width:3.4,height:6.5,rx:1.4,fill:'var(--ink2)'},pp)});
})();

/* ---------- dynamic scene state ---------- */
const S={xs:1.5,zc:0,gl:-1.4,gu:3.5,flow:false,t:0};
let done=0,cueN=0,cueBoost=false,animating=false;
function ship(g,xs,zw){const y0=.95,y1=2.05,hl=1.25;
 const bob=RM||animating?0:.05*Math.sin(performance.now()/700);zw+=bob;
 box(g,xs-hl,xs+hl,y0,y1,zw-.35,zw+.38,'var(--hull)');
 // bow wedge hint
 poly(g,[P(xs-hl,y1,zw+.38),P(xs-hl-.5,y1-.0,zw+.38),P(xs-hl,y1,zw-.05)],{style:`fill:${shade('var(--hull)',82)}`});
 const cs=['var(--c1)','var(--c2)','var(--c3)','var(--c2)','var(--c3)','var(--c1)'];let i=0;
 for(const yy of [1.0,1.5]){for(const xx of [-.85,-.3,.25]){const c=cs[i++];box(g,xs+xx,xs+xx+.5,yy+.02,yy+.46,zw+.38,zw+.82,c)}}
 box(g,xs+.82,xs+1.15,1.05,1.95,zw+.38,zw+1.15,'var(--cab)')}
function ldoor(g,x,top){box(g,x-.15,x+.15,0,YW,ZB,top,'var(--lockdoor)')}
function wfaces(g,x0,x1,z0,z1,right){
 poly(g,[P(x0,YW,z0),P(x1,YW,z0),P(x1,YW,z1),P(x0,YW,z1)],{style:'fill:var(--water)',class:'wf'});
 if(right)poly(g,[P(x1,0,z0),P(x1,YW,z0),P(x1,YW,z1),P(x1,0,z1)],{style:`fill:${shade('var(--water)',80)}`,class:'wf'})}
function wtop(g,x0,x1,z){poly(g,[P(x0,0,z),P(x1,0,z),P(x1,YW,z),P(x0,YW,z)],{style:'fill:var(--water)',class:'wt'})}
function drawScene(){gW.innerHTML='';const g=gW,zw=S.xs<7?S.zc:ZU,xs=S.xs;
 wtop(g,XA,3,ZL);
 if(xs<2.3)ship(g,xs,zw);
 wfaces(g,XA,3,ZB,ZL,false);
 ldoor(g,3,S.gl);
 wtop(g,3,7,S.zc);
 if(xs>=2.3&&xs<6)ship(g,xs,zw);
 wfaces(g,3,7,ZB,S.zc,false);
 ldoor(g,7,S.gu);
 wtop(g,7,XB,ZU);
 if(xs>=6)ship(g,xs,zw);
 wfaces(g,7,XB,ZUB,ZU,true);
 // valve opening on the high lock door (high-canal side)
 poly(g,[P(7.16,1.1,1.85),P(7.16,1.9,1.85),P(7.16,1.9,2.4),P(7.16,1.1,2.4)],{class:'vlv'});
 if(S.flow){const a=P(7.3,1.5,2.15),b=P(6.7,1.5,S.zc+.05),m=[(a[0]+b[0])/2+8,Math.min(a[1],b[1])+14];el('path',{d:`M${a[0]},${a[1]} Q${m[0]},${m[1]} ${b[0]},${b[1]}`,class:'flowl'},g)}
 if(done>=1){const a=P(0,1.5,ZU),b=P(3,1.5,ZU);el('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],class:'ghostl'},g);
  const c=P(.3,1.5,ZL),d=P(.3,1.5,ZU-.15);el('line',{x1:c[0],y1:c[1]-2,x2:d[0],y2:d[1]+5,class:'stepar'},g);el('polygon',{points:`${d[0]-5},${d[1]+8} ${d[0]+5},${d[1]+8} ${d[0]},${d[1]-2}`,fill:'var(--gold)'},g)}
 if(done>=4){const a=P(3.15,YW,ZU),b=P(XB,YW,ZU);el('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],class:'lvl'},g)}}
function shipPos(){return P(S.xs,1.5,(S.xs<7?S.zc:ZU)+.9)}

/* ---------- callouts ---------- */
let FS=14,BR=12.5;
function calcScale(){const ls=matchMedia('(orientation:landscape) and (min-width:560px)').matches;let vb='0 0 400 480';
 const pn=$('#panel');
 if(ls){const r=stage.getBoundingClientRect(),W=r.width,H=r.height,pw=pn.getBoundingClientRect().width+24,F=Math.max(240,W-pw),kk=Math.min(F/400,H/480);
  vb=(200-F/(2*kk)).toFixed(2)+' '+(240-H/(2*kk)).toFixed(2)+' '+(W/kk).toFixed(2)+' '+(H/kk).toFixed(2)}
 scene.setAttribute('viewBox',vb);
 const m=scene.getScreenCTM();const k=m&&m.a>0?m.a:1;FS=Math.max(9,Math.round(14.6/k*10)/10);BR=Math.max(12.5,Math.round(FS*.62*10)/10);scene.style.setProperty('--fs',FS+'px')}
const STOPS={
 1:{b:P(1.0,1.5,4.3),lead:P(1.0,1.5,3.1),word:'climb',side:'l'},
 2:{b:P(3,1.5,5.3),lead:P(3,1.5,3.55),word:'seal',side:'t'},
 3:{b:P(8.9,3.1,-.6),lead:P(7.2,1.5,2.15),word:'valve',side:'r'},
 4:{b:P(4.6,0,5.4),lead:P(4.6,.3,3.05),word:'level',side:'t'},
 5:{b:P(7.4,1.5,5.3),lead:P(7.4,1.5,3.55),word:'open',side:'t'},
 6:{b:P(9.6,1.5,5.6),lead:P(9.6,1.5,4.1),word:'out',side:'r'}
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
let step=0,epoch=0,tapLock=false;
const capEl=$('#cap'),coachEl=$('#coach'),hintEl=$('#hint'),nextBtn=$('#next'),backBtn=$('#back'),resetBtn=$('#reset');
function setCap(s){capEl.innerHTML='';s.split(' ').forEach((w,i)=>{const sp=document.createElement('span');sp.style.setProperty('--i',i);sp.textContent=w+'\u00a0';capEl.appendChild(sp)})}
function coach(s){coachEl.textContent=s||'';coachEl.classList.toggle('show',!!s)}
function hint(s){hintEl.textContent=s||'';hintEl.classList.toggle('show',!!s)}
let curHit=null;
function placeHit(){if(!curHit){hitBtn.style.display='none';return}
 const m=scene.getScreenCTM();if(!m)return;const p=new DOMPoint(curHit[0],curHit[1]).matrixTransform(m);const r=stage.getBoundingClientRect();
 hitBtn.style.display='block';hitBtn.style.left=(p.x-r.left-28)+'px';hitBtn.style.top=(p.y-r.top-28)+'px'}
function setHit(pt,label){curHit=pt;hitBtn.setAttribute('aria-label',label||'Tap the marked spot');placeHit()}
function showNext(label,fn,doneFlag){coach(cards[step].analogy||'');nextBtn.hidden=false;nextBtn.classList.remove('pop','done');void nextBtn.offsetWidth;nextBtn.classList.add('pop');if(doneFlag)nextBtn.classList.add('done');nextBtn.querySelector('.lbl').textContent=label;nextBtn.onclick=()=>{nextBtn.onclick=null;fn()};hintEl.classList.remove('show')}
function hideNext(){nextBtn.hidden=true;nextBtn.onclick=null}
const rail=$('#rail');
function railDraw(){const pb=$('#prog');pb.style.width=(step/(cards.length-1)*100)+'%';pb.setAttribute('aria-valuenow',step+1);rail.innerHTML='';for(let i=0;i<cards.length;i++){const d=document.createElement('i');d.className=i<step?'on':i===step?'now':'';rail.appendChild(d)}}
const go=(fn)=>{if(tapLock)return;tapLock=true;hitBtn.style.display='none';curHit=null;hint('');cueN=0;cueBoost=false;renderBadges();animating=true;return fn()};
const fin=(e,label,n)=>{animating=false;done=Math.max(done,n);renderBadges(false);if(e!==epoch)return;showNext(label,()=>enter(n+1))};

const cards=[
{cap:'A canal lock lifts a whole ship uphill with no engine and no pump. How?',guess:'Tap the ship.',analogy:'Just two gates, a valve and the pull of gravity.',
 build(e){hint(cards[0].guess);setHit(shipPos(),cards[0].guess);
  hitBtn.onclick=async()=>{await go(async()=>{const x0=S.xs;await tween(1500,k=>{S.xs=x0+(5-x0)*k;drawScene()},ease.io);fin(e,'Next',0)})}}},
{cap:'Why can\u2019t the ship just sail up to the high canal?',guess:'Tap \u2460',analogy:'Water always settles flat. The high canal is a wall of water above the ship.',
 build(e){hint(cards[1].guess);setHit(STOPS[1].b,cards[1].guess);
  hitBtn.onclick=async()=>{await go(async()=>{done=1;const x0=S.xs;await tween(900,k=>{S.xs=x0+.5*Math.sin(k*Math.PI);drawScene()},ease.io);S.xs=x0;fin(e,'Next',1)})}}},
{cap:'How do we make a step it can climb?',guess:'Tap \u2461',analogy:'Shut the low gate behind it. The ship is now in a sealed box of water.',
 build(e){hint(cards[2].guess);setHit(STOPS[2].b,cards[2].guess);
  hitBtn.onclick=async()=>{await go(async()=>{await tween(900,k=>{S.gl=-1.4+4.9*k;drawScene()},ease.io);S.gl=3.5;fin(e,'Next',2)})}}},
{cap:'What lifts the box of water?',guess:'Tap \u2462',analogy:'A valve in the high gate lets water run downhill into the box. No pump.',
 build(e){hint(cards[3].guess);setHit(STOPS[3].b,cards[3].guess);
  hitBtn.onclick=async()=>{await go(async()=>{S.flow=true;await tween(3000,k=>{S.zc=ZU*k;drawScene()},ease.io);S.zc=ZU;S.flow=false;drawScene();fin(e,'Next',3)})}}},
{cap:'When does the water stop rising?',guess:'Tap \u2463',analogy:'When both sides are at the same level. It stops by itself.',
 build(e){hint(cards[4].guess);setHit(STOPS[4].b,cards[4].guess);
  hitBtn.onclick=async()=>{await go(async()=>{done=4;drawScene();await tween(700,k=>{},ease.io);fin(e,'Next',4)})}}},
{cap:'Why can the high gate open now?',guess:'Tap \u2464',analogy:'Same level on both sides means nothing pushes on the gate. It opens easily.',
 build(e){hint(cards[5].guess);setHit(STOPS[5].b,cards[5].guess);
  hitBtn.onclick=async()=>{await go(async()=>{await tween(900,k=>{S.gu=3.5-2.0*k;drawScene()},ease.io);S.gu=1.5;fin(e,'Next',5)})}}},
{cap:'So what happens to the ship?',guess:'Tap \u2465',analogy:'It sails out, level with the high canal. It never left the water.',
 build(e){hint(cards[6].guess);setHit(STOPS[6].b,cards[6].guess);
  hitBtn.onclick=async()=>{await go(async()=>{const x0=S.xs;await tween(2200,k=>{S.xs=x0+(9-x0)*k;drawScene()},ease.io);fin(e,'Next',6)})}}},
{cap:'Fill, lift, sail on. To go back down, drain the box.',guess:'',analogy:'A canal lock is a staircase made of water.',finale:true,
 build(e){showNext('I get it! \u2192',async()=>{nextBtn.hidden=true;
   const x0=S.xs;await tween(900,k=>{drawScene()});
   if(e!==epoch)return;nextBtn.hidden=false;nextBtn.querySelector('.lbl').textContent='Play again';nextBtn.onclick=()=>{nextBtn.onclick=null;enter(0)}},true)}}
];
function setState(n){
 S.flow=false;
 S.xs=n===0?1.5:n>=7?9:5;
 S.gl=n<=2?-1.4:3.5;
 S.zc=n<=3?0:ZU;
 S.gu=n<=5?3.5:1.5;
 if(n===7){S.gl=3.5;S.zc=ZU;S.gu=1.5;S.xs=9}}
function enter(n){epoch++;const e=epoch;step=n;tapLock=false;animating=false;hideNext();hint('');coach('');curHit=null;hitBtn.style.display='none';hitBtn.onclick=null;
 backBtn.classList.toggle('notready',n===0);backBtn.setAttribute('aria-disabled',n===0?'true':'false');railDraw();
 done=n===0?0:n>=7?6:n-1;cueN=(n>=1&&n<=6)?n:0;cueBoost=n===0;
 setState(n);drawScene();renderBadges(true);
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
let rzT;addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(()=>{reserve();const o=FS;calcScale();if(o!==FS)renderBadges(false);placeHit()},120)});
reserve();calcScale();
enter(0);
