// usage: node cdp.mjs URL OUT.png W H EXPR_FILE [waitms]
import {spawn} from 'node:child_process';import fs from 'node:fs';
const [url,out,W,H,expr,wait]=process.argv.slice(2);
const port=9300+Math.floor(Math.random()*500);
const ch=spawn('google-chrome',['--headless=new','--no-sandbox','--disable-gpu','--hide-scrollbars',`--remote-debugging-port=${port}`,`--user-data-dir=/tmp/lh/prof${port}`,'about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let tabs;for(let i=0;i<50;i++){try{tabs=await (await fetch(`http://127.0.0.1:${port}/json`)).json();if(tabs.find(t=>t.type==='page'))break}catch(e){}await sleep(200)}
const ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const pend={};const errs=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);if(m.id&&pend[m.id]){pend[m.id](m);delete pend[m.id]}};
const send=(method,params={})=>new Promise(r=>{const i=++id;pend[i]=r;ws.send(JSON.stringify({id:i,method,params}))});
await send('Emulation.setDeviceMetricsOverride',{width:+W,height:+H,deviceScaleFactor:2,mobile:+W<700});
await send('Emulation.setTouchEmulationEnabled',{enabled:+W<700});
await send('Page.enable');await send('Runtime.enable');await send('Page.navigate',{url});await sleep(+wait||1500);
let res='';
if(expr&&expr!=='-'){const r=await send('Runtime.evaluate',{expression:fs.readFileSync(expr,'utf8'),awaitPromise:true,returnByValue:true});res=JSON.stringify(r.result?.result?.value??r.result)}
const s=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(out,Buffer.from(s.result.data,'base64'));
console.log(res,errs.length?'ERR: '+errs.join(' | ').slice(0,600):'');ch.kill();process.exit(0);
