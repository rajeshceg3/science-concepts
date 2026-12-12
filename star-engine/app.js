(function(){
'use strict';
var $=Kit.$;
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var TEST=/[?&]test/.test(location.search);
var NS='http://www.w3.org/2000/svg';
var STEPS=[
 {q:'How does the Sun burn with no wood and no match?',b:'A campfire needs wood and air, and it dies when the wood is gone. The Sun has no wood at all, yet it has shone for billions of years.',ctl:'button',act:'Light the campfire',label:'Light the campfire'},
 {q:'What does the Sun burn instead?',b:'Tiny hydrogen bits squeeze together so hard that they join into one helium bit. Every join gives out a flash of light and heat. Nothing burns, it is all joining.',ctl:'button',act:'Squeeze the dots',label:'Squeeze the dots'},
 {q:'What happens when the squeeze gets stronger?',b:'More hydrogen bits join every moment, so the star glows brighter. A stronger squeeze gives more light.',ctl:'slider',label:'Squeeze pressure'},
 {q:'Can you keep the star steady?',b:'',ctl:'slider',label:'Squeeze pressure'}
];
var WIN='A star stays steady when the squeeze and the push of its light balance. Too little squeeze and it fades, too much and it flares. The Sun has stayed balanced for about 4.6 billion years.';
var N=STEPS.length,DUR=[5,4,0,0],HOLD=3;
var S={step:0,T:-1,v:1,vmin:1,vmax:1,hold:0,rk:.24,ready:[],rev:false,done:false,clock:0,note:''};
function clamp(v,a,b){return v<a?a:v>b?b:v}
function ease(t){t=clamp(t,0,1);return t*t*(3-2*t)}
var progress=$('progress'),callout=$('callout'),ctl=$('ctl'),ctlLab=$('ctlLab'),btnNext=$('btnNext'),btnBack=$('btnBack'),btnAct=$('btnAct'),actions=$('actions'),finale=$('finale'),labelsEl=$('labels'),stage=$('stage');
for(var i=0;i<N;i++)progress.appendChild(document.createElement('i'));
var rd=document.createElement('div');rd.className='lab';labelsEl.appendChild(rd);
Kit.audio.init();
var dlg=Kit.dialog();
var mark=function(){};
var svg=document.createElementNS(NS,'svg');svg.setAttribute('role','img');stage.appendChild(svg);
function el(n,a,p){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);(p||svg).appendChild(e);return e}
function A(e,a){for(var k in a)e.setAttribute(k,typeof a[k]==='number'?+a[k].toFixed(2):a[k])}
var defs=el('defs',{});
var pg=el('linearGradient',{id:'pg',x1:0,y1:0,x2:0,y2:1},defs);
var pg1=el('stop',{offset:'0'},pg),pg2=el('stop',{offset:'1'},pg);
var gl=el('radialGradient',{id:'gl'},defs);
var gl1=el('stop',{offset:'0'},gl),gl2=el('stop',{offset:'1'},gl);
var panel=el('rect',{rx:16,fill:'url(#pg)'});
var STARS=[];for(i=0;i<26;i++){STARS.push({x:(Math.sin(i*12.9898)*43758.5453)%1,y:(Math.sin(i*78.233)*12345.678)%1,p:i*.7,c:el('circle',{})})}
STARS.forEach(function(s){s.x=Math.abs(s.x);s.y=Math.abs(s.y)});
var gFire=el('g',{}),gFuse=el('g',{}),gStar=el('g',{});
var ground=el('line',{'stroke-width':4,'stroke-linecap':'round'},gFire);
var logs=[el('rect',{rx:6},gFire),el('rect',{rx:6},gFire)];
var flame=el('path',{},gFire),flame2=el('path',{},gFire),embers=el('ellipse',{},gFire);
var hdots=[];for(i=0;i<4;i++)hdots.push(el('circle',{},gFuse));
var flash=el('circle',{fill:'none','stroke-width':5},gFuse),heli=el('circle',{},gFuse);
var rays=[];for(i=0;i<8;i++)rays.push(el('line',{'stroke-width':4,'stroke-linecap':'round'},gFuse));
var glow=el('circle',{fill:'url(#gl)'},gStar),ring=el('circle',{fill:'none','stroke-width':6,'stroke-linecap':'round'},gStar);
var disc=el('circle',{},gStar),shine=el('circle',{},gStar);
var sparks=[];for(i=0;i<10;i++)sparks.push(el('circle',{},gStar));
var arrIn=[],arrOut=[];for(i=0;i<4;i++){arrIn.push(el('path',{fill:'none','stroke-width':4,'stroke-linecap':'round','stroke-linejoin':'round'},gStar));arrOut.push(el('path',{fill:'none','stroke-width':4,'stroke-linecap':'round','stroke-linejoin':'round'},gStar))}
var FREE=null,R=60;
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
 R=Math.max(40,Math.min(FREE.w,FREE.h-38)/2*.8);
 draw();mark();
}
function hex(h){return[parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)]}
function mix(a,b,t){var x=hex(a),y=hex(b);return'rgb('+Math.round(x[0]+(y[0]-x[0])*t)+','+Math.round(x[1]+(y[1]-x[1])*t)+','+Math.round(x[2]+(y[2]-x[2])*t)+')'}
function arrow(p,x1,y1,x2,y2){
 var a=Math.atan2(y2-y1,x2-x1),h=9;
 A(p,{d:'M'+x1+' '+y1+' L'+x2+' '+y2+' M'+(x2-h*Math.cos(a-.5))+' '+(y2-h*Math.sin(a-.5))+' L'+x2+' '+y2+' L'+(x2-h*Math.cos(a+.5))+' '+(y2-h*Math.sin(a+.5))});
}
function starColor(v){return mix('#c4562a','#ffe08a',(v-1)/9)}
function steadyNow(){return S.v>=4&&S.v<=6}
function draw(){
 if(!FREE)return;
 var st=S.step,T=S.T,ck=S.clock,lab='';
 pg1.style.stopColor='#0b1a3a';pg2.style.stopColor='#1b3868';
 A(panel,{x:FREE.x,y:FREE.y,width:FREE.w,height:FREE.h});
 var cx=FREE.x+FREE.w/2,cy=FREE.y+(FREE.h-34)/2;
 STARS.forEach(function(s,i){var tw=RM?.7:.5+.4*Math.sin(ck*1.6+s.p);A(s.c,{cx:FREE.x+8+s.x*(FREE.w-16),cy:FREE.y+8+s.y*(FREE.h-50),r:i%5===0?2.2:1.4,fill:'#e8f1ff',opacity:tw})});
 gFire.style.display=st===0?'':'none';gFuse.style.display=st===1?'':'none';gStar.style.display=st>=2?'':'none';
 if(st===0){
  var f=T<0?1:1-ease(T/DUR[0]),gy=cy+R*.5,wob=RM?0:Math.sin(ck*9)*.05;
  A(ground,{x1:cx-R*.9,x2:cx+R*.9,y1:gy+R*.12,y2:gy+R*.12,stroke:'#3d5a86'});
  var lw=R*(.3+.5*f);
  logs.forEach(function(l,k){A(l,{x:cx-lw/2,y:gy-R*.06,width:lw,height:R*.14,fill:mix('#6b3a1e','#2a1a12',1-f),transform:'rotate('+(k?-16:16)+' '+cx+' '+(gy+R*.02)+')'})});
  if(f>.04){
   var h=R*1.05*Math.pow(f,.8)*(1+wob),w=R*.36*(.4+.6*f);
   A(flame,{d:'M'+(cx-w)+' '+gy+' C'+(cx-w)+' '+(gy-h*.5)+' '+(cx-w*.2)+' '+(gy-h*.6)+' '+cx+' '+(gy-h)+' C'+(cx+w*.2)+' '+(gy-h*.6)+' '+(cx+w)+' '+(gy-h*.5)+' '+(cx+w)+' '+gy+' Z',fill:'#ff8a2a'});
   A(flame2,{d:'M'+(cx-w*.55)+' '+gy+' C'+(cx-w*.55)+' '+(gy-h*.3)+' '+(cx-w*.1)+' '+(gy-h*.35)+' '+cx+' '+(gy-h*.62)+' C'+(cx+w*.1)+' '+(gy-h*.35)+' '+(cx+w*.55)+' '+(gy-h*.3)+' '+(cx+w*.55)+' '+gy+' Z',fill:'#ffd23f'});
   flame.style.display=flame2.style.display='';embers.style.display='none';
  }else{flame.style.display=flame2.style.display='none';embers.style.display='';A(embers,{cx:cx,cy:gy,rx:R*.2,ry:R*.05,fill:'#7a3b2a'})}
  lab=T<0?'Wood left: 100%':f<=.04?'Wood left: 0%, the fire is out':'Wood left: '+Math.round(f*100)+'%';
 }
 else if(st===1){
  var p=T<0?0:ease(T/2.2),ring0=R*.85,jr=R*.13;
  hdots.forEach(function(d,k){
   var a=Math.PI/4+k*Math.PI/2,r=ring0*(1-p);
   if(T>=2.2){d.style.display='none';return}
   d.style.display='';A(d,{cx:cx+Math.cos(a)*r,cy:cy+Math.sin(a)*r,r:jr,fill:'#6ec6ff',stroke:'#e8f6ff','stroke-width':2.5})});
  var q=T<2.2?0:clamp((T-2.2)/.9,0,1);
  if(T>=2.2){flash.style.display='';A(flash,{cx:cx,cy:cy,r:R*(.2+.8*ease(q)),stroke:'#fff3c4',opacity:1-ease(q)});heli.style.display='';A(heli,{cx:cx,cy:cy,r:R*.2,fill:'#ffd23f',stroke:'#fff3c4','stroke-width':3})}
  else{flash.style.display=heli.style.display='none'}
  var rl=T<2.4?0:ease((T-2.4)/1.4);
  rays.forEach(function(r,k){var a=k*Math.PI/4+.2;if(rl<=0){r.style.display='none';return}r.style.display='';A(r,{x1:cx+Math.cos(a)*R*.3,y1:cy+Math.sin(a)*R*.3,x2:cx+Math.cos(a)*(R*.3+R*.6*rl),y2:cy+Math.sin(a)*(R*.3+R*.6*rl),stroke:'#ffd23f',opacity:.9})});
  lab=T<0?'Hydrogen bits: 4':T<2.2?'Squeeze: '+Math.round(p*100)+'%':'Joined into 1 helium, light out';
 }
 else{
  var v=S.v,rad=st===2?R*.4:R*S.rk,col=starColor(v);
  var glowR=st===2?R*(.55+.05*v):rad*1.8+R*.1;
  gl1.style.stopColor='#fff3c4';gl1.style.stopOpacity=1;gl2.style.stopColor='#ffb347';gl2.style.stopOpacity=0;
  A(glow,{cx:cx,cy:cy,r:glowR,opacity:st===2?.2+.08*v:.3+.07*v});
  A(disc,{cx:cx,cy:cy,r:rad,fill:col});A(shine,{cx:cx-rad*.28,cy:cy-rad*.28,r:rad*.45,fill:'#fff6d8',opacity:.18+.04*v});
  sparks.forEach(function(sp,k){
   if(st!==2||k>=v){sp.style.display='none';return}
   var a=k*2.39996,rr=rad*.7*Math.sqrt((k+.5)/10),ph=RM?.8:.5+.5*Math.sin(ck*(4+k*.7)+k);
   sp.style.display='';A(sp,{cx:cx+Math.cos(a)*rr,cy:cy+Math.sin(a)*rr,r:Math.max(2.5,R*.045),fill:'#ffffff',opacity:.35+.65*ph})});
  var show=st===3;
  arrIn.forEach(function(p,k){if(!show){p.style.display='none';return}var a=Math.PI/4+k*Math.PI/2,r1=rad+R*.38,r2=rad+R*.2;p.style.display='';A(p,{stroke:'#6ec6ff'});arrow(p,cx+Math.cos(a)*r1,cy+Math.sin(a)*r1,cx+Math.cos(a)*r2,cy+Math.sin(a)*r2)});
  arrOut.forEach(function(p,k){if(!show){p.style.display='none';return}var a=k*Math.PI/2,r1=rad+R*.06,r2=r1+R*(.03+.024*v);p.style.display='';A(p,{stroke:'#ff9d2e'});arrow(p,cx+Math.cos(a)*r1,cy+Math.sin(a)*r1,cx+Math.cos(a)*r2,cy+Math.sin(a)*r2)});
  if(show&&S.hold>0){var rr2=rad+R*.5,C=2*Math.PI*rr2;ring.style.display='';A(ring,{cx:cx,cy:cy,r:rr2,stroke:'#7fe3a8',opacity:.95,'stroke-dasharray':(C*clamp(S.hold/HOLD,0,1)).toFixed(1)+' '+C.toFixed(1),transform:'rotate(-90 '+cx+' '+cy+')'})}else ring.style.display='none';
  ctlLab.textContent='Squeeze '+v;
  if(st===2)lab='Joins: '+v;
  else lab=(S.done?'Steady, '+HOLD+' of '+HOLD+' s':(v<4?'Fading':v>6?'Flaring':'Steady')+', '+Math.min(HOLD,S.hold).toFixed(1)+' of '+HOLD+' s');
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
function actLabel(){
 var st=S.step,t=STEPS[st].act||'';
 if(DUR[st]&&S.T>=DUR[st])t='Watch again';
 btnAct.textContent=t;btnAct.setAttribute('aria-label',t||'Action');
}
function enter(n,instant){
 S.step=n;S.rev=false;S.done=false;S.T=(DUR[n]&&S.ready[n])?DUR[n]:-1;S.hold=0;
 if(n>=2){S.v=1;S.vmin=S.vmax=1;ctl.value=1;S.rk=.24}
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
 if(S.step<2||S.done)return;
 S.v=+ctl.value;S.vmin=Math.min(S.vmin,S.v);S.vmax=Math.max(S.vmax,S.v);ctl.classList.remove('cue');
 if(S.step===2&&!S.ready[2]&&S.vmax-S.vmin>=5){S.ready[2]=true;Kit.audio.play('hear',.4)}
 if(S.step===3)Kit.audio.play('plant',.15);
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
 if(st===3&&!S.done){
  var tg=.2+.04*S.v;S.rk+=(tg-S.rk)*Math.min(1,dt*4);
  if(steadyNow()){S.hold+=dt;if(S.hold>=HOLD){S.hold=HOLD;S.done=true;S.ready[3]=true;callout.textContent=WIN;Kit.audio.play('win',1)}}else S.hold=0;
  markDirty();
 }
 if(!RM&&(st===0||st===2||st===3))markDirty();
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
