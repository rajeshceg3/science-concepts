(function(){
'use strict';
var $=Kit.$;
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var TEST=/[?&]test/.test(location.search);
var NS='http://www.w3.org/2000/svg';

var STEPS=[
 {q:'How does a seed travel?',b:'A dandelion seed hangs under a tiny parachute of fluff, so even a light wind can carry it far from the plant that made it.',ctl:'slider',label:'Wind'},
 {q:'What if a seed has no fluff?',b:'Burrs have tiny hooks. They catch on fur and ride along until they fall off, far from where they started.',ctl:'button',act:'Brush past',label:'Brush past'},
 {q:'What happens to a seed inside a berry?',b:'A bird eats the sweet berry and flies off. The seed passes through the bird and lands far away, ready to grow.',ctl:'button',act:'Eat the berry',label:'Eat the berry'},
 {q:'Can a plant throw its own seeds?',b:'As a pod dries it twists tighter, until it snaps open and flings the seeds out.',ctl:'button',act:'Pop the pod',label:'Pop the pod'},
 {q:'Can you match each seed to its ride?',b:'',ctl:'none',label:''}
];
var WIN='Dandelion seeds ride the wind, burrs ride fur, and berry seeds ride inside a bird. A seed that lands far from its plant has more room to grow.';
var N=STEPS.length;
var DUR=[0,5,5.6,2.4];
var S={step:0,wind:0,T:-1,done0:false,seeds:[],ready:[],rev:false,done:false,clock:0,sel:-1,match:[-1,-1,-1],lastV:0,note:''};
function clamp(v,a,b){return v<a?a:v>b?b:v}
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
var grad=el('linearGradient',{id:'skyg',x1:0,y1:0,x2:0,y2:1},defs);
var st1=el('stop',{offset:'0'},grad),st2=el('stop',{offset:'1'},grad);
var sky=el('rect',{x:0,y:0,fill:'url(#skyg)'});
var orb=el('circle',{});
var clouds=[el('ellipse',{fill:'#fff',opacity:.8}),el('ellipse',{fill:'#fff',opacity:.8})];
var ground=el('rect',{x:0}),gedge=el('line',{'stroke-width':3});
var tufts=[];for(i=0;i<8;i++)tufts.push(el('path',{fill:'none','stroke-width':2.5,'stroke-linecap':'round'}));
var sprouts=[];for(i=0;i<8;i++){var sp=el('g',{});el('line',{x1:0,y1:0,x2:0,y2:-9,stroke:'#3f9a3f','stroke-width':2.5,'stroke-linecap':'round'},sp);el('ellipse',{cx:-4,cy:-9,rx:4.5,ry:2.5,fill:'#58b94d'},sp);el('ellipse',{cx:4,cy:-11,rx:4.5,ry:2.5,fill:'#58b94d'},sp);sp.style.display='none';sprouts.push(sp)}
/* scene 1: dandelion */
var g1=el('g',{});
var dStem=el('line',{stroke:'#3f8f3a','stroke-width':4,'stroke-linecap':'round'},g1),dHead=el('circle',{fill:'#f4f1e6',opacity:.0},g1);
var dSeeds=[];for(i=0;i<12;i++){var q=el('g',{},g1);el('line',{x1:0,y1:0,x2:0,y2:-14,stroke:'#8a8f98','stroke-width':1.5},q);for(var k=-2;k<=2;k++)el('line',{x1:0,y1:-14,x2:k*4,y2:-23+Math.abs(k),stroke:'#fff','stroke-width':1.4},q);el('circle',{cx:0,cy:-1,r:2,fill:'#6b4a2b'},q);dSeeds.push(q)}
var dCore=el('circle',{fill:'#c9b48a'},g1);
var windL=[];for(i=0;i<4;i++)windL.push(el('line',{stroke:'#fff','stroke-width':3,'stroke-linecap':'round','stroke-dasharray':'28 40'},g1));
/* scene 2: burr and fox */
var g2=el('g',{});
var bStem=el('line',{stroke:'#4a8a3a','stroke-width':4,'stroke-linecap':'round'},g2);
function burr(p){var b=el('g',{},p);for(var a=0;a<10;a++)el('line',{x1:0,y1:0,x2:Math.cos(a*.628)*11,y2:Math.sin(a*.628)*11,stroke:'#6b4421','stroke-width':2,'stroke-linecap':'round'},b);el('circle',{r:7,fill:'#8a5a2b'},b);return b}
var bPlant=[burr(g2),burr(g2)],bRide=burr(g2);
var fox=el('g',{},g2),foxLegs=[];
for(i=0;i<4;i++)foxLegs.push(el('line',{x1:0,y1:0,x2:0,y2:0,stroke:'#8f4a18','stroke-width':6,'stroke-linecap':'round'},fox));
el('ellipse',{cx:0,cy:0,rx:36,ry:16,fill:'#e0842f'},fox);el('ellipse',{cx:-40,cy:-5,rx:18,ry:8,fill:'#e0842f',transform:'rotate(-20 -40 -5)'},fox);el('ellipse',{cx:-52,cy:-9,rx:7,ry:4,fill:'#fff',transform:'rotate(-20 -52 -9)'},fox);
el('circle',{cx:36,cy:-8,r:13,fill:'#e0842f'},fox);el('path',{d:'M30 -18 L33 -33 L40 -20 Z',fill:'#b8601c'},fox);el('path',{d:'M42 -8 L58 -2 L42 2 Z',fill:'#f6e3c8'},fox);el('circle',{cx:38,cy:-11,r:2,fill:'#222'},fox);el('circle',{cx:58,cy:-3,r:2.2,fill:'#222'},fox);
/* scene 3: berry bush and bird */
var g3=el('g',{});
var bush=el('ellipse',{fill:'#3f8f3a'},g3),bush2=el('ellipse',{fill:'#4fa347'},g3),bStem3=el('line',{stroke:'#6a4a2a','stroke-width':5},g3);
var berries=[];for(i=0;i<4;i++)berries.push(el('circle',{fill:'#d93a4a',stroke:'#a92735','stroke-width':1.5},g3));
var bird=el('g',{},g3);
var wing=el('path',{fill:'#2f78c8'},bird);
el('ellipse',{cx:0,cy:0,rx:18,ry:11,fill:'#3f8fe0'},bird);el('circle',{cx:16,cy:-6,r:8,fill:'#3f8fe0'},bird);el('path',{d:'M23 -7 L33 -4 L23 -2 Z',fill:'#ffb02e'},bird);el('circle',{cx:18,cy:-8,r:1.8,fill:'#111'},bird);el('path',{d:'M-16 -2 L-32 4 L-16 6 Z',fill:'#2f78c8'},bird);
var inSeed=el('circle',{r:4,fill:'#6b4a2b'},g3),dropSeed=el('circle',{r:4,fill:'#6b4a2b'},g3);
/* scene 4: pod */
var g4=el('g',{});
var pStem=el('line',{stroke:'#4a8a3a','stroke-width':4,'stroke-linecap':'round'},g4);
var podA=el('path',{fill:'#8aa238',stroke:'#5f7424','stroke-width':2},g4),podB=el('path',{fill:'#8aa238',stroke:'#5f7424','stroke-width':2},g4);
var flung=[];for(i=0;i<6;i++)flung.push(el('circle',{r:4.5,fill:'#6b4a2b'},g4));
/* scene 5: matching cards */
var g5=el('g',{}),cards=[],links=[];
var SEEDN=['Dandelion','Burr','Berry'],RIDEN=['Bird','Wind','Fur'],CORRECT=[1,2,0];
function card(i,kind){
 var g=el('g',{style:'cursor:pointer'},g5),r=el('rect',{rx:14,'stroke-width':2.5},g);
 var name=kind==='seed'?SEEDN[i]:RIDEN[i];
 var ic=el('g',{},g);
 if(kind==='seed'){
  if(i===0){el('line',{x1:0,y1:8,x2:0,y2:-4,stroke:'#8a8f98','stroke-width':2},ic);for(var k=-2;k<=2;k++)el('line',{x1:0,y1:-4,x2:k*4.5,y2:-15+Math.abs(k),stroke:'#fff','stroke-width':2},ic);el('circle',{cx:0,cy:9,r:2.5,fill:'#6b4a2b'},ic)}
  else if(i===1){for(var a=0;a<10;a++)el('line',{x1:0,y1:0,x2:Math.cos(a*.628)*12,y2:Math.sin(a*.628)*12,stroke:'#6b4421','stroke-width':2,'stroke-linecap':'round'},ic);el('circle',{r:7,fill:'#8a5a2b'},ic)}
  else{el('circle',{cx:0,cy:1,r:9,fill:'#d93a4a',stroke:'#a92735','stroke-width':1.5},ic);el('path',{d:'M0 -8 Q6 -16 12 -12 Q6 -8 0 -8Z',fill:'#4fa347'},ic)}
 }else{
  if(i===0){el('ellipse',{cx:0,cy:0,rx:10,ry:6,fill:'#3f8fe0'},ic);el('circle',{cx:9,cy:-4,r:5,fill:'#3f8fe0'},ic);el('path',{d:'M13 -5 L19 -3 L13 -1Z',fill:'#ffb02e'},ic);el('path',{d:'M-2 -2 Q-8 -14 4 -12Z',fill:'#2f78c8'},ic)}
  else if(i===1){for(var j=0;j<3;j++)el('path',{d:'M-14 '+(j*6-6)+' Q-4 '+(j*6-12)+' 4 '+(j*6-6)+' T 16 '+(j*6-6),fill:'none',stroke:'currentColor','stroke-width':2.5,'stroke-linecap':'round'},ic)}
  else{el('ellipse',{cx:0,cy:2,rx:12,ry:8,fill:'#e0842f'},ic);el('circle',{cx:10,cy:-4,r:6,fill:'#e0842f'},ic);el('path',{d:'M6 -9 L8 -16 L12 -10Z',fill:'#b8601c'},ic);el('path',{d:'M14 -4 L21 -1 L14 1Z',fill:'#f6e3c8'},ic)}
 }
 var t=el('text',{class:'tx','text-anchor':'middle'},g);t.textContent=name;
 var o={g:g,r:r,ic:ic,t:t,kind:kind,i:i,x:0,y:0,w:0,h:0};
 g.addEventListener('pointerdown',function(e){e.preventDefault();pick(o)});
 return o;
}
for(i=0;i<3;i++)cards.push(card(i,'seed'));
for(i=0;i<3;i++)cards.push(card(i,'ride'));
for(i=0;i<3;i++)links.push(el('line',{stroke:'#2f9a4a','stroke-width':4,'stroke-linecap':'round'},g5));

var FREE=null,GY=0,U=1,PX=0;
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
 U=clamp(Math.min(FREE.w/250,(GY-FREE.y)/165),.6,2.6);
 PX=FREE.x+FREE.w*.18;
 A(ground,{y:GY,width:FREE.W,height:FREE.H-GY+4});A(gedge,{x1:0,x2:FREE.W,y1:GY,y2:GY});
 tufts.forEach(function(t,i){var x=FREE.x+((i*61)%97)/97*FREE.w+6;A(t,{d:'M'+x+' '+(GY+9)+' l-3 -9 M'+x+' '+(GY+9)+' l0 -11 M'+x+' '+(GY+9)+' l4 -8'})});
 A(clouds[0],{cx:FREE.x+FREE.w*.62,cy:FREE.y+(GY-FREE.y)*.2,rx:30*U,ry:10*U});A(clouds[1],{cx:FREE.x+FREE.w*.3,cy:FREE.y+(GY-FREE.y)*.12,rx:22*U,ry:8*U});
 A(orb,{cx:FREE.x+FREE.w*.86,cy:FREE.y+(GY-FREE.y)*.17,r:15*U+4});
 initSeeds();
 draw();mark();
}
function initSeeds(){
 var hx=PX,hy=GY-120*U;
 S.seeds=[];
 for(var i=0;i<12;i++){var a=-Math.PI+ (i+.5)/12*Math.PI*2;S.seeds.push({a:a,thr:6+i*5,on:false,x:hx,y:hy,ph:i*.9,landed:false,vy:0})}
}
function cols(){
 var dk=Kit.theme.get()==='dark';
 return dk?{a:'#12294d',b:'#24456f',g:'#2f6a35',e:'#245228',o:'#e8eef8'}:{a:'#7ec6f2',b:'#d4efff',g:'#5aa14a',e:'#3f8236',o:'#ffd84d'};
}
var DP=[[1,0],[1,1],[1,2]];
function mkSprout(i,x,show){var s=sprouts[i];if(show){s.setAttribute('transform','translate('+x.toFixed(1)+' '+(GY+2)+') scale('+U.toFixed(2)+')');s.style.display=''}else s.style.display='none'}
function draw(){
 if(!FREE)return;
 var st=S.step,c=cols();
 st1.style.stopColor=c.a;st2.style.stopColor=c.b;ground.setAttribute('fill',c.g);gedge.setAttribute('stroke',c.e);orb.setAttribute('fill',c.o);
 tufts.forEach(function(t){t.setAttribute('stroke',c.e)});
 clouds.forEach(function(e){e.style.display=Kit.theme.get()==='dark'?'none':''});
 [g1,g2,g3,g4,g5].forEach(function(g,i){g.style.display=st===i?'':'none'});
 for(var i=0;i<8;i++)mkSprout(i,0,false);
 var lab='';
 if(st===0)lab=draw1();
 else if(st===1)lab=draw2();
 else if(st===2)lab=draw3();
 else if(st===3)lab=draw4();
 else lab=draw5();
 S.note=lab;label();
 svg.setAttribute('aria-label',lab||STEPS[st].q);
}
function draw1(){
 var hx=PX,hy=GY-120*U,w=S.wind/100,fly=0;
 A(dStem,{x1:hx,y1:GY,x2:hx,y2:hy});A(dCore,{cx:hx,cy:hy,r:Math.max(7,5*U)});
 var left=S.seeds.filter(function(s){return !s.on}).length;A(dHead,{cx:hx,cy:hy,r:Math.max(16,14*U)});dHead.setAttribute('opacity',(.3+.5*left/12).toFixed(2));
 S.seeds.forEach(function(s,i){
  var g=dSeeds[i],sc=Math.max(U*.9,1.15);
  if(!s.on){var ca=Math.cos(s.a),sa=Math.sin(s.a);g.setAttribute('transform','translate('+(hx+ca*8*U).toFixed(1)+' '+(hy+sa*8*U).toFixed(1)+') rotate('+(s.a*180/Math.PI+90).toFixed(0)+') scale('+sc.toFixed(2)+')');g.style.display=''}
  else{fly++;g.style.display=s.x>FREE.x+FREE.w+30?'none':'';g.setAttribute('transform','translate('+s.x.toFixed(1)+' '+s.y.toFixed(1)+') rotate('+(s.landed?0:Math.sin(S.clock*2+s.ph)*14).toFixed(0)+') scale('+sc.toFixed(2)+')')}
 });
 windL.forEach(function(l,i){var y=GY-(40+i*34)*U,x=FREE.x+((S.clock*(60+w*260)*(1+i*.15))%(FREE.w+60))-30;A(l,{x1:x,x2:x+26*U,y1:y,y2:y+Math.sin(i)*4});l.style.opacity=(w>.03?.35+.5*w:0)});
 var landedN=S.seeds.filter(function(s){return s.on&&s.landed}).length;
 for(var k=0,n=0;k<S.seeds.length&&n<8;k++){var s=S.seeds[k];if(s.on&&s.landed&&s.x>PX+30*U&&s.x<FREE.x+FREE.w){mkSprout(n,s.x,true);n++}}
 return S.wind>0?'Wind '+Math.round(S.wind)+', seeds in the air: '+S.seeds.filter(function(s){return s.on&&!s.landed&&s.x<=FREE.x+FREE.w+30}).length:'';
}
function foxPos(t){var xs=FREE.x-80*U,xe=FREE.x+FREE.w+60*U;return xs+(xe-xs)*t}
function draw2(){
 var hx=PX,hy=GY-100*U,t=S.T<0?0:clamp(S.T/DUR[1],0,1);
 if(RM&&S.T>=0)t=1;
 A(bStem,{x1:hx,y1:GY,x2:hx,y2:hy});
 A(bPlant[0].querySelector('circle'),{});
 bPlant[0].setAttribute('transform','translate('+(hx-14*U)+' '+(hy+14*U)+') scale('+(U*.9).toFixed(2)+')');
 bPlant[1].setAttribute('transform','translate('+(hx+14*U)+' '+(hy+34*U)+') scale('+(U*.9).toFixed(2)+')');
 var fx=foxPos(S.T<0?0:t),fy=GY-34*U,att=hx+20*U,dropAt=.78;
 var xs=FREE.x-80*U,xe=FREE.x+FREE.w+60*U,tAtt=(att-xs)/(xe-xs),tDrop=(FREE.x+FREE.w*.72-xs)/(xe-xs);
 var hooked=S.T>=0&&t>=tAtt&&t<tDrop,dropped=S.T>=0&&t>=tDrop;
 fox.setAttribute('transform','translate('+fx.toFixed(1)+' '+fy.toFixed(1)+') scale('+(U*.8).toFixed(2)+')');
 fox.style.display=(S.T<0||(RM&&dropped))?'none':'';
 var run=S.T>=0&&t<1?S.T:0;
 foxLegs.forEach(function(l,i){var ph=run*9+(i%2)*Math.PI+(i>1?.8:0),sw=Math.sin(ph)*8;A(l,{x1:(i<2?-22:22),y1:8,x2:(i<2?-22:22)+sw,y2:34})});
 /* the riding burr */
 var rx,ry;
 if(!hooked&&!dropped){bRide.setAttribute('transform','translate('+(hx+14*U)+' '+(hy+14*U)+') scale('+(U*.9).toFixed(2)+')')}
 else if(hooked){rx=fx+(-8)*U;ry=fy-8*U;bRide.setAttribute('transform','translate('+rx.toFixed(1)+' '+ry.toFixed(1)+') scale('+(U*.9).toFixed(2)+')')}
 else{var dx=FREE.x+FREE.w*.72;rx=dx;var fall=clamp((t-tDrop)/.06,0,1);ry=(fy-8*U)+(GY-6-(fy-8*U))*fall*fall;bRide.setAttribute('transform','translate('+rx.toFixed(1)+' '+ry.toFixed(1)+') scale('+(U*.9).toFixed(2)+')');if(fall>=1)mkSprout(0,dx+14*U,true)}
 if(!hooked&&!dropped){}
 return hooked?'Burr hooked on':dropped?'Burr dropped, far from the plant':'';
}
function draw3(){
 var hx=PX,hy=GY-70*U,t=S.T<0?-1:S.T,bx=hx,by=hy;
 A(bStem3,{x1:hx,y1:GY,x2:hx,y2:hy+10*U});
 A(bush,{cx:hx,cy:hy,rx:46*U,ry:34*U});A(bush2,{cx:hx+16*U,cy:hy-10*U,rx:30*U,ry:22*U});
 var bp=[[-22,-8],[-6,-20],[12,2],[26,-16]];
 var eaten=t>=1.5;
 berries.forEach(function(b,i){A(b,{cx:hx+bp[i][0]*U,cy:hy+bp[i][1]*U,r:6.5*U});b.style.display=(i===1&&eaten)?'none':''});
 var px=FREE.x+FREE.w*.72,tx=hx+bp[1][0]*U+4*U,ty=hy+bp[1][1]*U-12*U;
 var x,y,rot=0,flap=0;
 var hover={x:FREE.x+FREE.w*.5,y:GY-150*U};
 if(t<0){x=hover.x;y=hover.y;flap=Math.sin(S.clock*3)*.3}
 else if(t<1.3){var k=t/1.3,e=1-(1-k)*(1-k);x=hover.x+(tx+10*U-hover.x)*e;y=hover.y+(ty-hover.y)*e+Math.sin(k*Math.PI)*-14*U;flap=Math.sin(t*22)}
 else if(t<1.7){x=tx+10*U;y=ty;flap=0}
 else if(t<3.3){var k2=(t-1.7)/1.6,e2=k2*k2*(3-2*k2);x=tx+10*U+(px-(tx+10*U))*e2;y=ty+(GY-130*U-ty)*e2+Math.sin(k2*Math.PI)*-10*U;flap=Math.sin(t*22)}
 else{var k3=(t-3.3)/1.5,e3=k3*k3;x=px+e3*(FREE.w*.45);y=GY-130*U-e3*60*U;flap=Math.sin(t*22)}
 var bs=U*.85,dir=1;
 bird.setAttribute('transform','translate('+x.toFixed(1)+' '+y.toFixed(1)+') scale('+bs.toFixed(2)+')');
 A(wing,{d:'M-4 -2 Q-2 '+(-24-flap*14).toFixed(1)+' 10 '+(-6-flap*10).toFixed(1)+' Q4 -2 -4 -2Z'});
 var fly=t>=3.3?FREE.x+FREE.w*.72:0;
 if(t>=1.5&&t<3.3){inSeed.style.display='';A(inSeed,{cx:x-2*U,cy:y+2*U,r:3.5*U});inSeed.setAttribute('opacity',.9)}
 else inSeed.style.display='none';
 dropSeed.style.display='none';
 var dp=3.3,sx=px;
 if(t>=3.2){var kd=clamp((t-3.3)/.7,0,1);dropSeed.style.display='';var y0=GY-130*U+8*U;A(dropSeed,{cx:sx-4*U,cy:y0+(GY-5-y0)*kd*kd,r:4*U});if(kd>=1)mkSprout(0,sx-4*U,true)}
 return t<0?'':t<1.5?'Bird eating a berry':t<3.2?'Seed riding inside the bird':t<4.0?'Seed dropped, far from the plant':'Seed sprouting, far from the plant';
}
function draw4(){
 var hx=PX,hy=GY-110*U,t=S.T<0?-1:S.T,snap=.9;
 A(pStem,{x1:hx,y1:GY,x2:hx,y2:hy});
 var shake=t>=0&&t<snap?Math.sin(t*50)*(t/snap)*3*U:0;
 var open=t>=snap?clamp((t-snap)/.25,0,1):0;
 var cx=hx+shake,cy=hy;
 var L=36*U,W=13*U;
 var ang=open*38*Math.PI/180;
 function half(sgn){var P=L*1.7,r=sgn*ang;
  function rot(x,y){return [cx+x*Math.cos(r)-y*Math.sin(r),cy+x*Math.sin(r)+y*Math.cos(r)]}
  var b=rot(0,0),t=rot(0,-P),c=rot(sgn*W*1.5,-P*.5);
  return 'M'+b[0].toFixed(1)+' '+b[1].toFixed(1)+' Q'+c[0].toFixed(1)+' '+c[1].toFixed(1)+' '+t[0].toFixed(1)+' '+t[1].toFixed(1)+'Z'}
 A(podA,{d:half(-1)});A(podB,{d:half(1)});
 var landed=0,n=0;
 var vx=[60,110,160,210,260,310],vy=[-140,-190,-160,-220,-180,-150];
 flung.forEach(function(f,i){
  if(t<snap){f.style.display=t<0||t<snap?'':'none';A(f,{cx:cx+(i%2?1:-1)*(1+(i>>1))*2.2*U-(i>1?0:0),cy:cy-L*(.5+.25*(i>>1)),r:3.4*U});f.style.display=t>=0&&t<snap?'':'';if(t<0){f.style.display=''}return}
  var ts=t-snap,tt=RM?3:ts,g=330*U,x0=cx,y0=cy-L*.9,xx,yy;
  var fx=vx[i]*U*(FREE.w/380),fy=vy[i]*U;
  var tl=(-fy+Math.sqrt(fy*fy+2*g*(GY-5-y0)))/g;
  var tc=Math.min(tt,tl);xx=x0+fx*tc;yy=y0+fy*tc+.5*g*tc*tc;
  if(xx>FREE.x+FREE.w-6){xx=FREE.x+FREE.w-6}
  A(f,{cx:xx,cy:yy,r:4*U});f.style.display='';
  if(tt>=tl){landed++;if(n<6&&i<8){mkSprout(i,xx,true)}}
 });
 return t<0?'':t<snap?'Pod drying and twisting':landed>=6?'Seeds flung: 6, all far from the plant':'Seeds flung: 6';
}
var COL=false;
function layoutCards(){
 var cw=Math.min(112,(FREE.w-24)/3),ch=Math.min(66,(GY-FREE.y-40)/2.2),gap=(FREE.w-cw*3)/4;
 COL=cw<104;
 if(COL){cw=Math.min(130,(FREE.w-20)/2);ch=Math.min(66,(GY-FREE.y-8-2*6)/3);gap=(FREE.w-cw*2)/3}
 var topY=FREE.y+4,botY=GY-ch-2;
 cards.forEach(function(o,idx){
  var row=o.kind==='seed'?0:1,i=o.i;
  o.w=cw;o.h=ch;
  if(COL){o.x=FREE.x+gap+(cw+gap)*row;o.y=FREE.y+4+(ch+6)*i}
  else{o.x=FREE.x+gap+(cw+gap)*i;o.y=row?botY:topY}
  A(o.r,{x:o.x,y:o.y,width:cw,height:ch});
  o.ic.setAttribute('transform','translate('+(o.x+cw/2)+' '+(o.y+ch*.38)+') scale('+clamp(ch/66,.7,1.2).toFixed(2)+')');
  A(o.t,{x:o.x+cw/2,y:o.y+ch-9});
 });
}
function draw5(){
 layoutCards();
 var dk=Kit.theme.get()==='dark',ink=dk?'#e9f1fc':'#10243f',face=dk?'#16345a':'#f6fbff',edge=dk?'#7fa6d8':'#4f7fb0';
 var matched=S.match.filter(function(m){return m>=0}).length;
 cards.forEach(function(o){
  var m=o.kind==='seed'?S.match[o.i]>=0:S.match.indexOf(o.i)>=0;
  var sel=o.kind==='seed'&&S.sel===o.i;
  o.r.setAttribute('fill',m?(dk?'#245a3a':'#d6f4de'):face);
  o.r.setAttribute('stroke',sel?(dk?'#ffb454':'#b4421b'):m?'#2f9a4a':edge);
  o.r.setAttribute('stroke-width',sel?5:2.5);
  o.g.style.color=ink;
 });
 links.forEach(function(l,i){
  var r=S.match[i];
  if(r<0){l.style.display='none';return}
  l.style.display='';var a=cards[i],b=cards[3+r];
  if(COL)A(l,{x1:a.x+a.w,y1:a.y+a.h/2,x2:b.x,y2:b.y+b.h/2});else A(l,{x1:a.x+a.w/2,y1:a.y+a.h,x2:b.x+b.w/2,y2:b.y});
 });
 if(S.note&&/^Try/.test(S.note))return S.note;
 return matched?'Matched '+matched+' of 3':'';
}
function pick(o){
 if(S.step!==4||S.done)return;
 if(o.kind==='seed'){if(S.match[o.i]>=0)return;S.sel=o.i;S.try='';Kit.audio.play('plant',.4)}
 else{
  if(S.sel<0)return;
  if(S.match.indexOf(o.i)>=0)return;
  if(CORRECT[S.sel]===o.i){S.match[S.sel]=o.i;S.sel=-1;S.try='';Kit.audio.play('hear',.6);
   if(S.match.every(function(m){return m>=0})){S.done=true;S.ready[4]=true;Kit.audio.play('win',1);callout.textContent=WIN;sync()}}
  else{S.try='Try another ride'}
 }
 changed();
}
function label(){
 var txt=S.step===4&&S.try&&!S.done?S.try:S.note;
 if(txt!==rd.textContent)rd.textContent=txt;
 rd.classList.toggle('on',!!txt);
 rd.style.maxWidth=Math.max(120,FREE.x+FREE.w-16)+'px';
 var rw=rd.offsetWidth,lo=8,rx=Math.min(clamp(FREE.x+FREE.w/2,lo+rw/2,FREE.x+FREE.w-8-rw/2),FREE.x+FREE.w-8-rw/2);
 rd.style.transform='translate('+Math.round(rx)+'px,'+Math.round(FREE.y+FREE.h-4)+'px) translate(-50%,-100%)';
}

/* ---------- steps ---------- */
function ctlText(){if(S.step===0)ctlLab.textContent='Wind: '+Math.round(ctl.value)}
function setCtl(){if(S.step===0){ctl.min=0;ctl.max=100;ctl.step=1;ctl.value=0}S.lastV=+ctl.value}
function actLabel(){
 var st=S.step,t=STEPS[st].act||'';
 if(st>=1&&st<=3&&S.T>=DUR[st])t='Watch again';
 btnAct.textContent=t;btnAct.setAttribute('aria-label',t||'Action');
}
function enter(n,instant){
 S.step=n;S.rev=false;S.done=false;S.T=-1;S.wind=0;S.sel=-1;S.match=[-1,-1,-1];S.try='';S.note='';
 initSeeds&&FREE&&initSeeds();
 var d=STEPS[n];
 setCtl();actLabel();ctlText();
 btnAct.style.display=d.ctl==='button'?'':'none';
 ctl.style.display=ctlLab.style.display=d.ctl==='slider'?'':'none';
 ctl.setAttribute('aria-label',d.label||'Control');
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
ctl.addEventListener('input',function(){
 var v=+ctl.value;ctl.classList.remove('cue');
 if(S.step===0){
  S.wind=v;S.seeds.forEach(function(s){if(!s.on&&v>=s.thr){s.on=true;s.x=PX+Math.cos(s.a)*8*U;s.y=GY-120*U+Math.sin(s.a)*8*U;s.vy=0}});
  if(v>=70&&S.seeds.filter(function(s){return s.on}).length>=8)S.ready[0]=true;
  if(v>0)Kit.audio.play('plant',.2);
 }
 ctlText();changed();
});
btnAct.addEventListener('click',function(){
 var st=S.step;btnAct.classList.remove('cue');
 if(st>=1&&st<=3){
  if(S.T>=0&&S.T<DUR[st]&&!RM)return;
  S.T=RM?DUR[st]:0;Kit.audio.play('plant',.6);
  if(RM){S.ready[st]=true}
  actLabel();changed();
 }
});
function tick(dt,markDirty,take){
 S.clock+=dt;var st=S.step;
 if(st===0){
  var w=S.wind/100,moved=false;
  S.seeds.forEach(function(s){
   if(!s.on||s.landed)return;
   var vx=(10+w*190)*U,sink=(18+10*(1-w))*U;
   s.x+=vx*dt;s.y+=(-w*26*U+sink+Math.sin(S.clock*2+s.ph)*14*U)*dt*.5+0;
   if(s.y>GY-4){s.y=GY-4;s.landed=true}
   if(s.x>FREE.x+FREE.w+40)s.landed=true;
   moved=true;
  });
  if(moved||S.wind>0)markDirty();
 }
 if(st>=1&&st<=3&&S.T>=0&&S.T<DUR[st]){
  S.T+=dt;if(S.T>=DUR[st]){S.T=DUR[st];S.ready[st]=true;Kit.audio.play('hear',.4);actLabel()}
  markDirty();
 }
 if(st===2&&S.T<0)markDirty();
 if(st===1&&S.T<0&&false)markDirty();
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
if(TEST){window.TG={S:S,enter:enter,layout:layout,pick:pick,cards:cards,tick:function(n,dt){for(var i=0;i<n;i++)tick(dt,function(){},function(){return true})}}}
})();
