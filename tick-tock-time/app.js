(function(){
'use strict';
var $=Kit.$;
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var TEST=/[?&]test/.test(location.search);
var NS='http://www.w3.org/2000/svg';
var STEPS=[
 {q:'How long is a minute, really?',b:'A minute is 60 seconds. The candle burned for one minute here, shown 10 times faster so you can see it.',ctl:'button',act:'Watch a minute'},
 {q:'Can you sort each thing by how long it takes?',b:'Some things take seconds, some take minutes, and some take days. A clock counts the small steps, and the calendar counts the days.',ctl:'none'},
 {q:'Where is the sun when the clock shows morning, noon and night?',b:'The sun rises in the morning, is highest at noon and sets in the evening. One full turn of the sun is one day, which is 24 hours.',ctl:'slider',label:'Hour'},
 {q:'Can you put the morning in order?',b:'',ctl:'none'}
];
var WIN='A morning goes wake up, brush teeth, breakfast, school. Clocks and days help us line up what happens first and what happens next.';
var N=STEPS.length,DUR=[6,0,0,0];
var UNITS=['Seconds','Minutes','Days'];
var ITEMS=[{n:'Blink',u:0},{n:'Brush teeth',u:1},{n:'Seed sprouts',u:2},{n:'Sneeze',u:0},{n:'Boil an egg',u:1},{n:'Weekend trip',u:2}];
var EV=['Wake up','Brush teeth','Breakfast','School'];
var S={step:0,T:-1,hour:7,vis:[0,0,0],cur:0,placed:[],msg:'',wrong:-1,next:0,ready:[],rev:false,done:false,clock:0,note:''};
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
function splitTx(t,txt,cx,y0,w){if(t.getComputedTextLength()>w-14&&txt.indexOf(' ')>0){var wd=txt.split(' ');t.textContent='';for(var k=0;k<2;k++){var ts=el('tspan',{x:cx,y:y0+(k?16:0)},t);ts.textContent=wd[k]}}}
function cardBox(i,x,y,w,h,txt,tone,on){
 el('rect',{x:x,y:y,width:w,height:h,rx:12,fill:on?'#d8f5e0':'#eaf6fb',stroke:tone||'#9fd8e8','stroke-width':on?4:2.5},cardL);
 var rr=cardL.lastChild;rr.setAttribute('role','button');rr.setAttribute('aria-label',txt);rr.setAttribute('tabindex','0');rr.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();press(i)}});
 var t=el('text',{class:'tx','text-anchor':'middle','font-size':14},cardL);A(t,{x:x+w/2,y:y+h/2+5,fill:'#10243f','font-weight':800});t.textContent=txt;splitTx(t,txt,x+w/2,y+h/2-3,w);
 HIT.push({i:i,x:x,y:y,w:w,h:h});
}
function clockFace(cx,cy,r,hr){
 E('circle',{cx:cx,cy:cy,r:r,fill:'#eaf6fb',stroke:'#10243f','stroke-width':2.5});
 for(var k=0;k<12;k++){var a=k*Math.PI/6;E('line',{x1:cx+Math.sin(a)*r*.82,y1:cy-Math.cos(a)*r*.82,x2:cx+Math.sin(a)*r*.92,y2:cy-Math.cos(a)*r*.92,stroke:'#10243f','stroke-width':2})}
 var ha=(hr%12)*Math.PI/6;
 E('line',{x1:cx,y1:cy,x2:cx+Math.sin(ha)*r*.5,y2:cy-Math.cos(ha)*r*.5,stroke:'#10243f','stroke-width':4,'stroke-linecap':'round'});
 E('line',{x1:cx,y1:cy,x2:cx,y2:cy-r*.75,stroke:'#e84a5f','stroke-width':2.5,'stroke-linecap':'round'});
 E('circle',{cx:cx,cy:cy,r:3,fill:'#10243f'});
}
function secHand(cx,cy,r,sec){var a=sec/60*Math.PI*2;E('line',{x1:cx,y1:cy,x2:cx+Math.sin(a)*r*.8,y2:cy-Math.cos(a)*r*.8,stroke:'#e84a5f','stroke-width':2.5,'stroke-linecap':'round'})}
function period(h){return h>=5&&h<12?'morning':h>=12&&h<17?'afternoon':h>=17&&h<21?'evening':'night'}
function draw(){
 if(!FREE)return;
 var st=S.step,T=S.T,lab='';HIT=[];cardL.textContent='';art.textContent='';
 A(bg,{x:FREE.x,y:FREE.y,width:FREE.w,height:FREE.h,fill:'#1d4e79'});
 var cx=FREE.x+FREE.w/2,top=FREE.y+10,cH=44,botY=FREE.y+FREE.h-52;
 if(st===0){
  var f=T<0?0:clamp(T/DUR[0],0,1),sec=Math.round(f*60);
  var cr=Math.max(22,Math.min((botY-top)*.3,FREE.w*.22));
  clockFace(cx,top+cr+2,cr,12);secHand(cx,top+cr+2,cr,sec);
  var ch=Math.max(30,botY-(top+2*cr+18)-8),cw=Math.min(30,FREE.w*.14),cy0=top+2*cr+18;
  var left=ch*(1-f);
  E('rect',{x:cx-cw/2,y:cy0+(ch-left),width:cw,height:Math.max(2,left),fill:'#f4f0e6',stroke:'#10243f','stroke-width':2});
  E('path',{d:'M'+cx+' '+(cy0+(ch-left)-14)+' q'+(cw*.35)+' 8 0 14 q'+(-cw*.35)+' -6 0 -14Z',fill:'#ffb300',stroke:'#e84a5f','stroke-width':1.5});
  lab='Seconds: '+sec;
 }else if(st===1){
  var cur=S.cur<6?ITEMS[S.cur]:null;
  var iw=Math.min(FREE.w-24,150);
  if(cur){E('rect',{x:cx-iw/2,y:top,width:iw,height:44,rx:12,fill:'#eaf6fb',stroke:S.wrong>=0?'#ffb347':'#9fd8e8','stroke-width':S.wrong>=0?4:2.5});art.lastChild.setAttribute('role','img');art.lastChild.setAttribute('aria-label','Item: '+cur.n);
   var t=E('text',{class:'tx','text-anchor':'middle','font-size':14});A(t,{x:cx,y:top+27,fill:'#10243f','font-weight':800});t.textContent=cur.n}
  var rows=(botY-top-44-14)/3,rh=Math.max(44,Math.min(50,rows));
  for(var i=0;i<3;i++){var n=S.placed.filter(function(p){return p===i}).length;
   cardBox(i,FREE.x+8,top+54+i*(rh+4),FREE.w-16,rh,UNITS[i]+(n?': '+n+' of 2':''),S.wrong===i?'#ffb347':null,false)}
  lab=S.msg||('Sorted: '+S.cur+' of 6');
 }else if(st===2){
  var h=S.hour,sr=Math.max(26,Math.min((botY-top)*.5,FREE.w*.4));
  var cr2=Math.max(18,Math.min((botY-top)*.26,FREE.w*.17));
  var ang=(h-6)/12*Math.PI,day=h>=6&&h<18;
  var ax=FREE.x+FREE.w*.5,ay=top+(botY-top)*.55,rx=FREE.w*.4,ry=(botY-top)*.45;
  E('path',{d:'M'+(ax-rx)+' '+ay+' A'+rx+' '+ry+' 0 0 1 '+(ax+rx)+' '+ay,fill:'none',stroke:'#9fd8e8','stroke-width':2,'stroke-dasharray':'5 5',opacity:.6});
  E('rect',{x:FREE.x+6,y:ay,width:FREE.w-12,height:6,rx:3,fill:'#3f7d4e'});
  var px=ax-Math.cos(ang)*rx,py=ay-Math.sin(ang)*ry;
  if(day&&ang>=0&&ang<=Math.PI)E('circle',{cx:px,cy:py,r:Math.max(8,cr2*.5),fill:'#ffd23f',stroke:'#ffb300','stroke-width':3});
  else{var na=((h+6)%24)/12*Math.PI;var nx=ax-Math.cos(na)*rx,ny=ay-Math.sin(na)*ry;E('circle',{cx:nx,cy:ny,r:Math.max(7,cr2*.4),fill:'#dfe8f5',stroke:'#9fb6d6','stroke-width':2})}
  clockFace(FREE.x+cr2+10,ay+cr2+14,cr2,h);
  ctlLab.textContent='Hour '+h;
  lab='Hour '+h+': '+period(h);
 }else{
  var cw2=(FREE.w-20)/2,ch2=44;
  var tl=FREE.x+8,ty=top;
  var order=[2,0,3,1];
  for(var j=0;j<4;j++){var pl=S.next>j,tx=tl+(j%2)*(cw2+4),tyy=ty+Math.floor(j/2)*(ch2+4);
   E('rect',{x:tx,y:tyy,width:cw2,height:ch2,rx:12,fill:pl?'#d8f5e0':'#14506b',stroke:pl?'#2f9e6e':'#9fd8e8','stroke-width':2.5,'stroke-dasharray':pl?'0':'6 5'});
   var tt=E('text',{class:'tx','text-anchor':'middle','font-size':14});A(tt,{x:tx+cw2/2,y:tyy+27,fill:pl?'#10243f':'#eaf6fb','font-weight':800});tt.textContent=pl?EV[j]:(j+1);if(pl)splitTx(tt,EV[j],tx+cw2/2,tyy+19,cw2);var sr=tt.previousElementSibling;sr.setAttribute('role','img');sr.setAttribute('aria-label','Slot '+(j+1)+(pl?': '+EV[j]:', empty'))}
  var y0=botY-2*(ch2+4)-4;
  for(var k=0;k<4;k++){var o=order[k];if(S.next>o)continue;
   cardBox(o,FREE.x+8+(k%2)*(cw2+4),y0+Math.floor(k/2)*(ch2+4),cw2,ch2,EV[o],S.wrong===o?'#ffb347':null,false)}
  lab=S.msg||('Placed: '+S.next+' of 4');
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
 var st=S.step;
 if(st===1){
  if(S.cur>=6)return;var it=ITEMS[S.cur];
  if(it.u===i){S.placed.push(i);S.cur++;S.wrong=-1;S.msg=it.n+': '+UNITS[i].toLowerCase()+', fits';Kit.audio.play('plant',.5);if(S.cur>=6){S.ready[1]=true;Kit.audio.play('hear',.4)}}
  else{S.wrong=i;S.msg=it.n+' is not in '+UNITS[i].toLowerCase();Kit.audio.play('plant',.15)}
  changed();return;
 }
 if(st===3){
  if(S.done)return;
  if(i===S.next){S.next++;S.wrong=-1;S.msg='';Kit.audio.play('plant',.5);if(S.next>=4){S.done=true;S.ready[3]=true;callout.textContent=WIN;Kit.audio.play('win',1)}}
  else{S.wrong=i;S.msg=EV[i]+' is not next';Kit.audio.play('plant',.15)}
  changed();
 }
}
stage.addEventListener('pointerdown',function(e){
 if(S.done||(S.step!==1&&S.step!==3))return;e.preventDefault();
 for(var k=0;k<HIT.length;k++){var h=HIT[k];if(e.clientX>=h.x&&e.clientX<=h.x+h.w&&e.clientY>=h.y&&e.clientY<=h.y+h.h){press(h.i);return}}
});
function actLabel(){
 var st=S.step,t=STEPS[st].act||'';
 if(DUR[st]&&S.T>=DUR[st])t='Watch again';
 btnAct.textContent=t;btnAct.setAttribute('aria-label',t||'Action');
}
function enter(n,instant){
 S.step=n;S.rev=false;S.done=false;S.T=(DUR[n]&&S.ready[n])?DUR[n]:-1;S.msg='';S.wrong=-1;
 if(n===1){S.cur=0;S.placed=[];S.ready[1]=false}
 if(n===2){S.hour=7;ctl.value=7;S.vis=[0,0,0];S.ready[2]=false}
 if(n===3){S.next=0;S.ready[3]=false}
 var d=STEPS[n];
 actLabel();
 btnAct.style.display=d.ctl==='button'?'':'none';
 ctl.style.display=ctlLab.style.display=d.ctl==='slider'?'':'none';ctl.setAttribute('aria-label',d.label||'Control');ctl.classList.toggle('cue',d.ctl==='slider'&&!RM&&!S.ready[n]);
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
function changed(){draw();sync();mark()}
ctl.addEventListener('input',function(){
 if(S.step!==2)return;
 S.hour=+ctl.value;ctl.classList.remove('cue');
 var p=period(S.hour);S.vis[p==='morning'?0:p==='afternoon'?1:2]=1;
 if(!S.ready[2]&&S.vis[0]&&S.vis[1]&&S.vis[2]){S.ready[2]=true;Kit.audio.play('hear',.4)}
 changed();
});
['change','pointerup','touchend'].forEach(function(n){ctl.addEventListener(n,function(){if(n!=='change'||!ctl.matches(':focus-visible'))ctl.blur()})});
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
