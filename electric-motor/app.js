(function(){
'use strict';
var $=Kit.$,TEST=/[?&]test/.test(location.search),RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var SLOW=40;                 /* the picture runs 40 times slower than the real rpm */
var STEPS=[
 {q:'If a wire carries current inside a magnet\'s field, does anything push it?',b:'Invisible lines run from the red N magnet to the blue S magnet. With current flowing, the wire is pushed, and its two sides are pushed opposite ways.',h:'The current follows your finger or the slider.',ctl:'slider',label:'Current'},
 {q:'If both sides are pushed in opposite directions, what does the loop do?',b:'It twists, like a steering wheel with one hand pushing up and one pulling down.',h:'The current follows the slider.',ctl:'slider',label:'Current'},
 {q:'Why does the loop stop when it stands upright?',b:'Upright, the pushes point straight along the loop, so there is no twist left, like a door pushed straight at its hinge. The current has not run out, the push is still there.',h:'Nudging it past upright swings it back.',ctl:'button',act:'Nudge it',label:'Nudge'},
 {q:'How can the push keep going the same way?',b:'Swap the current every half turn, as the loop passes upright. Real motors do this with a commutator.',h:'The current turns around at each half turn.',ctl:'button',act:'Swap the current',label:'Swap the current at each half turn'},
 {q:'How do we make the push stronger?',b:'Each turn of wire gets its own push, so more turns add up. The rpm shown is the real one, and the picture is slowed 40 times.',h:'The turns follow your finger or the slider.',ctl:'slider',label:'Turns of wire'},
 {q:'What if we swap the battery ends?',b:'The current runs the other way, so every push points the other way. The motor slows down, stops and spins the other way.',h:'The battery flips when you tap.',ctl:'button',act:'Flip the battery',label:'Flip battery'},
 {q:'Can you make it spin clockwise at about 1200 rpm?',b:'The battery sets the direction and the voltage sets the push. The rpm reading shows how close it is.',h:'Voltage follows the slider, and the battery flips on tap.',ctl:'both',act:'Flip the battery',label:'Voltage'}
];
var N=STEPS.length;
var S={step:0,I:0,V:.6,n:3,dir:1,comm:false,th:0,om:0,ready:[],revs:0,moved:0,lastV:0,touched:false,demoT:0,clock:0,nudge:0,flipped:false,tgtT:0,win:0,done:false,fallback:false,flash:0,nv:0};
function clamp(v,a,b){return v<a?a:v>b?b:v}

/* ---------- DOM ---------- */
var stage=$('stage'),labelsEl=$('labels'),progress=$('progress'),callout=$('callout'),ctl=$('ctl'),hint=$('hint'),btnNext=$('btnNext'),btnBack=$('btnBack'),btnAct=$('btnAct'),actions=$('actions'),finale=$('finale');
var nextBtn=btnNext;
for(var i=0;i<N;i++)progress.appendChild(document.createElement('i'));
var LAB={};
[['nmag','N magnet'],['smag','S magnet'],['coil','Coil'],['ring','Split ring'],['brush','Brushes'],['batt','Battery'],['read','']].forEach(function(a){var d=document.createElement('div');d.className='lab';d.textContent=a[1];labelsEl.appendChild(d);LAB[a[0]]=d});
$('btnReset').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4.5h4.5"/></svg>';
Kit.audio.init();var dlg=Kit.dialog();

/* ---------- scene ---------- */
var R=null,canvas=null,svgFB=null,G={},rotor=null,mark=function(){};
var cam={az:.62,el:.42,d:9,tx:0,ty:0,tz:0,uaz:0,uel:0,vaz:0,vel:0,zoom:1};
var PRESET=[{az:.6,el:.62,t:[0,0,0],z:1},{az:.75,el:.55,t:[0,0,0],z:1.05},{az:1.3,el:.25,t:[0,0,0],z:1.0},{az:.55,el:.5,t:[1.5,0,0],z:1.3},{az:.7,el:.58,t:[0,0,0],z:1.05},{az:.45,el:.55,t:[1.1,-.4,.5],z:1.1},{az:.62,el:.6,t:[0,0,0],z:1}];
var FREE=null,TGT={az:.55,el:.45,tx:0,ty:0,tz:0,z:1};
var PAL={light:{ink:0x10222e,steel:0x93a7b8,navy:0x1a3144},dark:{ink:0xeef6fb,steel:0x8aa0b4,navy:0x0e1d2b}};
var mats={};
function M(c,r,m,extra){var o={color:c,roughness:r,metalness:m};if(extra)for(var k in extra)o[k]=extra[k];return new THREE.MeshPhysicalMaterial(o)}

function loopPath(n){ /* rounded rectangle in rotor frame: sides parallel to X at z=+-.72, ends at x=+-.95 */
 var pts=[],hx=.95,hz=.72,rr=.14,k;
 function arc(cx,cz,a0){for(k=0;k<=4;k++){var a=a0+k*Math.PI/8;pts.push(new THREE.Vector3(cx+Math.cos(a)*rr,0,cz+Math.sin(a)*rr))}}
 pts.push(new THREE.Vector3(-hx+rr,0,hz));pts.push(new THREE.Vector3(hx-rr,0,hz));
 for(k=0;k<=4;k++){var a=Math.PI/2-k*Math.PI/8;pts.push(new THREE.Vector3(hx-rr+Math.cos(a)*rr,0,hz-rr+Math.sin(a)*rr))}
 pts.push(new THREE.Vector3(hx,0,-hz+rr));
 for(k=0;k<=4;k++){var a2=-k*Math.PI/8;pts.push(new THREE.Vector3(hx-rr+Math.cos(a2)*rr,0,-hz+rr+Math.sin(a2)*rr))}
 pts.push(new THREE.Vector3(-hx+rr,0,-hz));
 for(k=0;k<=4;k++){var a3=-Math.PI/2-k*Math.PI/8;pts.push(new THREE.Vector3(-hx+rr+Math.cos(a3)*rr,0,-hz+rr+Math.sin(a3)*rr))}
 pts.push(new THREE.Vector3(-hx,0,hz-rr));
 for(k=0;k<=4;k++){var a4=Math.PI-k*Math.PI/8;pts.push(new THREE.Vector3(-hx+rr+Math.cos(a4)*rr,0,hz-rr+Math.sin(a4)*rr))}
 return pts;
}

function build3D(){
 var T=THREE;
 canvas=document.createElement('canvas');canvas.style.visibility='hidden';stage.appendChild(canvas);
 R=new T.WebGLRenderer({canvas:canvas,antialias:true,alpha:true,powerPreference:'default'});
 R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.setClearColor(0,0);
 R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
 G.scene=new T.Scene();
 G.cam=new T.PerspectiveCamera(32,1,.1,100);
 /* tiny env for reflections */
 var ec=document.createElement('canvas');ec.width=128;ec.height=64;var ex=ec.getContext('2d');
 var gr=ex.createLinearGradient(0,0,0,64);gr.addColorStop(0,'#cfe6ff');gr.addColorStop(.45,'#ffffff');gr.addColorStop(.55,'#8fa6ba');gr.addColorStop(1,'#1b2b3a');ex.fillStyle=gr;ex.fillRect(0,0,128,64);
 ex.fillStyle='#fff';ex.fillRect(20,8,26,10);ex.fillRect(84,12,22,8);
 var et=new T.CanvasTexture(ec);et.mapping=T.EquirectangularReflectionMapping;et.colorSpace=T.SRGBColorSpace;
 var pm=new T.PMREMGenerator(R);G.env=pm.fromEquirectangular(et).texture;G.scene.environment=G.env;G.scene.environmentIntensity=.9;pm.dispose();et.dispose();
 G.hemi=new T.HemisphereLight(0xe3f1ff,0x3a4a5a,.7);G.scene.add(G.hemi);
 G.key=new T.DirectionalLight(0xfff2e0,2.2);G.key.position.set(-4,8,5);G.key.castShadow=true;G.key.shadow.mapSize.set(1024,1024);
 var sc=G.key.shadow.camera;sc.left=-5;sc.right=5;sc.top=4;sc.bottom=-4;sc.near=1;sc.far=25;G.key.shadow.bias=-.0005;G.key.shadow.normalBias=.02;G.scene.add(G.key);
 G.fill=new T.DirectionalLight(0x8fc4ff,.7);G.fill.position.set(6,3,-5);G.scene.add(G.fill);
 mats.steel=M(0x93a7b8,.28,1);mats.copper=M(0xd9803c,.3,1);mats.copperD=M(0x9a5526,.38,1);
 mats.base=M(0x1a3144,.3,.2,{clearcoat:1,clearcoatRoughness:.15});
 mats.N=M(0xe0453a,.4,.15,{clearcoat:.5,transparent:true,opacity:.72});mats.S=M(0x2f7fd6,.4,.15,{clearcoat:.5,transparent:true,opacity:.6});
 mats.carbon=M(0x20262c,.85,0);mats.glass=M(0xbfe6ff,.05,0,{transparent:true,opacity:.14,clearcoat:1,clearcoatRoughness:.02,depthWrite:false,side:T.DoubleSide});
 mats.wire=M(0xe8eef3,.5,.1);mats.carr=new T.MeshStandardMaterial({color:0xffc15a,emissive:0xffa21f,emissiveIntensity:1.4,roughness:.4});
 G.world=new T.Group();G.scene.add(G.world);
 function add(parent,geo,m,x,y,z,cast){var o=new T.Mesh(geo,m);o.position.set(x,y,z);if(cast!==false)o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
 /* base plate and stands */
 add(G.world,new T.BoxGeometry(6.6,.22,3.6),mats.base,.2,-1.75,0);
 add(G.world,new T.BoxGeometry(.22,1.75,.9),mats.base,-1.55,-.88,0);
 add(G.world,new T.BoxGeometry(.22,1.75,.9),mats.base,2.5,-.88,0);
 /* magnets: annular sectors extruded along x */
 function magnet(north,m){
  var sh=new T.Shape(),r0=1.05,r1=1.42,a=.62;
  sh.moveTo(Math.cos(-a)*r0,Math.sin(-a)*r0);sh.absarc(0,0,r0,-a,a,false);sh.lineTo(Math.cos(a)*r1,Math.sin(a)*r1);sh.absarc(0,0,r1,a,-a,true);sh.closePath();
  var g=new T.ExtrudeGeometry(sh,{depth:2.2,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:2,curveSegments:16});
  var o=new T.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;
  o.rotation.y=north?Math.PI/2:-Math.PI/2;o.position.set(north?-1.1:1.1,0,0);
  return o;
 }
 G.mN=magnet(true,mats.N);G.mS=magnet(false,mats.S);G.world.add(G.mN);G.world.add(G.mS);
 /* glass shell */
 var shell=new T.Mesh(new T.CylinderGeometry(1.62,1.62,2.5,56,1,true,Math.PI*.12,Math.PI*1.76),mats.glass);shell.rotation.z=Math.PI/2;shell.position.x=0;shell.renderOrder=3;G.world.add(shell);
 /* rotor */
 rotor=new T.Group();G.world.add(rotor);
 add(rotor,new T.CylinderGeometry(.09,.09,4.5,24),mats.steel,.4,0,0).rotation.z=Math.PI/2;
 G.core=add(rotor,new T.CylinderGeometry(.34,.34,1.5,28),mats.steel,0,0,0);G.core.rotation.z=Math.PI/2;
 G.turns=[];var path=loopPath(),cur=new T.CatmullRomCurve3(path,true,'catmullrom',.1);
 for(var t=0;t<6;t++){
  var m=add(rotor,new T.TubeGeometry(cur,140,.045,8,true),mats.copper,0,(t-2.5)*.0,0);
  m.scale.set(1-t*.012,1,1-t*.0);m.position.y=(t-2.5)*.07;m.visible=t<3;G.turns.push(m);
 }
 /* commutator: two half rings with a gap */
 G.cA=add(rotor,new T.CylinderGeometry(.3,.3,.55,28,1,false,.1,Math.PI-.2),mats.copper,1.95,0,0);G.cA.rotation.z=Math.PI/2;
 G.cB=add(rotor,new T.CylinderGeometry(.3,.3,.55,28,1,false,Math.PI+.1,Math.PI-.2),mats.copperD,1.95,0,0);G.cB.rotation.z=Math.PI/2;
 /* brushes */
 G.brA=add(G.world,new T.BoxGeometry(.34,.3,.34),mats.carbon,1.95,.52,0);G.brB=add(G.world,new T.BoxGeometry(.34,.3,.34),mats.carbon,1.95,-.52,0);
 /* battery */
 var bat=new T.Group();bat.position.set(2.1,-1.34,1.0);G.world.add(bat);G.bat=bat;
 add(bat,new T.CylinderGeometry(.28,.28,1.3,28),M(0x1f9a8a,.35,.4,{clearcoat:.6}),0,0,0).rotation.z=Math.PI/2;
 add(bat,new T.CylinderGeometry(.12,.12,.12,16),mats.steel,.7,0,0).rotation.z=Math.PI/2;
 add(bat,new T.CylinderGeometry(.285,.285,.18,28),mats.copper,-.58,0,0).rotation.z=Math.PI/2;
 /* wires */
 function wire(pts){var c=new T.CatmullRomCurve3(pts.map(function(p){return new T.Vector3(p[0],p[1],p[2])}));add(G.world,new T.TubeGeometry(c,40,.03,6,false),mats.wire,0,0,0,true)}
 wire([[1.95,.67,0],[1.95,.95,.2],[2.4,.7,.9],[2.85,-.9,1.0],[2.85,-1.34,1.0]]);
 wire([[1.95,-.67,0],[1.95,-1.0,-.1],[1.5,-1.3,.6],[1.35,-1.34,1.0]]);
 /* field lines with arrowheads (N at -z to S at +z) */
 G.field=new T.Group();G.world.add(G.field);
 var fm=new T.MeshBasicMaterial({color:0x58d6ff,transparent:true,opacity:.7});G.fieldMat=fm;
 [[-.7,.45],[-.7,-.45],[0,.7],[0,-.7],[.7,.45],[.7,-.45],[0,0]].forEach(function(p){
  if(p[0]===0&&p[1]===0)return;
  var l=new T.Mesh(new T.CylinderGeometry(.014,.014,1.9,6),fm);l.rotation.x=Math.PI/2;l.position.set(p[0]*.7,p[1]*.8,0);G.field.add(l);
  var c=new T.Mesh(new T.ConeGeometry(.07,.2,8),fm);c.rotation.x=Math.PI/2;c.position.set(p[0]*.7,p[1]*.8,.55);G.field.add(c);
 });
 /* force arrows */
 G.arr=[0,1].map(function(){var g=new T.Group(),sh=new T.Mesh(new T.CylinderGeometry(.06,.06,1,10),new T.MeshBasicMaterial({color:0xff6a3d})),hd=new T.Mesh(new T.ConeGeometry(.16,.3,12),sh.material);g.add(sh);g.add(hd);g.userData={sh:sh,hd:hd};G.world.add(g);return g});
 /* current carriers */
 G.carr=new T.InstancedMesh(new T.SphereGeometry(.07,8,6),mats.carr,36);G.carr.frustumCulled=false;rotor.add(G.carr);G.carrPath=cur;
 G.dm=new T.Object3D();
 /* shiny accent: gold cap */
 add(G.world,new T.SphereGeometry(.14,16,12),M(0xffc15a,.18,1),-1.55,.16,0).position.set(-1.55,.0,0);
 applyTheme();
 canvas.addEventListener('webglcontextlost',function(e){e.preventDefault();setFallback(true)},false);
 canvas.addEventListener('webglcontextrestored',function(){setFallback(false);mark()},false);
}

function applyTheme(){
 var th=Kit.theme.get();
 if(R){G.hemi.intensity=th==='dark'?.45:.75;G.key.intensity=th==='dark'?1.7:2.2;G.scene.environmentIntensity=th==='dark'?.55:.9;mats.base.color.setHex(th==='dark'?0x0e1d2b:0x23405a)}
}

/* ---------- SVG fallback: end view down the shaft ---------- */
function buildFB(){
 var ns='http://www.w3.org/2000/svg';svgFB=document.createElementNS(ns,'svg');svgFB.style.display='none';svgFB.setAttribute('role','img');stage.appendChild(svgFB);
 svgFB.innerHTML='<circle id="fbC" fill="none" stroke="#8aa0b4" stroke-width="3"/><rect id="fbN" fill="#e0453a"/><rect id="fbS" fill="#2f7fd6"/><line id="fbL" stroke="#d9803c" stroke-width="10" stroke-linecap="round"/><path id="fbA1" stroke="#ff6a3d" stroke-width="5" fill="none"/><path id="fbA2" stroke="#ff6a3d" stroke-width="5" fill="none"/>';
}
function fbGeom(){var f=FREE,s=Math.min(f.w,f.h)/3.6;return{s:s,cx:f.x+f.w/2,cy:f.y+f.h/2}}
function setFallback(on){S.fallback=on;if(on){var ld0=$('loading');if(ld0)ld0.className='off'}if(!svgFB)buildFB();svgFB.style.display=on?'block':'none';if(canvas)canvas.style.visibility=on?'hidden':'visible';layout();mark()}
function renderFB(){
 var g=fbGeom(),q=function(i){return $(i)},th=S.th,r=1.4*g.s;
 q('fbC').setAttribute('cx',g.cx);q('fbC').setAttribute('cy',g.cy);q('fbC').setAttribute('r',r);
 q('fbN').setAttribute('x',g.cx-r-12);q('fbN').setAttribute('y',g.cy-r*.55);q('fbN').setAttribute('width',24);q('fbN').setAttribute('height',r*1.1);
 q('fbS').setAttribute('x',g.cx+r-12);q('fbS').setAttribute('y',g.cy-r*.55);q('fbS').setAttribute('width',24);q('fbS').setAttribute('height',r*1.1);
 var ex=Math.cos(th)*.72*g.s,ey=Math.sin(th)*.72*g.s;
 var L=q('fbL');L.setAttribute('x1',g.cx-ex);L.setAttribute('y1',g.cy+ey);L.setAttribute('x2',g.cx+ex);L.setAttribute('y2',g.cy-ey);
 var F=Math.min(1.3,S.n*(S.comm?S.V:S.I)*.25+.05)*g.s;
 q('fbA1').setAttribute('d','M'+(g.cx+ex)+' '+(g.cy-ey)+' l0 '+(F)+' l-8 -12 m8 12 l8 -12');
 q('fbA2').setAttribute('d','M'+(g.cx-ex)+' '+(g.cy+ey)+' l0 '+(-F)+' l-8 12 m8 -12 l8 12');
}

/* ---------- layout and camera ---------- */
function fitFree(){
 var W=innerWidth,H=innerHeight,d=$('dock').getBoundingClientRect(),h=$('hud').getBoundingClientRect(),side=d.left>W*.25;
 if(side)return{x:0,y:h.bottom,w:Math.max(80,d.left),h:H-h.bottom-8,side:true,W:W,H:H};
 return{x:0,y:h.bottom,w:W,h:Math.max(80,d.top-h.bottom-4),side:false,W:W,H:H};
}
function reserveCallout(){
 var save=callout.textContent,h=0;callout.classList.remove('swap');
 STEPS.forEach(function(s){callout.textContent=s.q+' '+s.b;h=Math.max(h,Math.ceil(callout.getBoundingClientRect().height))});
 callout.textContent=save;callout.style.minHeight=h+'px';
}
function layout(){
 reserveCallout();FREE=fitFree();var W=FREE.W,H=FREE.H;
 if(R){R.setPixelRatio(Math.min(devicePixelRatio||1,1.75));R.setSize(W,H,false);canvas.style.width=W+'px';canvas.style.height=H+'px'}
 if(svgFB)svgFB.setAttribute('viewBox','0 0 '+W+' '+H);
 placeCam();mark();
}
function placeCam(){
 if(!R)return;
 var az=cam.az+cam.uaz,el=clamp(cam.el+cam.uel,-.1,1.35);
 var rad=3.3/cam.zoom,W=FREE.W,H=FREE.H,fov=G.cam.fov*Math.PI/180;
 var minPx=Math.min(FREE.w,(FREE.h-30)*1.15),ppu=minPx/(2*rad);
 var d=(H/2)/(ppu*Math.tan(fov/2));
 G.cam.aspect=W/H;
 G.cam.position.set(cam.tx+d*Math.cos(el)*Math.sin(az),cam.ty+d*Math.sin(el),cam.tz+d*Math.cos(el)*Math.cos(az));
 G.cam.lookAt(cam.tx,cam.ty,cam.tz);
 var cx=FREE.x+FREE.w/2,cy=FREE.y+(FREE.h-30)/2;
 G.cam.setViewOffset(W,H,-(cx-W/2),-(cy-H/2),W,H);
 G.cam.updateProjectionMatrix();G.cam.updateMatrixWorld(true);
}
function project(v){
 if(S.fallback||!R){var g=fbGeom();return{x:g.cx+v.z*g.s*.9,y:g.cy-v.y*g.s*.9}}
 var p=v.clone().project(G.cam);return{x:(p.x+1)/2*innerWidth,y:(1-p.y)/2*innerHeight};
}

/* ---------- physics ---------- */
function stepPhys(dt){
 var sub=4,h=dt/sub,inertia=.6,c=1.2;
 for(var k=0;k<sub;k++){
  var tau=0,st=S.step;
  if(st===0){S.th=0;S.om=0}
  else{
   var drive=st===1||st===2||(!S.comm&&st===3)?S.I:S.V;
   if(st>=5||(st===3&&S.comm))drive=S.V;
   var A=2.8*S.n*drive*S.dir;
   var cs=Math.cos(S.th);
   tau=S.comm?A*Math.abs(cs):A*cs;
   if(S.nudge>0){tau+=7*S.dir;S.nudge-=h;}
   var om0=S.om;
   S.om+=(tau-c*S.om)/inertia*h;
   var d=S.om*h;S.th+=d;
   if(S.comm)S.revs+=Math.abs(d)/(2*Math.PI);
  }
 }
}
function rpm(){return (S.omS||0)*SLOW*60/(2*Math.PI)}

/* ---------- step control ---------- */
function setCtlFromState(){
 var st=S.step;
 if(st===0||st===1)ctl.value=Math.round(S.I*100);
 if(st===4)ctl.value=Math.round((S.n-1)/5*100);
 if(st===6)ctl.value=Math.round(S.V*100);
}
function applyCtl(v,user){
 v=clamp(v,0,100);var st=S.step;
 if(st===0||st===1)S.I=v/100;
 if(st===4){var n=1+Math.round(v/100*5);if(user&&n!==S.n)S.moved++;S.n=n}
 if(st===6)S.V=v/100;
 ctl.value=v;
 if(user){
  if(st===0&&S.I>=.6)S.ready[0]=true;
  if(st===1&&S.I>=.5)S.touchedI=true;
  if(st===4&&S.n>=4)S.ready[4]=true;
 }
 mark();
}
function userTouch(){if(!S.touched){S.touched=true;ctl.classList.remove('cue')}}
function enter(n,instant){
 S.step=n;S.rev=false;S.fbT='';S.touched=false;S.demoT=0;S.done=false;S.touchedI=false;S.moved=0;S.flash=0;
 var d=STEPS[n];
 if(n===0){S.I=0;S.comm=false;S.th=0;S.om=0;S.dir=1;S.n=3}
 if(n===1){S.I=0;S.comm=false;S.th=0;S.om=0;S.dir=1;S.n=3}
 if(n===2){S.I=.7;S.comm=false;S.th=Math.PI/2-.0;S.om=0;S.nudge=0}
 if(n===3){S.I=.7;S.V=.6;S.comm=false;S.th=Math.PI/2;S.om=0;S.revs=0}
 if(n===4){S.V=.6;S.comm=true;S.n=1;S.dir=1}
 if(n===5){S.V=.6;S.comm=true;S.n=3;S.dir=1;S.flipped=false;S.flipOm=0}
 if(n===6){S.V=.3;S.comm=true;S.n=3;S.dir=1;S.tgtT=0;S.flipped=false}
 var P=PRESET[n];TGT.az=P.az;TGT.el=P.el;TGT.tx=P.t[0];TGT.ty=P.t[1];TGT.tz=P.t[2];TGT.z=P.z;
 cam.uaz=0;cam.uel=0;cam.vaz=0;cam.vel=0;
 if(instant||RM){cam.az=TGT.az;cam.el=TGT.el;cam.tx=TGT.tx;cam.ty=TGT.ty;cam.tz=TGT.tz;cam.zoom=TGT.z}
 setCtlFromState();S.lastV=+ctl.value;
 var go=function(){
  callout.textContent=(S.rev?d.q+' '+d.b:d.q);callout.classList.remove('swap');hint.textContent=d.h;
  btnAct.textContent=d.act||'';
  btnAct.style.display=(d.ctl==='button'||d.ctl==='both')?'':'none';
  ctl.style.display=(d.ctl==='slider'||d.ctl==='both')?'':'none';
  $('ctlrow').style.visibility='visible';
  ctl.setAttribute('aria-label',d.label);btnAct.setAttribute('aria-label',d.act||'Action');
  ctl.classList.toggle('cue',(d.ctl==='slider'||d.ctl==='both')&&!RM);
  var kids=progress.children;for(var i=0;i<kids.length;i++)kids[i].className=i<n?'past':i===n?'on':'';
  progress.setAttribute('aria-label','Step '+(n+1)+' of '+N);
 };
 if(instant||RM)go();else{callout.classList.add('swap');setTimeout(go,180)}
 if(G.turns)G.turns.forEach(function(m,i){m.visible=i<S.n});
 sync();mark();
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
 if(nv||fin)hint.classList.add('gone');else hint.classList.remove('gone');
}
function goNext(){if(!S.ready[S.step]||S.step>=N-1)return;enter(S.step+1)}
function goBack(){if(S.step<=0)return;enter(S.step-1)}
nextBtn.addEventListener('click',goNext);btnBack.addEventListener('click',goBack);
$('btnAgain').addEventListener('click',function(){S.ready=[];enter(0)});
$('btnReset').addEventListener('click',function(){cam.uaz=0;cam.uel=0;cam.vaz=0;cam.vel=0;TGT.z=PRESET[S.step].z;mark()});
document.addEventListener('keydown',function(e){
 if(dlg.isOpen()||document.activeElement===ctl)return;
 if(e.key==='ArrowRight'){e.preventDefault();goNext()}else if(e.key==='ArrowLeft'){e.preventDefault();goBack()}
});
['change','pointerup','touchend'].forEach(function(n){ctl.addEventListener(n,function(){if(S.step===4&&S.touched&&1+Math.round(+ctl.value/100*5)>=4){S.n=1+Math.round(+ctl.value/100*5);S.ready[4]=true;mark()}if(n!=='change'||!ctl.matches(':focus-visible'))ctl.blur()})});
['pointerdown','touchstart','mousedown'].forEach(function(n){ctl.addEventListener(n,function(){userTouch();S.down=true},{passive:true})});['pointerup','pointercancel','touchend','touchcancel','mouseup'].forEach(function(n){window.addEventListener(n,function(){S.down=false})});
ctl.addEventListener('input',function(){userTouch();var v=+ctl.value;S.moved+=Math.abs(v-S.lastV)/20;S.lastV=v;applyCtl(v,true)});
btnAct.addEventListener('click',function(){
 userTouch();var st=S.step;
 if(st===2){S.nudge=.35;S.ready[2]=true;Kit.audio.play('hear',.6)}
 if(st===3){S.comm=true;S.commT=performance.now();S.revs=0;S.om=1.6*S.dir;Kit.audio.play('hear',.8)}
 if(st===5){S.dir=-S.dir;S.flipped=true;Kit.audio.play('hear',.8)}
 if(st===6){S.dir=-S.dir;S.flipped=true;Kit.audio.play('hear',.8)}
 mark();
});
/* drag to rotate */
var drag=null;
stage.addEventListener('pointerdown',function(e){drag={x:e.clientX,y:e.clientY,t:performance.now()};try{stage.setPointerCapture(e.pointerId)}catch(x){}cam.vaz=0;cam.vel=0});
stage.addEventListener('pointermove',function(e){
 if(!drag)return;var dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
 cam.uaz-=dx*.008;cam.uel+=dy*.006;cam.uel=clamp(cam.uel,-.5,.9);cam.vaz=-dx*.008;cam.vel=dy*.006;S.spun=true;mark();
});
['pointerup','pointercancel'].forEach(function(n){stage.addEventListener(n,function(){drag=null})});
stage.addEventListener('wheel',function(e){e.preventDefault();TGT.z=clamp(TGT.z*(e.deltaY<0?1.08:.93),.7,2.2);mark()},{passive:false});
stage.addEventListener('dblclick',function(){$('btnReset').click()});

/* ---------- per-frame ---------- */
function demo(dt){
 if(S.touched||S.down)return;var st=S.step;S.demoT+=dt;
 if(st===0||st===1){var k=(Math.sin(S.demoT*1.1-1.2)+1)/2;S.I=k*.75;ctl.value=Math.round(S.I*100)}
 if(st===4){var k2=(Math.sin(S.demoT*.9)+1)/2;S.n=1+Math.round(k2*5);ctl.value=Math.round((S.n-1)/5*100)}
 if(st===6){var k3=(Math.sin(S.demoT*.8)+1)/2;S.V=.2+k3*.5;ctl.value=Math.round(S.V*100)}
}
function updateReady(dt){
 var st=S.step;
 if(st===1&&S.touchedI&&Math.abs(S.th-Math.PI/2)<.12&&Math.abs(S.om)<.3)S.ready[1]=true;
 if(st===1&&S.I>0&&S.th===0&&S.om===0&&S.touchedI){} 
 if(st===3&&S.comm&&(S.revs>=1.5||performance.now()-(S.commT||1e15)>1200))S.ready[3]=true;
 if(st===5&&S.flipped&&(S.omS||0)*S.dir>1.2)S.ready[5]=true;
 if(st===6&&!S.done){
  var r=rpm(),ok=r<-1000&&r>-1400;
  S.tgtT=ok?S.tgtT+dt:0;
  var ar=Math.round(Math.abs(r)/10)*10,fb;
  if(Math.abs(r)<50)fb='Not spinning: more voltage gives more push.';
  else if(r>0)fb='Anticlockwise, '+ar+' rpm: the battery is the wrong way round.';
  else if(r>-1000)fb='Too slow, '+ar+' rpm: the push is too weak, add voltage.';
  else if(r<-1400)fb='Too fast, '+ar+' rpm: the push is too strong, less voltage.';
  else fb='In range at '+ar+' rpm, and it holds.';
  if(fb!==S.fbT){S.fbT=fb;hint.textContent=fb}
  if(S.tgtT>=1.2){S.ready[6]=true;S.done=true;S.win=RM?0:1.6;Kit.audio.play('win',1);$('callout').textContent='You did it. The battery chose the direction, the voltage chose the speed, and the split ring kept every push going the same way.'}
 }
}
function updateScene(dt){
 /* camera ease */
 var k=RM?1:1-Math.pow(.0008,dt);
 cam.az+=(TGT.az-cam.az)*k;cam.el+=(TGT.el-cam.el)*k;cam.tx+=(TGT.tx-cam.tx)*k;cam.ty+=(TGT.ty-cam.ty)*k;cam.tz+=(TGT.tz-cam.tz)*k;cam.zoom+=(TGT.z-cam.zoom)*k;
 if(!drag&&(Math.abs(cam.vaz)>.0002||Math.abs(cam.vel)>.0002)){cam.uaz+=cam.vaz;cam.uel=clamp(cam.uel+cam.vel,-.5,.9);cam.vaz*=.92;cam.vel*=.92}
 placeCam();
 rotor.rotation.x=S.th;
 /* arrows */
 var st=S.step,drive=(st>=5||(st===3&&S.comm)||st===4)?S.V:S.I;if(st===0)drive=S.I;
 var F=S.n*drive*.28+(drive>0?.12:0);if(drive<=.001)F=0;
 var cur=drive>.001;
 var sgn=S.dir;
 var cs=Math.cos(S.th),cmFlip=S.comm&&cs<0?-1:1;
 for(var i=0;i<2;i++){
  var zs=i?-.72:.72,p=new THREE.Vector3(.2,0,zs);rotor.localToWorld(p);
  var up=(i?1:-1)*sgn*(S.comm?cmFlip:1);   /* current sense alternates by side */
  var a=G.arr[i],len=Math.max(.001,F);
  a.visible=cur&&st<=6&&(st!==4||true);
  var sh=a.userData.sh,hd=a.userData.hd;
  sh.scale.set(1,len,1);sh.position.y=len/2*up;hd.position.y=len*up+.15*up;hd.rotation.x=up>0?0:Math.PI;
  a.position.copy(p);
 }
 G.arr.forEach(function(a){a.visible=a.visible&&F>0});
 /* field line pulse */
 G.fieldMat.opacity=.45+.25*Math.sin(S.clock*2.2)+(st===0?.15:0);
 /* carriers */
 var speed=cur?(S.comm?cmFlip:1)*sgn*(.12+.6*drive):0;S.cphase=(S.cphase||0)+speed*dt;
 for(var j=0;j<36;j++){
  if(!cur){G.dm.position.set(0,-99,0)}
  else{var tt=((j/36+S.cphase)%1+1)%1;var p2=G.carrPath.getPointAt(tt);G.dm.position.copy(p2);G.dm.position.y+=.0}
  G.dm.scale.setScalar(cur?1:.001);G.dm.updateMatrix();G.carr.setMatrixAt(j,G.dm.matrix);
 }
 G.carr.instanceMatrix.needsUpdate=true;
 /* turns visible, commutator brightness, highlights */
 G.turns.forEach(function(m,i){m.visible=i<S.n});
 var hl={mag:st===0?1:0,coil:st===1||st===2||st===4?1:0,comm:st===3?1:0,batt:st===5?1:0};
 setE(G.mN.material,hl.mag*.25);setE(G.mS.material,hl.mag*.25);
 G.turns.forEach(function(m){setE(m.material,hl.coil*.18)});
 setE(mats.copperD,hl.comm*.2);
 /* sparks */
 if(S.win>0){S.win-=dt;mark()}
 R.render(G.scene,G.cam);if(!S.drawn){S.drawn=1;var ld=$('loading');if(ld)ld.className='off'}
}
function setE(m,v){if(m.emissiveIntensity===undefined)return;m.emissive.setHex(0xffa040);m.emissiveIntensity=v}

function updateLabels(){
 var st=S.step,ready=!!S.ready[st],v=new THREE.Vector3();
 function put(k,wx,wy,wz,on,txt){
  var el=LAB[k];if(txt!=null&&el.textContent!==txt)el.textContent=txt;
  el.classList.toggle('on',!!on);if(!on)return;
  v.set(wx,wy,wz);var p=project(v),w=el.offsetWidth,hh=el.offsetHeight,left=(FREE.side&&innerHeight<=450)?62:8;
  if(k==='ring'||k==='brush')p.x+=w/2+10;
  p.x=clamp(p.x,left+w/2,FREE.x+FREE.w-8-w/2);p.y=clamp(p.y,Math.max(FREE.y,0)+hh+4,FREE.y+FREE.h-4);
  if(k==='ring')LAB._ringTop=p.y-hh;
  if(k==='brush'&&LAB._ringTop!=null)p.y=Math.min(p.y,LAB._ringTop-8);
  p.y=Math.max(p.y,Math.max(FREE.y,0)+hh+2);
  el.style.transform='translate('+Math.round(p.x)+'px,'+Math.round(p.y)+'px) translate(-50%,-100%)';
 }
 put('nmag',-.05,1.4,-1.35,st===0&&ready,null);
 put('smag',-.05,1.4,1.35,st===0&&ready,null);
 var q=new THREE.Vector3(0,0,.72);rotor.localToWorld(q);
 put('coil',q.x,q.y+.1,q.z,(st===1||st===2)&&(st===1?ready||S.touchedI:true),null);
 put('ring',1.95,.5,.1,st===3&&S.comm,null);
 put('brush',1.95,.9,0,st===3&&S.comm,null);
 put('batt',2.1,-1.0,1.0,st===5||st===6,S.dir>0?'Battery':'Battery, flipped');
 var rd='';
 if(st===0)rd=S.I>0?'Push '+(S.n*S.I).toFixed(1):'';
 if(st===1||st===2)rd='Twist '+Math.round(Math.abs(Math.cos(S.th))*S.n*S.I*100/3)/10;
 if(st>=3){var r=rpm();rd=Math.abs(r)<1?'0 rpm':Math.round(Math.abs(r)/10)*10+' rpm '+(r<0?'clockwise':'anticlockwise')}
 if(st===3&&!S.comm)rd='Twist '+(Math.abs(Math.cos(S.th))*S.n*S.I).toFixed(1);
 var rel=LAB.read;if(rd!==rel.textContent)rel.textContent=rd;rel.classList.toggle('on',!!rd);
 if(rd){var rw=rel.offsetWidth,rx=clamp(FREE.x+FREE.w/2,((FREE.side&&innerHeight<=450)?62:8)+rw/2,FREE.x+FREE.w-8-rw/2);rel.style.transform='translate('+Math.round(rx)+'px,'+Math.round(FREE.y+FREE.h-6)+'px) translate(-50%,-100%)'}
}
function tick(dt,markDirty,take){
 S.clock+=dt;demo(dt);stepPhys(dt);S.omS=(S.omS||0)+(S.om-(S.omS||0))*(1-Math.exp(-dt/.5));updateReady(dt);
 var moving=Math.abs(S.om)>.01||S.I>0||S.comm||S.win>0||S.nudge>0||drag||Math.abs(cam.vaz)>.0003;
 if(moving||Math.abs(cam.az-TGT.az)>.001||Math.abs(cam.zoom-TGT.z)>.001||Math.abs(cam.tx-TGT.tx)>.001)markDirty();
 if(Math.abs(cam.vaz)>.0002||Math.abs(cam.vel)>.0002||S.step>=0)markDirty();
 sync();
 if(Kit.audio.isOn())hum();
 if(!take())return;
 if(S.fallback||!R){S.th=S.th;renderFB();updateLabels();return}
 updateScene(dt);updateLabels();
}
/* motor hum: pitch follows rpm, only when sound is on */
var humNodes=null;
function hum(){
 var ctx=Kit.audio.ctx&&Kit.audio.ctx();if(!ctx)return;
 if(!humNodes){var o=ctx.createOscillator(),f=ctx.createBiquadFilter(),g=ctx.createGain();o.type='sawtooth';f.type='lowpass';f.frequency.value=700;g.gain.value=0;o.connect(f);f.connect(g);g.connect(Kit.audio.dest());o.start();humNodes={o:o,g:g}}
 var r=Math.abs(rpm());humNodes.o.frequency.setTargetAtTime(60+r*.05,ctx.currentTime,.1);humNodes.g.gain.setTargetAtTime(Math.min(.08,r/1500*.08),ctx.currentTime,.15);
}
Kit.theme.init(function(){applyTheme();mark()});
var ok=false;
try{if(window.THREE){build3D();ok=true}}catch(e){ok=false;if(canvas)canvas.style.visibility='hidden'}
var loop=Kit.loop(tick);mark=loop.mark;
if(!ok){buildFB();S.fallback=true;svgFB.style.display='block'}
FREE=fitFree();layout();enter(0,true);
if(ok)canvas.style.visibility='visible';
addEventListener('resize',function(){layout()});
if(window.visualViewport)visualViewport.addEventListener('resize',function(){layout()});
if(!/[?&]noloop/.test(location.search))loop.start();
if(TEST)window.EM={S:S,enter:enter,layout:layout,fb:setFallback,cue:Kit.audio.cue,rpm:rpm,info:function(){return R?{calls:R.info.render.calls,tris:R.info.render.triangles,progs:R.info.programs.length}:null},tick:function(n,dt){for(var i=0;i<n;i++)tick(dt,function(){mark()},function(){return i===n-1})}};
})();
