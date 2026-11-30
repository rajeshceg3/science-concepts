// node walk.mjs W H  -> real-touch walk of all steps
import {spawn} from 'node:child_process';
const [W,H]=process.argv.slice(2);const port=9800+Math.floor(Math.random()*150);
const ch=spawn('google-chrome',['--headless=new','--no-sandbox','--disable-gpu',`--remote-debugging-port=${port}`,`--user-data-dir=/tmp/lh/wprof${port}`,'about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let tabs;for(let i=0;i<50;i++){try{tabs=await (await fetch(`http://127.0.0.1:${port}/json`)).json();if(tabs.find(t=>t.type==='page'))break}catch(e){}await sleep(200)}
const ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const pend={};const errs=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.exception?.description||'exc');if(m.id&&pend[m.id]){pend[m.id](m);delete pend[m.id]}};
const send=(method,params={})=>new Promise(r=>{const i=++id;pend[i]=r;ws.send(JSON.stringify({id:i,method,params}))});
const ev=async ex=>(await send('Runtime.evaluate',{expression:ex,awaitPromise:true,returnByValue:true})).result?.result?.value;
await send('Emulation.setDeviceMetricsOverride',{width:+W,height:+H,deviceScaleFactor:1,mobile:+W<700});await send('Emulation.setTouchEmulationEnabled',{enabled:true});
await send('Runtime.enable');await send('Page.enable');await send('Page.navigate',{url:'http://localhost:8970/'});await sleep(1500);
const touch=async(x,y)=>{await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await sleep(60);await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
const center=async sel=>JSON.parse(await ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return 'null';const r=e.getBoundingClientRect();return JSON.stringify({x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height,vis:!e.hidden})})()`));
let taps=0,nexts=0;const log=[];
for(let s=0;s<9;s++){
 const st=await ev('step');if(st!==s){log.push(`step mismatch ${st} vs ${s}`);break}
 await sleep(1800);
 if(s===5){ // quiz: wrong then right
  const chips=JSON.parse(await ev(`JSON.stringify([...document.querySelectorAll('.chip')].map(c=>{const r=c.getBoundingClientRect();return {t:c.textContent,x:r.left+r.width/2,y:r.top+r.height/2,h:r.height}}))`));
  const wrong=chips.find(c=>c.t.startsWith('It sees the light'));const right=chips.find(c=>c.t.startsWith('It sees the beam'));
  if(chips.some(c=>c.h<44))log.push('chip<44');
  await touch(wrong.x,wrong.y);taps++;await sleep(700);await touch(right.x,right.y);taps++;await sleep(2800);nexts++;continue}
 if(s<8){ // tap target: pick hit element at cue center via elementFromPoint of the .cue halo
  const pt=JSON.parse(await ev(`(()=>{const c0=document.querySelector('.cue');if(!c0)return 'null';const c=c0.firstElementChild||c0;const r=c.getBoundingClientRect();return JSON.stringify({x:r.left+r.width/2,y:r.top+r.height/2})})()`));
  if(!pt){log.push('no cue at '+s);break}
  await touch(pt.x,pt.y);taps++;
  if(s===7){await sleep(3000)}else await sleep(s===6?5600:2600);
 } else {await sleep(2000)}
 for(let i=0;i<20;i++){const n=await center('#next');if(n&&n.vis)break;await sleep(400)}
 const n=await center('#next');if(!n||!n.vis){log.push('next missing at '+s);break}
 if(n.h<44)log.push('next<44');
 await touch(n.x,n.y);taps++;nexts++;await sleep(s===8?1200:500)}
// finale: after "I built" tap, Play again visible
const pa=await ev(`document.querySelector('#next .lbl').textContent`);
console.log(JSON.stringify({W,H,nexts,taps,log,errs,finalLabel:pa,step:await ev('step')}));
ch.kill();process.exit(0);
