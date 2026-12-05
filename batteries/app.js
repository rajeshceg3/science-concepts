(() => {
'use strict';
const T=window.THREE_LOCAL, $=id=>document.getElementById(id);
const media=matchMedia('(prefers-reduced-motion: reduce)');
let reduced=media.matches, dirty=true, step=0, ready=false, pending=null, last=performance.now(), clock=0, cueAt=0;
const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=T.SRGBColorSpace;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=2;
$('stage').appendChild(renderer.domElement);renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('role','button');renderer.domElement.setAttribute('aria-describedby','callout hint');renderer.domElement.setAttribute('aria-keyshortcuts','Enter Space');
const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,80);
const hemisphere=new T.HemisphereLight(0xffffff,0x9aa6ad,1.75),key=new T.DirectionalLight(0xffefda,2),fill=new T.DirectionalLight(0xc5e5f1,.85);
key.position.set(-3.6,7,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.5,far:20});key.shadow.bias=-.0004;key.shadow.normalBias=.025;
fill.position.set(4.5,3.5,-2);scene.add(hemisphere,key,fill);
const materials={};
function material(role,opts={}){const m=new T.MeshStandardMaterial({color:LearningTheme.modes[LearningTheme.mode].materials[role]||role,roughness:.58,metalness:0,...opts});(materials[role]||(materials[role]=[])).push(m);return m;}
const wood=material('wood',{roughness:.78}),woodEdge=material('wood',{roughness:.9}),metal=material('metal',{metalness:.72,roughness:.28}),copper=material('copper',{metalness:.72,roughness:.3}),brass=material('brass',{metalness:.58,roughness:.3}),ceramic=material('paper',{roughness:.34}),rubber=material('charcoal',{roughness:.9}),glass=new T.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.16,roughness:.12,metalness:.08,depthWrite:false}),cellGlass=material('blue',{transparent:true,opacity:.23,roughness:.2,depthWrite:false}),white=new T.MeshStandardMaterial({color:0xfff7df,roughness:.35}),wireMaterial=material('copper',{metalness:.45,roughness:.35});
const bench=new T.Group();scene.add(bench);
function mesh(geometry,mat,parent=bench,pos=[0,0,0]){const m=new T.Mesh(geometry,mat);m.position.set(...pos);m.castShadow=!mat.transparent;m.receiveShadow=true;parent.add(m);return m;}
function box(w,h,d,mat,parent=bench,pos){return mesh(new T.BoxGeometry(w,h,d),mat,parent,pos);}
function cylinder(rt,rb,h,mat,parent=bench,pos,segments=40){return mesh(new T.CylinderGeometry(rt,rb,h,segments),mat,parent,pos);}
function sphere(r,mat,parent=bench,pos,w=24,h=16){return mesh(new T.SphereGeometry(r,w,h),mat,parent,pos);}
function ring(radius,tube,mat,parent=bench,pos){const m=mesh(new T.TorusGeometry(radius,tube,8,40),mat,parent,pos);m.rotation.x=Math.PI/2;return m;}
function roundedBox(w,h,d,r){const geometry=new T.BoxGeometry(w,h,d,8,4,8),p=geometry.attributes.position,n=geometry.attributes.normal;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),cx=Math.max(-w/2+r,Math.min(w/2-r,x)),cy=Math.max(-h/2+r,Math.min(h/2-r,y)),cz=Math.max(-d/2+r,Math.min(d/2-r,z));let dx=x-cx,dy=y-cy,dz=z-cz,len=Math.hypot(dx,dy,dz)||1;dx/=len;dy/=len;dz/=len;p.setXYZ(i,cx+dx*r,cy+dy*r,cz+dz*r);n.setXYZ(i,dx,dy,dz);}return geometry;}
const top=mesh(roundedBox(3.75,.13,1.8,.035),wood,bench,[0,-.12,0]);mesh(roundedBox(3.65,.12,1.7,.03),woodEdge,bench,[0,-.24,0]);
for(const x of [-1.58,1.58])for(const z of [-.62,.62]){box(.14,.34,.14,woodEdge,bench,[x,-.4,z]);cylinder(.038,.038,.012,metal,bench,[x,-.047,z],16);box(.045,.006,.008,rubber,bench,[x,-.038,z]);}
// A small joined tray and clamp give the circuit a real working surface.
box(.62,.035,.72,ceramic,bench,[-1.03,-.035,0]);box(.72,.04,.78,ceramic,bench,[1.05,-.03,0]);
function makeCell(){const group=new T.Group();bench.add(group);
 const base=cylinder(.29,.31,.12,copper,group,[0,.08,0]);ring(.284,.026,metal,group,[0,.145,0]);
 const sleeve=cylinder(.285,.285,1.15,cellGlass,group,[0,.76,0],48);
 const coreMat=new T.MeshStandardMaterial({color:0xe8b044,emissive:0x7d4207,emissiveIntensity:.16,roughness:.4});
 const core=cylinder(.216,.216,1.03,coreMat,group,[0,.72,0],40);
 const plateMat=material('charcoal',{metalness:.3,roughness:.58});
 for(let j=0;j<12;j++)cylinder(.223,.223,.014,plateMat,group,[0,.27+j*.079,0],40);
 const cap=cylinder(.29,.29,.11,copper,group,[0,1.39,0]);ring(.278,.023,metal,group,[0,1.33,0]);
 const shoulder=cylinder(.19,.25,.08,metal,group,[0,1.48,0]);const terminal=cylinder(.1,.1,.11,brass,group,[0,1.56,0]);
 for(const y of [.22,1.23])ring(.286,.015,copper,group,[0,y,0]);
 // Molded terminal signs are geometry, not a tiny texture label.
 box(.17,.035,.022,white,group,[0,1.4,.296]);box(.035,.16,.023,white,group,[0,1.4,.3]);box(.17,.035,.022,white,group,[0,.08,.32]);
 const led=sphere(.035,white,group,[.14,.23,.28],12,8);const shellAccent=box(.07,.83,.018,metal,group,[-.235,.73,.16]);
 const plusMat=new T.MeshBasicMaterial({color:0xff9a3c}),minusMat=new T.MeshBasicMaterial({color:0x3f8fd8});const plusDots=[],minusDots=[];
 for(let j=0;j<8;j++){const a=j/8*Math.PI*2;const p=sphere(.036,plusMat,group,[Math.cos(a)*.252,1.16+(j%2)*.09,Math.sin(a)*.252],10,8),m=sphere(.036,minusMat,group,[Math.cos(a+.4)*.252,.36-(j%2)*.09,Math.sin(a+.4)*.252],10,8);p.castShadow=m.castShadow=false;plusDots.push(p);minusDots.push(m);}
 return {group,core,coreMat,terminal,sleeve,cap,base,led,plusDots,minusDots};}
const cell=makeCell();cell.group.position.set(-1.03,0,0);const spare=makeCell();spare.group.position.set(-1.65,.03,.62);spare.group.scale.setScalar(.62);spare.group.visible=false;
const lamp=new T.Group();lamp.position.set(1.05,0,0);bench.add(lamp);
cylinder(.29,.34,.1,ceramic,lamp,[0,.07,0]);ring(.278,.024,white,lamp,[0,.125,0]);cylinder(.22,.25,.17,ceramic,lamp,[0,.2,0]);
cylinder(.175,.175,.26,metal,lamp,[0,.4,0]);for(let i=0;i<5;i++)ring(.174,.018,metal,lamp,[0,.3+i*.045,0]);
const glassBulb=sphere(.36,glass,lamp,[0,.95,0],32,24);glassBulb.scale.set(1,1.22,1);
const neck=cylinder(.14,.165,.22,glass,lamp,[0,.6,0]);
const leadA=cylinder(.012,.012,.42,metal,lamp,[-.095,.72,0],12),leadB=cylinder(.012,.012,.42,metal,lamp,[.095,.72,0],12);
const filamentMat=new T.MeshStandardMaterial({color:0x98642e,emissive:0xff9b32,emissiveIntensity:0,roughness:.4,metalness:.3});
const coilPoints=[];for(let i=0;i<=70;i++){const u=i/70;coilPoints.push(new T.Vector3(-.12+u*.24,.98+Math.sin(u*Math.PI*12)*.035,Math.cos(u*Math.PI*12)*.035));}
mesh(new T.TubeGeometry(new T.CatmullRomCurve3(coilPoints),70,.008,6,false),filamentMat,lamp);
const glow=new T.PointLight(0xffc06b,0,4,2);glow.position.set(0,.98,.03);lamp.add(glow);
for(const x of [-.24,.24]){const screw=cylinder(.035,.035,.015,metal,lamp,[x,.13,.12],12);box(.04,.005,.009,rubber,lamp,[x,.14,.12]);}
const bulbContact=cylinder(.044,.044,.12,copper,lamp,[.19,.42,0],16);bulbContact.rotation.z=Math.PI/2;cylinder(.055,.055,.06,copper,lamp,[0,.27,0],16);
const wireGroup=new T.Group();bench.add(wireGroup);
function curve(points){return new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)),false,'catmullrom',.24);}
const firstCurve=curve([[-1.03,1.62,0],[-1.03,1.91,0],[-.55,2.04,0],[.55,1.83,0],[1.34,.95,0],[1.24,.42,0]]);
const stackedCurve=curve([[-1.03,3.21,0],[-1.03,3.45,0],[-.55,3.5,0],[.8,2.7,0],[1.3,.95,0],[1.24,.42,0]]);
const returnCurve=curve([[1.05,.27,0],[1.45,.24,.16],[1.58,.1,.62],[.55,.05,.7],[-.7,.05,.7],[-1.03,.1,.28],[-1.03,.13,0]]);
const bulbCurve=curve([[1.24,.42,0],[1.12,.49,0],[.955,.53,0],[.955,.98,0],[1.05,1.015,.03],[1.145,.98,0],[1.145,.53,0],[1.05,.38,0],[1.05,.27,0]]);
function makeWire(path){const geo=new T.TubeGeometry(path,88,.032,8,false),m=mesh(geo,wireMaterial,wireGroup);m.visible=false;return{geo,mesh:m,total:geo.index.count};}
const wireA=makeWire(firstCurve),wireASeries=makeWire(stackedCurve),wireB=makeWire(returnCurve);
const looseA=sphere(.062,copper,bench,[-.72,1.71,0],16,12),looseB=sphere(.062,copper,bench,[1.46,.24,.2],16,12);
const aStub=cylinder(.038,.038,.35,copper,bench,[-.89,1.62,0],16);aStub.rotation.z=-Math.PI/3;
const bStub=cylinder(.038,.038,.31,copper,bench,[1.35,.24,.13],16);bStub.rotation.z=Math.PI/2;
const dots=[];const dotMaterial=new T.MeshBasicMaterial({color:0xffce68});for(let i=0;i<12;i++){const d=sphere(.032,dotMaterial,wireGroup,[0,0,0],10,8);d.visible=false;dots.push(d);}
const plug=new T.Group();plug.position.set(-1.55,.18,.6);bench.add(plug);plug.visible=false;plug.scale.setScalar(1.6);
box(.24,.23,.17,ceramic,plug,[0,0,0]);for(const x of [-.06,.06])box(.027,.16,.035,metal,plug,[x,.18,0]);ring(.08,.023,rubber,plug,[0,-.13,0]);
const chargerCord=makeWire(curve([[-1.55,.1,.6],[-1.7,-.01,.4],[-1.2,.02,-.45],[-.7,.1,-.5]]));chargerCord.mesh.visible=false;
// Quiet context, no horizon strip or decorative UI.
const moteGeo=new T.BufferGeometry(),motePositions=new Float32Array(72);for(let i=0;i<24;i++){motePositions[i*3]=(i%6-2.5)*.7;motePositions[i*3+1]=.3+Math.floor(i/6)*.65;motePositions[i*3+2]=-.65-(i%3)*.17;}moteGeo.setAttribute('position',new T.Float32BufferAttribute(motePositions,3));
const moteMat=new T.PointsMaterial({color:0xb4a28b,size:.012,transparent:true,opacity:.25,depthWrite:false});const motes=new T.Points(moteGeo,moteMat);scene.add(motes);
const cueMat=new T.MeshBasicMaterial({color:0x4a9399,transparent:true,opacity:.62,depthWrite:false,depthTest:false});const cue=ring(.39,.04,cueMat,bench,[0,0,0]);cue.castShadow=false;cue.renderOrder=999; /* gate fix7: a thicker ring reads at 568x320 */
/* v9 step visuals: each step gets its own picture */
const gauge=new T.Group();bench.add(gauge);gauge.position.set(-1.78,0,-.3);
box(.2,1.3,.12,metal,gauge,[0,.65,0]);const gaugeSlot=box(.13,1.2,.07,rubber,gauge,[0,.65,.03]);
const gaugeFillMat=new T.MeshBasicMaterial({color:0xf0a63c});const gaugeFill=box(.11,1,.05,gaugeFillMat,gauge,[0,.1,.08]);gaugeFill.geometry.translate(0,.5,0);gaugeFill.position.set(0,.05,.07);gaugeFill.castShadow=false;
const pushGroup=new T.Group();bench.add(pushGroup);pushGroup.position.set(-.18,0,.5);
const pushMat=new T.MeshBasicMaterial({color:0x2f9fb0});const pushBlocks=[0,1].map(i=>{const b=box(.2,.2,.2,pushMat,pushGroup,[0,.15+i*.24,0]);b.castShadow=false;return b;});
const breakMat=new T.MeshBasicMaterial({color:0xd9453a,depthTest:false,transparent:true});const breakMark=new T.Group();bench.add(breakMark);breakMark.renderOrder=998;
for(const r of [Math.PI/4,-Math.PI/4]){const b=new T.Mesh(new T.BoxGeometry(.34,.07,.03),breakMat);b.rotation.z=r;b.renderOrder=998;breakMark.add(b);}breakMark.position.set(1.46,.62,.2);breakMark.visible=false;
const lensGroup=new T.Group();bench.add(lensGroup);lensGroup.position.set(.8,2.75,.45);lensGroup.scale.setScalar(1.5);lensGroup.visible=false;
const lensRing=new T.Mesh(new T.TorusGeometry(.62,.035,8,48),new T.MeshBasicMaterial({color:0x4a9399}));lensGroup.add(lensRing);
const lensDisc=new T.Mesh(new T.CylinderGeometry(.6,.6,.01,40),new T.MeshBasicMaterial({color:0x10202a,transparent:true,opacity:.78}));lensDisc.rotation.x=Math.PI/2;lensDisc.position.z=-.02;lensGroup.add(lensDisc);
const bigCoilPts=[];for(let i=0;i<=80;i++){const u=i/80;bigCoilPts.push(new T.Vector3(-.5+u,Math.sin(u*Math.PI*10)*.12*Math.min(1,Math.min(u,1-u)*8),0));}
const bigCoilMat=new T.MeshBasicMaterial({color:0x8a7a6a});const bigCoil=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(bigCoilPts),160,.026,6,false),bigCoilMat);bigCoil.position.z=.02;lensGroup.add(bigCoil);
const lensDots=[];for(let i=0;i<14;i++){const d=new T.Mesh(new T.SphereGeometry(.036,10,8),new T.MeshBasicMaterial({color:0xffce68}));d.position.z=.06;lensGroup.add(d);lensDots.push(d);}
const sparkMat=new T.MeshBasicMaterial({color:0xfff0b0,transparent:true,opacity:.9});const sparks=[];for(let i=0;i<10;i++){const d=new T.Mesh(new T.SphereGeometry(.022,8,6),sparkMat);d.position.z=.08;lensGroup.add(d);sparks.push(d);}
const bigCoilCurve=new T.CatmullRomCurve3(bigCoilPts);
let viewport={top:86,height:500,width:390};let viewTarget=new T.Vector3();let cameraTarget=new T.Vector3(0,1.05,0),cameraPos=new T.Vector3(3.7,3.1,7.2);
function resize(){const top=Math.ceil($('hud').getBoundingClientRect().bottom+12),bottom=Math.ceil($('dock').getBoundingClientRect().height+6);const dr=$('dock').getBoundingClientRect(),side=dr.width<innerWidth*.9;if(side){const t2=Math.ceil($('hud').getBoundingClientRect().bottom+4);viewport={top:t2,height:Math.max(100,innerHeight-t2-8),width:Math.max(100,Math.floor(dr.left))};}else viewport={top,height:Math.max(100,innerHeight-top-bottom),width:innerWidth};renderer.setSize(innerWidth,innerHeight);camera.aspect=viewport.width/viewport.height;camera.updateProjectionMatrix();frameCamera(true);dirty=true;}
function frameCamera(instant=false){
 const oldPosition=camera.position.clone(),oldRotation=camera.quaternion.clone();
 const FOC=[{cx:-.2,hw:2.12,yh:1.85},{cx:0,hw:2.12,yh:2.15},{cx:0,hw:2.12,yh:2.15},{cx:0,hw:2.25,yh:3.75},{cx:0,hw:2.12,yh:3.65},{cx:0,hw:2.12,yh:3.65},{cx:0,hw:2.12,yh:3.65}][step];
 const fov=Math.tan(camera.fov*Math.PI/360),yl=-.6;
 const pts=[];for(const x of [FOC.cx-FOC.hw+.1,FOC.cx+FOC.hw-.1])for(const y of [yl,FOC.yh])for(const z of [-1,1])pts.push(new T.Vector3(x,y,z));
 const tgt=new T.Vector3(FOC.cx,(yl+FOC.yh)/2,.1);let distance=2;
 const place=()=>{const el=camera.aspect<.75?.5:.21;cameraPos.set(tgt.x+distance*.18,tgt.y+distance*el,tgt.z+distance);camera.position.copy(cameraPos);camera.lookAt(tgt);camera.updateMatrixWorld();};
 const bbox=()=>{let x0=9,x1=-9,y0=9,y1=-9;for(const p of pts){const v=p.clone().project(camera);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);}return{x0,x1,y0,y1};};
 for(let pass=0;pass<3;pass++){
  distance=2;for(let j=0;j<120;j++){place();const bb=bbox();if(Math.max(Math.abs(bb.x0),Math.abs(bb.x1))<=.97&&Math.max(Math.abs(bb.y0),Math.abs(bb.y1))<=.97)break;distance*=1.04;}
  const bb=bbox(),mx=(bb.x0+bb.x1)/2,my=(bb.y0+bb.y1)/2;
  const right=new T.Vector3().setFromMatrixColumn(camera.matrixWorld,0),up=new T.Vector3().setFromMatrixColumn(camera.matrixWorld,1);
  tgt.addScaledVector(right,mx*distance*fov*camera.aspect).addScaledVector(up,my*distance*fov);
 }
 distance=2;for(let j=0;j<120;j++){place();const bb=bbox();if(Math.max(Math.abs(bb.x0),Math.abs(bb.x1))<=.97&&Math.max(Math.abs(bb.y0),Math.abs(bb.y1))<=.97)break;distance*=1.04;}
 cameraTarget.copy(tgt);
 if(instant||reduced){viewTarget.copy(cameraTarget);camera.position.copy(cameraPos);camera.lookAt(viewTarget);}
 else{camera.position.copy(oldPosition);camera.quaternion.copy(oldRotation);}
 camera.updateMatrixWorld();dirty=true;
}
function project(v){v=v.clone().project(camera);return{x:(v.x*.5+.5)*viewport.width,y:viewport.top+(-v.y*.5+.5)*viewport.height};}
const ray=new T.Raycaster(),pointer=new T.Vector2();
const model={energy:1,wireA:0,wireB:0,lit:0,series:false,mount:0,phase:0,heat:0,pulse:0,charging:false};
const completed=Array(7).fill(false);
const lesson=[
 {question:'Your torch lights instantly. Where was its energy waiting?',answer:'The store is inside. Orange charge piles at the top end, blue at the bottom. That split is the push.',target:'battery'},
 {question:'Here is a wire. If we connect it to the bulb, will it light?',answer:'One wire is not enough. The red cross marks the break, so the charge cannot go round.',target:'wireA'},
 {question:'The bulb is still dark. What if the wire came all the way back?',answer:'A complete circuit lets charge keep moving through the bulb and back to the battery.',target:'wireB'},
 {question:"Where does the light's energy come from?",answer:'Zoom in: charge squeezes through the thin coil, which heats and glows. The energy comes from the battery.',target:'bulb'},
 {question:'Would two batteries give this bulb a stronger push?',answer:'Two stacked pushes are bigger than one. Charge flows faster and the bulb is brighter.',target:'spare'},
 {question:'Can the light keep shining forever?',answer:'The store drains and the push fades. The charge is still in the wire, it just stops moving.',target:'battery'},
 {question:'Can we put the energy back?',answer:'The charger pushes charge back the other way. The store fills up, ready to shine again.',target:'plug'}
];
function setReady(value){ready=value;$('btnNext').style.visibility=value?'visible':'hidden';$('btnNext').classList.toggle('ready',value);$('hint').classList.toggle('done',value);dirty=true;}
function finish(){completed[step]=true;setReady(true);$('callout').textContent=lesson[step].answer;if(step===6)$('btnNext').textContent='Light it again';cue.visible=false;dirty=true;}
function beginAction(){if(ready||pending)return;const durations=[.5,.9,.9,.65,.9,2.1,1.5];pending={elapsed:reduced?-.15:-.55,duration:reduced?.001:durations[step]};model.pulse=1;cue.visible=false;dirty=true;}
function showStep(next){step=next;pending=null;model.energy=step===6?0:1;model.wireA=step>=2?1:0;model.wireB=step>=3?1:0;model.series=step>=5;model.mount=step>=5?1:0;model.lit=step>=3&&step<6?(step>=5?1.6:1):0;model.heat=0;model.pulse=0;model.charging=false;model.phase=0;
 spare.group.visible=step>=4;plug.visible=step===6;chargerCord.mesh.visible=step===6;chargerCord.geo.setDrawRange(0,chargerCord.total);$('progress').innerHTML=lesson.map((_,i)=>'<i class="'+(i===step?'on':i<step?'past':'')+'"></i>').join('');$('progress').setAttribute('aria-label','Step '+(step+1)+' of '+lesson.length);$('callout').textContent=lesson[step].question;$('hint').textContent='';/* no instruction text: the pulsing ring on the target carries it */renderer.domElement.setAttribute('aria-label',lesson[step].question);$('btnBack').style.visibility=step===0?'hidden':'visible';const done=completed[step]===true;if(done){$('callout').textContent=lesson[step].answer;$('btnNext').textContent=step===6?'Light it again':'Next';setReady(true);cue.visible=false;}else{$('btnNext').textContent='Next';setReady(false);cue.visible=false;cueAt=clock+(reduced?.9:1.5);}frameCamera(reduced);updateModel(0);dirty=true;}
function reset(){completed.fill(false);showStep(0);}
function targetPosition(){switch(lesson[step].target){case'battery':return new T.Vector3(-1.03,step===5?2.35:.8,.24);case'wireA':return looseA.getWorldPosition(new T.Vector3());case'wireB':return looseB.getWorldPosition(new T.Vector3());case'bulb':return new T.Vector3(1.05,.98,0);case'spare':return spare.group.localToWorld(new T.Vector3(0,.8,0));case'plug':return plug.getWorldPosition(new T.Vector3());}}
function updateModel(dt){if(pending){pending.elapsed+=dt;const u=Math.max(0,Math.min(1,pending.elapsed/pending.duration)),ease=u*u*(3-2*u);
 if(step===0)model.pulse=1-ease;
 if(step===1)model.wireA=ease;
 if(step===2){model.wireA=1;model.wireB=ease;model.lit=ease;}
 if(step===3){model.lit=1+.45*Math.sin(ease*Math.PI);model.heat=ease;}
 if(step===4){model.mount=ease;if(u===1){model.series=true;model.lit=1.6;}}
 if(step===5){model.energy=1-ease;model.lit=1.6*(1-ease);}
 if(step===6){model.energy=ease;model.lit=0;model.charging=true;}
 if(u===1){pending=null;finish();}
 }
 cell.group.scale.setScalar(1+(reduced?0:model.pulse*.035));
 {const e=model.energy,pk=1+(reduced?0:model.pulse*.5);for(const c of [cell,spare]){c.plusDots.forEach(d=>{d.visible=e>.03;d.scale.setScalar(Math.max(.01,e*pk));});c.minusDots.forEach(d=>{d.visible=e>.03;d.scale.setScalar(Math.max(.01,e*pk));});}
 gauge.visible=step===0||step>=4;gaugeFill.scale.y=Math.max(.001,1.15*e);gaugeFillMat.color.setRGB(.94*(.4+.6*e),.65*(.35+.65*e),.24*e);
 const blocks=model.series?2:1+model.mount;pushGroup.visible=step!==6&&step!==5||e>.02;pushGroup.visible=step<=5;
 pushBlocks.forEach((b,i)=>{const on=i===0?1:(step>=4?(step===4?model.mount:1):0);b.visible=on>.01&&e>.02;b.scale.setScalar(Math.max(.01,on*(.5+.5*e)));b.position.y=.15+i*.24+(i===1?(1-on)*.5:0);});
 breakMark.visible=(step===1&&model.wireA>.98)||(step===2&&model.wireB<.98);if(breakMark.visible){breakMark.lookAt(camera.position);const bp=1+(reduced?0:Math.sin(clock*4)*.12);breakMark.scale.setScalar(bp);}
 lensGroup.visible=step===3;if(step===3){lensGroup.lookAt(camera.position);const h=model.heat;bigCoilMat.color.setRGB(.54+.46*h,.48+.24*h-.1*h*h,.42-.3*h+.5*h*h*.3);
  lensDots.forEach((d,i)=>{const u=(model.phase*2.5+i/lensDots.length)%1;const sq=u>.28&&u<.72;const p=bigCoilCurve.getPointAt(u);d.position.set(p.x,p.y+.0,.06);d.scale.setScalar(sq?.8:1.1);d.visible=model.wireB>.98;});
  sparks.forEach((d,i)=>{const u=(clock*.7+i/sparks.length)%1;const a=(i/sparks.length)*Math.PI*2;const r=.18+u*.4;d.position.set(Math.cos(a)*r,Math.sin(a)*r*.9+.02,.08);d.visible=h>.15&&!reduced||h>.15&&i%2===0;d.scale.setScalar(Math.max(.01,(1-u)*h*1.3));}); }
 }
 for(const c of [cell,spare]){c.core.scale.y=1;c.core.position.y=.72;c.coreMat.color.setRGB(.28+.63*model.energy,.3+.39*model.energy,.29-.08*model.energy);c.coreMat.emissiveIntensity=.02+model.energy*.18;}
 spare.group.position.set(-1.65+.62*model.mount,.03+1.565*model.mount,.62*(1-model.mount));spare.group.scale.setScalar(.62+.38*model.mount);
 const series=model.series;for(const [wire,active]of [[wireA,!series],[wireASeries,series]]){wire.mesh.visible=active&&model.wireA>.001;wire.geo.setDrawRange(0,Math.floor(wire.total*model.wireA));}wireB.mesh.visible=model.wireB>.001;wireB.geo.setDrawRange(0,Math.floor(wireB.total*model.wireB));looseA.visible=aStub.visible=model.wireA<.01;looseB.visible=bStub.visible=model.wireB<.98;
 const brightness=model.lit;glow.intensity=brightness*1.9;filamentMat.emissiveIntensity=brightness*2.2;filamentMat.color.set(brightness>.05?0xffcb79:0x98642e);glass.opacity=.13+brightness*.045;
 const active=model.wireA>.98;const closed=model.wireB>.98;const looping=closed;const path=series?stackedCurve:firstCurve;
 if(!reduced&&looping&&model.energy>.01){const sp=(series?.16:.10)*Math.min(1,Math.sqrt(model.energy)*1.1)*(model.charging?-1:1);model.phase=(model.phase+dt*sp+1)%1;}
 dots.forEach((d,i)=>{d.visible=active&&(model.energy>.01||closed);if(!d.visible)return;let u;if(looping){u=(model.phase+i/dots.length)%1;if(u<.48)d.position.copy(path.getPointAt(u/.48));else if(u<.64)d.position.copy(bulbCurve.getPointAt((u-.48)/.16));else d.position.copy(returnCurve.getPointAt((u-.64)/.36));}else{u=.98-i*.025;d.position.copy(path.getPointAt(Math.max(0,u)));}d.scale.setScalar(looping?1.7:1.3);dotMaterial.color.set(model.energy>.15?0xffce68:0x8b97a0);});
 cue.visible=!ready&&!pending&&clock>=cueAt;if(cue.visible){const point=targetPosition();cue.position.copy(point);const small=lesson[step].target==='wireA'||lesson[step].target==='wireB'||lesson[step].target==='plug';if(small){cue.lookAt(camera.position); /* gate fix8: face-on, not edge-on */}else{cue.rotation.set(Math.PI/2,0,0);}const size=small?.7:1; /* small targets keep the ring readable */cue.scale.setScalar(size*(reduced?1:1+Math.sin(clock*2.6)*.1));cue.material.opacity=Math.min(1,(clock-cueAt)/.6)*(reduced?.8:(small?.9:.78)+Math.sin(clock*2.6)*.12); /* the ring is the instruction: it must read at a glance */}
 motes.visible=!reduced;if(!reduced)motes.position.y=Math.sin(clock*.17)*.03;
}
LearningTheme.bind('#btnTheme');
LearningTheme.bindScene({scene,renderer,hemisphere,key,fill,materials,update(state){moteMat.color.set(state.mode==='light'?0x8a7254:0xc4dbe6);cueMat.color.set(state.mode==='light'?0x286f7a:0x9ddce8);dirty=true;}});
$('btnNext').addEventListener('click',()=>{if(!ready)return;if(step===6)reset();else showStep(step+1);});$('btnBack').addEventListener('click',()=>{if(step>0)showStep(step-1);});
function closeSheet(){$('sheet').hidden=true;$('btnInfo').focus();}
$('btnInfo').addEventListener('click',()=>{$('sheet').hidden=false;$('sheetBody').scrollTop=0;$('aboutTitle').focus({preventScroll:true});});$('btnCloseSheet').addEventListener('click',closeSheet);$('sheet').addEventListener('click',e=>{if(e.target===$('sheet'))closeSheet();});$('btnReset').addEventListener('click',()=>{reset();closeSheet();});
addEventListener('keydown',e=>{if(!$('sheet').hidden&&e.key==='Tab'){const buttons=[...$('sheetCard').querySelectorAll('button')],first=buttons[0],last=buttons[buttons.length-1];if(e.shiftKey&&(document.activeElement===first||document.activeElement===$('aboutTitle'))){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}return;}if(e.key==='Escape')closeSheet();if(!$('sheet').hidden||e.repeat||e.target.closest('button,input,textarea,select'))return;if(e.target===renderer.domElement&&(e.key==='Enter'||e.key===' ')){e.preventDefault();beginAction();return;}if(e.shiftKey||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='ArrowRight'&&ready&&step!==lesson.length-1){e.preventDefault();$('btnNext').click();}if(e.key==='ArrowLeft'&&step>0){e.preventDefault();showStep(step-1);}});
renderer.domElement.addEventListener('pointerdown',event=>{if(ready||pending||!$('sheet').hidden)return;if(event.clientY<viewport.top||event.clientY>viewport.top+viewport.height||event.clientX>viewport.width)return;const point=project(targetPosition());const radius=['wireA','wireB','plug'].includes(lesson[step].target)?32:24;pointer.set(event.clientX/viewport.width*2-1,-(event.clientY-viewport.top)/viewport.height*2+1);ray.setFromCamera(pointer,camera);const groups={battery:step===5?[cell.group,spare.group]:[cell.group],wireA:[looseA,aStub],wireB:[looseB,bStub],bulb:[lamp],spare:[spare.group],plug:[plug]};if(ray.intersectObjects(groups[lesson[step].target],true).length||Math.hypot(event.clientX-point.x,event.clientY-point.y)<=radius)beginAction();});
media.addEventListener('change',event=>{reduced=event.matches;frameCamera(true);dirty=true;});addEventListener('resize',resize);new ResizeObserver(resize).observe($('dock'));new ResizeObserver(resize).observe($('hud'));
function render(now){requestAnimationFrame(render);const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;clock+=dt;if(reduced&&!ready&&!pending&&clock>=cueAt&&clock-cueAt<.8)dirty=true; /* RM: wake the renderer when the cue window opens, through the fade */if(!reduced||pending||dirty){updateModel(dt);if(!reduced){camera.position.lerp(cameraPos,Math.min(1,dt*4));viewTarget.lerp(cameraTarget,Math.min(1,dt*4));camera.lookAt(viewTarget);}renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight);renderer.clear();renderer.setViewport(0,innerHeight-viewport.top-viewport.height,viewport.width,viewport.height);renderer.setScissor(0,innerHeight-viewport.top-viewport.height,viewport.width,viewport.height);renderer.setScissorTest(true);renderer.render(scene,camera);dirty=false;}}
resize();showStep(0);requestAnimationFrame(render);
window.__battery={get step(){return step;},get state(){return{energy:model.energy,wireA:model.wireA,wireB:model.wireB,series:model.series,lit:model.lit,phase:model.phase};},target(){return project(targetPosition());},viewport(){return{...viewport};},reset,stats(){return{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};},motion(){return{phase:model.phase,moteY:motes.position.y,camera:camera.position.toArray()};}};
})();
