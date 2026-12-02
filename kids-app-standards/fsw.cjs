const {chromium}=require('/tmp/ft/pw/node_modules/playwright-core');const http=require('http'),fs=require('fs'),path=require('path');
const [dir,tag,size,dark]=process.argv.slice(2);const [w,h]=size.split('x').map(Number);
const srv=http.createServer((q,r)=>{let p=path.join(dir,q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';try{const d=fs.readFileSync(p);r.setHeader('content-type',p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':'text/html');r.end(d)}catch(e){r.statusCode=404;r.end()}}).listen(0);
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});fs.mkdirSync('/downloads/fs2/'+tag,{recursive:true});
const pg=await (await b.newContext({viewport:{width:w,height:h},colorScheme:'dark'})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e).slice(0,90)));
await pg.goto(`http://localhost:${srv.address().port}/`);await pg.waitForTimeout(800);
if(dark){await pg.click('#theme-toggle')}
const st=()=>pg.evaluate(()=>{const out=[];const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
for(const e of document.querySelectorAll('body *')){if(!vis(e))continue;const svgT=e.closest('svg');const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!own)continue;let fs=parseFloat(getComputedStyle(e).fontSize);if(svgT){const m=e.getScreenCTM();fs*=Math.hypot(m.a,m.b)}if(fs<(svgT?13:14)-.01)out.push(e.tagName+' '+fs.toFixed(1)+' '+e.textContent.slice(0,15))}
for(const e of document.querySelectorAll('button')){if(!vis(e))continue;const r=e.getBoundingClientRect();if(r.width<44||r.height<44)out.push('TAP '+e.id+' '+Math.round(r.width)+'x'+Math.round(r.height));if(e.disabled)out.push('DIS '+e.id)}
if(document.documentElement.scrollWidth>innerWidth+1)out.push('HSCROLL');
const th=document.documentElement.dataset.theme;return {th,out,q:document.getElementById('q').textContent.slice(0,40)}});
let n=0;const log=[];
const snap=async(l)=>{const r=await st();log.push(l+' '+r.th+' '+r.q+' '+JSON.stringify(r.out));await pg.screenshot({path:`/downloads/fs2/${tag}/${size}-${String(n++).padStart(2,'0')}.png`})};
await snap('cover');
let g=0;
while(g++<60){
 const vis=async id=>pg.evaluate(id=>{const e=document.getElementById(id);return !!e&&!e.hidden&&e.offsetParent!==null},id);
 const nc=await pg.evaluate(()=>[...document.querySelectorAll('.chip')].filter(e=>e.offsetParent).length);
 if(nc){await pg.evaluate(()=>[...document.querySelectorAll('.chip')].filter(e=>e.offsetParent)[0].click());await pg.waitForTimeout(300);await snap('wrongpick');
   for(let k=0;k<nc;k++){const c=await pg.evaluate(k=>{const e=[...document.querySelectorAll('.chip')].filter(e=>e.offsetParent)[k];if(!e)return 0;e.click();return 1},k);if(!c)break;await pg.waitForTimeout(300);}
   await snap('answered');continue}
 if(await vis('next')){const t=(await pg.textContent('#next'));await pg.keyboard.press('ArrowRight');await pg.waitForTimeout(600);continue}
 if(await vis('act')){const d=await pg.getAttribute('#act','data-do');if(d==='reset'){await snap('FINAL');const a0=await pg.evaluate(()=>document.body.innerText);await pg.evaluate(()=>document.activeElement.blur());await pg.keyboard.press('ArrowRight');await pg.waitForTimeout(500);const a1=await pg.evaluate(()=>document.body.innerText);console.log('LASTRIGHT',a0===a1?'noop':'CHANGED');await pg.focus('#theme-toggle');await pg.keyboard.press('ArrowLeft');await pg.waitForTimeout(400);const a2=await pg.evaluate(()=>document.body.innerText);console.log('THEMEFOCUS-LEFT',a2===a1?'noop':'CHANGED');break}if(d==='replay'){await pg.keyboard.press('Escape');}
   await pg.click('#act');await pg.waitForTimeout(700);await snap('act-'+d);continue}
 break}
console.log(log.join('\n'));console.log('steps',g,'errs',errs.length);await b.close();srv.close()})();
