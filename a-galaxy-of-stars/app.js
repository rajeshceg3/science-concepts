(function(){
'use strict';
var $=Kit.$;
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var TEST=/[?&]test/.test(location.search);
var NS='http://www.w3.org/2000/svg';
var STEPS=[
 {q:'How many stars are there?',b:'The farther the view pulls back, the more stars appear. The Sun is one of them, and the stars never seem to run out.',ctl:'button',act:'Zoom out',label:'Zoom out'},
 {q:'What shape do all those stars make?',b:'Stars gather in a giant swirl called a galaxy. The more it spins, the more its stars line up into curved arms.',ctl:'slider',label:'Swirl'},
 {q:'Can you fill a beach with grains?',b:'A jar holds thousands of rice grains and a beach holds far more. The Milky Way has hundreds of billions of stars, and the sky has many galaxies.',ctl:'button',act:'Pour the grains',label:'Pour the grains'},
 {q:'Can you place the Sun in the Milky Way?',b:'',ctl:'none',label:''}
];
var WIN='The Sun sits about halfway out from the center, in the flat disk of the Milky Way. It is one star among hundreds of billions.';
var N=STEPS.length,DUR=[5,0,5,0],NSTAR=300,NGR=240;
var S={step:0,T:-1,sw:1,swmin:1,swmax:1,pin:null,frac:-1,ready:[],rev:false,done:false,clock:0,note:''};
function clamp(v,a,b){return v<a?a:v>b?b:v}
function ease(t){t=clamp(t,0,1);return t*t*(3-2*t)}
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
var rnd=rng(7),ST=[];for(var i=0;i<NSTAR;i++){var u=rnd();ST.push({r:Math.pow(u,1.25)*0.98+.02,arm:i%2,j:rnd()-.5,sz:1.4+rnd()*1.8,ph:rnd()*6})}
var progress=$('progress'),callout=$('callout'),ctl=$('ctl'),ctlLab=$('ctlLab'),btnNext=$('btnNext'),btnBack=$('btnBack'),btnAct=$('btnAct'),actions=$('actions'),finale=$('finale'),labelsEl=$('labels'),stage=$('stage');
for(i=0;i<N;i++)progress.appendChild(document.createElement('i'));
var rd=document.createElement('div');rd.className='lab';labelsEl.appendChild(rd);
Kit.audio.init();
var dlg=Kit.dialog();
var mark=function(){};
var svg=document.createElementNS(NS,'svg');svg.setAttribute('role','img');stage.appendChild(svg);
function el(n,a,p){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);(p||svg).appendChild(e);return e}
function A(e,a){for(var k in a)e.setAttribute(k,typeof a[k]==='number'?+a[k].toFixed(2):a[k])}
var defs=el('defs',{});
var pg=el('linearGradient',{id:'pg',x1:0,y1:0,x2:0,y2:1},defs);
el('stop',{offset:'0','stop-color':'#0a1230'},pg);el('stop',{offset:'1','stop-color':'#1d2a63'},pg);
var core=el('radialGradient',{id:'core'},defs);
el('stop',{offset:'0','stop-color':'#fff1c0','stop-opacity':.9},core);el('stop',{offset:'1','stop-color':'#ffb347','stop-opacity':0},core);
var panel=el('rect',{rx:16,fill:'url(#pg)'});
var glow=el('circle',{fill:'url(#core)'});
var dots=[];for(i=0;i<NSTAR;i++)dots.push(el('circle',{fill:'#eaf2ff'}));
var jar=el('path',{fill:'none','stroke-width':3,stroke:'#9fd8e8','stroke-linejoin':'round'});
var sun=el('circle',{fill:'#ffd23f',stroke:'#fff3c4','stroke-width':2});
var pinG=el('g',{}),pinRing=el('circle',{fill:'none','stroke-width':3,stroke:'#7fe3a8'},pinG),pinHead=el('circle',{fill:'#ff6b4a',stroke:'#fff','stroke-width':2.5},pinG);
var FREE=null,R=60,CX=0,CY=0;
function fitFree(){
 var W=innerWidth,H=innerHeight,d=$('dock').getBoundingClientRect(),h=$('hud').getBoundingClientRect();
 var side=d.left>W*.25,sm=innerHeight<=450;
 if(side)return{x:(sm?62:8),y:h.bottom+6,w:Math.max(80,d.left-16-(sm?54:0)),h:H-h.bottom-18,side:true,W:W,H:H};
 return{x:8,y:h.bottom+4,w:W-16,h:Math.max(80,d.top-h.bottom-12),side:false,W:W,H:H};
}
function reserveCallout(){
 var save=callout.textContent,h=0;callout.classList.remove('swap');
 var s=STEPS[S.step];callout.style.minHeight='0';
 var cand=[s.q+' '+s.b];
 if(S.step===N-1)cand=[s.q,WIN];
 cand.forEach(function(c){callout.textContent=c;h=Math.max(h,Math.ceil(callout.getBoundingClientRect().height))});
 callout.textContent=save;callout.style.minHeight=h+'px';
}
function layout(){
 reserveCallout();FREE=fitFree();
 svg.setAttribute('viewBox','0 0 '+FREE.W+' '+FREE.H);
 CX=FREE.x+FREE.w/2;CY=FREE.y+(FREE.h-38)/2;
 R=Math.max(40,Math.min(FREE.w,FREE.h-38)/2*.94);
 draw();mark();
}
function galaxyPos(s,sw,rot,rr){
 var k=(sw-1)/9,ang=s.arm*Math.PI+k*s.r*7+s.j*(1-k)*6.2+rot;
 var rad=rr*s.r;return[CX+Math.cos(ang)*rad,CY+Math.sin(ang)*rad*.92]
}
function draw(){
 if(!FREE)return;
 var st=S.step,T=S.T,ck=S.clock,lab='',rot=RM?0:ck*.05;
 A(panel,{x:FREE.x,y:FREE.y,width:FREE.w,height:FREE.h});
 glow.style.display='none';jar.style.display='none';sun.style.display='none';pinG.style.display='none';
 var shown=0;
 if(st===0){
  var e=T<0?0:ease(T/DUR[0]),n=Math.max(1,Math.round(1+(NSTAR-1)*Math.pow(e,1.6))),rr=R*(1.0-.55*e);
  dots.forEach(function(d,i){
   if(i>=n){d.style.display='none';return}
   var s=ST[i],p=galaxyPos(s,1,0,rr*1.0);var tw=RM?.8:.55+.45*Math.sin(ck*2+s.ph);
   d.style.display='';A(d,{cx:p[0],cy:p[1],r:s.sz*(1-.25*e),opacity:tw});shown++});
  sun.style.display='';A(sun,{cx:CX,cy:CY,r:Math.max(5,R*.07)});
  lab='Stars in view: '+n;
 }else if(st===1){
  var sw=S.sw;
  glow.style.display='';A(glow,{cx:CX,cy:CY,r:R*.35,opacity:.25+.04*sw});
  dots.forEach(function(d,i){var s=ST[i],p=galaxyPos(s,sw,rot,R);d.style.display='';A(d,{cx:p[0],cy:p[1],r:s.sz,opacity:.85})});
  ctlLab.textContent='Swirl '+sw;
  lab=sw<=2?'Arms: none yet':sw<6?'Arms: starting to curve':'Arms: 2 curved arms';
 }else if(st===2){
  var jw=Math.min(R*.8,FREE.w*.3),jh=R*.95,jx=FREE.x+FREE.w*.27-jw/2,jy=FREE.y+14;
  jar.style.display='';A(jar,{d:'M'+jx+' '+jy+' L'+jx+' '+(jy+jh)+' Q'+jx+' '+(jy+jh+8)+' '+(jx+10)+' '+(jy+jh+8)+' L'+(jx+jw-10)+' '+(jy+jh+8)+' Q'+(jx+jw)+' '+(jy+jh+8)+' '+(jx+jw)+' '+(jy+jh)+' L'+(jx+jw)+' '+jy});
  var e1=T<0?0:ease(T/2),e2=T<0?0:ease((T-1.6)/3.2),nJ=Math.round(70*e1),nB=Math.round(NGR*e2);
  dots.forEach(function(d,i){
   if(i<70){if(i>=nJ){d.style.display='none';return}
    var col=i%7,row=Math.floor(i/7);d.style.display='';A(d,{cx:jx+8+col*((jw-16)/6),cy:jy+jh-6-row*((jh-12)/10),r:3,opacity:.95});return}
   var k=i-70;if(k>=nB||k>=NGR-70){d.style.display='none';return}
   var u=(k%40)/39,row2=Math.floor(k/40),bw=FREE.w*.9,bx=FREE.x+FREE.w*.05,by=FREE.y+FREE.h-46,mound=Math.sin(u*Math.PI)*(20+row2*6);
   d.style.display='';A(d,{cx:bx+u*bw,cy:by-mound*.6-row2*5,r:2.2,opacity:.9});
  });
  lab=T<0?'Dots poured: 0':'Dots poured: '+(nJ+Math.min(nB,NGR-70));
 }else{
  glow.style.display='';A(glow,{cx:CX,cy:CY,r:R*.35,opacity:.55});
  dots.forEach(function(d,i){var s=ST[i],p=galaxyPos(s,10,rot,R);d.style.display='';A(d,{cx:p[0],cy:p[1],r:s.sz,opacity:.85})});
  if(S.pin){
   pinG.style.display='';
   A(pinRing,{cx:S.pin.x,cy:S.pin.y,r:Math.max(10,R*.09)});A(pinHead,{cx:S.pin.x,cy:S.pin.y,r:Math.max(5,R*.04)});
   pinRing.style.opacity=S.done?1:.0;
  }
  lab=S.done?'Pin: about halfway out, '+S.frac+'%':S.pin?'Pin: '+S.frac+'% of the way out':'Pin: not placed';
 }
 S.note=lab;label();
 svg.setAttribute('aria-label',lab||STEPS[st].q);
}
function label(){
 var txt=S.note;
 if(txt!==rd.textContent)rd.textContent=txt;
 rd.classList.toggle('on',!!txt);
 rd.style.maxWidth=Math.max(120,FREE.w-16)+'px';
 var rw=rd.offsetWidth,lo=FREE.x+8,rx=clamp(FREE.x+FREE.w/2,lo+rw/2,FREE.x+FREE.w-8-rw/2);
 rd.style.transform='translate('+Math.round(rx)+'px,'+Math.round(FREE.y+FREE.h-6)+'px) translate(-50%,-100%)';
}
function place(e){
 if(S.step!==3||S.done)return;
 var x=e.clientX,y=e.clientY,d=Math.hypot(x-CX,(y-CY)/.92);
 if(d>R*1.02)return;
 S.pin={x:x,y:y};S.frac=Math.round(d/R*100);Kit.audio.play('plant',.35);
 if(S.frac>=35&&S.frac<=65){S.done=true;S.ready[3]=true;callout.textContent=WIN;Kit.audio.play('win',1)}
 changed();
}
var dragging=false;
stage.addEventListener('pointerdown',function(e){if(S.step!==3||S.done)return;e.preventDefault();dragging=true;try{stage.setPointerCapture(e.pointerId)}catch(x){}place(e)});
stage.addEventListener('pointermove',function(e){if(dragging)place(e)});
stage.addEventListener('pointerup',function(){dragging=false});
stage.addEventListener('pointercancel',function(){dragging=false});
function actLabel(){
 var st=S.step,t=STEPS[st].act||'';
 if(DUR[st]&&S.T>=DUR[st])t='Watch again';
 btnAct.textContent=t;btnAct.setAttribute('aria-label',t||'Action');
}
function enter(n,instant){
 S.step=n;S.rev=false;S.done=false;S.T=(DUR[n]&&S.ready[n])?DUR[n]:-1;S.pin=null;S.frac=-1;
 if(n===1){S.sw=1;S.swmin=S.swmax=1;ctl.value=1}
 if(n===3)S.ready[3]=false;
 var d=STEPS[n];
 actLabel();
 btnAct.style.display=d.ctl==='button'?'':'none';
 ctl.style.display=ctlLab.style.display=d.ctl==='slider'?'':'none';
 ctl.setAttribute('aria-label',d.label||'Control');
 ctl.classList.toggle('cue',d.ctl==='slider'&&!RM&&!S.ready[n]);
 btnAct.classList.toggle('cue',d.ctl==='button'&&!RM&&!S.ready[n]);
 var go=function(){
  callout.textContent=(S.ready[n]&&n<N-1)?d.q+' '+d.b:d.q;callout.classList.remove('swap');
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
ctl.addEventListener('input',function(){
 if(S.step!==1)return;
 S.sw=+ctl.value;S.swmin=Math.min(S.swmin,S.sw);S.swmax=Math.max(S.swmax,S.sw);ctl.classList.remove('cue');
 if(!S.ready[1]&&S.swmax-S.swmin>=5){S.ready[1]=true;Kit.audio.play('hear',.4)}
 changed();
});
btnAct.addEventListener('click',function(){
 var st=S.step;btnAct.classList.remove('cue');
 if(DUR[st]){
  if(S.T>=0&&S.T<DUR[st]&&!RM)return;
  S.T=RM?DUR[st]:0;Kit.audio.play('plant',.6);
  if(RM){S.ready[st]=true}
  actLabel();changed();
 }
});
function tick(dt,markDirty,take){
 S.clock+=dt;var st=S.step;
 if(DUR[st]&&S.T>=0&&S.T<DUR[st]){
  S.T+=dt;if(S.T>=DUR[st]){S.T=DUR[st];S.ready[st]=true;Kit.audio.play('hear',.4);actLabel()}
  markDirty();
 }
 if(!RM)markDirty();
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
if(TEST){window.TG={S:S,enter:enter,layout:layout,center:function(){return{x:CX,y:CY,R:R}},tick:function(n,dt){for(var i=0;i<n;i++)tick(dt,function(){},function(){return true})}}}
})();
