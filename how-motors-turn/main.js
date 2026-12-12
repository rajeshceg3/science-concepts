/* How a Motor Spins — Story Cards. No build step, plain JS. */
(()=>{
'use strict';
const $=s=>document.querySelector(s), NS='http://www.w3.org/2000/svg';
const root=document.documentElement;

/* ---------- motion ---------- */
const mq=matchMedia('(prefers-reduced-motion: reduce)');
let motion=mq.matches?'calm':'full';
const full=()=>motion==='full';
let manual=false;try{const s=sessionStorage.getItem('em-mm');if(s){motion=s;manual=true}}catch(e){}
const qs=new URLSearchParams(location.search);if(qs.get('motion'))motion=qs.get('motion');
function setMotion(m){motion=m;root.dataset.motion=m;try{sessionStorage.setItem('em-mm',m)}catch(e){}}
setMotion(motion);
mq.addEventListener('change',e=>{if(!manual&&!qs.get('motion'))setMotion(e.matches?'calm':'full')});
$('#motion').onclick=()=>{manual=true;setMotion(full()?'calm':'full');buzz(10)};
function buzz(n){try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}}

/* ---------- sound ---------- */
let AC=null,muted=true;try{muted=localStorage.getItem('em-mute')!=='0'}catch(e){}
function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}if(AC&&AC.state==='suspended')AC.resume();return AC}
function tone(f0,f1,dur,type,gain,delay){if(muted)return;const c=ac();if(!c)return;const o=c.createOscillator(),g=c.createGain();o.type=type||'sine';const t=c.currentTime+(delay||0);o.frequency.setValueAtTime(Math.max(f0,1),t);o.frequency.exponentialRampToValueAtTime(Math.max(f1,1),t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain||.07,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+dur+.06)}
const snd={
  tick:()=>tone(1200,900,.06,'triangle',.05),
  snap:()=>{tone(220,70,.1,'square',.09);tone(1800,300,.07,'triangle',.05)},
  spark:()=>{tone(2200,2600,.05,'square',.045);tone(1400,2400,.08,'triangle',.04,.03)},
  nope:()=>{tone(170,140,.16,'sine',.06);tone(140,110,.2,'sine',.05,.14)},
  yay:()=>{tone(523,523,.12,'triangle',.06);tone(659,659,.12,'triangle',.06,.1);tone(784,784,.2,'triangle',.07,.2)},
  finale:()=>{[523,659,784,1047,784,1047].forEach((f,i)=>tone(f,f,.22,'triangle',.07,i*.13))},
  whirr:()=>tone(280,880,.55,'sawtooth',.04),
  hum:d=>{if(muted)return;const c=ac();if(!c)return;const o=c.createOscillator(),g=c.createGain(),l=c.createOscillator(),lg=c.createGain();o.type='triangle';o.frequency.value=140;l.type='sine';l.frequency.value=9;lg.gain.value=.02;const t=c.currentTime;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.05,t+.4);g.gain.setValueAtTime(.05,t+Math.max(.5,d-.5));g.gain.exponentialRampToValueAtTime(.0001,t+d);l.connect(lg);lg.connect(g.gain);o.connect(g);g.connect(c.destination);o.start(t);l.start(t);o.stop(t+d+.1);l.stop(t+d+.1)}
};
function paintMute(){$('#mute').classList.toggle('off',muted);$('#mute').setAttribute('aria-pressed',String(muted));$('#mute').setAttribute('aria-label',muted?'Sound is off, tap to unmute':'Sound is on, tap to mute')}
$('#mute').onclick=()=>{muted=!muted;try{localStorage.setItem('em-mute',muted?'1':'0')}catch(e){}paintMute();if(!muted)snd.tick()};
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
function confetti(x,y){if(!full())return;const cols=['#D94F3D','#3D6ED9','#C77B3F','#E8B23B','#4E8A37'];for(let i=0;i<16;i++){const a=Math.random()*6.283,v=30+Math.random()*70;const c=el('rect',{x:x-3,y:y-3,width:6,height:6,rx:1.5,fill:cols[i%5]},fx);const dx=Math.cos(a)*v,dy=Math.sin(a)*v*.6-46;const rot=Math.random()*360;tween(900+Math.random()*300,k=>{c.setAttribute('x',x-3+dx*k);c.setAttribute('y',y-3+dy*k+90*k*k);c.setAttribute('opacity',1-k*.9);c.setAttribute('transform',`rotate(${rot*k} ${x} ${y})`)}).then(()=>c.remove())}}
function poly(pts){const L=[0];for(let i=1;i<pts.length;i++)L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));const T=L[L.length-1];return k=>{const d=k*T;let i=1;while(i<L.length-1&&L[i]<d)i++;const a=pts[i-1],b=pts[i],u=(d-L[i-1])/((L[i]-L[i-1])||1);return[lerp(a[0],b[0],u),lerp(a[1],b[1],u)]}}
/* a CSS transform in an animation overrides the element's SVG transform attribute, so a node
   that carries its own translate jumps to the scene origin while it animates. Compose the
   attribute into every keyframe instead. */
function spin(node,frames,opts){
  const at=node.getAttribute&&node.getAttribute('transform');
  const fr=at?frames.map(f=>Object.assign({},f,{transform:at+' '+f.transform})):frames;
  return node.animate(fr,opts);
}
function boing(node,sx=1.1,sy=.9){
  if(!full()||!node.animate)return;
  const at=node.getAttribute&&node.getAttribute('transform');
  let pre='',post='';
  if(at){
    let cx=0,cy=0;
    try{const b=node.getBBox();cx=b.x+b.width/2;cy=b.y+b.height/2}catch(e){}
    pre=`translate(${cx}px,${cy}px) `;post=` translate(${-cx}px,${-cy}px)`;
    node.style.transformBox='view-box';node.style.transformOrigin='0 0';
  }
  const f=s=>`${at?at+' ':''}${pre}scale(${s})${post}`;
  node.animate([{transform:f(1)},{transform:f(`${sx},${sy}`),offset:.25},{transform:f(`${2-sx},${2-sy}`),offset:.55},{transform:f(1)}],{duration:620,easing:'cubic-bezier(.34,1.56,.64,1)'})}

/* ---------- tap targets (one delegated listener per element) ---------- */
let tapLock=false;
function setTap(sel,fn){const g=typeof sel==='string'?$(sel):sel;g._go=fn}
document.querySelectorAll('.tok').forEach(g=>{
  g.addEventListener('pointerup',()=>{if(tapLock||!g._go||g.classList.contains('done'))return;hideHintShake();buzz(8);g._go(g)});
  g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();if(tapLock||!g._go||g.classList.contains('done'))return;g._go(g)}});
});
function cue(sels){document.querySelectorAll('.tok').forEach(t=>{const on=!t.classList.contains('done')&&sels.some(s=>(typeof s==='string'?$(s):s)===t);t.classList.toggle('cue',on);t.classList.toggle('dim',sels.length>0&&!on&&!t.classList.contains('done'))})}

/* ---------- theme toggle ---------- */
try{const st=localStorage.getItem('hms-theme');if(st)document.documentElement.dataset.theme=st}catch(e){}
const MOON='<path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a7 7 0 0 0 9.5 9.5z"/>',SUN='<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>';
function themeIcon(){const d=document.documentElement.dataset.theme==='dark';const b=document.getElementById('theme');if(b){b.querySelector('svg').innerHTML=d?SUN:MOON;b.setAttribute('aria-label',d?'Switch to a light look':'Switch to a dark look')}}
themeIcon();window.addEventListener('DOMContentLoaded',themeIcon);
$('#theme').addEventListener('click',()=>{const d=document.documentElement.dataset.theme==='dark';document.documentElement.dataset.theme=d?'':'dark';try{localStorage.setItem('hms-theme',d?'':'dark')}catch(e){}themeIcon();snd.tick()});

/* ---------- rail (coil-loop progress) ---------- */
const railEl=$('#rail');
function buildRail(n){railEl.innerHTML='';for(let i=0;i<n;i++){const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','-12 -12 24 24');s.classList.add('st');s.innerHTML='<circle class="loop" r="8.4"/><circle class="hub" r="2.6"/>';railEl.appendChild(s)}}
function paintRail(cur,done){[...railEl.children].forEach((s,i)=>{s.classList.toggle('on',i<done);s.classList.toggle('now',i===cur)})}

/* ---------- coach note (named analogy + stated limit) ---------- */
const coachEl=$('#coach');
function coach(s){if(!s){coachEl.classList.remove('show');coachEl.textContent='';return}coachEl.textContent=s;coachEl.classList.add('show')}

/* ---------- caption / hint / dock ---------- */
function setCap(s){const c=$('#cap');c.classList.toggle('big',s.length>0&&s.length<=40);c.innerHTML='';s.split(' ').forEach((w,i)=>{const sp=document.createElement('span');sp.style.setProperty('--i',i);sp.textContent=w+' ';c.appendChild(sp)})}
function hint(s){const h=$('#hint');if(!s){h.classList.remove('show');return}h.textContent=s;h.classList.add('show')}
function hideHintShake(){$('#hint').classList.remove('shake')}
function shakeHint(){const h=$('#hint');h.classList.remove('shake');void h.offsetWidth;h.classList.add('shake')}
const nextBtn=$('#next'),backBtn=$('#back'),againBtn=$('#again'),resetBtn=$('#reset');
function showNext(label,fn,finaleStyle){
  const def=cards[step];if(def&&!def.question&&def.analogy)coach(def.analogy);
  nextBtn.hidden=false;nextBtn.classList.remove('cue','done-all');
  resetBtn.style.display=finaleStyle?'none':'';
  if(finaleStyle)nextBtn.classList.add('done-all');
  nextBtn.querySelector('.lbl').textContent=label;
  nextBtn.onclick=()=>{snd.tick();buzz(10);nextBtn.classList.remove('cue');fn()};
  nextBtn.classList.add('pop','cue');
  {const hh=$('#hint');hh.style.transition='none';hh.classList.remove('show');hh.style.opacity='0';void hh.offsetWidth;hh.style.transition='';hh.style.opacity=''}
  nextBtn.focus({preventScroll:true});
}
function hideNext(){nextBtn.hidden=true;nextBtn.onclick=null}
againBtn.onclick=()=>{snd.tick();enter(0)};
let resetArmed=false,resetTimer=0;
resetBtn.onclick=()=>{if(!resetArmed){resetArmed=true;resetBtn.classList.add('armed');resetTimer=setTimeout(()=>{resetArmed=false;resetBtn.classList.remove('armed')},2600)}else{clearTimeout(resetTimer);resetArmed=false;resetBtn.classList.remove('armed');snd.tick();enter(0)}};
backBtn.onclick=()=>{if(step>0){snd.tick();enter(step-1)}};
window.addEventListener('keydown',e=>{
  if(!$('#sheet').hidden){if(e.key==='Escape')closeSheet();return}
  if(e.shiftKey||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key==='ArrowRight'){
    if(cards[step]&&cards[step].finale)return;
    if(tapLock&&nextBtn.hidden)return;
    if(!nextBtn.hidden){e.preventDefault();nextBtn.click()}
    else if(qcard.hidden&&!tapLock){
      const ts=[...document.querySelectorAll('.tok')].filter(t=>t._go&&!t.classList.contains('done')&&t.closest('.cardG.vis'));
      const t=ts.find(x=>x.classList.contains('cue'))||ts[0];
      if(t){e.preventDefault();hideHintShake();t._go(t)}
    }
  }
  else if(e.key==='ArrowLeft'&&step>0){e.preventDefault();backBtn.click()}
},true);

/* ---------- about sheet ---------- */
function openSheet(){$('#sheet').hidden=false;$('#sheetCard').focus()}
function closeSheet(){$('#sheet').hidden=true;$('#info').focus()}
$('#info').onclick=openSheet;$('#btnCloseSheet').onclick=closeSheet;
$('#qback').onclick=()=>{snd.tick();qcard.hidden=true;enter(step-1)};
$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet')closeSheet()});

/* ---------- viewBox ---------- */
const scene=$('#scene');
let vb=[20,40,360,480];
function qVB(def){if(innerWidth>600||innerHeight<=480)return def.vb;const r=scene.getBoundingClientRect();const ar=$('#app').getBoundingClientRect();const pad=Math.max(0,64-r.top);const bud=ar.height*0.46-r.top-pad-8;const s=Math.min(r.width/320,bud/420);const w=r.width/s,h=r.height/s;return [200-w/2,40-pad/s,w,h]}
function setVB(t,ms=900){const rc=$('#vbClipRect');const DK=innerWidth>=1000&&innerHeight>=561;const X=DK?[-300,-150,600,300]:t[3]===150&&t[2]===400?[-100,-70,200,150]:t[2]===210?[-100,-70,200,160]:t[2]===260?[-100,-50,200,100]:t[2]===270?[-200,-200,400,400]:(t[2]===308||t[2]===320)?[-200,0,400,0]:[0,0,0,0];rc.setAttribute('x',t[0]+X[0]);rc.setAttribute('y',t[1]+X[1]);rc.setAttribute('width',t[2]+X[2]);rc.setAttribute('height',t[3]+X[3]);const f=vb.slice();return tween(ms,k=>{const v=f.map((x,i)=>lerp(x,t[i],k));scene.setAttribute('viewBox',v.join(' '));vb=v},ease.io).then(()=>{vb=t.slice();scene.setAttribute('viewBox',t.join(' '))})}
function showG(sel,on){const g=$(sel);g.style.opacity=on?1:0;g.style.pointerEvents=on?'':'none';g.classList.toggle('vis',!!on)}

/* ---------- winding ticks on the coil ---------- */
(()=>{const w=$('#wind');for(let i=0;i<10;i++){const a=i/10*Math.PI*2;el('line',{x1:Math.cos(a)*48,y1:Math.sin(a)*48,x2:Math.cos(a)*60,y2:Math.sin(a)*60},w)}})();

/* ---------- card state helpers ---------- */
let step=-1,idleTimer=0;
function armIdle(fn){clearTimeout(idleTimer);idleTimer=setTimeout(()=>{fn&&fn()},7000)}
function setRot(g,deg){g.setAttribute('transform',`translate(200 262) rotate(${deg})`)}

/* ================================================================
   CARDS
================================================================ */
const VB_FULL=[20,40,360,480];
/* ---------- helpers for the circuit card ---------- */
const LOOP=poly([[76,252],[90,238],[130,252],[150,290],[176,300],[210,318],[210,344],[210,380],[120,378],[76,352],[76,344],[76,300],[76,252]]);
let flowDir=0,flowOn=false;
function flowStop(){flowOn=false;flowDir=0;$('#amps').innerHTML=''}
function flowStart(dir){
  flowDir=dir;if(flowOn)return;flowOn=true;
  const my=epoch,amps=$('#amps');amps.innerHTML='';
  const dots=[];for(let i=0;i<4;i++)dots.push(el('circle',{r:4.5,fill:'#F2B33D'},amps));
  let ph=0,last=performance.now();
  const place=()=>dots.forEach((d,i)=>{const p=LOOP(((ph+i/4)%1+1)%1);d.setAttribute('cx',p[0]);d.setAttribute('cy',p[1])});
  place();
  (function f(n){if(epoch!==my||!flowOn){return}const dt=Math.min(50,n-last);last=n;if(full())ph+=flowDir*dt*0.00038;place();requestAnimationFrame(f)})(last);
}
function setBatt(rev){$('#bPlus').textContent=rev?'\u2212':'+';$('#bMinus').textContent=rev?'+':'\u2212'}
function setChips(rev){
  const n=$('#chipN'),s=$('#chipS');
  n.textContent=rev?'S':'N';s.textContent=rev?'N':'S';
  n.style.fill=rev?'#3D6ED9':'#D94F3D';s.style.fill=rev?'#D94F3D':'#3D6ED9';
}
function circuitReset(on,rev){
  flowStop();
  $('#wireTipDot').setAttribute('cx',on?76:140);$('#wireTipDot').setAttribute('cy',on?252:292);
  $('#coilGlow').setAttribute('opacity',0);$('#coilField').setAttribute('opacity',0);
  $('#chipN').setAttribute('opacity',0);$('#chipS').setAttribute('opacity',0);
  $('#needle').setAttribute('transform','');setBatt(!!rev);setChips(!!rev);
  $('#compass').setAttribute('opacity',0);
}
function motorLabel(r){
  const L=$('#motorLabels');L.setAttribute('opacity',1);
  const gL=el('g',{opacity:0},L);
  el('line',{x1:r.lx??r.x+(r.anchor==='end'?-2:2),y1:r.ly??r.y+50,x2:r.tx,y2:r.ty,stroke:'#5B6670','stroke-width':1.6,'stroke-dasharray':'2 4'},gL);
  const t1=el('text',{x:r.x,y:r.y,class:'mlabel small','text-anchor':r.anchor},gL);t1.textContent=r.lead;
  const t2=el('text',{x:r.x,y:r.y+34,class:'mlabel','text-anchor':r.anchor},gL);
  const s2=el('tspan',{class:'real'},t2);s2.textContent=r.name;
  const b1=t1.getBBox(),b2=t2.getBBox();const px0=Math.min(b1.x,b2.x)-10,py0=Math.min(b1.y,b2.y)-8,px1=Math.max(b1.x+b1.width,b2.x+b2.width)+10,py1=Math.max(b1.y+b1.height,b2.y+b2.height)+8;
  el('rect',{x:px0,y:py0,width:px1-px0,height:py1-py0,rx:10,fill:'#000'},$('#motorFieldHoles'));
  gL.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:600,easing:'cubic-bezier(.22,1,.36,1)',fill:'forwards'});
  snd.tick();
}

function buildPills(){
  const P=$('#pills');P.innerHTML='';
  [{t:'coil',x:118,y:196,lx:150,ly:214,tx:194,ty:250},{t:'compass',x:300,y:240,lx:314,ly:254,tx:322,ty:276}].forEach(d=>{
    const g=el('g',{},P);
    const ln=el('line',{x1:d.lx,y1:d.ly,x2:d.tx,y2:d.ty,stroke:'#5B6670','stroke-width':1.6,'stroke-dasharray':'2 4'},g);
    const rc=el('rect',{rx:10,fill:'#FFFDF7',stroke:'#C9CFD4','stroke-width':1.5},g);
    const t=el('text',{x:d.x,y:d.y,class:'mlabel small','text-anchor':'middle'},g);t.textContent=d.t;
    const b=t.getBBox();rc.setAttribute('x',b.x-9);rc.setAttribute('y',b.y-5);rc.setAttribute('width',b.width+18);rc.setAttribute('height',b.height+10);
  });
}

function fitText(){
  document.querySelectorAll('#app svg text, #app svg tspan').forEach(e=>{
    if(e.tagName==='tspan'&&e.parentNode.tagName==='text')return;
    e.style.fontSize='';e.removeAttribute('font-size');
    const base=parseFloat(getComputedStyle(e).fontSize);
    const m=e.getScreenCTM&&e.getScreenCTM();if(!m||!base)return;
    const sc=Math.hypot(m.a,m.b);if(!sc)return;
    if(base*sc<15){const v=(15.4/sc).toFixed(2);e.style.fontSize=v+'px';e.setAttribute('font-size',v)}
  });
}
setInterval(fitText,120);
try{new MutationObserver(()=>fitText()).observe(scene,{attributes:true,attributeFilter:['viewBox']});
new MutationObserver(()=>fitText()).observe(scene,{childList:true,subtree:true})}catch(e){}
addEventListener('resize',fitText);
function magReset(){
  $('#magFixed').style.opacity=1;$('#magFixedShadow').style.opacity=1;$('#magField').setAttribute('opacity',0);
  const r=$('#lRects').children;r[0].setAttribute('fill','#D94F3D');r[1].setAttribute('fill','#3D6ED9');
  $('#lN').textContent='N';$('#lS').textContent='S';$('#lN').style.opacity=1;$('#lS').style.opacity=1;
}

const cards=[

/* 0 — cover: the toy car */
{vb:[60,236,280,150],par:'xMidYMid meet',cap:'A toy car zooms. What turns its wheels?',guess:'Tap the car.',next:'Next',
 build(){
  showG('#gCar',true);cue(['#carAll']);
  setTap('#carAll',async g=>{
    g.classList.add('done');cue([]);snd.whirr();
    const body=$('#carBody'),wa=$('#wheelA'),wb=$('#wheelB');
    const spin=tween(1600,k=>{const r=k*1440;wa.setAttribute('transform',`rotate(${r} 164 330)`);wb.setAttribute('transform',`rotate(${r} 236 330)`)},ease.lin);
    await tween(700,k=>{const x=150*ease.out(k);body.setAttribute('transform',`translate(${x} 0)`)});
    [140,160,180].forEach((x,i)=>setTimeout(()=>burst(x,336,'#D8C49C',4,16),i*90));
    await wait(260);
    await tween(600,k=>{body.setAttribute('transform',`translate(${150*(1-ease.io(k))} 0)`)});
    await spin;
    boing($('#carAll'),1.04,.96);
    showNext('Next',()=>enter(1));
  });
  armIdle(()=>{cue(['#carAll'])});
}},

/* 1 — a magnet has two ends */
{vb:[10,160,400,150],vbD:[75,172,270,126],vbM:[90,178,210,90],vbS:[70,172,260,112],par:'xMidYMid meet',cap:'What can push and pull without touching? A magnet, with two ends: N and S.',guess:'Tap the magnet.',next:'Do magnets always pull?',
 build(){
  showG('#gMagnets',true);magReset();
  $('#magFixed').style.opacity=0;$('#magFixedShadow').style.opacity=0;
  const inner=$('#magLooseInner'),sh=$('#magLooseShadow');
  inner.setAttribute('transform','translate(200 250)');sh.setAttribute('cx',200);
  $('#lN').style.opacity=0;$('#lS').style.opacity=0;
  cue(['#magLoose']);
  setTap('#magLoose',async g=>{
    g.classList.add('done');cue([]);
    snd.snap();
    $('#lN').style.opacity=1;boing(inner,1.04,.97);await wait(450);
    $('#lS').style.opacity=1;snd.tick();boing(inner,1.04,.97);
    await wait(700);
    showNext('Next',()=>enter(2));
  });
  armIdle(()=>{cue(['#magLoose'])});
}},

/* 2 — opposite ends pull */
{vb:[10,160,400,150],par:'xMidYMid meet',cap:'Do magnets always pull? No: opposite ends, N and S, snap together.',guess:'Tap the loose magnet.',next:'And matching ends?',
 build(){
  showG('#gMagnets',true);magReset();
  const inner=$('#magLooseInner'),sh=$('#magLooseShadow');
  inner.setAttribute('transform','translate(320 250)');sh.setAttribute('cx',320);
  cue(['#magLoose']);
  setTap('#magLoose',async g=>{
    g.classList.add('done');cue([]);
    await tween(640,k=>{const x=lerp(320,244,ease.back(k));inner.setAttribute('transform',`translate(${x} 250)`);sh.setAttribute('cx',x)});
    snd.snap();burst(182,250,'#E8B23B');
    $('#magField').setAttribute('opacity',1);
    boing($('#magFixed'),1.03,.97);boing(inner,1.03,.97);
    await wait(600);
    showNext('Next',()=>enter(3));
  });
  armIdle(()=>{cue(['#magLoose'])});
}},

/* 3 — matching ends push */
{vb:[10,160,400,150],par:'xMidYMid meet',cap:'What about matching ends? S and S shove apart.',guess:'Tap the loose magnet.',next:'Can electricity do this?',
 build(){
  showG('#gMagnets',true);magReset();
  const r=$('#lRects').children;r[0].setAttribute('fill','#3D6ED9');r[1].setAttribute('fill','#D94F3D');
  $('#lN').textContent='S';$('#lS').textContent='N';
  const inner=$('#magLooseInner'),sh=$('#magLooseShadow');
  inner.setAttribute('transform','translate(250 250)');sh.setAttribute('cx',250);
  cue(['#magLoose']);
  setTap('#magLoose',async g=>{
    g.classList.add('done');cue([]);
    snd.snap();
    await tween(520,k=>{const x=lerp(250,336,ease.out(k));inner.setAttribute('transform',`translate(${x} 250)`);sh.setAttribute('cx',x)});
    burst(190,250,'#E8B23B',5,14);
    boing($('#magFixed'),.97,1.03);
    await wait(600);
    showNext('Next',()=>enter(4));
  });
  armIdle(()=>{cue(['#magLoose'])});
}},

/* 4 — current */
{vb:[20,150,360,284],cap:'What does electricity do in a wire? It flows round and round: that flow is called current.',guess:'Tap the loose wire end.',next:'Can a flow pull?',
 build(){
  showG('#gCoil2',true);circuitReset(false);
  $('#pills').setAttribute('opacity',0);$('#compShadow').setAttribute('opacity',0);
  cue(['#wireTip']);
  setTap('#wireTip',async g=>{
    g.classList.add('done');cue([]);tapLock=true;
    const tip=$('#wireTipDot');
    const f=poly([[140,292],[110,270],[90,256],[76,252]]);
    await tween(650,k=>{const p=f(k);tip.setAttribute('cx',p[0]);tip.setAttribute('cy',p[1])},ease.io);
    snd.snap();burst(76,252,'#E8B23B');snd.spark();
    flowStart(1);
    await wait(2200);tapLock=false;
    showNext('Next',()=>enter(5));
  });
  armIdle(()=>{cue(['#wireTip'])});
}},

/* 5 — a coil with current is a magnet */
{vb:[20,150,360,284],cap:'Can flowing current pull like a magnet? Yes: a coil with current pulls the compass needle, so it has an N end and an S end.',guess:'Tap the loose wire end.',next:'Flip the battery?',
 analogy:'Electric current always makes a magnet. A coil adds up its pull.',
 build(){
  showG('#gCoil2',true);circuitReset(false);
  $('#compass').setAttribute('opacity',1);$('#pills').setAttribute('opacity',1);$('#compShadow').setAttribute('opacity',1);
  cue(['#wireTip']);
  setTap('#wireTip',async g=>{
    g.classList.add('done');cue([]);tapLock=true;
    const tip=$('#wireTipDot');
    const f=poly([[140,292],[110,270],[90,256],[76,252]]);
    await tween(650,k=>{const p=f(k);tip.setAttribute('cx',p[0]);tip.setAttribute('cy',p[1])},ease.io);
    snd.snap();burst(76,252,'#E8B23B');snd.spark();
    $('#coilGlow').setAttribute('opacity',.9);$('#coilField').setAttribute('opacity',1);
    flowStart(1);
    await tween(800,k=>{$('#needle').setAttribute('transform',`rotate(${52*ease.back(k)} 322 306)`)});
    $('#chipN').setAttribute('opacity',1);$('#chipS').setAttribute('opacity',1);
    boing($('#coil2'),1.05,.97);
    await wait(1200);tapLock=false;
    showNext('Next',()=>enter(6));
  });
  armIdle(()=>{cue(['#wireTip'])});
}},

/* 6 — reversing the current swaps the ends */
{vb:[-6,150,388,284],cap:'What if we turn the battery around? The coil’s N and S ends swap.',guess:'Tap the battery.',next:'So what pulls the coil?',
 build(){
  showG('#gCoil2',true);circuitReset(true);
  $('#pills').setAttribute('opacity',1);$('#compShadow').setAttribute('opacity',1);
  $('#compass').setAttribute('opacity',1);setBatt(false);setChips(false);
  $('#batt').classList.add('live');
  $('#coilGlow').setAttribute('opacity',.9);$('#coilField').setAttribute('opacity',1);
  $('#needle').setAttribute('transform','rotate(52 322 306)');
  $('#chipN').setAttribute('opacity',1);$('#chipS').setAttribute('opacity',1);
  flowStart(1);
  cue(['#batt']);
  setTap('#batt',async g=>{
    g.classList.add('done');cue([]);tapLock=true;snd.spark();
    flowDir=-1;setBatt(true);setChips(true);
    await tween(800,k=>{$('#needle').setAttribute('transform',`rotate(${lerp(52,-52,ease.io(k))} 322 306)`)});
    boing($('#coil2'),1.05,.97);
    await wait(1500);tapLock=false;
    showNext('Next',()=>enter(7));
  });
  armIdle(()=>{cue(['#batt'])});
}},

/* 7 — the coil twists and gets stuck */
{vb:[40,50,320,427],cap:'What happens when the coil sits by the magnet? Opposite ends pull it round half a turn, until N meets S. Then it stops.',guess:'Tap the coil.',next:'Why did it stop?',
 analogy:'Then it stops. A real motor has many coils; ours has one.',
 build(){
  showG('#gMotor',true);$('#streaks').setAttribute('opacity',0);$('#motorLabels').innerHTML='';$('#motorLabels').setAttribute('opacity',0);$('#motorFieldHoles').innerHTML='';
  const rot=$('#coilRot');
  rot.setAttribute('transform','translate(200 262) rotate(0)');
  $('#poleA').setAttribute('stroke','#D94F3D');$('#poleB').setAttribute('stroke','#3D6ED9');
  cue(['#coilSpin']);
  setTap('#coilSpin',async g=>{
    g.classList.add('done');cue([]);
    await tween(1100,k=>{setRot(rot,-90*ease.out(k))});
    await tween(320,k=>{setRot(rot,-90-6*Math.sin(k*Math.PI))},ease.io);
    snd.snap();burst(200,322,'#8A8F98',5,18);
    await wait(600);
    showNext('Next',()=>enter(8));
  });
  armIdle(()=>{cue(['#coilSpin'])});
}},

/* 8 — question: turn the battery around at the stuck spot */
{question:true,vb:[40,40,320,420],vbD:[40,49,320,420],par:'xMidYMin meet',
 q:'The coil is stuck. What if we turn the battery around right now?',
 chips:[
  {t:'Its ends swap, so it turns again.',right:true},
  {t:'Nothing changes.',fix:'Turning the battery around swaps the coil’s ends.'},
  {t:'It stays stuck for good.',fix:'The ends swap, so matching ends push it on.'},
 ],
 after:'Yes. The swapped ends now face matching ends, and matching ends push.',
 next:'Next'},

/* 9 — the swapper turns the current round */
{vb:[56,22,308,482],vbL:[56,50,308,430],cap:'Who flips the battery every half turn on its own? This part does: the swapper. It turns the current around every half turn.',guess:'Tap the coil.',next:'So it keeps spinning?',
 build(){
  ['#ringTop','#ringBot'].forEach(q=>$(q).classList.add('rg'));
  showG('#gMotor',true);
  const rot=$('#coilRot');setRot(rot,-90);
  $('#poleA').setAttribute('stroke','#D94F3D');$('#poleB').setAttribute('stroke','#3D6ED9');
  const g=$('#coilSpin');g.classList.remove('done');cue(['#coilSpin']);
  setTap('#coilSpin',async()=>{
    if(g.classList.contains('done'))return;
    g.classList.add('done');cue([]);snd.spark();
    burst(200,279,'#E8B23B',6,20);burst(200,245,'#E8B23B',6,20);
    $('#poleA').setAttribute('stroke','#3D6ED9');$('#poleB').setAttribute('stroke','#D94F3D');
    await tween(1000,k=>{setRot(rot,lerp(-90,-270,ease.io(k)))});
    await tween(300,k=>{setRot(rot,-270-5*Math.sin(k*Math.PI))},ease.io);
    snd.snap();
    $('#motorFieldHoles').innerHTML='';
    await wait(900);
    showNext('Next',()=>enter(10));
  });
  armIdle(()=>{cue(['#coilSpin'])});
}},

/* 10 — spin */
{vb:[40,22,320,482],cap:'How does a motor keep spinning? The swapper flips the current every half turn: flip, pull, flip, pull. A motor!',guess:'Tap the coil.',next:'Where are motors hiding?',
 analogy:'Real motors warm up and batteries run down. Ours never tires.',
 build(){
  showG('#gMotor',true);$('#motorLabels').innerHTML='';$('#motorLabels').setAttribute('opacity',0);$('#motorFieldHoles').innerHTML='';
  const rot=$('#coilRot');setRot(rot,-270);
  $('#poleA').setAttribute('stroke','#3D6ED9');$('#poleB').setAttribute('stroke','#D94F3D');
  const g=$('#coilSpin');g.classList.remove('done');cue(['#coilSpin']);
  setTap('#coilSpin',async()=>{
    if(g.classList.contains('done'))return;
    g.classList.add('done');cue([]);hint('');snd.hum(4.5);
    let angle=-270,dur=750;
    for(let i=0;i<3;i++){
      snd.spark();burst(200,279,'#E8B23B',4,14);
      const pa=$('#poleA'),pb=$('#poleB');
      const ca=pa.getAttribute('stroke');pa.setAttribute('stroke',pb.getAttribute('stroke'));pb.setAttribute('stroke',ca);
      const from=angle;angle-=180;
      await tween(dur,k=>{setRot(rot,lerp(from,angle,ease.io(k)))});
      dur=Math.max(300,dur-180);
    }
    const streaks=$('#streaks');streaks.setAttribute('opacity',.8);
    let speed=2.4;const t0=performance.now();let a2=angle;
    await new Promise(res=>{(function f(n){if(epoch!==curEpoch())return res();const dt=Math.min(50,n-(f.p||n));f.p=n;a2-=speed*dt/16.7*2.2;setRot(rot,a2);speed=Math.min(9,speed+ .06);if(n-t0>2200)return res();requestAnimationFrame(f)})(t0)});
    streaks.setAttribute('opacity',0);
    const t1=performance.now();
    (function f(n){if(epoch!==curEpoch())return;const dt=Math.min(50,n-(f.p||n));f.p=n;a2-=1.1*dt/16.7*2.2;setRot(rot,a2);requestAnimationFrame(f)})(t1);
    $('#motorFieldHoles').innerHTML='';
    await wait(800);
    showNext('Next',()=>enter(11));
  });
  armIdle(()=>{cue(['#coilSpin'])});
}},

/* 11 — motors hide everywhere */
{vb:[20,150,360,300],cap:'Where are motors hiding? Fans, toy cars and mixers each hide a motor.',guess:'Tap each one.',next:'Next',
 analogy:'Not everything that spins has a motor. A wind-up toy uses a spring.',
 build(){
  showG('#gShelf',true);
  const badges=$('#badges');badges.innerHTML='';$('#shelfTicks').innerHTML='';
  const items=[
    {sel:'#fan',x:95,y:200,run(){spin($('#fanBlades'),[{transform:'rotate(0)'},{transform:'rotate(1080deg)'}],{duration:full()?1500:1,easing:'cubic-bezier(.22,1,.36,1)'});snd.whirr()}},
    {sel:'#miniCar',x:200,y:236,run(){$('#miniCar').animate([{transform:'translateX(0)'},{transform:'translateX(14px)'},{transform:'translateX(-8px)'},{transform:'translateX(0)'}],{duration:full()?900:1,easing:'cubic-bezier(.34,1.56,.64,1)'});snd.whirr()}},
    {sel:'#mixer',x:302,y:196,run(){spin($('#mixSwirl'),[{transform:'rotate(0)'},{transform:'rotate(720deg)'}],{duration:full()?1300:1,easing:'cubic-bezier(.22,1,.36,1)'});snd.whirr()}},
  ];
  const ticks=$('#shelfTicks');
  items.forEach((it,i)=>{const tg=el('g',{transform:`translate(${170+i*30} 362)`},ticks);
    el('circle',{r:8,fill:'none',stroke:'rgba(43,42,38,.18)','stroke-width':2.5,class:'tickRing'},tg);
    el('circle',{r:2.5,fill:'rgba(43,42,38,.18)',class:'tickDot'},tg);});
  let done=0;
  items.forEach((it,i)=>{
    const g=$(it.sel);g.classList.remove('done');
    setTap(it.sel,()=>{
      if(g.classList.contains('done'))return;
      g.classList.add('done');it.run();burst(it.x,it.y+60,'#E8B23B',6,20);
      const b=el('g',{transform:`translate(${it.x} ${it.y})`,opacity:0},badges);
      el('circle',{r:14,fill:'rgba(247,240,225,.92)'},b);
      el('circle',{r:10,fill:'none',stroke:'#C77B3F','stroke-width':3},b);
      el('circle',{r:3,fill:'#8C4A1F'},b);
      b.animate([{opacity:0,transform:'scale(.4)'},{opacity:1,transform:'scale(1)'}],{duration:600,easing:'cubic-bezier(.34,1.56,.64,1)',fill:'forwards'});
      const tk=ticks.children[done];tk.querySelector('.tickRing').setAttribute('stroke','#C77B3F');tk.querySelector('.tickDot').setAttribute('fill','#8C4A1F');
      done++;{const rest=items.filter(x=>!$(x.sel).classList.contains('done')).map(x=>x.sel);cue(rest.slice(0,1))}
      if(done===items.length){cue([]);snd.yay();showNext('Next',()=>enter(12))}
    });
  });
  cue([items[0].sel]);
  armIdle(()=>{const rest=items.filter(x=>!$(x.sel).classList.contains('done')).map(x=>x.sel);cue(rest.slice(0,1))});
}},

/* 12 — finale */
{vb:[100,92,270,370],par:'xMidYMid meet',cap:'You built a motor!',finale:true,
 guess:'',
 analogy:'Current makes a magnet. The swapper flips it.',
 build(){
  showG('#gMotor',true);$('#streaks').setAttribute('opacity',.5);
  const rot=$('#coilRot');
  $('#poleA').setAttribute('stroke','#D94F3D');$('#poleB').setAttribute('stroke','#3D6ED9');
  snd.finale();
  let a=0;const t0=performance.now();const my=curEpoch();
  (function f(n){if(curEpoch()!==my)return;const dt=Math.min(50,n-(f.p||n));f.p=n;a-=3.4*dt/16.7*2.2;setRot(rot,a);requestAnimationFrame(f)})(t0);
  [0,400,900].forEach(d=>setTimeout(()=>confetti(200,262),full()?d:0));
  againBtn.hidden=false;againBtn.textContent='Start again';
  showNext('I made a motor!',()=>{
    confetti(200,262);confetti(140,200);confetti(260,320);snd.finale();
    setCap('Badge earned. Go find a motor humming near you!');
    showNext('Play again',()=>enter(0));nextBtn.classList.remove('done-all');coach('');againBtn.hidden=true;
  },true);
}},
];

/* ---------- question card ---------- */
const qcard=$('#qcard'),qtext=$('#qtext'),chipsEl=$('#chips'),repairEl=$('#repair');
function askQuestion(def){
  qcard.hidden=false;qcard.classList.remove('done','solved');repairEl.textContent='';chipsEl.innerHTML='';
  qtext.textContent=def.q;
  const order=def.chips.map((c,i)=>i).sort(()=>Math.random()-.5);
  order.forEach(i=>{
    const c=def.chips[i];
    const b=document.createElement('button');b.className='chip';b.textContent=c.t;
    b.onclick=()=>{
      if(c.right){
        b.classList.add('right');snd.yay();buzz(20);qcard.classList.add('solved');
        chipsEl.querySelectorAll('button').forEach(x=>x.disabled=true);
        qcard.classList.add('done');
        coach(def.analogy?def.after+' '+def.analogy:def.after);
        repairEl.innerHTML='';repairEl.appendChild(document.createTextNode(def.after));
        if(def.analogy){const an=document.createElement('span');an.className='an';an.textContent=def.analogy;repairEl.appendChild(an)}
        repairEl.classList.add('show');
        showNext(def.next,()=>{qcard.hidden=true;enter(step+1)});
      }else{
        b.classList.add('wrong');b.disabled=true;snd.nope();
        qcard.classList.add('done');coach(c.fix);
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
  step=n;hideNext();againBtn.hidden=true;document.getElementById('app').classList.toggle('fin',!!cards[n].finale);['#ringTop','#ringBot'].forEach(q=>{const e=$(q);if(e)e.classList.remove('rg')});resetBtn.style.display='';
  qcard.hidden=true;coach('');
  const def=cards[n];
  document.querySelectorAll('.tok').forEach(t=>t.classList.remove('cue','dim','done'));$('#batt').classList.remove('live');
  $('#motorLabels').innerHTML='';$('#motorLabels').setAttribute('opacity',0);$('#motorFieldHoles').innerHTML='';
  seen.add(n);
  buildRail(cards.length);paintRail(n,n);
  backBtn.disabled=n===0;
  scene.setAttribute('preserveAspectRatio',def.par||'xMidYMax meet');
  if(def.question){
    ['#gCar','#gMagnets','#gCoil2','#gShelf'].forEach(s2=>showG(s2,false));
    showG('#gMotor',true);
    $('#streaks').setAttribute('opacity',0);$('#motorLabels').innerHTML='';$('#motorLabels').setAttribute('opacity',0);$('#motorFieldHoles').innerHTML='';
    const rot=$('#coilRot');setRot(rot,-90);
    $('#poleA').setAttribute('stroke','#D94F3D');$('#poleB').setAttribute('stroke','#3D6ED9');
    setCap('');hint('');
    setVB((innerHeight<=480&&innerWidth>innerHeight&&def.vbL)||(innerWidth>=1000&&innerHeight>=561&&def.vbD)||qVB(def),900);
    setTimeout(()=>askQuestion(def),full()?350:0);
  }else{
    ['#gCar','#gMagnets','#gCoil2','#gMotor','#gShelf'].forEach(s2=>showG(s2,false));
    setCap(def.cap);
    hint(def.guess||'');
    setVB((innerHeight<=480&&innerWidth>innerHeight&&def.vbL)||(innerWidth>=1000&&innerHeight>=561&&def.vbD)||(innerWidth<=600&&innerHeight>480&&((innerWidth<=360&&def.vbS)||def.vbM))||def.vb,n===0?0:900);
    def.build();
  }
  $('#scene').setAttribute('aria-label',def.cap||def.q);
}
function curEpoch(){return epoch}

enter(0);
})();
