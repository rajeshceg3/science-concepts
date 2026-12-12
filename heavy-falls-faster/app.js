(function(){
'use strict';
var $=Kit.$;
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var TEST=/[?&]test/.test(location.search);
var NS='http://www.w3.org/2000/svg';
var STEPS=[
 {q:'Which lands first, a big ball or a small one?',b:'Both hit the ground together. A heavy thing does not fall faster, gravity speeds up every thing the same way.',ctl:'button',act:'Drop them'},
 {q:'Why does a feather fall so slowly?',b:'The air pushes up against the wide, light feather, so it drifts down. The coin cuts through the air and drops fast. Air slows the feather, and weight does not.',ctl:'button',act:'Drop them'},
 {q:'Are they really side by side the whole way down?',b:'Yes. At every moment the two balls are at the same height, so neither one is ahead.',ctl:'button',act:'Slow motion'},
 {q:'Can you tell which lands first?',b:'',ctl:'none'}
];
var WIN='Without air in the way, heavy and light things land together. A feather or paper lands late only because the air pushes against it.';
var N=STEPS.length,DUR=[2.4,4.4,5.4,0];
var ROUNDS=[
 {l:'Rock',r:'Feather',first:0,res:'Rock landed first, feather drifted'},
 {l:'Big ball',r:'Small ball',first:1,res:'Landed together'}
];
var S={step:0,T:-1,round:0,pick:-1,fall:-1,ready:[],rev:false,done:false,clock:0,note:''};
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
function A(e,a){for(var k in a)e.setAttribute(k,typeof a[k]==='number'?+a[k].toFixed(2):a[k]);if(a.fill&&e.getAttribute('class')==='tx'){e.style.fill=a.fill;e.style.stroke='none'}}
var bg=el('rect',{rx:16,fill:'#1d4e79'});
var cardL=el('g',{}),art=el('g',{});
var FREE=null,HIT=[];
function E(n,a){return el(n,a,art)}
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
function layout(){reserveCallout();FREE=fitFree();svg.setAttribute('viewBox','0 0 '+FREE.W+' '+FREE.H);draw();mark()}
function thing(kind,x,y,s){
 if(kind==='big')E('circle',{cx:x,cy:y,r:s*.9,fill:'#e84a5f',stroke:'#10243f','stroke-width':2});
 else if(kind==='small')E('circle',{cx:x,cy:y,r:s*.4,fill:'#7fc8ff',stroke:'#10243f','stroke-width':2});
 else if(kind==='coin'){E('ellipse',{cx:x,cy:y,rx:s*.55,ry:s*.55,fill:'#ffd23f',stroke:'#10243f','stroke-width':2});E('circle',{cx:x,cy:y,r:s*.25,fill:'none',stroke:'#10243f','stroke-width':2})}
 else if(kind==='feather'){E('path',{d:'M'+x+' '+(y-s*.8)+' Q'+(x+s*.6)+' '+y+' '+x+' '+(y+s*.8)+' Q'+(x-s*.6)+' '+y+' '+x+' '+(y-s*.8)+'Z',fill:'#bff0e6',stroke:'#10243f','stroke-width':2});E('line',{x1:x,y1:y-s*.8,x2:x,y2:y+s*.9,stroke:'#10243f','stroke-width':2})}
 else if(kind==='rock'){E('path',{d:'M'+(x-s*.7)+' '+(y+s*.4)+' L'+(x-s*.4)+' '+(y-s*.5)+' L'+(x+s*.4)+' '+(y-s*.6)+' L'+(x+s*.7)+' '+(y+s*.4)+'Z',fill:'#8a8f98',stroke:'#10243f','stroke-width':2,'stroke-linejoin':'round'})}
}
function cardBox(i,x,y,w,h,txt,tone,on){
 el('rect',{x:x,y:y,width:w,height:h,rx:12,fill:on?'#d8f5e0':'#eaf6fb',stroke:tone||'#9fd8e8','stroke-width':on?4:2.5},cardL);
 var t=el('text',{class:'tx','text-anchor':'middle','font-size':14},cardL);A(t,{x:x+w/2,y:y+h/2+5,fill:'#10243f','font-weight':800});t.textContent=txt;
 HIT.push({i:i,x:x,y:y,w:w,h:h});
}
function fmt(n){return n.toFixed(1)}
function draw(){
 if(!FREE)return;
 var st=S.step,T=S.T,lab='';HIT=[];cardL.textContent='';art.textContent='';
 A(bg,{x:FREE.x,y:FREE.y,width:FREE.w,height:FREE.h,fill:'#1d4e79'});
 var cx=FREE.x+FREE.w/2,top=FREE.y+14,cH=44,botY=FREE.y+FREE.h-52;
 var hasCards=st===3;
 var floor=(hasCards?botY-cH-10:botY-4),span=floor-top-28;
 var sz=Math.max(12,Math.min(22,span*.12));
 E('rect',{x:FREE.x+6,y:floor,width:FREE.w-12,height:6,rx:3,fill:'#3f7d4e'});
 var xl=cx-FREE.w*.2,xr=cx+FREE.w*.2;
 function Y(u){return top+sz+clamp(u,0,1)*(span-sz)}
 if(st===0){
  var u=T<0?0:clamp(T/1.6,0,1);u=u*u;
  thing('big',xl,Y(u)-sz*.1,sz);thing('small',xr,Y(u)-sz*.1,sz);
  lab=T<0?'Big ball and small ball':T<1.6?'Falling':'Landed: together';
 }else if(st===1){
  var t0=T<0?0:T,uc=clamp(t0/1.4,0,1);uc=uc*uc;var uf=clamp(t0/3.8,0,1);
  thing('coin',xl,Y(uc)-sz*.1,sz*.8);
  thing('feather',xr+Math.sin(t0*3)*FREE.w*.05*(uf<1?1:0),Y(uf)-sz*.1,sz);
  lab=T<0?'Coin and feather':t0<1.4?'Falling':t0<3.8?'Coin landed, feather still falling':'Landed: coin first, air slows the feather';
 }else if(st===2){
  var tr=T<0?0:T/3;var us=clamp(tr/1.6,0,1);us=us*us;
  for(var k=1;k<=3;k++){var gu=Math.pow(clamp(k*.4/1.6,0,1),2);E('line',{x1:FREE.x+16,y1:Y(gu),x2:FREE.x+FREE.w-16,y2:Y(gu),stroke:'#9fd8e8','stroke-width':1.5,'stroke-dasharray':'5 5',opacity:.7})}
  thing('big',xl,Y(us)-sz*.1,sz);thing('small',xr,Y(us)-sz*.1,sz);
  lab=T<0?'Slow motion, 3 times slower':T>=DUR[2]?'Always at the same height':'Time '+fmt(Math.min(1.6,tr))+' s: side by side';
 }else{
  var R=ROUNDS[S.round],kinds=[['rock','feather'],['big','small']][S.round];
  var f=S.fall<0?0:S.fall;
  var ul,ur;
  if(S.round===0){ul=Math.pow(clamp(f/1.4,0,1),2);ur=clamp(f/3.8,0,1)}else{ul=ur=Math.pow(clamp(f/1.6,0,1),2)}
  thing(kinds[0],xl,Y(ul)-sz*.1,sz);thing(kinds[1],xr+(S.round===0?Math.sin(f*3)*FREE.w*.05*(ur<1?1:0):0),Y(ur)-sz*.1,sz);
  var cw=(FREE.w-24)/3,y0=botY-cH-4;
  if(S.pick<0){cardBox(0,FREE.x+8,y0,cw,cH,'Left');cardBox(1,FREE.x+12+cw,y0,cw,cH,'Same');cardBox(2,FREE.x+16+2*cw,y0,cw,cH,'Right')}
  var said=S.pick<0?'':S.pick===1?'together':(S.pick===0?R.l:R.r).toLowerCase()+' first';
  var tdone=S.round===0?(S.fall>=3.8):(S.fall>=1.6);
  lab=S.pick<0?(R.l+' left, '+R.r.toLowerCase()+' right: which first?'):tdone?'You said: '+said+'. '+R.res:'You said: '+said;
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
function press(i){
 if(S.step!==3||S.pick>=0||S.done)return;
 S.pick=i;S.fall=RM?(S.round===0?3.8:1.6):0;Kit.audio.play('plant',.4);
 if(RM)landed();
 changed();
}
function landed(){
 if(S.round>=ROUNDS.length-1){S.done=true;S.ready[3]=true;callout.textContent=WIN;Kit.audio.play('win',1)}
 else{S.landedAt=S.clock;S.wait=RM?0:1.4}
}
stage.addEventListener('pointerdown',function(e){
 if(S.done||S.step!==3)return;e.preventDefault();
 for(var k=0;k<HIT.length;k++){var h=HIT[k];if(e.clientX>=h.x&&e.clientX<=h.x+h.w&&e.clientY>=h.y&&e.clientY<=h.y+h.h){press(h.i);return}}
});
function actLabel(){
 var st=S.step,t=STEPS[st].act||'';
 if(DUR[st]&&S.T>=DUR[st])t='Watch again';
 btnAct.textContent=t;btnAct.setAttribute('aria-label',t||'Action');
}
function enter(n,instant){
 S.step=n;S.rev=false;S.done=false;S.T=(DUR[n]&&S.ready[n])?DUR[n]:-1;S.round=0;S.pick=-1;S.fall=-1;S.wait=-1;
 if(n===3)S.ready[3]=false;
 var d=STEPS[n];
 actLabel();
 btnAct.style.display=d.ctl==='button'?'':'none';
 ctl.style.display=ctlLab.style.display='none';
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
 if(e.key==='ArrowRight'){e.preventDefault();goNext()}
 else if(e.key==='ArrowLeft'){e.preventDefault();goBack()}
});
function changed(){draw();sync();mark()}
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
 if(st===3&&S.pick>=0&&!S.done){
  var end=S.round===0?3.8:1.6;
  if(S.fall<end){S.fall=Math.min(end,S.fall+dt);markDirty();if(S.fall>=end)landed()}
  else if(S.wait>=0){S.wait-=dt;if(S.wait<=0){S.wait=-1;S.round++;S.pick=-1;S.fall=-1;markDirty()}}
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
if(TEST){window.TG={S:S,enter:enter,layout:layout,HIT:function(){return HIT},tick:function(n,dt){for(var i=0;i<n;i++)tick(dt,function(){},function(){return true})}}}
})();
