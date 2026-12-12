(function(){
'use strict';
var $=Kit.$;
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var TEST=/[?&]test/.test(location.search);
var NS='http://www.w3.org/2000/svg';
var SH=['Plank','Arch','Truss'];
var STEPS=[
 {q:'Why do bridges not fall down?',b:'A flat plank bends in the middle because nothing pushes back there. The heavier the load, the more it bends.',ctl:'slider',label:'Load'},
 {q:'What happens with the same load on an arch and on a truss?',b:'The plank bends a lot. The arch pushes the load sideways into the banks, and the triangles share it between many short beams, so both hold.',ctl:'button',act:'Try the shapes',label:'Try the shapes'},
 {q:'Which shape holds the load over the gap?',b:'A plank bends under the load. An arch pushes it into the banks and triangles share it, so both hold.',ctl:'none',label:''},
 {q:'Can you build a bridge that a heavy truck can cross?',b:'',ctl:'none',label:''}
];
var WIN='An arch or a truss, which is a row of triangles, spreads a heavy load into the banks, so the truck crosses. A flat plank has nothing to push back in the middle, so it bends.';
var N=STEPS.length,DUR=[0,5.4,0,0];
var S={step:0,T:-1,load:1,pick:-1,pt:0,truck:-1,ready:[],rev:false,done:false,clock:0,note:'',won:false};
function clamp(v,a,b){return v<a?a:v>b?b:v}
function ease(t){t=clamp(t,0,1);return t*t*(3-2*t)}
function sagN(sh,load){return sh===0?Math.max(1,Math.round(load*.9)):sh===1?Math.round(load*.1):Math.round(load*.12)}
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
var river=el('rect',{fill:'#2d7fb8'});
var bankL=el('rect',{fill:'#3f7d4e'}),bankR=el('rect',{fill:'#3f7d4e'});
var sup=el('path',{fill:'none','stroke-width':5,stroke:'#cfe3f2','stroke-linejoin':'round','stroke-linecap':'round'});
var deck=el('path',{fill:'none','stroke-width':9,stroke:'#ff9f43','stroke-linecap':'round','stroke-linejoin':'round'});
var boxes=[];for(i=0;i<10;i++)boxes.push(el('rect',{rx:2,fill:'#e84a5f',stroke:'#10243f','stroke-width':1.5}));
var truck=el('g',{}),tBody=el('rect',{rx:3,fill:'#f4c20d',stroke:'#10243f','stroke-width':2},truck),tCab=el('rect',{rx:3,fill:'#e84a5f',stroke:'#10243f','stroke-width':2},truck),tW1=el('circle',{fill:'#10243f'},truck),tW2=el('circle',{fill:'#10243f'},truck);
var cards=[];for(i=0;i<3;i++){var cg=el('g',{});cards.push({g:cg,r:el('rect',{rx:12,'stroke-width':2.5},cg),t:el('text',{class:'tx','text-anchor':'middle'},cg)})}
var FREE=null,HIT=[],G={};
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
function pts(f,n){var d='';for(var k=0;k<=n;k++){var t=k/n;var p=f(t);d+=(k?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)}return d}
/* draw a bridge: shape sh, sag in px */
function bridge(sh,sagPx){
 var L=G.l,R=G.r,dy=G.dy,w=R-L,ah=G.ah;
 var dk=function(t){return[L+w*t,dy+sagPx*4*t*(1-t)]};
 A(deck,{d:pts(dk,24)});
 if(sh===0){A(sup,{d:'M0 0'});sup.style.display='none'}
 else{
  sup.style.display='';var d='';
  if(sh===1){
   d=pts(function(t){var y=dy+ah-ah*Math.sin(Math.PI*t)*.92;return[L+w*t,y+sagPx*4*t*(1-t)*.9]},24);
   for(var k=1;k<5;k++){var t2=k/5,y2=dy+ah-ah*Math.sin(Math.PI*t2)*.92;d+='M'+(L+w*t2).toFixed(1)+' '+(dy+sagPx*4*t2*(1-t2)).toFixed(1)+'L'+(L+w*t2).toFixed(1)+' '+(y2+sagPx*4*t2*(1-t2)*.9).toFixed(1)}
  }else{
   var m=6,by=function(t){return dy+ah*.8+sagPx*4*t*(1-t)*.9},ty=function(t){return dy+sagPx*4*t*(1-t)};
   d='M'+L+' '+by(0).toFixed(1);for(k=1;k<=m;k++){var tt=k/m;d+='L'+(L+w*tt).toFixed(1)+' '+by(tt).toFixed(1)}
   for(k=0;k<m;k++){var a=k/m,b=(k+1)/m,c=(k+.5)/m;d+='M'+(L+w*a).toFixed(1)+' '+by(a).toFixed(1)+'L'+(L+w*c).toFixed(1)+' '+ty(c).toFixed(1)+'L'+(L+w*b).toFixed(1)+' '+by(b).toFixed(1)}
  }
  A(sup,{d:d});
 }
}
function sagAt(t,sagPx){return sagPx*4*t*(1-t)}
function curCard(){return S.pick}
function draw(){
 if(!FREE)return;
 var st=S.step,T=S.T,ck=S.clock,lab='';HIT=[];
 cards.forEach(function(c){c.g.style.display='none'});
 boxes.forEach(function(b){b.style.display='none'});truck.style.display='none';
 A(bg,{x:FREE.x,y:FREE.y,width:FREE.w,height:FREE.h});
 var bw=Math.max(18,FREE.w*.14),sc=Math.min(1,FREE.h/230),cardsOn=st>=2;
 var dy=FREE.y+FREE.h*(cardsOn?.34:.5);
 G={l:FREE.x+bw,r:FREE.x+FREE.w-bw,dy:dy,ah:Math.max(26,Math.min(44,FREE.h*.15))};
 var maxSag=Math.max(14,Math.min(40,FREE.h*.14));
 A(river,{x:G.l,y:dy+14*sc+22,width:G.r-G.l,height:FREE.y+FREE.h-(dy+14*sc+22)});
 A(bankL,{x:FREE.x,y:dy+4,width:bw,height:FREE.y+FREE.h-dy-4});A(bankR,{x:G.r,y:dy+4,width:bw,height:FREE.y+FREE.h-dy-4});
 var bsz=Math.max(9,Math.round(12*sc));
 function stack(n,cxx,base){for(var i=0;i<n;i++){var r=Math.floor(i/5),c=i%5,b=boxes[i];b.style.display='';A(b,{x:cxx-bsz*2.5+c*bsz,y:base-bsz*(r+1),width:bsz-1,height:bsz-1})}}
 function ctr(){return(G.l+G.r)/2}
 if(st===0){
  var ld=S.load,sg=sagN(0,ld);
  bridge(0,sg/10*maxSag);stack(ld,ctr(),dy+sagAt(.5,sg/10*maxSag)-5);
  ctlLab.textContent='Load '+ld;lab='Load '+ld+': sag '+sg;
 }else if(st===1){
  var ph=T<0?0:Math.min(2,Math.floor(T/1.8)),u=T<0?0:ease((T-ph*1.8)/.9);
  var sg1=sagN(ph,8);bridge(ph,sg1/10*maxSag*(T<0?0:u));stack(8,ctr(),dy+sagAt(.5,sg1/10*maxSag*(T<0?0:u))-5);
  lab=T<0?'Load 8 on each bridge':SH[ph]+': sag '+Math.round(sg1*(T<0?0:u));
  if(T>=DUR[1])lab='Arch: sag 1, truss: sag 1';
 }else if(st===2){
  var sh=S.pick<0?0:S.pick,sg2=S.pick<0?0:sagN(sh,8),f=S.pick<0?0:ease(S.pt/.6);
  bridge(sh,sg2/10*maxSag*f);stack(8,ctr(),dy+sagAt(.5,sg2/10*maxSag*f)-5);
  lab=S.pick<0?'Load 8 on the gap':SH[sh]+': sag '+Math.round(sg2*f)+(sg2>3?', bends':', holds');
  drawCards(lab);
 }else{
  var sh3=S.pick<0?0:S.pick,u3=S.truck<0?0:S.truck;
  var bad=sh3===0,ur=bad?Math.min(u3,.5):u3;
  var fsag=bad?(S.pick<0?0:sagN(0,10)/10*maxSag*ease(u3*2)):sagN(sh3,10)/10*maxSag*Math.sin(Math.PI*clamp(u3,0,1));
  if(S.pick<0)fsag=0;
  bridge(S.pick<0?1:sh3,fsag);
  if(S.pick<0){A(sup,{d:'M0 0'});sup.style.display='none';A(deck,{d:pts(function(t){return[G.l+(G.r-G.l)*t,dy]},2)});A(deck,{'stroke-dasharray':'8 8',opacity:.6})}else{A(deck,{'stroke-dasharray':'0',opacity:1})}
  var tw=Math.max(34,bsz*4.2),th=bsz*1.8,tx=G.l-tw*.8+(FREE.x+FREE.w-4-tw*1.3-(G.l-tw*.8))*ur;
  if(S.pick<0)tx=FREE.x+4;
  var tt=clamp((tx+tw/2-G.l)/(G.r-G.l),0,1),ty=dy+(S.pick<0?0:sagAt(tt,fsag))-th-5;
  truck.style.display='';A(tBody,{x:tx,y:ty,width:tw,height:th});A(tCab,{x:tx+tw,y:ty+th*.3,width:tw*.3,height:th*.7});A(tW1,{cx:tx+tw*.2,cy:ty+th+2,r:5});A(tW2,{cx:tx+tw*.9,cy:ty+th+2,r:5});
  truck.setAttribute('transform',bad&&u3>=.5?'rotate(4 '+(tx+tw/2)+' '+(ty+th)+')':'');
  if(S.pick<0)lab='Heavy truck: load 10';
  else if(S.truck<0)lab=SH[sh3]+': ready for the truck';
  else if(bad)lab=u3>=.5?'Plank: sag '+sagN(0,10)+', truck stuck':'Plank: sag '+Math.round(sagN(0,10)*ease(u3*2))+', truck crossing';
  else lab=u3>=1?SH[sh3]+': truck crossed':SH[sh3]+': sag '+Math.round(sagN(sh3,10)*Math.sin(Math.PI*u3))+', truck crossing';
  drawCards(lab);
 }
 S.note=lab;label();
 svg.setAttribute('aria-label',lab||STEPS[st].q);
}
function drawCards(){
 var cw=Math.min(84,(FREE.w-24)/3),ch=48,y0=FREE.y+FREE.h-52-ch-4;
 cards.forEach(function(c,i){c.g.style.display='';var x=FREE.x+(FREE.w-(3*cw+16))/2+i*(cw+8);
  var on=S.pick===i,good=on&&i>0;
  A(c.r,{x:x,y:y0,width:cw,height:ch,fill:good?'#d8f5e0':'#eaf6fb',stroke:good?'#2f9e6e':on?'#ffb347':'#9fd8e8','stroke-width':on?4:2.5});
  A(c.t,{x:x+cw/2,y:y0+ch/2+5,fill:'#10243f','font-size':15,'font-weight':800});c.t.textContent=SH[i];
  HIT.push({i:i,x:x,y:y0,w:cw,h:ch})});
}
function label(){
 var txt=S.note;
 if(txt!==rd.textContent)rd.textContent=txt;
 rd.classList.toggle('on',!!txt);
 rd.style.maxWidth=Math.max(120,FREE.w-16)+'px';
 var rw=rd.offsetWidth,lo=FREE.x+8,rx=clamp(FREE.x+FREE.w/2,lo+rw/2,FREE.x+FREE.w-8-rw/2);
 rd.style.transform='translate('+Math.round(rx)+'px,'+Math.round(FREE.y+FREE.h-6)+'px) translate(-50%,-100%)';
}
function choose(i){
 if(S.step===2){
  S.pick=i;S.pt=RM?.6:0;Kit.audio.play('plant',i>0?.5:.15);
  if(i>0&&!S.ready[2]){S.ready[2]=true;Kit.audio.play('hear',.4)}
  changed();return;
 }
 if(S.step===3){
  if(S.truck>=0&&S.truck<1&&!(S.pick===0&&S.truck>=.5))return;
  S.pick=i;S.truck=RM?(i===0?.5:1):0;Kit.audio.play('plant',.4);
  if(RM&&i>0)win();
  changed();
 }
}
function win(){if(S.done)return;S.done=true;S.ready[3]=true;callout.textContent=WIN;Kit.audio.play('win',1)}
stage.addEventListener('pointerdown',function(e){
 if(S.done||S.step<2)return;e.preventDefault();
 for(var k=0;k<HIT.length;k++){var h=HIT[k];if(e.clientX>=h.x&&e.clientX<=h.x+h.w&&e.clientY>=h.y&&e.clientY<=h.y+h.h){choose(h.i);return}}
});
function actLabel(){
 var st=S.step,t=STEPS[st].act||'';
 if(DUR[st]&&S.T>=DUR[st])t='Watch again';
 btnAct.textContent=t;btnAct.setAttribute('aria-label',t||'Action');
}
function enter(n,instant){
 S.step=n;S.rev=false;S.done=false;S.T=(DUR[n]&&S.ready[n])?DUR[n]:-1;S.pick=-1;S.truck=-1;S.pt=0;
 if(n===0){S.load=1;ctl.value=1}
 if(n===2)S.ready[2]=false;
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
 if(S.step!==0)return;
 S.load=+ctl.value;ctl.classList.remove('cue');
 if(!S.ready[0]&&S.load>=8){S.ready[0]=true;Kit.audio.play('hear',.4)}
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
 if(st===2&&S.pick>=0&&S.pt<.6){S.pt+=dt;markDirty()}
 if(st===3&&S.truck>=0&&!S.done){
  var lim=S.pick===0?.5:1;
  if(S.truck<lim){S.truck=Math.min(lim,S.truck+dt/3.2);markDirty();
   if(S.truck>=1&&S.pick>0)win()}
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
