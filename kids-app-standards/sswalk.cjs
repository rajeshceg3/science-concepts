const{chromium}=require('/tmp/ft/pw/node_modules/playwright-core');
const http=require('http'),fs=require('fs'),path=require('path');
const srv=http.createServer((q,r)=>{let p=path.join('/tmp/bk/ss',q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';try{const d=fs.readFileSync(p);r.setHeader('content-type',{'.js':'text/javascript','.css':'text/css','.html':'text/html'}[path.extname(p)]||'text/plain');r.end(d)}catch(e){r.statusCode=404;r.end()}}).listen(0);
(async()=>{const[w,h]=[+process.argv[2],+process.argv[3]];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
const pg=await(await b.newContext({viewport:{width:w,height:h},isMobile:w<700,hasTouch:w<700})).newPage();
const errs=[];pg.on('pageerror',e=>errs.push(String(e).slice(0,120)));
await pg.goto(`http://localhost:${srv.address().port}/?beat=0`,{waitUntil:'networkidle'});await pg.waitForTimeout(1500);
const scr=(expr)=>pg.evaluate(expr);
const wp=(obj)=>pg.evaluate(o=>{const e=__bridge.bridge[o].matrixWorld.elements;const p=__bridge.project(e[12],e[13],e[14]);return{x:p.x??p[0],y:p.y??p[1]}},obj);
const tap=async(p)=>{await pg.mouse.move(p.x,p.y);await pg.mouse.down();await pg.waitForTimeout(60);await pg.mouse.up();await pg.waitForTimeout(400)};
const nd=()=>pg.evaluate(()=>__bridge.nextDisabled());
const step=()=>pg.evaluate(()=>__bridge.step);
const next=async()=>{await pg.evaluate(()=>document.getElementById('btnNext').click());await pg.waitForTimeout(900)};
const waitDone=async(t)=>{for(let i=0;i<t;i++){await pg.waitForTimeout(500);if(!(await nd()))return true}return false};
const shot=async(t)=>pg.screenshot({path:`/downloads/ss6-${w}x${h}-${t}.png`});
const log=async(t)=>console.log(t,'step',await step(),'nextDisabled',await nd());
// d0
console.log('d0 peg-free start');await log('d0');
let s=await wp('stringHit');console.log('string at',JSON.stringify(s));
await shot('s0');await tap(s);
if(!(await waitDone(24))){console.log('FAIL d0 did not complete')}else{await next()}
// d1: must NOT complete before a fresh pluck
await pg.waitForTimeout(400);const early=await nd();console.log('d1 before pluck nextDisabled',early?'OK(gated)':'FAIL(completed with no input)');
await shot('s1');s=await wp('stringHit');await tap(s);
if(!(await waitDone(30))){console.log('FAIL d1 not done after pluck')}else{await next()}
// d2: drag peg right
const peg=await wp('pegHit');console.log('peg at',JSON.stringify(peg),'viewport',w,'x',h,'insideX',peg.x>24&&peg.x<w-24?'OK':'FAIL clipped');
await shot('s2-pre');
const t0=await pg.evaluate(()=>__bridge.bridge.getTension());
await pg.mouse.move(peg.x,peg.y);await pg.mouse.down();for(let i=1;i<=8;i++){await pg.mouse.move(peg.x+i*12,peg.y);await pg.waitForTimeout(40)}await pg.mouse.up();await pg.waitForTimeout(600);
const t1=await pg.evaluate(()=>__bridge.bridge.getTension());
console.log('tension',t0,'->',t1,t1>=1.55?'OK raised':'FAIL drag');
await shot('s2-drag');
if(!(await waitDone(16))){console.log('FAIL d2 not done')}else{await next()}
// d3: soft tap then hard swipe on string
s=await wp('stringHit');await shot('s3');
await tap(s);await pg.waitForTimeout(300);
await pg.mouse.move(s.x-40,s.y);await pg.mouse.down();for(let i=1;i<=6;i++){await pg.mouse.move(s.x-40+i*20,s.y);await pg.waitForTimeout(30)}await pg.mouse.up();await pg.waitForTimeout(800);
if(!(await waitDone(16))){console.log('FAIL d3 not done')}else{await next()}
// d4: tap string while singing
await pg.waitForTimeout(600);s=await wp('stringHit');await shot('s4');await tap(s);if(!(await waitDone(16))){console.log('FAIL d4 not done')}else{await next()}
// d5: box twice
const bx=await wp('boxHit');await shot('s5');await tap(bx);await pg.waitForTimeout(400);await tap(bx);await pg.waitForTimeout(600);if(!(await waitDone(16))){console.log('FAIL d5 not done')}else{await next()}
// d6: cards in order
await shot('s6');
for(let want=0;want<4;want++){
const cp=await pg.evaluate(w=>{const K=__bridge.bridge;const c=K.cards.find(c=>c.userData.ci===w);
const e=c.userData.hit.matrixWorld.elements;const p=__bridge.project(e[12],e[13],e[14]);
const cw=new (K.cue.position.constructor)();K.cue.getWorldPosition(cw);const pc=__bridge.project(cw.x,cw.y,cw.z);
return{x:p.x??p[0],y:p.y??p[1],cuex:pc.x??pc[0],cuey:pc.y??pc[1],vis:K.cue.visible}},want);
const d=Math.hypot(cp.x-cp.cuex,cp.y-cp.cuey);
console.log(`pick want${want} cue dist ${Math.round(d)}px vis ${cp.vis}`,d<=6&&cp.vis?'OK':'FAIL cue');
await tap({x:cp.x,y:cp.y});await pg.waitForTimeout(400)}
await pg.waitForTimeout(800);await log('d6 ordered');
if(await nd()){console.log('FAIL d6 not done after 4 ordered picks')}
// finale keys
const lbl=await pg.evaluate(()=>document.getElementById('btnNext').textContent.trim());
console.log('finale next label:',lbl);
await pg.keyboard.press('ArrowRight');await pg.waitForTimeout(400);
console.log('after ArrowRight step',await step(),/again|Again/.test(lbl)?(await step())===6?'NO-OP OK':'FAIL advanced':'(not restart label)');
await pg.keyboard.press('ArrowLeft');await pg.waitForTimeout(500);console.log('after ArrowLeft step',await step());
console.log(errs.length?('PAGEERRS '+errs.join('|')):'no page errors');
await b.close();srv.close()})().catch(e=>{console.log('FATAL',String(e).slice(0,300));process.exit(1)});
