(function(){
'use strict';
var $=Kit.$;
var C=6.8;            /* world units per second. 1 unit = 50 m, so this is 340 m/s */
var CHILD_X=-5.2,CHILD_Z=0;
var WALL_MIN=-0.5,WALL_MAX=5.5;
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var TEST=/[?&]test/.test(location.search);

var STEPS=[
 {q:'Can you hear your own voice come back from the far cliff?',b:'Your shout spreads out in rings, hits the rock and returns. That bounce is an echo. A bounced ball also comes back, but sound goes everywhere at once.',h:'Your echo is on its way.',ctl:false},
 {q:'If the cliff moves farther away, does your echo come sooner or later?',b:'Guess, then move the cliff and read the clock. Sound travels about 340 metres a second, so a longer trip takes longer.',h:'The cliff follows your finger or the slider.',ctl:true,label:'Cliff distance'},
 {q:'What happens to the echo if the cliff is hung with a blanket?',b:'Hard rock bounces sound back. A soft blanket soaks it up. People think sound just vanishes, but it turns into a tiny bit of warmth.',h:'The blanket follows your finger or the slider.',ctl:true,label:'Blanket'},
 {q:'Does a shout travel faster than a whisper?',b:'Every sound moves at the same speed. A shout is a bigger push, so it reaches farther. Can your voice reach the bird?',h:'Your voice follows the slider, from whisper to shout.',ctl:true,label:'Voice'},
 {q:'How does a bat find a wall in the dark?',b:'It shouts too high for us to hear and times the echo. Here the scene is slowed 100 times. Close to the wall the echo returns sooner and the pings speed up.',h:'The bat follows your finger or the slider.',ctl:true,label:'Bat position'}
];
var nextBtn=null;
var N=STEPS.length;

/* ---------- state ---------- */
var S={step:0,ctl:40,touched:false,moved:0,start:40,wallX:1.9,cover:0,voice:0,batX:-4.2,
 shouts:[],clock:0,nextShout:0.3,ready:[false,false,false,false,false],done:false,echoes:0,
 demoT:0,heard:{friend:false,bird:false},fallback:false,win:0};

/* ---------- helpers ---------- */
function clamp(v,a,b){return v<a?a:v>b?b:v}
function srcX(){return S.step===4?S.batX:CHILD_X}
function dd(){return S.wallX-srcX()}
function amp(){return S.step===3?(.2+.8*S.voice):S.step===4?.85:.8}
function reach(){return S.step===3?(1+8.5*amp()):26}
function refl(){return S.step===2?(1-.93*S.cover):.92}
function echoSec(){return 2*dd()/C}

/* ---------- DOM bits ---------- */
var progress=$('progress'),callout=$('callout'),ctl=$('ctl'),hint=$('hint'),btnNext=$('btnNext'),btnBack=$('btnBack'),finale=$('finale'),actions=$('actions'),labelsEl=$('labels'),stage=$('stage');
for(var i=0;i<N;i++){progress.appendChild(document.createElement('i'))}
var LAB={};
['you','wall','read','blanket','friend','bird','bat'].forEach(function(k){var d=document.createElement('div');d.className='lab';labelsEl.appendChild(d);LAB[k]=d});
LAB.you.textContent='You';LAB.wall.textContent='Cliff wall';LAB.blanket.textContent='Blanket';LAB.friend.textContent='Friend';LAB.bird.textContent='Bird';LAB.bat.textContent='Bat';

Kit.audio.init();
var dlg=Kit.dialog();

/* ---------- 3D ---------- */
var R=null,canvas=null,svgFB=null;
var world=null,groups={},G={};
var mark=function(){};
var PALETTE={light:{bg:0xbcdcea,ground:0x8a5446,rock:[0xc2552f,0xa8431f,0xd1693a],hemiS:0xe8f6ff,hemiG:0x9a6a50,sun:0xfff0d8,fill:0xa8d4ff,exp:1.05,ring:0xffffff},
 dark:{bg:0x0e2231,ground:0x54362f,rock:[0x8a3a22,0x732f19,0x9a4a2c],hemiS:0x5b86a8,hemiG:0x3d2a2a,sun:0x9fc4ff,fill:0x6a8fb8,exp:1.15,ring:0xcdeeff}};

function fitFree(){
 var W=innerWidth,H=innerHeight,d=$('dock').getBoundingClientRect(),h=$('hud').getBoundingClientRect();
 var side=d.left>W*.25;
 if(side)return{x:8,y:h.bottom+6,w:Math.max(80,d.left-16),h:H-h.bottom-18,side:true,W:W,H:H};
 return{x:8,y:h.bottom+4,w:W-16,h:Math.max(80,d.top-h.bottom-12),side:false,W:W,H:H};
}
var FREE=null,PORTRAIT=false;

function build3D(){
 var T=THREE;
 canvas=document.createElement('canvas');canvas.style.visibility='hidden';stage.appendChild(canvas);
 R=new T.WebGLRenderer({canvas:canvas,antialias:true,alpha:false,powerPreference:'default'});
 R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;
 R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
 G.scene=new T.Scene();G.scene.background=new T.Color(0x8a5446);
 G.cam=new T.OrthographicCamera(-10,10,10,-10,.1,200);
 G.cam.position.set(0,22,17);G.cam.lookAt(0,0,0);
 G.hemi=new T.HemisphereLight(0xe8f6ff,0x9a6a50,.9);G.scene.add(G.hemi);
 G.sun=new T.DirectionalLight(0xfff0d8,2.1);G.sun.position.set(-6,12,7);G.sun.castShadow=true;
 G.sun.shadow.mapSize.set(1024,1024);var sc=G.sun.shadow.camera;sc.left=-10;sc.right=10;sc.top=8;sc.bottom=-8;sc.near=1;sc.far=40;
 G.sun.shadow.bias=-.0006;G.sun.shadow.normalBias=.02;G.scene.add(G.sun);
 G.fill=new T.DirectionalLight(0xa8d4ff,.5);G.fill.position.set(8,6,-6);G.scene.add(G.fill);
 /* tiny environment for the shiny accent */
 var ec=document.createElement('canvas');ec.width=64;ec.height=32;var ex=ec.getContext('2d');
 var gr=ex.createLinearGradient(0,0,0,32);gr.addColorStop(0,'#bfe4ff');gr.addColorStop(.5,'#ffffff');gr.addColorStop(1,'#a77a60');ex.fillStyle=gr;ex.fillRect(0,0,64,32);
 var et=new T.CanvasTexture(ec);et.mapping=T.EquirectangularReflectionMapping;et.colorSpace=T.SRGBColorSpace;
 var pm=new T.PMREMGenerator(R);G.env=pm.fromEquirectangular(et).texture;G.scene.environment=G.env;G.scene.environmentIntensity=.25;pm.dispose();et.dispose();

 world=new T.Group();G.scene.add(world);
 function mat(c,r,m){return new T.MeshStandardMaterial({color:c,roughness:r==null?.92:r,metalness:m||0})}
 G.mGround=mat(0x8a5446,.96);
 var slab=new T.Mesh(new T.BoxGeometry(80,.5,60),G.mGround);slab.position.set(.4,-.25,0);slab.receiveShadow=true;world.add(slab);
 G.mSide=mat(0x6e4034,.98);
 /* back mesas */
 G.mRock=[mat(0xc2552f,.95),mat(0xa8431f,.95),mat(0xd1693a,.95)];
 [[-3.4,-3.35,2.2,1.5],[0.4,-3.45,3,2.1],[4.6,-3.3,2.4,1.2]].forEach(function(a,k){
  var m=new T.Mesh(new T.BoxGeometry(a[2],a[3],.8),G.mRock[k%3]);m.position.set(a[0],a[3]/2,a[1]);m.castShadow=true;m.receiveShadow=true;world.add(m);
  var cap=new T.Mesh(new T.BoxGeometry(a[2]*.8,.35,.7),G.mRock[(k+1)%3]);cap.position.set(a[0],a[3]+.17,a[1]);cap.castShadow=true;world.add(cap);
 });
 /* wall: three strata */
 G.wall=new T.Group();world.add(G.wall);
 [[0,1.0,1.0],[1.0,.9,.86],[1.9,.8,.74]].forEach(function(a,k){
  var m=new T.Mesh(new T.BoxGeometry(a[2]*.9,a[1],6.2),G.mRock[k]);m.position.set(.45,a[0]+a[1]/2,0);m.castShadow=true;m.receiveShadow=true;G.wall.add(m);
 });
 /* blanket: stripes on the wall face */
 var bc=document.createElement('canvas');bc.width=64;bc.height=64;var bx=bc.getContext('2d');
 for(var s=0;s<8;s++){bx.fillStyle=s%2?'#ffb454':'#1f8aa6';bx.fillRect(0,s*8,64,8)}
 var bt=new T.CanvasTexture(bc);bt.colorSpace=T.SRGBColorSpace;
 G.blanket=new T.Mesh(new T.BoxGeometry(.1,2.2,1),new T.MeshStandardMaterial({map:bt,roughness:.98}));G.blanket.castShadow=true;G.wall.add(G.blanket);
 G.blanket.position.set(-.04,1.3,0);G.blanket.visible=false;
 /* rocks and cacti, instanced */
 var rg=new T.IcosahedronGeometry(.28,0),rm=new T.InstancedMesh(rg,mat(0x9a6a50,.97),10);
 var dm=new T.Object3D(),seed=3;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
 for(var r=0;r<10;r++){dm.position.set(-6+rnd()*11,.1,(rnd()<.5?-1:1)*(1.9+rnd()*1));dm.scale.setScalar(.5+rnd()*.8);dm.rotation.set(rnd(),rnd(),0);dm.updateMatrix();rm.setMatrixAt(r,dm.matrix)}
 rm.castShadow=true;rm.receiveShadow=true;world.add(rm);
 var cm=new T.InstancedMesh(new T.CylinderGeometry(.09,.11,.8,6),mat(0x4b8f5a,.9),5);
 [[-4,-2.3],[-1,2.5],[0.2,-2.4],[2.4,2.4],[-5.8,2.2]].forEach(function(p,k){dm.position.set(p[0],.4,p[1]);dm.scale.set(1,.7+k*.15,1);dm.rotation.set(0,0,0);dm.updateMatrix();cm.setMatrixAt(k,dm.matrix)});
 cm.castShadow=true;world.add(cm);
 /* child */
 function person(shirt,scale){
  var g=new T.Group(),skin=mat(0xe0a07c,.8),sh=new T.MeshStandardMaterial({color:shirt,roughness:.35,metalness:.1}),pa=mat(0x24485e,.9),ha=mat(0x23323d,.9);
  function add(geo,m,x,y,z,rx,rz){var o=new T.Mesh(geo,m);o.position.set(x,y,z);if(rx)o.rotation.x=rx;if(rz)o.rotation.z=rz;o.castShadow=true;g.add(o);return o}
  add(new T.CylinderGeometry(.2,.24,.5,10),sh,0,.62,0);
  add(new T.SphereGeometry(.2,14,10),skin,0,1.04,0);
  add(new T.CylinderGeometry(.07,.07,.4,6),pa,-.09,.2,0);add(new T.CylinderGeometry(.07,.07,.4,6),pa,.09,.2,0);
  add(new T.CylinderGeometry(.05,.05,.38,6),sh,-.26,.74,0,0,.5);add(new T.CylinderGeometry(.05,.05,.38,6),sh,.26,.74,0,0,-.5);
  add(new T.CylinderGeometry(.2,.2,.04,12),ha,0,1.2,0);add(new T.CylinderGeometry(.13,.15,.14,10),ha,0,1.27,0);
  add(new T.SphereGeometry(.05,8,6),mat(0x2a1a14,.5),0,1.0,.19);
  g.scale.setScalar(scale);return g;
 }
 G.child=person(0xffb454,1.3);G.child.position.set(CHILD_X,0,CHILD_Z);G.child.rotation.y=Math.PI/2;world.add(G.child);
 G.friend=person(0x2fb8d6,1.0);G.friend.position.set(-1.6,0,1.2);G.friend.rotation.y=-1.2;world.add(G.friend);
 /* bird on a post */
 G.bird=new T.Group();
 var post=new T.Mesh(new T.CylinderGeometry(.07,.09,.7,6),mat(0x7a4a36,.95));post.position.y=.35;post.castShadow=true;G.bird.add(post);
 var bb=new T.Mesh(new T.SphereGeometry(.2,12,8),new T.MeshStandardMaterial({color:0x2fb8d6,roughness:.4,metalness:.08}));bb.position.y=.9;bb.scale.set(1.2,1,1);bb.castShadow=true;G.bird.add(bb);
 var hd=new T.Mesh(new T.SphereGeometry(.12,10,8),bb.material);hd.position.set(.17,1.05,0);G.bird.add(hd);
 var bk=new T.Mesh(new T.ConeGeometry(.045,.14,6),mat(0xffb454,.6));bk.rotation.z=-Math.PI/2;bk.position.set(.3,1.04,0);G.bird.add(bk);
 var tl=new T.Mesh(new T.ConeGeometry(.07,.28,6),bb.material);tl.rotation.z=Math.PI/2;tl.position.set(-.32,.86,0);G.bird.add(tl);
 G.bird.position.set(1.0,0,-.8);G.bird.rotation.y=Math.PI;world.add(G.bird);
 /* bat */
 G.bat=new T.Group();
 var bm=new T.MeshStandardMaterial({color:0x2c2f45,roughness:.6,metalness:.05});
 var bo=new T.Mesh(new T.SphereGeometry(.2,12,8),bm);bo.scale.set(1.2,.8,.8);bo.castShadow=true;G.bat.add(bo);
 var w1=new T.Mesh(new T.ConeGeometry(.35,.12,3),bm);w1.rotation.set(Math.PI/2,0,0);w1.position.set(0,.02,.34);w1.scale.set(1,1,.45);G.bat.add(w1);
 var w2=w1.clone();w2.position.z=-.34;G.bat.add(w2);
 var e1=new T.Mesh(new T.ConeGeometry(.05,.14,4),bm);e1.position.set(.12,.22,.08);G.bat.add(e1);var e2=e1.clone();e2.position.z=-.08;G.bat.add(e2);
 G.bat.position.set(-4.2,1.25,0);G.bat.visible=false;world.add(G.bat);
 /* ripples: one transparent plane, shader draws up to 6 fronts */
 G.uA=[];G.uB=[];for(var q=0;q<6;q++){G.uA.push(new T.Vector4(0,0,-1,0));G.uB.push(new T.Vector4(1,0,0,0))}
 G.rip=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uA:{value:G.uA},uB:{value:G.uB},uWall:{value:1.9},uCol:{value:new T.Color(0xffffff)}},
  vertexShader:'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 vP;uniform vec4 uA[6];uniform vec4 uB[6];uniform float uWall;uniform vec3 uCol;void main(){if(vP.x>uWall)discard;float a=0.;for(int i=0;i<6;i++){vec4 f=uA[i];if(f.z<0.)continue;float d=distance(vP,f.xy);float w=.13;float k=exp(-pow((d-f.z)/w,2.));k+=.45*exp(-pow((d-f.z+.34)/w,2.));float fade=clamp(1.-f.z/uB[i].x,0.,1.);a=max(a,k*f.w*fade);}if(a<.01)discard;gl_FragColor=vec4(uCol,clamp(a,0.,.9));}'});
 var rp=new T.Mesh(new T.PlaneGeometry(60,40),G.rip);rp.rotation.x=-Math.PI/2;rp.position.set(.4,.03,0);rp.renderOrder=2;
 /* plane xy before rotation maps to world x and -z; shader uses plane-local xy: x same, y = -z. Offset handled in uniforms. */
 world.add(rp);G.ripMesh=rp;
 /* finale sparks */
 G.sparkGeo=new T.SphereGeometry(.07,6,4);G.sparks=new T.InstancedMesh(G.sparkGeo,new T.MeshBasicMaterial({color:0xffffff}),24);
 G.sparks.visible=false;G.sparks.frustumCulled=false;world.add(G.sparks);G.sparkV=[];
 for(var sp=0;sp<24;sp++){var a=sp/24*Math.PI*2;G.sparkV.push([Math.cos(a)*(1.2+(sp%3)*.5),2.4+(sp%4)*.5,Math.sin(a)*(1.2+(sp%2)*.6),sp%2?0xffb454:0x58d6ff])}
 var cc=new T.Color();for(var s2=0;s2<24;s2++){G.sparks.setColorAt(s2,cc.setHex(G.sparkV[s2][3]))}
 G.sparks.instanceColor.needsUpdate=true;
 applyTheme();
 canvas.addEventListener('webglcontextlost',function(e){e.preventDefault();setFallback(true)},false);
 canvas.addEventListener('webglcontextrestored',function(){setFallback(false);mark()},false);
}

function applyTheme(){
 var th=Kit.theme.get(),P=PALETTE[th];
 if(R){
  G.scene.background.setHex(P.ground);G.hemi.color.setHex(P.hemiS);G.hemi.groundColor.setHex(P.hemiG);G.hemi.intensity=th==='dark'?1.1:.9;
  G.sun.color.setHex(P.sun);G.sun.intensity=th==='dark'?1.5:2.1;G.fill.color.setHex(P.fill);R.toneMappingExposure=P.exp;
  G.mGround.color.setHex(P.ground);G.mRock.forEach(function(m,i){m.color.setHex(P.rock[i])});
  G.rip.uniforms.uCol.value.setHex(P.ring);
 }
 var top=th==='dark'?'#12293a':'#cfe5f0',low=th==='dark'?'#0b1a26':'#a9cfe1';
 document.body.style.background='linear-gradient('+top+','+low+')';
}

/* ---------- fallback (SVG) ---------- */
function buildFallback(){
 var ns='http://www.w3.org/2000/svg';
 svgFB=document.createElementNS(ns,'svg');svgFB.setAttribute('role','img');svgFB.style.display='none';stage.appendChild(svgFB);
 svgFB.innerHTML='<rect id="fbG" rx="14"/><rect id="fbW" rx="6" fill="#c2552f"/><rect id="fbB" rx="3" fill="#ffb454" opacity="0"/><circle id="fbC" r="13" fill="#ffb454"/><circle id="fbF" r="9" fill="#2fb8d6"/><circle id="fbD" r="9" fill="#2fb8d6"/><g id="fbR" fill="none" stroke="#fff" stroke-width="3"></g>';
}
function setFallback(on){
 S.fallback=on;
 if(!svgFB)buildFallback();
 svgFB.style.display=on?'block':'none';
 if(canvas)canvas.style.visibility=on?'hidden':'visible';
 layout();mark();
}

/* ---------- layout / camera fit ---------- */
function layout(){
 reserveCallout();FREE=fitFree();var W=FREE.W,H=FREE.H;PORTRAIT=!FREE.side&&W<H*1.1;
 if(R){
  R.setPixelRatio(Math.min(devicePixelRatio||1,1.75));R.setSize(W,H,false);canvas.style.width=W+'px';canvas.style.height=H+'px';
  world.rotation.y=PORTRAIT?Math.PI/2:0;world.updateMatrixWorld(true);
  var cam=G.cam;cam.position.set(0,22,17);cam.up.set(0,1,0);cam.lookAt(0,0,0);cam.updateMatrixWorld(true);cam.updateProjectionMatrix();
  var inv=cam.matrixWorldInverse,mn=[1e9,1e9],mx=[-1e9,-1e9],v=new THREE.Vector3();
  [-6.6,7.4].forEach(function(x){[-3.2,3.2].forEach(function(z){[0,2.9].forEach(function(y){
   v.set(x,y,z);world.localToWorld(v);v.applyMatrix4(inv);mn[0]=Math.min(mn[0],v.x);mx[0]=Math.max(mx[0],v.x);mn[1]=Math.min(mn[1],v.y);mx[1]=Math.max(mx[1],v.y)})})});
  var s=Math.min(FREE.w/(mx[0]-mn[0]),FREE.h/(mx[1]-mn[1])),cx=(mn[0]+mx[0])/2,cy=(mn[1]+mx[1])/2,px=FREE.x+FREE.w/2,py=FREE.y+FREE.h/2;
  cam.left=cx-px/s;cam.right=cam.left+W/s;cam.top=cy+py/s;cam.bottom=cam.top-H/s;cam.updateProjectionMatrix();
  G.pxPerUnit=s;
 }
 if(svgFB){svgFB.setAttribute('viewBox','0 0 '+W+' '+H)}
 mark();
}
function fbMap(x,z,y){
 var f=FREE,s=Math.min(PORTRAIT?f.w/6.6:f.w/14.4,PORTRAIT?f.h/14.4:f.h/6.6),cx=f.x+f.w/2,cy=f.y+f.h/2,xc=.4;
 y=y||0;
 if(PORTRAIT)return[cx+z*s,cy-(x-xc)*s-y*s*.3];
 return[cx+(x-xc)*s,cy+z*s-y*s*.3];
}
function project(x,y,z){
 if(S.fallback||!R){var p=fbMap(x,z,y);return{x:p[0],y:p[1]}}
 var v=new THREE.Vector3(x,y,z);world.localToWorld(v);v.project(G.cam);
 return{x:(v.x+1)/2*innerWidth,y:(1-v.y)/2*innerHeight};
}

/* ---------- shouts and ripples ---------- */
function shout(x){
 var a=amp(),r=reach(),d=S.wallX-x,rf=refl();
 S.shouts.push({x:x,z:CHILD_Z,t:0,A:a,R:r,rf:rf,d:d,echoed:false,fHeard:false,bHeard:false,heardAt:0,step:S.step});
 if(S.shouts.length>3)S.shouts.shift();
 Kit.audio.play(S.step===4?'bat':'hear',.9);
 mark();
}
function updateShouts(dt){
 for(var i=S.shouts.length-1;i>=0;i--){
  var s=S.shouts[i];s.t+=dt;var r=C*s.t;
  var back=2*s.d;
  if(!s.echoed&&r>=back&&(back<s.R||s.step!==3)){
   s.echoed=true;S.echoes++;
   if(s.step===S.step){
    if(s.step===0)S.ready[0]=true;
    Kit.audio.play(s.step===4?'bat':'echo',s.rf*s.A);
    flashChild();
   }
  }
  if(s.step===3){
   var fx=-1.6-s.x,fz=1.2-s.z,fd=Math.sqrt(fx*fx+fz*fz);
   if(!s.fHeard&&r>=fd&&fd<s.R){s.fHeard=true;S.heard.friend=true;S.friendT=1.2;Kit.audio.play('hear',.5)}
   var bx=1.0-s.x,bz=-.8-s.z,bd=Math.sqrt(bx*bx+bz*bz);
   if(!s.bHeard&&r>=bd&&bd<s.R){s.bHeard=true;S.heard.bird=true;S.birdT=1.4;S.ready[3]=true;Kit.audio.play('bird',1)}
  }
  if(r>s.R+1.2&&(r>back+2||back>=s.R))S.shouts.splice(i,1);
 }
 if(S.friendT>0)S.friendT-=dt;if(S.birdT>0)S.birdT-=dt;
 if(S.childFlash>0)S.childFlash-=dt;
}
function flashChild(){S.childFlash=.5}

function pushUniforms(){
 var n=0;
 for(var q=0;q<6;q++){G.uA[q].set(0,0,-1,0);G.uB[q].set(1,0,0,0)}
 for(var i=0;i<S.shouts.length&&n<5;i++){
  var s=S.shouts[i],r=C*s.t;
  /* plane local y is minus world z, so negate z */
  G.uA[n].set(s.x-.4,-s.z,r,s.A);G.uB[n].set(s.R,0,0,0);n++;
  if(n<6){
   var mx=2*S.wallX-s.x;
   G.uA[n].set(mx-.4,-s.z,r,s.A*s.rf);G.uB[n].set(s.R,1,0,0);n++;
  }
 }
 G.rip.uniforms.uWall.value=S.wallX-.4-.02;
}

/* ---------- step control ---------- */
var tallest=0;
function reserveCallout(){
 var save=callout.textContent,h=0;
 callout.classList.remove('swap');
 STEPS.forEach(function(s){callout.textContent=s.q+' '+s.b;h=Math.max(h,Math.ceil(callout.getBoundingClientRect().height))});
 callout.textContent=save;callout.style.minHeight=h+'px';
}
function setCtlFromState(){
 var st=S.step;
 if(st===1)S.ctl=Math.round((S.wallX-WALL_MIN)/(WALL_MAX-WALL_MIN)*100);
 if(st===2)S.ctl=Math.round(S.cover*100);
 if(st===3)S.ctl=Math.round(S.voice*100);
 if(st===4)S.ctl=Math.round((S.batX+5)/8.3*100);
 ctl.value=S.ctl;
}
function applyCtl(v,fromUser){
 v=clamp(v,0,100);S.ctl=v;ctl.value=v;var st=S.step;
 if(st===1)S.wallX=WALL_MIN+v/100*(WALL_MAX-WALL_MIN);
 if(st===2)S.cover=v/100;
 if(st===3)S.voice=v/100;
 if(st===4)S.batX=-5+v/100*8.3;
 if(fromUser){
  S.moved+=Math.abs(v-S.lastV);
  if(st===1&&S.moved>=18)S.ready[1]=true;
  if(st===2&&S.cover>=.7)S.ready[2]=true;
  if(st===4&&S.moved>=30)S.ready[4]=true;
 }
 S.lastV=v;
 S.nextShout=Math.min(S.nextShout,S.clock+.35);
 mark();
}
function userTouch(){if(!S.touched){S.touched=true;ctl.classList.remove('cue')}}

function enter(n,instant){
 S.step=n;S.touched=false;S.moved=0;S.demoT=0;
 S.shouts=[];S.heard={friend:false,bird:false};S.done=false;
 if(n===0){S.wallX=1.9}
 if(n===1){S.wallX=1.9;S.cover=0}
 if(n===2){S.wallX=3.2;S.cover=0}
 if(n===3){S.wallX=3.5;S.cover=0;S.voice=0}
 if(n===4){S.wallX=4.3;S.cover=0;S.batX=-4.2}
 setCtlFromState();S.lastV=S.ctl;S.start=S.ctl;
 var d=STEPS[n];
 var go=function(){
  callout.textContent=d.q+' '+d.b;callout.classList.remove('swap');
  hint.textContent=d.h;hint.classList.remove('gone');
  $('ctlrow').style.visibility=d.ctl?'visible':'hidden';
  ctl.setAttribute('aria-label',d.label||'Control');
  ctl.classList.toggle('cue',!!d.ctl&&!RM);
  var kids=progress.children;for(var i=0;i<kids.length;i++)kids[i].className=i<n?'past':i===n?'on':'';
  progress.setAttribute('aria-label','Step '+(n+1)+' of '+N);
 };
 if(instant||RM)go();else{callout.classList.add('swap');setTimeout(go,180)}
 S.nextShout=S.clock+.4;
 if(G.child){G.child.visible=n!==4;G.bat.visible=n===4;G.friend.visible=n===3;G.bird.visible=n===3;}
 sync();mark();
}
function sync(){
 var n=S.step,ready=S.ready[n];
 var showFinale=n===N-1&&S.done;
 btnBack.classList.toggle('gone',n===0||showFinale);
 var nextVisible=ready&&n<N-1;
 btnNext.classList.toggle('gone',!nextVisible);
 actions.classList.toggle('gone',showFinale);
 finale.classList.toggle('gone',!showFinale);
 if(nextVisible&&!btnNext.dataset.lit){btnNext.dataset.lit='1';if(!RM){btnNext.classList.remove('pulse');void btnNext.offsetWidth;btnNext.classList.add('pulse')}}
 if(!nextVisible)delete btnNext.dataset.lit;
 /* the one instruction fades once Next lights */
 if(STEPS[n].ctl&&(nextVisible||showFinale))hint.classList.add('gone');else hint.classList.remove('gone');
 if(n===N-1&&ready&&!S.done){S.done=true;win();sync()}
}
function win(){S.win=RM?0:1.6;Kit.audio.play('win',1);mark();$('callout').textContent='You found it: a wall sends sound back, and the time it takes tells how far away the wall is. Bats do this all night.'}
function goNext(){if(!S.ready[S.step]||S.step>=N-1)return;enter(S.step+1)}
function goBack(){if(S.step<=0)return;S.done=false;enter(S.step-1)}
nextBtn=btnNext;nextBtn.addEventListener('click',goNext);
btnBack.addEventListener('click',goBack);
$('btnAgain').addEventListener('click',function(){S.ready=[false,false,false,false,false];enter(0)});
document.addEventListener('keydown',function(e){
 if(dlg.isOpen())return;
 if(e.key==='ArrowRight'){e.preventDefault();goNext()}
 else if(e.key==='ArrowLeft'){e.preventDefault();goBack()}
});
ctl.addEventListener('input',function(){userTouch();applyCtl(+ctl.value,true)});
ctl.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'||e.key==='ArrowRight')e.stopPropagation&&0});

/* drag on the scene */
var dragging=false;
function groundLocal(ev){
 if(S.fallback||!R){return null}
 var v=new THREE.Vector2(ev.clientX/innerWidth*2-1,-(ev.clientY/innerHeight*2-1)),rc=new THREE.Raycaster();rc.setFromCamera(v,G.cam);
 var pl=new THREE.Plane(new THREE.Vector3(0,1,0),0),pt=new THREE.Vector3();
 if(!rc.ray.intersectPlane(pl,pt))return null;world.worldToLocal(pt);return pt;
}
function dragTo(ev){
 if(!STEPS[S.step].ctl)return;
 var p=groundLocal(ev),st=S.step,v;
 if(!p){
  var r=stage.getBoundingClientRect(),f=PORTRAIT?1-(ev.clientY-FREE.y)/FREE.h:(ev.clientX-FREE.x)/FREE.w;v=clamp(f,0,1)*100;
 }else if(st===1)v=(p.x-WALL_MIN)/(WALL_MAX-WALL_MIN)*100;
 else if(st===2)v=(p.z+3)/6*100;
 else if(st===3)v=(p.x-CHILD_X)/8*100;
 else v=(p.x+5)/8.3*100;
 userTouch();applyCtl(v,true);
}
stage.addEventListener('pointerdown',function(e){dragging=true;try{stage.setPointerCapture(e.pointerId)}catch(x){}dragTo(e)});
stage.addEventListener('pointermove',function(e){if(dragging)dragTo(e)});
['pointerup','pointercancel'].forEach(function(n){stage.addEventListener(n,function(){dragging=false})});

/* ---------- per-frame ---------- */
function demo(dt){
 /* self-running until touched */
 if(S.touched||!STEPS[S.step].ctl)return;
 S.demoT+=dt;var k=(Math.sin(S.demoT*.9)+1)/2,st=S.step;
 if(st===1)applyCtl(25+k*50,false);
 if(st===2)applyCtl(k*60,false);
 if(st===3)applyCtl(k*75,false);
 if(st===4)applyCtl(10+k*55,false);
}
function updateLabels(){
 var st=S.step;
 function put(k,x,y,z,on,txt){
  var el=LAB[k];
  if(txt!=null&&el.textContent!==txt)el.textContent=txt;
  el.classList.toggle('on',!!on);
  if(!on)return;
  var p=project(x,y,z);el.style.transform='translate('+Math.round(p.x)+'px,'+Math.round(p.y)+'px) translate(-50%,-100%)';
 }
 put('you',srcX(),1.9,CHILD_Z,st<=3&&st!==4,null);
 put('wall',S.wallX+.45,2.9,-2.0,st<=1||st===4,null);
 var mid=(srcX()+S.wallX)/2;
 var rd='';
 if(st===1||st===2||st===0){rd=st===2?(S.cover>.5?'Almost no echo':'Echo is loud'):(st===0?'':'Echo after '+echoSec().toFixed(1)+' s')}
 if(st===4){rd='Echo after '+Math.round(dd()*.5*2/340*1000)+' ms'}
 put('read',mid,.1,CHILD_Z+1.7,!!rd&&(st>=1),rd);
 put('blanket',S.wallX-.2,2.7,0,st===2&&S.cover>.05,null);
 put('friend',-1.6,1.7,1.2,st===3,S.friendT>0?'Friend hears':'Friend');
 put('bird',1.0,1.6,-.8,st===3,S.birdT>0?'Bird hears':'Bird');
 put('bat',S.batX,1.8,0,st===4&&innerWidth>=420,null);
}
function updateBlanket(){
 var c=S.cover;G.blanket.visible=S.step===2&&c>.02;
 var len=Math.max(.01,c*6.1);G.blanket.scale.set(1,1,len);G.blanket.position.set(-.04,1.3,-3.05+len/2);
}
function updateSparks(dt){
 if(S.win>0){
  S.win-=dt;var t=1.6-S.win,d=new THREE.Object3D();G.sparks.visible=true;
  for(var i=0;i<24;i++){var v=G.sparkV[i];d.position.set(srcX()*0+-1+v[0]*t*.8,.8+v[1]*t-2.2*t*t,v[2]*t*.6);d.scale.setScalar(Math.max(.01,1-t/1.6));d.updateMatrix();G.sparks.setMatrixAt(i,d.matrix)}
  G.sparks.instanceMatrix.needsUpdate=true;mark();
  if(S.win<=0)G.sparks.visible=false;
 }
}
function renderFB(){
 var $q=function(i){return document.getElementById(i)},f=FREE;
 var s=Math.min(PORTRAIT?f.w/6.6:f.w/14.4,PORTRAIT?f.h/14.4:f.h/6.6);
 var a=fbMap(-6.6,-3.2),b=fbMap(7.4,3.2),g=$q('fbG');
 g.setAttribute('x',Math.min(a[0],b[0]));g.setAttribute('y',Math.min(a[1],b[1]));g.setAttribute('width',Math.abs(b[0]-a[0]));g.setAttribute('height',Math.abs(b[1]-a[1]));g.setAttribute('fill',Kit.theme.get()==='dark'?'#54362f':'#8a5446');
 var w0=fbMap(S.wallX,-3.1),w1=fbMap(S.wallX+.9,3.1),w=$q('fbW');
 w.setAttribute('x',Math.min(w0[0],w1[0]));w.setAttribute('y',Math.min(w0[1],w1[1]));w.setAttribute('width',Math.abs(w1[0]-w0[0]));w.setAttribute('height',Math.abs(w1[1]-w0[1]));
 var c=fbMap(srcX(),CHILD_Z);$q('fbC').setAttribute('cx',c[0]);$q('fbC').setAttribute('cy',c[1]);$q('fbC').setAttribute('r',Math.max(10,s*.3));
 var fr=fbMap(-1.6,1.2),ff=$q('fbF');ff.setAttribute('cx',fr[0]);ff.setAttribute('cy',fr[1]);ff.setAttribute('r',Math.max(8,s*.2));ff.style.display=S.step===3?'':'none';
 var br=fbMap(1.0,-.8),bf=$q('fbD');bf.setAttribute('cx',br[0]);bf.setAttribute('cy',br[1]);bf.setAttribute('r',Math.max(8,s*.2));bf.style.display=S.step===3?'':'none';
 var bl=$q('fbB');
 if(S.step===2&&S.cover>.02){var q0=fbMap(S.wallX-.2,-3.05),q1=fbMap(S.wallX,-3.05+S.cover*6.1);bl.setAttribute('x',Math.min(q0[0],q1[0])-3);bl.setAttribute('y',Math.min(q0[1],q1[1]));bl.setAttribute('width',Math.max(6,Math.abs(q1[0]-q0[0])));bl.setAttribute('height',Math.max(6,Math.abs(q1[1]-q0[1])));bl.setAttribute('opacity','1')}else bl.setAttribute('opacity','0');
 var g2=$q('fbR'),html='';
 S.shouts.forEach(function(sh){
  var r=C*sh.t,fade=Math.max(0,1-r/sh.R);if(fade<=0)return;
  var p=fbMap(sh.x,sh.z);html+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(r*s)+'" opacity="'+(sh.A*fade).toFixed(2)+'"/>';
  var m=fbMap(2*S.wallX-sh.x,sh.z);html+='<circle cx="'+m[0]+'" cy="'+m[1]+'" r="'+(r*s)+'" opacity="'+(sh.A*sh.rf*fade).toFixed(2)+'"/>';
 });
 g2.innerHTML=html;
}
function tick(dt,markDirty,take){
 S.clock+=dt;
 demo(dt);
 updateShouts(dt);
 if(S.clock>=S.nextShout&&!dlg.isOpen()){
  shout(srcX());
  var gap=S.step===4?.7+.12*dd():S.step===3?2.6:Math.max(2.4,echoSec()+1.3);
  S.nextShout=S.clock+gap;
 }
 if(S.shouts.length||S.win>0||S.childFlash>0||S.friendT>0||S.birdT>0||dragging)markDirty();
 var ready=S.ready[S.step];sync();
 if(!take())return;
 updateSparks(dt);
 if(S.fallback||!R){renderFB();updateLabels();return}
 var T=THREE;
 G.wall.position.x=S.wallX;
 G.bat.position.set(S.batX,1.25+Math.sin(S.clock*7)*.05,0);G.bat.children[1].rotation.x=Math.PI/2+Math.sin(S.clock*14)*.35;G.bat.children[2].rotation.x=Math.PI/2-Math.sin(S.clock*14)*.35;
 var sc=1+(S.childFlash>0?.08*Math.sin(S.childFlash*12.5):0);G.child.scale.setScalar(1.3*sc);
 G.bird.position.y=S.birdT>0&&!RM?Math.abs(Math.sin(S.birdT*10))*.12:0;
 G.friend.rotation.z=0;
 updateBlanket();pushUniforms();
 R.render(G.scene,G.cam);
 updateLabels();
}

/* ---------- boot ---------- */
Kit.theme.init(function(){applyTheme();mark()});
var loop=Kit.loop(tick);
mark=loop.mark;
var ok=false;
try{if(window.THREE){build3D();ok=true}}catch(e){ok=false;if(canvas){canvas.style.visibility='hidden'}}
if(!ok){buildFallback();S.fallback=true;svgFB.style.display='block'}
layout();
enter(0,true);
if(ok){canvas.style.visibility='visible'}
addEventListener('resize',function(){layout();mark()});
if(window.visualViewport)visualViewport.addEventListener('resize',function(){layout();mark()});
loop.start();
if(TEST){window.EW={info:function(){return R?{calls:R.info.render.calls,tris:R.info.render.triangles,progs:R.info.programs.length}:null},S:S,project:project,enter:enter,layout:layout,fb:setFallback,cue:Kit.audio.cue,tick:function(n,dt){for(var i=0;i<n;i++){tick(dt,function(){mark()},function(){return true})}}}}
})();
