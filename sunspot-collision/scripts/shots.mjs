import puppeteer from 'puppeteer-core';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-gpu','--force-device-scale-factor=1']});
const [size,beats]=[process.argv[2],(process.argv[3]||'0,1,2,3,4,5').split(',').map(Number)];
const [w,h]=size.split('x').map(Number);
const p=await b.newPage();await p.setViewport({width:w,height:h});
await p.emulateMediaFeatures([{name:'prefers-color-scheme',value:'light'}]);
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('file:///downloads/sunspot-collision/index.html');await sleep(300);
for(const i of beats){
 await p.evaluate(async(i)=>{enter(i);},i);await sleep(1900);
 await p.screenshot({path:`/tmp/s-${size}-${i}.png`});
}
console.log('errs',JSON.stringify(errs),await p.evaluate(()=>window.__labelFail||'nofail'));
await b.close();
