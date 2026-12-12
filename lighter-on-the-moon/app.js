(function(){
'use strict';
var $=Kit.$;
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var TEST=/[?&]test/.test(location.search);
var NS='http://www.w3.org/2000/svg';
var MASS=30,V0=Math.sqrt(9.81),TSJ=.8,TSL=1.6,AMAX=3,HMAX=42,SOFT=2;
/* worlds in order of pull: name, surface gravity m/s2 (NASA fact sheets) */
var WD=[{n:'Moon',g:1.62},{n:'Earth',g:9.81},{n:'Jupiter',g:24.79}];
function jumpH(g){return V0*V0/(2*g)}
function kgOf(g){return Math.round(MASS*g/9.81)}
function f1(v){return (Math.round(v*10)/10).toFixed(1)}

var STEPS=[
 {q:'Would you weigh the same on the Moon?',b:'On Earth, gravity pulls you back down within a second of every jump. Each world has its own pull, and a scale measures that pull.',ctl:'button',act:'Jump',label:'Jump'},
 {q:'What happens if you jump the same way on the Moon?',b:'The Moon pulls about 6 times less than Earth, so the same jump goes about 6 times higher and the fall is slow. You still come back down.',ctl:'button',act:'Jump on the Moon',label:'Jump on the Moon'},
 {q:'Does a scale show the same number on every world?',b:'No. A scale shows how hard a world pulls on you. The same child reads 5 on the Moon, 30 on Earth and 76 at Jupiter\'s cloud tops.',ctl:'slider',label:'World'},
 {q:'Can a lander still fall hard on the Moon?',b:'Yes. The pull is weak, but it keeps adding speed all the way down, so an engine has to push back.',ctl:'button',act:'Drop the lander',label:'Drop the lander'},
 {q:'Can you land the lander gently?',b:'',ctl:'slider',label:'Engine thrust'}
];
var WIN='A soft landing. The engine pushes up against the Moon\'s pull. Earth pulls about 6 times harder, so a landing there takes about 6 times the push.';
var N=STEPS.length;
var S={step:0,wi:1,jt:-1,jmax:0,jdone:false,lt:0,fx:0,seen:{},ready:[],rev:false,done:false,clock:0,
 h:30,v:0,state:'ready',spd:0,crT:0,thr:0,lastV:0};
function clamp(v,a,b){return v<a?a:v>b?b:v}

var progress=$('progress'),callout=$('callout'),ctl=$('ctl'),ctlLab=$('ctlLab'),btnNext=$('btnNext'),btnBack=$('btnBack'),btnAct=$('btnAct'),actions=$('actions'),finale=$('finale'),labelsEl=$('labels'),stage=$('stage');
for(var i=0;i<N;i++)progress.appendChild(document.createElement('i'));
var rd=document.createElement('div');rd.className='lab';labelsEl.appendChild(rd);
Kit.audio.init();
var dlg=Kit.dialog();
var mark=function(){};

/* ---------- svg scene, drawn in screen pixels ---------- */
var svg=document.createElementNS(NS,'svg');svg.setAttribute('role','img');stage.appendChild(svg);
function el(n,a,p){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);(p||svg).appendChild(e);return e}
var defs=el('defs',{});
var grad=el('linearGradient',{id:'skyg',x1:0,y1:0,x2:0,y2:1},defs);
var st1=el('stop',{offset:'0'},grad),st2=el('stop',{offset:'1'},grad);
var sky=el('rect',{x:0,y:0,fill:'url(#skyg)'});
var gDeco=el('g',{});
var stars=[];for(i=0;i<18;i++)stars.push(el('circle',{r:1.4,fill:'#fff'},gDeco));
var earthDisc=el('circle',{r:12,fill:'#3f86e6'},gDeco),earthLand=el('ellipse',{rx:5,ry:3,fill:'#4fa05a'},gDeco);
var sun=el('circle',{r:16,fill:'#ffd84d'},gDeco),cl1=el('ellipse',{fill:'#fff',opacity:.85},gDeco),cl2=el('ellipse',{fill:'#fff',opacity:.85},gDeco);
var bands=[el('rect',{opacity:.16},gDeco),el('rect',{opacity:.12},gDeco),el('rect',{opacity:.28},gDeco)];
var gGround=el('g',{});
var ground=el('rect',{x:0},gGround),gedge=el('line',{'stroke-width':3},gGround);
var craters=[el('ellipse',{opacity:.35},gGround),el('ellipse',{opacity:.35},gGround),el('ellipse',{opacity:.35},gGround)];
var gstripes=[el('rect',{opacity:.4},gGround),el('rect',{opacity:.4},gGround)];
var gRule=el('g',{}),ticks=[],tickT=[];
for(i=0;i<4;i++){ticks.push(el('line',{class:'rule'},gRule));var tt=el('text',{class:'tx'},gRule);tickT.push(tt)}
var gApex=el('g',{}),apexL=el('line',{class:'apex'},gApex),apexT=el('text',{class:'tx','text-anchor':'end'},gApex),ghostL=el('line',{class:'apex'},gApex),ghostT=el('text',{class:'tx','text-anchor':'end'},gApex);
var shadow=el('ellipse',{fill:'#000',opacity:.25});
/* child in a space suit, feet at 0, 104 units tall */
var child=el('g',{}),childIn=el('g',{},child);
var SUIT='#f2f5fa',EDGE='#5b6f8c';
el('rect',{x:-18,y:-26,width:15,height:26,rx:6,fill:SUIT,stroke:EDGE,'stroke-width':2.2},childIn);
el('rect',{x:3,y:-26,width:15,height:26,rx:6,fill:SUIT,stroke:EDGE,'stroke-width':2.2},childIn);
el('rect',{x:-24,y:-64,width:48,height:42,rx:15,fill:SUIT,stroke:EDGE,'stroke-width':2.2},childIn);
el('rect',{x:-33,y:-60,width:10,height:28,rx:5,fill:SUIT,stroke:EDGE,'stroke-width':2.2},childIn);
el('rect',{x:23,y:-60,width:10,height:28,rx:5,fill:SUIT,stroke:EDGE,'stroke-width':2.2},childIn);
el('rect',{x:-24,y:-50,width:48,height:9,fill:'#e0553a'},childIn);
el('circle',{cx:0,cy:-82,r:26,fill:SUIT,stroke:EDGE,'stroke-width':2.2},childIn);
el('ellipse',{cx:3,cy:-82,rx:17,ry:13,fill:'#1d3b6e'},childIn);
el('ellipse',{cx:-3,cy:-87,rx:6,ry:3,fill:'#8fb6f0',opacity:.8},childIn);
/* lander, feet at 0, 70 units tall */
var lander=el('g',{}),flame=el('path',{fill:'#ffb02e'},lander);
el('line',{x1:-20,y1:-16,x2:-38,y2:0,stroke:EDGE,'stroke-width':4,'stroke-linecap':'round'},lander);
el('line',{x1:20,y1:-16,x2:38,y2:0,stroke:EDGE,'stroke-width':4,'stroke-linecap':'round'},lander);
el('ellipse',{cx:-40,cy:-1,rx:8,ry:3,fill:EDGE},lander);el('ellipse',{cx:40,cy:-1,rx:8,ry:3,fill:EDGE},lander);
el('path',{d:'M-10 -16 L10 -16 L15 -6 L-15 -6 Z',fill:'#6b7686'},lander);
el('rect',{x:-25,y:-54,width:50,height:40,rx:9,fill:'#dfe5ee',stroke:EDGE,'stroke-width':2.2},lander);
el('path',{d:'M-25 -54 L-13 -70 L13 -70 L25 -54 Z',fill:'#e0553a',stroke:EDGE,'stroke-width':2.2,'stroke-linejoin':'round'},lander);
el('circle',{cx:0,cy:-35,r:9,fill:'#1d3b6e',stroke:EDGE,'stroke-width':2},lander);
var dust=[];for(i=0;i<6;i++)dust.push(el('circle',{r:4,fill:'#fff',opacity:0}));
var FREE=null,GY=0,PPM=30,PPL=3,CX=0,CHPX=50,LPX=60;

function fitFree(){
 var W=innerWidth,H=innerHeight,d=$('dock').getBoundingClientRect(),h=$('hud').getBoundingClientRect();
 var side=d.left>W*.25,sm=innerHeight<=450;
 if(side)return{x:(sm?62:8),y:h.bottom+6,w:Math.max(80,d.left-16-(sm?54:0)),h:H-h.bottom-18,side:true,W:W,H:H};
 return{x:8,y:h.bottom+4,w:W-16,h:Math.max(80,d.top-h.bottom-12),side:false,W:W,H:H};
}
function reserveCallout(){
 var save=callout.textContent,h=0;callout.classList.remove('swap');
 var s=STEPS[S.step];callout.style.minHeight='0';callout.textContent=s.q+' '+s.b;h=Math.ceil(callout.getBoundingClientRect().height);
 if(S.step===N-1){callout.textContent=WIN;h=Math.max(h,Math.ceil(callout.getBoundingClientRect().height))}
 callout.textContent=save;callout.style.minHeight=h+'px';
}
function layout(){
 reserveCallout();FREE=fitFree();
 svg.setAttribute('viewBox','0 0 '+FREE.W+' '+FREE.H);
 sky.setAttribute('width',FREE.W);sky.setAttribute('height',FREE.H);
 GY=FREE.y+FREE.h-38;
 var avail=GY-FREE.y-6;
 PPM=avail/(3.03+1.3+.25);CHPX=1.3*PPM;
 LPX=clamp(avail*.22,38,64);PPL=(avail-LPX-4)/HMAX;
 CX=FREE.x+FREE.w/2;
 ground.setAttribute('y',GY);ground.setAttribute('width',FREE.W);ground.setAttribute('height',FREE.H-GY+4);
 gedge.setAttribute('x1',0);gedge.setAttribute('x2',FREE.W);gedge.setAttribute('y1',GY);gedge.setAttribute('y2',GY);
 stars.forEach(function(s,i){s.setAttribute('cx',(FREE.x+((i*53)%97)/97*FREE.w).toFixed(1));s.setAttribute('cy',(FREE.y+8+((i*37)%89)/89*(GY-FREE.y-24)).toFixed(1));s.setAttribute('r',i%3?1.2:1.9)});
 var ex=FREE.x+FREE.w*.8,ey=FREE.y+(GY-FREE.y)*.2;
 earthDisc.setAttribute('cx',ex);earthDisc.setAttribute('cy',ey);earthLand.setAttribute('cx',ex-3);earthLand.setAttribute('cy',ey-2);
 sun.setAttribute('cx',FREE.x+FREE.w*.18);sun.setAttribute('cy',FREE.y+(GY-FREE.y)*.2);
 cl1.setAttribute('cx',FREE.x+FREE.w*.72);cl1.setAttribute('cy',FREE.y+(GY-FREE.y)*.22);cl1.setAttribute('rx',26);cl1.setAttribute('ry',9);
 cl2.setAttribute('cx',FREE.x+FREE.w*.4);cl2.setAttribute('cy',FREE.y+(GY-FREE.y)*.38);cl2.setAttribute('rx',20);cl2.setAttribute('ry',7);
 bands.forEach(function(b,i){var hh=(GY-FREE.y)*.14;b.setAttribute('x',0);b.setAttribute('width',FREE.W);b.setAttribute('height',hh);b.setAttribute('y',FREE.y+(GY-FREE.y)*(.12+i*.3))});
 craters.forEach(function(c,i){c.setAttribute('cx',FREE.x+FREE.w*(.18+i*.32));c.setAttribute('cy',GY+10+i*3);c.setAttribute('rx',16+i*6);c.setAttribute('ry',4+i)});
 gstripes.forEach(function(s,i){s.setAttribute('x',0);s.setAttribute('width',FREE.W);s.setAttribute('height',5);s.setAttribute('y',GY+9+i*14)});
 draw();mark();
}
function pal(){
 var dk=Kit.theme.get()==='dark',n=S.step>=3?0:S.wi;
 if(n===0)return dk?{a:'#070c1a',b:'#111b36',g:'#6c7380',e:'#50565f'}:{a:'#17213f',b:'#2a3a63',g:'#aab0b9',e:'#8a919b'};
 if(n===1)return dk?{a:'#1a3a66',b:'#2c5a8f',g:'#2f6a2f',e:'#245224'}:{a:'#6fbdf0',b:'#cde9ff',g:'#4f9a45',e:'#3b7a34'};
 return dk?{a:'#5a2f1c',b:'#8a4a26',g:'#7a3526',e:'#5e281c'}:{a:'#d9733a',b:'#f0a35e',g:'#b5503a',e:'#8f3b2a'};
}
/* jump height of the child at time t (real seconds since takeoff) */
function yAt(t,g){
 if(t<=0)return 0;
 var ts=t*TSJ,air=2*V0/g;
 if(RM){return t<1.2?jumpH(g):0}
 return ts>=air?0:V0*ts-.5*g*ts*ts;
}
function airReal(g){return RM?1.2:2*V0/g/TSJ}
function draw(){
 if(!FREE)return;
 var st=S.step,jumpScene=st<3,n=jumpScene?S.wi:0,g=WD[n].g,p=pal();
 st1.style.stopColor=p.a;st2.style.stopColor=p.b;
 ground.setAttribute('fill',p.g);gedge.setAttribute('stroke',p.e);
 var m=n===0,e=n===1,j=n===2;
 stars.forEach(function(s){s.style.display=m?'':'none'});
 earthDisc.style.display=earthLand.style.display=m?'':'none';
 sun.style.display=cl1.style.display=cl2.style.display=e?'':'none';
 bands.forEach(function(b){b.style.display=j?'':'none';b.setAttribute('fill','#ffe9cc')});
 craters.forEach(function(c){c.style.display=m?'':'none';c.setAttribute('fill',p.e)});
 gstripes.forEach(function(s){s.style.display=j?'':'none';s.setAttribute('fill','#f2a56b')});
 var lc=n===0?'#e8f0ff':(Kit.theme.get()==='dark'?'#e9f1fc':'#10243f');
 ticks.forEach(function(t){t.style.stroke=lc});apexL.style.stroke=ghostL.style.stroke=lc;
 /* rulers */
 var tk=jumpScene?[1,2,3]:[10,20,30,40],ppu=jumpScene?PPM:PPL,unit=jumpScene?' m':' m';
 for(var i=0;i<4;i++){
  var on=i<tk.length;ticks[i].style.display=tickT[i].style.display=on?'':'none';
  if(on){var y=GY-tk[i]*ppu,x=FREE.x+6;ticks[i].setAttribute('x1',x);ticks[i].setAttribute('x2',x+12);ticks[i].setAttribute('y1',y);ticks[i].setAttribute('y2',y);tickT[i].setAttribute('x',x+16);tickT[i].setAttribute('y',y+5);tickT[i].textContent=tk[i]+unit}
 }
 /* apex lines */
 var lx1=FREE.x+54,lx2=FREE.x+FREE.w-8;
 var showApex=jumpScene&&(st===2||S.jmax>0),hA=jumpH(g);
 if(st===2)hA=jumpH(g);else hA=S.jmax;
 apexL.style.display=apexT.style.display=showApex?'':'none';
 if(showApex){var ya=GY-hA*PPM;apexL.setAttribute('x1',lx1);apexL.setAttribute('x2',lx2);apexL.setAttribute('y1',ya);apexL.setAttribute('y2',ya);apexT.setAttribute('x',lx2);apexT.setAttribute('y',ya-6);apexT.textContent=WD[n].n}
 var showGhost=st===1;
 ghostL.style.display=ghostT.style.display=showGhost?'':'none';
 if(showGhost){var yg=GY-jumpH(9.81)*PPM;ghostL.setAttribute('x1',lx1);ghostL.setAttribute('x2',lx2);ghostL.setAttribute('y1',yg);ghostL.setAttribute('y2',yg);ghostT.setAttribute('x',lx2);ghostT.setAttribute('y',yg-6);ghostT.textContent='Earth'}
 /* child */
 child.style.display=shadow.style.display=jumpScene?'':'none';
 var jy=yAt(S.jt,g),sy=1,sx=1;
 if(S.jt<0&&S.jt>-.18&&S.jt!==-1)sy=.84,sx=1.08;
 if(S.lt>0&&!RM){var q=S.lt/.2;sy=1-.16*q;sx=1+.08*q}
 var cs=CHPX/104;
 child.setAttribute('transform','translate('+CX.toFixed(1)+' '+(GY-jy*PPM).toFixed(1)+') scale('+(cs*sx).toFixed(3)+' '+(cs*sy).toFixed(3)+')');
 var shK=clamp(1-jy/3.4,.3,1);
 shadow.setAttribute('cx',CX);shadow.setAttribute('cy',GY+3);shadow.setAttribute('rx',(CHPX*.34*shK).toFixed(1));shadow.setAttribute('ry',(CHPX*.07*shK).toFixed(1));
 /* lander */
 lander.style.display=jumpScene?'none':'';
 if(!jumpScene){
  var ls=LPX/70,ly=GY-S.h*PPL;
  lander.setAttribute('transform','translate('+CX.toFixed(1)+' '+ly.toFixed(1)+') scale('+ls.toFixed(3)+')');
  var th=st===4?S.thr:0,fl=(st===4&&S.state!=='down')?th*.5:0;
  if(S.state==='fall'&&st===3)fl=0;
  flame.setAttribute('d',fl>1?'M-9 -6 L0 '+(-6+4+fl).toFixed(1)+' L9 -6 Z':'M0 0');
  shadow.style.display='';var k=clamp(1-S.h/60,.3,1);
  shadow.setAttribute('cx',CX);shadow.setAttribute('cy',GY+3);shadow.setAttribute('rx',(LPX*.5*k).toFixed(1));shadow.setAttribute('ry',(LPX*.07*k).toFixed(1));
 }
 /* dust */
 dust.forEach(function(d,i){
  if(S.fx>0&&!RM){var t=1-S.fx,dir=i<3?-1:1,k=(i%3)+1;d.setAttribute('cx',(CX+dir*(14+k*10+t*30*k)).toFixed(1));d.setAttribute('cy',(GY-3-t*8*k).toFixed(1));d.setAttribute('r',(3+t*5).toFixed(1));d.setAttribute('opacity',(S.fx*.8).toFixed(2));d.setAttribute('fill',pal().e==='#50565f'||pal().e==='#8a919b'?'#d7dce4':'#e6e0d8')}
  else d.setAttribute('opacity',0);
 });
 svg.setAttribute('aria-label',jumpScene?('A child in a space suit on '+WD[n].n+', jump height '+f1(jumpH(g))+' metres'):('A lander '+Math.round(S.h)+' metres above the Moon'));
 label();
}
function label(){
 var st=S.step,txt='',n=S.wi;
 if(st<2)txt=S.jmax>0?WD[n].n+': jump '+f1(S.jmax)+' m':'';
 else if(st===2)txt=WD[n].n+': jump '+f1(jumpH(WD[n].g))+' m, scale '+kgOf(WD[n].g)+' kg';
 else if(st===3){
  if(S.state==='ready')txt='Height '+Math.round(S.h)+' m';
  else if(S.state==='fall')txt='Height '+Math.round(S.h)+' m, speed '+f1(Math.abs(S.v))+' m/s';
  else txt='Landed at '+f1(S.spd)+' m/s';
 }else{
  if(S.done)txt='Landed at '+f1(S.spd)+' m/s. Soft landing';
  else if(S.state==='crash')txt='Landed at '+f1(S.spd)+' m/s. Bumpy';
  else if(S.state==='ready')txt='Height '+Math.round(S.h)+' m';
  else txt='Height '+Math.round(S.h)+' m, speed '+f1(Math.abs(S.v))+' m/s';
 }
 if(txt!==rd.textContent)rd.textContent=txt;
 rd.classList.toggle('on',!!txt);
 rd.style.maxWidth=Math.max(120,FREE.x+FREE.w-16)+'px';
 var rw=rd.offsetWidth,lo=8,rx=Math.min(clamp(FREE.x+FREE.w/2,lo+rw/2,FREE.x+FREE.w-8-rw/2),FREE.x+FREE.w-8-rw/2);
 rd.style.transform='translate('+Math.round(rx)+'px,'+Math.round(FREE.y+FREE.h-4)+'px) translate(-50%,-100%)';
}

/* ---------- steps ---------- */
function ctlText(){
 if(S.step===2)ctlLab.textContent='World: '+WD[S.wi].n;
 else if(S.step===4)ctlLab.textContent='Thrust: '+Math.round(ctl.value);
}
function setCtl(){
 if(S.step===2){ctl.min=0;ctl.max=2;ctl.step=1;ctl.value=S.wi}
 else if(S.step===4){ctl.min=0;ctl.max=100;ctl.step=1;ctl.value=0}
 S.lastV=+ctl.value;
}
function actLabel(){
 var st=S.step,t=STEPS[st].act||'';
 if(st===3&&S.state==='down')t='Drop again';
 btnAct.textContent=t;btnAct.setAttribute('aria-label',t||'Action');
}
function enter(n,instant){
 S.step=n;S.rev=false;S.done=false;S.jt=-1;S.jmax=0;S.jdone=false;S.lt=0;S.fx=0;S.seen={};S.state='ready';S.v=0;S.spd=0;S.thr=0;S.crT=0;
 S.wi=n===0?1:n===1?0:n===2?1:0;
 S.h=n===3?30:HMAX-2;
 if(n===2){S.seen[1]=1;S.jt=-.5}
 var d=STEPS[n];
 setCtl();actLabel();ctlText();
 btnAct.style.display=d.ctl==='button'?'':'none';
 ctl.style.display=ctlLab.style.display=d.ctl==='slider'?'':'none';
 ctl.setAttribute('aria-label',d.label);
 ctl.classList.toggle('cue',d.ctl==='slider'&&!RM);
 btnAct.classList.toggle('cue',d.ctl==='button'&&!RM);
 var go=function(){
  callout.textContent=S.rev?d.q+' '+d.b:d.q;callout.classList.remove('swap');
  var kids=progress.children;for(var i=0;i<kids.length;i++)kids[i].className=i<n?'past':i===n?'on':'';
  progress.setAttribute('aria-label','Step '+(n+1)+' of '+N);
 };
 if(instant||RM)go();else{callout.classList.add('swap');setTimeout(go,180)}
 layout();sync();mark();
}
function sync(){
 var n=S.step,ready=!!S.ready[n],fin=n===N-1&&S.done;
 if(ready&&!S.rev&&!fin&&n<N-1){S.rev=true;callout.textContent=STEPS[n].q+' '+STEPS[n].b}
 btnBack.classList.toggle('gone',n===0||fin);
 var nv=ready&&n<N-1;
 btnNext.classList.toggle('gone',!nv);
 actions.classList.toggle('gone',fin);finale.classList.toggle('gone',!fin);
 if(nv&&!btnNext.dataset.lit){btnNext.dataset.lit='1';if(!RM){btnNext.classList.remove('pulse');void btnNext.offsetWidth;btnNext.classList.add('pulse')}}
 if(!nv)delete btnNext.dataset.lit;
}
function goNext(){if(!S.ready[S.step]||S.step>=N-1)return;enter(S.step+1)}
function goBack(){if(S.step<=0)return;S.done=false;enter(S.step-1)}
var nextBtn=btnNext;nextBtn.addEventListener('click',goNext);
btnBack.addEventListener('click',goBack);
$('btnAgain').addEventListener('click',function(){S.ready=[];enter(0)});
document.addEventListener('keydown',function(e){
 if(dlg.isOpen())return;
 if(document.activeElement===ctl)return;
 if(e.key==='ArrowRight'){e.preventDefault();goNext()}
 else if(e.key==='ArrowLeft'){e.preventDefault();goBack()}
});
['change','pointerup','touchend'].forEach(function(n){ctl.addEventListener(n,function(){if(n!=='change'||!ctl.matches(':focus-visible'))ctl.blur()})});

function changed(){draw();sync();mark()}
function startJump(){S.jt=-.18;S.jmax=0}
ctl.addEventListener('input',function(){
 var st=S.step,v=+ctl.value;
 ctl.classList.remove('cue');
 if(st===2){
  if(v!==S.wi){S.wi=v;S.seen[v]=1;S.jt=-.5;S.jmax=0;S.lt=0;Kit.audio.play('plant',.4);if(S.seen[0]&&S.seen[1]&&S.seen[2])S.ready[2]=true}
 }
 if(st===4){
  S.thr=v;
  if(S.state==='ready')S.state='fall';
 }
 S.lastV=v;ctlText();changed();
});
btnAct.addEventListener('click',function(){
 var st=S.step;btnAct.classList.remove('cue');
 if(st<2){if(S.jt!==-1)return;startJump();Kit.audio.play('plant',.7);changed()}
 else if(st===3){
  if(S.state==='fall')return;
  S.h=30;S.v=0;S.state='fall';S.fx=0;actLabel();changed();
 }
});

function land(){
 S.jt=S.step===2?-.6:-1;S.lt=.2;S.fx=1;S.jdone=true;
 Kit.audio.play('hear',.4);
 if(S.step<2)S.ready[S.step]=true;
}
function tick(dt,markDirty,take){
 S.clock+=dt;
 var st=S.step;
 if(st<3){
  if(S.jt!==-1){
   var was=S.jt;S.jt+=dt;
   var g=WD[S.wi].g;
   if(S.jt>0){S.jmax=Math.max(S.jmax,yAt(S.jt,g));if(S.jt>=airReal(g)){land()}}
   markDirty();
  }
 }
 if(S.lt>0){S.lt=Math.max(0,S.lt-dt);markDirty()}
 if(S.fx>0){S.fx=Math.max(0,S.fx-dt*1.6);markDirty()}
 if(st===3||st===4){
  if(S.state==='fall'){
   var ds=dt*TSL,a=1.62-(st===4?S.thr/100*AMAX:0);
   S.v+=a*ds;S.h-=S.v*ds;
   if(S.h>=HMAX){S.h=HMAX;if(S.v<0)S.v=0}
   if(S.h<=0){
    S.h=0;S.spd=Math.max(0,S.v);S.fx=1;
    if(st===3){S.state='down';S.ready[3]=true;actLabel()}
    else if(S.spd<=SOFT){S.state='down';S.done=true;S.ready[4]=true;Kit.audio.play('win',1);callout.textContent=WIN;sync()}
    else{S.state='crash';S.crT=1.6}
   }
   markDirty();
  }else if(S.state==='crash'){
   S.crT-=dt;
   if(S.crT<=0){S.state='ready';S.h=HMAX-2;S.v=0;S.thr=0;ctl.value=0;ctlText()}
   markDirty();
  }
 }
 sync();
 if(take())draw();
}

Kit.theme.init(function(){mark()});
var loop=Kit.loop(tick);
mark=loop.mark;
layout();
enter(0,true);
addEventListener('resize',function(){layout();mark()});
if(window.visualViewport)visualViewport.addEventListener('resize',function(){layout();mark()});
if(!/[?&]noloop/.test(location.search))loop.start();
if(TEST){window.TG={S:S,enter:enter,layout:layout,tick:function(n,dt){for(var i=0;i<n;i++)tick(dt,function(){},function(){return true})}}}
})();
