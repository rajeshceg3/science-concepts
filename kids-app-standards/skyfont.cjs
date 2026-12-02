const {chromium}=require('/tmp/ft/pw/node_modules/playwright-core');
const http=require('http'),fs=require('fs'),path=require('path');
const dir=process.argv[2];
const srv=http.createServer((q,r)=>{let p=path.join(dir,q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';try{const d=fs.readFileSync(p);r.setHeader('content-type',{'.js':'text/javascript','.css':'text/css','.html':'text/html'}[path.extname(p)]||'text/plain');r.end(d)}catch(e){r.statusCode=404;r.end()}}).listen(0);
const FSCAN=`(()=>{const out=[];for(const e of document.querySelectorAll('body *')){const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!own)continue;const s=getComputedStyle(e);const r=e.getBoundingClientRect();if(s.display==='none'||s.visibility==='hidden'||!r.width||!r.height)continue;const svgT=e.closest('svg');let fs=parseFloat(s.fontSize);if(svgT){const m=e.getScreenCTM();if(m)fs*=Math.hypot(m.a,m.b)}if(fs<(svgT?13:14)-.01)out.push((e.id||e.tagName)+':'+fs.toFixed(1)+':'+e.textContent.trim().slice(0,24))}return out})()`;
(async()=>{
const [w,h]=[+process.argv[3],+process.argv[4]];const steps=(process.argv[5]||'0,1,2,3,4,5,6,7').split(',').map(Number);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const pg=await b.newPage({viewport:{width:w,height:h},isMobile:w<700,hasTouch:w<700});
pg.setDefaultTimeout(6000);const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
const scan=async(tag)=>{const o=await pg.evaluate(FSCAN);if(o.length)console.log(`SMALL ${tag}`,JSON.stringify(o))};
const act=async()=>{const btn=await pg.$('#scene-dock button');if(btn&&await btn.isVisible().catch(()=>false)){await btn.click().catch(()=>{});await pg.waitForTimeout(2600)}
 const sl=await pg.$('#scene-dock input[type=range]');if(sl){const mx=await sl.evaluate(e=>+e.max);for(let v=0;v<=mx;v++){await pg.evaluate(v=>{const i=document.querySelector('#scene-dock input[type=range]');i.value=String(v);i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))},v);await pg.waitForTimeout(150);const aw=await pg.evaluate(()=>document.getElementById('workshop').dataset.zone!=='scene');if(aw)break;if(v===5)await pg.waitForTimeout(1800)}await pg.waitForTimeout(1200)}};
let any=0;
for(const k of steps){
 await pg.goto(`http://127.0.0.1:${srv.address().port}/?step=${k}`,{waitUntil:'networkidle'});await pg.waitForTimeout(900);
 await scan(`s${k}-PRE`);
 await act();await scan(`s${k}-ACT`);
 for(let i=0;i<4;i++){
   const vis=[];for(const el of await pg.$$('#answers button')){if(await el.isVisible().catch(()=>false))vis.push(el)}
   if(i>=vis.length||!vis.length)break;
   await vis[0].click().catch(()=>{});await pg.waitForTimeout(900);
   await scan(`s${k}-PICK${i}`);}
}
console.log(`${w}x${h} done errs ${errs.length}`);
await b.close();srv.close()})().catch(e=>{console.log('FATAL',String(e).slice(0,200));process.exit(1)});
