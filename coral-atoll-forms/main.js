'use strict';
const $=s=>document.querySelector(s),NS='http://www.w3.org/2000/svg';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
function el(tag,at,parent){const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);if(parent)parent.appendChild(e);return e}
const ease={out:k=>1-Math.pow(1-k,3),io:k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2};
function tween(ms,fn,ez=ease.out){return new Promise(res=>{if(RM){fn(1);return res()}const t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/ms);fn(ez(k));k<1?requestAnimationFrame(f):res()})(t0)})}
const scene=$('#scene'),gCross=$('#gCross'),gTop=$('#gTop');
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

/* ---------- geometry ---------- */
const CX=200,SURF=150,BED=450,HB=120;
const A_HIGH=60,A_MID=118,A_LOW=136,A_SUNK=166;
const GY_TOP=228,GY_W=104;
const REEF_R=92;
const hwAt=(A,y)=>HB*(y-A)/(BED-A);
const coneD=A=>`M${CX-HB} ${BED} Q${CX-HB*.42} ${(A+BED)/2} ${CX} ${A} Q${CX+HB*.42} ${(A+BED)/2} ${CX+HB} ${BED} Z`;
const guyotD=`M${CX-HB} ${BED} Q${CX-GY_W-24} ${(GY_TOP+BED)/2} ${CX-GY_W} ${GY_TOP} L${CX+GY_W} ${GY_TOP} Q${CX+GY_W+24} ${(GY_TOP+BED)/2} ${CX+HB} ${BED} Z`;

/* ---------- cross-section scene ---------- */
const cw={A:A_HIGH,mode:'none'};
(()=>{const g=gCross;
 el('circle',{cx:320,cy:58,r:30,fill:'url(#gSun)'},g);
 cw.sun=el('circle',{cx:320,cy:58,r:13,fill:'#FFE9A8'},g);
 cw.clouds=el('g',{opacity:.9},g);
 [[70,52,1],[120,84,.7],[285,95,.85]].forEach(([x,y,s])=>{const c=el('g',{transform:`translate(${x} ${y}) scale(${s})`,class:'cl'},cw.clouds);
  el('ellipse',{cx:0,cy:0,rx:26,ry:9},c);el('ellipse',{cx:14,cy:-6,rx:16,ry:8},c);el('ellipse',{cx:-15,cy:-4,rx:15,ry:7},c)});
 cw.rays=el('g',{opacity:0},g);
 [[-120,34],[-40,44],[48,52],[130,36]].forEach(([dx,w])=>{el('polygon',{points:`${CX+dx},${SURF} ${CX+dx+w},${SURF} ${CX+dx*1.6+w},425 ${CX+dx*1.6-w},425`,class:'ray'},cw.rays)});
 el('rect',{x:-600,y:SURF,width:1600,height:1200,fill:'url(#gSea)'},g);
 cw.band=el('rect',{x:-600,y:SURF,width:1600,height:86,class:'band',opacity:0},g);
 cw.seabed=el('path',{d:`M-600 ${BED+18} Q 100 ${BED-6} ${CX} ${BED} Q 300 ${BED-6} 1000 ${BED+18} L1000 900 L-600 900 Z`,class:'bed'},g);
 cw.ghost=el('path',{d:'',class:'ghost',opacity:0,'clip-path':'url(#seaClip)'},g);
 cw.isl=el('g',{},g);
 cw.waves=el('g',{},g);
 cw.reef=el('g',{},g);
 for(let i=0;i<10;i++)el('path',{d:`M${20+i*40} ${SURF+2+(i%2)*3} q10 -6 20 0`,class:'wave'},cw.waves);
 cw.splash=el('g',{},g);
 cw.fish=el('g',{opacity:0},g);
 [[-58,4],[58,18],[-70,40]].forEach(([dx,dy])=>{const f=el('g',{transform:`translate(${CX+dx} ${SURF+52+dy})`},cw.fish);el('ellipse',{cx:0,cy:0,rx:7,ry:3.4,class:'fish'},f);el('polygon',{points:'7,0 12,-3.4 12,3.4',class:'fish'},f)});
 // tap targets
 const mkTap=(shape,at)=>{const t=el('g',{class:'tap',style:'display:none'},g);el(shape,{...at,class:'halo'},t);el(shape,{...at,fill:'transparent','pointer-events':'all',class:'hit'},t);return t};
 cw.tapBand=mkTap('rect',{x:60,y:SURF+6,width:280,height:76,rx:16});
 cw.tapBed=mkTap('circle',{cx:CX,cy:BED-28,r:30});
 cw.tapShore=mkTap('circle',{cx:CX+52,cy:SURF,r:26});
 cw.tapIsl=mkTap('circle',{cx:CX,cy:120,r:34});
 cw.tapReef=mkTap('circle',{cx:CX+REEF_R,cy:SURF+6,r:26});
 cw.tapRock=mkTap('circle',{cx:CX,cy:SURF-8,r:26});
 cw.tapLag=mkTap('circle',{cx:CX,cy:SURF+40,r:30});
 cw.allTaps=[cw.tapBand,cw.tapBed,cw.tapShore,cw.tapIsl,cw.tapReef,cw.tapRock,cw.tapLag];
})();
function drawIsland(A){cw.isl.innerHTML='';
 el('path',{d:coneD(A),class:'rock'},cw.isl);
 if(A<SURF-2){const hwS=hwAt(A,SURF);
  el('path',{d:`M${CX-hwS-7} ${SURF+5} L${CX} ${A} L${CX+hwS+7} ${SURF+5} Q ${CX} ${SURF+11} ${CX-hwS-7} ${SURF+5} Z`,class:'sand'},cw.isl);
  el('path',{d:`M${CX-hwS} ${SURF} L${CX} ${A} L${CX+hwS} ${SURF} Q ${CX} ${SURF+5} ${CX-hwS} ${SURF} Z`,class:'veg'},cw.isl);
  if(hwS>16){seed=7;for(let i=0;i<5;i++){const t=.25+.5*rnd(),px=CX-hwS+2*hwS*t,py=A+(SURF-A)*t;el('circle',{cx:px,cy:py-4,r:3+rnd()*3.5,class:'veg2'},cw.isl)}}
 }
}
function drawGuyot(){cw.isl.innerHTML='';el('path',{d:guyotD,class:'rock'},cw.isl);
 el('path',{d:`M${CX-GY_W} ${GY_TOP} L${CX+GY_W} ${GY_TOP} L${CX+GY_W-12} ${GY_TOP+14} L${CX-GY_W+12} ${GY_TOP+14} Z`,class:'sand2'},cw.isl)}
function coralCluster(g,x,y,n,rmax){for(let i=0;i<n;i++){const a=rnd()*Math.PI*2,r=rmax*(.4+.6*rnd());
 el('circle',{cx:x+Math.cos(a)*r*.9,cy:y+Math.sin(a)*r*.5,r:3+rnd()*5,class:rnd()<.5?'co1':'co2'},g)}
 el('circle',{cx:x,cy:y-rmax*.3,r:2.2,class:'cotip'},g)}
function drawReef(mode){cw.reef.innerHTML='';seed=31;
 if(mode==='none')return;
 const rx=mode==='fringe'?hwAt(cw.A,SURF)+14:REEF_R;
 const h=mode==='fringe'?24:mode==='barrier'?62:GY_TOP-SURF+8;
 [-1,1].forEach(s=>{const x=CX+s*rx;
  el('rect',{x:x-15,y:SURF+3,width:30,height:h,rx:10,class:'reefbase'},cw.reef);
  for(let i=0;i<8;i++){const bx=x-13+i*3.7+(rnd()*2-1);el('circle',{cx:bx,cy:SURF+2+rnd()*3,r:2.6+rnd()*2.2,class:rnd()<.5?'co1':'co2'},cw.reef)}
  for(let y=SURF+16;y<SURF+h-4;y+=15)coralCluster(cw.reef,x+(rnd()*8-4),y,2,7)})}
function setCross(A,mode,showGhost){cw.A=A;if(mode==='atoll')drawGuyot();else drawIsland(A);drawReef(mode);cw.mode=mode;
 cw.ghost.setAttribute('d',coneD(A_HIGH));
 cw.ghost.setAttribute('opacity',mode==='atoll'&&showGhost!==false?.5:0)}
function splash(x,y,n){for(let i=0;i<n;i++){const a=-Math.PI/2+(rnd()-.5)*1.8,sp=60+rnd()*80;
 const d=el('circle',{cx:x,cy:y,r:2.5+rnd()*2.5,class:'drop'},cw.splash);
 const vx=Math.cos(a)*sp,vy=Math.sin(a)*sp;
 tween(700,k=>{d.setAttribute('cx',x+vx*k*.7);d.setAttribute('cy',y+vy*k*.7+260*k*k*.49);d.setAttribute('opacity',1-k)}).then(()=>d.remove())}}

/* ---------- top view (ring) ---------- */
const tw={};
(()=>{const g=gTop;
 el('rect',{x:-600,y:-1200,width:1600,height:3000,fill:'url(#gOcean)'},g);
 [170,150].forEach(r=>el('circle',{cx:CX,cy:230,r,fill:'none',class:'wavec'},g));
 tw.ring=el('g',{},g);
 tw.lag=el('circle',{cx:CX,cy:230,r:74,fill:'url(#gLagoon)'},g);
 tw.ringPath=el('path',{class:'reeftop'},tw.ring);
 seed=47;let d='';const R=112,N=64;
 for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,r=R+Math.sin(a*7)*6+rnd()*5;const x=CX+r*Math.cos(a),y=230+r*Math.sin(a)*.92;d+=(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)}
 tw.ringPath.setAttribute('d',d+'Z');
 tw.bumps=el('g',{},tw.ring);seed=53;
 for(let i=0;i<26;i++){const a=rnd()*Math.PI*2,r=R+(rnd()*10-5);el('circle',{cx:CX+r*Math.cos(a),cy:230+r*Math.sin(a)*.92,r:3+rnd()*4,class:rnd()<.5?'co1':'co2'},tw.bumps)}
 tw.motu=el('g',{opacity:0},g);
 [[.3,1],[2.2,.8],[4.1,.9],[5.3,.7]].forEach(([a,s])=>{const x=CX+R*Math.cos(a),y=230+R*Math.sin(a)*.92;
  const m=el('g',{transform:`translate(${x} ${y}) scale(${s})`},tw.motu);el('ellipse',{cx:0,cy:0,rx:13,ry:7,class:'sand'},m);el('circle',{cx:-3,cy:-4,r:4,class:'veg'},m);el('circle',{cx:4,cy:-3,r:3,class:'veg'},m)});
 tw.waves=el('g',{},g);
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2;el('path',{d:`M${CX+160*Math.cos(a)-12} ${230+150*Math.sin(a)*.94} q12 -7 24 0`,class:'wave'},tw.waves)}
 tw.glow=el('circle',{cx:CX,cy:230,r:150,class:'ringglow',opacity:0},g);
 const t=el('g',{class:'tap',style:'display:none'},g);el('circle',{cx:CX+R,cy:230,r:30,class:'halo'},t);el('circle',{cx:CX+R,cy:230,r:30,fill:'transparent','pointer-events':'all',class:'hit'},t);tw.tapRing=t;
})();

/* ---------- anchor strip ---------- */
const anch=$('#anchor');
const A_LABELS=['Fringing reef','Barrier reef','Atoll','Drowned mountain'];
(()=>{A_LABELS.forEach((lab,i)=>{const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 46 36');s.setAttribute('class','st');s.dataset.i=i;
 el('rect',{x:0,y:14,width:46,height:22,class:'aSea'},s);
 if(i<2){const h=i===0?12:6;el('path',{d:`M${23-10} 36 L23 ${14-h} L${23+10} 36 Z`,class:'aRock'},s);
  el('path',{d:`M${23-6} 14 L23 ${14-h} L${23+6} 14 Z`,class:'aVeg'},s)}
 if(i<2){const off=i===0?8:14;el('circle',{cx:23-off,cy:14,r:2.6,class:'aCo'},s);el('circle',{cx:23+off,cy:14,r:2.6,class:'aCo'},s)}
 if(i>=2){el('circle',{cx:12,cy:14,r:2.8,class:'aCo'},s);el('circle',{cx:34,cy:14,r:2.8,class:'aCo'},s);
  el('rect',{x:9,y:14,width:6,height:i===3?9:5,rx:2,class:'aCoB'},s);el('rect',{x:31,y:14,width:6,height:i===3?9:5,rx:2,class:'aCoB'},s)}
 if(i===3){el('path',{d:'M14 36 L23 19 L32 36 Z',class:'aGhost'},s)}
 anch.appendChild(s)})})();
function anchorSet(active,doneAll){[...anch.children].forEach((s,i)=>{s.classList.toggle('now',!doneAll&&i===active);s.classList.toggle('done',doneAll||i<active)})}

/* ---------- engine ---------- */
let step=0,epoch=0,tapLock=false;
const capEl=$('#cap'),coachEl=$('#coach'),hintEl=$('#hint'),nextBtn=$('#next'),backBtn=$('#back'),resetBtn=$('#reset'),qwrap=$('#qwrap');
function setCap(s){capEl.innerHTML='';s.split(' ').forEach((w,i)=>{const sp=document.createElement('span');sp.style.setProperty('--i',i);sp.textContent=w+'\u00a0';capEl.appendChild(sp)})}
function coach(s){coachEl.textContent=s||'';coachEl.classList.toggle('show',!!s)}
function hint(s){hintEl.textContent=s||'';hintEl.classList.toggle('show',!!s)}
function show(g){[gCross,gTop].forEach(x=>x.classList.toggle('vis',x===g))}
function cue(list){document.querySelectorAll('.cue').forEach(e=>e.classList.remove('cue'));list.forEach(e=>e&&e.classList.add('cue'))}
function showNext(label,fn,done){coach(cards[step].analogy||'');nextBtn.hidden=false;nextBtn.classList.remove('pop','done');void nextBtn.offsetWidth;nextBtn.classList.add('pop');if(done)nextBtn.classList.add('done');nextBtn.querySelector('.lbl').textContent=label;nextBtn.onclick=()=>{nextBtn.onclick=null;fn()};hintEl.classList.remove('show');
 }
function hideNext(){nextBtn.hidden=true;nextBtn.onclick=null}
function onTap(g,fn){g.onpointerdown=null;g.onclick=async ev=>{if(tapLock)return;tapLock=true;cue([]);try{await fn()}finally{tapLock=false}}}
const rail=$('#rail');
function railDraw(){const pb=$('#prog');pb.style.width=(step/(cards.length-1)*100)+'%';pb.setAttribute('aria-valuenow',step+1);rail.innerHTML='';for(let i=0;i<cards.length;i++){const d=document.createElement('i');d.className=i<step?'on':i===step?'now':'';rail.appendChild(d)}}
function tapsOff(){cw.allTaps.forEach(t=>t.style.display='none');tw.tapRing.style.display='none'}

const STAGE_STATES=[{k:'fringe',A:A_HIGH,mode:'fringe',label:'Reef right against the beach'},{k:'barrier',A:130,mode:'barrier',label:'Reef with a lagoon behind it'},{k:'atoll',A:0,mode:'atoll',label:'A bare ring of coral in open water'}];
const FIXES={fringe:'The reef hugs the beach, with no lagoon between. That is the youngest stage.',
 barrier:'The reef stands away from the shore, with lagoon water between. The island has begun to sink.',
 atoll:'No island is left above the waves. Only the coral ring remains.'};

const cards=[
{cap:'A coral atoll is a ring of coral in the open ocean. How does it grow so far from any rock?',guess:'Tap the ring.',view:'top',
 build(e){show(gTop);tw.motu.setAttribute('opacity',0);tw.tapRing.style.display='';cue([tw.tapRing]);
  onTap(tw.tapRing,async()=>{hint('');await tween(900,k=>{tw.glow.setAttribute('opacity',.8*Math.sin(k*Math.PI));tw.ring.setAttribute('transform',`translate(${CX} 230) scale(${1+.06*Math.sin(k*Math.PI)}) translate(${-CX} -230)`)},ease.io);
   if(e!==epoch)return;showNext('Next',()=>enter(1))});hint(cards[0].guess)}},
{cap:'Corals are tiny animals that build stone cups. Where can they live?',analogy:'Only in shallow, sunlit water.',guess:'Tap the sunlit water.',view:'cross',
 build(e){show(gCross);setCross(A_HIGH,'none');cw.isl.setAttribute('opacity',0);cw.rays.setAttribute('opacity',.9);cw.fish.setAttribute('opacity',0);cw.tapBand.style.display='';cue([cw.tapBand]);
  onTap(cw.tapBand,async()=>{hint('');await tween(900,k=>cw.band.setAttribute('opacity',.55*k));seed=91;
   for(let i=0;i<6;i++){const x=90+i*44,y=SURF+18+(i%3)*16;const c=el('circle',{cx:x,cy:y,r:0,class:i%2?'co1':'co2'},cw.reef);tween(600,q=>c.setAttribute('r',4*q))}
   await sleep(RM?150:900);if(e!==epoch)return;showNext('Next',()=>enter(2))});hint(cards[1].guess)}},
{cap:'What could give corals shallow water in the open ocean?',analogy:'A volcano rises from the seabed and breaks the surface as an island. Its shallows are exactly what corals need.',guess:'Tap the seabed.',view:'cross',anchor:0,
 build(e){show(gCross);setCross(A_HIGH,'none');cw.isl.setAttribute('opacity',0);cw.rays.setAttribute('opacity',.35);cw.band.setAttribute('opacity',.4);cw.tapBed.style.display='';cue([cw.tapBed]);
  onTap(cw.tapBed,async()=>{hint('');cw.isl.setAttribute('opacity',1);
   await tween(2200,k=>{const A=BED-8-(BED-8-A_HIGH)*ease.out(k);drawIsland(A)});splash(CX,SURF,10);
   await tween(600,k=>cw.band.setAttribute('opacity',.4*(1-k)));
   seed=61;for(let i=0;i<8;i++){const s=i%2?1:-1,y=SURF-2;const c=el('circle',{cx:CX+s*(hwAt(A_HIGH,SURF)+8+rnd()*8),cy:y,r:0,class:i%2?'co1':'co2'},cw.reef);tween(500,q=>c.setAttribute('r',3.4*q))}
   await sleep(RM?150:700);if(e!==epoch)return;showNext('Next',()=>enter(3))});hint(cards[2].guess)}},
{cap:'Where do the corals settle on the new island?',analogy:'Right against the beach, as a fringing reef.',guess:'Tap the shore.',view:'cross',anchor:0,
 build(e){show(gCross);setCross(A_HIGH,'none');cw.rays.setAttribute('opacity',.3);cw.tapShore.style.display='';
  cw.tapShore.querySelectorAll('circle').forEach(c=>{c.setAttribute('cx',CX+hwAt(A_HIGH,SURF)+16);c.setAttribute('cy',SURF)});cw.tapShore.querySelectorAll('.hit').forEach(h=>delete h._b);fitHits();cue([cw.tapShore]);
  onTap(cw.tapShore,async()=>{hint('');drawReef('fringe');
   const bs=[...cw.reef.querySelectorAll('circle')];bs.forEach(b=>{b._r=b.getAttribute('r');b.setAttribute('r',0)});
   await tween(900,k=>bs.forEach((b,i)=>{const kk=Math.max(0,Math.min(1,k*1.6-i/bs.length));b.setAttribute('r',b._r*kk)}),ease.io);
   if(e!==epoch)return;showNext('Next',()=>enter(4))});hint(cards[3].guess)}},
{cap:'What happens when the volcano goes quiet?',analogy:'Its rock cools and shrinks, and the island begins to sink.',guess:'Tap the island.',view:'cross',anchor:0,
 build(e){show(gCross);setCross(A_HIGH,'fringe');cw.rays.setAttribute('opacity',.25);cw.tapIsl.style.display='';
  cw.tapIsl.querySelectorAll('circle').forEach(c=>{c.setAttribute('cy',120);c.setAttribute('r',34)});cw.tapIsl.querySelectorAll('.hit').forEach(h=>delete h._b);fitHits();cue([cw.tapIsl]);
  onTap(cw.tapIsl,async()=>{hint('');await tween(2400,k=>{const A=A_HIGH+(A_MID-A_HIGH)*ease.io(k);cw.A=A;drawIsland(A);drawReef('fringe')},ease.io);
   splash(CX+hwAt(A_MID,SURF)+10,SURF,6);
   if(e!==epoch)return;showNext('Next',()=>enter(5))});hint(cards[4].guess)}},
{cap:'How do corals stay in the sun as the rock sinks?',analogy:'They grow upward. A lagoon opens behind them: a barrier reef.',guess:'Tap the reef.',view:'cross',anchor:1,
 build(e){show(gCross);setCross(A_MID,'fringe');cw.rays.setAttribute('opacity',.25);cw.tapReef.style.display='';cue([cw.tapReef]);
  onTap(cw.tapReef,async()=>{hint('');
   drawReef('barrier');const bs=[...cw.reef.querySelectorAll('circle,rect')];bs.forEach(b=>b.setAttribute('opacity',0));
   await tween(1400,k=>bs.forEach((b,i)=>b.setAttribute('opacity',Math.max(0,Math.min(1,k*1.7-i/bs.length)))),ease.io);
   cw.fish.setAttribute('opacity',.9);
   if(e!==epoch)return;showNext('Next',()=>enter(6))});hint(cards[5].guess)}},
{cap:'What happens to the lagoon as the island keeps sinking?',analogy:'The lagoon grows wide.',guess:'Tap the island.',view:'cross',anchor:1,
 build(e){show(gCross);setCross(A_MID,'barrier');cw.rays.setAttribute('opacity',.2);cw.fish.setAttribute('opacity',.9);cw.tapIsl.style.display='';
  cw.tapIsl.querySelectorAll('circle').forEach(c=>{c.setAttribute('cy',SURF-14);c.setAttribute('r',26)});cw.tapIsl.querySelectorAll('.hit').forEach(h=>delete h._b);fitHits();cue([cw.tapIsl]);
  onTap(cw.tapIsl,async()=>{hint('');await tween(2200,k=>{const A=A_MID+(A_LOW-A_MID)*ease.io(k);cw.A=A;drawIsland(A)},ease.io);
   splash(CX,SURF,5);if(e!==epoch)return;showNext('Next',()=>enter(7))});hint(cards[6].guess)}},
{cap:'What remains when the last rock slips beneath the waves?',analogy:'The ring of coral: an atoll.',guess:'Tap the last rock.',view:'cross',anchor:2,
 build(e){show(gCross);setCross(A_LOW,'barrier');cw.rays.setAttribute('opacity',.2);cw.tapRock.style.display='';cue([cw.tapRock]);
  onTap(cw.tapRock,async()=>{hint('');await tween(2400,k=>{const A=A_LOW+(A_SUNK-A_LOW)*ease.io(k);cw.A=A;drawIsland(A)},ease.io);
   splash(CX,SURF,8);cw.ghost.setAttribute('opacity',.5);
   await tween(800,k=>{});if(e!==epoch)return;showNext('Next',()=>enter(8))});hint(cards[7].guess)}},
{cap:'Where did the mountain go?',analogy:'Still down there, drowned deep below the lagoon.',guess:'Tap the lagoon.',view:'cross',anchor:3,
 build(e){show(gCross);setCross(0,'atoll');cw.rays.setAttribute('opacity',.3);cw.tapLag.style.display='';cue([cw.tapLag]);
  onTap(cw.tapLag,async()=>{hint('');
   await tween(1600,k=>{cw.ghost.setAttribute('opacity',.5+.4*Math.sin(k*Math.PI));cw.rays.setAttribute('opacity',.3+.35*Math.sin(k*Math.PI))},ease.io);
   cw.ghost.setAttribute('opacity',.5);
   if(e!==epoch)return;showNext('Next',()=>enter(9))});hint(cards[8].guess)}},
{question:true,view:'cross',q:'Which stage is this?',
 analogy:'Yes. Island sinks, coral climbs, the ring remains.',next:10,
 build(e){show(gCross);cw.rays.setAttribute('opacity',.25);
  const st=STAGE_STATES[Math.floor(Math.random()*3)];cards[9]._st=st;
  setCross(st.A,st.mode,false);cw.fish.setAttribute('opacity',st.mode==='atoll'?.9:0)},
 chips(){const st=cards[9]._st;return STAGE_STATES.map(s=>({t:s.label,ok:s.k===st.k,fix:FIXES[s.k]}))}},
{cap:'You grew an atoll.',guess:'',analogy:'Rock sinks. Coral climbs. The ring remains.',view:'top',finale:true,
 build(e){show(gTop);tw.glow.setAttribute('opacity',0);tw.ring.setAttribute('transform','');tw.motu.setAttribute('opacity',1);
  tween(1400,k=>tw.glow.setAttribute('opacity',.5*k));
  showNext('I grew an atoll! →',async()=>{nextBtn.hidden=true;
   await tween(700,k=>tw.glow.setAttribute('opacity',.5+.4*Math.sin(k*Math.PI)));
   nextBtn.hidden=false;nextBtn.querySelector('.lbl').textContent='Play again';againBtn.hidden=true;nextBtn.onclick=()=>{nextBtn.onclick=null;enter(0)}},true)}}
];

function enter(n){epoch++;const e=epoch;step=n;tapLock=false;hideNext();hint('');coach('');cue([]);qwrap.hidden=true;document.body.classList.remove('q');tapsOff();
 backBtn.classList.toggle('notready',n===0);backBtn.setAttribute('aria-disabled',n===0?'true':'false');railDraw();const def=cards[n];
 anchorSet(def.anchor===undefined?(n>=9?4:-1):def.anchor,n>=9);
 resetBtn.style.display=def.finale?'none':'';againBtn.hidden=true;
 if(def.question){setCap('');capEl.style.display='none';qwrap.hidden=false;def.build(e);askQuestion(def,e)}else{capEl.style.display='';setCap(def.cap);def.build(e)}}
const againBtn=document.createElement('button');againBtn.id='again';againBtn.textContent='Start again';againBtn.hidden=true;againBtn.onclick=()=>enter(0);$('#panel').insertBefore(againBtn,$('#dock'));
function askQuestion(def,e){const q=$('#qtext'),ch=$('#chips');q.textContent=def.q;ch.innerHTML='';const items=def.chips().sort(()=>Math.random()-.5);
 items.forEach(c=>{const b=document.createElement('button');b.className='chip';b.textContent=c.t;b.onclick=()=>{if(tapLock)return;[...ch.children].forEach(x=>x.classList.remove('wrong'));if(c.ok){tapLock=true;b.classList.add('right');if(e===epoch)showNext('Next',()=>enter(def.next))}else{b.classList.remove('wrong');void b.offsetWidth;b.classList.add('wrong');coach(c.fix)}};ch.appendChild(b)})}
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
 cards.forEach(d=>{if(d.question){const wasQ=document.body.classList.contains('q'),wasH=qwrap.hidden;document.body.classList.add('q');qwrap.hidden=false;Object.values(FIXES).forEach(t=>trial(t,''));trial(d.analogy||'','');document.body.classList.toggle('q',wasQ);qwrap.hidden=wasH}else trial(d.analogy||'',d.guess||'')});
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
