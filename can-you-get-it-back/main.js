'use strict';
const $=s=>document.querySelector(s),NS='http://www.w3.org/2000/svg';
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
function el(tag,at,parent){const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);if(parent)parent.appendChild(e);return e}
const ease={out:k=>1-Math.pow(1-k,3),io:k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2};
function tween(ms,fn,ez=ease.out){return new Promise(res=>{if(RM||matchMedia('(prefers-reduced-motion:reduce)').matches){fn(1);return res()}const t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/ms);fn(ez(k));k<1?requestAnimationFrame(f):res()})(t0)})}
const scene=$('#scene'),stage=$('#stage'),gS=$('#gStatic'),gW=$('#gWater'),gB=$('#gBadges'),hitBtn=$('#hit'),hit2=$('#hit2'),hit3=$('#hit3');

/* ---------- scene geometry ---------- */
const BENCH_Y=418;
const FREE=[30,282,92,136];        // chest freezer x,y,w,h
const DISH=[162,396];              // ice dish centre
const CUBE=[162,354];              // ice cube centre
const PAN=[300,390];               // pan centre
const EGG=[300,376];
const CHOCO=[236,408];
const FACE=[54,130];
const BUB=[306,192];               // looking glass centre

/* ---------- state ---------- */
let done=0,cueN=0,cueBoost=false,animating=false;
const S={mode:'open',iceK:1,cookK:0,chocoK:0,zoomK:0,zoomMode:'bits',coldK:0,steamK:0,warmK:0,faceK:0,t:.5};
let bubEls=[],boEls=[];
(()=>{const g=gS;const bg=el('g',{opacity:0},g);bg.id='gBub';
 for(let i=0;i<5;i++){const c=el('circle',{r:2.4,class:'dotw'},bg);bubEls.push(c)}})();

let benchRect=null;
function drawScene(){gW.innerHTML='';const g=gW;
 el('rect',{x:-400,y:-40,width:1400,height:BENCH_Y+40,class:'wall'},g);
 for(let r=0;r<2;r++)for(let c=0;c<30;c++){const x=-400+c*40+(r%2?20:0);
  el('rect',{x:x,y:334+r*28,width:38,height:26,class:'tile'},g)}
 el('rect',{x:-400,y:330,width:1400,height:6,class:'wallband'},g);
 el('rect',{x:110,y:60,width:124,height:100,rx:4,class:'winsky'},g);
 el('path',{d:'M110,136 Q136,114 162,130 Q186,144 234,122 L234,160 L110,160 Z',class:'winhill'},g);
 el('circle',{cx:206,cy:88,r:11,class:'winsun'},g);
 el('rect',{x:110,y:60,width:124,height:100,rx:4,class:'winframe'},g);
 el('line',{x1:172,y1:60,x2:172,y2:160,class:'winframe'},g);
 el('line',{x1:110,y1:110,x2:234,y2:110,class:'winframe'},g);
 el('rect',{x:54,y:250,width:120,height:9,rx:2,class:'shelf'},g);
 el('rect',{x:72,y:230,width:20,height:20,rx:3,class:'jar'},g);
 el('rect',{x:74,y:238,width:16,height:10,class:'jarliq'},g);
 el('rect',{x:104,y:224,width:16,height:26,rx:3,class:'jar'},g);
 el('path',{d:'M142,250 q-6,-16 4,-26 q10,-10 6,-22',class:'plant'},g);
 benchRect=el('rect',{x:-400,y:BENCH_Y,width:1400,height:(480-BENCH_Y),class:'bench'},g);
 el('rect',{x:-400,y:BENCH_Y,width:1400,height:5,class:'benchtop'},g);
 el('path',{d:'M-400,446 q80,5 160,0 q90,-6 180,1 q90,6 180,-1 q90,-5 180,1 q90,5 180,-1 q80,5 160,0',class:'grain'},g);
 /* freezer */
 const fr=S.coldK;
 el('rect',{x:FREE[0],y:FREE[1],width:FREE[2],height:FREE[3],rx:10,class:'freezer'},g);
 el('rect',{x:FREE[0]+5,y:FREE[1]+5,width:FREE[2]-10,height:42,rx:7,class:'freezerlid'},g);
 el('path',{d:`M${FREE[0]+22},${FREE[1]+26} l8,-10 l8,10 M${FREE[0]+22},${FREE[1]+30} l8,10 l8,-10`,class:'frost',opacity:(0.5+0.4*fr).toFixed(2)},g);
 el('line',{x1:FREE[0]+14,y1:FREE[1]+62,x2:FREE[0]+FREE[2]-14,y2:FREE[1]+62,class:'frost',opacity:(0.4+0.4*fr).toFixed(2)},g);
 el('line',{x1:FREE[0]+14,y1:FREE[1]+78,x2:FREE[0]+FREE[2]-26,y2:FREE[1]+78,class:'frost',opacity:(0.3+0.4*fr).toFixed(2)},g);
 el('line',{x1:FREE[0]+FREE[2]-20,y1:FREE[1]+54,x2:FREE[0]+FREE[2]-20,y2:FREE[1]+112,class:'fhandle'},g);
 if(fr>0.02){[[34,262],[58,246],[82,262],[46,228]].forEach((p,i)=>el('circle',{cx:p[0],cy:p[1],r:2.8,class:'dotw',opacity:(fr*(0.85-i*0.16)).toFixed(2)},g))}
 /* ice dish */
 el('ellipse',{cx:DISH[0],cy:DISH[1],rx:62,ry:17,class:'dish'},g);
 const ik=S.iceK;
 if(ik<0.99)el('ellipse',{cx:DISH[0],cy:DISH[1]-4,rx:(16+30*(1-ik)).toFixed(1),ry:(3+6*(1-ik)).toFixed(1),class:'dishwater'},g);
 if(ik>0.02){const s=23*(0.62+0.38*ik),o=(0.55+0.45*ik).toFixed(2);
  el('rect',{x:DISH[0]-s,y:CUBE[1]-s,width:2*s,height:2*s,rx:(3+8*(1-ik)).toFixed(1),class:'ice',opacity:o},g);
  el('line',{x1:DISH[0]-s*0.45,y1:CUBE[1]-s*0.45,x2:DISH[0]-s*0.1,y2:CUBE[1]-s*0.15,class:'iceshine',opacity:o},g)}
 drawRest(g);
}

function drawRest(g){
 /* pan */
 el('line',{x1:PAN[0]+70,y1:PAN[1]-9,x2:PAN[0]+88,y2:PAN[1]-24,class:'panhandle'},g);
 el('ellipse',{cx:PAN[0],cy:PAN[1],rx:72,ry:23,class:'pan'},g);
 el('ellipse',{cx:PAN[0],cy:PAN[1]-3,rx:59,ry:16,class:'paninner'},g);
 /* egg */
 const ck=S.cookK,eggY=EGG[1];
 const ew=ck>0.5?'eggwhite eggset':'eggwhite';
 el('ellipse',{cx:EGG[0]-8,cy:eggY+3,rx:32+2*ck,ry:20-4*ck,class:ew},g);
 el('ellipse',{cx:EGG[0]+18,cy:eggY-3,rx:19,ry:14-3*ck,class:ew},g);
 el('circle',{cx:EGG[0]+5,cy:eggY-1,r:11,class:ck>0.5?'yolk yolkset':'yolk'},g);
 if(ck>0.02&&ck<1)el('circle',{cx:EGG[0]+4,cy:eggY-1,r:(9.5+14*ck).toFixed(1),class:'searing',opacity:(0.55*(1-ck)).toFixed(2)},g);
 /* chocolate */
 el('rect',{x:CHOCO[0]-19,y:CHOCO[1]-19,width:38,height:20,rx:3.5,class:'choco'},g);
 el('line',{x1:CHOCO[0]-19,y1:CHOCO[1]-13,x2:CHOCO[0]+19,y2:CHOCO[1]-13,class:'chocosq'},g);
 el('line',{x1:CHOCO[0],y1:CHOCO[1]-19,x2:CHOCO[0],y2:CHOCO[1]+1,class:'chocosq'},g);
 if(S.chocoK>0.02)el('ellipse',{cx:CHOCO[0],cy:CHOCO[1]-3,rx:(18+7*S.chocoK).toFixed(1),ry:(5+2*S.chocoK).toFixed(1),class:'choco',opacity:(0.55*S.chocoK).toFixed(2)},g);
 /* looking glass (drawn at .78 so it is never the heaviest thing on the wall) */
 const zk=S.zoomK;
 const ZG=el('g',{transform:`translate(${BUB[0]},${BUB[1]}) scale(.78) translate(${-BUB[0]},${-BUB[1]})`},g);
 el('line',{x1:BUB[0]+36,y1:BUB[1]-34,x2:BUB[0]+60,y2:BUB[1]-58,class:'zhandle'},ZG);
 el('circle',{cx:BUB[0],cy:BUB[1],r:52,class:'zoombg'},ZG);
 if(zk>0){
  if(S.zoomMode==='bits'){
   [[-24,-14],[8,-24],[30,-4],[-28,18],[2,22],[28,26],[-6,40]].forEach((p,i)=>el('circle',{cx:BUB[0]+p[0],cy:BUB[1]+p[1],r:4.4-i*0.2,class:'dotw'},ZG));
  }else{
   el('path',{d:`M${BUB[0]-32},${BUB[1]-20} q20,12 32,-2 q15,-14 30,2 q11,13 -7,22 q-17,9 -30,-2 q-15,-11 -26,2`,class:'strand'},ZG);
   el('path',{d:`M${BUB[0]-28},${BUB[1]+18} q17,-15 32,0 q13,13 28,-4`,class:'strandset'},ZG);
   el('circle',{cx:BUB[0]-6,cy:BUB[1]+2,r:3.2,class:'strand',fill:'none'},ZG);
   el('circle',{cx:BUB[0]+18,cy:BUB[1]+6,r:2.8,class:'strand',fill:'none'},ZG);
  }
 }
 el('path',{d:`M${BUB[0]-30},${BUB[1]-16} q22,-14 44,2`,class:'lensshine'},ZG);
 /* face */
 const f=el('g',{},g);
 el('circle',{cx:FACE[0],cy:FACE[1],r:24,class:'skin'},f);
 el('path',{d:'M30,126 Q30,103 54,103 Q78,103 78,126 Q71,113 54,113 Q37,113 30,126 Z',class:'hair'},f);
 el('circle',{cx:46,cy:130,r:2.5,class:'feat'},f);
 el('circle',{cx:62,cy:130,r:2.5,class:'feat'},f);
 if(S.faceK>0.5)el('ellipse',{cx:54,cy:142,rx:4.2,ry:5.2,class:'feat'},f);
 else el('path',{d:`M45,140 Q54,${(141+4*S.warmK).toFixed(1)} 63,140`,class:'smile'},f);
 if(S.warmK>0.03){el('circle',{cx:38,cy:138,r:3.2,class:'blush',opacity:S.warmK.toFixed(2)},f);
  el('circle',{cx:70,cy:138,r:3.2,class:'blush',opacity:S.warmK.toFixed(2)},f)}
 /* steam above the pan */
 const st=Math.max(S.steamK,S.cookK>0.6?0.5:0);
 if(st>0.04){[[252],[268],[284]].forEach((p,i)=>el('path',{d:`M${p[0]},${PAN[1]-26} q-8,-14 0,-26 q8,-12 0,-24`,class:'steam',opacity:(st*(0.85-i*0.2)).toFixed(2)},g))}
 /* opening cue */
 if(S.mode==='open'&&S.iceK>0.98&&S.cookK<0.02)el('circle',{cx:CUBE[0],cy:CUBE[1],r:40,class:'searing',opacity:.3},g);
}
/* ---------- callouts ---------- */
let FS=14,BR=12.5;
function calcScale(){const ls=matchMedia('(orientation) and (min-width:560px)').matches;
 const portrait=!ls&&matchMedia('(orientation:portrait)').matches;
 const slim=portrait&&innerWidth<=360&&cards[step]&&cards[step].lab;
 let vb='0 0 400 480',vbW=400,vbH=480,kk=0;
 const pn=$('#panel');const sr=stage.getBoundingClientRect();
 if(ls){const W=sr.width,H=sr.height,pr=pn.getBoundingClientRect(),pw=pr.width+24,F=Math.max(240,W-pw);kk=Math.min(F/400,H/480)*1.1;
  const x0=pr.left<W/2?200-(W-F/2)/kk:200-F/(2*kk);
  vb=x0.toFixed(2)+' '+(240-H/(2*kk)).toFixed(2)+' '+(W/kk).toFixed(2)+' '+(H/kk).toFixed(2);vbW=W/kk;vbH=H/kk}
 else{const H0=slim?400:480,zoom=slim?1.16:1.0,kc=Math.max(sr.width/400,sr.height/H0)*zoom;
  const crop=H0-sr.height/kc;let k0=kc,vw=sr.width/kc,vh=sr.height/kc,x0=200-vw/2,y0=H0-vh;
  if(crop>40){k0=Math.min(sr.width/400,sr.height/H0);vw=sr.width/k0;vh=sr.height/k0;x0=200-vw/2;y0=H0-vh}
  if(y0<0)y0=0;
  vb=x0.toFixed(2)+' '+y0.toFixed(2)+' '+vw.toFixed(2)+' '+vh.toFixed(2);vbW=vw;vbH=vh}
 scene.setAttribute('viewBox',vb);
 if(benchRect){const bv=scene.viewBox.baseVal;benchRect.setAttribute('height',Math.max(8,(bv.y+bv.height)-BENCH_Y).toFixed(1))}
 const k=kk>0?kk:Math.max(.05,Math.min(sr.width/vbW,sr.height/vbH));
 FS=Math.max(9,Math.ceil(14.8/k*10)/10);BR=Math.max(12.5,Math.round(FS*.62*10)/10);scene.style.setProperty('--fs',FS+'px')}
const LABELS={
 ice:{w:[162,320],o:[162,378],d:26,word:'ice'},
 freezer:{w:[76,300],o:[76,342],d:30,word:'freezer'},
 glass:{w:[306,122],o:[306,180],d:20,word:'glass'},
 egg:{w:[300,320],o:[300,384],d:26,word:'egg'},
 chocolate:{w:[236,366],o:[236,400],d:20,word:'chocolate'}
};
const MARKS={0:['ice'],1:['freezer'],2:['glass'],3:['egg'],4:['freezer'],5:['glass'],6:['ice'],7:['egg'],8:['ice','chocolate','egg'],9:[]};
function drawMark(g,name){const L=LABELS[name];
 const t=el('text',{x:L.w[0],y:L.w[1],class:'objlab','text-anchor':'middle'},g);t.textContent=L.word;
 el('line',{x1:L.w[0],y1:L.w[1]+5,x2:L.o[0],y2:L.o[1]-L.d,class:'lead'},g);
 el('circle',{cx:L.o[0],cy:L.o[1]-L.d,r:2.6,class:'leaddot'},g)}
function renderBadges(){gB.innerHTML='';(MARKS[step]||[]).forEach(n=>{if(n==='ice'&&S.iceK<0.35)return;drawMark(gB,n)})}

/* ---------- ambient life ---------- */
(function loop(){requestAnimationFrame(loop);if(document.hidden)return;
 const t=performance.now()/1000;
 boEls.forEach((c,i)=>{if(!RM)c.setAttribute('transform',`translate(${Math.sin(t*.3+i*1.7)*6} ${Math.cos(t*.22+i*2.3)*5})`)});
 const bg=document.getElementById('gBub');
 if(bg){const on=S.coldK>0.02&&!RM;bg.setAttribute('opacity',on?S.coldK.toFixed(2):0);
  if(on)bubEls.forEach((c,i)=>{const yy=FREE[1]-((t*34+i*37)%90);c.setAttribute('cx',FREE[0]+14+((i*23)%52));c.setAttribute('cy',yy.toFixed(1));c.setAttribute('opacity',Math.max(0,Math.min(1,(FREE[1]-yy)/40)).toFixed(2))})}})();

/* ---------- panel engine ---------- */
let step=0,epoch=0,tapBusy=false;
const capEl=$('#cap'),coachEl=$('#coach'),nextBtn=$('#next'),backBtn=$('#back'),resetBtn=$('#reset'),stepNo=$('#stepno');
const slot=$('#slot'),lab=$('#lab'),sT=$('#sT'),dropBtn=$('#drop');
function setCap(s){capEl.innerHTML='';s.split(' ').forEach((w,i)=>{const sp=document.createElement('span');sp.style.setProperty('--i',i);sp.textContent=w+'\u00A0';capEl.appendChild(sp)})}
function coach(s,cls){coachEl.textContent=s||'';coachEl.className=cls||'';coachEl.classList.toggle('show',!!s);requestAnimationFrame(fitPanel)}
let curHit=null,hintTimer=0;
function armHint(e,s){clearTimeout(hintTimer);hintTimer=setTimeout(()=>{if(e===epoch&&!tapBusy&&!nextBtn.onclick)coach(s,'loud')},6000)}
scene.addEventListener('pointerdown',()=>{const c=cards[step];if(!c||!c.guess||tapBusy)return;coach(c.guess,'loud')});
const HITS=[hitBtn,hit2,hit3];
let hitList=[];
function placeOn(btn,pt){if(!btn)return;if(!pt){btn.style.display='none';return}
 const m=scene.getScreenCTM();if(!m)return;const p=new DOMPoint(pt[0],pt[1]).matrixTransform(m);const r=stage.getBoundingClientRect();
 btn.style.display='block';btn.style.left=Math.max(0,Math.min(r.width-56,p.x-r.left-28))+'px';btn.style.top=Math.max(0,Math.min(r.height-56,p.y-r.top-28))+'px'}
function placeHit(){if(!hitList.length){HITS.forEach(b=>{b.style.display='none'});return}hitList.forEach(t=>placeOn(t.btn,t.pt))}
function setHit(pt,label){hitList=[{btn:hitBtn,pt,label:label||'Marked spot'}];hitBtn.setAttribute('aria-label',hitList[0].label);placeHit()}
function setHits(list){hitList=list.map(t=>({btn:t.btn,pt:t.pt,label:t.label||'Marked spot'}));hitList.forEach(t=>t.btn.setAttribute('aria-label',t.label));placeHit()}
function clearHits(){hitList=[];HITS.forEach(b=>{b.style.display='none';b.onclick=null})}
function showNext(label,fn,doneFlag,line){coach(line||cards[step].analogy||'','done');nextBtn.hidden=false;nextBtn.classList.remove('pop','done');void nextBtn.offsetWidth;nextBtn.classList.add('pop');if(doneFlag)nextBtn.classList.add('done');nextBtn.querySelector('.lbl').textContent=label;nextBtn.onclick=()=>{nextBtn.onclick=null;fn()}}
function hideNext(){nextBtn.hidden=true;nextBtn.onclick=null}
const rail=$('#rail');
function railDraw(){const pb=$('#prog');pb.style.width=(step/(cards.length-1)*100)+'%';pb.setAttribute('aria-valuenow',step+1);pb.setAttribute('aria-valuemax',cards.length);rail.innerHTML='';for(let i=0;i<cards.length;i++){const d=document.createElement('i');d.className=i<step?'on':i===step?'now':'';rail.appendChild(d)}}
const go=(fn)=>{if(tapBusy)return Promise.resolve();tapBusy=true;clearHits();cueN=0;cueBoost=false;renderBadges();animating=true;return fn()};
const fin=(e,n)=>{animating=false;done=Math.max(done,Math.min(n,5));renderBadges(false);if(e!==epoch)return;showNext('Next',()=>enter(n+1))};
const A2=(e,n,fn)=>async()=>{await go(async()=>{await fn();fin(e,n)})};
function labShow(on){slot.classList.toggle('lb',on);$('#panel').classList.toggle('lb',on)}
sT.addEventListener('input',()=>{if(tapBusy)return;S.t=sT.value/100;S.warmK=Math.max(0,(S.t-0.5)*1.4);drawScene()});

const cards=[
{cap:'Why does ice turn into water?',guess:'Tap the ice.',analogy:'Warmth lets the water bits slide past each other. They are still water bits.',
 build(e){armHint(e,cards[0].guess);setHit(CUBE,'The ice cube');
  hitBtn.onclick=A2(e,0,()=>tween(1500,k=>{S.iceK=1-k;drawScene()},ease.io))}},
{cap:'Can you turn it back into ice?',guess:'Tap the freezer.',analogy:'Cool it and the bits lock back into place. Nothing was lost.',
 build(e){armHint(e,cards[1].guess);setHit([70,358],'The freezer');
  hitBtn.onclick=A2(e,1,async()=>{S.coldK=1;drawScene();await tween(1200,k=>{S.iceK=k;drawScene()},ease.io);S.coldK=0.35;drawScene()})}},
{cap:'Why did the ice come back?',guess:'Tap the looking glass.',analogy:'Melting only loosens the bits. Loosened bits can lock again.',
 build(e){armHint(e,cards[2].guess);setHit(BUB,'The looking glass');
  hitBtn.onclick=A2(e,2,async()=>{S.zoomMode='bits';await tween(900,k=>{S.zoomK=k;drawScene()},ease.io)})}},
{cap:'Why does a raw egg set in the pan?',guess:'Tap the pan.',analogy:'Heat ties the egg strands into knots, and the knots stay.',
 build(e){armHint(e,cards[3].guess);setHit([300,392],'The pan');
  hitBtn.onclick=A2(e,3,async()=>{S.steamK=1;await tween(1600,k=>{S.cookK=k;S.warmK=k;S.faceK=k>0.6?1:0;drawScene()},ease.io)})}},
{cap:'Can you make the egg raw again?',guess:'Tap the freezer.',analogy:'Cooling it does not untie the knots. There is no way back.',
 build(e){armHint(e,cards[4].guess);setHit([70,358],'The freezer');
  hitBtn.onclick=A2(e,4,async()=>{S.coldK=1;drawScene();await tween(900,k=>{S.coldK=1-0.6*k;drawScene()},ease.io);S.coldK=0.4;drawScene()})}},
{cap:'So why does one come back?',guess:'Tap the looking glass.',analogy:'Ice bits only move apart. Egg strands get tied. That is the whole difference.',
 build(e){armHint(e,cards[5].guess);setHit(BUB,'The looking glass');
  hitBtn.onclick=A2(e,5,async()=>{S.zoomMode='strands';await tween(900,k=>{S.zoomK=k;drawScene()},ease.io)})}},
{cap:'Melt it. Freeze it. Does it come back?',guess:'Set the heat, then tap Melt it.',analogy:'However fast it melts, freezing brings the ice back.',lab:true,
 build(e){armHint(e,cards[6].guess);labShow(true);let st=0;
  dropBtn.textContent='Melt it';
  dropBtn.onclick=async()=>{if(tapBusy||e!==epoch)return;tapBusy=true;
   if(st===0){await tween(1800-(S.t*900),k=>{S.iceK=1-k;drawScene()},ease.io);if(e!==epoch)return;S.iceK=0;drawScene();renderBadges();st=1;dropBtn.textContent='Freeze it';coach('Now put it in the freezer.');tapBusy=false;return}
   await tween(1200,k=>{S.iceK=k;drawScene()},ease.io);if(e!==epoch)return;S.iceK=1;drawScene();st=2;dropBtn.textContent='Melt it again';
   dropBtn.style.display='none';tapBusy=false;showNext('Next',()=>enter(7),false,S.t>0.6?'Melted fast, and it still came back.':'Melted slowly, and it still came back.')}}},
{cap:'Can the freezer undo cooking?',guess:'Set the heat, then tap Cook it.',analogy:'Once the egg is set, cold cannot undo it.',lab:true,
 build(e){armHint(e,cards[7].guess);labShow(true);let st=0;
  dropBtn.textContent='Cook it';
  dropBtn.onclick=async()=>{if(tapBusy||e!==epoch)return;tapBusy=true;
   if(st===0){S.steamK=1;await tween(1800-(S.t*900),k=>{S.cookK=k;S.warmK=k;S.faceK=k>0.6?1:0;drawScene()},ease.io);if(e!==epoch)return;st=1;dropBtn.textContent='Try the freezer';coach('Now try to bring it back.');tapBusy=false;return}
   S.coldK=1;drawScene();await tween(900,k=>{S.coldK=1-0.55*k;drawScene()},ease.io);if(e!==epoch)return;S.coldK=0.35;drawScene();
   st=2;dropBtn.style.display='none';tapBusy=false;showNext('Next',()=>enter(8),false,'It stayed cooked. There is no way back.')}}},
{cap:'Which one cannot come back?',guess:'Tap the one that stays changed.',analogy:'The egg stays set. Heat tied it for good.',
 build(e){armHint(e,cards[8].guess);
  setHits([{btn:hitBtn,pt:EGG,label:'The cooked egg'},{btn:hit2,pt:CUBE,label:'The ice'},{btn:hit3,pt:CHOCO,label:'The chocolate'}]);
  hit2.onclick=()=>{if(tapBusy||e!==epoch)return;coach('Ice melts and freezes back. Try again.')};
  hit3.onclick=()=>{if(tapBusy||e!==epoch)return;coach('Chocolate melts and sets back. Try again.')};
  hitBtn.onclick=()=>{if(tapBusy||e!==epoch)return;go(async()=>{await tween(900,q=>{S.cookK=q;S.steamK=q;drawScene()},ease.io);fin(e,8)})}}},
{cap:'Some changes let go. Some tie knots.',guess:'',analogy:'Melting lets the bits go. Cooking ties the strands. That is reversible and irreversible.',finale:true,
 build(e){labShow(false);showNext('I get it!',async()=>{hideNext();tapBusy=true;animating=true;
   S.iceK=1;S.cookK=0;S.steamK=0;S.zoomK=0;S.warmK=0;S.faceK=0;drawScene();
   await tween(1400,k=>{S.iceK=1-k;drawScene()},ease.io);
   await tween(1200,k=>{S.iceK=k;drawScene()},ease.io);
   S.steamK=1;await tween(1400,k=>{S.cookK=k;S.warmK=k;S.faceK=k>0.6?1:0;drawScene()},ease.io);
   animating=false;tapBusy=false;if(e!==epoch)return;calcScale();renderBadges(false);
   nextBtn.hidden=false;nextBtn.querySelector('.lbl').textContent='Play again';nextBtn.onclick=()=>{nextBtn.onclick=null;enter(0)}},true)}}
];

function setState(n){
 S.mode=n===0?'open':'main';
 S.iceK=(n===1)?0:1;
 const hot=(n===3||n===4||n===5);
 S.cookK=(hot||n===8)?1:0;
 S.chocoK=0;
 S.zoomK=0;
 S.zoomMode=n===5?'strands':'bits';
 S.coldK=0;S.steamK=hot?1:0;S.warmK=hot?1:0;S.faceK=hot?1:0;
 sT.value=50;S.t=0.5}
function enter(n){clearTimeout(hintTimer);epoch++;const e=epoch;step=n;tapBusy=false;animating=false;hideNext();clearHits();dropBtn.onclick=null;dropBtn.style.display='';labShow(false);
 backBtn.style.visibility=n===0?'hidden':'';railDraw();
 done=n>=5?5:n;cueN=n<=4?n+1:0;cueBoost=n===0;
 slot.style.height=(cards[n].lab?slotH.l:slotH.n)+'px';capEl.style.minHeight=capH.u+'px';
 setState(n);drawScene();renderBadges(true);
 resetBtn.style.display=cards[n].finale?'none':'';
 setCap(cards[n].cap);coach(cards[n].guess||'','say');stepNo.textContent=(n+1)+' / '+cards.length;cards[n].build(e);
 {const o=FS;calcScale();if(o!==FS)renderBadges(false)}placeHit();
 requestAnimationFrame(()=>{const o=FS;calcScale();if(o!==FS)renderBadges(false);placeHit();fitPanel()});
 setTimeout(()=>{if(e!==epoch)return;const o=FS;calcScale();if(o!==FS)renderBadges(false);placeHit();fitPanel()},250);
 $('#app').classList.add('lead');setTimeout(()=>{if(epoch===e)$('#app').classList.remove('lead')},1500)}
backBtn.onclick=()=>{if(step>0)enter(step-1)};
resetBtn.onclick=()=>enter(0);
addEventListener('keydown',ev=>{if(ev.ctrlKey||ev.metaKey||ev.altKey||ev.shiftKey||ev.repeat)return;
 if(ev.target&&ev.target.closest&&ev.target.closest('button,input,select,textarea,[role="dialog"]'))return;
 if(ev.key==='ArrowRight'){if(cards[step].finale)return;if(!nextBtn.hidden&&nextBtn.onclick)nextBtn.click()}
 else if(ev.key==='ArrowLeft'&&step>0)enter(step-1)});

/* ---------- keep the floating panel from ever inner-scrolling ---------- */
function fitPanel(){const pn=$('#panel');if(!pn)return;let h=parseFloat(slot.style.height);if(!(h>0))return;
 let g=26;while(g-->0&&pn.scrollHeight>pn.clientHeight&&h>110){h-=2;slot.style.height=h+'px'}
 slotH.n=h;pn.scrollTop=0}

/* ---------- reserve fixed heights so nothing moves under the finger ---------- */
const DYN=['Now put it in the freezer.','Melted fast, and it still came back.','Melted slowly, and it still came back.','Now try to bring it back.','It stayed cooked. There is no way back.','Ice melts and freezes back. Try again.','Chocolate melts and sets back. Try again.'];
let slotH={n:0,l:0},capH={u:0};
function reserve(){const sC=coachEl.textContent,sH=coachEl.className,sCap=capEl.innerHTML;
 const pn=$('#panel');
 capEl.style.minHeight='';let ch=0;
 cards.forEach(d=>{setCap(d.cap);ch=Math.max(ch,capEl.scrollHeight)});
 capH={u:ch+2};
 slot.style.height='auto';
 let hN=0,hL=0;
 cards.forEach(d=>{
  const texts=(d.lab?[d.guess||''].concat(DYN):[d.guess||'',d.analogy||'']);
  if(d.lab){slot.classList.add('lb');pn.classList.add('lb')}
  texts.forEach(t=>{coachEl.textContent=t;const h=slot.offsetHeight;if(d.lab)hL=Math.max(hL,h);else hN=Math.max(hN,h)});
  if(d.lab){slot.classList.remove('lb');pn.classList.remove('lb')}});
 const hU=Math.max(hN,hL);slot.style.height=hU+'px';slotH={n:hU,l:hU};
 fitPanel();
 capEl.style.minHeight=capH.u+'px';
 coachEl.textContent=sC;coachEl.className=sH;capEl.innerHTML=sCap}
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
window.__dbg={enter,get step(){return step}};

/* theme toggle */
(()=>{const b=$('#theme-btn'),r=document.documentElement;
 const set=d=>{if(d)r.setAttribute('data-theme','dark');else r.removeAttribute('data-theme');b.setAttribute('aria-pressed',d?'true':'false');b.setAttribute('aria-label',d?'Light mode':'Dark mode');try{localStorage.setItem('cyg-theme',d?'dark':'light')}catch(e){}
  const t=document.querySelector('meta[name=theme-color]');if(t)t.content=d?'#0C1826':'#F7FBFD'};
 set(r.getAttribute('data-theme')==='dark'||localStorage.getItem('cyg-theme')==='dark');
 b.addEventListener('click',()=>set(r.getAttribute('data-theme')!=='dark'))})();
