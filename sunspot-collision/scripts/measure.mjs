import puppeteer from 'puppeteer-core';
const URL='file:///downloads/sunspot-collision/index.html';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-gpu','--force-device-scale-factor=1']});
const sizes=(process.argv[2]||'390x844,320x568,568x320,844x390,1280x800,1440x900').split(',');
for(const s of sizes){const [w,h]=s.split('x').map(Number);
 const p=await b.newPage();await p.setViewport({width:w,height:h});
 await p.emulateMediaFeatures([{name:'prefers-color-scheme',value:'light'}]);
 await p.goto(URL);await sleep(300);
 for(const i of [0,1,2,3,4,5]){
  const r=await p.evaluate(async(i)=>{enter(i);await new Promise(r=>setTimeout(r,1800));
   const R=e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom].map(Math.round).join(',')};
   const o={cap:R(cap),dock:R(dock),spotA:R(document.querySelector('#spotA')),spotB:R(document.querySelector('#spotB')),field:R(fieldG),hit:R(dragHit)};
   if(i==4){o.flash=R(flareFlash);o.cme=R(cmeArc);document.querySelectorAll('.lbl.in').forEach(g=>{o[g.id]=R(g.querySelector('.plate2'));const l=g.querySelector('line');o[g.id+'ln']=['x1','y1','x2','y2'].map(a=>Math.round(+l.getAttribute(a))).join(',')+' scr '+R(l)});}
   return o},i);
  console.log(s,'beat',i,JSON.stringify(r));
 }
 await p.close();}
await b.close();
