const {chromium}=require('/tmp/ft/pw/node_modules/playwright-core');const http=require('http'),fs=require('fs'),path=require('path');
const dir=process.argv[2];const sizes=JSON.parse(process.argv[3]);
const srv=http.createServer((q,r)=>{let p=path.join(dir,q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';try{const d=fs.readFileSync(p);r.setHeader('content-type',{'.js':'text/javascript','.css':'text/css','.html':'text/html'}[path.extname(p)]||'text/plain');r.end(d)}catch(e){r.statusCode=404;r.end()}}).listen(0);
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader']});const port=srv.address().port;fs.mkdirSync('/downloads/bat/f2',{recursive:true});
for(const [w,h] of sizes){const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:w<700});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));await pg.goto(`http://localhost:${port}/`);await pg.waitForTimeout(1500);
 const out=[];let ok=0;
 for(let i=0;i<7;i++){await pg.waitForTimeout(1300);
  // wait for the camera glide to settle before probing the target: tap coords
  // go stale while the camera moves, and the app's own fallback compares the
  // tap against the CURRENT projection (a child taps the ring they see).
  let prev=null;for(let k=0;k<30;k++){const c=await pg.evaluate(()=>window.__battery.motion().camera);if(prev&&Math.hypot(c[0]-prev[0],c[1]-prev[1],c[2]-prev[2])<.002)break;prev=c;await pg.waitForTimeout(350);}
  const info=await pg.evaluate(()=>{const t=window.__battery.target(),v=window.__battery.viewport(),d=document.getElementById('dock').getBoundingClientRect(),el=document.elementFromPoint(t.x,t.y);const small=[];for(const e of document.querySelectorAll('body *')){if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||!e.getBoundingClientRect().width||e.closest('#sheet'))continue;if(parseFloat(s.fontSize)<14)small.push(e.id+':'+s.fontSize)}
   const hud=document.getElementById('hud').getBoundingClientRect();const cal=document.getElementById('callout').getBoundingClientRect();
   return{step:window.__battery.step,t:[Math.round(t.x),Math.round(t.y)],v,dockTop:Math.round(d.top),dockLeft:Math.round(d.left),dockBottom:Math.round(d.bottom),hit:el&&el.tagName+'#'+el.id,small,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,calB:Math.round(cal.bottom),acts:Math.round(document.getElementById('actions').getBoundingClientRect().bottom)}});
  await pg.screenshot({path:`/downloads/bat/f2/${w}x${h}-s${i}.png`});
  const inView=info.t[0]>=0&&info.t[0]<=info.v.width&&info.t[1]>=info.v.top&&info.t[1]<=info.v.top+info.v.height&&(info.hit==='CANVAS#'||info.hit==='CANVAS');
  // real tap
  await pg.touchscreen.tap(info.t[0],info.t[1]);
  // poll: the longest beat is 2.1s sim time and a slow renderer stretches it
  let adv='hidden';for(let k=0;k<20;k++){await pg.waitForTimeout(400);adv=await pg.evaluate(()=>getComputedStyle(document.getElementById('btnNext')).visibility);if(adv==='visible')break;}
  out.push(`s${i} target ${info.t} view ${JSON.stringify(info.v)} dock ${info.dockLeft},${info.dockTop} hit ${info.hit} inView ${inView} small ${info.small.join('|')||'none'} scroll ${info.sw}x${info.sh} nextVisAfterTap ${adv}`);
  if(adv==='visible')ok++;
  if(i<6){await pg.keyboard.press('ArrowRight');await pg.waitForTimeout(600);}}
 console.log(`${w}x${h} tapsAdvanced ${ok}/7 errs ${errs.length}`);console.log(out.join('\n'));await ctx.close()}
await b.close();srv.close()})();
