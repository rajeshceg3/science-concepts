(function(){
'use strict';
var $=Kit.$;
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var TEST=/[?&]test/.test(location.search);
var NS='http://www.w3.org/2000/svg';
var HOMES=[{n:'Ocean',a:'#1f6fb0',e:'#12457a'},{n:'Desert',a:'#e8873a',e:'#a9531c'},{n:'Forest',a:'#2f8f5a',e:'#1d6040'},{n:'Polar',a:'#bfe3f5',e:'#5f9dbd'}];
var ANI=[{n:'Fish',h:0,w:'water'},{n:'Camel',h:1},{n:'Owl',h:2},{n:'Bear',h:3},{n:'Hare',h:3}];
var ORDER=[1,0,3,2];
var STEPS=[
 {q:'Where does a fish live? Where does a camel?',b:'Every home gives the right food, water, shelter and weather for the animals built for it.',ctl:'button',act:'Visit the next home',label:'Visit the next home'},
 {q:'Can you find the home that fits each animal?',b:'Each body fits one home. A fish breathes in water, a camel copes with heat and little water, an owl perches in trees, and a polar bear stays warm in the cold.',ctl:'none',label:''},
 {q:'What if the fish and the camel swap homes?',b:'The fish cannot breathe out of water, and the camel is not built to swim. A body that fits one home often fails in another.',ctl:'button',act:'Swap their homes',label:'Swap their homes'},
 {q:'A new animal has thick fur, big furry feet and long ears. Where does it live?',b:'',ctl:'none',label:''}
];
var WIN='Thick fur keeps out the cold, and big furry feet spread the weight on snow. The clues on a body point to the home it fits.';
var N=STEPS.length,DUR=[0,0,4.4,0];
var S={step:0,T:-1,k:0,vis:1,placed:[-1,-1,-1,-1],cur:0,wrong:-1,drag:null,msg:'',ready:[],rev:false,done:false,clock:0,note:'',hareHome:-1};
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
var bg=el('rect',{rx:16,fill:'#12457a'});
var bands=[];for(i=0;i<4;i++){var bgG=el('g',{});bands.push({g:bgG,r:el('rect',{rx:12,'stroke-width':2.5},bgG),p:el('rect',{rx:8,fill:'#eaf6fb'},bgG),t:el('text',{class:'tx','text-anchor':'start'},bgG),x:0,y:0,w:0,h:0})}
var decor=el('g',{});var dc=[];for(i=0;i<8;i++)dc.push(el('circle',{},decor));var dp=[];for(i=0;i<4;i++)dp.push(el('path',{},decor));
var glow=el('circle',{fill:'#7fe3a8',opacity:.5});
/* animals: local origin center, about 44 units wide */
function mk(kind){
 var g=el('g',{});var P=function(n,a){return el(n,a,g)};
 var ink='#10243f';
 if(kind===0){P('path',{d:'M14 0 L30 -11 L30 11 Z',fill:'#ff7a2a'});P('ellipse',{cx:0,cy:0,rx:18,ry:11,fill:'#ff9f43',stroke:ink,'stroke-width':1.5});P('circle',{cx:-9,cy:-2,r:2.4,fill:ink});P('path',{d:'M-2 -10 Q4 -18 8 -9',fill:'#ff7a2a'})}
 if(kind===1){[-11,-6,6,11].forEach(function(x){P('line',{x1:x,y1:6,x2:x,y2:20,stroke:'#a9692a','stroke-width':4,'stroke-linecap':'round'})});P('path',{d:'M12 -2 L19 -15',stroke:'#c98a45','stroke-width':8,'stroke-linecap':'round'});P('ellipse',{cx:0,cy:2,rx:17,ry:9,fill:'#d99a52',stroke:ink,'stroke-width':1.5});P('circle',{cx:-4,cy:-8,r:7,fill:'#d99a52',stroke:ink,'stroke-width':1.5});P('ellipse',{cx:23,cy:-16,rx:7,ry:4.5,fill:'#d99a52',stroke:ink,'stroke-width':1.5});P('circle',{cx:25,cy:-17,r:1.5,fill:ink})}
 if(kind===2){P('path',{d:'M-9 -15 L-5 -9 L5 -9 L9 -15 L9 -3 L-9 -3Z',fill:'#7a5a3a'});P('ellipse',{cx:0,cy:2,rx:12,ry:15,fill:'#8b6b4a',stroke:ink,'stroke-width':1.5});P('circle',{cx:-5,cy:-4,r:5,fill:'#fff'});P('circle',{cx:5,cy:-4,r:5,fill:'#fff'});P('circle',{cx:-5,cy:-4,r:2.2,fill:ink});P('circle',{cx:5,cy:-4,r:2.2,fill:ink});P('path',{d:'M-2.5 1 L2.5 1 L0 6Z',fill:'#ffb347'})}
 if(kind===3){[-10,-5,7,12].forEach(function(x){P('line',{x1:x,y1:6,x2:x,y2:15,stroke:'#dbe8f2','stroke-width':5,'stroke-linecap':'round'})});P('ellipse',{cx:-2,cy:0,rx:18,ry:11,fill:'#f4f8fc',stroke:'#4d6d8a','stroke-width':1.5});P('circle',{cx:15,cy:-5,r:8,fill:'#f4f8fc',stroke:'#4d6d8a','stroke-width':1.5});P('circle',{cx:11,cy:-12,r:3,fill:'#f4f8fc',stroke:'#4d6d8a','stroke-width':1.2});P('circle',{cx:21,cy:-4,r:2.2,fill:ink});P('circle',{cx:16,cy:-7,r:1.4,fill:ink})}
 if(kind===4){P('ellipse',{cx:-6,cy:-14,rx:3.5,ry:11,fill:'#f4f8fc',stroke:'#4d6d8a','stroke-width':1.3,transform:'rotate(-12 -6 -14)'});P('ellipse',{cx:2,cy:-14,rx:3.5,ry:11,fill:'#f4f8fc',stroke:'#4d6d8a','stroke-width':1.3,transform:'rotate(10 2 -14)'});P('ellipse',{cx:0,cy:4,rx:14,ry:11,fill:'#f4f8fc',stroke:'#4d6d8a','stroke-width':1.5});P('circle',{cx:2,cy:-4,r:8,fill:'#f4f8fc',stroke:'#4d6d8a','stroke-width':1.5});P('circle',{cx:6,cy:-5,r:1.8,fill:ink});P('ellipse',{cx:-8,cy:15,rx:9,ry:4,fill:'#e4edf5',stroke:'#4d6d8a','stroke-width':1.3});P('ellipse',{cx:8,cy:15,rx:9,ry:4,fill:'#e4edf5',stroke:'#4d6d8a','stroke-width':1.3})}
 return g;
}
var AG=[0,1,2,3,4].map(mk);
var FREE=null,TR={x:0,y:0},CT={};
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
 var top=FREE.y+Math.min(58,FREE.h*.19),bh=(FREE.y+FREE.h-52-top)/4;
 CT={top:top,bh:bh,cx:FREE.x+FREE.w/2};
 bands.forEach(function(b,k){b.x=FREE.x+6;b.w=FREE.w-12;b.h=bh-4;b.y=top+k*bh});
 TR={x:FREE.x+FREE.w/2,y:FREE.y+(top-FREE.y)/2};
 draw();mark();
}
function bandAt(x,y){for(var k=0;k<4;k++){var b=bands[k];if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)return k}return -1}
function place(g,x,y,s,rot){g.style.display='';g.setAttribute('transform','translate('+x.toFixed(1)+' '+y.toFixed(1)+') rotate('+(rot||0).toFixed(1)+') scale('+s.toFixed(2)+')')}
function bandName(b,x,y,name,bh){b.hh=bh;A(b.t,{x:x,y:y,fill:'#10243f'});b.t.style.stroke='none';b.t.style.fill='#10243f';b.t.textContent=name;var w=b.t.getComputedTextLength();var ph=Math.min(24,(b.hh||99)-2);A(b.p,{x:x-6,y:y-5-ph/2,width:w+12,height:ph})}
function hideAll(){AG.forEach(function(g){g.style.display='none'});bands.forEach(function(b){b.g.style.display='none'});decor.style.display='none';glow.style.display='none'}
function setDecor(k,x,y,w,h,ck){
 decor.style.display='';dc.forEach(function(c){c.style.display='none'});dp.forEach(function(p){p.style.display='none'});
 if(k===0){for(var i=0;i<6;i++){var ph=RM?.5:((ck*.25+i*.17)%1);A(dc[i],{cx:x+w*(.15+.14*i),cy:y+h*(1-ph*.8),r:3+(i%3)*1.5,fill:'none',stroke:'#cfe9ff','stroke-width':2,opacity:.8});dc[i].style.display=''}}
 if(k===1){A(dc[0],{cx:x+w*.8,cy:y+h*.2,r:Math.min(w,h)*.12,fill:'#ffd23f',opacity:1});dc[0].style.display='';A(dp[0],{d:'M'+x+' '+(y+h)+' Q'+(x+w*.3)+' '+(y+h*.55)+' '+(x+w*.55)+' '+(y+h)+' Z',fill:'#c25e1e'});dp[0].style.display=''}
 if(k===2){for(var j=0;j<3;j++){var tx=x+w*(.12+.14*j),th=h*.6;A(dp[j],{d:'M'+tx+' '+(y+h)+' L'+(tx+w*.06)+' '+(y+h-th)+' L'+(tx+w*.12)+' '+(y+h)+' Z',fill:'#1d6040'});dp[j].style.display=''}}
 if(k===3){for(var m=0;m<6;m++){A(dc[m],{cx:x+w*(.1+.16*m),cy:y+h*(.2+.5*((m*.37+ (RM?0:ck*.05))%1)),r:2.4,fill:'#ffffff',opacity:.9});dc[m].style.display=''}}
}
function aniState(g,a,kind,x,y,s,ck){
 /* kind: 'rest' | 'thrive' | 'struggle' */
 var rot=0,dy=0;
 if(!RM){if(kind==='thrive')dy=-Math.abs(Math.sin(ck*4))*3;if(kind==='struggle')rot=Math.sin(ck*14)*7}
 place(g,x,y+dy,s,rot);
}
function draw(){
 if(!FREE)return;
 var st=S.step,T=S.T,ck=S.clock,lab='',cx=CT.cx;
 hideAll();
 A(bg,{x:FREE.x,y:FREE.y,width:FREE.w,height:FREE.h,fill:'#12457a'});
 if(st===0){
  var k=S.k,H=HOMES[k];
  bg.setAttribute('fill',H.a);
  var py=FREE.y,ph=FREE.h-54;
  setDecor(k,FREE.x,py,FREE.w,ph,ck);
  var s=Math.min(FREE.w/50,ph/60,3.2);
  aniState(AG[k],k,'thrive',cx,py+ph*.58,s,ck);
  lab=H.n+': '+S.vis+' of 4 seen';
 }
 else if(st===2){
  bg.setAttribute('fill','#12457a');
  var hh=(FREE.h-54)/2-4,sw=T<0?0:ease(T/1.4),fail=T>=1.4;
  [0,1].forEach(function(r){var b=bands[r];b.g.style.display='';A(b.r,{x:FREE.x+6,y:FREE.y+6+r*(hh+8),width:FREE.w-12,height:hh,fill:HOMES[r].a,stroke:HOMES[r].e});bandName(b,FREE.x+16,FREE.y+6+r*(hh+8)+20,HOMES[r].n,hh)});
  var sc=Math.min(FREE.w/60,hh/48,2.2),yy=function(r){return FREE.y+6+r*(hh+8)+hh*.58};
  var fy=yy(0)+(yy(1)-yy(0))*sw,cy=yy(1)+(yy(0)-yy(1))*sw;
  aniState(AG[0],0,fail?'struggle':'rest',cx,fy,sc,ck);aniState(AG[1],1,fail?'struggle':'rest',cx,cy,sc,ck);
  lab=T<0?'Fish in ocean, camel in desert: thriving':T<1.4?'Swapping homes':'Fish in desert, camel in ocean: struggling';
 }
 else{
  bg.setAttribute('fill','#12457a');
  bands.forEach(function(b,k){b.g.style.display='';A(b.r,{x:b.x,y:b.y,width:b.w,height:b.h,fill:HOMES[k].a,stroke:HOMES[k].e});bandName(b,b.x+12,b.y+b.h/2+5,HOMES[k].n,b.h)});
  var as=Math.min(1.1,(CT.bh-4)/48),ts=Math.min(1.5,(CT.top-FREE.y-6)/48);
  var list=st===1?[0,1,2,3]:[];
  list.forEach(function(a){var p=S.placed[a];if(p>=0)aniState(AG[a],a,'thrive',bands[p].x+bands[p].w-34,bands[p].y+bands[p].h*.55,as,ck)});
  var ca=st===1?(S.cur<4?ORDER[S.cur]:-1):(S.done?-1:4),pos=null;
  var homeOf=st===3&&S.done?3:-1;
  if(st===3&&S.done)ca=4;
  if(ca>=0){
   var wb=st===1?S.wrong:S.hareHome,ok=false;
   if(st===3&&S.done){pos=[bands[3].x+bands[3].w-34,bands[3].y+bands[3].h*.55,as,'thrive'];ok=true}
   else if(S.drag){pos=[S.drag.x,S.drag.y,ts*1.1,'rest']}
   else if(wb>=0){pos=[bands[wb].x+bands[wb].w-34,bands[wb].y+bands[wb].h*.55,as,'struggle']}
   else pos=[TR.x,TR.y+8,ts,'rest'];
   aniState(AG[ca],ca,pos[3],pos[0],pos[1],pos[2],ck);
  }
  if(st===1){
   var n=S.placed.filter(function(v){return v>=0}).length;
   lab=S.msg||('Homes found: '+n+' of 4');
  }else lab=S.msg||(S.done?'Hare in Polar: thriving':'Hare: where does it live?');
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
function curAni(){return S.step===1?(S.cur<4?ORDER[S.cur]:-1):(S.step===3&&!S.done?4:-1)}
function drop(b){
 var a=curAni();if(a<0||b<0)return;
 var good=ANI[a].h===b;
 if(S.step===1){
  if(good){S.placed[a]=b;S.cur++;S.wrong=-1;S.msg=ANI[a].n+' in '+HOMES[b].n+': thriving';Kit.audio.play('plant',.5);if(S.cur>=4){S.ready[1]=true;Kit.audio.play('hear',.5)}}
  else{S.wrong=b;S.msg=ANI[a].n+' in '+HOMES[b].n+': struggling';Kit.audio.play('plant',.15)}
 }else{
  if(good){S.done=true;S.ready[3]=true;S.hareHome=3;S.msg='';callout.textContent=WIN;Kit.audio.play('win',1)}
  else{S.hareHome=b;S.msg='Hare in '+HOMES[b].n+': struggling';Kit.audio.play('plant',.15)}
 }
 changed();
}
function pt(e){return{x:e.clientX,y:e.clientY}}
function animPos(){
 var a=curAni();if(a<0)return null;
 var wb=S.step===1?S.wrong:S.hareHome;
 if(wb>=0)return{x:bands[wb].x+bands[wb].w-34,y:bands[wb].y+bands[wb].h*.55};
 return{x:TR.x,y:TR.y+8};
}
stage.addEventListener('pointerdown',function(e){
 if(S.step!==1&&S.step!==3)return;if(S.done||curAni()<0)return;
 e.preventDefault();var p=pt(e),ap=animPos();
 if(ap&&Math.hypot(p.x-ap.x,p.y-ap.y)<38){S.drag={x:p.x,y:p.y,moved:0};try{stage.setPointerCapture(e.pointerId)}catch(x){}S.msg='';changed();return}
 var b=bandAt(p.x,p.y);if(b>=0)drop(b);
});
stage.addEventListener('pointermove',function(e){
 if(!S.drag)return;var p=pt(e);S.drag.x=p.x;S.drag.y=p.y;S.drag.moved++;changed();
});
function endDrag(e){
 if(!S.drag)return;var p=pt(e),d=S.drag;S.drag=null;
 var b=bandAt(p.x,p.y);if(b>=0)drop(b);else changed();
}
stage.addEventListener('pointerup',endDrag);
stage.addEventListener('pointercancel',function(){S.drag=null;changed()});
function actLabel(){
 var st=S.step,t=STEPS[st].act||'';
 if(DUR[st]&&S.T>=DUR[st])t='Watch again';
 btnAct.textContent=t;btnAct.setAttribute('aria-label',t||'Action');
}
function enter(n,instant){
 S.step=n;S.rev=false;S.done=false;S.T=(DUR[n]&&S.ready[n])?DUR[n]:-1;S.msg='';S.drag=null;S.wrong=-1;S.hareHome=-1;
 if(n===1){S.placed=[-1,-1,-1,-1];S.cur=0;S.ready[1]=false}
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
$('btnAgain').addEventListener('click',function(){S.ready=[];S.k=0;S.vis=1;enter(0)});
document.addEventListener('keydown',function(e){
 if(dlg.isOpen())return;
 if(e.key==='ArrowRight'){e.preventDefault();goNext()}
 else if(e.key==='ArrowLeft'){e.preventDefault();goBack()}
});
function changed(){draw();sync();mark()}
btnAct.addEventListener('click',function(){
 var st=S.step;btnAct.classList.remove('cue');
 if(st===0){
  S.k=(S.k+1)%4;S.vis=Math.max(S.vis,Math.min(4,S.vis+(S.k>=S.vis?1:0)));
  if(S.vis>=4&&!S.ready[0]){S.ready[0]=true;Kit.audio.play('hear',.5)}else Kit.audio.play('plant',.4);
  changed();return;
 }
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
if(TEST){window.TG={S:S,enter:enter,layout:layout,bands:bands,TR:function(){return TR},tick:function(n,dt){for(var i=0;i<n;i++)tick(dt,function(){},function(){return true})}}}
})();
