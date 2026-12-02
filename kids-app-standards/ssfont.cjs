const{chromium}=require('/tmp/ft/pw/node_modules/playwright-core');
const http=require('http'),fs=require('fs'),path=require('path');
const srv=http.createServer((q,r)=>{let p=path.join('/tmp/bk/ss',q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';try{const d=fs.readFileSync(p);r.setHeader('content-type','text/html');r.end(d)}catch(e){r.statusCode=404;r.end()}}).listen(0);
const FSCAN=`(()=>{const out=[];for(const e of document.querySelectorAll('body *')){const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!own)continue;const s=getComputedStyle(e);const r=e.getBoundingClientRect();if(s.display==='none'||s.visibility==='hidden'||!r.width||!r.height)continue;const svgT=e.closest('svg');let fs=parseFloat(s.fontSize);if(svgT){const m=e.getScreenCTM();if(m)fs*=Math.hypot(m.a,m.b)}if(fs<(svgT?13:14)-.01)out.push((e.id||e.tagName)+':'+fs.toFixed(1)+':'+e.textContent.trim().slice(0,24))}return out})()`;
(async()=>{const[w,h]=[+process.argv[2],+process.argv[3]];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const pg=await(await b.newContext({viewport:{width:w,height:h},isMobile:w<700,hasTouch:w<700})).newPage();
const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
for(let beat=0;beat<7;beat++){
await pg.goto(`http://localhost:${srv.address().port}/?beat=${beat}`,{waitUntil:'networkidle'});await pg.waitForTimeout(1500);
const o=await pg.evaluate(FSCAN);if(o.length)console.log(`SMALL beat${beat}`,JSON.stringify(o));
// info sheet open state
if(beat===0){await pg.evaluate(()=>document.getElementById('btnInfo').click());await pg.waitForTimeout(500);const o2=await pg.evaluate(FSCAN);if(o2.length)console.log('SMALL sheet',JSON.stringify(o2));await pg.evaluate(()=>document.getElementById('btnCloseSheet').click());await pg.waitForTimeout(300)}}
console.log(`${w}x${h} done errs ${errs.length}`);
await b.close();srv.close()})().catch(e=>{console.log('FATAL',String(e).slice(0,200));process.exit(1)});
