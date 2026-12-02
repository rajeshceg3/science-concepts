// The Sky Clock Detective - main app. Hand-inked 2D map scenes driven only by
// model.js. One active zone at a time; calm main view; learner-started motion.
import { SIGNAL_KM_S, MAP_SIZE, genPuzzle, dist, ringIntersections, solveFix, travelTimeS, residualAt } from './model.js';
import {
  questions, transfer, teachback, STEP_COUNT, createJourney, reduceJourney,
} from './learning.js';

const $ = (id) => document.getElementById(id);
const sceneCanvas = $('scene');
const sctx = sceneCanvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- steps ---------- */
// Puzzles: steps 1-4 share one honest puzzle (perfect clock). The clock steps
// use a puzzle whose receiver watch is off by half a second. Transfer is a
// fresh arrangement with its own hidden clock error.
const P1 = genPuzzle(12, { nSat: 4 });
const P2 = genPuzzle(34, { nSat: 4, clockErrorS: 0.5, minSep: 30 });
/* the range question is built from the reading the canvas shows, so the label, the question and the right answer always agree */
const RANGE_T = Math.round(travelTimeS(P1.trueRanges[0]) * 10) / 10;
const RANGE_KM = Math.round(RANGE_T * 20);
{
  const wrong = [Math.round(RANGE_T + 20), Math.round(20 / RANGE_T)].map((v, i) => (v === RANGE_KM ? RANGE_KM + 7 + i : v));
  questions.range = {
    ...questions.range,
    title: `The beep took ${RANGE_T} seconds. The signal covers 20 map-kilometres each second. How far away is the satellite?`,
    choices: [`${RANGE_KM} map-kilometres.`, `${wrong[0]} map-kilometres.`, `${wrong[1]} map-kilometres.`],
    why: [
      `Right. ${RANGE_T} seconds times 20 each second is ${RANGE_KM}. Time times speed gives the distance.`,
      `Adding 20 and ${RANGE_T} mixes up the units. Each of the ${RANGE_T} seconds carries the signal 20 map-kilometres.`,
      'Dividing turns it upside down. More seconds of travel means more distance, not less.',
    ],
  };
  const ringFix = (t) => t.replace(/80/g, String(RANGE_KM));
  questions.ring = { ...questions.ring, title: ringFix(questions.ring.title), why: questions.ring.why.map(ringFix) };
}
const P3 = genPuzzle(77, { nSat: 4, clockErrorS: -0.4, minSep: 30 });

const STEPS = [
  { id: 'cover', title: 'How can satellites find one little turtle?',
    copy: 'A little turtle with a radio tag is lost in the park. Satellites can hear its tag. How can they find one little turtle? Find it with beeps and a clock.',
    scene: 'cover' },
  { id: 'beep', title: 'What can one beep tell us?',
    phoneCopy: 'On this map a signal covers 20 map-kilometres each second, far slower than a real one, so the wait is long enough to see.',
    copy: 'One satellite sends a beep to the tag. Tap Send a beep. On this map a signal covers 20 map-kilometres each second, far slower than a real one, so the wait is long enough to see.',
    question: 'beep', scene: 'beep' },
  { id: 'range', title: 'How does a wait become a distance?',
    copy: 'Send the beep again and read the clock.',
    question: 'range', scene: 'beep', showRange: true },
  { id: 'ring', title: 'You know how far. Where could the turtle be?',
    copy: 'You know one distance. Tap Draw the ring.',
    question: 'ring', scene: 'ring' },
  { id: 'clues', title: 'How do you pin one spot?',
    copy: 'Three satellites heard the tag. Tap Measure the beeps.',
    question: 'clues', scene: 'clues' },
  { id: 'clock', title: 'What could go wrong?',
    copy: 'New park. The rings miss. Nudge your watch until they meet.',
    phoneCopy: 'New park. The rings miss. Nudge your watch until they meet.',
    question: 'clock', scene: 'clock' },
  { id: 'fourth', title: 'Can you fix a wrong clock with the same beeps?',
    copy: 'A wrong watch hides the spot. Tap Add the fourth beep.',
    phoneCopy: 'A wrong watch hides the spot.',
    question: 'fourth', scene: 'fourth' },
  { id: 'transfer', title: 'One more map: can you find it?', scene: 'transferMap', transfer: true },
];

/* ---------- one active zone at a time ---------- */
function stepNeeds(st) {
  if (st.id === 'cover') return null;
  const action = { beep: 'beep', range: 'beep', ring: 'ring', clues: 'measure', clock: 'clock', fourth: 'fourth', transfer: 'look' }[st.id];
  return { action, question: st.transfer ? 'transfer' : st.question || null };
}
const WHY_ACT = {
  beep: 'Send the beep first',
  ring: 'Draw the ring first',
  measure: 'Measure the beeps first',
  clock: 'Fix the watch first',
  fourth: 'Add the fourth beep first',
  look: 'Look at the beeps first',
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
  if (!questionDone(st)) return { active: 'question', nextEnabled: false, why: '' };
  return { active: 'done', nextEnabled: true };
}
function markActed() {
  const st = STEPS[journey.step];
  const n = stepNeeds(st);
  if (!n || journey.acted[st.id] || !scene) return;
  let ok = false;
  if (n.action === 'beep') ok = !!scene.arrived;
  else if (n.action === 'ring') ok = !!scene.ringShown;
  else if (n.action === 'measure') ok = !!scene.measured;
  else if (n.action === 'clock') ok = !!scene.fixed;
  else if (n.action === 'fourth') ok = !!scene.fourthAdded;
  else if (n.action === 'look') ok = !!scene.looked;
  if (ok && n.action === 'clock' && scene.fixHoldUntil && performance.now() < scene.fixHoldUntil) {
    // hold the "They meet!" confirmation on screen before the question zone swaps in
    if (!scene.fixTimer) {
      const sc = scene;
      scene.fixTimer = setTimeout(() => { if (scene === sc) { scene.fixTimer = null; markActed(); } }, scene.fixHoldUntil - performance.now() + 30);
    }
    return;
  }
  if (ok) {
    journey = reduceJourney(journey, { type: 'acted', step: st.id });
    renderGuide();
  }
}

/* ---------- scene state ---------- */
let journey = createJourney();
let scene = null;
function makeScene(id) {
  const base = { id, playing: false, t: 0 };
  if (id === 'cover') return { ...base };
  if (id === 'beep') return { ...base, sent: false, arrived: false };
  if (id === 'ring') return { ...base, sent: true, arrived: true, ringShown: false };
  if (id === 'clues') return { ...base, measured: false };
  if (id === 'clock') return { ...base, dialS: 0, fixed: false };
  if (id === 'fourth') return { ...base, fourthAdded: false };
  if (id === 'transferMap') return { ...base, looked: false };
  return base;
}
const puzzleFor = (id) => (id === 'clock' || id === 'fourth' ? P2 : id === 'transferMap' ? P3 : P1);
const satsFor = (id) => {
  const p = puzzleFor(id);
  if (id === 'beep' || id === 'ring') return p.sats.slice(0, 1);
  if (id === 'clues' || id === 'clock') return p.sats.slice(0, 3);
  return p.sats;
};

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
/* watercolor depth: two low-alpha offset fills of the same color under the
   ink stroke. Same palette, no new colors (science-lane TOKENS v1.0). */
function wash(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.globalAlpha = 0.1; ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(cx + 1.5, cy - 1.5, r + 1.5, 0, 7); ctx.fill();
  ctx.globalAlpha = 0.055;
  ctx.beginPath(); ctx.arc(cx - 1, cy + 2, Math.max(1, r - 1), 0, 7); ctx.fill();
  ctx.restore();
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
/* shrink a caption until it fits inside the canvas (never clip at the edge) */
const isPhone = () => matchMedia('(max-width: 760px)').matches;
function fitCaption(name, str, x, y, size) {
  if (false) { // gate cc3: desktop shares the 14px-floor wrap path
    let s0 = size;
    sctx.save();
    while (s0 > 10) { sctx.font = `600 ${s0}px system-ui, sans-serif`; if (x + sctx.measureText(str).width <= SW - 8) break; s0 -= 1; }
    sctx.restore();
    inkText(sctx, str, x, y, s0);
    noteText(name, str, x, y, s0);
    return;
  }
  /* never below 14px: shrink to fit down to 14, then wrap onto a second line instead of going smaller */
  const FLOOR = 14;
  let s = Math.max(size, FLOOR);
  sctx.save();
  while (s > FLOOR) {
    sctx.font = `600 ${s}px system-ui, sans-serif`;
    if (x + sctx.measureText(str).width <= SW - 8) break;
    s -= 1;
  }
  sctx.font = `600 ${s}px system-ui, sans-serif`;
  const maxW = SW - 8 - x;
  let lines = [str];
  if (sctx.measureText(str).width > maxW) {
    const words = str.split(' ');
    let best = null;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
      const w = Math.max(sctx.measureText(a).width, sctx.measureText(b).width);
      if (!best || w < best.w) best = { a, b, w };
    }
    if (best) lines = [best.a, best.b];
  }
  sctx.restore();
  const lh = s + 3;
  const baseY = y;
  lines.forEach((ln, i) => { inkText(sctx, ln, x, baseY + i * lh, s); noteText(name, ln, x, baseY + i * lh, s); });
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
const palette = { ink: '#3d2f26', paper: '#fff8ed', clay: '#ffdbac', coral: '#e8735a', sky: '#7a9cc4' };
function syncPalette() {
  const cs = getComputedStyle(document.documentElement);
  palette.ink = cs.getPropertyValue('--ink').trim() || palette.ink;
  palette.paper = cs.getPropertyValue('--paper').trim() || palette.paper;
  palette.clay = cs.getPropertyValue('--clay').trim() || palette.clay;
  palette.coral = cs.getPropertyValue('--coral').trim() || palette.coral;
  palette.sky = cs.getPropertyValue('--sky').trim() || palette.sky;
}

/* ---------- sizing ---------- */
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
/* gate cc4: the bitmap always equals the displayed size, after every layout change (zone switch, dock wrap, rotation) */
if (typeof ResizeObserver === 'function') {
  let _fitW = 0, _fitH = 0;
  new ResizeObserver(() => {
    const r = sceneCanvas.getBoundingClientRect();
    if (Math.round(r.width) !== _fitW || Math.round(r.height) !== _fitH) { _fitW = Math.round(r.width); _fitH = Math.round(r.height); fit(); }
  }).observe(sceneCanvas.parentElement);
}

/* map geometry: keep the map square below the message line */
/* text rows: captions never go under 14px, so long lines wrap to two rows and the map yields the room */
function wrapRows(str, size, x) {
  sctx.save();
  sctx.font = `600 ${size}px system-ui, sans-serif`;
  const rows = sctx.measureText(str).width > SW - 8 - x ? 2 : 1;
  sctx.restore();
  return rows;
}
const CAPTION_TEXT = '';
const MAP_TOP = 44;
const landShort = () => matchMedia('(orientation: landscape) and (max-height: 450px)').matches;
function mapBox() {
  // reserve the dock's real height (it wraps to two rows on narrow screens)
  // plus a caption row and margins, so the caption can never meet the dock
  const dockH = landShort() ? 0 : ($('scene-dock').offsetHeight || 0);
  const tight = SH < 260 && matchMedia('(max-width: 760px)').matches; // short phones: trim the margins, keep the map
  if (!isPhone()) { // desktop geometry unchanged
    const availD = landShort() ? SH - 8 : SH - dockH - 12 - (tight ? 16 : 34);
    const mRows = scene && scene.id !== 'cover' && typeof mapMessage === 'function' ? wrapRows(mapMessage() || '', 14, 16) : 1;
    const mTop = landShort() ? 16 : MAP_TOP + (mRows - 1) * 17;
    const sideD = Math.min(SW - 20, availD - mTop - 6);
    return { x0: (SW - sideD) / 2, y0: mTop + Math.max(0, (availD - mTop - 6 - sideD) / 2), side: sideD, k: sideD / MAP_SIZE, availH: availD, noCaption: false };
  }
  const msgRows = scene && scene.id !== 'cover' && typeof mapMessage === 'function' && scene.id ? wrapRows(mapMessage() || '', 14, 16) : 1;
  const capRows = scene && scene.id === 'cover' ? 1 : wrapRows(CAPTION_TEXT, 14, 16);
  const ls = landShort();
  const mapTop = ls ? 16 : MAP_TOP + (msgRows - 1) * 17;
  let availH = ls ? SH - 8 : SH - dockH - 12 - (tight ? 16 : 34) - (capRows - 1) * 17; // dock + bottom offset + caption rows/gap
  let side = Math.min(SW - 20, availH - mapTop - 6);
  let noCaption = false;
  if (side < 140 && scene && scene.id !== 'cover') { // the key picture stays large: the pretend-park caption yields the room
    noCaption = true;
    availH = SH - dockH - 12 - 8;
    side = Math.min(SW - 20, availH - mapTop - 6);
  }
  side = Math.max(60, side);
  const x0 = (SW - side) / 2, y0 = mapTop + Math.max(0, (availH - mapTop - 6 - side) / 2);
  // portrait phones: the card hugs its contents (message, map, dock) instead of leaving a dead band between map and dock
  const stageEl = $('model-stage');
  if (!ls && dockH > 0 && getComputedStyle($('scene-dock')).display !== 'none') stageEl.style.setProperty('max-height', Math.ceil(mapTop + (SW - 20) + 8 + 14 + dockH + 12) + 'px', 'important');
  else stageEl.style.removeProperty('max-height');
  sceneCanvas.dataset.mapSide = String(Math.round(side)); // read by the phone walk test
  return { x0, y0, side, k: side / MAP_SIZE, availH, noCaption };
}
const toPx = (p, box) => [box.x0 + p.x * box.k, box.y0 + p.y * box.k];

/* ---------- drawing ---------- */
function drawTurtle(ctx, x, y, seed) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(1.5, 1.5); ctx.translate(-x, -y);
  wash(ctx, x, y, 7, palette.coral);
  ctx.strokeStyle = palette.ink; ctx.fillStyle = palette.coral; ctx.lineWidth = 1.8;
  inkCircle(ctx, x, y, 7, seed, 0.8);
  ctx.beginPath(); ctx.arc(x + 8, y - 2, 3, 0, 7); ctx.fill(); ctx.stroke();
  ctx.restore();
}

/* shaded park behind the map: lawn light, a pond, a winding path, trees with soft shadows. Decoration only, kept low contrast. */
function drawParkArt(box, dark) {
  const c = sctx, x0 = box.x0 - 8, y0 = box.y0 - 8, S = box.side + 16;
  const g = c.createLinearGradient(x0, y0, x0 + S * 0.3, y0 + S);
  if (dark) { g.addColorStop(0, '#2d3a2c'); g.addColorStop(1, '#222a21'); } else { g.addColorStop(0, '#e4ecc9'); g.addColorStop(1, '#cfdcae'); }
  c.save(); c.fillStyle = g; c.fillRect(x0, y0, S, S);
  const P = (u, v) => [x0 + u * S, y0 + v * S];
  // mown stripes
  c.globalAlpha = dark ? 0.1 : 0.16; c.fillStyle = dark ? '#000' : '#fff';
  for (let i = 0; i < 6; i += 2) c.fillRect(x0, y0 + (S * i) / 6, S, S / 6);
  c.globalAlpha = 1;
  // winding path
  c.strokeStyle = dark ? '#4a4538' : '#efe2c0'; c.lineWidth = Math.max(8, S * 0.05); c.lineCap = 'round';
  c.beginPath(); c.moveTo(...P(-0.05, 0.78)); c.bezierCurveTo(...P(0.3, 0.6), ...P(0.45, 0.95), ...P(0.7, 0.72)); c.bezierCurveTo(...P(0.85, 0.6), ...P(0.95, 0.65), ...P(1.05, 0.5)); c.stroke();
  // pond with highlight
  const [px, py] = P(0.2, 0.25), pr = S * 0.11;
  const pg = c.createRadialGradient(px - pr * 0.3, py - pr * 0.3, pr * 0.1, px, py, pr * 1.2);
  pg.addColorStop(0, dark ? '#4d7188' : '#bfe0ec'); pg.addColorStop(1, dark ? '#2e4757' : '#7fb3c8');
  c.fillStyle = pg; c.beginPath(); c.ellipse(px, py, pr * 1.3, pr, -0.3, 0, 7); c.fill();
  c.strokeStyle = dark ? '#8fb4c6' : '#ffffff'; c.globalAlpha = 0.5; c.lineWidth = 1.5; c.beginPath(); c.ellipse(px, py, pr * 1.3, pr, -0.3, 3.6, 5); c.stroke(); c.globalAlpha = 1;
  // trees: shadow, trunk, two-tone crown
  const trees = [[0.88, 0.2, 0.07], [0.74, 0.12, 0.05], [0.1, 0.62, 0.06], [0.5, 0.9, 0.05], [0.93, 0.88, 0.06]];
  for (const [u, v, r] of trees) {
    const [tx, ty] = P(u, v), tr = S * r;
    c.fillStyle = 'rgba(0,0,0,0.16)'; c.beginPath(); c.ellipse(tx + tr * 0.5, ty + tr * 0.9, tr * 1.1, tr * 0.45, 0, 0, 7); c.fill();
    c.fillStyle = dark ? '#5a4635' : '#8a6a4a'; c.fillRect(tx - 1.5, ty, 3, tr * 0.9);
    c.fillStyle = dark ? '#2f5a3a' : '#6fa05a'; c.beginPath(); c.arc(tx, ty - tr * 0.2, tr, 0, 7); c.fill();
    c.fillStyle = dark ? '#3f7448' : '#8fbf72'; c.beginPath(); c.arc(tx - tr * 0.3, ty - tr * 0.5, tr * 0.55, 0, 7); c.fill();
  }
  // soft vignette keeps the eye on the middle
  const vg = c.createRadialGradient(x0 + S / 2, y0 + S / 2, S * 0.35, x0 + S / 2, y0 + S / 2, S * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, dark ? 'rgba(0,0,0,0.3)' : 'rgba(60,70,30,0.18)');
  c.fillStyle = vg; c.fillRect(x0, y0, S, S);
  c.restore();
}
function drawSat(ctx, x, y, seed) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(-0.35 + (seed % 3) * 0.12);
  const s = 1.25;
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(2, 11, 11, 3, 0, 0, 7); ctx.fill();
  // two solar panels with cell lines
  for (const side of [-1, 1]) {
    const px = side < 0 ? -17 : 6;
    const pg = ctx.createLinearGradient(px, -4, px + 11, 4);
    pg.addColorStop(0, '#6fa5d8'); pg.addColorStop(1, '#2f5f95');
    ctx.fillStyle = pg; ctx.strokeStyle = palette.ink; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.rect(px, -4.5, 11, 9); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(px + 3.7, -4.5); ctx.lineTo(px + 3.7, 4.5); ctx.moveTo(px + 7.3, -4.5); ctx.lineTo(px + 7.3, 4.5); ctx.moveTo(px, 0); ctx.lineTo(px + 11, 0); ctx.stroke();
  }
  ctx.strokeStyle = palette.ink; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-5, 0); ctx.moveTo(5, 0); ctx.lineTo(6, 0); ctx.stroke();
  // body
  const bg = ctx.createLinearGradient(-5, -6, 5, 6);
  bg.addColorStop(0, '#fff2d6'); bg.addColorStop(1, '#d9a85c');
  ctx.fillStyle = bg; ctx.strokeStyle = palette.ink; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(-5, -6, 10, 12, 2); ctx.fill(); ctx.stroke();
  // dish
  ctx.beginPath(); ctx.arc(0, 1, 2.4, 0, 7); ctx.fillStyle = '#e8735a'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, -10); ctx.stroke();
  ctx.fillStyle = '#e8735a'; ctx.beginPath(); ctx.arc(0, -10.5, 1.5, 0, 7); ctx.fill();
  ctx.restore();
}

function draw() {
  const st = STEPS[journey.step];
  sctx.clearRect(0, 0, SW, SH);
  markReset();
  if (!scene) return;
  sceneCanvas.dataset.sceneId = scene.id;
  if (scene.id === 'cover') { drawCover(); return; }
  drawMap(st);
  markActed();
}

function drawCover() {
  const box = mapBox();
  // the cover owns its geometry (gate Nov 21): not an orbit sketch but the
  // actual story - a lost turtle in a park, three satellites, three dashed
  // range rings that all cross at the turtle. Scaled from the stage itself so
  // the vignette fills short phones and desktops alike.
  // round 3 (gate Nov 21): the park is a real place now - night sky with
  // stars, layered bushes and a tree, a ground plane, modeled satellites with
  // panel wings and blinking beacons, and the tag's glow pooling on the grass.
  const groundY = Math.min(box.availH - 8, box.availH * 0.78);
  const top = MAP_TOP + 4;
  const s = Math.max(0.5, Math.min(2.6, Math.min((SW - 72) / 320, (groundY - top) / 110)));
  // the subject must read on a 320x568 phone: the turtle and its satellites get
  // their own scale floor even when the stage is short (gate Nov 21: microscopic)
  const ts = Math.max(s, 0.9);
  const sats_ = Math.max(s, 0.72);
  const cx = SW / 2;
  const ty = groundY - 10 * ts; // turtle shell centre
  const t = scene ? scene.t : 0;
  // night sky down to the ground (the strip below availH keeps the page's
  // paper so the caption stays readable in both themes)
  const sky = sctx.createLinearGradient(0, 0, 0, groundY + 6 * s);
  sky.addColorStop(0, '#232a48'); sky.addColorStop(0.62, '#3d3a5c'); sky.addColorStop(1, '#6b5266');
  sctx.save(); sctx.fillStyle = sky;
  sctx.beginPath(); sctx.rect(0, 0, SW, groundY + 6 * s); sctx.fill(); sctx.restore();
  // stars
  sctx.save(); sctx.strokeStyle = '#efe9f4'; sctx.fillStyle = '#efe9f4';
  for (let i = 0; i < 14; i++) {
    const x = 12 + hash(700 + i) * (SW - 24), y = 6 + hash(730 + i) * Math.max(10, groundY * 0.55);
    sctx.globalAlpha = 0.28 + hash(760 + i) * 0.42;
    if (hash(790 + i) > 0.6) {
      sctx.lineWidth = 1.1;
      sctx.beginPath(); sctx.moveTo(x - 2.2, y); sctx.lineTo(x + 2.2, y);
      sctx.moveTo(x, y - 2.2); sctx.lineTo(x, y + 2.2); sctx.stroke();
    } else { sctx.beginPath(); sctx.arc(x, y, 0.8 + hash(800 + i) * 0.9, 0, 7); sctx.fill(); }
  }
  sctx.restore();
  // the park ground: a filled plane under the same curve the line used to draw
  sctx.save();
  sctx.beginPath();
  sctx.moveTo(14, groundY);
  sctx.quadraticCurveTo(cx - 40 * s, groundY - 4 * s, cx, groundY);
  sctx.quadraticCurveTo(cx + 60 * s, groundY + 2 * s, SW - 14, groundY);
  sctx.lineTo(SW - 14, box.availH); sctx.lineTo(14, box.availH);
  sctx.closePath();
  const gr = sctx.createLinearGradient(0, groundY - 6 * s, 0, box.availH);
  gr.addColorStop(0, '#4a4234'); gr.addColorStop(1, '#2f2b23');
  sctx.fillStyle = gr; sctx.fill();
  // the lit rim where the ground meets the sky
  sctx.strokeStyle = '#8a7d63'; sctx.lineWidth = 1.6;
  sctx.beginPath();
  sctx.moveTo(14, groundY);
  sctx.quadraticCurveTo(cx - 40 * s, groundY - 4 * s, cx, groundY);
  sctx.quadraticCurveTo(cx + 60 * s, groundY + 2 * s, SW - 14, groundY);
  sctx.stroke();
  sctx.restore();
  // bush and tree silhouettes for depth
  sctx.save(); sctx.fillStyle = '#28251e';
  for (const [bx, br] of [[SW * 0.1, 12], [SW * 0.86, 15], [SW * 0.68, 9]]) {
    sctx.beginPath(); sctx.arc(bx, groundY + 2, br * s, Math.PI, 0); sctx.fill();
    sctx.beginPath(); sctx.arc(bx + 9 * s, groundY + 2, br * 0.7 * s, Math.PI, 0); sctx.fill();
  }
  // a tree at the left edge
  sctx.beginPath(); sctx.arc(SW * 0.045, groundY - 26 * s, 16 * s, 0, 7); sctx.fill();
  sctx.fillRect(SW * 0.045 - 2.4 * s, groundY - 26 * s, 4.8 * s, 26 * s + 2);
  sctx.restore();
  // grass tufts catching the tag's light
  sctx.save();
  sctx.strokeStyle = '#8a7d63'; sctx.lineWidth = 1.2;
  for (let i = 0; i < 5; i++) {
    const gx = 30 + hash(500 + i) * (SW - 60);
    inkLine(sctx, gx, groundY + 2, gx - 2.4, groundY + 7, 510 + i, 0.3);
    inkLine(sctx, gx, groundY + 2, gx + 2.6, groundY + 7.5, 520 + i, 0.3);
  }
  sctx.restore();
  // three satellites spread across the sky
  const sats = [
    [cx - 0.28 * SW, top + 22 * s],
    [cx + 0.02 * SW, top + 10 * s],
    [cx + 0.29 * SW, top + 25 * s],
  ];
  // the three clues: a dashed ring per satellite, and every ring passes
  // through the turtle - three distances, one spot
  sctx.save();
  // contain the rings inside the stage, above the caption row (gate Nov 21:
  // the dashed circles ran off the card edges and crossed the caption)
  sctx.beginPath(); sctx.rect(10, 4, SW - 20, box.availH - 6); sctx.clip();
  sctx.strokeStyle = palette.sky; sctx.lineWidth = Math.max(1, 1.4 * s); sctx.setLineDash([3, 5]);
  sats.forEach(([sx, sy], i) => {
    sctx.globalAlpha = 0.62;
    const rr = Math.hypot(cx - sx, ty - sy);
    inkCircle(sctx, sx, sy, rr, 300 + i * 13, 0.7);
  });
  sctx.setLineDash([]); sctx.restore();
  // the satellites, modeled: body with a lit face, solar-panel wings with cell
  // lines, an antenna, a blinking beacon
  sats.forEach(([sx, sy], i) => {
    sctx.save(); sctx.translate(sx, sy); sctx.scale(1.35 * sats_, 1.35 * sats_);
    // wings
    sctx.fillStyle = '#5a7396'; sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.2;
    for (const wside of [-1, 1]) {
      sctx.beginPath(); sctx.rect(wside * 4.5 - (wside < 0 ? 7 : 0), -2.4, 7, 4.8); sctx.fill(); sctx.stroke();
      sctx.strokeStyle = 'rgba(255,248,237,0.5)'; sctx.lineWidth = 0.7;
      sctx.beginPath();
      sctx.moveTo(wside * 4.5 - (wside < 0 ? 4.5 : -2.5), -2.4); sctx.lineTo(wside * 4.5 - (wside < 0 ? 4.5 : -2.5), 2.4);
      sctx.stroke();
      sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.2;
    }
    // body
    sctx.fillStyle = palette.paper;
    sctx.beginPath(); sctx.rect(-4.5, -3.6, 9, 7.2); sctx.fill(); sctx.stroke();
    sctx.fillStyle = palette.sky;
    sctx.beginPath(); sctx.arc(0, 0, 2.2, 0, 7); sctx.fill(); sctx.stroke();
    // antenna
    sctx.beginPath(); sctx.moveTo(0, -3.6); sctx.lineTo(0, -6.4); sctx.stroke();
    // beacon blink
    const bl = 0.5 + 0.5 * Math.sin(t * 3 + i * 2.1);
    sctx.fillStyle = palette.coral; sctx.globalAlpha = 0.45 + 0.55 * bl;
    sctx.beginPath(); sctx.arc(0, -7.2, 1.5, 0, 7); sctx.fill();
    sctx.globalAlpha = 1;
    sctx.restore();
  });
  // the tag's glow pooling on the grass (scene light lands on the subject)
  const pool = sctx.createRadialGradient(cx, groundY + 2, 2, cx, groundY + 2, 34 * ts);
  pool.addColorStop(0, 'rgba(255,196,150,0.5)'); pool.addColorStop(1, 'rgba(255,196,150,0)');
  sctx.save(); sctx.fillStyle = pool;
  sctx.beginPath(); sctx.ellipse(cx, groundY + 2, 34 * ts, Math.max(4, 7 * ts), 0, 0, 7); sctx.fill();
  sctx.restore();
  // the turtle, modeled: dome shell with plates, head with an eye, four legs,
  // a tail - and the little tag on its back that beeps
  sctx.save();
  sctx.translate(cx, ty); sctx.scale(ts, ts);
  // legs
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.6;
  for (const [lx, ly] of [[-10, 8], [-3, 9.5], [5, 9.5], [11, 8]]) {
    inkLine(sctx, lx, ly - 4, lx, ly, 600 + lx * 3 + ly, 0.4);
  }
  // tail
  inkLine(sctx, -13, 3, -17, 6, 604, 0.5);
  // shell dome
  sctx.fillStyle = palette.coral;
  sctx.beginPath(); sctx.moveTo(-13, 6); sctx.quadraticCurveTo(-13, -10, 0, -10); sctx.quadraticCurveTo(13, -10, 13, 6); sctx.closePath(); sctx.fill();
  sctx.save(); sctx.globalAlpha = 0.35; sctx.fillStyle = palette.paper;
  sctx.beginPath(); sctx.moveTo(-6, 5); sctx.quadraticCurveTo(-6, -6, 0, -7); sctx.quadraticCurveTo(3, -7, 4, 5); sctx.closePath(); sctx.fill();
  sctx.restore();
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.8;
  sctx.beginPath(); sctx.moveTo(-13, 6); sctx.quadraticCurveTo(-13, -10, 0, -10); sctx.quadraticCurveTo(13, -10, 13, 6); sctx.closePath(); sctx.stroke();
  inkLine(sctx, -14, 6, 14, 6, 605, 0.4); // belly line
  // moonlit rim along the shell's top
  sctx.save(); sctx.strokeStyle = 'rgba(239,233,244,0.55)'; sctx.lineWidth = 1.1;
  sctx.beginPath(); sctx.moveTo(-11, -3); sctx.quadraticCurveTo(-8, -9.4, 0, -9.4); sctx.quadraticCurveTo(8, -9.4, 11, -3); sctx.stroke();
  sctx.restore();
  // head with an eye
  sctx.fillStyle = palette.coral;
  sctx.beginPath(); sctx.arc(16, 0, 4.4, 0, 7); sctx.fill(); sctx.stroke();
  sctx.fillStyle = palette.ink;
  sctx.beginPath(); sctx.arc(17.4, -1, 1.1, 0, 7); sctx.fill();
  // the tag on its back, with its own little glow
  const tg = sctx.createRadialGradient(0, -11, 1, 0, -11, 12);
  tg.addColorStop(0, 'rgba(255,196,150,0.65)'); tg.addColorStop(1, 'rgba(255,196,150,0)');
  sctx.save(); sctx.fillStyle = tg;
  sctx.beginPath(); sctx.arc(0, -11, 12, 0, 7); sctx.fill(); sctx.restore();
  sctx.fillStyle = palette.paper;
  sctx.beginPath(); sctx.rect(-3.4, -13.5, 6.8, 5); sctx.fill(); sctx.stroke();
  sctx.fillStyle = '#a5422c';
  sctx.beginPath(); sctx.arc(0, -11, 1.5, 0, 7); sctx.fill();
  sctx.restore();
  // the beep: signal arcs radiating from the tag
  sctx.save();
  sctx.strokeStyle = '#ffb494'; sctx.lineWidth = Math.max(1, 1.3 * s);
  for (let i = 0; i < 3; i++) {
    const ph = ((t * 0.7 + i / 3) % 1);
    sctx.globalAlpha = 0.7 * (1 - ph);
    const rr = (6 + ph * 16) * s;
    sctx.beginPath(); sctx.arc(cx, ty - 13 * ts, rr, -2.4, -0.7); sctx.stroke();
  }
  sctx.restore();
  noteRect('coverArt', 14, top, SW - 14, groundY + 8);
  fitCaption('caption', 'Three beeps. One turtle.', 16, box.availH + 24, 14);
}


function mapMessage() {
  const id = scene.id, puz = puzzleFor(id);
  let msg = '';
  const done = journey.answers[id] !== undefined; /* the picture must not state a question's answer before the child commits */
  if (id === 'beep') {
    msg = !scene.sent ? 'Tap Send a beep.' : scene.arrived
      ? `The beep arrived after ${travelTimeS(puz.trueRanges[0]).toFixed(1)} seconds.${STEPS[journey.step] && STEPS[journey.step].showRange ? ` ${RANGE_T.toFixed(1)} s × 20 = ${journey.answers[STEPS[journey.step].question] != null ? RANGE_KM + ' map-km' : '?'}` : ''}`
      : `Travelling… ${scene.t.toFixed(1)} s`;
  } else if (id === 'ring') msg = scene.ringShown && done ? 'Anywhere on the ring is that far.' : 'One distance is known.';
  else if (id === 'clues') msg = scene.measured && done ? 'All three rings meet at one spot.' : scene.measured ? 'Three rings are drawn.' : 'Three beeps came in.';
  else if (id === 'clock') msg = scene.fixed ? (isPhone() ? `Fixed! Nudge ${scene.dialS.toFixed(1)} s: they meet.` : 'They meet. The watch is fixed!') : `Watch nudge: ${scene.dialS.toFixed(1)} s`;
  else if (id === 'fourth') msg = scene.fourthAdded && done ? 'Place and watch, found together.' : scene.fourthAdded ? 'Four beeps, same wrong watch.' : 'Same wrong watch, one more beep.';
  else if (id === 'transferMap') msg = 'Three rings, but they will not meet.';
  return msg;
}
function drawMap(st) {
  const id = scene.id;
  const box = mapBox();
  const puz = puzzleFor(id);
  const sats = satsFor(id);
  // park paper
  sctx.save();
  const darkTheme = document.documentElement.dataset.theme === 'dark';
  sctx.fillStyle = palette.paper; sctx.strokeStyle = palette.ink; sctx.lineWidth = darkTheme ? 1.4 : 1.8;
  sctx.beginPath(); sctx.roundRect(box.x0 - 8, box.y0 - 8, box.side + 16, box.side + 16, 16);
  sctx.fill();
  if (darkTheme) { sctx.save(); sctx.globalAlpha = 0.4; sctx.stroke(); sctx.restore(); } else sctx.stroke();
  // faint dotted survey grid so the empty park reads as a drawn map, not a blank box
  sctx.save();
  sctx.beginPath(); sctx.roundRect(box.x0 - 8, box.y0 - 8, box.side + 16, box.side + 16, 16); sctx.clip();
  drawParkArt(box, darkTheme);
  sctx.strokeStyle = palette.ink; sctx.globalAlpha = darkTheme ? 0.12 : 0.1; sctx.lineWidth = 1; sctx.setLineDash([2, 6]);
  for (let g = 1; g < 6; g++) {
    const gx = box.x0 + (box.side * g) / 6, gy = box.y0 + (box.side * g) / 6;
    sctx.beginPath(); sctx.moveTo(gx, box.y0); sctx.lineTo(gx, box.y0 + box.side); sctx.stroke();
    sctx.beginPath(); sctx.moveTo(box.x0, gy); sctx.lineTo(box.x0 + box.side, gy); sctx.stroke();
  }
  sctx.restore();
  sctx.restore();
  noteRect('park', box.x0 - 8, box.y0 - 8, box.x0 + box.side + 8, box.y0 + box.side + 8);

  // message line (top-left, above the park)
  const msg = mapMessage();
  const sm = $('stage-msg');
  if (landShort()) { if (sm.textContent !== msg) sm.textContent = msg; } else { if (sm.textContent) sm.textContent = ''; if (msg) fitCaption('message', msg, 16, 19, 14); }

  // ranges in play for this scene
  let ranges = null;
  if (id === 'ring' && scene.ringShown) ranges = [puz.trueRanges[0]];
  if (id === 'clues' && scene.measured) ranges = puz.trueRanges.slice(0, 3);
  if (id === 'clock') ranges = puz.measuredRanges.slice(0, 3).map((r) => r - SIGNAL_KM_S * scene.dialS);
  if (id === 'fourth') {
    // with the fourth clue the solver may also fix the clock: the rings are drawn with that offset removed, so they meet at the turtle
    if (scene.fourthAdded && !scene.fourthFix) scene.fourthFix = solveFix(puz.sats, puz.measuredRanges, { allowOffset: true });
    ranges = scene.fourthAdded ? puz.measuredRanges.map((r) => r - SIGNAL_KM_S * scene.fourthFix.offsetS) : null;
    scene.fourthResidual = ranges ? residualAt(puz.sats, ranges, puz.receiver) : null;
  }
  if (id === 'transferMap') ranges = puz.measuredRanges.slice(0, 3);

  // rings (clipped to the park panel so they never cross its frame)
  if (ranges) {
    sctx.save();
    sctx.beginPath(); sctx.roundRect(box.x0 - 7, box.y0 - 7, box.side + 14, box.side + 14, 15);
    sctx.clip();
    sctx.strokeStyle = palette.sky; sctx.lineWidth = 1.8;
    ranges.forEach((r, i) => {
      const [sx, sy] = toPx(sats[i], box);
      sctx.save(); sctx.globalAlpha = 0.15;
      inkCircle(sctx, sx, sy, r * box.k + 2.5, 190 + i * 7, 1.4);
      sctx.restore();
      inkCircle(sctx, sx, sy, r * box.k, 90 + i * 7, 1.4);
    });
    const rr = ranges.map((r) => r * box.k);
    noteRect('rings', ...ringsBBox(sats, rr, box));
    // meeting point when the clues agree (needs at least two rings)
    if (ranges.length >= 2) {
      const fix = solveFix(sats.slice(0, ranges.length), ranges);
      if (fix.status !== 'inconsistent') {
        const [fx, fy] = toPx(fix.p, box);
        sctx.save(); sctx.globalAlpha = 0.16; sctx.fillStyle = palette.coral;
        sctx.beginPath(); sctx.arc(fx, fy, 9, 0, 7); sctx.fill(); sctx.restore();
        wash(sctx, fx, fy, 5, palette.coral);
        sctx.fillStyle = palette.coral; sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.6;
        sctx.beginPath(); sctx.arc(fx, fy, 5, 0, 7); sctx.fill(); sctx.stroke();
      }
    }
    sctx.restore();
  }

  // satellites + turtle
  sats.forEach((s, i) => { const [x, y] = toPx(s, box); drawSat(sctx, x, y, 50 + i); });
  const showTurtle = id === 'beep' || id === 'clues' && scene.measured || id === 'clock' && scene.fixed || id === 'fourth' && scene.fourthAdded;
  const [tx, ty] = toPx(puz.receiver, box);
  if (showTurtle) drawTurtle(sctx, tx, ty, 5);

  // beep dot crawling from satellite to the tag
  if (id === 'beep' && scene.sent) {
    const [sx, sy] = toPx(sats[0], box);
    const total = travelTimeS(puz.trueRanges[0]);
    const f = Math.min(scene.t / total, 1);
    const bx = sx + (tx - sx) * f, by = sy + (ty - sy) * f;
    sctx.strokeStyle = palette.ink; sctx.globalAlpha = 0.4; sctx.setLineDash([2, 6]); sctx.lineWidth = 1.2;
    inkLine(sctx, sx, sy, tx, ty, 77, 0.5);
    sctx.setLineDash([]); sctx.globalAlpha = 1;
    wash(sctx, bx, by, 4.5, palette.coral);
    sctx.fillStyle = palette.coral; sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
    sctx.beginPath(); sctx.arc(bx, by, 4.5, 0, 7); sctx.fill(); sctx.stroke();
    if (scene.arrived && (scene.ping ?? 1) < 1) {
      const pr = 8 + scene.ping * 20;
      sctx.save(); sctx.globalAlpha = (1 - scene.ping) * 0.45;
      sctx.strokeStyle = palette.ink; sctx.lineWidth = 2 * (1 - scene.ping) + 0.5;
      sctx.beginPath(); sctx.arc(tx, ty, pr, 0, 7); sctx.stroke(); sctx.restore();
    }
    if (false && st.showRange && scene.arrived) { /* the equation now lives in the caption, so no label ever sits on the art */
      const r = puz.trueRanges[0];
      const label = journey.answers[st.question] != null ? `${RANGE_T.toFixed(1)} s × 20 = ${RANGE_KM} map-km` : `${RANGE_T.toFixed(1)} s × 20 = ?`;
      const lsz = 14;
      sctx.save(); sctx.font = `600 ${lsz}px system-ui, sans-serif`;
      const wFull = sctx.measureText(label).width;
      // the label stays fully inside the map frame with clearance: one row if it fits, else split at the equals sign
      const inner = box.side - 16;
      const rows = wFull <= inner ? [label] : label.split(/(?= = )/).map((t) => t.trim());
      const lw = Math.max(...rows.map((t) => sctx.measureText(t).width)); sctx.restore();
      const LH = 17, lh = (rows.length - 1) * LH;
      const marks = sats.map((s) => toPx(s, box)).map(([x, y]) => [x - 16, y - 12, x + 16, y + 12]).concat([[tx - 14, ty - 14, tx + 14, ty + 14]]);
      const fx0 = box.x0 + 8, fx1 = box.x0 + box.side - 8 - lw, fy0 = box.y0 + 8 + lsz, fy1 = box.y0 + box.side - 8 - lh - 4;
      const clash = (x, y) => marks.some(([a, b, c, d]) => x < c + 6 && x + lw > a - 6 && y - lsz < d + 4 && y + lh + 4 > b - 4);
      const baseX = Math.max(fx0, Math.min((sx + tx) / 2 - lw / 2, fx1)), baseY = Math.max(fy0, Math.min((sy + ty) / 2 - 12, fy1));
      let lx = baseX, ly = baseY, found = false;
      const xs = [baseX, tx - lw / 2, box.x0 + 8, box.x0 + box.side - lw - 8].map((x) => Math.max(fx0, Math.min(x, fx1)));
      for (let dy = 0; dy <= 300 && !found; dy += 6) for (const sgn of [1, -1]) {
        for (const x of xs) { const y = baseY + sgn * dy; if (y >= fy0 && y <= fy1 && !clash(x, y)) { lx = x; ly = y; found = true; break; } }
        if (found) break;
      }
      rows.forEach((t, r) => inkText(sctx, t, lx, ly + r * LH, lsz));
      noteText('rangeLabel', rows[0], lx, ly, lsz); scene.rangeLabel = label; scene.rangeRect = [lx, ly - lsz, lx + lw, ly + lh + 4]; scene.markRects = marks; scene.frameRect = [box.x0, box.y0, box.x0 + box.side, box.y0 + box.side];
    }
  }

  if (CAPTION_TEXT && !box.noCaption) fitCaption('caption', CAPTION_TEXT, 16, box.availH + 24, isPhone() ? 14 : 12);
}
function ringsBBox(sats, rr, box) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  sats.forEach((s, i) => {
    const [x, y] = toPx(s, box);
    x0 = Math.min(x0, x - rr[i]); y0 = Math.min(y0, y - rr[i]);
    x1 = Math.max(x1, x + rr[i]); y1 = Math.max(y1, y + rr[i]);
  });
  return [x0, y0, x1, y1];
}

/* ---------- animation: on-demand, learner-started ---------- */
let lastWall = null, rafId = null;
function loopActive() { return scene && !reducedMotion && (scene.playing || (scene.ping ?? 1) < 1); }
function tick(now) {
  rafId = null;
  if (!loopActive()) return;
  if (lastWall === null) lastWall = now;
  const dt = Math.min(0.1, (now - lastWall) / 1000);
  lastWall = now;
  scene.t += dt;
  const puz = puzzleFor(scene.id);
  if (scene.id === 'beep' && scene.t >= travelTimeS(puz.trueRanges[0])) {
    if (!scene.arrived) scene.ping = 0;
    scene.arrived = true; scene.playing = false;
  }
  if ((scene.ping ?? 1) < 1) scene.ping = Math.min(1, scene.ping + dt / 0.45);
  draw();
  if (loopActive()) rafId = requestAnimationFrame(tick);
  else renderGuide();
}
function startBeep() {
  scene.sent = true; scene.arrived = false; scene.ping = 1;
  const puz = puzzleFor(scene.id);
  scene.t = reducedMotion ? travelTimeS(puz.trueRanges[0]) : 0;
  if (reducedMotion) { scene.arrived = true; draw(); renderGuide(); return; }
  scene.playing = true; lastWall = null;
  if (!rafId) rafId = requestAnimationFrame(tick);
}

/* ---------- dock ---------- */
function dockButton(label, on, opts = {}) {
  const b = document.createElement('button');
  b.textContent = label;
  if (opts.aria) b.setAttribute('aria-label', opts.aria);
  if (opts.pressed) b.setAttribute('aria-pressed', 'true');
  b.addEventListener('click', () => { on(); buildDock(); draw(); markActed(); });
  return b;
}
function finishDock(dock) {
  const st = STEPS[journey.step];
  const zone = zoneState(st);
  const locked = zone.active === 'question';
  dock.classList.toggle('locked', locked);
  if (locked) {
    [...dock.querySelectorAll('button, input')].forEach((b) => { b.classList.add('away'); b.inert = true; b.tabIndex = -1; });
  }
}
function placeDock() {
  const dock = $('scene-dock');
  const want = landShort() ? $('guide-content') : $('model-stage');
  if (dock.parentElement !== want) { if (landShort()) want.insertBefore(dock, $('answers')); else want.appendChild(dock); }
}
matchMedia('(orientation: landscape) and (max-height: 450px)').addEventListener('change', () => { placeDock(); if (typeof draw === 'function') draw(); });
function buildDock() {
  placeDock();
  const dock = $('scene-dock');
  dock.innerHTML = '';
  if (!scene) return;
  const id = scene.id;
  if (id === 'beep') {
    dock.appendChild(dockButton(scene.sent ? 'Send another beep' : 'Send a beep', () => startBeep()));
  } else if (id === 'ring') {
    dock.appendChild(dockButton(scene.ringShown ? 'Hide the ring' : 'Draw the ring', () => { scene.ringShown = !scene.ringShown; }));
  } else if (id === 'clues') {
    dock.appendChild(dockButton('Measure the beeps', () => { scene.measured = true; }, { pressed: scene.measured }));
  } else if (id === 'clock') {
    const wrap = document.createElement('div');
    wrap.className = 'watch-slider';
    const lab = document.createElement('span');
    lab.className = 'dock-label';
    const slider = document.createElement('input');
    slider.type = 'range'; slider.min = '-10'; slider.max = '10'; slider.step = '1';
    slider.value = String(Math.round(scene.dialS * 10));
    slider.setAttribute('aria-label', 'Nudge your watch');
    const syncLab = () => { const full = `Watch nudge: ${scene.dialS.toFixed(1)} s${scene.fixed ? ': they meet!' : ''}`; lab.textContent = scene.fixed ? 'They meet!' : ((isPhone() || landShort()) ? 'Slide the watch until they meet' : full); slider.setAttribute('aria-valuetext', full); wrap.classList.toggle('met', !!scene.fixed); };
    slider.addEventListener('input', () => {
      const wasFixed = scene.fixed;
      scene.dialS = Number(slider.value) / 10;
      const puz = puzzleFor('clock');
      const corrected = puz.measuredRanges.slice(0, 3).map((r) => r - SIGNAL_KM_S * scene.dialS);
      scene.fixed = solveFix(puz.sats.slice(0, 3), corrected).residual < 0.5;
      if (scene.fixTimer) { clearTimeout(scene.fixTimer); scene.fixTimer = null; }
      if (scene.fixed && !wasFixed) scene.fixHoldUntil = performance.now() + 1100;
      if (!scene.fixed) scene.fixHoldUntil = 0;
      syncLab(); draw(); markActed();
    });
    syncLab();
    wrap.append(lab, slider);
    dock.appendChild(wrap);
  } else if (id === 'fourth') {
    dock.appendChild(dockButton('Add the fourth beep', () => { scene.fourthAdded = true; }, { pressed: scene.fourthAdded }));
  } else if (id === 'transferMap') {
    dock.appendChild(dockButton('Look at the beeps', () => { scene.looked = true; }, { pressed: scene.looked }));
  }
  finishDock(dock);
}

/* ---------- journey rendering ---------- */
const answerEls = [];

/* keep the newest content fully visible above the journey controls */
let lastRenderedStep = -1;
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => { scrollGuide(zoneState(STEPS[journey.step])); });
}
let guideSettling = false;
function scrollGuide(zone) {
  scrollGuideNow(zone);
  if (guideSettling || !isPhone()) return;
  guideSettling = true;
  /* layout (dock, hint, fonts) can settle a frame later: re-anchor once so nothing is left cut at the top */
  requestAnimationFrame(() => requestAnimationFrame(() => { guideSettling = false; scrollGuideNow(zone, true); }));
}
function scrollGuideNow(zone, again) {
  const gc = $('guide-content');
  if (!gc) return;
  let sp = $('guide-spacer');
  if (!sp) { sp = document.createElement('div'); sp.id = 'guide-spacer'; sp.setAttribute('aria-hidden', 'true'); gc.appendChild(sp); }
  sp.style.height = '0px';
  gc.style.maxHeight = '';
  { /* once answered, drop the instruction paragraph only if the answered state would not fit the free height, so nothing needs folding */
    const cp = $('step-copy'); gc.classList.remove('tight', 'tighter'); if (cp) cp.style.display = '';
    gc.classList.remove('alone'); if ($('feedback').textContent && (matchMedia('(max-width: 760px) and (orientation: portrait)').matches || matchMedia('(orientation: landscape) and (max-height: 450px)').matches)) { if (cp) cp.style.display = 'none'; gc.classList.add('alone'); }
    if (cp && !isPhone() && $('feedback').textContent && !matchMedia('(orientation: landscape) and (max-height: 450px)').matches && !matchMedia('(max-width: 760px) and (orientation: portrait)').matches && gc.scrollHeight > gc.clientHeight + 2) { cp.style.display = 'none'; if (gc.scrollHeight > gc.clientHeight + 2) { gc.classList.add('tight'); if (gc.scrollHeight > gc.clientHeight + 2) gc.classList.add('tighter'); } }
  }
  const fresh = again ? false : journey.step !== lastRenderedStep;
  if (!again) lastRenderedStep = journey.step;
  let anchor = null;
  const portH = gc.clientHeight;
  if (!fresh) {
    /* anchor on a whole element so nothing is cut at the top edge: the picked receipt (then its feedback below),
       or the question block (title if title + answers fit the port, else the question copy) */
    const gtop = (e) => e.getBoundingClientRect().top - gc.getBoundingClientRect().top + gc.scrollTop;
    const picked = gc.querySelector('#answers button.picked');
    if (!isPhone()) {
      if ($('feedback').textContent) { const fbB = $('feedback').getBoundingClientRect().bottom; anchor = picked && (fbB - picked.getBoundingClientRect().top <= portH - 6) ? picked : $('feedback'); }
      else if (zone && zone.active === 'question') anchor = $('answers');
    } else if ($('feedback').textContent) {
      const fbB = $('feedback').getBoundingClientRect().bottom;
      anchor = picked && (fbB - picked.getBoundingClientRect().top <= portH - 6) ? picked : $('feedback');
    }
    else if (zone && zone.active === 'question') {
      const h = $('step-title'), c = $('step-copy'), a = $('answers');
      const span = a.getBoundingClientRect().bottom - h.getBoundingClientRect().top;
      anchor = span <= portH ? h : (c || a);
    }
    void gtop;
  }
  if (anchor && gc.scrollHeight > portH + 2 && !matchMedia('(orientation: landscape) and (max-height: 450px)').matches) {
    const top = anchor.getBoundingClientRect().top - gc.getBoundingClientRect().top + gc.scrollTop;
    const below = gc.scrollHeight - top;
    sp.style.height = matchMedia('(max-width: 760px) and (orientation: portrait)').matches ? '0px' : `${Math.max(0, portH - below - (isPhone() ? 0 : 8))}px`;
    let foldTop = top;
    if (!isPhone() && !matchMedia('(max-width: 760px) and (orientation: portrait)').matches) {
      /* fold only as far as the content needs: smallest whole-element top that brings the end into view, never past the anchor */
      const needTop = gc.scrollHeight - sp.offsetHeight - portH;
      const gb = gc.getBoundingClientRect();
      const tops = [...gc.querySelectorAll('h1, p, button, summary, .zone-label, details, #feedback p')]
        .filter((e) => e.getBoundingClientRect().height > 0 && e.id !== 'guide-spacer')
        .map((e) => e.getBoundingClientRect().top - gb.top + gc.scrollTop)
        .filter((t) => t >= needTop - 0.5 && t <= top + 0.5).sort((x, y) => x - y);
      if (tops.length) foldTop = tops[0];
      sp.style.height = `${Math.max(0, portH - (gc.scrollHeight - sp.offsetHeight - foldTop) - 8)}px`;
    }
    gc.scrollTop = foldTop;
  } else {
    gc.scrollTop = 0;
  }
  // snap the port's bottom edge down into the largest inter-element gap that fits
  const gr = gc.getBoundingClientRect();
  const kids = [...gc.querySelectorAll('h1, p, button, summary, .zone-label, details, #feedback p')]
    .filter((e) => e.getBoundingClientRect().height > 0 && e.id !== 'guide-spacer')
    .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
  let snap = null;
  for (let i = 0; i < kids.length; i++) {
    const bottom = kids[i].getBoundingClientRect().bottom + 3;
    const nextTop = i + 1 < kids.length ? kids[i + 1].getBoundingClientRect().top : Infinity;
    if (bottom > nextTop - 1) continue; // no real gap here
    if (bottom <= gr.top + 60) continue; // keep a usable viewport
    if (bottom <= gr.bottom - 1.5) snap = bottom; else break;
  }
  if (snap !== null && gr.bottom - snap > 1.5 && isPhone()) {
    gc.style.maxHeight = `${Math.floor(gc.clientHeight - (gr.bottom - snap))}px`;
  }
  if (anchor && gc.scrollHeight > gc.clientHeight + 2 && !matchMedia('(orientation: landscape) and (max-height: 450px)').matches) {
    const t2 = anchor.getBoundingClientRect().top - gc.getBoundingClientRect().top + gc.scrollTop;
    gc.scrollTop = t2; // re-pin after the snap resized the port, so the anchor is never cut at the top
  }
  { const pk = gc.querySelector('#answers button.picked'); if (pk && !matchMedia('(orientation: landscape) and (max-height: 450px)').matches) { const r = pk.getBoundingClientRect(), g = gc.getBoundingClientRect(); if (r.top < g.top - 1 && r.bottom > g.top + 1) gc.scrollTop += Math.ceil(r.bottom - g.top) + 1; } } // never leave a chip half cut at the top edge
  updateScrollCues();
}
function updateScrollCues() {
  const gc = $('guide-content');
  if (!gc) return;
  gc.classList.toggle('has-above', gc.scrollTop > 2);
  // fade only when REAL copy is hidden below the port: scrollHeight includes
  // bottom padding, so it exceeds clientHeight even when every line is visible
  // and the fade lay over the last copy line at all sizes (gate Nov 21)
  const gr = gc.getBoundingClientRect();
  const cs = getComputedStyle(gc);
  const insetB = (parseFloat(cs.paddingBottom) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
  const kids = [...gc.querySelectorAll('h1, p, button, summary, .zone-label, details, #feedback p')]
    .filter((e) => e.getBoundingClientRect().height > 0 && e.id !== 'guide-spacer');
  const lastBottom = kids.length ? Math.max(...kids.map((e) => e.getBoundingClientRect().bottom)) : gr.top;
  gc.classList.toggle('has-below', lastBottom > gr.bottom - insetB + 2);
}
if (!$('guide-content').__cueWired) {
  $('guide-content').__cueWired = true;
  $('guide-content').addEventListener('scroll', () => updateScrollCues(), { passive: true });
}
function renderGuide() {
  const st = STEPS[journey.step];
  const zone = zoneState(st);
  const ws = $('workshop');
  ws.dataset.zone = zone.active;
  ws.classList.toggle('covering', st.id === 'cover');
  ws.dataset.last = String(journey.step === STEP_COUNT - 1);
  const cr = $('credit'); if (cr) cr.hidden = journey.step !== STEP_COUNT - 1;
  const hint = $('zone-hint');
  if (hint) hint.textContent = zone.nextEnabled ? '' : (zone.why || '');
  $('step-title').textContent = st.title;
  const isTransfer = !!st.transfer;
  $('step-copy').textContent = isTransfer
    ? (matchMedia('(orientation: landscape) and (max-height: 450px)').matches ? 'Look at the rings, then answer.' : 'A new park, a new turtle. Look at the three rings first, then answer.')
    : (zone.active === 'question' && matchMedia('(max-width: 760px) and (max-height: 650px)').matches
        ? (st.phoneCopy || st.copy).split(/(?<=[.!?])\s+/).filter((t) => !/^Tap /.test(t)).join(' ') /* the tap is already done in the scene zone */
        : st.copy);
  const box = $('answers');
  box.innerHTML = '';
  answerEls.length = 0;
  const q = isTransfer ? transfer : st.question ? questions[st.question] : null;
  box.classList.toggle('locked', zone.active === 'scene');
  if (q) {
    if (zone.active === 'question' && !isTransfer) {
      const stem = document.createElement('p');
      stem.className = 'q-stem';
      stem.textContent = st.title;
      box.appendChild(stem);
    }
    if (zone.active === 'scene') {
      const lab = document.createElement('p');
      lab.className = 'zone-label';
      lab.textContent = 'First: use the map ↑';
      box.appendChild(lab);
    }
    q.choices.forEach((c, i) => {
      const b = document.createElement('button');
      b.textContent = c;
      if (zone.active === 'scene') { b.classList.add('away'); b.inert = true; b.tabIndex = -1; }
      const chosen = isTransfer ? journey.transferChoice : journey.answers[st.question];
      if (chosen === i) { b.setAttribute('aria-pressed', 'true'); b.classList.add('picked'); }
      if ((isTransfer ? journey.transferFeedback : journey.feedbackFor === st.question) && i === q.answer) b.classList.add('correct');
      b.addEventListener('click', () => {
        journey = reduceJourney(journey, isTransfer ? { type: 'answerTransfer', choice: i } : { type: 'answer', question: st.question, choice: i });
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
  {
    const fbEl = $('feedback');
    fbEl.innerHTML = '';
    if (fb) {
      const parts = fb.split(/\n\n+/).flatMap((part) => part.split(/(?<=[.!?])\s+(?=[A-Z"'(])/));
      for (const s of parts) {
        const p = document.createElement('p');
        p.textContent = s.trim();
        fbEl.appendChild(p);
      }
    }
  }
  const prog = $('progress');
  prog.innerHTML = '';
  for (let i = 0; i < STEP_COUNT; i++) {
    const d = document.createElement('i');
    if (i === journey.step) d.className = 'active';
    prog.appendChild(d);
  }
  { const bk = $('back'); const gone = journey.step === 0; bk.classList.toggle('away', gone); bk.inert = gone; }
  const next = $('next');
  next.classList.toggle('away', !zone.nextEnabled);
  next.inert = !zone.nextEnabled;
  if (!zone.nextEnabled) next.textContent = 'Next';
  else if (journey.step === 0) next.innerHTML = 'Start learning <span aria-hidden="true">→</span>';
  else if (journey.step === STEP_COUNT - 1) next.innerHTML = 'Begin again <span aria-hidden="true">↺</span>';
  else next.innerHTML = 'Next <span aria-hidden="true">→</span>';
  $('answers').classList.toggle('has-fb', !!fb);
  const shortLand = matchMedia('(orientation: landscape) and (max-height: 450px)').matches;
  if (fb && !shortLand) $('feedback').scrollIntoView({ block: 'nearest' });
  else $('guide-content').scrollTop = 0; // a fresh step always starts at its top
  $('step-title').focus({ preventScroll: true });
  { const sr = sceneCanvas.parentElement.getBoundingClientRect(); if (Math.abs(sr.width - SW) > 1 || Math.abs(sr.height - SH) > 1) fit(); }
  buildDock();
  draw(); // re-measure with this step's dock so the caption stays clear of it
  positionCue(zone);

  scrollGuide(zone);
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
    scene = makeScene(st.scene);
    scene.stepKey = journey.step;
  }
  draw();
}

/* ---------- interaction cues: idle nudge + wrong-tap ---------- */
let lastAct = performance.now(), lastNudge = 0;
function cueTargetEl() {
  const z = zoneState(STEPS[journey.step]);
  if (z.active === 'scene') return $('scene-dock');
  if (z.active === 'question') return $('answers');
  return null;
}
function chipFlash(el) {
  if (!el) return;
  el.classList.remove('chip-flash'); void el.offsetWidth; el.classList.add('chip-flash');
  setTimeout(() => el.classList.remove('chip-flash'), 900);
}
addEventListener('pointerdown', () => { lastAct = performance.now(); }, true);
$('model-stage').addEventListener('pointerdown', (e) => {
  const z = zoneState(STEPS[journey.step]);
  if (z.active === 'scene' && !e.target.closest('#scene-dock')) chipFlash($('scene-dock'));
});
$('answers').addEventListener('pointerdown', () => {
  const z = zoneState(STEPS[journey.step]);
  if (z.active === 'scene') chipFlash($('scene-dock'));
});
$('scene-dock').addEventListener('pointerdown', () => {
  const z = zoneState(STEPS[journey.step]);
  if (z.active === 'question') chipFlash($('answers'));
});
setInterval(() => {
  const now = performance.now();
  const el = cueTargetEl();
  if (el && now - lastAct > 6500 && now - lastNudge > 8000) {
    lastNudge = now;
    if (!reducedMotion) { el.classList.remove('cue-pulse'); void el.offsetWidth; el.classList.add('cue-pulse'); }
    chipFlash(el);
  }
}, 1000);

/* ---------- chrome ---------- */
$('next').addEventListener('click', () => {
  if (journey.step === STEP_COUNT - 1) go('reset');
  else go(journey.step === 0 ? 'start' : 'next');
});
$('back').addEventListener('click', () => go('back'));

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
    nextDisabled: $('next').classList.contains('away'),
    nextText: $('next').textContent,
    cue: $('cue').hidden ? null : z.active,
    answersLocked: $('answers').classList.contains('locked'),
    dockLocked: $('scene-dock').classList.contains('locked'),
    transferChoice: journey.transferChoice,
    feedback: $('feedback').textContent,
    sceneT: scene ? scene.t : null,
    arrived: scene ? !!scene.arrived : null,
    ringShown: scene ? !!scene.ringShown : null,
    measured: scene ? !!scene.measured : null,
    fourthAdded: scene ? !!scene.fourthAdded : null,
    looked: scene ? !!scene.looked : null,
    dialS: scene && scene.dialS !== undefined ? scene.dialS : null,
    fixed: scene ? !!scene.fixed : null,
    rangeLabel: scene && scene.rangeLabel ? scene.rangeLabel : null,
    rangeRect: scene && scene.rangeRect ? scene.rangeRect : null,
    markRects: scene && scene.markRects ? scene.markRects : null,
    frameRect: scene && scene.frameRect ? scene.frameRect : null,
    fourthResidual: scene && scene.fourthResidual !== undefined ? scene.fourthResidual : null,
    fourthOffsetS: scene && scene.fourthFix ? scene.fourthFix.offsetS : null,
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

/* test hooks */
window.__scd = { ev: journeyEvidence };
{
  const pStep = parseInt(new URLSearchParams(location.search).get('step') || '0', 10);
  if (pStep > 0 && pStep < STEP_COUNT) {
    journey = { ...createJourney(), step: pStep };
    enterScene(); renderGuide();
  }
}

/* Minimal chrome: the title alone heads the page. The theme follows the device, live. */
{
  /* light by default; only a saved choice turns dark on */
  let t = '';
  try { t = localStorage.getItem('theme') || ''; } catch (e) {}
  document.documentElement.dataset.theme = t; syncPalette(); try { draw(); } catch (e) {}
  const tb = $('theme');
  const paint = () => { const dark = document.documentElement.dataset.theme === 'dark'; tb.textContent = dark ? '☀' : '☾'; tb.setAttribute('aria-pressed', String(dark)); tb.setAttribute('aria-label', dark ? 'Use light theme' : 'Use dark theme'); };
  paint();
  tb.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? '' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
    syncPalette(); try { draw(); } catch (e) {}
    paint();
  });
}

/* Arrow keys step the journey from anywhere except inside dialogs and text fields. */
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.repeat || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || !['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
  const t = e.target;
  if (t && t !== document.body && t !== document.documentElement && t.closest && t.closest('button, a, input, select, textarea, dialog')) return;
  if (document.querySelector('dialog[open]')) return;
  if (e.key === 'ArrowRight' && journey.step === STEP_COUNT - 1) return; /* on the finale Next is the restart: ArrowRight never restarts */
  const b = $(e.key === 'ArrowRight' ? 'next' : 'back');
  if (b && !b.inert && !b.classList.contains('away') && b.getClientRects().length) { e.preventDefault(); b.click(); }
});
