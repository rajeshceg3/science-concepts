(function(){
'use strict';
var $=Kit.$;
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var TEST=/[?&]test/.test(location.search);
var NS='http://www.w3.org/2000/svg';
var STATES=[{n:'Solid',a:'#6b7fa0',e:'#3d4d6b'},{n:'Liquid',a:'#2f6fe0',e:'#1a3f8a'},{n:'Gas',a:'#7fc8e0',e:'#3a8aa8'}];
var ITEMS=[{n:'Rock',s:0,c:'#8a8f98'},{n:'Juice',s:1,c:'#f08a2a'},{n:'Steam',s:2,c:'#dff3fb'},{n:'Wood',s:0,c:'#a56a35'},{n:'Milk',s:1,c:'#f4f8fc'},{n:'Air in a balloon',s:2,c:'#ff6b6b'}];
var MYST=[
 {n:'Honey',s:1,why:['Honey pours, so it is not a solid','Honey pours and takes the shape of its jar, so it is a liquid','Honey does not float away, so it is not a gas']},
 {n:'Air in a pump',s:2,why:['Air fills the pump and has no shape of its own, so not a solid','Air spreads to fill the whole pump, so not a liquid','Air spreads to fill the whole pump, so it is a gas']}
];
var STEPS=[
 {q:'Is ice still water?',b:'Ice, water and steam are the same stuff. Heat changes how the tiny bits move, and the stuff stays water.',ctl:'slider',label:'Heat'},
 {q:'Can you sort each thing into solid, liquid or gas?',b:'A solid keeps its shape, a liquid pours and takes the shape of its container, and a gas spreads out to fill the space.',ctl:'none',label:''},
 {q:'What changes when water is poured into a different jar?',b:'The shape of the water changes to fit each jar. The amount of water stays exactly the same.',ctl:'button',act:'Pour the water',label:'Pour the water'},
 {q:'Can you tell what the mystery stuff is?',b:'',ctl:'none',label:''}
];
var WIN='A solid keeps its shape, a liquid takes the shape of its container, and a gas spreads out to fill it. The same stuff can wear any of the three costumes.';
var N=STEPS.length,DUR=[0,0,5,0],NP=30;
var S={step:0,T:-1,heat:1,vis:[0,0,0],placed:[-1,-1,-1,-1,-1,-1],cur:0,wrong:-1,drag:null,msg:'',round:0,pick:-1,fill:-1,ready:[],rev:false,done:false,clock:0,note:''};
var ORDER=[1,0,5,3,4,2];
function clamp(v,a,b){return v<a?a:v>b?b:v}
function ease(t){t=clamp(t,0,1);return t*t*(3-2*t)}
function lerp(a,b,t){return a+(b-a)*t}
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
var r1=rng(11),PT=[];for(var i=0;i<NP;i++)PT.push({lx:r1(),ly:r1(),gx:r1(),gy:r1(),ph:r1()*6.3,sp:.8+r1()*1.4});
var progress=$('progress'),callout=$('callout'),ctl=$('ctl'),ctlLab=$('ctlLab'),btnNext=$('btnNext'),btnBack=$('btnBack'),btnAct=$('btnAct'),actions=$('actions'),finale=$('finale'),labelsEl=$('labels'),stage=$('stage');
for(i=0;i<N;i++)progress.appendChild(document.createElement('i'));
var rd=document.createElement('div');rd.className='lab';labelsEl.appendChild(rd);
Kit.audio.init();
var dlg=Kit.dialog();
var mark=function(){};
var svg=document.createElementNS(NS,'svg');svg.setAttribute('role','img');stage.appendChild(svg);
function el(n,a,p){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);(p||svg).appendChild(e);return e}
function A(e,a){for(var k in a)e.setAttribute(k,typeof a[k]==='number'?+a[k].toFixed(2):a[k]);if(a.fill&&e.getAttribute('class')==='tx'){e.style.fill=a.fill;e.style.stroke='none'}}
var bg=el('rect',{rx:16,fill:'#16505f'});
var box=el('rect',{rx:10,fill:'none','stroke-width':3,stroke:'#9fd8e8'});
var parts=[];for(i=0;i<NP;i++)parts.push(el('circle',{}));
var bands=[];for(i=0;i<3;i++){var g=el('g',{});bands.push({g:g,r:el('rect',{rx:12,'stroke-width':2.5},g),p:el('rect',{rx:8,fill:'#eaf6fb'},g),q:el('rect',{rx:8,fill:'#eaf6fb'},g),t:el('text',{class:'tx','text-anchor':'start'},g),l:el('text',{class:'tx','text-anchor':'end'},g),x:0,y:0,w:0,h:0})}
var chip=el('g',{});var chipR=el('rect',{rx:10,'stroke-width':2.5},chip),chipT=el('text',{class:'tx','text-anchor':'middle'},chip);
var jar=el('path',{fill:'none','stroke-width':3,stroke:'#9fd8e8','stroke-linejoin':'round'}),water=el('rect',{fill:'#5eb0e8',opacity:.9}),stream=el('rect',{fill:'#5eb0e8'});
var art=el('g',{});var artE=el('ellipse',{},art),artE2=el('ellipse',{},art),artD=el('circle',{},art);
var cards=[];for(i=0;i<3;i++){var cg=el('g',{});cards.push({g:cg,r:el('rect',{rx:12,'stroke-width':2.5},cg),t:el('text',{class:'tx','text-anchor':'middle'},cg)})}
var FREE=null,HIT=[],CT={};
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
 var top=FREE.y+Math.min(62,FREE.h*.2),bh=(FREE.y+FREE.h-52-top)/3;
 CT={top:top,bh:bh,cx:FREE.x+FREE.w/2};
 bands.forEach(function(b,k){b.x=FREE.x+6;b.w=FREE.w-12;b.h=bh-4;b.y=top+k*bh});
 draw();mark();
}
function mixc(a,b,t){function h(c){return[parseInt(c.substr(1,2),16),parseInt(c.substr(3,2),16),parseInt(c.substr(5,2),16)]}var x=h(a),y=h(b);return'rgb('+Math.round(lerp(x[0],y[0],t))+','+Math.round(lerp(x[1],y[1],t))+','+Math.round(lerp(x[2],y[2],t))+')'}
function bandAt(x,y){for(var k=0;k<3;k++){var b=bands[k];if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)return k}return -1}
function hideAll(){bands.forEach(function(b){b.g.style.display='none'});parts.forEach(function(p){p.style.display='none'});box.style.display=jar.style.display=water.style.display=stream.style.display=art.style.display='none';chip.style.display='none';cards.forEach(function(c){c.g.style.display='none'})}
function heatName(h){return h<=3?'ice':h<=7?'liquid water':'steam'}
function drawChip(x,y,txt,tone){
 chip.style.display='';A(chipR,{x:x-48,y:y,width:96,height:44,fill:'#eaf6fb',stroke:tone||'#9fd8e8'});
 A(chipT,{x:x,y:y+27,fill:'#10243f','font-size':15,'font-weight':800});chipT.textContent=txt;
}
function draw(){
 if(!FREE)return;
 var st=S.step,T=S.T,ck=S.clock,lab='';HIT=[];hideAll();
 A(bg,{x:FREE.x,y:FREE.y,width:FREE.w,height:FREE.h,fill:'#16505f'});
 var cx=CT.cx;
 if(st===0){
  var bw=Math.min(FREE.w-30,260),bh=Math.min(FREE.h-70,190),bx=cx-bw/2,by=FREE.y+14;
  box.style.display='';A(box,{x:bx,y:by,width:bw,height:bh});
  var h=S.heat,a=clamp((h-3)/2,0,1),g=clamp((h-7)/2,0,1);
  var cols=6,rows=5,pr=Math.max(5,Math.min(bw,bh)*.045);
  PT.forEach(function(p,i){
   var c=i%cols,r=Math.floor(i/cols);
   var sx=bx+bw*.2+c*(bw*.6/(cols-1)),sy=by+bh-bh*.1-r*(bh*.5/(rows-1));
   var lx=bx+bw*.08+p.lx*bw*.84,ly=by+bh*.52+p.ly*bh*.42;
   var gx=bx+bw*.06+p.gx*bw*.88,gy=by+bh*.06+p.gy*bh*.88;
   var x=lerp(lerp(sx,lx,a),gx,g),y=lerp(lerp(sy,ly,a),gy,g);
   var amp=(.012+.04*a+.1*g)*Math.min(bw,bh),sp=RM?0:(1+3*a+6*g);
   x+=Math.cos(ck*sp*p.sp+p.ph)*amp;y+=Math.sin(ck*sp*p.sp*1.1+p.ph*1.7)*amp;
   x=clamp(x,bx+pr+2,bx+bw-pr-2);y=clamp(y,by+pr+2,by+bh-pr-2);
   var d=parts[i];d.style.display='';A(d,{cx:x,cy:y,r:pr,fill:a<=0?'#bfe9ff':g>0?mixc('#5eb0e8','#e8f6ff',g):mixc('#bfe9ff','#5eb0e8',a),stroke:'#eaf6fb','stroke-width':1.5,opacity:lerp(1,.8,g)});
  });
  var hn=h<=3?0:h<=7?1:2;
  ctlLab.textContent='Heat '+h;
  lab='Heat '+h+': '+heatName(h);
 }else if(st===1){
  bands.forEach(function(b,k){b.g.style.display='';A(b.r,{x:b.x,y:b.y,width:b.w,height:b.h,fill:STATES[k].a,stroke:STATES[k].e});A(b.t,{x:b.x+12,y:b.y+b.h/2+5,fill:'#10243f'});b.t.style.stroke='none';b.t.textContent=STATES[k].n;A(b.p,{x:b.x+6,y:b.y+b.h/2-Math.min(24,b.h-2)/2,width:b.t.getComputedTextLength()+12,height:Math.min(24,b.h-2)});
   var names=[];S.placed.forEach(function(p,i){if(p===k)names.push(ITEMS[i].n.replace('Air in a balloon','Balloon air'))});
   A(b.l,{x:b.x+b.w-10,y:b.y+b.h/2+5,fill:'#10243f'});b.l.style.stroke='none';b.l.textContent=(names.length&&!(S.wrong===k&&curItem()>=0))?names.length+' of 2':'';if(b.l.textContent){var lw=b.l.getComputedTextLength();b.q.style.display='';A(b.q,{x:b.x+b.w-10-lw-6,y:b.y+b.h/2-Math.min(24,b.h-2)/2,width:lw+12,height:Math.min(24,b.h-2)})}else b.q.style.display='none'});
  var a2=S.cur<6?ORDER[S.cur]:-1;
  if(a2>=0){
   var pos,tone='#9fd8e8',nm=ITEMS[a2].n;
   var tr={x:cx,y:FREE.y+(CT.top-FREE.y-44)/2};
   if(S.drag)pos={x:S.drag.x-48,y:S.drag.y-22};
   else if(S.wrong>=0){var wb=bands[S.wrong];pos={x:wb.x+wb.w-102,y:wb.y+wb.h/2-22+(RM?0:Math.sin(ck*14)*3)};tone='#ffb347'}
   else pos={x:tr.x-48,y:tr.y};
   drawChip(pos.x+48,pos.y,nm.length>9?'Balloon air':nm,tone);
  }
  var n=S.placed.filter(function(v){return v>=0}).length;
  lab=S.msg||('Sorted: '+n+' of 6');
 }else if(st===2){
  var ws=[.45,.9,.65],ph=T<0?0:Math.min(2,Math.floor(T/1.6)),t2=T<0?0:T-ph*1.6;
  var jh=Math.min(FREE.h-100,150),jy=FREE.y+20,jwBase=Math.min(FREE.w*.5,150);
  var jw=jwBase*ws[ph],jx=cx-jw/2;
  var area=jwBase*.45*jh*.7,wh=Math.min(jh-10,area/jw),fillp=T<0?0:ease(t2/1.1);
  jar.style.display='';A(jar,{d:'M'+jx+' '+jy+' L'+jx+' '+(jy+jh)+' Q'+jx+' '+(jy+jh+8)+' '+(jx+10)+' '+(jy+jh+8)+' L'+(jx+jw-10)+' '+(jy+jh+8)+' Q'+(jx+jw)+' '+(jy+jh+8)+' '+(jx+jw)+' '+(jy+jh)+' L'+(jx+jw)+' '+jy});
  water.style.display='';var hh=wh*fillp;A(water,{x:jx+2,y:jy+jh-hh,width:jw-4,height:Math.max(0,hh)});
  if(T>=0&&T<ph*1.6+1.1&&fillp<1){stream.style.display='';A(stream,{x:cx-3,y:FREE.y+4,width:6,height:jy+jh-hh-FREE.y-4})}
  lab=T<0?'Jar: tall, water: 1 cup':ph===0?'Jar: narrow, water: 1 cup':ph===1?'Jar: wide, water: 1 cup':'Jar: medium, water: 1 cup';
  if(T>=DUR[2])lab='Same 1 cup in every jar';
 }else{
  var M=MYST[S.round];
  art.style.display='';
  var ay=FREE.y+Math.min(44,CT.top-FREE.y-10);
  if(S.round===0){A(artE,{cx:cx,cy:ay+18,rx:34,ry:14,fill:'#e8a317'});A(artE2,{cx:cx-14,cy:ay+10,rx:12,ry:6,fill:'#f7c948',opacity:.8});A(artD,{cx:cx+10,cy:ay-6,r:6,fill:'#e8a317'})}
  else{A(artE,{cx:cx,cy:ay+10,rx:22,ry:26,fill:'#ff6b6b'});A(artE2,{cx:cx-8,cy:ay,rx:6,ry:9,fill:'#ffb3b3',opacity:.8});A(artD,{cx:cx,cy:ay+40,r:3,fill:'#eaf6fb'})}
  var cw=Math.min(76,(FREE.w-24)/3),ch=48,y0=FREE.y+FREE.h-52-ch-4;
  cards.forEach(function(c,i){c.g.style.display='';var x=FREE.x+(FREE.w-(3*cw+16))/2+i*(cw+8);
   var on=S.fill===i,bad=S.pick===i;
   A(c.r,{x:x,y:y0,width:cw,height:ch,fill:on?'#d8f5e0':'#eaf6fb',stroke:on?'#2f9e6e':bad?'#ffb347':'#9fd8e8','stroke-width':on||bad?4:2.5});
   A(c.t,{x:x+cw/2,y:y0+ch/2+5,fill:'#10243f','font-size':15,'font-weight':800});c.t.textContent=STATES[i].n;
   HIT.push({i:i,n:STATES[i].n,x:x,y:y0,w:cw,h:ch})});
  lab=S.fill>=0?M.why[S.fill]:S.pick>=0?M.why[S.pick]:'Mystery: '+M.n;
  if(S.fill>=0&&S.round>=MYST.length-1&&S.done)lab=M.why[S.fill];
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
function curItem(){return S.cur<6?ORDER[S.cur]:-1}
function drop(b){
 var a=curItem();if(a<0||b<0)return;
 if(ITEMS[a].s===b){S.placed[a]=b;S.cur++;S.wrong=-1;S.msg=ITEMS[a].n.replace('Air in a balloon','Balloon air')+' in '+STATES[b].n+': fits';Kit.audio.play('plant',.5);if(S.cur>=6){S.ready[1]=true;Kit.audio.play('hear',.5)}}
 else{S.wrong=b;S.msg=ITEMS[a].n.replace('Air in a balloon','Balloon air')+' in '+STATES[b].n+': wobbles';Kit.audio.play('plant',.15)}
 changed();
}
function chipPos(){
 var a=curItem();if(a<0)return null;
 if(S.wrong>=0){var wb=bands[S.wrong];return{x:wb.x+wb.w-54,y:wb.y+wb.h/2}}
 return{x:CT.cx,y:FREE.y+(CT.top-FREE.y-44)/2+22};
}
function guess(i){
 var M=MYST[S.round];
 if(i===M.s){S.fill=i;S.pick=-1;Kit.audio.play('plant',.5);
  if(S.round>=MYST.length-1){S.done=true;S.ready[3]=true;callout.textContent=WIN;Kit.audio.play('win',1);changed();return}
  changed();setTimeout(function(){if(S.step!==3||S.fill<0||S.done)return;S.round++;S.fill=-1;S.pick=-1;changed()},RM?0:1600);return}
 S.pick=i;Kit.audio.play('plant',.15);changed();
}
stage.addEventListener('pointerdown',function(e){
 if(S.done)return;
 if(S.step===1){
  if(curItem()<0)return;e.preventDefault();var cp=chipPos();
  if(Math.hypot(e.clientX-cp.x,e.clientY-cp.y)<52){S.drag={x:e.clientX,y:e.clientY};try{stage.setPointerCapture(e.pointerId)}catch(x){}S.msg='';changed();return}
  var b=bandAt(e.clientX,e.clientY);if(b>=0)drop(b);return;
 }
 if(S.step===3){
  e.preventDefault();if(S.fill>=0)return;
  for(var k=0;k<HIT.length;k++){var h=HIT[k];if(e.clientX>=h.x&&e.clientX<=h.x+h.w&&e.clientY>=h.y&&e.clientY<=h.y+h.h){guess(h.i);return}}
 }
});
/* keyboard: one tab stop, arrows move a ring over the bands (step 2) or the cards (step 4), Enter or Space does what a tap does */
function targets(){
 if(S.done)return[];
 if(S.step===1&&curItem()>=0){var nm=ITEMS[curItem()].n.replace('Air in a balloon','Balloon air');return bands.map(function(b,k){return{n:'Place '+nm+' in '+STATES[k].n,x:b.x,y:b.y,w:b.w,h:b.h,act:function(){drop(k)}}})}
 if(S.step===3&&S.fill<0)return HIT.map(function(h){return{n:h.n,x:h.x,y:h.y,w:h.w,h:h.h,act:function(){guess(h.i)}}});
 return[];
}
var KF=-1,kring=document.createElementNS(NS,'g'),kst=document.createElement('div');
stage.setAttribute('tabindex','-1');stage.setAttribute('role','group');
kst.setAttribute('aria-live','polite');kst.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';stage.appendChild(kst);
['#10243f:7','#ffffff:3.5'].forEach(function(v){var r=document.createElementNS(NS,'rect');var a=v.split(':');r.setAttribute('fill','none');r.setAttribute('stroke',a[0]);r.setAttribute('stroke-width',a[1]);r.setAttribute('rx','8');kring.appendChild(r)});
kring.style.display='none';kring.setAttribute('pointer-events','none');svg.appendChild(kring);
function say(t){kst.textContent='';setTimeout(function(){kst.textContent=t},30)}
function paintFocus(){
 var T=targets(),can=T.length>0;stage.setAttribute('tabindex',can?'0':'-1');
 if(!(document.activeElement===stage&&can)){kring.style.display='none';return}
 if(KF<0)KF=0;if(KF>=T.length)KF=T.length-1;
 var h=T[KF];
 for(var k=0;k<kring.childNodes.length;k++){var r=kring.childNodes[k];r.setAttribute('x',h.x-5);r.setAttribute('y',h.y-5);r.setAttribute('width',h.w+10);r.setAttribute('height',h.h+10)}
 kring.style.display='';svg.appendChild(kring);
}
var _draw=draw;draw=function(){_draw();paintFocus()};
stage.addEventListener('focus',function(){KF=0;paintFocus();var T=targets();if(T.length)say('Choice 1 of '+T.length+': '+T[0].n)});
stage.addEventListener('blur',function(){paintFocus()});
stage.addEventListener('keydown',function(e){
 var k=e.key,T=targets(),L=T.length;
 if(k==='ArrowLeft'||k==='ArrowRight'||k==='ArrowUp'||k==='ArrowDown'){
  e.preventDefault();e.stopPropagation();if(!L)return;
  KF=(KF+(k==='ArrowLeft'||k==='ArrowUp'?-1:1)+L)%L;paintFocus();say('Choice '+(KF+1)+' of '+L+': '+T[KF].n);return}
 if(k==='Enter'||k===' '){
  e.preventDefault();e.stopPropagation();if(!L)return;
  T[Math.min(KF,L-1)].act();paintFocus();
  setTimeout(function(){say(svg.getAttribute('aria-label')||'')},60)}
});
stage.addEventListener('pointermove',function(e){if(!S.drag)return;S.drag.x=e.clientX;S.drag.y=e.clientY;changed()});
stage.addEventListener('pointerup',function(e){if(!S.drag)return;S.drag=null;var b=bandAt(e.clientX,e.clientY);if(b>=0)drop(b);else changed()});
stage.addEventListener('pointercancel',function(){S.drag=null;changed()});
function actLabel(){
 var st=S.step,t=STEPS[st].act||'';
 if(DUR[st]&&S.T>=DUR[st])t='Watch again';
 btnAct.textContent=t;btnAct.setAttribute('aria-label',t||'Action');
}
function enter(n,instant){
 S.step=n;S.rev=false;S.done=false;S.T=(DUR[n]&&S.ready[n])?DUR[n]:-1;S.msg='';S.drag=null;S.wrong=-1;S.round=0;S.pick=-1;S.fill=-1;
 if(n===0){S.heat=1;S.vis=[0,0,0];ctl.value=1}
 if(n===1){S.placed=[-1,-1,-1,-1,-1,-1];S.cur=0;S.ready[1]=false}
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
 S.heat=+ctl.value;ctl.classList.remove('cue');
 S.vis[S.heat<=3?0:S.heat<=7?1:2]=1;
 if(!S.ready[0]&&S.vis[0]&&S.vis[1]&&S.vis[2]){S.ready[0]=true;Kit.audio.play('hear',.4)}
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
if(TEST){window.TG={S:S,enter:enter,layout:layout,HIT:function(){return HIT},bands:bands,chipPos:chipPos,tick:function(n,dt){for(var i=0;i<n;i++)tick(dt,function(){},function(){return true})}}}
})();
