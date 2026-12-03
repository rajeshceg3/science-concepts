'use strict';
const $=s=>document.querySelector(s),NS='http://www.w3.org/2000/svg';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
function el(tag,at,parent){const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);if(parent)parent.appendChild(e);return e}
const ease={out:k=>1-Math.pow(1-k,3),io:k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2};
function tween(ms,fn,ez=ease.out){return new Promise(res=>{if(RM){fn(1);return res()}const t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/ms);fn(ez(k));k<1?requestAnimationFrame(f):res()})(t0)})}
const scene=$('#scene'),gFar=$('#gFar'),gClose=$('#gClose'),gPanel=$('#gPanel'),gTop=$('#gTop');

/* ---------- stars ---------- */
(()=>{const g=$('#stars');let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<70;i++){el('circle',{cx:-150+r()*700,cy:-100+r()*480,r:.6+r()*1.3,fill:'#fff',opacity:.25+r()*.6},g)}})();

/* ---------- far scene ---------- */
const L={x:70,y:330},SHIP={x:336,y:400};
const far={};
(()=>{const g=gFar;
 el('circle',{cx:250,cy:150,r:30,fill:'#F3EBD2',opacity:.92},g);el('circle',{cx:300,cy:88,r:34,fill:'#14264A',opacity:.0},g);
 el('rect',{x:-600,y:400,width:1600,height:1200,fill:'url(#gSea)'},g);
 for(let i=0;i<9;i++)el('path',{d:`M${150+i*38} ${414+(i%3)*14} q12 -5 24 0`,stroke:'#3C5C92',fill:'none','stroke-width':2,'stroke-linecap':'round',opacity:.7},g);
 far.rays=el('g',{},g);far.beam=el('polygon',{points:`74,324 74,336 700,406 700,278`,fill:'url(#gBeam)',opacity:0},g);
 el('path',{d:'M10 432 L28 406 L56 396 L86 396 L116 408 L140 432 Z',fill:'#1C2338'},g);
 el('path',{d:'M62 347 L78 347 L83 400 L57 400 Z',fill:'#ECE8DB'},g);
 el('path',{d:'M60.5 362 L79.5 362 L80.6 374 L59.4 374 Z',fill:'#C9503E'},g);
 el('rect',{x:54,y:342,width:32,height:6,rx:2,fill:'#2B3350'},g);
 el('rect',{x:60,y:316,width:20,height:26,rx:2,fill:'#FFE7A0',opacity:.95},g);
 el('path',{d:'M56 316 L70 300 L84 316 Z',fill:'#C9503E'},g);
 far.glow=el('circle',{cx:L.x,cy:L.y,r:34,fill:'url(#gGlow)',opacity:.9},g);
 far.halo=el('g',{class:'tap'},g);el('circle',{cx:L.x,cy:L.y,r:30,class:'halo'},far.halo);el('circle',{cx:L.x,cy:L.y,r:34,fill:'transparent','pointer-events':'all',class:'hit'},far.halo);
 // ship
 far.ship=el('g',{},g);
 el('path',{d:'M318 396 L354 396 L348 408 L324 408 Z',fill:'#2A2F45'},far.ship);
 el('rect',{x:335,y:352,width:2.4,height:44,fill:'#8C93A8'},far.ship);
 el('path',{d:'M339 356 L339 388 L352 388 Z',fill:'#E8E4D6'},far.ship);
 el('path',{d:'M334 360 L334 388 L322 388 Z',fill:'#CFCABB'},far.ship);
 far.win=el('circle',{cx:336,cy:402,r:9,fill:'url(#gGlow)',opacity:0},far.ship);
 el('circle',{cx:336,cy:402,r:2.4,fill:'#FFE7A0'},far.ship);
})();
function farReset(){far.beam.setAttribute('opacity',0);far.rays.innerHTML='';far.win.setAttribute('opacity',0);far.glow.setAttribute('opacity',.9)}

/* ---------- close-up (lens) scene ---------- */
const F={x:90,y:240},XL=185,CY=240;
const cx=y=>250-34*Math.pow((y-CY)/105,2);
const band=y=>Math.round((y-CY)/30);
function cf(y){const b=band(y),lo=CY+b*30-15,hi=CY+b*30+15;let m=1e9;for(let t=lo;t<=hi;t+=1)m=Math.min(m,cx(Math.max(135,Math.min(345,t))));return XL+9+(cx(y)-m)}
const close={};
(()=>{const g=gClose;
 el('rect',{x:XL+65,y:135,width:300,height:210,fill:'url(#gBeam)',opacity:0,id:'colBeam'},g);
 close.col=$('#colBeam');
 close.lens=el('path',{d:'',fill:'url(#gGlass)',stroke:'#CFEAFF','stroke-width':2.2,'stroke-linejoin':'round','stroke-opacity':.9},g);
 close.cuts=el('g',{},g);
 close.pr=el('g',{opacity:0},g);
 const up='M185 100 L228 80 L228 128 L185 128 Z';
 el('path',{d:up,fill:'url(#gGlass)',stroke:'#CFEAFF','stroke-width':2.2,'stroke-linejoin':'round'},close.pr);
 el('path',{d:'M185 380 L228 400 L228 352 L185 352 Z',fill:'url(#gGlass)',stroke:'#CFEAFF','stroke-width':2.2,'stroke-linejoin':'round'},close.pr);
 close.rays=el('g',{fill:'none','stroke-linecap':'round','stroke-linejoin':'round'},g);
 // flame
 el('circle',{cx:F.x,cy:F.y,r:46,fill:'url(#gGlow)'},g);
 el('path',{d:`M${F.x} ${F.y-24} C${F.x+14} ${F.y-8} ${F.x+13} ${F.y+14} ${F.x} ${F.y+16} C${F.x-13} ${F.y+14} ${F.x-14} ${F.y-8} ${F.x} ${F.y-24} Z`,fill:'#FFC445'},g);
 el('path',{d:`M${F.x} ${F.y-8} C${F.x+7} ${F.y} ${F.x+6} ${F.y+10} ${F.x} ${F.y+11} C${F.x-6} ${F.y+10} ${F.x-7} ${F.y} ${F.x} ${F.y-8} Z`,fill:'#FFF6D2'},g);
 el('rect',{x:F.x-9,y:F.y+16,width:18,height:30,rx:3,fill:'#8C93A8'},g);
 close.tapLens=el('g',{class:'tap'},g);el('rect',{x:XL-6,y:132,width:78,height:216,rx:14,class:'halo'},close.tapLens);el('rect',{x:XL-6,y:132,width:78,height:216,rx:14,fill:'transparent','pointer-events':'all',class:'hit'},close.tapLens);
 close.tapPr=el('g',{class:'tap'},g);
 el('rect',{x:XL-8,y:66,width:60,height:72,rx:12,class:'halo'},close.tapPr);el('rect',{x:XL-8,y:66,width:60,height:72,rx:12,fill:'transparent','pointer-events':'all',class:'hit'},close.tapPr);
 el('rect',{x:XL-8,y:342,width:60,height:72,rx:12,class:'halo'},close.tapPr);el('rect',{x:XL-8,y:342,width:60,height:72,rx:12,fill:'transparent','pointer-events':'all',class:'hit'},close.tapPr);
})();
let lensT=0;
function drawLens(t){lensT=t;let d=`M${XL} 135`;const pts=[];for(let y=135;y<=345;y+=3)pts.push([ (1-t)*cx(y)+t*cf(y), y]);d+=pts.map(p=>` L${p[0].toFixed(1)} ${p[1]}`).join('');d+=` L${XL} 345 Z`;close.lens.setAttribute('d',d);close.lens.setAttribute('fill-opacity',1-.35*t);
 close.cuts.innerHTML='';if(t>0.02){for(let k=-3;k<=3;k++){const yb=CY+k*30-15;if(k>-3||true){const x1=XL,x2=(1-t)*cx(yb)+t*cf(yb);el('line',{x1,y1:yb,x2:Math.max(x2,x1),y2:yb,stroke:'#CFEAFF','stroke-opacity':.5*t,'stroke-width':1},close.cuts)}}}}
function rayPath(pts,col,w,delay){const p=el('path',{d:'M'+pts.map(q=>q.join(' ')).join(' L'),stroke:col,'stroke-width':w,pathLength:1,'stroke-dasharray':1,'stroke-dashoffset':1,fill:'none'},close.rays);return p}
async function drawRays(kind){close.rays.innerHTML='';const ps=[];
 if(kind==='lens'||kind==='all'){for(let k=-3;k<=3;k++){const y=CY+30*k;const xe=lensT>.5?cf(y):cx(y);ps.push(rayPath([[F.x,F.y],[XL,y],[xe,y],[470,y]],'#FFD36B',2.4))}}
 if(kind==='prism'||kind==='all'){[[112,198.6,93.7],[122,213,86.8]].forEach(([yy,xh,yh])=>{ps.push(rayPath([[F.x,F.y],[XL,yy],[xh,yh],[228,yh],[470,yh]],'#FFE9A8',2.4));const m=2*CY-yy,mh=2*CY-yh;ps.push(rayPath([[F.x,F.y],[XL,m],[xh,mh],[228,mh],[470,mh]],'#FFE9A8',2.4))})}
 await tween(900,k=>ps.forEach(p=>p.setAttribute('stroke-dashoffset',1-k)),ease.io)}

/* ---------- head-on panel scene ---------- */
const pan={};
(()=>{const g=gPanel;
 el('rect',{x:30,y:60,width:260,height:360,rx:26,fill:'#0B1630',stroke:'#CFEAFF','stroke-width':2.4,'stroke-opacity':.8},g);
 const cg=el('g',{'clip-path':'url(#panelClip)'},g);pan.rings=[];
 for(let r=16,i=0;r<=215;r+=14,i++){pan.rings.push(el('circle',{cx:160,cy:240,r,fill:r>118?'rgba(150,210,255,.10)':'rgba(190,230,255,.14)',stroke:r>118?'#8EC8F2':'#CFEAFF','stroke-width':3,'stroke-opacity':.62},cg))}
 pan.rings.reverse();
 pan.glow=el('circle',{cx:160,cy:240,r:60,fill:'url(#gGlow)',opacity:.85},g);
 el('circle',{cx:160,cy:240,r:7,fill:'#FFF6D2'},g);
 const pg=el('g',{fill:'#04070E',stroke:'#2B3A5E','stroke-width':1.5},g);
 el('circle',{cx:342,cy:196,r:10.5},pg);el('path',{d:'M326 420 L328 214 Q342 204 356 214 L358 420 Z'},pg);
 pan.tap=el('g',{class:'tap'},g);el('rect',{x:26,y:56,width:268,height:368,rx:30,class:'halo'},pan.tap);el('rect',{x:30,y:60,width:260,height:360,rx:26,fill:'transparent','pointer-events':'all',class:'hit'},pan.tap);
})();
async function ripple(){const rs=[...pan.rings].reverse();const n=rs.length;await tween(1100,k=>{rs.forEach((c,i)=>{const d=Math.abs(k*1.25-i/n);const v=Math.max(0,1-d*5);c.setAttribute('stroke',v>0.05?'#FFE9A8':(+c.getAttribute('r')>118?'#8EC8F2':'#CFEAFF'));c.setAttribute('stroke-opacity',.62+.38*v);c.setAttribute('stroke-width',3+2*v)});pan.glow.setAttribute('r',60+30*Math.sin(k*Math.PI));},ease.io)}

/* ---------- top view (turning lens) ---------- */
const TC={x:200,y:228};
const tv={ang:0,beams:[0],run:false,ships:[],lastLit:false,flashes:[],last:0,tl:null};
(()=>{const g=gTop;
 el('circle',{cx:TC.x,cy:TC.y,r:172,fill:'#0F2142'},g);
 [58,112,166].forEach(r=>el('circle',{cx:TC.x,cy:TC.y,r,fill:'none',stroke:'#2A4573','stroke-width':1.4,'stroke-opacity':.55,'stroke-dasharray':'3 7'},g));
 tv.bg=el('g',{},g);tv.beams=el('g',{},g);
 [[0,138],[155,128],[250,142]].forEach(([a,r],i)=>{const s=el('g',{},g);const x=TC.x+r*Math.cos(a*Math.PI/180),y=TC.y+r*Math.sin(a*Math.PI/180);
  const gl=el('circle',{cx:x,cy:y,r:26,fill:'url(#gGlow)',opacity:0},s);
  const sh=el('g',{transform:`translate(${x} ${y}) rotate(${a+90})`},s);el('path',{d:'M0 -13 L8 -3 L6 12 L-6 12 L-8 -3 Z',fill:'#D9D5C6',stroke:'#2A2F45','stroke-width':1.5},sh);el('rect',{x:-2,y:-1,width:4,height:6,fill:'#2A2F45'},sh);
  tv.ships.push({a,r,x,y,gl,lit:0,s,sh})});
 el('circle',{cx:TC.x,cy:TC.y,r:17,fill:'#ECE8DB',stroke:'#C9503E','stroke-width':5},g);
 tv.lamp=el('circle',{cx:TC.x,cy:TC.y,r:7,fill:'#FFE7A0'},g);
 tv.glow=el('circle',{cx:TC.x,cy:TC.y,r:36,fill:'url(#gGlow)',opacity:.8},g);
 tv.tap=el('g',{class:'tap'},g);el('circle',{cx:TC.x,cy:TC.y,r:30,class:'halo'},tv.tap);el('circle',{cx:TC.x,cy:TC.y,r:30,fill:'transparent','pointer-events':'all',class:'hit'},tv.tap);
 tv.shipTap=el('g',{class:'tap'},g);
 tv.tl=el('g',{},g);el('line',{x1:30,y1:440,x2:370,y2:440,stroke:'#2A4573','stroke-width':2,'stroke-linecap':'round'},tv.tl);tv.tlDots=el('g',{},tv.tl);
})();
function wedge(a,half,rad,op,fill){const p=(ang)=>[TC.x+rad*Math.cos(ang*Math.PI/180),TC.y+rad*Math.sin(ang*Math.PI/180)];const A=p(a-half),B=p(a+half);return el('path',{d:`M${TC.x} ${TC.y} L${A[0].toFixed(1)} ${A[1].toFixed(1)} A${rad} ${rad} 0 0 1 ${B[0].toFixed(1)} ${B[1].toFixed(1)} Z`,fill,opacity:op},tv.beams)}
function drawBeams(){tv.beams.innerHTML='';tv.offs.forEach(o=>{const a=tv.ang+o;wedge(a,9,168,.28,'#FFE9A8');wedge(a,3.2,168,.55,'#FFF6D2')})}
const angDiff=(a,b)=>{let d=((a-b)%360+540)%360-180;return Math.abs(d)}
function topLoop(epoch,speed,withTl){let last=performance.now();tv.run=epoch;(function f(t){if(tv.run!==epoch)return;const dt=Math.min(.05,(t-last)/1000);last=t;tv.ang=(tv.ang+speed*dt)%360;drawBeams();
  tv.ships.forEach((s,i)=>{const hit=tv.offs.some(o=>angDiff(tv.ang+o,s.a)<7);const was=s.lit>.5;s.lit+=((hit?1:0)-s.lit)*Math.min(1,dt*(hit?20:3.5));s.gl.setAttribute('opacity',s.lit.toFixed(2));if(i===0&&hit&&!tv.hitPrev)tv.flashes.push(t);if(i===0)tv.hitPrev=hit});
  if(withTl){tv.tlDots.innerHTML='';tv.flashes=tv.flashes.filter(ft=>t-ft<11500);tv.flashes.forEach(ft=>{const x=370-(t-ft)*0.0295;if(x>=30)el('circle',{cx:x,cy:440,r:6,fill:'#FFD36B'},tv.tlDots)})}
  requestAnimationFrame(f)})(last)}
function topStatic(a,offs){tv.run=0;tv.ang=a;tv.offs=offs;drawBeams();tv.ships.forEach(s=>{const hit=offs.some(o=>angDiff(a+o,s.a)<7);s.lit=hit?1:0;s.gl.setAttribute('opacity',s.lit)})}

/* ---------- engine ---------- */
let step=0,epoch=0,tapLock=false;
const capEl=$('#cap'),coachEl=$('#coach'),hintEl=$('#hint'),nextBtn=$('#next'),backBtn=$('#back'),resetBtn=$('#reset'),qwrap=$('#qwrap');
function setCap(s){capEl.innerHTML='';s.split(' ').forEach((w,i)=>{const sp=document.createElement('span');sp.style.setProperty('--i',i);sp.textContent=w+'\u00a0';capEl.appendChild(sp)})}
function coach(s){coachEl.textContent=s||'';coachEl.classList.toggle('show',!!s)}
function hint(s){hintEl.textContent=s||'';hintEl.classList.toggle('show',!!s)}
function show(g){[gFar,gClose,gPanel,gTop].forEach(x=>x.classList.toggle('vis',x===g))}
function cue(list){document.querySelectorAll('.cue').forEach(e=>e.classList.remove('cue'));list.forEach(e=>e&&e.classList.add('cue'))}
function showNext(label,fn,done){coach(cards[step].analogy||'');nextBtn.hidden=false;nextBtn.classList.remove('pop','done');void nextBtn.offsetWidth;nextBtn.classList.add('pop');if(done)nextBtn.classList.add('done');nextBtn.querySelector('.lbl').textContent=label;nextBtn.onclick=()=>{nextBtn.onclick=null;fn()};hintEl.classList.remove('show');
}
function hideNext(){nextBtn.hidden=true;nextBtn.onclick=null}
function onTap(g,fn){g.onpointerdown=null;g.onclick=async ev=>{if(tapLock)return;tapLock=true;cue([]);try{await fn()}finally{tapLock=false}}}
const rail=$('#rail');
function railDraw(){const pb=$('#prog');pb.style.width=(step/(cards.length-1)*100)+'%';pb.setAttribute('aria-valuenow',step+1);rail.innerHTML='';for(let i=0;i<cards.length;i++){const d=document.createElement('i');d.className=i<step?'on':i===step?'now':'';rail.appendChild(d)}}

const cards=[
{cap:'A lighthouse lens makes one flame visible for miles. Why does a bare lamp fall short?',guess:'Tap the lamp.',analogy:'A lamp sends light every way. A ship sees only a thin sliver.',view:'far',
 build(e){show(gFar);farReset();cue([far.halo]);
  onTap(far.halo,async()=>{hint('');const rs=[];for(let i=0;i<24;i++){const a=i*15*Math.PI/180;const len=70+(i%3)*28;rs.push(el('line',{x1:L.x,y1:L.y,x2:L.x,y2:L.y,stroke:'#FFD36B','stroke-width':2.2,'stroke-linecap':'round','stroke-opacity':.55},far.rays));rs[i]._a=a;rs[i]._l=len}
   await tween(800,k=>rs.forEach(r=>{r.setAttribute('x2',L.x+Math.cos(r._a)*r._l*k*2.4);r.setAttribute('y2',L.y+Math.sin(r._a)*r._l*k*2.4)}));
   if(e!==epoch)return;
   const a=Math.atan2(SHIP.y-L.y,SHIP.x-L.x);const s=el('line',{x1:L.x,y1:L.y,x2:SHIP.x,y2:SHIP.y-8,stroke:'#FFF3C4','stroke-width':3,'stroke-linecap':'round'},far.rays);
   await tween(500,k=>{far.win.setAttribute('opacity',.8*k);rs.forEach(r=>r.setAttribute('stroke-opacity',.55-.3*k))});
   if(e!==epoch)return;showNext('Next',()=>enter(1))});
  hint(cards[0].guess)}},
{cap:'How can glass gather a flame\u2019s light into one beam?',guess:'Tap the glass.',analogy:'Glass bends light. A thick lens turns it into a single beam.',view:'close',
 build(e){show(gClose);drawLens(0);close.pr.setAttribute('opacity',0);close.col.setAttribute('opacity',0);close.rays.innerHTML='';close.tapPr.style.display='none';close.tapLens.style.display='';cue([close.tapLens]);
  onTap(close.tapLens,async()=>{hint('');await drawRays('lens');close.col.setAttribute('opacity',.26);if(e!==epoch)return;showNext('Next',()=>enter(2))});hint(cards[1].guess)}},
{cap:'How do you make a lens this thick light enough to carry?',guess:'Tap the glass.',analogy:'Glass this thick is far too heavy. Only the curved surface bends light, so the middle can go.',view:'close',
 build(e){show(gClose);drawLens(0);close.pr.setAttribute('opacity',0);close.rays.innerHTML='';close.col.setAttribute('opacity',.26);close.tapPr.style.display='none';close.tapLens.style.display='';drawRays('lens');cue([close.tapLens]);
  onTap(close.tapLens,async()=>{hint('');await tween(1500,k=>drawLens(k),ease.io);close.rays.innerHTML='';await drawRays('lens');if(e!==epoch)return;showNext('Next',()=>enter(3))});hint(cards[2].guess)}},
{cap:'What about the light that spills past the lens?',guess:'Tap a prism.',analogy:'Prisms above and below catch it and fold it into the same beam.',view:'close',
 build(e){show(gClose);drawLens(1);close.pr.setAttribute('opacity',1);close.rays.innerHTML='';close.col.setAttribute('opacity',.26);close.tapLens.style.display='none';close.tapPr.style.display='';drawRays('lens');cue([close.tapPr]);
  onTap(close.tapPr,async()=>{hint('');await drawRays('all');if(e!==epoch)return;showNext('Next',()=>enter(4))});hint(cards[3].guess)}},
{cap:'How big does a lens like this get?',guess:'Tap the lens.',analogy:'Rings of glass make one panel taller than a person.',view:'panel',
 build(e){show(gPanel);cue([pan.tap]);onTap(pan.tap,async()=>{hint('');await ripple();if(e!==epoch)return;showNext('Next',()=>enter(5))});hint(cards[4].guess)}},
{cap:'How does one beam reach every ship?',guess:'Tap the lamp to turn the lens.',analogy:'The whole lens turns slowly. Each ship gets a flash as the beam sweeps past.',view:'top',
 build(e){show(gTop);if(tv.rc)tv.rc.style.display='none';tv.tl.style.display='none';topStatic(0,[0]);cue([tv.tap]);
  onTap(tv.tap,async()=>{hint('');tv.offs=[0];topLoop(e,48,false);await sleep(RM?200:5200);if(e!==epoch)return;showNext('Next',()=>enter(6))});hint(cards[5].guess)}},
{cap:'How do sailors tell one lighthouse from another?',guess:'Tap the lamp to change the pattern.',analogy:'Each lighthouse flashes its own pattern, so sailors know which one they see.',view:'top',
 build(e){show(gTop);if(tv.rc)tv.rc.style.display='none';tv.tl.style.display='';tv.flashes=[];tv.hitPrev=false;const pats=[[0],[0,26],[0,26,52]];let pi=0;tv.offs=pats[0];topLoop(e,40,true);cue([tv.tap]);let taps=0;
  tv.tap.onclick=async()=>{if(tapLock)return;cue([]);taps++;pi=(pi+1)%3;tv.offs=pats[pi];tv.flashes=[];hint('');if(taps===1){await sleep(RM?100:2500);if(e===epoch)showNext('Next',()=>enter(7))}};hint(cards[6].guess)}},
{question:true,view:'top',q:'The beam points one way. How can the ship with the glowing ring ever see the light?',
 chips:[{t:'It sees the beam each time the lens turns past it.',ok:true},{t:'It sees the light all the time.',fix:'The beam lights only where it points.'},{t:'The beam spreads wide enough to reach it.',fix:'The beam is narrow. This ship is off to the side.'}],
 after:'Yes. The lens turns, so the beam sweeps past every ship.',next:8,
 build(e){show(gTop);topStatic(0,[0]);$('#gTop').querySelectorAll('.ringcue').forEach(x=>x.remove());const s=tv.ships[1];tv.rc=tv.rc||el('circle',{cx:s.x,cy:s.y,r:22,fill:'none',stroke:'#FFD36B','stroke-width':3,class:'ringcue'},gTop);tv.rc.style.display='';tv.tlDots.innerHTML='';tv.tl.style.display='none'}},
{cap:'You built a lighthouse lens.',guess:'',analogy:'Rings bend the light. Prisms fold it in. Turning makes it flash.',view:'far',finale:true,
 build(e){show(gFar);farReset();tv.run=0;far.beam.setAttribute('opacity',0);
  tween(1400,k=>{far.beam.setAttribute('opacity',k)}).then(()=>{far.win.setAttribute('opacity',.9)});
  showNext('I built a lighthouse! \u2192',async()=>{nextBtn.hidden=true;await tween(500,k=>far.glow.setAttribute('r',34+26*Math.sin(k*Math.PI)));nextBtn.hidden=false;nextBtn.querySelector('.lbl').textContent='Play again';againBtn.hidden=true;nextBtn.onclick=()=>{nextBtn.onclick=null;enter(0)}},true)}}
];

/* ---------- persistent anchor: the whole lens, parts light up as they are built ---------- */
const anch=$('#anchor');
(()=>{const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 64 40');s.setAttribute('class','glyph');
 const P=(tag,at,from)=>{const e=el(tag,{...at,class:'ap'},s);e.dataset.from=from;return e};
 P('polygon',{points:'38,20 62,12 62,28'},1);
 P('path',{d:'M32 9 Q38 20 32 31 L28 31 Q34 20 28 9 Z'},1);
 P('path',{d:'M31 6 L38 3 L38 9 L31 9 Z'},3);P('path',{d:'M31 34 L38 37 L38 31 L31 31 Z'},3);
 P('path',{d:'M25 8 Q20 20 25 32',fill:'none',stroke:'#CFEAFF','stroke-width':1.6},4);P('path',{d:'M21 11 Q16 20 21 29',fill:'none',stroke:'#CFEAFF','stroke-width':1.6},4);
 P('path',{d:'M44 34 A9 9 0 0 0 58 34',fill:'none',stroke:'#FFD36B','stroke-width':1.8,'stroke-linecap':'round'},5);
 P('circle',{cx:8,cy:20,r:4.5},0);
 anch.appendChild(s)})();
function anchorSet(n,all){anch.querySelectorAll('.ap').forEach(p=>p.classList.toggle('on',all||n>=+p.dataset.from));anch.setAttribute('aria-label','Whole lens, '+(all?'complete':'parts built so far'))}
function enter(n){epoch++;const e=epoch;tv.run=0;step=n;tapLock=false;hideNext();hint('');coach('');cue([]);qwrap.hidden=true;document.body.classList.remove('q');
 backBtn.classList.toggle('notready',n===0);backBtn.setAttribute('aria-disabled',n===0?'true':'false');railDraw();const def=cards[n];anchorSet(n,n>=cards.length-2);
 resetBtn.style.display=def.finale?'none':'';againBtn.hidden=!def.finale;
 if(def.question){setCap('');capEl.style.display='none';qwrap.hidden=false;def.build(e);askQuestion(def,e)}else{capEl.style.display='';setCap(def.cap);def.build(e)}}
const againBtn=document.createElement('button');againBtn.id='again';againBtn.textContent='Start again';againBtn.hidden=true;againBtn.onclick=()=>enter(0);$('#panel').insertBefore(againBtn,$('#dock'));
function askQuestion(def,e){const q=$('#qtext'),ch=$('#chips');q.textContent=def.q;ch.innerHTML='';const items=def.chips.map(c=>c).sort(()=>Math.random()-.5);
 items.forEach(c=>{const b=document.createElement('button');b.className='chip';b.textContent=c.t;b.onclick=()=>{if(tapLock)return;if(c.ok){tapLock=true;b.classList.add('right');[...ch.children].forEach(x=>{if(x!==b)x.style.opacity=.35});coach(def.after);const e0=epoch;setTimeout(()=>{if(epoch===e0){tapLock=false;qwrap.hidden=true;enter(def.next)}},RM?300:1700)}else{b.classList.remove('wrong');void b.offsetWidth;b.classList.add('wrong');coach(c.fix)}};ch.appendChild(b)})}
backBtn.onclick=()=>{if(step>0)enter(step-1)};
resetBtn.onclick=()=>enter(0);
addEventListener('keydown',ev=>{if(ev.ctrlKey||ev.metaKey||ev.altKey||ev.shiftKey||ev.repeat)return;
 if(ev.target&&ev.target.closest&&ev.target.closest('button,input,select,textarea,[role="dialog"]'))return;
 if(ev.key==='ArrowRight'){if(cards[step].finale)return;if(!nextBtn.hidden&&nextBtn.onclick)nextBtn.click()}
 else if(ev.key==='ArrowLeft'&&step>0)enter(step-1)});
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
