// The Rocket That Pushes Back - main app. Charcoal-and-ink scenes driven
// only by model.js. One active zone at a time; calm main view;
// learner-started motion; the honest limits stay visible.
import { createRocket, puff, tick, runToEmpty } from './model.js';
import {
  questions, transfer, teachback, STEP_COUNT, createJourney, reduceJourney,
} from './learning.js';

const $ = (id) => document.getElementById(id);
const sceneCanvas = $('scene');
const sctx = sceneCanvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const STEPS = [
  { id: 'cover', title: 'The Rocket That Pushes Back',
    copy: 'A rocket has a secret: it carries the thing it pushes on. How can it fly where there is nothing at all? Follow one little pellet rocket and find out.',
    scene: 'cover' },
  { id: 'balloon', title: 'The let-go balloon',
    copy: 'No rocket yet - just a blown-up balloon. Tap Let it go and watch which way the air goes, and which way the balloon goes.',
    more: 'Air rushes out of the neck one way, and the balloon flies the other way, every time. Nobody pushes the balloon: the leaving air and the balloon push each other apart. That pair of pushes is the whole secret of the rocket.',
    question: 'balloon', scene: 'balloon' },
  { id: 'bench', title: 'The pellet rocket',
    copy: 'A toy rocket with a tank of 12 gas pellets. Tap Puff to throw one pellet backward, and watch what the push-back does to the rocket.',
    more: 'Real rockets throw a smooth river of hot gas; this toy throws countable pellets so every push can be seen and checked. The tally keeps honest books: the momentum the gas takes backward exactly matches what the rocket gains forward.',
    question: 'throws', scene: 'bench' },
  { id: 'space', title: 'A puff where it is empty',
    copy: 'The same rocket, out in empty space - no ground, no air, nothing around. Tap Puff in space and see if it still works.',
    more: 'This is the question that separates knowing from guessing. A swimmer pushes water; a rocket is no swimmer - it pushes against its own exhaust, and the exhaust pushes back. Both are inside the story, so empty space changes nothing.',
    question: 'against', scene: 'bench', space: true },
  { id: 'pair', title: 'The throw',
    copy: 'Same bench, arrows on. Tap Puff and watch the pair: the gas gets shoved backward, the rocket gets shoved forward. The tally keeps the books.',
    more: 'NASA says it in one line: for every action there is an equal and opposite reaction. Equal, opposite, and on two different things - the push is on the gas, the push-back is on the rocket. This is Newton\'s third law. The tally never lies: the two momenta match to the last crumb.',
    question: 'pair', scene: 'bench', arrows: true },
  { id: 'coast', title: 'After the burn',
    copy: 'Tap Burn it all to empty the tank, then Coast to let time pass. Watch the speed number while nothing pushes at all.',
    more: 'With the tank empty there are no more pushes - and out in space there is also nothing to rub the rocket slow. No new push means no change: the speed just stays. A bike stops because the road and air rub it; space rubs nothing.',
    question: 'coast', scene: 'bench', coast: true },
  { id: 'race', title: 'Two ways to win',
    copy: 'Two rockets race. The blue one throws its gas HARDER. The red one just carries MORE gas. Tap Race them and watch both tallies.',
    more: 'Every pellet is one push-back, so more pellets means more pushes. And a faster throw makes each push stronger. Real rockets chase both at once - and they also watch their weight, because the same pushes move a lighter rocket more.',
    question: 'harder', scene: 'race' },
  { id: 'transfer', title: 'The skater', scene: 'transferScene', transfer: true },
];

/* ---------- one active zone at a time ---------- */
function stepNeeds(st) {
  if (st.id === 'cover') return null;
  const action = {
    balloon: 'release', bench: 'puff', space: 'puff', pair: 'puff',
    coast: 'coast', race: 'race', transfer: 'throw',
  }[st.id];
  return { action, question: st.transfer ? 'transfer' : st.question || null };
}
const WHY_ACT = {
  release: 'Let the balloon go first',
  puff: 'Puff first',
  coast: 'Burn it all and coast first',
  race: 'Race them first',
  throw: 'Throw the ball first',
};
function questionDone(st) {
  const n = stepNeeds(st);
  if (!n || !n.question) return true;
  return n.question === 'transfer' ? journey.transferChoice !== null : journey.answers[st.question] !== undefined;
}
function zoneState(st) {
  const n = stepNeeds(st);
  if (!n) return { active: 'none', nextEnabled: true };
  if (!journey.acted[st.id]) return { active: 'scene', nextEnabled: false, why: WHY_ACT[n.action] };
  if (!questionDone(st)) return { active: 'question', nextEnabled: false, why: 'Answer the question first' };
  return { active: 'done', nextEnabled: true };
}
function markActed() {
  const st = STEPS[journey.step];
  const n = stepNeeds(st);
  if (!n || journey.acted[st.id] || !scene) return;
  let ok = false;
  if (n.action === 'release') ok = !!scene.released;
  else if (n.action === 'puff') ok = scene.puffs > 0;
  else if (n.action === 'coast') ok = scene.coasted >= 20;
  else if (n.action === 'race') ok = !!scene.raced;
  else if (n.action === 'throw') ok = !!scene.thrown;
  if (ok) {
    journey = reduceJourney(journey, { type: 'acted', step: st.id });
    renderGuide();
  }
}

/* ---------- scene state ---------- */
let journey = createJourney();
let scene = null;
function makeScene(step) {
  const base = { id: step.scene, stepId: step.id, playing: false, t: 0 };
  if (step.scene === 'balloon') return { ...base, released: false, balloonX: 0, airX: 0 };
  if (step.scene === 'bench') {
    return {
      ...base, space: !!step.space, arrows: !!step.arrows, coast: !!step.coast,
      rocket: createRocket(), puffs: 0, coasted: 0, burning: false, coasting: false,
    };
  }
  if (step.scene === 'race') {
    return { ...base, a: createRocket({ ve: 6 }), b: createRocket({ ve: 3, pellets: 20 }), raced: false };
  }
  if (step.scene === 'transferScene') return { ...base, thrown: false, ballX: 0, skaterX: 0 };
  return base;
}

/* ---------- seeded ink strokes (deterministic for stable frames) ---------- */
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
function inkLine(ctx, x0, y0, x1, y1, seed, wobble = 1.6) {
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy), n = Math.max(2, Math.round(len / 14));
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const off = (hash(seed + i) - 0.5) * wobble;
    const px = x0 + dx * t - (dy / (len || 1)) * off;
    const py = y0 + dy * t + (dx / (len || 1)) * off;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.stroke();
}
function inkCircle(ctx, cx, cy, r, seed, wobble = 1.2) {
  ctx.beginPath();
  const n = Math.max(24, Math.round(r / 3));
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r + (hash(seed + i) - 0.5) * wobble * 2;
    const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.stroke();
}
function inkText(ctx, str, x, y, size = 14, color) {
  ctx.save();
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color || palette.ink;
  ctx.fillText(str, x, y);
  ctx.restore();
}

/* layout marks: bounding boxes of drawn text/art, for the no-overlap gate */
const layoutMarks = {};
function markReset() { for (const key in layoutMarks) delete layoutMarks[key]; }
function noteRect(name, x0, y0, x1, y1) {
  const cur = layoutMarks[name];
  layoutMarks[name] = cur
    ? { x0: Math.min(cur.x0, x0), y0: Math.min(cur.y0, y0), x1: Math.max(cur.x1, x1), y1: Math.max(cur.y1, y1) }
    : { x0, y0, x1, y1 };
}
function fitCaption(name, str, x, y, size, maxBottom) {
  let s = size;
  let out = str;
  sctx.save();
  while (s > 14) {
    sctx.font = `600 ${s}px system-ui, sans-serif`;
    if (x + sctx.measureText(out).width <= SW - 8) break;
    s -= 1;
  }
  sctx.font = `600 ${s}px system-ui, sans-serif`; // the loop leaves the font unset at s == size
  if (x + sctx.measureText(out).width <= SW - 8) {
    sctx.restore();
    inkText(sctx, out, x, y, s);
    noteText(name, out, x, y, s);
    return;
  }
  // wrap to two lines at a word boundary, keeping the full teaching copy (gate preference);
  // bottom-half captions lift so the pair's bottom edge stays where the one-liner sat
  const words = out.split(' ');
  let best = 0, bestW = 0;
  for (let i = 1; i < words.length; i++) {
    const w = sctx.measureText(words.slice(0, i).join(' ')).width;
    if (x + w <= SW - 8 && w >= bestW) { best = i; bestW = w; }
  }
  const line1 = best ? words.slice(0, best).join(' ') : out;
  let line2 = best ? words.slice(best).join(' ') : '';
  while (line2.length > 4 && x + sctx.measureText(line2).width > SW - 8) {
    line2 = line2.slice(0, -5).trimEnd() + '…';
  }
  sctx.restore();
  let y1 = y, y2 = y + s + 3;
  if (line2 && maxBottom && y2 + s * 0.3 > maxBottom) { y1 = y - s - 3; y2 = y; }
  else if (line2 && !maxBottom && y > SH / 2) { y1 = y - s - 3; y2 = y; }
  inkText(sctx, line1, x, y1, s);
  noteText(name, line1, x, y1, s);
  if (line2) { inkText(sctx, line2, x, y2, s); noteText(name + '2', line2, x, y2, s); }
}
function noteText(name, str, x, y, size, align = 'left') {
  sctx.save();
  sctx.font = `600 ${size}px system-ui, sans-serif`;
  const w = sctx.measureText(str).width;
  sctx.restore();
  const x0 = align === 'center' ? x - w / 2 : x;
  noteRect(name, x0, y - size, x0 + w, y + size * 0.3);
}

/* ---------- palette ---------- */
const palette = { ink: '#3d2f26', paper: '#fff8ed', coral: '#e8735a', sky: '#7a9cc4' };
function syncPalette() {
  const cs = getComputedStyle(document.documentElement);
  palette.ink = cs.getPropertyValue('--ink').trim() || palette.ink;
  palette.paper = cs.getPropertyValue('--paper').trim() || palette.paper;
  palette.coral = cs.getPropertyValue('--coral').trim() || palette.coral;
  palette.sky = cs.getPropertyValue('--sky').trim() || palette.sky;
}

/* ---------- canvas sizing ---------- */
let SW = 1, SH = 1;
function fit() {
  const r = sceneCanvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  SW = r.width; SH = r.height;
  sceneCanvas.width = Math.round(SW * dpr); sceneCanvas.height = Math.round(SH * dpr);
  sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}
addEventListener('resize', fit);
// the stage panel can settle to a new size after first paint (dock wrap, fonts) - refit so the bitmap matches the rendered panel
new ResizeObserver(() => { const r = sceneCanvas.parentElement.getBoundingClientRect(); if (Math.abs(r.width - SW) > 1 || Math.abs(r.height - SH) > 1) fit(); }).observe(sceneCanvas.parentElement);

const STAGE_TOP = 40;
function stageBox() {
  const dockH = $('scene-dock').offsetHeight || 0;
  const short = SH < 280;
  const availH = SH - dockH - 12 - (innerWidth <= 420 ? 52 : 58); // narrow: tally + wrapped caption stack; wide: tally + a guaranteed two-line caption lane (gate Nov 24: the pair used to lift into the tally row)
  if (short) {
    // short-canvas layout: fixed lanes top-down (message, label, art, tally,
    // caption, dock) - art centers in the band between the label lane and the tally
    const artTop = STAGE_TOP + 30;
    const cy = artTop + Math.max(10, (availH - 16 - artTop) / 2);
    return { availH, cx: SW / 2, cy, short: true };
  }
  // keep scene marks clear of the bottom text band when the box is short
  const reserve = Math.max(30, 204 - availH);
  return { availH, cx: SW / 2, cy: STAGE_TOP + (availH - STAGE_TOP - reserve) / 2, short: false };
}

/* tally on short canvases sits a touch lower, clear of the rail ticks */
function drawTallyShort(st, box) {
  const rocketP = (st.R + st.n) * st.v;
  const gasP = st.thrown.reduce((s, p) => s + p.v, 0);
  const tally = `gas ${gasP.toFixed(1)}  |  rocket +${rocketP.toFixed(1)}`;
  fitCaption('tally', tally, 16, box.availH + 6, 14);
}

/* ---------- rocket-drawing helpers ---------- */
const PX = 10;            // pixels per world unit of position
const ROCKET_X0 = 84;     // pixel x of rocket world x=0
const world2px = (wx) => ROCKET_X0 + wx * PX;
// farthest world-x a racer reaches (puff + two ticks per puff, as the race loop runs it)
const RACE_MAX_X = (() => {
  let maxX = 0;
  for (const cfg of [{ ve: 6 }, { ve: 3, pellets: 20 }]) {
    let s = createRocket(cfg);
    while (s.n > 0) s = tick(tick(puff(s)));
    maxX = Math.max(maxX, s.x);
  }
  return maxX;
})();
// race x -> px, scaled so the finish stays on the canvas at any width
const race2px = (wx) => ROCKET_X0 + wx * PX * Math.min(1, (SW - ROCKET_X0 - 60) / (RACE_MAX_X * PX));

function drawRocketBody(x, y, color, seed, onRail = true, k = 1) {
  if (k !== 1) { sctx.save(); sctx.translate(x, y); sctx.scale(k, k); sctx.translate(-x, -y); }
  // little rocket pointing right, hand-inked paper style, modeled in parts:
  // body tube, nose cone, porthole (rim/glass/glint), panel lines, rivets,
  // exhaust nozzle, two fins, and a contact shadow when it sits on a rail
  if (onRail) {
    sctx.save();
    sctx.fillStyle = palette.ink; sctx.globalAlpha = 0.16;
    sctx.beginPath(); sctx.ellipse(x - 2, y + 14, 24, 3.5, 0, 0, 7); sctx.fill();
    sctx.restore();
  }
  sctx.save();
  // two-tone body: paper with a shaded belly band (key + fill read)
  sctx.fillStyle = palette.paper;
  sctx.beginPath(); sctx.rect(x - 20, y - 8, 32, 16); sctx.fill();
  sctx.fillStyle = color; sctx.globalAlpha = 0.28;
  sctx.beginPath(); sctx.rect(x - 20, y + 3, 32, 5); sctx.fill();
  sctx.globalAlpha = 1;
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.7;
  inkLine(sctx, x - 20, y - 8, x + 12, y - 8, seed, 0.5);
  inkLine(sctx, x - 20, y + 8, x + 12, y + 8, seed + 1, 0.5);
  inkLine(sctx, x - 20, y - 8, x - 20, y + 8, seed + 2, 0.4);
  // nose cone: accent fill, ink outline, paper highlight
  sctx.fillStyle = color;
  sctx.beginPath();
  sctx.moveTo(x + 12, y - 8); sctx.lineTo(x + 22, y); sctx.lineTo(x + 12, y + 8);
  sctx.closePath(); sctx.fill();
  inkLine(sctx, x + 12, y - 8, x + 22, y, seed + 3, 0.4);
  inkLine(sctx, x + 12, y + 8, x + 22, y, seed + 4, 0.4);
  inkLine(sctx, x + 12, y - 8, x + 12, y + 8, seed + 5, 0.3);
  sctx.strokeStyle = palette.paper; sctx.lineWidth = 1.2;
  inkLine(sctx, x + 14, y - 5, x + 19, y - 1, seed + 6, 0.2);
  // exhaust nozzle at the tail
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
  sctx.fillStyle = palette.ink; sctx.globalAlpha = 0.75;
  sctx.beginPath();
  sctx.moveTo(x - 20, y - 4); sctx.lineTo(x - 26, y - 6); sctx.lineTo(x - 26, y + 6); sctx.lineTo(x - 20, y + 4);
  sctx.closePath(); sctx.fill();
  sctx.globalAlpha = 1;
  // two fins, accent filled with ink leading edges
  sctx.fillStyle = color;
  sctx.beginPath(); sctx.moveTo(x - 12, y - 8); sctx.lineTo(x - 24, y - 15); sctx.lineTo(x - 18, y - 8); sctx.closePath(); sctx.fill();
  sctx.beginPath(); sctx.moveTo(x - 12, y + 8); sctx.lineTo(x - 24, y + 15); sctx.lineTo(x - 18, y + 8); sctx.closePath(); sctx.fill();
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.2;
  inkLine(sctx, x - 12, y - 8, x - 24, y - 15, seed + 7, 0.3);
  inkLine(sctx, x - 12, y + 8, x - 24, y + 15, seed + 8, 0.3);
  // porthole: ink rim, glass, glint
  sctx.fillStyle = palette.paper;
  sctx.beginPath(); sctx.arc(x - 2, y, 4.6, 0, 7); sctx.fill();
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.5;
  sctx.beginPath(); sctx.arc(x - 2, y, 4.6, 0, 7); sctx.stroke();
  sctx.fillStyle = palette.sky;
  sctx.beginPath(); sctx.arc(x - 2, y, 3, 0, 7); sctx.fill();
  sctx.fillStyle = palette.paper;
  sctx.beginPath(); sctx.arc(x - 3.2, y - 1.2, 1, 0, 7); sctx.fill();
  // panel lines + rivets
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 0.8; sctx.globalAlpha = 0.6;
  inkLine(sctx, x - 12, y - 8, x - 12, y + 8, seed + 9, 0.15);
  inkLine(sctx, x + 6, y - 8, x + 6, y + 8, seed + 10, 0.15);
  sctx.fillStyle = palette.ink;
  for (let i = 0; i < 3; i++) { sctx.beginPath(); sctx.arc(x - 16 + i * 9, y + 6.2, 0.9, 0, 7); sctx.fill(); }
  sctx.globalAlpha = 1;
  sctx.restore();
  if (k !== 1) sctx.restore();
  noteRect(`rocket${seed}`, x - 31 * k, y - 20 * k, x + 23 * k, y + 18 * k);
}

function drawBench(box, label) {
  // a rail the rocket slides on; short boxes pin the rail just above the tally lane
  const railY = box.short ? box.availH - 14 : box.cy + 40;
  sctx.save();
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
  inkLine(sctx, 24, railY, SW - 24, railY, 201, 0.7);
  const tickLen = box.short ? 4 : 7;
  for (let i = 0; i < 6; i++) {
    const tx = 44 + i * ((SW - 88) / 5);
    inkLine(sctx, tx, railY, tx, railY + tickLen, 202 + i, 0.3);
  }
  sctx.restore();
  if (label) {
    inkText(sctx, label, 24, railY + 24, 14, palette.sky);
    noteText('benchLab', label, 24, railY + 24, 14);
  }
  return railY;
}

function drawTank(st, x, y) {
  // remaining pellets as a row of dots under the rocket
  const shown = Math.min(st.n, 12);
  for (let i = 0; i < shown; i++) {
    sctx.save();
    sctx.fillStyle = palette.coral;
    sctx.beginPath(); sctx.arc(x - 18 + i * 5.5, y + 22, 2, 0, 7); sctx.fill();
    sctx.restore();
  }
}

function drawThrownPellets(st, y) {
  // the most recent thrown pellets, at their world positions
  st.thrown.slice(-8).forEach((p, i) => {
    const px = world2px(p.x);
    if (px < 10) return;
    sctx.save();
    sctx.fillStyle = palette.coral;
    sctx.globalAlpha = 0.9 - i * 0.08;
    sctx.beginPath(); sctx.arc(px, y, 3, 0, 7); sctx.fill();
    sctx.restore();
  });
  sctx.globalAlpha = 1;
}

function drawTally(st, box) {
  if (box.short) return drawTallyShort(st, box);
  const rocketP = (st.R + st.n) * st.v;
  const gasP = st.thrown.reduce((s, p) => s + p.v, 0);
  const tally = `gas ${gasP.toFixed(1)}  |  rocket +${rocketP.toFixed(1)}`;
  fitCaption('tally', tally, 16, innerWidth <= 420 ? box.availH + 2 : box.availH - 2, 14);
  const speed = `speed ${st.v.toFixed(2)}`;
  sctx.save(); sctx.font = '600 14px system-ui, sans-serif';
  const w = sctx.measureText(speed).width; sctx.restore();
  if (innerWidth > 420) { // narrow phones: the tally keeps the books alone; speed would crowd it
    inkText(sctx, speed, SW - 16 - w, box.availH - 2, 14);
    noteText('speedLab', speed, SW - 16 - w, box.availH - 2, 14);
  }
}

function drawStars(seed0, box) {
  sctx.save(); sctx.strokeStyle = palette.ink;
  for (let i = 0; i < 8; i++) {
    const x = 20 + hash(seed0 + i) * (SW - 40);
    const y = STAGE_TOP + 6 + hash(seed0 + i + 40) * (box.availH - STAGE_TOP - 40);
    inkLine(sctx, x - 2, y, x + 2, y, seed0 + 60 + i, 0.2);
    inkLine(sctx, x, y - 2, x, y + 2, seed0 + 70 + i, 0.2);
  }
  sctx.restore();
}

/* ---------- scene drawing ---------- */
function draw() {
  const st = STEPS[journey.step];
  sctx.clearRect(0, 0, SW, SH);
  markReset();
  if (!scene) return;
  sceneCanvas.dataset.sceneId = st.scene;
  const box = stageBox();

  if (st.scene === 'cover') {
    // the cover has no tally/counter stack: it only reserves a one-line caption
    // lane, so the launch scene keeps the rest of the stage for art
    drawCover({ ...box, availH: SH - (innerWidth <= 420 ? 42 : 30) });
    markActed();
    return;
  }

  let msg = '';
  let caption = '';

  if (st.scene === 'balloon') {
    const floorY = box.availH - 26;
    inkLine(sctx, 16, floorY + 1, SW - 16, floorY + 1, 91, 0.8);
    const bx = SW * 0.3 + scene.balloonX, by = Math.max(STAGE_TOP + 26, box.cy - 20);
    // balloon: oval + neck, coral when released
    sctx.save();
    sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.7;
    sctx.fillStyle = scene.released ? palette.paper : palette.coral;
    inkCircle(sctx, bx, by, 22, 11, 1.6);
    if (!scene.released) sctx.fill();
    inkLine(sctx, bx - 22, by, bx - 30, by + 4, 12, 0.4);
    sctx.restore();
    noteRect('balloonArt', bx - 24, by - 24, bx + 24, by + 24);
    if (scene.released) {
      // air puffs trailing to the LEFT of the neck
      for (let i = 0; i < 4; i++) {
        const ax = bx - 36 - i * 12 + scene.airX;
        sctx.save(); sctx.strokeStyle = palette.sky; sctx.setLineDash([2, 4]);
        inkCircle(sctx, ax, by + 4 + (i % 2) * 5, 4, 13 + i, 0.8);
        sctx.setLineDash([]); sctx.restore();
      }
      inkText(sctx, 'air', bx - 66 + scene.airX, by + 26, 14, palette.sky);
      noteText('airLab', 'air', bx - 66 + scene.airX, by + 26, 14);
      msg = 'Air out that way - balloon this way. Every time.';
    } else {
      msg = 'A blown-up balloon, held shut. Let it go.';
    }
    caption = 'air and balloon push each other apart';
  } else if (st.scene === 'bench') {
    if (scene.space) drawStars(300, box);
    const railY = drawBench(box, null);
    const r = scene.rocket;
    const rx = world2px(r.x), ry = box.short ? railY - 20 : railY - 24;
    if (scene.space && scene.puffs === 0) {
      const vy = innerWidth <= 420 ? STAGE_TOP + 22 : STAGE_TOP + 14; // narrow: below the two-line message zone
      inkText(sctx, 'no ground, no air, no nothing', 24, vy, 14, palette.sky);
      noteText('voidLab', 'no ground, no air, no nothing', 24, vy, 14);
    }
    drawThrownPellets(r, ry);
    drawRocketBody(rx, ry, palette.sky, 21, !scene.space, box.short ? 0.8 : 1);
    drawTank(r, rx, ry);
    if (scene.arrows && r.thrown.length > 0) {
      // equal push / push-back arrows
      const last = r.thrown[r.thrown.length - 1];
      const ppx = Math.max(20, world2px(last.x));
      const arrowY = ry - 25; // above the rocket body; the one-line message stays clear at <=420
      sctx.save();
      sctx.strokeStyle = palette.coral; sctx.lineWidth = 2;
      inkLine(sctx, ppx + 16, arrowY, ppx - 8, arrowY, 220, 0.3);       // gas pushed back
      inkLine(sctx, ppx - 8, arrowY, ppx - 13, arrowY - 5, 221, 0.2);
      inkLine(sctx, ppx - 8, arrowY, ppx - 13, arrowY + 5, 222, 0.2);
      sctx.strokeStyle = palette.sky;
      inkLine(sctx, rx - 10, arrowY, rx + 14, arrowY, 223, 0.3);        // rocket pushed forward
      inkLine(sctx, rx + 14, arrowY, rx + 9, arrowY - 5, 224, 0.2);
      inkLine(sctx, rx + 14, arrowY, rx + 9, arrowY + 5, 225, 0.2);
      sctx.restore();
      noteRect('pairArrows', Math.min(ppx - 14, rx - 12), arrowY - 7, Math.max(ppx + 17, rx + 16), arrowY + 7);
    }
    drawTally(r, box);
    if (scene.coast) {
      const c = scene.coasted > 0 ? `coasting: tick ${scene.coasted}, speed never changes` : 'tank empty - nothing pushing now';
      fitCaption('coastLab', c, 24, innerWidth <= 420 ? STAGE_TOP + 22 : STAGE_TOP + 14, 14); // narrow: below the two-line message zone
    }
    if (scene.puffs === 0 && !scene.coast) {
      msg = scene.space
        ? (innerWidth <= 420 ? 'Same rocket. Nothing around.' : 'Same rocket. Nothing around at all. Puff anyway.')
        : (innerWidth <= 420 ? 'A tank of 12 pellets.' : 'A tank of 12 pellets. One puff throws one backward.');
    } else if (scene.coast && scene.coasted >= 20) {
      msg = innerWidth <= 760 ? 'Twenty ticks, zero pushes.' : 'Twenty ticks, zero pushes - the speed never moved.'; // gate Nov 24: at <=760 the card is too narrow for the two-liner - its second line printed over the coast label, which already carries "speed never changes"
    } else if (scene.coast) {
      msg = 'The tank is empty. Now let time pass.';
    } else {
      msg = innerWidth <= 420 ? 'Pellet back, rocket forward.' : `Puff ${scene.puffs}: pellet back, rocket forward.`;
    }
    caption = scene.space
      ? 'the pair is rocket and gas - nothing outside is needed'
      : 'the tally matches to the last crumb, every puff';
  } else if (st.scene === 'race') {
    // rails spread with the box height; short boxes run them closer and shrink the art
    const sep = box.short ? 22 : Math.max(30, Math.min(44, (box.availH - 96) / 2));
    // short boxes: fixed lanes - one-line message, finish-speeds line just under it,
    // then the two rails with the caption lane clear below
    const railY1 = box.short ? box.availH - 51 : box.cy - sep;
    const railY2 = box.short ? box.availH - 15 : box.cy + sep;
    const rk = box.short ? 0.72 : 1;
    inkLine(sctx, 24, railY1 + 24, SW - 24, railY1 + 24, 230, 0.7);
    inkLine(sctx, 24, railY2 + 24, SW - 24, railY2 + 24, 231, 0.7);
    const ax = race2px(scene.a.x), bx2 = race2px(scene.b.x);
    drawRocketBody(ax, railY1, palette.sky, 31, true, rk);
    drawRocketBody(bx2, railY2, palette.coral, 32, true, rk);
    const labA = 'throws harder (fast gas)';
    const labB = 'carries more (20 pellets)';
    // rail names sit at the left end, below each rail: always clear of the
    // rockets, wherever they are. Short boxes skip them (the step text and
    // the finish-speeds line carry the same facts there).
    if (box.availH >= 264 && sep >= 42) {
      inkText(sctx, labA, 24, railY1 + 40, 14, palette.sky);
      noteText('raceLabA', labA, 24, railY1 + 40, 14);
      inkText(sctx, labB, 24, railY2 + 40, 14, palette.coral);
      noteText('raceLabB', labB, 24, railY2 + 40, 14);
    }
    if (scene.raced) {
      const res = `finish speeds: harder ${scene.a.v.toFixed(2)} - more ${scene.b.v.toFixed(2)}`;
      // short boxes: the bottom lanes belong to the red rocket + caption, so the
      // result line lives under the one-line message zone instead
      fitCaption('raceRes', res, 16, box.short ? STAGE_TOP + 8 : box.availH - 2, 14);
    }
    msg = scene.raced
      ? (innerWidth <= 420 ? 'Both faster in the end.' : 'Both faster - more or stronger pushes.')
      : (innerWidth <= 420 ? 'Blue throws harder. Red carries more.' : 'Blue throws harder. Red carries more. Race them.');
    caption = 'every throw is a push-back, big or small';
  } else if (st.scene === 'transferScene') {
    // smooth ice, a skater, a heavy ball; short boxes pin the ice just above the caption lane
    const iceY = box.short ? box.availH - 12 : box.cy + 40;
    sctx.save(); sctx.strokeStyle = palette.sky; sctx.lineWidth = 1.6;
    inkLine(sctx, 16, iceY, SW - 16, iceY, 240, 0.9);
    for (let i = 0; i < 4; i++) {
      inkLine(sctx, 40 + i * 60, iceY + 6, 70 + i * 60, iceY + 6, 241 + i, 0.3);
    }
    sctx.restore();
    const sx = box.cx - 20 + scene.skaterX, sy = iceY - 34;
    // skater: head, body, skates
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.6;
    inkCircle(sctx, sx, sy - 12, 6, 250, 0.6);
    inkLine(sctx, sx, sy - 6, sx, sy + 18, 251, 0.5);
    inkLine(sctx, sx, sy + 18, sx - 8, iceY - 3, 252, 0.4);
    inkLine(sctx, sx, sy + 18, sx + 8, iceY - 3, 253, 0.4);
    inkLine(sctx, sx, sy + 2, sx + 14, sy + 8, 254, 0.4); // throwing arm
    sctx.restore();
    noteRect('skaterArt', sx - 12, sy - 19, sx + 16, iceY);
    const ballX = Math.min(sx + 32 + scene.ballX, SW - 12), ballY = sy + 6; // keep the thrown ball inside the right edge
    sctx.save();
    sctx.fillStyle = palette.coral; sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
    inkCircle(sctx, ballX, ballY, 8, 255, 0.8);
    sctx.fill(); sctx.stroke();
    sctx.restore();
    noteRect('ballArt', ballX - 9, ballY - 9, ballX + 9, ballY + 9);
    const iceLabX = box.short ? SW - 58 : 20, iceLabY = box.short ? iceY - 8 : iceY + 22;
    inkText(sctx, 'ice', iceLabX, iceLabY, 14, palette.sky);
    noteText('iceLab', 'ice', iceLabX, iceLabY, 14);
    msg = scene.thrown
      ? 'Ball forward - skater backward. The same push-pair.'
      : 'A skater on smooth ice holds a heavy ball.';
    caption = 'rocket and gas, skater and ball - one rule';
  }

  if (msg) fitCaption('message', msg, 16, 26, 14);
  const capY = box.short ? box.availH + 30 : box.availH + 24;
  fitCaption('caption', caption, 16, capY, 14, box.availH + 58); // both widths: two lines fit below the tally without lifting into its row
  markActed();
}

function drawCover(box) {
  // the cover owns its geometry: stageBox's cy carries a reserve for step-scene
  // tally rows that the cover does not have, and it squashes short stages.
  // round 3 (gate Nov 21): a real launch setting - dawn sky, layered dunes, a
  // gantry pad, and a big vertical rocket lifting off with exhaust light on
  // the pad. Stage coordinates so the rocket stays large on a 320x568 phone.
  const groundY = Math.min(box.availH - 18, box.availH * 0.62);
  const cx = box.cx;
  // dawn sky down to the ground (the strip below keeps the page's paper so the
  // caption stays readable in both themes)
  const sky = sctx.createLinearGradient(0, 0, 0, groundY + 4);
  sky.addColorStop(0, '#26304f'); sky.addColorStop(0.62, '#5c5578'); sky.addColorStop(1, '#c98a6d');
  sctx.save(); sctx.fillStyle = sky;
  sctx.beginPath(); sctx.rect(0, 0, SW, groundY + 4); sctx.fill(); sctx.restore();
  // stars, only high in the sky
  sctx.save(); sctx.strokeStyle = '#efe9f4'; sctx.fillStyle = '#efe9f4';
  for (let i = 0; i < 10; i++) {
    const x = 14 + hash(i + 11) * (SW - 28), y = 6 + hash(i + 30) * Math.max(8, groundY * 0.4);
    sctx.globalAlpha = 0.3 + hash(i + 77) * 0.45;
    if (hash(i + 51) > 0.62) {
      sctx.lineWidth = 1.1;
      sctx.beginPath(); sctx.moveTo(x - 2.4, y); sctx.lineTo(x + 2.4, y);
      sctx.moveTo(x, y - 2.4); sctx.lineTo(x, y + 2.4); sctx.stroke();
    } else { sctx.beginPath(); sctx.arc(x, y, 0.8 + hash(i + 5) * 0.8, 0, 7); sctx.fill(); }
  }
  sctx.restore();
  // distant dunes, two layers for depth
  sctx.save();
  sctx.fillStyle = '#4b4062';
  sctx.beginPath(); sctx.moveTo(0, groundY - 8);
  sctx.quadraticCurveTo(SW * 0.25, groundY - 22, SW * 0.5, groundY - 9);
  sctx.quadraticCurveTo(SW * 0.75, groundY + 1, SW, groundY - 12);
  sctx.lineTo(SW, groundY); sctx.lineTo(0, groundY); sctx.closePath(); sctx.fill();
  sctx.fillStyle = '#3a3050';
  sctx.beginPath(); sctx.moveTo(0, groundY - 2);
  sctx.quadraticCurveTo(SW * 0.35, groundY - 11, SW * 0.65, groundY - 2);
  sctx.quadraticCurveTo(SW * 0.85, groundY + 5, SW, groundY - 2);
  sctx.lineTo(SW, groundY); sctx.lineTo(0, groundY); sctx.closePath(); sctx.fill();
  sctx.restore();
  // the desert floor fills the panel below the horizon (gate Nov 21: no dead
  // band above the tagline on desktop ratios); the launch group keeps its
  // shipped position on the pad
  if (groundY < box.availH - 2) {
    const fg = sctx.createLinearGradient(0, groundY, 0, box.availH);
    fg.addColorStop(0, '#4a3a52'); fg.addColorStop(1, '#241c34');
    sctx.save(); sctx.fillStyle = fg;
    sctx.beginPath(); sctx.rect(0, groundY, SW, box.availH - groundY); sctx.fill();
    // foreground ripple lines and scattered pebbles for near-field texture
    sctx.strokeStyle = 'rgba(233,226,212,0.16)'; sctx.lineWidth = 1.2;
    for (let i = 0; i < 5; i++) {
      const fy = groundY + 14 + i * ((box.availH - groundY - 18) / 5);
      sctx.beginPath();
      sctx.moveTo(16, fy);
      sctx.quadraticCurveTo(SW * (0.3 + hash(700 + i) * 0.4), fy + 5, SW - 16, fy + 1);
      sctx.stroke();
    }
    sctx.fillStyle = '#2f2742';
    for (let i = 0; i < 6; i++) {
      const px = 24 + hash(720 + i) * (SW - 48), py = groundY + 10 + hash(740 + i) * (box.availH - groundY - 18);
      sctx.beginPath(); sctx.ellipse(px, py, 2.5 + hash(760 + i) * 4, 1.6 + hash(780 + i) * 2, 0, 0, 7); sctx.fill();
    }
    sctx.restore();
  }
  // the ground line
  sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.8;
  inkLine(sctx, 16, groundY, SW - 16, groundY, 3, 1.8); sctx.restore();
  // the lift-off group, scaled to fill the stage
  // the lift-off group spans groundY-96s (nose) .. groundY; the 0.62 floor must never
  // push the nose off the top edge, so the edge-fit cap applies after the floor
  const s = Math.max(0.12, Math.min(Math.max(0.62, Math.min(3.4, Math.min((SW - 96) / 190, (groundY - 4) / 128))), (groundY - 8) / 96));
  const rx = cx + 14 * s;
  const nozzleY = groundY - 34 * s;     // lifting off, clear of the pad
  const ry = nozzleY - 30 * s;          // rocket centre (body spans ry-32s..ry+32s)
  // gantry mast beside the rocket
  const gx = rx - 34 * s;
  sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = Math.max(1.2, 1.7 * s * 0.6);
  inkLine(sctx, gx - 4 * s, groundY, gx - 4 * s, ry - 30 * s, 501, 0.5);
  inkLine(sctx, gx + 4 * s, groundY, gx + 4 * s, ry - 30 * s, 502, 0.5);
  for (let i = 0; i < 4; i++) {
    const yy = groundY - (i + 0.6) * ((groundY - ry + 30 * s) / 4.4);
    inkLine(sctx, gx - 4 * s, yy, gx + 4 * s, yy - 2 * s, 503 + i, 0.4);
  }
  // service arm reaching the rocket
  inkLine(sctx, gx + 4 * s, ry - 6 * s, rx - 10 * s, ry - 8 * s, 508, 0.4);
  sctx.restore();
  // pad block under the rocket
  sctx.save(); sctx.fillStyle = palette.ink; sctx.globalAlpha = 0.85;
  sctx.beginPath(); sctx.rect(rx - 16 * s, groundY - 3 * s, 32 * s, 3 * s); sctx.fill();
  sctx.restore();
  // warm exhaust glow under the nozzle + light pooling on the pad
  const g1 = sctx.createRadialGradient(rx, nozzleY + 4 * s, 2, rx, nozzleY + 4 * s, 34 * s);
  g1.addColorStop(0, palette.coral); g1.addColorStop(1, 'rgba(232,115,90,0)');
  sctx.save(); sctx.globalAlpha = 0.6; sctx.fillStyle = g1;
  sctx.beginPath(); sctx.arc(rx, nozzleY + 4 * s, 34 * s, 0, 7); sctx.fill(); sctx.restore();
  const pool = sctx.createRadialGradient(rx, groundY + 1, 2, rx, groundY + 1, 42 * s);
  pool.addColorStop(0, 'rgba(255,196,150,0.5)'); pool.addColorStop(1, 'rgba(255,196,150,0)');
  sctx.save(); sctx.fillStyle = pool;
  sctx.beginPath(); sctx.ellipse(rx, groundY + 1, 42 * s, Math.max(4, 6 * s), 0, 0, 7); sctx.fill();
  sctx.restore();
  // exhaust light spilling down the desert floor from the pad
  if (groundY < box.availH - 2) {
    const spill = sctx.createLinearGradient(0, groundY, 0, box.availH);
    spill.addColorStop(0, 'rgba(255,196,150,0.25)'); spill.addColorStop(1, 'rgba(255,196,150,0)');
    sctx.save(); sctx.fillStyle = spill;
    sctx.beginPath();
    sctx.moveTo(rx - 30 * s, groundY); sctx.lineTo(rx + 30 * s, groundY);
    sctx.lineTo(rx + 46 * s, box.availH); sctx.lineTo(rx - 46 * s, box.availH);
    sctx.closePath(); sctx.fill(); sctx.restore();
  }
  // the rocket itself (modeled body drawn by the shared builder, rotated upright)
  sctx.save();
  sctx.translate(rx, ry); sctx.rotate(-Math.PI / 2); sctx.scale(s, s); sctx.translate(-rx, -ry);
  drawRocketBody(rx, ry, palette.coral, 41, false);
  sctx.restore();
  noteRect('coverRocket', rx - 17 * s, ry - 32 * s, rx + 17 * s, ry + 32 * s);
  // exhaust: pellet stream brightest at the nozzle, then smoke puffs at the pad
  for (let i = 0; i < 5; i++) {
    const px = rx - 2 * s + (hash(i + 3) - 0.5) * (4 + i * 2.4) * s, py = nozzleY + 4 * s + i * ((groundY - 6 * s - nozzleY) / 5);
    if (i === 0) {
      const pg = sctx.createRadialGradient(px, py, 1, px, py, 8 * s);
      pg.addColorStop(0, palette.coral); pg.addColorStop(1, 'rgba(232,115,90,0)');
      sctx.save(); sctx.globalAlpha = 0.7; sctx.fillStyle = pg;
      sctx.beginPath(); sctx.arc(px, py, 8 * s, 0, 7); sctx.fill(); sctx.restore();
    }
    sctx.save(); sctx.fillStyle = palette.coral; sctx.globalAlpha = 0.9 - i * 0.16;
    sctx.beginPath(); sctx.arc(px, py, (3.2 - i * 0.3) * s, 0, 7); sctx.fill();
    sctx.restore();
  }
  sctx.save(); sctx.fillStyle = palette.paper;
  for (let i = 0; i < 4; i++) {
    const dir = i % 2 ? 1 : -1;
    const puffX = rx + dir * (10 + hash(i + 21) * 12) * s, puffY = groundY - (2 + hash(i + 31) * 5) * s;
    sctx.globalAlpha = 0.5 - i * 0.08;
    sctx.beginPath(); sctx.arc(puffX, puffY, (5 + hash(i + 41) * 4) * s, 0, 7); sctx.fill();
  }
  sctx.restore();
  sctx.globalAlpha = 1;
  fitCaption('caption', 'every push has a push-back', 16, box.availH + 24, 14);
}


/* ---------- animation: on-demand, learner-started ---------- */
let lastWall = null, rafId = null;
function loopActive() { return scene && scene.playing && !reducedMotion; }
function tickFrame(now) {
  rafId = null;
  if (!loopActive()) return;
  if (lastWall === null) lastWall = now;
  const dt = Math.min(0.1, (now - lastWall) / 1000);
  lastWall = now;
  scene.t += dt;
  const st = STEPS[journey.step];
  if (st.scene === 'balloon') {
    scene.balloonX += dt * 90;
    scene.airX -= dt * 30;
    if (scene.t > 1.6) scene.playing = false;
  } else if (st.scene === 'bench') {
    if (scene.burning && scene.rocket.n > 0) {
      if (!scene._burnT || scene.t - scene._burnT > 0.22) {
        scene._burnT = scene.t;
        scene.rocket = puff(scene.rocket);
        scene.puffs += 1;
        scene.rocket = tick(tick(scene.rocket));
      }
    } else if (scene.burning) {
      scene.burning = false;
      scene.playing = false;
      buildDock(); // the burn is done: reveal the Coast button
    }
    if (scene.coasting) {
      scene.rocket = tick(scene.rocket);
      scene.coasted += 1;
      if (scene.coasted >= 20) { scene.coasting = false; scene.playing = false; }
    }
  } else if (st.scene === 'race') {
    if (scene.a.n > 0 || scene.b.n > 0) {
      if (!scene._raceT || scene.t - scene._raceT > 0.16) {
        scene._raceT = scene.t;
        if (scene.a.n > 0) scene.a = tick(tick(puff(scene.a)));
        if (scene.b.n > 0) scene.b = tick(tick(puff(scene.b)));
      }
    } else {
      scene.raced = true; scene.playing = false;
    }
  } else if (st.scene === 'transferScene') {
    scene.ballX += dt * 120;
    scene.skaterX -= dt * 28;
    if (scene.t > 1.4) scene.playing = false;
  }
  draw();
  markActed();
  if (loopActive()) rafId = requestAnimationFrame(tickFrame);
}
function startLoop() {
  if (reducedMotion) { applyEndState(); draw(); markActed(); renderGuide(); return; }
  scene.playing = true; scene.t = 0; lastWall = null;
  if (!rafId) rafId = requestAnimationFrame(tickFrame);
}
function applyEndState() {
  // reduced-motion static equivalent: jump the model to the same end state
  const st = STEPS[journey.step];
  if (st.scene === 'balloon') { scene.balloonX = 150; scene.airX = -50; }
  else if (st.scene === 'bench') {
    if (scene.coast) {
      while (scene.rocket.n > 0) { scene.rocket = puff(scene.rocket); scene.puffs += 1; }
      for (let i = 0; i < 20; i++) { scene.rocket = tick(scene.rocket); scene.coasted += 1; }
    } else if (scene.puffs === 0) {
      scene.rocket = tick(tick(puff(scene.rocket))); scene.puffs = 1;
    }
  } else if (st.scene === 'race') {
    // same per-puff double-tick the animated race runs, so reduced motion
    // lands on the true end pose
    scene.a = createRocket({ ve: 6 });
    scene.b = createRocket({ ve: 3, pellets: 20 });
    while (scene.a.n > 0 || scene.b.n > 0) {
      if (scene.a.n > 0) scene.a = tick(tick(puff(scene.a)));
      if (scene.b.n > 0) scene.b = tick(tick(puff(scene.b)));
    }
    scene.raced = true;
  } else if (st.scene === 'transferScene') { scene.ballX = 170; scene.skaterX = -40; }
}

/* ---------- dock ---------- */
function dockButton(label, on, opts = {}) {
  const b = document.createElement('button');
  b.textContent = label;
  if (opts.pressed) b.setAttribute('aria-pressed', 'true');
  b.addEventListener('click', () => { on(); buildDock(); draw(); markActed(); });
  return b;
}
function finishDock(dock) {
  const st = STEPS[journey.step];
  const zone = zoneState(st);
  const locked = zone.active !== 'scene';
  dock.classList.toggle('locked', locked);
  if (locked && zone.active === 'question') {
    const lab = document.createElement('p');
    lab.className = 'dock-label';
    lab.textContent = 'Answer below to go on ↓';
    dock.appendChild(lab);
    // hidden-not-disabled: spent scene controls leave; the plain-text label stays
    [...dock.querySelectorAll('button')].forEach((b) => { b.classList.add('gone'); b.tabIndex = -1; });
  }
}
function buildDock() {
  const dock = $('scene-dock');
  dock.innerHTML = '';
  if (!scene) return;
  const st = STEPS[journey.step];
  if (st.scene === 'balloon') {
    dock.appendChild(dockButton(scene.released ? 'Blow up another' : 'Let it go', () => {
      if (scene.released) { scene.balloonX = 0; scene.airX = 0; scene.released = false; return; }
      scene.released = true; startLoop();
    }, { pressed: scene.released }));
  } else if (st.scene === 'bench') {
    if (scene.coast) {
      if (scene.rocket.n > 0) {
        dock.appendChild(dockButton('Burn it all', () => { scene.burning = true; startLoop(); }));
      } else if (scene.coasted < 20) {
        dock.appendChild(dockButton('Coast', () => { scene.coasting = true; startLoop(); }));
      } else {
        dock.appendChild(dockButton('Coast 20 more', () => { scene.coasted = 0; scene.coasting = true; startLoop(); }));
      }
    } else {
      const label = scene.space
        ? (scene.puffs ? 'Puff in space again' : 'Puff in space')
        : (scene.puffs ? `Puff again (${scene.rocket.n} left)` : 'Puff');
      dock.appendChild(dockButton(label, () => {
        if (scene.rocket.n <= 0) return;
        scene.rocket = tick(tick(puff(scene.rocket)));
        scene.puffs += 1;
      }));
    }
  } else if (st.scene === 'race') {
    dock.appendChild(dockButton(scene.raced ? 'Race again' : 'Race them', () => {
      scene.a = createRocket({ ve: 6 });
      scene.b = createRocket({ ve: 3, pellets: 20 });
      scene.raced = false; scene._raceT = null;
      startLoop();
    }));
  } else if (st.scene === 'transferScene') {
    dock.appendChild(dockButton(scene.thrown ? 'Throw it again' : 'Throw the ball', () => {
      scene.thrown = true; scene.ballX = 0; scene.skaterX = 0;
      startLoop();
    }, { pressed: scene.thrown }));
  }
  finishDock(dock);
}

/* ---------- journey rendering ---------- */
const answerEls = [];
function renderGuide() {
  const st = STEPS[journey.step];
  const zone = zoneState(st);
  $('workshop').dataset.zone = zone.active;
  $('step-title').textContent = st.title;
  const isTransfer = !!st.transfer;
  $('step-copy').textContent = isTransfer
    ? 'Throw the ball first, then answer.'
    : st.copy;
  const box = $('answers');
  box.innerHTML = '';
  answerEls.length = 0;
  const q = isTransfer ? transfer : st.question ? questions[st.question] : null;
  if (q) {
    const h = document.createElement('p');
    h.className = 'question';
    h.textContent = q.title;
    box.appendChild(h);
    box.classList.toggle('locked', zone.active === 'scene');
    const answered = isTransfer ? !!journey.transferFeedback : journey.answers[st.question] !== undefined;
    const chosen = isTransfer ? journey.transferChoice : journey.answers[st.question];
    q.choices.forEach((c, i) => {
      // answered choices settle into static markers, not disabled buttons
      if (answered) {
        const d = document.createElement('div');
        d.className = 'choice-settled' + (i === chosen ? ' chosen' : '');
        d.textContent = c;
        box.appendChild(d);
        return;
      }
      const b = document.createElement('button');
      b.textContent = c;
      b.className = 'answer-enter';
      // not-yet-available choices are hidden, space reserved, never disabled
      const lockedNow = zone.active === 'scene';
      if (lockedNow) { b.classList.add('gone'); b.tabIndex = -1; }
      b.addEventListener('click', () => {
        journey = reduceJourney(journey, isTransfer
          ? { type: 'answerTransfer', choice: i }
          : { type: 'answer', question: st.question, choice: i });
        renderGuide();
      });
      box.appendChild(b);
      answerEls.push(b);
    });
  }
  let fb = '';
  if (isTransfer && journey.transferFeedback) fb = transfer.why[journey.transferChoice];
  else if (st.question && journey.feedbackFor === st.question) fb = questions[st.question].why[journey.answers[st.question]];
  if (isTransfer && journey.transferFeedback && !journey.taughtBack) {
    const tb = document.createElement('button');
    tb.id = 'teachback';
    tb.className = 'icon-text';
    tb.textContent = 'Say it in your own words';
    tb.style.marginTop = '16px';
    tb.addEventListener('click', () => { journey = reduceJourney(journey, { type: 'teachback' }); renderGuide(); });
    box.appendChild(tb);
  }
  if (isTransfer && journey.taughtBack) fb += `\n\n${teachback.prompt} ${teachback.reveal}`;
  $('feedback').textContent = fb;
  if (fb) { const gc = $('guide-content'); if (gc && gc.scrollHeight > gc.clientHeight) gc.scrollTo({ top: gc.scrollHeight, behavior: 'smooth' }); } // the explanation scrolls into view after an answer
  const prog = $('progress');
  prog.innerHTML = '';
  for (let i = 0; i < STEP_COUNT; i++) {
    const d = document.createElement('span');
    if (i === journey.step) d.className = 'here';
    prog.appendChild(d);
  }
  const back = $('back');
  const atStart = journey.step === 0;
  back.classList.toggle('gone', atStart);
  back.tabIndex = atStart ? -1 : 0;
  const next = $('next');
  const gated = !zone.nextEnabled;
  next.classList.toggle('gone', gated);
  next.tabIndex = gated ? -1 : 0;
  const note = $('gate-note');
  note.hidden = !gated;
  if (gated) note.textContent = zone.why;
  if (journey.step === 0) next.innerHTML = 'Start learning <span aria-hidden="true">→</span>';
  else if (journey.step === STEP_COUNT - 1) next.innerHTML = 'Begin again <span aria-hidden="true">↺</span>';
  else next.innerHTML = 'Next <span aria-hidden="true">→</span>';
  if (fb) $('feedback').scrollIntoView({ block: 'nearest' });
  else $('guide-content').scrollTop = 0;
  $('step-title').focus({ preventScroll: true });
  buildDock();
  draw();
  positionCue(zone);
}

function positionCue(zone) {
  const cue = $('cue');
  if (!zone || zone.active === 'done' || zone.active === 'none') { cue.hidden = true; return; }
  const target = $(zone.active === 'scene' ? 'scene-dock' : 'answers');
  const host = $('workshop');
  const tr = target.getBoundingClientRect(), hr = host.getBoundingClientRect();
  cue.hidden = false;
  cue.style.left = `${tr.left - hr.left + tr.width / 2 - 23}px`;
  cue.style.top = `${tr.top - hr.top - 62}px`;
}

function go(type) {
  journey = reduceJourney(journey, { type });
  enterScene();
  renderGuide();
}
function enterScene() {
  const st = STEPS[journey.step];
  if (!scene || scene.stepKey !== journey.step) {
    scene = makeScene(st);
    scene.stepKey = journey.step;
  }
  draw();
}

/* ---------- chrome ---------- */
$('next').addEventListener('click', () => {
  if (journey.step === STEP_COUNT - 1) go('reset');
  else go(journey.step === 0 ? 'start' : 'next');
});
$('back').addEventListener('click', () => go('back'));

/* theme follows the device, live; presentation only, no journey reset */
const themeQuery = matchMedia('(prefers-color-scheme: dark)');
const applyDeviceTheme = () => {
  document.documentElement.dataset.theme = themeQuery.matches ? 'dark' : '';
  syncPalette(); draw();
};
themeQuery.addEventListener('change', applyDeviceTheme);
applyDeviceTheme();

/* ---------- test evidence ---------- */
function dockCanvasRect() {
  const stage = sceneCanvas.parentElement.getBoundingClientRect();
  const d = $('scene-dock').getBoundingClientRect();
  if (!d.height) return null;
  return { x0: d.left - stage.left, y0: d.top - stage.top, x1: d.right - stage.left, y1: d.bottom - stage.top };
}
export function journeyEvidence() {
  const z = zoneState(STEPS[journey.step]);
  return {
    step: journey.step,
    stepId: STEPS[journey.step].id,
    playing: !!(scene && scene.playing),
    dock: [...$('scene-dock').children].map((b) => b.textContent),
    answers: { ...journey.answers },
    acted: { ...journey.acted },
    zone: z.active,
    nextEnabled: z.nextEnabled,
    nextDisabled: $('next').disabled,
    nextGone: $('next').classList.contains('gone'),
    backGone: $('back').classList.contains('gone'),
    gateNote: $('gate-note').hidden ? null : $('gate-note').textContent,
    settled: document.querySelectorAll('#answers .choice-settled').length,
    nextText: $('next').textContent,
    cue: $('cue').hidden ? null : z.active,
    answersLocked: $('answers').classList.contains('locked'),
    dockLocked: $('scene-dock').classList.contains('locked'),
    transferChoice: journey.transferChoice,
    feedback: $('feedback').textContent,
    released: scene ? !!scene.released : null,
    puffs: scene && scene.puffs !== undefined ? scene.puffs : null,
    coasted: scene && scene.coasted !== undefined ? scene.coasted : null,
    rocketV: scene && scene.rocket ? scene.rocket.v : null,
    tankLeft: scene && scene.rocket ? scene.rocket.n : null,
    raced: scene ? !!scene.raced : null,
    thrown: scene ? !!scene.thrown : null,
    layout: { ...layoutMarks },
    dockRect: dockCanvasRect(),
    sceneSize: { w: SW, h: SH },
    domRects: (() => {
      const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x0: b.left, y0: b.top, x1: b.right, y1: b.bottom }; };
      const ans = document.querySelectorAll('#answers button');
      return {
        dock: r($('scene-dock')),
        stepTitle: r($('step-title')),
        guidePort: r($('guide-content')),
        lastAnswer: ans.length ? r(ans[ans.length - 1]) : null,
        viewport: { w: innerWidth, h: innerHeight },
      };
    })(),
  };
}

/* ---------- go ---------- */
syncPalette();
enterScene();
renderGuide();
fit();

/* test hook: layout marks for overlap checks (same pattern as the other labs) */
window.__rkMarks = () => ({ ...layoutMarks });
