(function(){
'use strict';
var $=Kit.$;
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var TEST=/[?&]test/.test(location.search);
var NS='http://www.w3.org/2000/svg';
var TARGET=50,W0=10,FORE=42,UPPER=32;

var STEPS=[
 {q:'Can a short muscle lift a ball held far from the elbow?',b:'Yes. The forearm is a lever: the elbow is the pivot, the muscle pulls close to the pivot, and the ball sits far away.',ctl:'slider',label:'Muscle squeeze'},
 {q:'Does the ball feel heavier when it is held farther from the elbow?',b:'Farther out, the ball has a longer lever to turn the arm down, so the muscle must pull harder. Pull is weight \u00d7 ball distance \u00f7 muscle distance.',ctl:'slider',label:'Ball distance'},
 {q:'What if the muscle pulled on the bone farther from the elbow?',b:'A farther pull is a longer lever for the muscle, so the same ball needs a smaller pull.',ctl:'button',act:'Move the muscle',label:'Move the muscle'},
 {q:'Why does the body attach muscles so close to the joint?',b:'Close to the joint, a small squeeze swings the hand far and fast. The body trades strength for reach and speed.',ctl:'slider',label:'Muscle squeeze'},
 {q:'Can you hold the ball with a muscle pull of exactly 50?',b:'',ctl:'both',act:'Muscle at: 3',label:'Ball distance'}
];
var WIN='Many arms give a pull of 50: ball at 15 with muscle at 3, 20 and 4, 25 and 5, 30 and 6. Levers trade force for distance.';
var N=STEPS.length;
var S={step:0,th:0,thT:0,d:30,a:3,sh:0,ready:[],rev:false,done:false,tgtT:0,fbT:'',clock:0,win:0,moved:0,lastV:0};
function clamp(v,a,b){return v<a?a:v>b?b:v}
function pull(){return W0*S.d/S.a}

var progress=$('progress'),callout=$('callout'),ctl=$('ctl'),ctlLab=$('ctlLab'),btnNext=$('btnNext'),btnBack=$('btnBack'),btnAct=$('btnAct'),actions=$('actions'),finale=$('finale'),labelsEl=$('labels'),stage=$('stage');
for(var i=0;i<N;i++)progress.appendChild(document.createElement('i'));
var LAB={};var rd=document.createElement('div');rd.className='lab';labelsEl.appendChild(rd);LAB.read=rd;
Kit.audio.init();
var dlg=Kit.dialog();
var mark=function(){};

/* ---------- svg arm ---------- */
var svg=document.createElementNS(NS,'svg');svg.setAttribute('role','img');stage.appendChild(svg);
function el(n,a,p){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);(p||svg).appendChild(e);return e}
var gW=el('g',{});
var upE=el('line',{class:'bone','stroke-width':11},gW),upI=el('line',{class:'boneIn','stroke-width':8},gW);
var muscle=el('path',{fill:'var(--muscle)',stroke:'var(--muscleEdge)','stroke-width':1.2,'stroke-linejoin':'round'},gW);
var foE=el('line',{class:'bone','stroke-width':9},gW),foI=el('line',{class:'boneIn','stroke-width':6},gW);
var shoulder=el('circle',{r:6.5,fill:'var(--bone)',stroke:'var(--boneEdge)','stroke-width':1.6},gW);
var elbow=el('circle',{r:5.6,fill:'var(--bone)',stroke:'var(--boneEdge)','stroke-width':1.6},gW);
var attach=el('circle',{r:2.6,fill:'var(--muscleEdge)'},gW);
var ball=el('circle',{r:5.6,fill:'var(--ball)',stroke:'var(--boneEdge)','stroke-width':1},gW);
var gDim=el('g',{},gW);var dimA=el('line',{class:'dim',stroke:'var(--muscleEdge)'},gDim),dimD=el('line',{class:'dim',stroke:'var(--ball)'},gDim);
var gT=el('g',{});var tE=el('text',{class:'tx','text-anchor':'end'},gT),tM=el('text',{class:'tx'},gT),tB=el('text',{class:'tx','text-anchor':'middle'},gT),tA=el('text',{class:'tx','text-anchor':'middle'},gT),tD=el('text',{class:'tx','text-anchor':'middle'},gT);
tE.textContent='Elbow';tM.textContent='Muscle';tB.textContent='Ball';
var FREE=null,SC=2,CX=0,CY=0;
var BOX=[[-26,50,-40,44],[-26,50,-40,27],[-26,50,-40,27],[-26,50,-40,44],[-26,50,-40,27]];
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
 var aw=FREE.w,ah=FREE.h-38;
 var bb=BOX[S.step];SC=Math.min(aw/(bb[1]-bb[0]-6),ah/(bb[3]-bb[2]),9);
 var cx=FREE.x+aw/2-((bb[0]+bb[1])/2)*SC,cy=FREE.y+ah/2-((bb[2]+bb[3])/2)*SC;CX=cx;CY=cy;
 gW.setAttribute('transform','translate('+cx.toFixed(1)+' '+cy.toFixed(1)+') scale('+SC.toFixed(3)+')');
 draw();mark();
}
function draw(){
 if(!FREE)return;
 var t=S.th*Math.PI/180,dx=Math.sin(t),dy=Math.cos(t);
 var Ex=0,Ey=0,Sx=0,Sy=-UPPER;
 upE.setAttribute('x1',Sx);upE.setAttribute('y1',Sy);upE.setAttribute('x2',Ex);upE.setAttribute('y2',Ey);
 upI.setAttribute('x1',Sx);upI.setAttribute('y1',Sy);upI.setAttribute('x2',Ex);upI.setAttribute('y2',Ey);
 var Hx=dx*FORE,Hy=dy*FORE;
 foE.setAttribute('x2',Hx.toFixed(2));foE.setAttribute('y2',Hy.toFixed(2));foI.setAttribute('x2',Hx.toFixed(2));foI.setAttribute('y2',Hy.toFixed(2));
 foE.setAttribute('x1',0);foE.setAttribute('y1',0);foI.setAttribute('x1',0);foI.setAttribute('y1',0);
 shoulder.setAttribute('cx',Sx);shoulder.setAttribute('cy',Sy);
 var Ax=dx*S.a,Ay=dy*S.a,Ox=5,Oy=-24;
 attach.setAttribute('cx',Ax.toFixed(2));attach.setAttribute('cy',Ay.toFixed(2));
 var len=Math.hypot(Ax-Ox,Ay-Oy),nx=-(Ay-Oy)/len,ny=(Ax-Ox)/len;
 var rest=Math.hypot(Math.sin(0)*S.a-Ox,Math.cos(0)*S.a-Oy);
 var bulge=clamp((rest-len)/rest*40,0,14)+10;
 var mx=(Ox+Ax)/2+nx*bulge*.9,my=(Oy+Ay)/2+ny*bulge*.9;
 var m2x=(Ox+Ax)/2-nx*1.5,m2y=(Oy+Ay)/2-ny*1.5;
 muscle.setAttribute('d','M'+Ox+' '+Oy+' Q'+mx.toFixed(2)+' '+my.toFixed(2)+' '+Ax.toFixed(2)+' '+Ay.toFixed(2)+' Q'+m2x.toFixed(2)+' '+m2y.toFixed(2)+' '+Ox+' '+Oy+'Z');
 var bx=dx*S.d,by=dy*S.d;
 ball.setAttribute('cx',(bx).toFixed(2));ball.setAttribute('cy',(by+ (S.step===3?0:0)).toFixed(2));
 var nxd=-dy,nyd=dx,st2=S.step,showD=st2===1||st2===2||st2===4;
 gDim.style.display=showD?'':'none';
 if(showD){var o1=8,o2=17;dimA.setAttribute('x1',(nxd*o1).toFixed(2));dimA.setAttribute('y1',(nyd*o1).toFixed(2));dimA.setAttribute('x2',(dx*S.a+nxd*o1).toFixed(2));dimA.setAttribute('y2',(dy*S.a+nyd*o1).toFixed(2));dimD.setAttribute('x1',(nxd*o2).toFixed(2));dimD.setAttribute('y1',(nyd*o2).toFixed(2));dimD.setAttribute('x2',(dx*S.d+nxd*o2).toFixed(2));dimD.setAttribute('y2',(dy*S.d+nyd*o2).toFixed(2));
  var P=function(x,y){return [CX+x*SC,CY+y*SC]};
  var pa=P(dx*S.a/2+nxd*o1,dy*S.a/2+nyd*o1),pd=P(dx*S.d/2+nxd*o2,dy*S.d/2+nyd*o2);
  tA.textContent='Muscle '+S.a;tD.textContent='Ball '+S.d;tA.setAttribute('x',pa[0].toFixed(1));tA.setAttribute('y',(pa[1]+16).toFixed(1));tD.setAttribute('x',pd[0].toFixed(1));tD.setAttribute('y',(pd[1]+16).toFixed(1))}
 tA.style.display=tD.style.display=showD?'':'none';
 var PP=function(x,y){return [CX+x*SC,CY+y*SC]};
 var pe=PP(-8,3),pm=PP(Math.max(Ox,Ax)+9,Oy+4),pb=PP(bx-nxd*9,by-nyd*9);
 tE.setAttribute('x',pe[0].toFixed(1));tE.setAttribute('y',pe[1].toFixed(1));tM.setAttribute('x',pm[0].toFixed(1));tM.setAttribute('y',(pm[1]+5).toFixed(1));tB.setAttribute('x',pb[0].toFixed(1));tB.setAttribute('y',(pb[1]+5).toFixed(1));
 svg.setAttribute('aria-label','Arm with the forearm at '+Math.round(S.th)+' degrees, ball at '+S.d+', muscle at '+S.a);
 label();
}
function label(){
 var txt='',st=S.step;
 if(st===0)txt=S.th>5?'Squeeze '+Math.round(S.th/110*100):'';
 else if(st===3)txt='Hand moves '+Math.round(S.sh*S.d/S.a);
 else if(st===4){var pp=pull(),rr=Math.round(pp);txt=Math.abs(pp-TARGET)<=.5?'Pull 50. Exactly 50':rr<TARGET?'Pull '+rr+'. '+(TARGET-rr)+' short':'Pull '+rr+'. '+(rr-TARGET)+' over'}
 else txt='Muscle pull '+Math.round(pull());
 if(txt!==rd.textContent){rd.textContent=txt;if(!RM&&txt){rd.classList.remove('bump');void rd.offsetWidth;rd.classList.add('bump')}}
 rd.classList.toggle('on',!!txt);
 var rw=rd.offsetWidth,rx=clamp(FREE.x+FREE.w/2,(FREE.side&&innerHeight<=450?62:8)+rw/2,FREE.x+FREE.w-8-rw/2);
 rd.style.transform='translate('+Math.round(rx)+'px,'+Math.round(FREE.y+FREE.h-4)+'px) translate(-50%,-100%)';
}

/* ---------- steps ---------- */
function setCtl(){
 var st=S.step;
 if(st===0){ctl.min=0;ctl.max=100;ctl.value=Math.round(S.th/110*100)}
 else if(st===1||st===4){ctl.min=10;ctl.max=40;ctl.value=S.d}
 else if(st===3){ctl.min=0;ctl.max=100;ctl.value=Math.round(S.sh/4*100)}
 S.lastV=+ctl.value;
}
function ctlText(){
 var st=S.step;
 ctlLab.textContent=st===0?'Squeeze: '+Math.round(ctl.value):st===3?'Squeeze: '+Math.round(ctl.value):'Ball at: '+S.d;
}
function actLabel(){
 var st=S.step;
 if(st===4)btnAct.textContent='Muscle at: '+S.a;
 else btnAct.textContent=STEPS[st].act||'';
 btnAct.setAttribute('aria-label',st===4?'Muscle distance from the elbow, '+S.a+'. Tap to move it one step farther':(btnAct.textContent||'Action'));
}
function enter(n,instant){
 S.step=n;S.rev=false;S.fbT='';S.done=false;S.tgtT=0;S.moved=0;
 S.d=30;S.a=3;S.sh=0;S.thT=90;
 if(n===0){S.thT=0;S.th=0;S.d=30}
 if(n===1){S.d=20}
 if(n===2){S.d=30}
 if(n===3){S.thT=0;S.d=30;S.sh=0}
 if(n===4){S.d=10;S.a=3}
 if(instant||RM)S.th=S.thT;
 setCtl();
 var d=STEPS[n];
 actLabel();ctlText();
 btnAct.style.display=(d.ctl==='button'||d.ctl==='both')?'':'none';
 var hasS=d.ctl==='slider'||d.ctl==='both';
 ctl.style.display=hasS?'':'none';ctlLab.style.display=hasS?'':'none';
 $('ctlline').classList.toggle('both',d.ctl==='both');
 ctl.setAttribute('aria-label',d.label);
 ctl.classList.toggle('cue',hasS&&!RM);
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
 var st=S.step,v=+ctl.value;
 ctl.classList.remove('cue');
 S.moved+=Math.abs(v-S.lastV);S.lastV=v;
 if(st===0){S.thT=v/100*110;if(v>=70)S.ready[0]=true;Kit.audio.play('plant',.4)}
 if(st===1){S.d=v;if(S.moved>=15)S.ready[1]=true}
 if(st===3){S.sh=v/100*4;S.thT=(S.sh/S.a)*180/Math.PI;if(v>=75)S.ready[3]=true}
 if(st===4){S.d=v}
 if(RM)S.th=S.thT;
 ctlText();changed();
});
btnAct.addEventListener('click',function(){
 var st=S.step;btnAct.classList.remove('cue');
 if(st===2){if(S.a<6){S.a++;if(S.a>=5)S.ready[2]=true;Kit.audio.play('plant',.6);changed()}}
 else if(st===4){S.a=S.a>=6?3:S.a+1;actLabel();Kit.audio.play('plant',.6);changed()}
});

function finaleFeedback(dt){
 if(S.step!==4||S.done)return;
 var p=pull();
 S.tgtT=Math.abs(p-TARGET)<=.5?S.tgtT+dt:0;
 if(S.tgtT>=1.2){S.ready[4]=true;S.done=true;S.win=RM?0:1.6;Kit.audio.play('win',1);callout.textContent=WIN;sync();mark()}
}
function tick(dt,markDirty,take){
 S.clock+=dt;
 if(Math.abs(S.th-S.thT)>.05){S.th+=(S.thT-S.th)*(1-Math.exp(-dt*9));if(Math.abs(S.th-S.thT)<=.05)S.th=S.thT;markDirty()}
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
if(TEST){window.TG={S:S,enter:enter,layout:layout,pull:pull,tick:function(n,dt){for(var i=0;i<n;i++)tick(dt,function(){},function(){return true})}}}
})();
