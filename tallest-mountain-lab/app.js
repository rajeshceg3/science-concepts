/* The Other Tallest Mountain - Everest, Chimborazo, Mauna Kea: three honest rulers */
(function(){
'use strict';
var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var $ = function(id){ return document.getElementById(id); };
var SVGNS = 'http://www.w3.org/2000/svg';
function el(tag, attrs, parent){
  var n = document.createElementNS(SVGNS, tag);
  if(attrs) for(var k in attrs) n.setAttribute(k, attrs[k]);
  if(parent) parent.appendChild(n);
  return n;
}
function txt(parent, x, y, str, attrs){
  var t = el('text', attrs || {}, parent);
  t.setAttribute('x', x); t.setAttribute('y', y);
  t.textContent = str;
  return t;
}
function buzz(){ if(navigator.vibrate){ try{ navigator.vibrate(10); }catch(e){} } }
function slider(parent, min, max, step, val, label){
  var wrap = parent.querySelector('.slider-wrap');
  if(!wrap){ wrap = document.createElement('div'); wrap.className = 'slider-wrap'; }
  var s = document.createElement('input');
  s.type = 'range'; s.min = min; s.max = max; s.step = step; s.value = val;
  s.className = 'u-slider';
  s.setAttribute('aria-label', label);
  wrap.appendChild(s);
  if(!wrap.parentNode) parent.appendChild(wrap);
  return s;
}
function sliderLabels(parent, left, right, mid){
  var d = parent.querySelector('.slider-labels');
  if(!d){ d = document.createElement('div'); d.className = 'slider-labels'; }
  var a = document.createElement('span'); a.textContent = left;
  d.appendChild(a);
  if(mid){ var m = document.createElement('span'); m.textContent = mid; d.appendChild(m); }
  var b = document.createElement('span'); b.textContent = right;
  d.appendChild(b);
  var wrap = parent.querySelector('.slider-wrap');
  if(wrap && wrap.nextSibling !== d) parent.insertBefore(d, wrap.nextSibling);
  else if(!d.parentNode) parent.appendChild(d);
}
function fmt(n){ return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
var RAD = Math.PI/180;

/* =========================================================
   engine
========================================================= */
var STEPS = ['the-champion','where-the-tape-starts','not-a-ball','a-second-tape','the-volcano-on-the-bulge','the-third-tape','three-champions'];
var HINTS = [
  'Raise the tape.',
  'Rock the sea.',
  'Spin it.',
  'Walk the surface.',
  'Switch the tape.',
  'Measure it.',
  'Pick a tape.'
];
var cur = 0, playing = false, timer = null;
var dotsHost = $('dots'), hintEl = $('hint');
var nextBtn = $('nextBtn'), backBtn = $('backBtn'), resetBtn = $('resetBtn'), playBtn = $('playBtn');
var dlg = $('infoDlg');
for(var d=0; d<STEPS.length; d++){ var iEl = document.createElement('i'); dotsHost.appendChild(iEl); }
var dotEls = dotsHost.children;

function show(i){
  cur = Math.max(0, Math.min(STEPS.length-1, i));
  for(var s=0; s<STEPS.length; s++){
    $(STEPS[s]).hidden = (s !== cur);
    dotEls[s].className = (s === cur) ? 'on' : '';
  }
  $('lede').classList.toggle('off', cur !== 0);
  hintEl.textContent = HINTS[cur];
  nextBtn.textContent = (cur === STEPS.length-1) ? 'Replay' : 'Next';
  $('steps').scrollTop = 0;
}
function pausePlay(){
  playing = false;
  if(timer){ clearTimeout(timer); timer = null; }
  $('playIco').style.display = '';
  $('pauseIco').style.display = 'none';
  playBtn.setAttribute('aria-label', 'Play journey');
}
function tick(){
  if(!playing) return;
  if(cur < STEPS.length-1){ show(cur+1); timer = setTimeout(tick, 9000); }
  else pausePlay();
}
function startPlay(){
  if(playing) return;
  playing = true;
  $('playIco').style.display = 'none';
  $('pauseIco').style.display = '';
  playBtn.setAttribute('aria-label', 'Pause journey');
  timer = setTimeout(tick, 9000);
}
function next(){ pausePlay(); buzz(); show(cur === STEPS.length-1 ? 0 : cur+1); }
function back(){ pausePlay(); show(cur-1); }
nextBtn.addEventListener('click', next);
backBtn.addEventListener('click', back);
resetBtn.addEventListener('click', function(){ pausePlay(); resetToys(); show(0); });
playBtn.addEventListener('click', function(){ playing ? pausePlay() : startPlay(); });
$('infoBtn').addEventListener('click', function(){ dlg.showModal(); });
document.addEventListener('keydown', function(e){
  if(dlg.open){
    if(e.key === 'Tab'){
      var f = dlg.querySelectorAll('button, a[href]');
      if(f.length){
        var first = f[0], last = f[f.length-1], a = document.activeElement;
        if(e.shiftKey && (a === first || a === dlg || a === document.body)){ e.preventDefault(); last.focus(); }
        else if(!e.shiftKey && (a === last || a === dlg || a === document.body)){ e.preventDefault(); first.focus(); }
      }
    }
    return;
  }
  if(!window.matchMedia('(min-width:900px)').matches) return;
  if(e.target && e.target.closest && e.target.closest('input,button,textarea,select,[role="button"],[role="slider"]')) return;
  if(e.key === 'ArrowRight' || e.key === ' '){ e.preventDefault(); next(); }
  else if(e.key === 'ArrowLeft'){ e.preventDefault(); back(); }
});
var tx0 = null, ty0 = null;
var mainEl = $('steps');
mainEl.addEventListener('touchstart', function(e){ tx0 = e.touches[0].clientX; ty0 = e.touches[0].clientY; }, {passive:true});
mainEl.addEventListener('touchend', function(e){
  if(tx0 === null) return;
  var dx = e.changedTouches[0].clientX - tx0, dy = e.changedTouches[0].clientY - ty0;
  if(Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy)*1.4){ dx < 0 ? next() : back(); }
  tx0 = ty0 = null;
}, {passive:true});
mainEl.addEventListener('pointerdown', function(){ if(playing) pausePlay(); }, true);

/* shared bits */
function star(svg, cx, cy, r, cls){
  var pts = [];
  for(var i=0; i<10; i++){
    var rr = (i%2===0) ? r : r*0.45;
    var a = -Math.PI/2 + i*Math.PI/5;
    pts.push((cx+rr*Math.cos(a)).toFixed(1) + ',' + (cy+rr*Math.sin(a)).toFixed(1));
  }
  return el('polygon', {points:pts.join(' '), 'class':cls || 'f-brassg s-brass', 'stroke-width':1.4, 'pointer-events':'none'}, svg);
}
function mountain(svg, x, baseY, w, h, fillCls){
  el('path', {d:'M' + (x-w/2) + ' ' + baseY + ' L' + x + ' ' + (baseY-h) + ' L' + (x+w/2) + ' ' + baseY + ' Z', 'class':fillCls || 'f-ind', 'pointer-events':'none'}, svg);
  var sw = w*0.16, sh = h*0.3;
  el('path', {d:'M' + (x-sw) + ' ' + (baseY-h+sh) + ' L' + x + ' ' + (baseY-h) + ' L' + (x+sw) + ' ' + (baseY-h+sh) + ' L' + (x+sw*0.4) + ' ' + (baseY-h+sh*0.72) + ' L' + x + ' ' + (baseY-h+sh*0.94) + ' L' + (x-sw*0.4) + ' ' + (baseY-h+sh*0.72) + ' Z', 'class':'f-paper2', 'pointer-events':'none'}, svg);
}

/* =========================================================
   STEP 1 - the champion: raise the tape on Everest
========================================================= */
var tapeSet, tapeReset;
(function(){
  var host = $('art1');
  var canvasHost = host.querySelector('.art-canvas') || host;
  var svg = el('svg', {viewBox:'0 0 640 330', role:'group', 'aria-label':'Mount Everest above the sea, with a tape you raise to the summit'}, canvasHost);
  var cap = $('champCap');
  var SEA = 292, SUMMIT = 64, X = 320;
  /* sea */
  el('rect', {x:0, y:SEA, width:640, height:38, 'class':'f-ind', opacity:'0.55', 'pointer-events':'none'}, svg);
  el('line', {x1:0, y1:SEA, x2:640, y2:SEA, 'class':'s-faint', 'stroke-width':1.6, 'stroke-dasharray':'6 7', 'pointer-events':'none'}, svg);
  txt(svg, 624, SEA-12, 'SEA LEVEL', {'class':'t-sans f-faint', 'font-size':'22', 'letter-spacing':'2', 'text-anchor':'end', 'pointer-events':'none'});
  /* Everest */
  mountain(svg, X, SEA, 300, SEA-SUMMIT, 'f-ind');
  txt(svg, X, SEA+30, 'MOUNT EVEREST', {'class':'t-sans f-paper2', 'font-size':'22', 'letter-spacing':'2', 'text-anchor':'middle', 'pointer-events':'none'});
  txt(svg, X+170, 96, 'NEPAL - TIBET BORDER', {'class':'t-sans f-faint', 'font-size':'22', 'letter-spacing':'1', 'text-anchor':'middle', 'pointer-events':'none'});
  /* the tape */
  var tape = el('line', {x1:X-96, y1:SEA, x2:X-96, y2:SEA, 'class':'s-brass', 'stroke-width':3, 'pointer-events':'none'}, svg);
  var tapeEnd = el('circle', {cx:X-96, cy:SEA, r:8, 'class':'f-brass', 'pointer-events':'none'}, svg);
  var readT = txt(svg, X-120, SEA-10, '0 m', {'class':'t-serif f-brassb', 'font-size':'30', 'text-anchor':'end', 'pointer-events':'none'});
  var crown = star(svg, X, SUMMIT-26, 16);
  crown.setAttribute('opacity', '0');
  function place(m){
    var frac = Math.min(1, m/8848.86);
    var y = SEA - frac*(SEA-SUMMIT);
    tape.setAttribute('y2', y); tapeEnd.setAttribute('cy', y);
    readT.setAttribute('y', Math.max(30, y-10));
    readT.textContent = (m >= 8848 ? '8,848.86 m' : fmt(m) + ' m');
    readT.setAttribute('x', Math.max(X-120, readT.getComputedTextLength() + 16));
    var top = m >= 8848;
    crown.setAttribute('opacity', top ? '1' : '0');
    cap.textContent = top ? '8,848.86 meters - agreed by Nepal and China on 8 December 2020.' : 'The tallest mountain above mean sea level.';
  }
  var s = slider(host, 0, 8849, 1, 0, 'Raise the tape from sea level to the summit of Everest');
  sliderLabels(host, 'sea level', 'the summit');
  s.addEventListener('input', function(){ pausePlay(); place(+s.value); });
  place(0);
  tapeSet = function(){ s.value = 8849; place(8849); };
  tapeReset = function(){ s.value = 0; place(0); };
})();

/* =========================================================
   STEP 2 - where the tape starts: rock the sea
========================================================= */
var seaSet, seaReset;
(function(){
  var host = $('art2');
  var canvasHost = host.querySelector('.art-canvas') || host;
  var svg = el('svg', {viewBox:'0 0 640 330', role:'group', 'aria-label':'A wavy sea you rock up and down; the average line stays fixed'}, canvasHost);
  var cap = $('seaCap');
  var DATUM = 150;
  /* fixed datum */
  el('line', {x1:0, y1:DATUM, x2:640, y2:DATUM, 'class':'s-brass', 'stroke-width':2.2, 'stroke-dasharray':'8 7', 'pointer-events':'none'}, svg);
  txt(svg, 16, DATUM-34, 'MEAN SEA LEVEL - THE AVERAGE', {'class':'t-sans f-brassb', 'font-size':'22', 'letter-spacing':'2', 'pointer-events':'none'});
  txt(svg, 16, DATUM-10, 'the tape starts here', {'class':'t-sans f-faint', 'font-size':'22', 'font-style':'italic', 'pointer-events':'none'});
  /* moving sea */
  var wy = 0;
  var water = el('path', {'class':'f-ind', opacity:'0.75', 'pointer-events':'none'}, svg);
  var surfT = txt(svg, 624, 0, '', {'class':'t-sans f-soft', 'font-size':'22', 'font-style':'italic', 'text-anchor':'end', 'pointer-events':'none'});
  function wavePath(off){
    var y = 220 + off, d = 'M0 ' + y;
    for(var x=0; x<=640; x+=40){
      d += ' Q' + (x+20) + ' ' + (y + (x%80===0?-9:9)) + ' ' + (x+40) + ' ' + y;
    }
    return d + ' L640 330 L0 330 Z';
  }
  function place(){
    water.setAttribute('d', wavePath(wy));
    surfT.setAttribute('y', 220+wy-16);
    surfT.textContent = wy === 0 ? 'the water' : (wy < 0 ? 'the water: higher' : 'the water: lower');
  }
  var hit = el('rect', {x:0, y:170, width:640, height:160, fill:'transparent', cursor:'grab', role:'slider', tabindex:'0',
    'aria-label':'The sea. Rock it up and down.', 'aria-valuemin':-40, 'aria-valuemax':40, 'aria-valuenow':0}, svg);
  function toVG(e){
    var r = svg.getBoundingClientRect();
    return { x:(e.clientX-r.left)/r.width*640, y:(e.clientY-r.top)/r.height*330 };
  }
  var dragging = false, startY = 0, startW = 0, rocked = false;
  hit.addEventListener('pointerdown', function(e){
    pausePlay(); dragging = true; startY = toVG(e).y; startW = wy;
    if(hit.setPointerCapture) hit.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  hit.addEventListener('pointermove', function(e){
    if(!dragging) return;
    wy = Math.max(-40, Math.min(40, startW + (toVG(e).y - startY)));
    hit.setAttribute('aria-valuenow', Math.round(wy));
    rocked = true; place(); e.preventDefault();
  });
  function up(){
    if(dragging && rocked){ cap.textContent = 'High or low, the tape still starts at the average.'; }
    dragging = false;
  }
  hit.addEventListener('pointerup', up);
  hit.addEventListener('pointercancel', up);
  hit.addEventListener('keydown', function(e){
    var st = e.shiftKey ? 2 : 8;
    if(e.key==='ArrowUp'){ wy = Math.max(-40, wy-st); }
    else if(e.key==='ArrowDown'){ wy = Math.min(40, wy+st); }
    else return;
    e.preventDefault(); e.stopPropagation(); pausePlay();
    hit.setAttribute('aria-valuenow', Math.round(wy));
    rocked = true; place(); up();
  });
  place();
  seaSet = function(){ wy = -30; rocked = true; place(); cap.textContent = 'High or low, the tape still starts at the average.'; };
  seaReset = function(){ wy = 0; rocked = false; place(); cap.textContent = 'The average stays put.'; };
})();

/* =========================================================
   STEP 3 - not a ball: spin the planet
========================================================= */
var spinSet, spinReset;
(function(){
  var host = $('art3');
  var canvasHost = host.querySelector('.art-canvas') || host;
  var svg = el('svg', {viewBox:'0 0 640 330', role:'group', 'aria-label':'The planet as a circle that bulges at its middle as you spin it'}, canvasHost);
  var cap = $('spinCap');
  var CX = 320, CY = 168, R = 108;
  var glob = el('ellipse', {cx:CX, cy:CY, rx:R, ry:R, 'class':'f-ind', opacity:'0.85', 'pointer-events':'none'}, svg);
  /* axes */
  var eqL = el('line', {x1:CX-R-30, y1:CY, x2:CX+R+30, y2:CY, 'class':'s-faint', 'stroke-width':1.2, 'stroke-dasharray':'3 6', 'pointer-events':'none'}, svg);
  var poL = el('line', {x1:CX, y1:CY-R-30, x2:CX, y2:CY+R+30, 'class':'s-faint', 'stroke-width':1.2, 'stroke-dasharray':'3 6', 'pointer-events':'none'}, svg);
  var eqT = txt(svg, CX, CY+R+30, '', {'class':'t-sans f-soft', 'font-size':'22', 'text-anchor':'middle', 'pointer-events':'none'});
  var poT = txt(svg, CX, CY-R-30, '', {'class':'t-sans f-soft', 'font-size':'22', 'text-anchor':'middle', 'pointer-events':'none'});
  /* a rim dot that rides around as you spin */
  var dot = el('circle', {cx:CX+R, cy:CY, r:8, 'class':'f-brass', 'pointer-events':'none'}, svg);
  function place(v){
    var f = v/100;
    var rx = R*(1 + f*0.30), ry = R*(1 - f*0.13);
    glob.setAttribute('rx', rx); glob.setAttribute('ry', ry);
    eqL.setAttribute('x1', CX-rx-30); eqL.setAttribute('x2', CX+rx+30);
    poL.setAttribute('y1', CY-ry-30); poL.setAttribute('y2', CY+ry+30);
    eqT.setAttribute('y', CY+ry+30);
    poT.setAttribute('y', CY-ry-30);
    eqT.textContent = f > 0.02 ? '6,378.137 km to the Equator' : '';
    poT.textContent = f > 0.02 ? '6,356.752 km to the poles' : '';
    var a = -f*2.2*Math.PI;
    dot.setAttribute('cx', CX + rx*Math.cos(a)); dot.setAttribute('cy', CY + ry*Math.sin(a));
    if(f === 0) cap.textContent = "NASA's radii: 6,378.137 km to the Equator, 6,356.752 km to the poles.";
    else if(f < 0.99) cap.textContent = 'Drawn exaggerated - the real flattening is 0.34%.';
    else cap.textContent = 'The Equator stands about 21 km farther out than the poles.';
  }
  var s = slider(host, 0, 100, 1, 0, 'Spin the planet');
  sliderLabels(host, 'still', 'spinning');
  s.addEventListener('input', function(){ pausePlay(); place(+s.value); });
  place(0);
  spinSet = function(){ s.value = 100; place(100); };
  spinReset = function(){ s.value = 0; place(0); };
})();

/* =========================================================
   STEP 4 - a second tape: walk the surface from pole to equator
========================================================= */
var walkSet, walkReset;
(function(){
  var host = $('art4');
  var canvasHost = host.querySelector('.art-canvas') || host;
  var svg = el('svg', {viewBox:'0 0 640 330', role:'group', 'aria-label':'A quarter of the planet from pole to equator; walk the surface and watch the tape from the center grow'}, canvasHost);
  var cap = $('walkCap');
  var CX = 80, CY = 300; /* center of the Earth, bottom left */
  var A = 430, B = 250;  /* drawn radii, bulge exaggerated */
  /* the surface arc */
  var d = 'M' + CX + ' ' + (CY-B) + ' A ' + A + ' ' + B + ' 0 0 1 ' + (CX+A) + ' ' + CY;
  el('path', {d:d, fill:'none', 'class':'s-ind', 'stroke-width':3, 'pointer-events':'none'}, svg);
  el('circle', {cx:CX, cy:CY, r:7, 'class':'f-ink', 'pointer-events':'none'}, svg);
  txt(svg, CX+10, CY-12, 'CENTER OF THE EARTH', {'class':'t-sans f-faint', 'font-size':'22', 'letter-spacing':'1', 'pointer-events':'none'});
  txt(svg, CX+16, CY-B-18, 'NORTH POLE', {'class':'t-sans f-soft', 'font-size':'22', 'letter-spacing':'1', 'text-anchor':'start', 'pointer-events':'none'});
  txt(svg, 636, CY-26, 'EQUATOR', {'class':'t-sans f-soft', 'font-size':'22', 'letter-spacing':'1', 'text-anchor':'end', 'pointer-events':'none'});
  /* the tape and walker */
  var tapeL = el('line', {x1:CX, y1:CY, x2:CX, y2:CY-B, 'class':'s-brass', 'stroke-width':3, 'pointer-events':'none'}, svg);
  var readT = txt(svg, 624, 52, '', {'class':'t-serif f-brassb', 'font-size':'30', 'text-anchor':'end', 'pointer-events':'none'});
  var latT = txt(svg, 624, 82, '', {'class':'t-sans f-faint', 'font-size':'22', 'text-anchor':'end', 'pointer-events':'none'});
  var phi = 90; /* degrees from equator: 90 = pole, 0 = equator */
  function arcPos(p){
    var t = (90-p)*RAD; /* 0 at pole .. 90deg at equator */
    return { x: CX + A*Math.sin(t), y: CY - B*Math.cos(t) };
  }
  function radiusKm(p){
    var a = 6378.137, b = 6356.752, t = (90-p)*RAD;
    return a*b/Math.sqrt(Math.pow(b*Math.sin(t),2) + Math.pow(a*Math.cos(t),2));
  }
  var walker = el('g', {cursor:'grab', role:'slider', tabindex:'0', 'aria-label':'The walker. Walk the surface from the pole to the Equator.', 'aria-valuemin':0, 'aria-valuemax':90, 'aria-valuenow':90}, svg);
  el('circle', {cx:0, cy:0, r:56, fill:'transparent'}, walker);
  el('circle', {cx:0, cy:0, r:13, 'class':'f-brassg s-brass', 'stroke-width':2}, walker);
  function place(){
    var p = arcPos(phi);
    walker.setAttribute('transform', 'translate(' + p.x + ',' + p.y + ')');
    walker.setAttribute('aria-valuenow', Math.round(phi));
    tapeL.setAttribute('x2', p.x); tapeL.setAttribute('y2', p.y);
    var r = radiusKm(phi);
    readT.textContent = r.toLocaleString('en-US', {maximumFractionDigits:1, minimumFractionDigits:1}) + ' km';
    latT.textContent = phi >= 89 ? 'at the North Pole' : (phi <= 1 ? 'at the Equator' : 'latitude ' + Math.round(phi) + ' degrees N');
    if(phi <= 1) cap.textContent = "About 21 km farther out than at the pole - derived from NASA's radii.";
    else if(phi >= 89) cap.textContent = "6,356.752 km - NASA's polar radius.";
    else cap.textContent = 'The tape grows as you near the Equator.';
  }
  function toVG(e){
    var r = svg.getBoundingClientRect();
    return { x:(e.clientX-r.left)/r.width*640, y:(e.clientY-r.top)/r.height*330 };
  }
  var dragging = false;
  walker.addEventListener('pointerdown', function(e){
    pausePlay(); dragging = true;
    if(walker.setPointerCapture) walker.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  walker.addEventListener('pointermove', function(e){
    if(!dragging) return;
    var p = toVG(e);
    var t = Math.atan2((p.x-CX)/A, (CY-p.y)/B); /* 0 at pole, pi/2 at equator */
    phi = Math.max(0, Math.min(90, 90 - t/RAD));
    place(); e.preventDefault();
  });
  function up(){ dragging = false; }
  walker.addEventListener('pointerup', up);
  walker.addEventListener('pointercancel', up);
  walker.addEventListener('keydown', function(e){
    var st = e.shiftKey ? 1 : 5;
    if(e.key==='ArrowRight' || e.key==='ArrowDown'){ phi = Math.max(0, phi-st); }
    else if(e.key==='ArrowLeft' || e.key==='ArrowUp'){ phi = Math.min(90, phi+st); }
    else return;
    e.preventDefault(); e.stopPropagation(); pausePlay(); place();
  });
  place();
  walkSet = function(){ phi = 0; place(); };
  walkReset = function(){ phi = 90; place(); };
})();

/* =========================================================
   STEP 5 - the volcano on the bulge: switch the tape
========================================================= */
var crownSet, crownReset;
(function(){
  var host = $('art5');
  var canvasHost = host.querySelector('.art-canvas') || host;
  var svg = el('svg', {viewBox:'0 0 640 330', role:'group', 'aria-label':'Everest and Chimborazo side by side; switch the tape between sea level and the center of the Earth'}, canvasHost);
  var cap = $('crownCap');
  var SEA = 250;
  /* ground profile: a gentle bulge arc, exaggerated */
  el('path', {d:'M0 ' + (SEA+40) + ' Q320 ' + (SEA+8) + ' 640 ' + (SEA+40) + ' L640 330 L0 330 Z', 'class':'f-ind', opacity:'0.35', 'pointer-events':'none'}, svg);
  /* Everest: left, at 28 deg N, off the bulge peak */
  var EX = 170, CXB = 470;
  var eBase = 290, cBase = 284;
  mountain(svg, EX, eBase, 190, 136, 'f-ind');   /* summit at y=154 */
  mountain(svg, CXB, cBase, 170, 102, 'f-indd'); /* summit at y=182 */
  txt(svg, EX, 88, 'EVEREST - 28°N', {'class':'t-sans f-soft', 'font-size':'22', 'letter-spacing':'1', 'text-anchor':'middle', 'pointer-events':'none'});
  txt(svg, CXB, 88, 'CHIMBORAZO - 1°S', {'class':'t-sans f-soft', 'font-size':'22', 'letter-spacing':'1', 'text-anchor':'middle', 'pointer-events':'none'});
  /* sea-level line */
  var seaL = el('line', {x1:0, y1:SEA, x2:640, y2:SEA, 'class':'s-faint', 'stroke-width':1.6, 'stroke-dasharray':'6 7', 'pointer-events':'none'}, svg);
  var seaT = txt(svg, 320, SEA-10, 'SEA LEVEL', {'class':'t-sans f-faint', 'font-size':'22', 'letter-spacing':'2', 'text-anchor':'middle', 'pointer-events':'none'});
  /* center fan lines */
  var fan1 = el('line', {x1:320, y1:560, x2:EX, y2:154, 'class':'s-brass', 'stroke-width':1.6, 'stroke-dasharray':'3 6', opacity:'0', 'pointer-events':'none'}, svg);
  var fan2 = el('line', {x1:320, y1:560, x2:CXB, y2:182, 'class':'s-brass', 'stroke-width':1.6, 'stroke-dasharray':'3 6', opacity:'0', 'pointer-events':'none'}, svg);
  var cenT = txt(svg, 320, 32, '', {'class':'t-sans f-brassb', 'font-size':'22', 'letter-spacing':'1', 'text-anchor':'middle', 'pointer-events':'none'});
  /* tapes on each summit */
  var eTape = el('line', {x1:EX-70, y1:SEA, x2:EX-70, y2:154, 'class':'s-brass', 'stroke-width':3, 'pointer-events':'none'}, svg);
  var cTape = el('line', {x1:CXB+66, y1:SEA, x2:CXB+66, y2:182, 'class':'s-brass', 'stroke-width':3, 'pointer-events':'none'}, svg);
  var eRead = txt(svg, 16, 60, '8,848.86 m', {'class':'t-sans f-brassb', 'font-size':'22', 'text-anchor':'start', 'pointer-events':'none'});
  var cRead = txt(svg, 624, 60, '6,268 m', {'class':'t-sans f-brassb', 'font-size':'22', 'text-anchor':'end', 'pointer-events':'none'});
  var crownE = star(svg, EX, 112, 15);
  var crownC = star(svg, CXB, 112, 15);
  var mode = 0; /* 0 sea, 1 center */
  function place(){
    if(mode === 0){
      seaL.setAttribute('opacity','1'); seaT.setAttribute('opacity','1');
      fan1.setAttribute('opacity','0'); fan2.setAttribute('opacity','0');
      cenT.textContent = '';
      crownE.setAttribute('opacity','1'); crownC.setAttribute('opacity','0');
      eRead.textContent = '8,848.86 m'; cRead.textContent = '6,268 m';
      cap.textContent = 'From the sea, Everest leads by 2,581 meters.';
    } else {
      seaL.setAttribute('opacity','0.25'); seaT.setAttribute('opacity','0.4');
      fan1.setAttribute('opacity','1'); fan2.setAttribute('opacity','1');
      cenT.textContent = 'TAPES RUN TO THE CENTER';
      crownE.setAttribute('opacity','0'); crownC.setAttribute('opacity','1');
      eRead.textContent = '≈6,382 km'; cRead.textContent = '6,384 km';
      cap.textContent = "From the center, Chimborazo leads by over 2,072 meters - NOAA. Guinness: its summit is about 6,384 km out.";
    }
  }
  var s = slider(host, 0, 1, 1, 0, 'Switch the tape: from the sea, or from the center of the Earth');
  sliderLabels(host, 'from the sea', 'from the center');
  s.addEventListener('input', function(){ pausePlay(); mode = +s.value; place(); });
  place();
  crownSet = function(){ s.value = 1; mode = 1; place(); };
  crownReset = function(){ s.value = 0; mode = 0; place(); };
})();

/* =========================================================
   STEP 6 - the third tape: measure Mauna Kea from its base
========================================================= */
var maunaSet, maunaReset;
(function(){
  var host = $('art6');
  var canvasHost = host.querySelector('.art-canvas') || host;
  var svg = el('svg', {viewBox:'0 0 640 330', role:'group', 'aria-label':'Mauna Kea rising from the Pacific floor; drag the ruler from base to peak'}, canvasHost);
  var cap = $('maunaCap');
  var SEA = 120, BASE = 296, PEAK = 76, X = 330;
  /* ocean */
  el('rect', {x:0, y:SEA, width:640, height:330-SEA, 'class':'f-ind', opacity:'0.55', 'pointer-events':'none'}, svg);
  el('line', {x1:0, y1:SEA, x2:640, y2:SEA, 'class':'s-faint', 'stroke-width':1.6, 'stroke-dasharray':'6 7', 'pointer-events':'none'}, svg);
  txt(svg, 16, SEA-12, 'SEA LEVEL', {'class':'t-sans f-faint', 'font-size':'22', 'letter-spacing':'2', 'pointer-events':'none'});
  /* the volcano: broad shield, mostly submerged */
  el('path', {d:'M' + (X-260) + ' ' + BASE + ' L' + X + ' ' + PEAK + ' L' + (X+260) + ' ' + BASE + ' Z', 'class':'f-indd', opacity:'0.92', 'pointer-events':'none'}, svg);
  var sw = 26, sh = 14;
  el('path', {d:'M' + (X-sw) + ' ' + (PEAK+sh) + ' L' + X + ' ' + PEAK + ' L' + (X+sw) + ' ' + (PEAK+sh) + ' L' + (X+sw*0.4) + ' ' + (PEAK+sh*0.7) + ' L' + X + ' ' + (PEAK+sh*0.92) + ' L' + (X-sw*0.4) + ' ' + (PEAK+sh*0.7) + ' Z', 'class':'f-paper2', 'pointer-events':'none'}, svg);
  txt(svg, X+150, 60, 'MAUNA KEA - HAWAII', {'class':'t-sans f-soft', 'font-size':'22', 'letter-spacing':'1', 'text-anchor':'middle', 'pointer-events':'none'});
  txt(svg, X, BASE+24, 'PACIFIC FLOOR', {'class':'t-sans f-faint', 'font-size':'22', 'letter-spacing':'2', 'text-anchor':'middle', 'pointer-events':'none'});
  /* the ruler */
  var ruler = el('line', {x1:X-150, y1:BASE, x2:X-150, y2:BASE, 'class':'s-brass', 'stroke-width':3, 'pointer-events':'none'}, svg);
  var rEnd = el('circle', {cx:X-150, cy:BASE, r:8, 'class':'f-brass', 'pointer-events':'none'}, svg);
  var readT = txt(svg, 16, 44, '0 m', {'class':'t-serif f-brassb', 'font-size':'30', 'text-anchor':'start', 'pointer-events':'none'});
  var hit = el('rect', {x:X-190, y:30, width:90, height:280, fill:'transparent', cursor:'ns-resize', role:'slider', tabindex:'0',
    'aria-label':'The ruler. Drag from the base on the seafloor up to the peak.', 'aria-valuemin':0, 'aria-valuemax':10210, 'aria-valuenow':0}, svg);
  function place(m){
    var frac = Math.min(1, m/10210);
    var y = BASE - frac*(BASE-PEAK);
    ruler.setAttribute('y2', y); rEnd.setAttribute('cy', y);
    readT.textContent = m >= 10210 ? '10,210+ m' : fmt(m) + ' m';
    hit.setAttribute('aria-valuenow', Math.round(m));
    if(m >= 10210) cap.textContent = 'Over 10,210 meters, base to peak - taller than Everest. Most of it underwater.';
    else if(m/10210 > (SEA-PEAK)/(BASE-PEAK)) cap.textContent = 'Past the waterline already...';
    else cap.textContent = 'The tallest mountain on Earth, if the ocean did not hide it.';
  }
  function toVG(e){
    var r = svg.getBoundingClientRect();
    return { x:(e.clientX-r.left)/r.width*640, y:(e.clientY-r.top)/r.height*330 };
  }
  var m = 0, dragging = false;
  hit.addEventListener('pointerdown', function(e){
    pausePlay(); dragging = true;
    if(hit.setPointerCapture) hit.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  hit.addEventListener('pointermove', function(e){
    if(!dragging) return;
    var p = toVG(e);
    m = Math.max(0, Math.min(10210, (BASE - p.y)/(BASE-PEAK)*10210));
    place(m); e.preventDefault();
  });
  function up(){ dragging = false; }
  hit.addEventListener('pointerup', up);
  hit.addEventListener('pointercancel', up);
  hit.addEventListener('keydown', function(e){
    var st = e.shiftKey ? 100 : 500;
    if(e.key==='ArrowUp'){ m = Math.min(10210, m+st); }
    else if(e.key==='ArrowDown'){ m = Math.max(0, m-st); }
    else return;
    e.preventDefault(); e.stopPropagation(); pausePlay(); place(m);
  });
  place(0);
  maunaSet = function(){ m = 10210; place(m); };
  maunaReset = function(){ m = 0; place(m); };
})();

/* =========================================================
   STEP 7 - three champions: pick a tape
========================================================= */
var pickSet, pickReset;
(function(){
  var host = $('art7');
  var canvasHost = host.querySelector('.art-canvas') || host;
  var svg = el('svg', {viewBox:'0 0 640 330', role:'group', 'aria-label':'Three mountains and three tapes; each tape crowns a different champion'}, canvasHost);
  var cap = $('tapesCap');
  var BASE = 270;
  /* three mini mountains */
  mountain(svg, 130, BASE, 170, 120, 'f-ind');   /* Everest */
  mountain(svg, 340, BASE, 150, 92, 'f-indd');   /* Chimborazo */
  /* Mauna Kea: mostly under a water band */
  mountain(svg, 540, BASE, 180, 150, 'f-ind');
  el('rect', {x:450, y:BASE-62, width:190, height:62, 'class':'f-paper2', opacity:'0.65', 'pointer-events':'none'}, svg);
  el('line', {x1:450, y1:BASE-62, x2:640, y2:BASE-62, 'class':'s-faint', 'stroke-width':1.4, 'stroke-dasharray':'5 6', 'pointer-events':'none'}, svg);
  txt(svg, 130, BASE+30, 'EVEREST', {'class':'t-sans f-soft', 'font-size':'22', 'letter-spacing':'1', 'text-anchor':'middle', 'pointer-events':'none'});
  txt(svg, 340, BASE+30, 'CHIMBORAZO', {'class':'t-sans f-soft', 'font-size':'22', 'letter-spacing':'1', 'text-anchor':'middle', 'pointer-events':'none'});
  txt(svg, 540, BASE+30, 'MAUNA KEA', {'class':'t-sans f-soft', 'font-size':'22', 'letter-spacing':'1', 'text-anchor':'middle', 'pointer-events':'none'});
  var cE = star(svg, 130, BASE-140, 15);
  var cC = star(svg, 340, BASE-112, 15);
  var cM = star(svg, 540, BASE-170, 15);
  var verdict = txt(svg, 320, 36, '', {'class':'t-serif f-brassb', 'font-size':'26', 'text-anchor':'middle', 'pointer-events':'none'});
  function place(v){
    cE.setAttribute('opacity', v===0?'1':'0');
    cC.setAttribute('opacity', v===1?'1':'0');
    cM.setAttribute('opacity', v===2?'1':'0');
    if(v===0){ verdict.textContent = 'Everest: 8,848.86 m above the sea.'; cap.textContent = 'The highest point above mean sea level (NOAA; official 2020 height).'; }
    else if(v===1){ verdict.textContent = 'Chimborazo: about 6,384 km from the center.'; cap.textContent = 'The farthest summit from the center of the Earth (Guinness, NOAA).'; }
    else { verdict.textContent = 'Mauna Kea: over 10,210 m, base to peak.'; cap.textContent = 'The tallest from base to peak - most of it under the Pacific (NOAA).'; }
  }
  var s = slider(host, 0, 2, 1, 0, 'Pick a tape: from the sea, from the center, or from base to peak');
  sliderLabels(host, 'from the sea', 'base to peak', 'from the center');
  s.addEventListener('input', function(){ pausePlay(); place(+s.value); });
  place(0);
  pickSet = function(v){ s.value = v; place(v); };
  pickReset = function(){ s.value = 0; place(0); };
})();

/* =========================================================
   reset + deep-link hooks
========================================================= */
function resetToys(){
  tapeReset();
  seaReset();
  spinReset();
  walkReset();
  crownReset();
  maunaReset();
  pickReset();
}
(function(){
  var h = (location.hash || '').slice(1);
  if(!h) return;
  var m = h.match(/^step-(\d)$/);
  if(m){ show(Math.max(0, Math.min(STEPS.length-1, +m[1]-1))); return; }
  switch(h){
    case 'tape-summit': tapeSet(); break;
    case 'sea-rocked': show(1); seaSet(); break;
    case 'spun': show(2); spinSet(); break;
    case 'walked-equator': show(3); walkSet(); break;
    case 'center-wins': show(4); crownSet(); break;
    case 'measured-full': show(5); maunaSet(); break;
    case 'crown-center': show(6); pickSet(1); break;
    case 'info': dlg.showModal(); break;
  }
})();
})();
