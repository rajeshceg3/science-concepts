(function(){
'use strict';
var $=Kit.$;
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var TEST=/[?&]test/.test(location.search);
var NS='http://www.w3.org/2000/svg';
var JUP=11.86;
/* name, orbit period in Earth years, diameter in Earths, color, start angle */
var P=[
 {n:'Mercury',per:.241,dia:.38,col:'#9b9fa6',ph:.5},
 {n:'Venus',per:.615,dia:.95,col:'#e8a93c',ph:2.2},
 {n:'Earth',per:1,dia:1,col:'#2f86e6',ph:4.1},
 {n:'Mars',per:1.881,dia:.53,col:'#d9533a',ph:1.0},
 {n:'Jupiter',per:JUP,dia:11.2,col:'#d9915f',ph:3.0},
 {n:'Saturn',per:29.46,dia:9.45,col:'#e3c06a',ph:5.2},
 {n:'Uranus',per:84.0,dia:4,col:'#5fcfd0',ph:.2},
 {n:'Neptune',per:164.8,dia:3.88,col:'#3f6fe0',ph:3.7}
];
var YEAR={Mercury:'88 days',Neptune:'165 years'};

var STEPS=[
 {q:'Do all the planets go round the Sun in the same amount of time?',b:'No. Mercury laps the Sun in 88 days, Earth in one year, Jupiter in almost 12. A planet\'s trip once round the Sun is its year.',ctl:'slider',label:'Time in Earth years'},
 {q:'Who has the longer year, Mercury or Neptune?',b:'Neptune, by far. A far planet has a much longer path to travel, and the Sun\'s pull on it is weaker, so it moves slowly.',ctl:'button',act:'Meet a planet',label:'Meet a planet'},
 {q:'Are all the planets about the same size?',b:'Not at all. Jupiter is about 11 Earths wide, and Mercury is smaller than 1 Earth.',ctl:'button',act:'Line them up',label:'Line them up'},
 {q:'Which is hotter, Mercury, close to the Sun, or Venus?',b:'Venus. Its thick air traps heat like a blanket, so it is hotter than Mercury even though it is farther from the Sun.',ctl:'button',act:'Feel the heat',label:'Feel the heat'},
 {q:'Can you make Jupiter go once round the Sun?',b:'',ctl:'slider',label:'Time in Earth years'}
];
var WIN='Jupiter\'s year is almost 12 Earth years. Earth went round the Sun about 12 times while Jupiter did one lap.';
var N=STEPS.length;
var S={step:0,t:0,sel:-1,mode:'orbit',seen:{},ready:[],rev:false,done:false,tgtT:0,fbT:'',clock:0,moved:0,lastV:0};
function clamp(v,a,b){return v<a?a:v>b?b:v}

var progress=$('progress'),callout=$('callout'),ctl=$('ctl'),ctlLab=$('ctlLab'),btnNext=$('btnNext'),btnBack=$('btnBack'),btnAct=$('btnAct'),actions=$('actions'),finale=$('finale'),labelsEl=$('labels'),stage=$('stage');
for(var i=0;i<N;i++)progress.appendChild(document.createElement('i'));
var LAB={};var rd=document.createElement('div');rd.className='lab';labelsEl.appendChild(rd);LAB.read=rd;
Kit.audio.init();
var dlg=Kit.dialog();
var mark=function(){};

var svg=document.createElementNS(NS,'svg');svg.setAttribute('role','img');stage.appendChild(svg);
function el(n,a,p){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);(p||svg).appendChild(e);return e}
var orbs=[],pls=[],sun,sunGlow,selRing;
var gO=el('g',{});
P.forEach(function(p,i){orbs.push(el('circle',{class:'orb',fill:'none'},gO))});
sunGlow=el('circle',{fill:'#ffd84d',opacity:.28});
sun=el('circle',{fill:'#ffc22e'});
P.forEach(function(p,i){
 var g=el('g',{class:'pl'});
 if(p.n==='Saturn')el('ellipse',{rx:1.9,ry:.6,fill:'none',stroke:'#c9a95a','stroke-width':1.4,'data-ring':1},g);
 var c=el('circle',{r:3,fill:p.col},g);g._c=c;pls.push(g);
});
selRing=el('circle',{class:'sel',r:8,visibility:'hidden'});
var MINW=9,FREE=null,CX=0,CY=0,RAD=100,SP=10,UNIT=6;
function fitFree(){
 var W=innerWidth,H=innerHeight,d=$('dock').getBoundingClientRect(),h=$('hud').getBoundingClientRect();
 var side=d.left>W*.25,sm=innerHeight<=450;
 if(side)return{x:(sm?62:8),y:h.bottom+6,w:Math.max(80,d.left-16-(sm?54:0)),h:H-h.bottom-18,side:true,W:W,H:H};
 return{x:8,y:h.bottom+4,w:W-16,h:Math.max(80,d.top-h.bottom-12),side:false,W:W,H:H};
}
function reserveCallout(){
 var save=callout.textContent,h=0;callout.classList.remove('swap');
 STEPS.forEach(function(s){callout.textContent=s.q+' '+s.b;h=Math.max(h,Math.ceil(callout.getBoundingClientRect().height))});
 callout.textContent=WIN;h=Math.max(h,Math.ceil(callout.getBoundingClientRect().height));
 callout.textContent=save;callout.style.minHeight=h+'px';
}
function layout(){
 reserveCallout();FREE=fitFree();
 svg.setAttribute('viewBox','0 0 '+FREE.W+' '+FREE.H);
 var aw=FREE.w,ah=FREE.h-38;
 RAD=Math.max(40,Math.min(aw,ah)/2-4);CX=FREE.x+aw/2;CY=FREE.y+ah/2;
 SP=RAD/9;
 var sum=0;P.forEach(function(p){sum+=p.dia});
 UNIT=Math.max(1.6,(aw-7*Math.max(6,aw*.015))/sum);
 UNIT=Math.min(UNIT,ah*.6/11.2);
 draw();mark();
}
function rOf(i){return SP*(i+1.7)}
function pr(i){return clamp(4.5+1.2*Math.sqrt(P[i].dia),6,Math.max(6,SP*.62))}
function draw(){
 if(!FREE)return;
 var row=S.mode==='row';
 sun.setAttribute('cx',CX);sun.setAttribute('cy',CY);sunGlow.setAttribute('cx',CX);sunGlow.setAttribute('cy',CY);
 sun.setAttribute('r',SP*.8);sunGlow.setAttribute('r',SP*1.1);
 sun.style.opacity=sunGlow.style.opacity=row?0:'';
 var gap=Math.max(6,FREE.w*.015),x=0,total=0,U=UNIT;
 function wd(p){return Math.max(p.dia*U,MINW)}
 P.forEach(function(p){total+=wd(p)});total+=gap*7;
 while(total>FREE.w-4&&U>1){U*=.97;total=gap*7;P.forEach(function(p){total+=wd(p)})}
 x=FREE.x+(FREE.w-total)/2;
 P.forEach(function(p,i){
  orbs[i].setAttribute('cx',CX);orbs[i].setAttribute('cy',CY);orbs[i].setAttribute('r',rOf(i));orbs[i].style.opacity=row?0:'';
  var g=pls[i],px,py,r;
  if(row){r=wd(p)/2;px=x+r;x+=wd(p)+gap;py=CY}
  else{var a=p.ph+S.t*2*Math.PI/p.per;r=pr(i);px=CX+Math.cos(a)*rOf(i);py=CY+Math.sin(a)*rOf(i)}
  g.style.transform='translate('+px.toFixed(1)+'px,'+py.toFixed(1)+'px)';
  g._c.setAttribute('r',r.toFixed(2));
  var ring=g.querySelector('ellipse');if(ring){ring.setAttribute('rx',(r*1.9).toFixed(2));ring.setAttribute('ry',(r*.55).toFixed(2))}
  if(S.sel===i){selRing.setAttribute('visibility','visible');selRing.setAttribute('r',(r*(p.n==='Saturn'?2.1:1)+4).toFixed(1));selRing.style.transform='translate('+px.toFixed(1)+'px,'+py.toFixed(1)+'px)';selRing.setAttribute('cx',0);selRing.setAttribute('cy',0)}
 });
 if(S.sel<0)selRing.setAttribute('visibility','hidden');
 svg.setAttribute('aria-label',row?'The eight planets in a row, side by side':'The Sun and the eight planets on their orbits, at time '+S.t.toFixed(1)+' Earth years');
 label();
}
function label(){
 var st=S.step,txt='';
 if(st===0)txt=S.t>0?'Year '+(Math.round(S.t*10)/10):'';
 else if(st===1)txt=S.sel>=0?P[S.sel].n+': '+YEAR[P[S.sel].n]:'';
 else if(st===2)txt=S.mode==='row'?'Earth = 1, Jupiter = 11':'';
 else if(st===3)txt=S.sel===0?'Mercury averages 167 \u00b0C':S.sel===1?'Venus averages 464 \u00b0C':'';
 else{var pp=S.t/JUP;txt=(S.done||Math.abs(S.t-JUP)<=.25)?'Jupiter is back home':pp<1?'Jupiter '+Math.round(pp*100)+'% round, Earth '+Math.floor(S.t)+' laps':'Jupiter '+Math.round((pp-1)*100)+'% into lap two'}
 if(txt!==rd.textContent){rd.textContent=txt;if(!RM&&txt){rd.classList.remove('bump');void rd.offsetWidth;rd.classList.add('bump')}}
 rd.classList.toggle('on',!!txt);
 ctlLab.textContent='Time: '+(Math.round(S.t*10)/10).toFixed(1)+' y';
 rd.style.maxWidth=Math.max(120,FREE.x+FREE.w-16)+'px';
 var rw=rd.offsetWidth,lo=8,rx=Math.min(clamp(FREE.x+FREE.w/2,lo+rw/2,FREE.x+FREE.w-8-rw/2),FREE.x+FREE.w-8-rw/2);
 rd.style.transform='translate('+Math.round(rx)+'px,'+Math.round(FREE.y+FREE.h-4)+'px) translate(-50%,-100%)';
}

function setCtl(){
 var st=S.step;
 if(st===0||st===4){ctl.min=0;ctl.max=130;ctl.value=Math.round(S.t*10)}
 S.lastV=+ctl.value;
}
function actLabel(){
 btnAct.textContent=S.step===2?(S.mode==='row'?'Back to orbits':'Line them up'):(STEPS[S.step].act||'');
 btnAct.setAttribute('aria-label',btnAct.textContent||'Action');
}
function enter(n,instant){
 S.step=n;S.rev=false;S.fbT='';S.done=false;S.tgtT=0;S.moved=0;S.sel=-1;S.mode='orbit';S.seen={};
 S.t=(n===0||n===4)?0:(n===1?0.3:0.8);
 setCtl();
 var d=STEPS[n];
 var go=function(){
  callout.textContent=S.rev?d.q+' '+d.b:d.q;callout.classList.remove('swap');
  actLabel();
  btnAct.style.display=(d.ctl==='button')?'':'none';
  ctl.style.display=(d.ctl==='slider')?'':'none';
  ctl.setAttribute('aria-label',d.label);
  ctlLab.style.display=(d.ctl==='slider')?'':'none';
  ctl.classList.toggle('cue',d.ctl==='slider'&&!RM);
  btnAct.classList.toggle('cue',d.ctl==='button'&&!RM);
  var kids=progress.children;for(var i=0;i<kids.length;i++)kids[i].className=i<n?'past':i===n?'on':'';
  progress.setAttribute('aria-label','Step '+(n+1)+' of '+N);
 };
 if(instant||RM)go();else{callout.classList.add('swap');setTimeout(go,180)}
 draw();sync();mark();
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
function moveAnim(){if(RM)return;svg.classList.add('mv');setTimeout(function(){svg.classList.remove('mv')},800)}
ctl.addEventListener('input',function(){
 var st=S.step,v=+ctl.value;
 ctl.classList.remove('cue');
 S.t=v/10;
 if(st===0&&S.t>=2)S.ready[0]=true;
 S.lastV=v;changed();
});
btnAct.addEventListener('click',function(){
 var st=S.step;btnAct.classList.remove('cue');
 if(st===1){var nx=S.sel===0?7:0;moveAnim();S.sel=nx;S.seen[nx]=1;if(S.seen[0]&&S.seen[7])S.ready[1]=true;Kit.audio.play('plant',.6);changed()}
 else if(st===2){moveAnim();S.mode=S.mode==='row'?'orbit':'row';S.ready[2]=true;actLabel();Kit.audio.play('plant',.6);changed()}
 else if(st===3){var nx2=S.sel===1?0:1;S.sel=nx2;S.seen[nx2]=1;if(S.seen[0]&&S.seen[1])S.ready[3]=true;Kit.audio.play('plant',.6);changed()}
});
function finaleFeedback(dt){
 if(S.step!==4||S.done)return;
 var ok=Math.abs(S.t-JUP)<=.25;
 S.tgtT=ok?S.tgtT+dt:0;
 if(S.tgtT>=1.2){S.ready[4]=true;S.done=true;Kit.audio.play('win',1);callout.textContent=WIN;sync();mark()}
}
function tick(dt,markDirty,take){
 S.clock+=dt;
 if(!RM&&(S.step===1||S.step===3)&&S.mode==='orbit'&&!document.hidden){S.t+=dt*.25;markDirty()}
 finaleFeedback(dt);sync();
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
