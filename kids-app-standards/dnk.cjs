const {chromium}=require('/tmp/ft/pw/node_modules/playwright-core');const http=require('http'),fs=require('fs'),path=require('path');
const dir=process.argv[2],tag=process.argv[3],sizes=JSON.parse(process.argv[4]),cs=process.argv[5]||'light';
const srv=http.createServer((q,r)=>{let p=path.join(dir,q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';try{const d=fs.readFileSync(p);r.setHeader('content-type','text/html');r.end(d)}catch(e){r.statusCode=404;r.end()}}).listen(0);
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader']});const port=srv.address().port;fs.mkdirSync('/downloads/dn/'+tag,{recursive:true});
for(const [w,h] of sizes){const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:true,colorScheme:cs});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));await pg.goto(`http://localhost:${port}/`);await pg.waitForTimeout(1500);
 const bg0=await pg.screenshot({clip:{x:2,y:2,width:4,height:4}});
 let dis=0,small=new Set(),reached=0,log=[];
 for(let i=0;i<9;i++){
  const scan=async()=>pg.evaluate(()=>{const o=[];for(const e of document.querySelectorAll('body *')){if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||!e.getBoundingClientRect().width||e.closest('#sheet'))continue;if(parseFloat(s.fontSize)<14)o.push(e.id+':'+s.fontSize)}
    const n=document.getElementById('btnNext'),bk=document.getElementById('btnBack');return{step:window.__day.step,nv:getComputedStyle(n).visibility,bv:getComputedStyle(bk).visibility,d:document.querySelectorAll('button:disabled').length,o,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,lab:n.textContent.trim(),nr:n.getBoundingClientRect().toJSON(),hint:document.getElementById('hint').getBoundingClientRect().toJSON()}});
  let s=await scan();let tries=0;
  const pts=[[.5,.45],[.5,.35],[.4,.5],[.6,.5],[.5,.6],[.3,.4],[.7,.4],[.5,.25]];
  while(s.nv==='hidden'&&tries<14){const tp=await pg.evaluate(()=>{const t=window.__day.toy,hint=document.getElementById('hint').textContent.toLowerCase();const o=/globe|spin/.test(hint)?(t.globeHit||t.globeGroup):/moon/.test(hint)?t.moonGroup:/sun/.test(hint)?t.sunGroup:t.globeHit||t.globeGroup;if(!o)return null;const v=new o.position.constructor();o.getWorldPosition(v);const r=window.__day.project(v.x,v.y,v.z);const cv=document.querySelector('canvas').getBoundingClientRect();return {x:(r.x!==undefined?r.x:0),y:r.y,cv:[cv.left,cv.top,cv.width,cv.height],hint}}).catch(e=>null);
   let x=w*.5,y=h*.4;if(tp&&tp.x!==undefined&&!isNaN(tp.x)){x=tp.x;y=tp.y;if(Math.abs(x)<=2&&Math.abs(y)<=2){x=tp.cv[0]+(x*.5+.5)*tp.cv[2];y=tp.cv[1]+(-y*.5+.5)*tp.cv[3]}}
   if(tries>5){const p=pts[tries%pts.length];x=w*p[0];y=h*p[1]*0.9}
   await pg.mouse.move(x,y);await pg.mouse.down();await pg.mouse.move(x+30,y+10,{steps:4});await pg.mouse.up();await pg.waitForTimeout(500);s=await scan();tries++}
  s.o.forEach(x=>small.add(x));dis+=s.d;
  await pg.screenshot({path:`/downloads/dn/${tag}/${cs}-${w}x${h}-s${i}.png`});
  log.push(`s${s.step} next:${s.nv} back:${s.bv} lab:${s.lab} tries:${tries} scroll:${s.sw}x${s.sh} nextH:${Math.round(s.nr.height)}`);
  if(s.nv==='hidden')break;reached++;if(s.lab==='Play again')break;await pg.keyboard.press('ArrowRight');await pg.waitForTimeout(600);}
 let fin='no-finale';
 if(log.length&&/Play again/.test(log[log.length-1])){
  const before=await pg.evaluate(()=>window.__day.step);
  for(let k=0;k<3;k++){await pg.keyboard.press('ArrowRight');await pg.waitForTimeout(350)}
  const after=await pg.evaluate(()=>({step:window.__day.step,lab:document.getElementById('btnNext').textContent.trim()}));
  fin='step '+before+'->'+after.step+' lab:'+after.lab+(after.step===before?' HOLD':' RESTARTED!');
 }
 console.log(`${w}x${h} ${cs} reached ${reached} disabled ${dis} small ${[...small].join(',')||'none'} errs ${errs.length} finale ${fin}`);console.log(log.join('\n'));await ctx.close()}
await b.close();srv.close()})();
