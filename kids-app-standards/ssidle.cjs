const{chromium}=require('/tmp/ft/pw/node_modules/playwright-core');
const http=require('http'),fs=require('fs'),path=require('path');
const srv=http.createServer((q,r)=>{let p=path.join('/tmp/bk/ss',q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';try{const d=fs.readFileSync(p);r.setHeader('content-type','text/html');r.end(d)}catch(e){r.statusCode=404;r.end()}}).listen(0);
(async()=>{const[w,h]=[+process.argv[2],+process.argv[3]];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
const pg=await(await b.newContext({viewport:{width:w,height:h},isMobile:w<700,hasTouch:w<700})).newPage();
const errs=[];pg.on('pageerror',e=>errs.push(String(e).slice(0,120)));
const wp=(obj)=>pg.evaluate(o=>{const e=__bridge.bridge[o].matrixWorld.elements;const p=__bridge.project(e[12],e[13],e[14]);return{x:p.x??p[0],y:p.y??p[1]}},obj);
const tap=async(p)=>{await pg.mouse.move(p.x,p.y);await pg.mouse.down();await pg.waitForTimeout(60);await pg.mouse.up()};
const nd=()=>pg.evaluate(()=>__bridge.nextDisabled());
const step=()=>pg.evaluate(()=>__bridge.step);
const waitDone=async(t)=>{for(let i=0;i<t;i++){await pg.waitForTimeout(500);if(!(await nd()))return true}return false};
const next=async()=>{await pg.evaluate(()=>document.getElementById('btnNext').click());await pg.waitForTimeout(900)};
const idle=async()=>{await pg.waitForTimeout(10000)};const MODE=process.argv[4]||'ab';
if(!MODE.includes('a')){for(let k=0;k<14;k++){} }
// PASS A: full walk, 10s idle before every gated input; d4 via Back/forward rescue
if(MODE.includes('a')){
await pg.goto(`http://localhost:${srv.address().port}/?beat=0`,{waitUntil:'networkidle'});await pg.waitForTimeout(1500);
// d0
await idle();let s=await wp('stringHit');await tap(s);
if(!(await waitDone(24)))console.log('FAIL d0 after idle');else await next();
// d1
await idle();console.log('d1 gated after 10s idle:',await nd()?'OK':'FAIL');
s=await wp('stringHit');await tap(s);
if(!(await waitDone(30)))console.log('FAIL d1 after idle+pluck');else await next();
// d2
await idle();const peg=await wp('pegHit');
await pg.mouse.move(peg.x,peg.y);await pg.mouse.down();for(let i=1;i<=8;i++){await pg.mouse.move(peg.x+i*12,peg.y);await pg.waitForTimeout(40)}await pg.mouse.up();
if(!(await waitDone(16)))console.log('FAIL d2 after idle');else await next();
// d3
await idle();s=await wp('stringHit');await tap(s);await pg.waitForTimeout(300);
await pg.mouse.move(s.x-40,s.y);await pg.mouse.down();for(let i=1;i<=6;i++){await pg.mouse.move(s.x-40+i*20,s.y);await pg.waitForTimeout(30)}await pg.mouse.up();
if(!(await waitDone(16)))console.log('FAIL d3 after idle');else await next();
// d4 RESCUE: idle 10s, Back to d3, forward to d4 (fresh enter), tap
await idle();console.log('d4 amp after 10s idle:',await pg.evaluate(()=>__bridge.bridge.getAmp().toFixed(3)));
await pg.keyboard.press('ArrowLeft');await pg.waitForTimeout(700);
console.log('after Back step',await step());
await pg.keyboard.press('ArrowRight');await pg.waitForTimeout(1200);
console.log('after fwd step',await step());
s=await wp('stringHit');await tap(s);
if(!(await waitDone(16)))console.log('FAIL d4 rescue path');else console.log('d4 rescue OK');await next();
// d5
await idle();const bx=await wp('boxHit');await tap(bx);await pg.waitForTimeout(400);await tap(bx);
if(!(await waitDone(16)))console.log('FAIL d5 after idle');else await next();
// d6
await idle();
for(let want=0;want<4;want++){const cp=await pg.evaluate(w=>{const c=__bridge.bridge.cards.find(c=>c.userData.ci===w);const e=c.userData.hit.matrixWorld.elements;const p=__bridge.project(e[12],e[13],e[14]);return{x:p.x??p[0],y:p.y??p[1]}},want);await tap(cp);await pg.waitForTimeout(400)}
if(await nd())console.log('FAIL d6 after idle');else console.log('d6 after idle OK');
console.log('PASS A end step',await step(),errs.length?('PAGEERRS '+errs.join('|')):'no page errors');
}
if(MODE.includes('b')){
// PASS B: direct entry to step 4, idle 10s, single tap must complete (the fix)
await pg.goto(`http://localhost:${srv.address().port}/?beat=4`,{waitUntil:'networkidle'});await pg.waitForTimeout(1500);
await idle();console.log('B: d4 amp after 10s idle:',await pg.evaluate(()=>__bridge.bridge.getAmp().toFixed(3)));
s=await wp('stringHit');await tap(s);
if(!(await waitDone(16)))console.log('FAIL B d4 idle-tap');else console.log('B d4 idle-tap OK');
console.log(errs.length?('PAGEERRS '+errs.join('|')):'no page errors');
}
await b.close();srv.close()})().catch(e=>{console.log('FATAL',String(e).slice(0,300));process.exit(1)});
