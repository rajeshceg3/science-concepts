(() => {
'use strict';
const $ = (s) => document.querySelector(s);
const cv = $('#scene'), ctx = cv.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- ocean depth family: 10 zones, 4 anchor hexes each (0/33/67/100 %) ---- */
const Z = [
 ['Surface',0,'#D9F7F2 #86DED6 #2B88C6 #0E86A8',26,1,100],
 ['Shallows',10,'#A8EDE6 #4FC6CF #1A93B6 #086A93',25,2,45],
 ['Reef',30,'#6CCFD6 #2C9FC0 #1573A3 #0B5283',24,4,15],
 ['Open Blue',100,'#2F8FC8 #1767A8 #0C4A88 #08356A',18,11,1],
 ['Twilight Zone',200,'#145A96 #0E4277 #0A2F5C #072044',12,21,0.1],
 ['Deep Twilight',500,'#0C3A6C #092A54 #071D3D #04142C',7,51,0.001],
 ['Midnight Zone',1000,'#082546 #061A35 #041226 #020B19',4,101,0],
 ['Abyss',4000,'#051833 #041026 #030A1A #020611',2,401,0],
 ['Hadal',6000,'#04102A #030B1D #020714 #01040C',1.5,601,0],
 ['Challenger Deep',10935,'#030C20 #020815 #01050D #010207',1,1086,0]
].map(z => ({name:z[0], m:z[1], c:z[2].split(' ').map(h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16))), t:z[3], atm:z[4], light:z[5]}));
const lerp = (a,b,t) => a + (b-a)*t;
const clamp = (x,a,b) => Math.max(a, Math.min(b, x));
const mix = (a,b,t) => [lerp(a[0],b[0],t), lerp(a[1],b[1],t), lerp(a[2],b[2],t)];
const rgb = (c,a=1) => `rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
/* colour at world position u (zone index 0..9): each zone's colour is the blend of its first two card anchors; zones blend smoothly into each other */
const MID = Z.map(z => mix(z.c[0], z.c[1], .5));
function colorAt(u){
  u = clamp(u,0,9); const i = Math.min(8,Math.floor(u)), f = u - i, e = f*f*(3-2*f);
  return mix(MID[i], MID[i+1], e);
}
const zoneVal = (u,key) => { const i = Math.min(8,Math.floor(clamp(u,0,9))), f = clamp(u,0,9)-i; return lerp(Z[i][key], Z[i+1][key], f); };
const depthM = (u) => zoneVal(u,'m');
const lightAt = (u) => { const i = Math.min(8,Math.floor(clamp(u,0,9))), f = clamp(u,0,9)-i;
  const lg = (v) => Math.log10(Math.max(v,1e-4));
  const v = Math.pow(10, lerp(lg(Z[i].light), lg(Z[i+1].light), f)) / 100; return v < 1e-6 ? 0 : Math.min(1, v); };

/* ---- steps: question first, commit, then the answer ---- */
const STEPS = [
 {u:0, title:'Why would one patch of the North Atlantic stay cool while the rest warms?',
  opts:['Fresh meltwater and a slower conveyor','A cold wind that never stops','A hole in the sea floor'], ok:0,
  hint:{1:'Wind cools the surface, but it would not make one patch stay behind.',2:'The sea floor is far too deep to cool the surface.'},
  copy:'Fresh meltwater floats, and a slower conveyor brings less warm water. A clue, not a switch.'},
 {u:1, title:'Near Greenland the drop loses heat. Is cold, salty water lighter or heavier?',
  opts:['Lighter, so it floats','Heavier, so it sinks','The same, so it stays put'], ok:1,
  hint:{0:'Warm water floats. Cooling does the opposite.',2:'Cold, salty water packs tighter, so it is denser than its surroundings.'},
  copy:'Cold, salty water is denser than its surroundings, so the drop starts to fall.'},
 {u:3, title:'At 100 metres, how much of the surface sunlight is left?',
  opts:['About half','About 1 per cent','None at all'], ok:1,
  hint:{0:'Half is gone by 10 metres. Keep falling.',2:'A little still reaches this far, so it is not zero yet.'},
  copy:'About 1 per cent. Below this, blue drains to near black.'},
 {u:5, title:'At 500 metres, how many times heavier is the pressure than at the surface?',
  opts:['About 5 times','About 50 times','About 500 times'], ok:1,
  hint:{0:'Pressure climbs by about 1 atmosphere every 10 metres.',2:'Ten metres adds one atmosphere, so 500 metres adds about fifty.'},
  copy:'About 51 atmospheres: each 10 metres adds one more.'},
 {u:6, title:'There is no sunlight at 1,000 metres. What lights the dark?',
  opts:['Sun glints from far above','Animals that make their own light','Warm rocks on the floor'], ok:1,
  hint:{0:'No sunlight reaches this deep at all.',2:'The floor is miles below here.'},
  copy:'Animals make their own light. Their glow is the only light here.'},
 {u:7, title:'The drop has joined the deep current. Which way does it travel now?',
  opts:['North, back to Greenland','South, away from Greenland','It stays here for ever'], ok:1,
  hint:{0:'Greenland is where it started sinking. The current moves on.',2:'Deep water keeps moving, only slowly.'},
  copy:'South. This hidden limb carries cold water away, and a full loop takes centuries.'},
 {u:9, title:'Does this conveyor reach the Challenger Deep, 10,935 metres down?',
  opts:['Yes, all the way','No, its deep limb runs far above','Only in winter'], ok:1,
  hint:{0:'The Challenger Deep is a trench, far below the deep limb.',2:'The seasons do not change that.'},
  copy:'No. The deep limb runs at roughly one to four kilometres. The trenches stay below it.'}
];

/* ---- state ---- */
let step = -1;            // -1 cover
let answered = false, wrongSeen = {};
let camU = 0, anim = null;
let W = 0, H = 0, DPR = 1, layout = 'wide';
const rnd = (seed) => () => (seed = (seed*16807) % 2147483647) / 2147483647;

/* ---- world content, seeded ---- */
const R = rnd(48271);
const snow = Array.from({length:150}, () => ({x:R(), y:R(), s:R()*1.6+.4, v:R()*.4+.1, ph:R()*6.28}));
const school = Array.from({length:34}, (_,k) => ({x:R(), u:.3+R()*1.8, s:.7+R()*.6, ph:R()*6.28, v:.03+R()*.03}));
const jelly = Array.from({length:9}, () => ({x:R(), u:3.5+R()*2.4, s:.6+R()*1.0, ph:R()*6.28}));
const lantern = Array.from({length:26}, () => ({x:R(), u:3.8+R()*3.1, s:.5+R()*.5, ph:R()*6.28}));
const glows = Array.from({length:70}, () => ({x:R(), u:4.6+R()*4.2, r:2+R()*5, ph:R()*6.28, c:R()}));

let t0 = performance.now(), now = 0;

function resize(){
  DPR = Math.min(2, devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  cv.width = Math.round(W*DPR); cv.height = Math.round(H*DPR);
  ctx.setTransform(DPR,0,0,DPR,0,0);
  layout = (H <= 480 && W > H) ? 'land' : (W >= 700 ? 'wide' : 'tall');
  draw();
}
addEventListener('resize', resize);

/* where the drop sits on screen, clear of the panel */
function dropPos(){
  if (layout === 'land') return {x: W*0.66, y: H*0.52};
  if (layout === 'wide') return {x: W*0.60, y: H*0.50};
  return {x: W*0.5, y: H*0.30};
}
const unit = () => (layout === 'land' ? H*0.95 : H*0.78);   // pixels per zone
const sy = (u) => dropPos().y + (u - camU) * unit();

function drawWater(){
  const top = camU - dropPos().y/unit(), bot = camU + (H-dropPos().y)/unit();
  const bands = 72;
  for (let b = 0; b < bands; b++){
    const u0 = lerp(top,bot,b/bands), u1 = lerp(top,bot,(b+1)/bands);
    const c = colorAt((u0+u1)/2);
    ctx.fillStyle = rgb(c);
    ctx.fillRect(0, (b/bands)*H, W, H/bands + 1.2);
  }
  // above the surface: sky
  const sky = sy(0);
  if (sky > 0){
    const g = ctx.createLinearGradient(0,0,0,sky);
    g.addColorStop(0,'#bfe9f5'); g.addColorStop(1,'#eafcf8');
    ctx.fillStyle = g; ctx.fillRect(0,0,W,sky);
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath(); ctx.arc(W*.78, sky*.42, Math.min(30,sky*.16),0,6.28); ctx.fill();
    // water surface line with soft waves
    ctx.fillStyle = rgb(colorAt(0)); ctx.beginPath(); ctx.moveTo(0,sky);
    for (let x=0;x<=W;x+=12) ctx.lineTo(x, sky + Math.sin(x*.02+now*1.2)*3 + Math.sin(x*.05-now*.8)*1.5);
    ctx.lineTo(W,sky+30); ctx.lineTo(0,sky+30); ctx.closePath(); ctx.fill();
  }
}
function drawRays(){
  const L = lightAt(camU);
  if (L <= 0.004) return;
  const a = Math.min(.5, Math.pow(L,.55)*.5) ;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const top = sy(0) < 0 ? 0 : sy(0);
  for (let k = 0; k < 9; k++){
    const x = ((k*.137+.07) % 1)*W*1.2 - W*.1 + Math.sin(now*.3+k)*14;
    const wd = 26 + (k%4)*18, len = H*1.2;
    const g = ctx.createLinearGradient(x,top,x - H*.18, top+len);
    g.addColorStop(0, `rgba(210,250,245,${a*.28})`); g.addColorStop(1,'rgba(120,220,230,0)');
    ctx.fillStyle = g; ctx.beginPath();
    ctx.moveTo(x,top); ctx.lineTo(x+wd,top); ctx.lineTo(x+wd - H*.18 + 30, top+len); ctx.lineTo(x - H*.18 - 30, top+len); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function drawCaustics(){
  const y0 = sy(0); if (y0 > H) return;
  const L = lightAt(camU) ; if (L < .05) return;
  ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.strokeStyle = `rgba(220,255,250,${.10*Math.min(1,L*3)})`; ctx.lineWidth = 1.2;
  for (let r=0;r<14;r++){
    ctx.beginPath(); const y = Math.max(0,y0)+ 26 + r*30;
    if (y > H) break;
    for (let x=0;x<=W;x+=10) ctx.lineTo(x, y + Math.sin(x*.03+now*.9+r)*5 + Math.sin(x*.011-now*.5+r*2)*9);
    ctx.stroke();
  }
  ctx.restore();
}
const dim = (u) => clamp(0.18 + Math.max(0.02,lightAt(u))*0.9*1.0, 0.18, 1);
function fish(x,y,s,ph,col,al){
  ctx.save(); ctx.translate(x,y); ctx.scale(s,s);
  ctx.fillStyle = col; ctx.globalAlpha = al;
  ctx.beginPath(); ctx.moveTo(14,0); ctx.quadraticCurveTo(0,-8,-12,0); ctx.quadraticCurveTo(0,8,14,0); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-10,0); ctx.lineTo(-20,-6+Math.sin(ph)*3); ctx.lineTo(-20,6+Math.sin(ph)*3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(8,-1.5,1.3,0,6.28); ctx.fill();
  ctx.restore();
}
function drawLife(){
  // reef school and turtle
  for (const f of school){
    const y = sy(f.u + Math.sin(now*f.v*4+f.ph)*.04); if (y < -30 || y > H+30) continue;
    const x = ((f.x + now*f.v*(f.ph>3?1:-1)) % 1 + 1) % 1 * (W+80) - 40;
    const dir = f.ph>3 ? 1 : -1;
    ctx.save(); ctx.translate(x,y); ctx.scale(dir,1);
    const hue = f.ph>3 ? [255,190,90] : [250,235,150];
    fish(0,0,f.s*(layout==='land'?.8:1),now*6+f.ph,rgb(hue),dim(f.u));
    ctx.restore();
  }
  // big silhouettes
  const y1 = sy(3.0 + Math.sin(now*.2)*.05);
  if (y1 > -80 && y1 < H+80){ const x = ((now*.02)%1)*(W+400)-200;
    ctx.save(); ctx.translate(x,y1); ctx.globalAlpha=.65; ctx.fillStyle='#0a3b66';
    ctx.beginPath(); ctx.moveTo(90,0); ctx.quadraticCurveTo(10,-34,-90,-4); ctx.quadraticCurveTo(10,28,90,0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-84,-2); ctx.lineTo(-120,-22); ctx.lineTo(-116,0); ctx.lineTo(-120,22); ctx.closePath(); ctx.fill(); ctx.restore(); }
  // jellyfish
  for (const j of jelly){
    const y = sy(j.u + Math.sin(now*.5+j.ph)*.05); if (y < -120 || y > H+120) continue;
    const x = (j.x + Math.sin(now*.15+j.ph)*.04) * W, s = j.s*(layout==='land'?.7:1)*40;
    const pulse = 1 + Math.sin(now*1.6+j.ph)*.08;
    const glow = clamp(1 - lightAt(j.u)*8, .25, 1);
    ctx.save(); ctx.translate(x,y);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0,0,2,0,0,s*1.7); g.addColorStop(0,`rgba(150,230,255,${.45*glow})`); g.addColorStop(1,'rgba(60,140,220,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0,0,s*1.7,0,6.28); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = `rgba(170,220,255,${.5*glow+.15})`;
    ctx.beginPath(); ctx.ellipse(0,0,s*pulse,s*.7/pulse,0,Math.PI,0); ctx.quadraticCurveTo(s*.5,s*.25,0,s*.15); ctx.quadraticCurveTo(-s*.5,s*.25,-s*pulse,0); ctx.fill();
    ctx.strokeStyle = `rgba(190,235,255,${.4*glow+.1})`; ctx.lineWidth = 1.3;
    for (let k=-3;k<=3;k++){ ctx.beginPath(); ctx.moveTo(k*s*.22,s*.1); for (let q=1;q<=6;q++) ctx.lineTo(k*s*.22+Math.sin(now*2+q+k+j.ph)*4, s*.1+q*s*.32); ctx.stroke(); }
    ctx.restore();
  }
  // lanternfish with photophores
  for (const l of lantern){
    const y = sy(l.u + Math.sin(now*.6+l.ph)*.03); if (y < -30 || y > H+30) continue;
    const x = ((l.x + now*.012*(l.ph>3?1:-1))%1+1)%1*(W+60)-30, dir = l.ph>3?1:-1;
    ctx.save(); ctx.translate(x,y); ctx.scale(dir*l.s,l.s);
    ctx.fillStyle='rgba(8,24,44,.9)';
    ctx.beginPath(); ctx.moveTo(12,0); ctx.quadraticCurveTo(0,-7,-12,0); ctx.quadraticCurveTo(0,7,12,0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-10,0); ctx.lineTo(-18,-5); ctx.lineTo(-18,5); ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation='lighter';
    for (let k=0;k<5;k++){ const a=(.5+.5*Math.sin(now*2+k+l.ph)); ctx.fillStyle=`rgba(120,255,230,${.4+.5*a})`; ctx.beginPath(); ctx.arc(8-k*4.5,2.5,1.5,0,6.28); ctx.fill(); }
    ctx.restore();
  }
  // anglerfish at the midnight zone
  const ya = sy(6.3 + Math.sin(now*.3)*.03);
  if (ya > -120 && ya < H+120){
    const x = W*(layout==='tall'?.2:.82) + Math.sin(now*.25)*18, s = layout==='land'?.6:1;
    ctx.save(); ctx.translate(x,ya); ctx.scale(s,s);
    ctx.fillStyle = 'rgba(4,10,20,.95)';
    ctx.beginPath(); ctx.moveTo(-46,0); ctx.quadraticCurveTo(-50,-40,0,-44); ctx.quadraticCurveTo(40,-40,52,-8); ctx.lineTo(30,0); ctx.lineTo(52,14); ctx.quadraticCurveTo(30,34,-10,30); ctx.quadraticCurveTo(-48,26,-46,0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(52,-8); ctx.lineTo(80,-14); ctx.lineTo(70,4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(4,10,20,.95)'; ctx.lineWidth=2.4; ctx.beginPath(); ctx.moveTo(-6,-42); ctx.quadraticCurveTo(-30,-78,-52,-58); ctx.stroke();
    ctx.fillStyle='rgba(235,240,230,.85)';
    for (let k=0;k<6;k++){ ctx.beginPath(); ctx.moveTo(-40+k*5,6); ctx.lineTo(-37+k*5,-5); ctx.lineTo(-34+k*5,6); ctx.fill(); }
    ctx.globalCompositeOperation='lighter';
    const gl = ctx.createRadialGradient(-52,-58,1,-52,-58,50); gl.addColorStop(0,'rgba(190,255,230,.95)'); gl.addColorStop(.25,'rgba(120,255,210,.35)'); gl.addColorStop(1,'rgba(40,200,180,0)');
    ctx.fillStyle=gl; ctx.beginPath(); ctx.arc(-52,-58,50,0,6.28); ctx.fill();
    ctx.restore();
  }
  // squid
  const yq = sy(5.2 + Math.sin(now*.2)*.04);
  if (yq > -140 && yq < H+140){
    const x = W*(layout==='tall'?.78:.9) + Math.sin(now*.4)*10, s = layout==='land'?.6:1;
    ctx.save(); ctx.translate(x,yq); ctx.scale(s,s); ctx.fillStyle='rgba(120,40,70,.7)';
    ctx.beginPath(); ctx.moveTo(0,-60); ctx.quadraticCurveTo(26,-30,14,6); ctx.lineTo(-14,6); ctx.quadraticCurveTo(-26,-30,0,-60); ctx.fill();
    ctx.strokeStyle='rgba(150,60,90,.7)'; ctx.lineWidth=4; for (let k=-3;k<=3;k++){ ctx.beginPath(); ctx.moveTo(k*4,6); ctx.quadraticCurveTo(k*8+Math.sin(now*1.4+k)*8,40,k*5+Math.sin(now+k)*10,80); ctx.stroke(); }
    ctx.restore();
  }
  // siphonophore chain
  const ys = sy(7.1);
  if (ys > -200 && ys < H+200){ const x = W*(layout==='tall'?.84:.74);
    ctx.save(); ctx.globalCompositeOperation='lighter';
    for (let k=0;k<22;k++){ const px = x + Math.sin(now*.5+k*.5)*16 + k*1.5, py = ys + k*13 - 80, a = .5+.4*Math.sin(now*2+k);
      ctx.fillStyle = k%3? `rgba(255,170,120,${a*.6})` : `rgba(130,255,230,${a*.7})`; ctx.beginPath(); ctx.arc(px,py,5+(k%3)*1.5,0,6.28); ctx.fill(); }
    ctx.restore(); }
  // the deep return current: slow streaks of drifting particles, all moving one way
  { const cu = 6.7, a0 = clamp(1 - Math.abs(camU - 7.1)/1.6, 0, 1);
    if (a0 > .02){ ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.lineCap='round';
      for (let k=0;k<26;k++){ const u = cu + (k%7)*.1 + Math.floor(k/7)*.02, y = sy(u + Math.sin(now*.2+k)*.02);
        const sp = .035 + (k%5)*.008, x = (((k*.173 + now*sp) % 1) * (W+260)) - 130, len = 40 + (k%4)*24;
        const g = ctx.createLinearGradient(x-len,y,x,y); g.addColorStop(0,'rgba(120,200,255,0)'); g.addColorStop(1,`rgba(150,215,255,${.45*a0})`);
        ctx.strokeStyle=g; ctx.lineWidth=2+(k%3); ctx.beginPath(); ctx.moveTo(x-len,y); ctx.lineTo(x,y); ctx.stroke(); }
      ctx.restore(); } }
  // amphipods near the trench floor
  { const a1 = clamp((camU - 8.4)/.6, 0, 1); if (a1 > .02){ ctx.save(); ctx.fillStyle=`rgba(220,200,215,${.55*a1})`;
      for (let k=0;k<16;k++){ const x = ((k*.211 + now*.01*(k%2?1:-1))%1+1)%1*W, y = sy(9.1 + (k%5)*.025) + Math.sin(now*2+k)*3;
        ctx.beginPath(); ctx.ellipse(x,y,6,2.4,Math.sin(now+k)*.3,0,6.28); ctx.fill(); ctx.fillRect(x-9,y-.5,4,1.2); }
      ctx.restore(); } }
  // bioluminescent motes (dim to nothing by the hadal zone)
  ctx.save(); ctx.globalCompositeOperation='lighter';
  for (const g of glows){
    const y = sy(g.u); if (y<-10||y>H+10) continue;
    const fade = g.u < 8 ? 1 : clamp(1 - (g.u-8)/1.2, .1, 1);
    const a = (.35+.4*Math.sin(now*1.3+g.ph))*fade;
    const x = g.x*W + Math.sin(now*.2+g.ph)*8;
    ctx.fillStyle = g.c>.5 ? `rgba(110,255,220,${a})` : `rgba(120,190,255,${a})`; ctx.beginPath(); ctx.arc(x,y,g.r*(layout==='land'?.7:1),0,6.28); ctx.fill();
  }
  ctx.restore();
  // challenger deep floor
  const yf = sy(9.24);
  if (yf < H+20){
    ctx.fillStyle='#010207'; ctx.beginPath(); ctx.moveTo(0,H+10); ctx.lineTo(0,yf+10);
    for (let x=0;x<=W;x+=14) ctx.lineTo(x, yf + Math.sin(x*.03)*10 + Math.sin(x*.09)*4);
    ctx.lineTo(W,H+10); ctx.closePath(); ctx.fill();
    // a pale snailfish near the floor
    const sx = W*(layout==='tall'?.3:.8), sy2 = yf-26;
    ctx.save(); ctx.translate(sx,sy2); ctx.globalAlpha=.7; ctx.fillStyle='rgba(210,200,230,.8)';
    ctx.beginPath(); ctx.moveTo(18,0); ctx.quadraticCurveTo(6,-12,-14,-2); ctx.quadraticCurveTo(6,10,18,0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-12,-2); ctx.lineTo(-30,-7+Math.sin(now*3)*2); ctx.lineTo(-30,7+Math.sin(now*3)*2); ctx.closePath(); ctx.fill(); ctx.restore();
  }
}
function drawSnow(){
  const amt = clamp(.35 + camU*.08,.35,1);
  ctx.fillStyle='rgba(225,245,255,.6)';
  for (let i=0;i<snow.length*amt;i++){
    const s = snow[i];
    const y = (((s.y + now*s.v*.2 - camU*unit()/H*.9) % 1)+1)%1 * H;
    const x = ((s.x + Math.sin(now*.3+s.ph)*.01)%1) * W;
    ctx.globalAlpha = (.25 + .35*(s.s/2)) * (i%3?0.7:1); ctx.beginPath(); ctx.arc(x,y,s.s*(layout==='land'?.8:1.1),0,6.28); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawGauge(){
  // pure graphic: ten zone ticks along the right edge with the drop's place on them
  const gx = W - 8, gh = Math.min(H*.5, 260), gy = layout==='land' ? H*.2 : H*.22;
  const total = 9;
  ctx.save(); ctx.lineWidth = 2;
  for (let k=0;k<10;k++){
    const y = gy + (k/total)*gh; const c = Z[k].c[1];
    ctx.strokeStyle = rgb(c.map(v=>Math.min(255,v*1.8+30)),.9); ctx.beginPath(); ctx.moveTo(gx-(k===Math.round(camU)?14:8),y); ctx.lineTo(gx,y); ctx.stroke();
  }
  const py = gy + clamp(camU,0,9)/total*gh;
  ctx.fillStyle = '#ffc56b'; ctx.beginPath(); ctx.arc(gx-24,py,5,0,6.28); ctx.fill();
  ctx.restore();
}
function drawDrop(){
  const p = dropPos(), r = layout==='land' ? 13 : 17;
  const warm = clamp(1 - camU/3.5, 0, 1);       // warm gold at the surface, cooling to ice blue
  const core = mix([200,240,255],[255,190,110],warm);
  ctx.save(); ctx.globalCompositeOperation='lighter';
  const g = ctx.createRadialGradient(p.x,p.y,1,p.x,p.y,r*3.4);
  g.addColorStop(0,rgb(core,.9)); g.addColorStop(.35,rgb(core,.35)); g.addColorStop(1,rgb(core,0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x,p.y,r*3.4,0,6.28); ctx.fill();
  ctx.restore();
  ctx.fillStyle = rgb(mix(core,[255,255,255],.55),.98); ctx.beginPath(); ctx.arc(p.x,p.y,r*.62,0,6.28); ctx.fill(); ctx.strokeStyle='rgba(10,50,90,.55)'; ctx.lineWidth=2; ctx.stroke();
  // dye trail: a thread of bubbles rising behind the sinking drop
  if (anim){ ctx.fillStyle = rgb(core,.5); for (let k=1;k<=10;k++){ ctx.beginPath(); ctx.arc(p.x+Math.sin(now*3+k)*3, p.y - k*r*.9, r*.4*(1-k/12),0,6.28); ctx.fill(); } }
}
function drawVignette(){
  const g = ctx.createRadialGradient(W*.55,H*.45,Math.min(W,H)*.35,W*.55,H*.5,Math.max(W,H)*.8);
  g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,4,12,.35)');
  ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
}
function draw(){
  drawWater(); drawRays(); drawCaustics(); drawLife(); drawSnow(); drawDrop(); drawVignette(); drawGauge();
}
function frame(ts){
  now = (ts - t0)/1000;
  if (anim){
    const k = Math.min(1,(ts-anim.t)/anim.d), e = k<.5 ? 2*k*k : 1-Math.pow(-2*k+2,2)/2;
    camU = lerp(anim.from, anim.to, e);
    if (k >= 1){ camU = anim.to; const cb = anim.done; anim = null; cb && cb(); }
    updateChip();
  }
  draw();
  requestAnimationFrame(frame);
}
function goto(u, after){
  const d = reduced ? 0 : (900 + Math.abs(u-camU)*650);
  if (reduced || Math.abs(u-camU) < .001){ camU = u; anim = null; updateChip(); after && after(); return; }
  anim = {from:camU, to:u, t:performance.now(), d, done:after};
  updateChip();
}
function updateChip(){
  const u = camU, m = depthM(u);
  $('#chip-depth').textContent = (m < 10 ? m.toFixed(0) : Math.round(m).toLocaleString('en-US')) + ' m';
  $('#chip-temp').textContent = zoneVal(u,'t').toFixed(zoneVal(u,'t') < 10 ? 1 : 0).replace(/\.0$/,'') + ' °C';
  $('#chip-atm').textContent = Math.round(zoneVal(u,'atm')).toLocaleString('en-US') + ' atm';
}

/* ---- UI ---- */
const elTitle = $('#q-title'), elCopy = $('#q-copy'), elChoices = $('#choices'), elHint = $('#hint'), elPrimary = $('#primary'), elBack = $('#back');
function render(){
  document.body.dataset.phase = step < 0 ? 'cover' : 'step'; document.body.dataset.ans = answered ? '1' : '0';
  elBack.hidden = step < 0;
  elHint.textContent = '';
  if (step < 0){
    elPrimary.hidden = false; elPrimary.textContent = 'Begin'; elChoices.hidden = true; elCopy.textContent = '';
    $('#status').textContent = 'Cold Blob. Press Begin to follow one drop of Gulf Stream water down.';
    return;
  }
  const s = STEPS[step];
  elTitle.textContent = s.title;
  elChoices.hidden = false; elChoices.textContent = '';
  elCopy.textContent = '';
  if (answered){
    const b = document.createElement('div'); b.className='choice right'; b.setAttribute('role','note'); b.textContent = s.opts[s.ok]; elChoices.appendChild(b);
    elCopy.textContent = s.copy;
    elPrimary.hidden = false; elPrimary.textContent = step === STEPS.length-1 ? 'Dive again' : 'Keep sinking';
  } else {
    s.opts.forEach((o,i) => {
      const b = document.createElement('button'); b.type='button'; b.className='choice'; b.textContent = o;
      if (wrongSeen[step+':'+i]){ b.classList.add('not-ready'); b.setAttribute('aria-hidden','true'); b.tabIndex = -1; }
      b.addEventListener('click', () => choose(i,b));
      elChoices.appendChild(b);
    });
    elPrimary.hidden = true;
  }
  $('#status').textContent = s.title;
}
function choose(i,btn){
  const s = STEPS[step];
  if (btn.classList.contains('not-ready')) return;
  btn.blur();
  if (i === s.ok){ answered = true; render(); return; }
  wrongSeen[step+':'+i] = true; btn.classList.add('not-ready'); btn.setAttribute('aria-hidden','true'); btn.tabIndex = -1;
  elHint.textContent = s.hint[i] || 'Not quite. Try another.';
}
function advance(){
  if (anim) return;
  if (step < 0){ step = 0; answered = false; wrongSeen = {}; goto(STEPS[0].u, render); render(); return; }
  if (!answered) return;
  if (step === STEPS.length-1){ step = -1; answered = false; goto(0, render); render(); return; }
  step++; answered = false; wrongSeen = {}; render(); goto(STEPS[step].u);
}
function retreat(){
  if (anim || step < 0) return;
  if (step === 0){ step = -1; answered = false; render(); goto(0); return; }
  step--; answered = false; wrongSeen = {}; render(); goto(STEPS[step].u);
}
elPrimary.addEventListener('click', () => { elPrimary.blur(); advance(); });
elBack.addEventListener('click', () => { elBack.blur(); retreat(); });
const about = $('#about');
$('#info').addEventListener('click', () => { about.showModal(); });
addEventListener('keydown', (e) => {
  if (e.repeat || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
  if (about.open) return;
  const t = e.target, tag = t && t.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'A' || tag === 'BUTTON') return;
  if (e.key === 'ArrowRight'){ e.preventDefault(); if (step === STEPS.length-1 && answered) return; advance(); }
  else if (e.key === 'ArrowLeft'){ e.preventDefault(); retreat(); }
});
// test and debugging hook
if (location.hash === '#debug') window.__cb = () => ({step, answered, camU, depth: depthM(camU), anim: !!anim});

render(); resize(); updateChip();
requestAnimationFrame(frame);
})();
