/* How a Bicycle Stays Up — Story Cards. No build step, plain JS. */
(()=>{
'use strict';
const $=s=>document.querySelector(s), NS='http://www.w3.org/2000/svg';
const root=document.documentElement;

/* ---------- motion ---------- */
const mq=matchMedia('(prefers-reduced-motion: reduce)');
let motion=mq.matches?'calm':'full';
const full=()=>motion==='full';
let manual=false;try{const s=sessionStorage.getItem('bb-mm');if(s){motion=s;manual=true}}catch(e){}
const qs=new URLSearchParams(location.search);if(qs.get('motion'))motion=qs.get('motion');
function setMotion(m){motion=m;root.dataset.motion=m;try{sessionStorage.setItem('bb-mm',m)}catch(e){}}
setMotion(motion);
mq.addEventListener('change',e=>{if(!manual&&!qs.get('motion'))setMotion(e.matches?'calm':'full')});
$('#motion').onclick=()=>{manual=true;setMotion(full()?'calm':'full');buzz(10)};
function buzz(n){try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}}

/* ---------- sound ---------- */
let AC=null,muted=true;try{muted=localStorage.getItem('bb-mute')!=='0'}catch(e){}
function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}if(AC&&AC.state==='suspended')AC.resume();return AC}
function tone(f0,f1,dur,type,gain,delay){if(muted)return;const c=ac();if(!c)return;const o=c.createOscillator(),g=c.createGain();o.type=type||'sine';const t=c.currentTime+(delay||0);o.frequency.setValueAtTime(Math.max(f0,1),t);o.frequency.exponentialRampToValueAtTime(Math.max(f1,1),t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain||.07,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+dur+.06)}
const snd={
  tick:()=>tone(1200,900,.06,'triangle',.05),
  snap:()=>{tone(220,70,.1,'square',.09);tone(1800,300,.07,'triangle',.05)},
  spark:()=>{tone(2200,2600,.05,'square',.045);tone(1400,2400,.08,'triangle',.04,.03)},
  nope:()=>{tone(170,140,.16,'sine',.06);tone(140,110,.2,'sine',.05,.14)},
  yay:()=>{tone(523,523,.12,'triangle',.06);tone(659,659,.12,'triangle',.06,.1);tone(784,784,.2,'triangle',.07,.2)},
  bell:()=>{tone(1760,1680,.3,'triangle',.09);tone(1760,1680,.3,'triangle',.07,.22)},
  finale:()=>{[523,659,784,1047,784,1047].forEach((f,i)=>tone(f,f,.22,'triangle',.07,i*.13))},
  whirr:()=>tone(280,880,.55,'sawtooth',.04),
  roll:()=>tone(120,220,.5,'triangle',.05),
  hum:d=>{if(muted)return;const c=ac();if(!c)return;const o=c.createOscillator(),g=c.createGain(),l=c.createOscillator(),lg=c.createGain();o.type='triangle';o.frequency.value=140;l.type='sine';l.frequency.value=9;lg.gain.value=.02;const t=c.currentTime;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.05,t+.4);g.gain.exponentialRampToValueAtTime(.05,t+Math.max(.5,d-.5));g.gain.exponentialRampToValueAtTime(.0001,t+d);l.connect(lg);lg.connect(g.gain);o.connect(g);g.connect(c.destination);o.start(t);l.start(t);o.stop(t+d+.1);l.stop(t+d+.1)}
};
function paintMute(){$('#mute').classList.toggle('off',muted);$('#mute').setAttribute('aria-pressed',String(muted));$('#mute').setAttribute('aria-label',muted?'Sound is off, tap to unmute':'Sound is on, tap to mute')}
$('#mute').onclick=()=>{muted=!muted;try{localStorage.setItem('bb-mute',muted?'1':'0')}catch(e){}paintMute();if(!muted)snd.tick()};
paintMute();

/* ---------- helpers ---------- */
const el=(t,a={},p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);p&&p.appendChild(e);return e};
const ease={out:k=>1-Math.pow(1-k,3),io:k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,back:k=>{const c=1.7;return 1+(c+1)*Math.pow(k-1,3)+c*Math.pow(k-1,2)},lin:k=>k};
let epoch=0;
function tween(ms,upd,e=ease.out){const my=epoch;return new Promise(res=>{if(!full()||ms<=0){upd(1);return res()}const t0=performance.now();(function f(n){if(my!==epoch)return res();if(!full()){upd(1);return res()}const k=Math.min(1,(n-t0)/ms);upd(e(k));k<1?requestAnimationFrame(f):res()})(t0)})}
const wait=ms=>new Promise(r=>setTimeout(r,full()?ms:0));
const lerp=(a,b,t)=>a+(b-a)*t;
const fx=$('#fx');
function burst(x,y,color,n=8,r=28){if(!full())return;for(let i=0;i<n;i++){const a=i/n*6.283+Math.random()*.5;const c=el('circle',{cx:x,cy:y,r:2.6,fill:color},fx);tween(620,k=>{c.setAttribute('cx',x+Math.cos(a)*r*k);c.setAttribute('cy',y+Math.sin(a)*r*k);c.setAttribute('opacity',1-k);c.setAttribute('r',2.6*(1-k*.6))}).then(()=>c.remove())}}
function confetti(x,y){if(!full())return;const cols=['#2E7D6E','#E2A63B','#C96F2E','#8C4A1F','#4E8A37'];for(let i=0;i<16;i++){const a=Math.random()*6.283,v=30+Math.random()*70;const c=el('rect',{x:x-3,y:y-3,width:6,height:6,rx:1.5,fill:cols[i%5]},fx);const dx=Math.cos(a)*v,dy=Math.sin(a)*v*.6-46;const rot=Math.random()*360;tween(900+Math.random()*300,k=>{c.setAttribute('x',x-3+dx*k);c.setAttribute('y',y-3+dy*k+90*k*k);c.setAttribute('opacity',1-k*.9);c.setAttribute('transform',`rotate(${rot*k} ${x} ${y})`)}).then(()=>c.remove())}}
function poly(pts){const L=[0];for(let i=1;i<pts.length;i++)L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));const T=L[L.length-1];return k=>{const d=k*T;let i=1;while(i<L.length-1&&L[i]<d)i++;const a=pts[i-1],b=pts[i],u=(d-L[i-1])/((L[i]-L[i-1])||1);return[lerp(a[0],b[0],u),lerp(a[1],b[1],u)]}}
function boing(node,sx=1.1,sy=.9){if(!full()||!node.animate)return;node.animate([{transform:'scale(1)'},{transform:`scale(${sx},${sy})`,offset:.25},{transform:`scale(${2-sx},${2-sy})`,offset:.55},{transform:'scale(1)'}],{duration:620,easing:'cubic-bezier(.34,1.56,.64,1)'})}

/* ---------- art palette ---------- */
const INK='#2E2B25',TEAL='#2E7D6E',TEALD='#1F5B4F',AMBER='#E2A63B',COPPER='#BC6A2E',COPPERD='#8C4A1F',CLAY='#C96F2E',SKIN='#F2C9A0',TYRE='#33302A',CREAMT='#FFFBF0',SPOKE='#A9B3A6',GREY='#8A8F98',LBL='#5B6670';

/* ---------- reusable bike drawing ---------- */
function drawWheel(p,cx,cy,r,idp){
  const g=el('g',{transform:`translate(${cx} ${cy})`},p);
  el('circle',{r:r,fill:CREAMT,stroke:TYRE,'stroke-width':Math.max(5,r*.2)},g);
  el('circle',{r:r*.76,fill:'none',stroke:SPOKE,'stroke-width':2},g);
  const sp=el('g',{id:idp},g);
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2;el('line',{x1:0,y1:0,x2:Math.cos(a)*r*.72,y2:Math.sin(a)*r*.72,stroke:SPOKE,'stroke-width':2,'stroke-linecap':'round'},sp)}
  el('circle',{r:r*.14,fill:INK},g);
  return sp;
}
/* side-view bike, facing right; local origin = rear wheel center; front at (105,0), r=30 */
function drawBike(p,idp,o={}){
  const g=el('g',{id:idp,transform:`translate(${o.x} ${o.y}) scale(${o.s||1})`},p);
  if(o.shadow!==false)el('ellipse',{cx:52,cy:36,rx:92,ry:9,fill:'rgba(30,42,54,.15)'},g);
  drawWheel(g,0,0,30,idp+'-sr');
  drawWheel(g,105,0,30,idp+'-sf');
  const fr=el('g',{stroke:TEAL,'stroke-width':7,fill:'none','stroke-linecap':'round','stroke-linejoin':'round'},g);
  el('path',{d:'M30,-44 L0,0'},fr);el('path',{d:'M38,2 L0,0'},fr);
  el('path',{d:'M38,2 L30,-44'},fr);el('path',{d:'M32,-44 L86,-43'},fr);
  el('path',{d:'M86,-42 L38,2'},fr);
  el('path',{d:'M86,-48 L94,-22','stroke-width':8},fr);
  const ink=el('g',{stroke:INK,'stroke-width':6,fill:'none','stroke-linecap':'round'},g);
  el('path',{d:'M92,-26 L105,0'},ink);
  el('path',{d:'M22,-52 L42,-52','stroke-width':8},ink);
  el('path',{d:'M86,-46 L80,-55 M71,-54 L90,-58'},ink);
  el('circle',{cx:38,cy:2,r:6,fill:INK,stroke:'none'},ink);
  if(o.rider){
    const rd=el('g',{stroke:CLAY,fill:'none','stroke-linecap':'round'},g);
    el('circle',{cx:46,cy:-86,r:9,fill:SKIN,stroke:INK,'stroke-width':3},rd);
    el('path',{d:'M44,-78 L32,-46','stroke-width':9},rd);
    el('path',{d:'M42,-70 L80,-55','stroke-width':6},rd);
    el('path',{d:'M32,-46 L44,-22 M44,-22 L40,0','stroke-width':7},rd);
  }
  return g;
}
/* curved spin arrow on a wheel: dir +1 clockwise (rolling right), -1 counter */
function spinArrow(p,cx,cy,r,dir,color){
  const a0=dir>0?-2.4:-0.7, a1=dir>0?-0.7:-2.4;
  const x0=cx+Math.cos(a0)*r,y0=cy+Math.sin(a0)*r,x1=cx+Math.cos(a1)*r,y1=cy+Math.sin(a1)*r;
  el('path',{d:`M${x0} ${y0} A${r} ${r} 0 0 ${dir>0?1:0} ${x1} ${y1}`,fill:'none',stroke:color,'stroke-width':4,'stroke-linecap':'round'},p);
  const ah=dir>0?a1+1.57:a1-1.57;
  el('path',{d:`M${x1} ${y1} l${Math.cos(ah-0.5)*11} ${Math.sin(ah-0.5)*11} M${x1} ${y1} l${Math.cos(ah+0.5)*11} ${Math.sin(ah+0.5)*11}`,stroke:color,'stroke-width':4,'stroke-linecap':'round',fill:'none'},p);
}

/* ---------- build scenes ---------- */
/* card 0/8: bike + rider */
(()=>{
  const g=$('#gRide');
  drawBike(g,'rideBike',{x:148,y:326,s:1.04,rider:true});
  const tok=el('g',{id:'rideAll',class:'tok',tabindex:'0',role:'button','aria-label':'The bicycle. Tap to roll it.'},g);
  el('circle',{class:'halo',cx:200,cy:300,r:96},tok);
  el('rect',{x:96,y:210,width:220,height:180,fill:'rgba(0,0,0,0)','pointer-events':'all'},tok);
})();

/* card 1: big demo wheel on a stick */
(()=>{
  const g=$('#gSpin');
  el('ellipse',{cx:200,cy:372,rx:86,ry:9,fill:'rgba(30,42,54,.15)'},g);
  const asm=el('g',{id:'spinAsm'},g);
  el('path',{d:'M200 128 L200 202',stroke:INK,'stroke-width':9,'stroke-linecap':'round'},asm);
  el('rect',{x:186,y:104,width:28,height:30,rx:10,fill:CLAY},asm);
  el('path',{d:'M188 200 L197 276 M212 200 L203 276',stroke:TEAL,'stroke-width':7,'stroke-linecap':'round',fill:'none'},asm);
  const wg=el('g',{id:'spinWheelG'},asm);
  drawWheel(wg,200,280,78,'spinSpokes');
  el('circle',{cx:200,cy:280,r:10,fill:TEALD},wg);
  const tok=el('g',{id:'spinTok',class:'tok',tabindex:'0',role:'button','aria-label':'The big wheel. Tap to spin it fast.'},g);
  el('circle',{class:'halo',cx:200,cy:280,r:92},tok);
  el('rect',{x:118,y:190,width:164,height:180,fill:'rgba(0,0,0,0)','pointer-events':'all'},tok);
  const st=el('g',{id:'spinStreaks',opacity:0,stroke:AMBER,'stroke-width':5,fill:'none','stroke-linecap':'round'},g);
  el('path',{d:'M118 268 A84 84 0 0 1 150 216'},st);
  el('path',{d:'M250 216 A84 84 0 0 1 282 268'},st);
  el('path',{d:'M282 292 A84 84 0 0 1 250 344'},st);
  el('path',{d:'M150 344 A84 84 0 0 1 118 292'},st);
  const ar=el('g',{id:'resistArrows',opacity:0},g);
  el('path',{d:'M104 336 Q 84 280 104 224',fill:'none',stroke:COPPER,'stroke-width':5,'stroke-linecap':'round','stroke-dasharray':'2 9'},ar);
  el('path',{d:'M104 224 l-9 12 M104 224 l11 10',stroke:COPPER,'stroke-width':5,'stroke-linecap':'round',fill:'none'},ar);
  el('path',{d:'M296 336 Q 316 280 296 224',fill:'none',stroke:COPPER,'stroke-width':5,'stroke-linecap':'round','stroke-dasharray':'2 9'},ar);
  el('path',{d:'M296 224 l-11 10 M296 224 l9 12',stroke:COPPER,'stroke-width':5,'stroke-linecap':'round',fill:'none'},ar);
})();

/* card 2: the 2011 twist bike (counter-rotating wheels, riderless) */
(()=>{
  const g=$('#gTwist');
  drawBike(g,'twistBike',{x:140,y:320,s:1.04});
  const b=$('#twistBike');
  /* counter-rotating small wheels above the real ones */
  [[0,'cw1'],[105,'cw2']].forEach(([cx,idp])=>{
    el('path',{d:`M${cx} -30 L${cx} -34`,stroke:GREY,'stroke-width':5,'stroke-linecap':'round'},b);
    drawWheel(b,cx,-49,15,idp);
  });
  const ar=el('g',{id:'twistArrows',opacity:0},b);
  spinArrow(ar,0,0,40,1,COPPER);
  spinArrow(ar,105,0,40,1,COPPER);
  spinArrow(ar,0,-49,25,-1,TEALD);
  spinArrow(ar,105,-49,25,-1,TEALD);
  const tok=el('g',{id:'twistTok',class:'tok',tabindex:'0',role:'button','aria-label':'The test bike with extra backwards wheels. Tap to push it.'},g);
  el('circle',{class:'halo',cx:195,cy:296,r:80},tok);
  el('rect',{x:88,y:220,width:220,height:170,fill:'rgba(0,0,0,0)','pointer-events':'all'},tok);
  const tag=el('g',{id:'expTag',opacity:0},g);
  el('rect',{x:77,y:208,width:220,height:32,rx:16,fill:'rgba(255,251,240,.94)',stroke:COPPER,'stroke-width':2},tag);
  const tt=el('text',{x:187,y:229,class:'mlabel onchip small','text-anchor':'middle'},tag);tt.textContent='real 2011 experiment';
})();

/* card 4: front fork close-up, the trail */
(()=>{
  const g=$('#gTrail');
  /* steering axis (dashed) hits ground ahead of the touch spot */
  el('path',{d:'M136 176 L222 380',stroke:GREY,'stroke-width':3,'stroke-dasharray':'7 9',fill:'none',opacity:.85},g);
  el('ellipse',{cx:216,cy:392,rx:70,ry:7,fill:'rgba(30,42,54,.12)'},g);
  const asm=el('g',{id:'trailAsm'},g);
  el('path',{d:'M136 176 L160 244',stroke:TEAL,'stroke-width':12,'stroke-linecap':'round'},asm);
  el('path',{d:'M136 176 L116 165',stroke:INK,'stroke-width':7,'stroke-linecap':'round'},asm);
  const fw=el('g',{id:'trailFork'},asm);
  el('path',{d:'M158 238 Q 180 292 190 336',stroke:INK,'stroke-width':8,'stroke-linecap':'round',fill:'none'},fw);
  drawWheel(fw,190,336,44,'trailSpokes');
  el('circle',{cx:190,cy:336,r:7,fill:TEALD},fw);
  const tok=el('g',{id:'trailTok',class:'tok',tabindex:'0',role:'button','aria-label':'The front wheel. Tap to push the bike.'},g);
  el('circle',{class:'halo',cx:186,cy:310,r:84},tok);
  el('rect',{x:104,y:170,width:170,height:220,fill:'rgba(0,0,0,0)','pointer-events':'all'},tok);
  /* ground marks */
  el('circle',{cx:222,cy:380,r:5,fill:AMBER},g);
  el('path',{d:'M186 380 L194 380',stroke:INK,'stroke-width':6,'stroke-linecap':'round'},g);
  el('path',{id:'trailBracket',d:'M190 394 L190 388 M222 394 L222 388 M190 391 L222 391',stroke:COPPERD,'stroke-width':3,fill:'none',opacity:0},g);
  /* little shopping cart for the analogy */
  const cart=el('g',{id:'cart',opacity:0,transform:'translate(296 282)'},g);
  el('path',{d:'M0 0 L44 0 L38 26 L6 26 Z',fill:'rgba(255,251,240,.9)',stroke:INK,'stroke-width':3.5,'stroke-linejoin':'round'},cart);
  el('path',{d:'M-6 -12 L0 0',stroke:INK,'stroke-width':3.5,'stroke-linecap':'round'},cart);
  el('path',{d:'M30 26 L34 34',stroke:GREY,'stroke-width':3.5,'stroke-linecap':'round'},cart);
  el('circle',{cx:36,cy:38,r:6,fill:CREAMT,stroke:TYRE,'stroke-width':3},cart);
  el('circle',{cx:10,cy:38,r:6,fill:CREAMT,stroke:TYRE,'stroke-width':3},cart);
  el('g',{id:'trailLabels',opacity:0},g);
  const pre=el('g',{id:'trailPre'},g);
  [['steering line',258,214,112,208,214,158,214],['touch spot',301,372,100,251,374,228,378]].forEach(([n,x,y,w,x1,y1,x2,y2])=>{
    el('path',{d:`M${x1} ${y1} L${x2} ${y2}`,stroke:COPPER,'stroke-width':2.5,'stroke-linecap':'round'},pre);
    el('rect',{x:x-w/2,y:y-14,width:w,height:28,rx:14,fill:'rgba(255,251,240,.97)',stroke:COPPER,'stroke-width':2},pre);
    const t=el('text',{x:x,y:y+5,class:'mlabel onchip','text-anchor':'middle',style:'font-size:14.5px;font-weight:700'},pre);t.textContent=n;
  });
})();

/* card 5: lean and steer-into-the-fall; card 6: the self-running loop */
function buildLeanScene(gid,prefix){
  const g=$(gid);
  const piv=el('g',{id:prefix+'Piv'},g);
  const bike=drawBike(piv,prefix+'Bike',{x:148,y:326,s:1.04});
  /* fork+front wheel as a steerable subgroup about the head tube (local 90,-35) */
  const st=el('g',{id:prefix+'Steer'},bike);
  el('path',{d:'M150 196 Q 128 214 118 240',id:prefix+'FallArrow',fill:'none',stroke:CLAY,'stroke-width':5,'stroke-linecap':'round','stroke-dasharray':'2 9',opacity:0},g);
  el('path',{d:'M118 240 l-4 -14 M118 240 l14 -5',stroke:CLAY,'stroke-width':5,'stroke-linecap':'round',fill:'none',opacity:0,id:prefix+'FallHead'},g);
  el('path',{d:'M196 384 Q 226 372 240 350',id:prefix+'CatchArrow',fill:'none',stroke:TEALD,'stroke-width':5,'stroke-linecap':'round',opacity:0},g);
  el('path',{d:'M240 350 l-14 2 M240 350 l-3 -14',stroke:TEALD,'stroke-width':5,'stroke-linecap':'round',fill:'none',opacity:0,id:prefix+'CatchHead'},g);
  const tok=el('g',{id:prefix+'Tok',class:'tok',tabindex:'0',role:'button','aria-label':'The bicycle. Tap to tip it sideways.'},g);
  el('circle',{class:'halo',cx:200,cy:300,r:80},tok);
  el('rect',{x:96,y:200,width:220,height:190,fill:'rgba(0,0,0,0)','pointer-events':'all'},tok);
  return g;
}
buildLeanScene('#gLean','lean');
buildLeanScene('#gLoop','loop');
/* stage dots for the loop card */
(()=>{
  const g=$('#gLoop');
  const d=el('g',{id:'stageDots',opacity:0},g);
  [['Lean',120,236,58,30,57,0],['Steer',240,232,64,-6,38,0],['Catch',312,282,62,-24,44,-14]].forEach(([n,x,y,w,dx,dy,sx])=>{
    const c=el('g',{class:'sdot',opacity:0,transform:`translate(${x} ${y})`},d);
    el('path',{d:`M${sx} 15 L${dx} ${dy}`,stroke:COPPER,'stroke-width':2.5,'stroke-linecap':'round',fill:'none'},c);
    el('circle',{cx:dx,cy:dy,r:4,fill:COPPER},c);
    el('rect',{x:-w/2,y:-15,width:w,height:30,rx:15,fill:'rgba(255,251,240,.97)',stroke:COPPER,'stroke-width':2.5},c);
    const t=el('text',{y:5.5,class:'mlabel onchip','text-anchor':'middle',style:'font-size:15.5px;font-weight:700'},c);t.textContent=n;
  });
})();

/* card 7: three rides, one breaks the rules */
(()=>{
  const g=$('#gRides');
  g.setAttribute('transform','translate(200 405) scale(1.12) translate(-187 -432)');
  el('rect',{x:44,y:338,width:286,height:10,rx:5,fill:'#D9C8A6'},g);
  /* motorcycle */
  const m=el('g',{id:'rideMoto',class:'tok',tabindex:'0',role:'button','aria-label':'Motorcycle. Tap to check its balance.'},g);
  el('circle',{class:'halo',cx:95,cy:296,r:52},m);
  drawWheel(m,68,320,18,'motoA');drawWheel(m,124,320,18,'motoB');
  el('path',{d:'M68 320 L96 306 L118 304',stroke:INK,'stroke-width':4,'stroke-linecap':'round','stroke-linejoin':'round',fill:'none'},m);
  el('path',{d:'M124 320 L116 288',stroke:INK,'stroke-width':4.5,'stroke-linecap':'round'},m);
  el('path',{d:'M116 288 L110 276 L123 273',stroke:INK,'stroke-width':4.5,'stroke-linecap':'round','stroke-linejoin':'round',fill:'none'},m);
  el('path',{d:'M90 300 Q 92 284 108 286 L114 292 L110 304 Z',fill:CLAY,stroke:INK,'stroke-width':2.5,'stroke-linejoin':'round'},m);
  el('path',{d:'M66 295 L92 295',stroke:INK,'stroke-width':7,'stroke-linecap':'round'},m);
  el('path',{d:'M72 298 L80 308',stroke:INK,'stroke-width':3.5,'stroke-linecap':'round'},m);
  /* scooter */
  const s=el('g',{id:'rideScoot',class:'tok',tabindex:'0',role:'button','aria-label':'Scooter. Tap to check its balance.'},g);
  el('circle',{class:'halo',cx:200,cy:308,r:46},s);
  drawWheel(s,182,326,12,'scootA');drawWheel(s,222,326,12,'scootB');
  el('path',{d:'M180 324 L224 324',stroke:TEAL,'stroke-width':6,'stroke-linecap':'round'},s);
  el('path',{d:'M218 318 L214 268 M214 268 L226 264',stroke:INK,'stroke-width':5,'stroke-linecap':'round',fill:'none'},s);
  /* unicycle */
  const u=el('g',{id:'rideUni',class:'tok',tabindex:'0',role:'button','aria-label':'Unicycle. Tap to check its balance.'},g);
  el('circle',{class:'halo',cx:302,cy:300,r:48},u);
  drawWheel(u,302,320,20,'uniW');
  el('path',{d:'M302 300 L302 272',stroke:INK,'stroke-width':5,'stroke-linecap':'round'},u);
  el('path',{d:'M292 268 L312 268',stroke:INK,'stroke-width':7,'stroke-linecap':'round'},u);
  const arms=el('g',{id:'uniArms'},u);
  el('circle',{cx:302,cy:246,r:8,fill:SKIN,stroke:INK,'stroke-width':3},arms);
  el('path',{d:'M302 254 L302 268',stroke:CLAY,'stroke-width':7,'stroke-linecap':'round'},arms);
  el('path',{id:'uniArmL',d:'M300 258 L282 250',stroke:CLAY,'stroke-width':5,'stroke-linecap':'round'},arms);
  el('path',{id:'uniArmR',d:'M304 258 L322 250',stroke:CLAY,'stroke-width':5,'stroke-linecap':'round'},arms);
  el('g',{id:'badges'},g);
  el('g',{id:'shelfTicks'},g);
})();

/* ---------- tap targets (one delegated listener per element) ---------- */
let tapLock=false;
function setTap(sel,fn){const g=typeof sel==='string'?$(sel):sel;g._go=fn}
const fireTok=g=>{if(tapLock||!g._go||g.classList.contains('done'))return;const n=performance.now();if(g._lastFire&&n-g._lastFire<500)return;g._lastFire=n;hideHintShake();buzz(8);g._go(g)};
document.querySelectorAll('.tok').forEach(g=>{
  g.addEventListener('pointerup',()=>fireTok(g));
  g.addEventListener('click',()=>fireTok(g));
  g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();fireTok(g)}});
});
document.addEventListener('keydown',e=>{
  if(e.shiftKey||e.ctrlKey||e.altKey||e.metaKey||!$('#sheet').hidden)return;
  if(e.key==='ArrowRight'&&!nextBtn.hidden&&nextBtn.onclick){e.preventDefault();nextBtn.click()}
  else if(e.key==='ArrowLeft'&&!backBtn.disabled){e.preventDefault();backBtn.click()}
});
$('#stage').addEventListener('pointerdown',e=>{
  if(e.target.closest('.tok')||e.target.closest('button'))return;
  const h=$('#hint');if(h.classList.contains('show')){h.classList.remove('shake');void h.offsetWidth;h.classList.add('shake')}
});
function cue(sels){document.querySelectorAll('.tok').forEach(t=>{const on=!t.classList.contains('done')&&sels.some(s=>(typeof s==='string'?$(s):s)===t);t.classList.toggle('cue',on);t.classList.toggle('dim',sels.length>0&&!on&&!t.classList.contains('done'))})}

/* ---------- theme toggle ---------- */
try{const st=localStorage.getItem('hbsu-theme');if(st)document.documentElement.dataset.theme=st}catch(e){}
$('#theme').addEventListener('click',()=>{const d=document.documentElement.dataset.theme==='dark';document.documentElement.dataset.theme=d?'':'dark';try{localStorage.setItem('hbsu-theme',d?'':'dark')}catch(e){}snd.tick()});

/* ---------- rail (wheel progress) ---------- */
const railEl=$('#rail');
function buildRail(n){railEl.innerHTML='';for(let i=0;i<n;i++){const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','-12 -12 24 24');s.classList.add('st');s.innerHTML='<circle class="loop" r="8.4"/><circle class="hub" r="2.6"/>';railEl.appendChild(s)}}
function paintRail(cur,done){[...railEl.children].forEach((s,i)=>{s.classList.toggle('on',i<done);s.classList.toggle('now',i===cur)})}

/* ---------- coach note (named analogy + stated limit) ---------- */
const coachEl=$('#coach');
function coach(s){if(!s){coachEl.classList.remove('show');coachEl.textContent='';return}coachEl.textContent=s;coachEl.classList.add('show')}

/* ---------- caption / hint / dock ---------- */
function setCap(s){const c=$('#cap');c.innerHTML='';s.split(' ').forEach((w,i)=>{const sp=document.createElement('span');sp.style.setProperty('--i',i);sp.textContent=w+' ';c.appendChild(sp)})}
const SHORT={'Drag to look around, tap to roll.':'Drag or tap.','Tap the wheel to spin it.':'Tap to spin.','Tap the bike to push it.':'Tap to push.','Tap to push the bike.':'Tap to push.','Tap to tip the bike left.':'Tap to tip.','Watch the loop run.':'Watch it run.','Tap each ride to check it.':'Tap each ride.','Spot the trailing wheel next ride.':'Spot the trail.'};
function vbFor(def){const v=def.vb;return def.desk&&innerWidth>=700&&innerHeight>480?def.desk:v}
function hint(s){const h=$('#hint');if(!s){h.classList.remove('show');return}if(innerWidth<=420&&s==='Drag to look around, tap to roll.')s='Drag to look, tap to roll.';if(innerHeight<=480&&SHORT[s])s=SHORT[s];h.textContent=s;h.classList.add('show')}
function hideHintShake(){$('#hint').classList.remove('shake')}
const nextBtn=$('#next'),backBtn=$('#back'),againBtn=$('#again'),resetBtn=$('#reset');
function showNext(label,fn,finaleStyle){
  const def=cards[step];if(def&&!def.question&&def.analogy)coach(def.analogy);
  nextBtn.hidden=false;nextBtn.classList.remove('cue','done-all');
  resetBtn.style.display=finaleStyle?'none':'';
  if(finaleStyle)nextBtn.classList.add('done-all');
  nextBtn.querySelector('.lbl').textContent=label;
  nextBtn.onclick=()=>{snd.tick();buzz(10);nextBtn.classList.remove('cue');fn()};
  nextBtn.classList.add('pop','cue');
  $('#hint').classList.remove('show');
  nextBtn.focus({preventScroll:true});
}
function hideNext(){nextBtn.hidden=true;nextBtn.onclick=null}
againBtn.onclick=()=>{snd.tick();enter(0)};
let resetArmed=false,resetTimer=0;
resetBtn.onclick=()=>{if(!resetArmed){resetArmed=true;resetBtn.classList.add('armed');resetTimer=setTimeout(()=>{resetArmed=false;resetBtn.classList.remove('armed')},2600)}else{clearTimeout(resetTimer);resetArmed=false;resetBtn.classList.remove('armed');snd.tick();enter(0)}};
backBtn.onclick=()=>{if(step>0){snd.tick();enter(step-1)}};
document.addEventListener('keydown',e=>{
  if(!$('#sheet').hidden){if(e.key==='Escape')closeSheet();return}
});

/* ---------- about sheet ---------- */
function openSheet(){$('#sheet').hidden=false;$('#sheetCard').focus()}
function closeSheet(){$('#sheet').hidden=true;$('#info').focus()}
$('#info').onclick=openSheet;$('#btnCloseSheet').onclick=closeSheet;
$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet')closeSheet()});

/* ---------- viewBox ---------- */
const scene=$('#scene');
let vb=[20,40,360,480];
function setVB(t,ms=900){const rc=$('#vbClipRect');const wd=(innerWidth>=700&&innerHeight>480)?100:0;rc.setAttribute('x',t[0]-wd);rc.setAttribute('y',t[1]);rc.setAttribute('width',t[2]+2*wd);rc.setAttribute('height',t[3]);const f=vb.slice();return tween(ms,k=>{const v=f.map((x,i)=>lerp(x,t[i],k));scene.setAttribute('viewBox',v.join(' '));vb=v},ease.io).then(()=>{vb=t.slice();scene.setAttribute('viewBox',t.join(' '))})}
function showG(sel,on){const g=$(sel);g.style.opacity=on?1:0;g.style.pointerEvents=on?'':'none';g.classList.toggle('vis',!!on)}

/* ---------- shared spin helper ---------- */
function spinGroup(spokes,dur,reps){if(!full())return Promise.resolve();const t0=performance.now(),my=curEpoch();return new Promise(res=>{(function f(n){if(my!==curEpoch())return res();const dt=Math.min(50,n-(f.p||n));f.p=n;spokes._a=(spokes._a||0)+reps*dt/16.7*2.2;spokes.setAttribute('transform',`rotate(${spokes._a})`);if(n-t0>dur)return res();requestAnimationFrame(f)})(t0)})}

/* ---------- card state helpers ---------- */
let step=-1,idleTimer=0;
function armIdle(fn){clearTimeout(idleTimer);idleTimer=setTimeout(()=>{fn&&fn()},4000)}
function rollBike(bikeG,dx,ms){const sp1=bikeG.querySelector('[id$="-sr"]'),sp2=bikeG.querySelector('[id$="-sf"]');const spin=spinGroup(sp1,ms,dx*.9);const spin2=spinGroup(sp2,ms,dx*.9);const move=tween(ms,k=>{bikeG.setAttribute('transform',bikeG._base+` translate(${dx*ease.io(k)} 0)`)},ease.lin);return Promise.all([spin,spin2,move])}
function labelCascade(rows,L,done){
  (async()=>{for(const r of rows){
    const gL=el('g',{opacity:0},L);
    if(r.tx!==undefined)el('line',{x1:r.lx??r.x+(r.anchor==='end'?-2:2),y1:r.ly??r.y+34,x2:r.tx,y2:r.ty,stroke:LBL,'stroke-width':1.6,'stroke-dasharray':'2 4'},gL);
    const t1=el('text',{x:r.x,y:r.y,class:'mlabel small'+(r.chip?' onchip':''),'text-anchor':r.anchor},gL);t1.textContent=r.lead;
    if(r.name){const t2=el('text',{x:r.x,y:r.y+34,class:'mlabel'+(r.chip?' onchip':''),'text-anchor':r.anchor},gL);const s2=el('tspan',{class:'real'},t2);s2.textContent=r.name}
    if(r.chip){const gb=gL.getBBox();gL.insertBefore(el('rect',{x:gb.x-10,y:gb.y-8,width:gb.width+20,height:gb.height+16,rx:15,fill:'rgba(255,251,240,.94)',stroke:COPPER,'stroke-width':2}),gL.firstChild)}
    gL.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:600,easing:'cubic-bezier(.22,1,.36,1)',fill:'forwards'});
    snd.tick();await wait(650);
  }done&&done()})();
}

/* ================================================================
   CARDS
================================================================ */
/* ---------- card 0: 3D hero (CSS 3D) ---------- */
const hero=$('#hero3d'),h3dOrbit=$('#h3dOrbit'),h3dBike=$('#h3dBike'),h3dScene=$('#h3dScene');
let h3dYaw=-18,h3dPitch=14,h3dDrag=null,h3dMoved=false;
function h3dApply(){h3dOrbit.style.setProperty('--ry',h3dYaw+'deg');h3dOrbit.style.setProperty('--rx',h3dPitch+'deg')}
function h3dFit(){const st=hero.getBoundingClientRect();h3dScene.style.setProperty('--h3ds',Math.min((st.width-(innerHeight<=480?14:st.width<=360?44:16))/240,st.height/230).toFixed(3))}
hero.addEventListener('pointerdown',e=>{h3dDrag={x:e.clientX,y:e.clientY,yaw:h3dYaw,pitch:h3dPitch};h3dMoved=false;try{hero.setPointerCapture(e.pointerId)}catch(_){}} );
hero.addEventListener('pointermove',e=>{if(!h3dDrag)return;const dx=e.clientX-h3dDrag.x,dy=e.clientY-h3dDrag.y;if(Math.abs(dx)+Math.abs(dy)>6)h3dMoved=true;h3dYaw=Math.max(-52,Math.min(52,h3dDrag.yaw+dx*.45));h3dPitch=Math.max(-6,Math.min(30,h3dDrag.pitch-dy*.35));h3dApply()});
hero.addEventListener('pointerup',()=>{h3dDrag=null});
hero.addEventListener('pointercancel',()=>{h3dDrag=null});
addEventListener('resize',()=>{if(!hero.hidden)h3dFit()});
function h3dReset(){h3dYaw=-18;h3dPitch=14;h3dApply();h3dBike.classList.remove('rolling');h3dBike.style.transform=''}
function h3dShow(mode){hero.style.height='';hero.style.top='';hero.hidden=false;hero.className=mode?'tok '+mode:'tok';h3dReset();h3dFit();
  if(!mode){hero.setAttribute('tabindex','0');hero.removeAttribute('aria-hidden')}
  else{hero.removeAttribute('tabindex');hero.setAttribute('aria-hidden','true');setTap('#hero3d',null)}
}

const cards=[

/* 0 — cover: the ride */
{vb:[82,205,280,175],par:'xMidYMid meet',cap:'You balance on two skinny wheels every ride. How?',guess:'Drag to look around, tap to roll.',next:'The big wheel',
 analogy:'A bike stays up by steering, not by luck. The trick lives in its front wheel.',
 build(){
  h3dShow('');cue(['#hero3d']);
  setTap('#hero3d',async g=>{
    if(h3dMoved){h3dMoved=false;return}
    g.classList.add('done');cue([]);snd.roll();
    h3dBike.classList.add('rolling');
    await tween(1100,k=>{h3dBike.style.transform=`translateX(${150*ease.io(k)}px) rotateZ(${-6*Math.sin(k*Math.PI)}deg)`});
    await wait(150);snd.bell();
    await tween(600,k=>{h3dBike.style.transform=`translateX(${150*(1-ease.io(k))}px)`});
    h3dBike.classList.remove('rolling');h3dBike.style.transform='';
    boing(h3dBike,1.03,.97);
    showNext('The big wheel',()=>enter(1));
  });
  armIdle(()=>{cue(['#hero3d'])});
}},

/* 1 — the gyroscope */
{vb:[79,82,242,300],par:'xMidYMid meet',cap:'Is it the spinning wheels? Spin one and push it: a fast-spinning wheel hates being tipped. Maybe that is the secret.',guess:'Tap the wheel to spin it.',next:'Test it',
 analogy:'A spinning wheel resists being tipped. That is the gyroscope effect, but a bike must balance while rolling along.',
 build(){
  showG('#gSpin',true);cue(['#spinTok']);
  $('#spinStreaks').setAttribute('opacity',0);$('#resistArrows').setAttribute('opacity',0);
  const sp=$('#spinSpokes');sp._a=0;sp.setAttribute('transform','rotate(0)');
  $('#spinAsm').setAttribute('transform','');
  setTap('#spinTok',async g=>{
    g.classList.add('done');cue([]);tapLock=true;snd.whirr();
    $('#spinStreaks').setAttribute('opacity',.8);
    const spinning=spinGroup(sp,2200,3);
    await wait(600);
    $('#resistArrows').setAttribute('opacity',1);
    /* the stick tries to tip; the wheel fights back and springs upright */
    await tween(550,k=>{$('#spinAsm').setAttribute('transform',`rotate(${-9*Math.sin(k*Math.PI)} 200 128)`)},ease.io);
    await tween(550,k=>{$('#spinAsm').setAttribute('transform',`rotate(${8*Math.sin(k*Math.PI)} 200 128)`)},ease.io);
    snd.snap();burst(200,202,AMBER,6,20);
    await tween(700,k=>{$('#spinAsm').setAttribute('transform',`rotate(${5*(1-k)} 200 128)`)},ease.back);
    $('#spinStreaks').setAttribute('opacity',0);
    await spinning;tapLock=false;
    showNext('Cancel spin',()=>enter(2));
  });
  armIdle(()=>{cue(['#spinTok'])});
}},

/* 2 — the 2011 experiment: cancel the spin, still stays up */
{vb:[64,206,246,199],cap:'If spin is the secret, what happens when we cancel the spin? It still stays up. Spin is not the hero.',guess:'Tap the bike to push it.',next:'What does it?',
 analogy:'Cancel the spin and the bike still stays up. That only proves the spin is not the hero; it does not say who is.',
 build(){
  showG('#gTwist',true);cue(['#twistTok']);
  const b=$('#twistBike');b._base='translate(140 320) scale(1.04)';b.setAttribute('transform',b._base+' rotate(0 52 60)');
  $('#twistArrows').setAttribute('opacity',0);$('#expTag').setAttribute('opacity',0);
  ['cw1','cw2'].forEach(id=>{const w=$('#'+id);w._a=0;w.setAttribute('transform','rotate(0)')});
  setTap('#twistTok',async g=>{
    g.classList.add('done');cue([]);tapLock=true;snd.roll();
    $('#twistArrows').setAttribute('opacity',1);$('#expTag').setAttribute('opacity',1);
    spinGroup($('#cw1'),2600,-6);spinGroup($('#cw2'),2600,-6);
    await rollBike(b,110,1100);
    /* one wobble... and it recovers */
    await tween(600,k=>{b.setAttribute('transform',b._base+` translate(110 0) rotate(${-5*Math.sin(k*Math.PI)} 52 60)`)},ease.io);
    snd.snap();burst(240,300,TEALD,5,18);
    await tween(700,k=>{b.setAttribute('transform',b._base+` translate(110 0) rotate(${3*(1-k)} 52 60)`)},ease.back);
    snd.bell();tapLock=false;
    showNext('What does it?',()=>enter(3));
  });
  armIdle(()=>{cue(['#twistTok'])});
}},

/* 3 — question alone: who is the hero? */
{question:true,vb:[82,205,280,175],par:'xMidYMin meet',
 q:'With the spin cancelled, what keeps it up?',
 chips:[
  {t:'The front wheel steers under the fall.',right:true},
  {t:'The wheels spin like gyroscopes.',fix:'Not the spin: cancel it and the bike still stays up. The answer hides in how the front wheel is mounted.'},
  {t:'The rider is a balance wizard.',fix:'Riders do help. But push a riderless bike downhill and it stays up by itself, so something in the bike does the work.'},
 ],
 after:'Yes! The bike steers itself under its own fall.',
 analogy:'How the front wheel is mounted makes it steer into every tip, with no rider and no spin.',
 next:'Meet the trail'},

/* 4 — the trailing touch spot */
{vb:[60,126,320,276],cap:'What is special about the front wheel? Its touch spot trails behind the steering line, so it can swing and steer by itself.',guess:'Tap to push the bike.',next:'Tip it over',
 analogy:'The touch spot trails behind the steering line. Its real name: trail. That lets the front wheel swing and steer by itself.',
 build(){
  showG('#gTrail',true);cue(['#trailTok']);
  $('#trailAsm').setAttribute('transform','');
  $('#trailBracket').setAttribute('opacity',0);$('#trailLabels').innerHTML='';$('#trailLabels').setAttribute('opacity',0);
  $('#cart').setAttribute('opacity',0);$('#trailPre').setAttribute('opacity',1);
  setTap('#trailTok',async g=>{
    $('#trailPre').setAttribute('opacity',0);g.classList.add('done');cue([]);tapLock=true;snd.roll();
    /* push: the wheel yaw-wobbles, then settles trailing behind the steering line */
    await tween(1100,k=>{const a=10*Math.sin(k*Math.PI*2.2)*(1-k);$('#trailAsm').setAttribute('transform',`rotate(${a} 148 210)`)},ease.lin);
    snd.snap();burst(190,380,AMBER,5,16);
    $('#trailBracket').setAttribute('opacity',1);
    $('#cart').setAttribute('opacity',1);
    boing($('#cart'),1.06,.94);
    const L=$('#trailLabels');L.setAttribute('opacity',1);
    labelCascade([
      {x:368,y:150,anchor:'end',lx:320,ly:190,tx:164,ty:242,lead:'the steering line',name:'steer axis'},
      {x:252,y:352,anchor:'start',lx:254,ly:366,tx:198,ty:378,lead:'touch spot'},
      {x:206,y:414,anchor:'middle',chip:true,lead:'this gap is called',name:'trail'},
    ],L,()=>{tapLock=false;showNext('Tip it over',()=>enter(5))});
  });
  armIdle(()=>{cue(['#trailTok'])});
}},

/* 5 — steer into the fall */
{vb:[78,188,248,234],cap:'Which way does the front wheel steer when the bike tips left? Tip it and watch: left! The ground swings the bike back under.',guess:'Tap to tip the bike left.',next:'Watch it loop',
 analogy:'Tip left and the front wheel steers left, so the bike steers under its own fall. Riders call this steering into the fall.',
 build(){
  showG('#gLean',true);cue(['#leanTok']);
  $('#leanPiv').setAttribute('transform','');
  $('#leanFallArrow').setAttribute('opacity',0);$('#leanFallHead').setAttribute('opacity',0);
  $('#leanCatchArrow').setAttribute('opacity',0);$('#leanCatchHead').setAttribute('opacity',0);
  const bk=$('#leanBike');bk._base='translate(148 326) scale(1.04)';bk.setAttribute('transform',bk._base);
  setTap('#leanTok',async g=>{
    g.classList.add('done');cue([]);tapLock=true;
    /* 1. tip left */
    $('#leanFallArrow').setAttribute('opacity',1);$('#leanFallHead').setAttribute('opacity',1);
    await tween(650,k=>{$('#leanPiv').setAttribute('transform',`rotate(${-8*ease.out(k)} 200 358)`)});snd.tick();
    /* 2. the front wheel steers into the fall */
    await tween(600,k=>{$('#leanSteer').setAttribute('transform',`rotate(${14*ease.back(k)} 90 -35)`)});snd.spark();burst(255,330,TEALD,5,16);
    /* 3. the ground catches: bike swings back under */
    $('#leanCatchArrow').setAttribute('opacity',1);$('#leanCatchHead').setAttribute('opacity',1);
    await tween(850,k=>{$('#leanPiv').setAttribute('transform',`rotate(${lerp(-8,2.5,ease.io(k))} 200 358)`)});
    snd.snap();
    await tween(600,k=>{$('#leanPiv').setAttribute('transform',`rotate(${2.5*(1-k)} 200 358)`)});snd.bell();
    tapLock=false;
    showNext('Watch it loop',()=>enter(6));
  });
  armIdle(()=>{cue(['#leanTok'])});
}},

/* 6 — the self-running loop, in causal order */
{vb:[76,190,284,263],cap:'What happens next, and next? Lean, steer, catch, on its own, forever. You just pedal and enjoy.',guess:'Watch the loop run.',next:'Three rides',
 analogy:'The loop repeats: tip, steer, catch. At walking speed the loop is too weak, which is why slow riding feels wobbly.',
 build(){
  showG('#gLoop',true);cue([]);
  $('#loopPiv').setAttribute('transform','');
  const bk=$('#loopBike');bk._base='translate(148 326) scale(1.04)';bk.setAttribute('transform',bk._base);
  const dots=[...document.querySelectorAll('#stageDots .sdot')];
  $('#stageDots').setAttribute('opacity',1);
  dots.forEach(d=>d.setAttribute('opacity',0));
  (async()=>{
    snd.hum(6);
    for(let round=0;round<2;round++){
      /* beat 1: lean */
      dots[0].setAttribute('opacity',1);boing(dots[0],1.15,.85);
      await tween(600,k=>{$('#loopPiv').setAttribute('transform',`rotate(${-6*ease.out(k)} 200 358)`)});snd.tick();
      /* beat 2: steer */
      dots[1].setAttribute('opacity',1);boing(dots[1],1.15,.85);
      await tween(550,k=>{$('#loopSteer').setAttribute('transform',`rotate(${12*ease.back(k)} 90 -35)`)});snd.tick();
      /* beat 3: catch */
      dots[2].setAttribute('opacity',1);boing(dots[2],1.15,.85);
      await tween(750,k=>{$('#loopPiv').setAttribute('transform',`rotate(${lerp(-6,4,ease.io(k))} 200 358)`)});
      await tween(500,k=>{$('#loopSteer').setAttribute('transform',`rotate(${lerp(12,-10,ease.io(k))} 90 -35)`)});
      await tween(700,k=>{$('#loopPiv').setAttribute('transform',`rotate(${lerp(4,0,ease.io(k))} 200 358)`)});snd.tick();
      await tween(450,k=>{$('#loopSteer').setAttribute('transform',`rotate(${lerp(-10,0,ease.io(k))} 90 -35)`)});
      dots.forEach(d=>{if(round===0)d.setAttribute('opacity',.55)});
    }
    snd.bell();
    showNext('Three rides',()=>enter(7));
  })();
}},

/* 7 — three rides, one breaks the rules */
{vb:[20,130,360,322],desk:[20,72,360,322],cap:'Does every ride use this trick? Almost every one. Tap each ride to check.',guess:'Tap each ride to check it.',next:'Finish',
 analogy:'A unicycle has no trailing wheel: no trick, all rider. Skilled riders make it look easy. That is training, not physics.',
 build(){
  showG('#gRides',true);
  const badges=$('#badges');badges.innerHTML='';$('#shelfTicks').innerHTML='';
  const items=[
    {sel:'#rideMoto',x:96,y:253,run(){$('#rideMoto').animate([{transform:'translateX(0)'},{transform:'translateX(12px)'},{transform:'translateX(0)'}],{duration:full()?800:1,easing:'cubic-bezier(.22,1,.36,1)'});snd.roll()}},
    {sel:'#rideScoot',x:208,y:235,run(){$('#rideScoot').animate([{transform:'rotate(0deg)'},{transform:'rotate(3deg)'},{transform:'rotate(-3deg)'},{transform:'rotate(0deg)'}],{duration:full()?900:1,easing:'cubic-bezier(.34,1.56,.64,1)'});snd.roll()}},
    {sel:'#rideUni',x:302,y:192,run(){
      $('#uniArmL').animate([{transform:'rotate(0 302 258)'},{transform:'rotate(40deg 302 258)'},{transform:'rotate(-40deg 302 258)'},{transform:'rotate(0 302 258)'}],{duration:full()?1100:1,easing:'cubic-bezier(.34,1.56,.64,1)'});
      $('#uniArmR').animate([{transform:'rotate(0 302 258)'},{transform:'rotate(-40deg 302 258)'},{transform:'rotate(40deg 302 258)'},{transform:'rotate(0 302 258)'}],{duration:full()?1100:1,easing:'cubic-bezier(.34,1.56,.64,1)'});
      $('#rideUni').animate([{transform:'rotate(0deg)'},{transform:'rotate(5deg)'},{transform:'rotate(-5deg)'},{transform:'rotate(0deg)'}],{duration:full()?1100:1,easing:'cubic-bezier(.34,1.56,.64,1)'});
      snd.nope()}},
  ];
  const ticks=$('#shelfTicks');
  [['#rideMoto',92,4,1.12],['#rideScoot',205,8,1.35],['#rideUni',310,0,1.35]].forEach(([sel,cx,dx,k])=>{const e=$(sel);if(e.parentNode.dataset&&e.parentNode.dataset.rw)return;const w=document.createElementNS(NS,'g');w.dataset.rw=1;w.setAttribute('transform',`translate(${cx+dx} 340) scale(${k}) translate(${-cx} -340)`);e.parentNode.insertBefore(w,e);w.appendChild(e)});
  items.forEach((it,i)=>{const tg=el('g',{transform:`translate(${[95,200,302][i]} 366)`},ticks);
    el('circle',{r:5.5,fill:'none',stroke:'rgba(43,42,38,.18)','stroke-width':2.5,class:'tickRing'},tg);
    el('circle',{r:2,fill:'rgba(43,42,38,.18)',class:'tickDot'},tg);});
  let done=0;
  items.forEach(it=>{
    const g=$(it.sel);g.classList.remove('done');
    setTap(it.sel,()=>{
      if(g.classList.contains('done'))return;
      g.classList.add('done');it.run();burst(it.x,it.y+5,AMBER,6,20);
      const b=el('g',{transform:`translate(${it.x} ${it.y})`,opacity:0},badges);
      el('circle',{r:14,fill:'rgba(255,251,240,.94)'},b);
      el('circle',{r:10,fill:'none',stroke:COPPER,'stroke-width':3},b);
      el('circle',{r:3,fill:COPPERD},b);
      b.animate([{opacity:0,transform:'scale(.4)'},{opacity:1,transform:'scale(1)'}],{duration:600,easing:'cubic-bezier(.34,1.56,.64,1)',fill:'forwards'});
      const tk=ticks.children[done];tk.querySelector('.tickRing').setAttribute('stroke',COPPER);tk.querySelector('.tickDot').setAttribute('fill',COPPERD);
      done++;{const rest=items.filter(x=>!$(x.sel).classList.contains('done')).map(x=>x.sel);cue(rest.slice(0,1))}
      if(done===items.length){cue([]);snd.yay();showNext('Finish',()=>enter(8))}
    });
  });
  cue([items[0].sel]);
  armIdle(()=>{const rest=items.filter(x=>!$(x.sel).classList.contains('done')).map(x=>x.sel);cue(rest.slice(0,1))});
}},

/* 8 — finale */
{vb:[82,205,280,175],cap:'Can you say the bike’s secret? It steers itself under its own fall!',finale:true,
 guess:'Spot the trailing wheel next ride.',
 analogy:'It still stayed up. The full story is still argued about.',
 build(){
  h3dShow('finale');h3dBike.classList.add('rolling');if(innerWidth<=420&&innerHeight>480)againBtn.hidden=false;
  snd.finale();
  [0,400,900].forEach(d=>setTimeout(()=>confetti(200,280),full()?d:0));
  showNext('Detective!',()=>{
    confetti(200,280);confetti(140,220);confetti(260,330);snd.finale();
    hideNext();againBtn.hidden=false;
    setCap('Badge earned. Go tip a bike gently and watch its front wheel!');
  },true);
}},
];

/* ---------- question card ---------- */
const qcard=$('#qcard'),qtext=$('#qtext'),chipsEl=$('#chips'),repairEl=$('#repair');
function askQuestion(def){
  qcard.hidden=false;qcard.classList.remove('done','right');repairEl.textContent='';chipsEl.innerHTML='';
  qtext.textContent=def.q;
  const order=def.chips.map((c,i)=>i).sort(()=>Math.random()-.5);
  order.forEach(i=>{
    const c=def.chips[i];
    const b=document.createElement('button');b.className='chip';b.textContent=c.t;
    b.onclick=()=>{
      if(c.right){
        b.classList.add('right');snd.yay();buzz(20);
        chipsEl.querySelectorAll('button').forEach(x=>x.disabled=true);
        qcard.classList.add('done','right');
        requestAnimationFrame(()=>{if(innerWidth<=700&&innerHeight>480){const st=$('#stage').getBoundingClientRect(),ct=qcard.getBoundingClientRect(),top=hero.getBoundingClientRect().top;const H=Math.max(180,Math.round(innerWidth*.88));hero.style.top=Math.round(Math.max(20,ct.top+15-H))+'px';hero.style.height=H+'px';h3dFit()}});
        repairEl.innerHTML='';repairEl.appendChild(document.createTextNode(def.after));
        if(def.analogy){const an=document.createElement('span');an.className='an';an.textContent=def.analogy;repairEl.appendChild(an)}
        repairEl.classList.add('show');
        showNext(def.next,()=>{qcard.hidden=true;enter(step+1)});
      }else{
        b.classList.add('wrong');b.disabled=true;snd.nope();
        qcard.classList.add('done');
        repairEl.textContent=c.fix;repairEl.classList.add('show');
        requestAnimationFrame(()=>qcard.scrollTo({top:Math.max(0,chipsEl.offsetTop-8),behavior:'smooth'}));
      }
    };
    chipsEl.appendChild(b);
  });
}

/* ---------- engine ---------- */
const seen=new Set();
function enter(n){
  epoch++;clearTimeout(idleTimer);
  step=n;hideNext();againBtn.hidden=true;resetBtn.style.display='';
  qcard.hidden=true;coach('');hero.hidden=true;
  const def=cards[n];
  document.querySelectorAll('.tok').forEach(t=>t.classList.remove('cue','dim','done'));
  seen.add(n);
  buildRail(cards.length);paintRail(n,n);
  backBtn.disabled=n===0;
  scene.setAttribute('preserveAspectRatio',def.par||'xMidYMax meet');
  ['#gRide','#gSpin','#gTwist','#gTrail','#gLean','#gLoop','#gRides'].forEach(s2=>showG(s2,false));
  if(def.question){
    h3dShow('q');
    setCap('');hint('');
    setVB(vbFor(def),900);
    setTimeout(()=>askQuestion(def),full()?350:0);
  }else{
    setCap(def.cap);
    hint(def.guess||'');
    setVB(vbFor(def),n===0?0:900);{const gg=$('#gGround');if(gg)gg.setAttribute('transform',(def.desk&&innerWidth>=700&&innerHeight>480)?'translate(0 -44)':'')}
    def.build();
  }
  $('#scene').setAttribute('aria-label',def.cap||def.q);
}
function curEpoch(){return epoch}

enter(0);
})();
