// The Black-Hole Observatory - main app. Charcoal-and-ink scenes driven only
// by model.js. One active zone at a time; calm main view; learner-started
// motion; the honest unknowns stay visible.
import {
  LIGHT_SPEED, pullAt, orbitPeriod, escapeSpeed, horizonRadius,
  genSystem, genEvidence,
} from './model.js';
import {
  questions, transfer, teachback, STEP_COUNT, createJourney, reduceJourney,
} from './learning.js';

const $ = (id) => document.getElementById(id);
const sceneCanvas = $('scene');
let sctx = sceneCanvas.getContext('2d');
const realCtx = sctx;
const ghostCanvas = document.createElement('canvas');
const ghostCtx = ghostCanvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- steps ---------- */
const SYS = genSystem(7);        // swap/orbit system: star + same-mass black hole
const EVID = genEvidence(21);    // the invisible partner's loop
const M_PULL_SMALL = 1000, M_PULL_BIG = 4000, PULL_R = 20; // same-distance comparison
const M_SQ = 5000;               // squeeze/horizon mass

const STEPS = [
  { id: 'cover', title: 'How do we know a black hole is there?',
    copy: 'A ball thrown up falls back down, because mass pulls on it. Mass is how much stuff a thing holds, and here it is counted in lumps.\n\nThen you get to play with that pull.',
    scene: 'cover' },
  { id: 'pull', title: 'What is pulling on you right now?',
    phoneCopy: 'Mass is how much stuff something holds. Two lumps, one small and one big, sit under two balls, 20 steps up.',
    copy: 'Mass is how much stuff something holds. Two lumps, one small and one big, sit under two balls at the same height, 20 steps up.',
    more: 'Everything with mass pulls on everything else. At the same distance, more mass pulls harder. The pull is the mass divided by the distance times itself.',
    question: 'pull', scene: 'pull' },
  { id: 'swap', title: 'Does squeezing mass change its pull?',
    copy: 'In place of the star: a black hole.', /* review v12: neutral pre-pick */
    more: 'From far away, the pull of a black hole is the pull of any object with the same mass. Black holes do not suck things in. The pull depends only on the mass and the distance.',
    question: 'swap', scene: 'swap' },
  { id: 'squeeze', title: 'What changes when you squeeze the same mass smaller?',
    phoneCopy: 'Escape speed is how fast you must go to leave for good. Light moves 100 steps per tick.',
    copy: 'Escape speed is how fast you must travel to leave a lump and never fall back. Speeds here count steps per tick, and light moves 100 steps per tick. The lump can squeeze while its mass stays the same.',
    more: 'A star\'s surface stops you before you feel all of its mass. Squeeze the same mass small and you can get much closer to all of it, where the pull is much stronger.',
    question: 'squeeze', scene: 'squeeze' },
  { id: 'horizon', title: 'Can the needed speed reach the speed of light?',
    copy: 'The lump is squeezed small. Light moves 100 steps per tick.',
    more: 'Nothing moves faster than light, so inside that closeness nothing can get out, not even light. The boundary is called the event horizon. It is not a surface or a wall, and there is nothing to touch. The drawing is a simple diagram, and what lies inside is not known.',
    question: 'horizon', scene: 'horizon' },
  { id: 'orbit', title: 'Does everything near a black hole fall in?',
    copy: 'A loop around a mass is called an orbit.',
    more: 'Far away, the escape speed needed is small, nowhere near light speed. Not everything near a black hole falls in. Distant things orbit quietly, year after year, as they did around the star.',
    question: 'orbit', scene: 'orbit' },
  { id: 'evidence', title: 'If nothing comes out, how do we know they are there?',
    copy: 'Black holes give off no light. A star loops around an empty spot.',
    more: 'Astronomers find black holes by their effects: stars looping around empty spots, gas glowing as it swirls close, and light from behind being bent. At the center of our galaxy, stars loop around something about four million times the mass of the Sun that does not shine. That work won the 2020 Nobel Prize.',
    question: 'evidence', scene: 'evidence' },
  { id: 'transfer', title: 'A fresh sky: what will you look for?', scene: 'transferScene', transfer: true },
];

/* ---------- one active zone at a time ---------- */
function stepNeeds(st) {
  if (st.id === 'cover') return null;
  const action = { pull: 'drop', swap: 'swap', squeeze: 'squeeze', horizon: 'show', orbit: 'watch', evidence: 'weigh', transfer: 'look' }[st.id];
  return { action, question: st.transfer ? 'transfer' : st.question || null };
}
const WHY_ACT = { /* no instruction text: the active control and its pulse cue carry it */
  drop: '', swap: '', squeeze: '', show: '', watch: '', weigh: '', look: '',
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
  if (!questionDone(st)) return { active: 'question', nextEnabled: false, why: '' }; /* no hint text at any size: the chip pulse carries it */
  return { active: 'done', nextEnabled: true };
}
function markActed() {
  const st = STEPS[journey.step];
  const n = stepNeeds(st);
  if (!n || journey.acted[st.id] || !scene) return;
  let ok = false;
  if (n.action === 'drop') ok = !!scene.landed;
  else if (n.action === 'swap') ok = !!scene.swapped;
  else if (n.action === 'squeeze') ok = scene.level >= SQUEEZE_LEVELS.length - 1;
  else if (n.action === 'show') ok = !!scene.shown;
  else if (n.action === 'watch') ok = !!scene.looped;
  else if (n.action === 'weigh') ok = !!scene.weighed;
  else if (n.action === 'look') ok = !!scene.looked;
  if (ok) {
    journey = reduceJourney(journey, { type: 'acted', step: st.id });
    renderGuide();
  }
}

/* ---------- scene state ---------- */
let journey = createJourney();
let scene = null;
const SQUEEZE_LEVELS = [1, 0.55, 0.28, 1 / 8]; // fraction of the star's radius
function makeScene(id) {
  const base = { id, playing: false, t: 0 };
  if (id === 'cover') return { ...base };
  if (id === 'pull') return { ...base, dropped: false, landed: false };
  if (id === 'swap') return { ...base, swapped: false, angle: 0.8, loopT: null };
  if (id === 'squeeze') return { ...base, level: 0 };
  if (id === 'horizon') return { ...base, shown: false };
  if (id === 'orbit') return { ...base, angle: 0.8, loopT: null, looped: false };
  if (id === 'evidence') return { ...base, weighed: false };
  if (id === 'transferScene') return { ...base, looked: false, angle: 2.1 };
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
const px = (n) => Math.max(n, 14); // 14px floor at every width (review r3: floors are effective rendered px, desktop too)
const isPhone = () => matchMedia('(max-width: 760px)').matches;
const landShort = () => matchMedia('(orientation: landscape) and (max-height: 450px)').matches;
let textOn = false; // art carries no text: only the one message line is drawn, above the art
function inkText(ctx, str, x, y, size = 14, color) {
  if (!textOn) return;
  size = px(size);
  ctx.save();
  ctx.font = `600 ${size}px ${UI_FONT}`;
  ctx.fillStyle = color || palette.ink;
  ctx.fillText(str, x, y);
  ctx.restore();
}

/* test hook: ?narrow swaps the UI font for a condensed face, so the layout can be
   verified under a second, narrower font metric - positions must hold either way */
const UI_FONT = new URLSearchParams(location.search).has('narrow') ? "'DejaVu Sans Condensed', 'Liberation Sans Narrow', sans-serif" : "system-ui, sans-serif";
/* layout marks: bounding boxes of drawn text/art, for the no-overlap review */
const layoutMarks = {};
function markReset() { for (const key in layoutMarks) delete layoutMarks[key]; }
function noteRect(name, x0, y0, x1, y1) {
  const cur = layoutMarks[name];
  layoutMarks[name] = cur
    ? { kind: 'rect', x0: Math.min(cur.x0, x0), y0: Math.min(cur.y0, y0), x1: Math.max(cur.x1, x1), y1: Math.max(cur.y1, y1) }
    : { kind: 'rect', x0, y0, x1, y1 };
}
/* shrink a caption until it fits inside the canvas (never clip at the edge) */
function fitCaption(name, str, x, y, size, maxBottom) {
  if (name !== 'message') return;
  const sm = $('stage-msg');
  if (landShort()) { if (sm && sm.textContent !== str) sm.textContent = str; return; }
  if (sm && sm.textContent) sm.textContent = '';
  y = 19; textOn = true;
  try { fitCaptionDraw(name, str, x, y, size, maxBottom); } finally { textOn = false; }
}
function fitCaptionDraw(name, str, x, y, size, maxBottom) {
  let s = px(size);
  sctx.save();
  while (s > px(10)) {
    sctx.font = `600 ${s}px ${UI_FONT}`;
    if (x + sctx.measureText(str).width <= SW - 8) break;
    s -= 1;
  }
  sctx.font = `600 ${s}px ${UI_FONT}`;
  if (x + sctx.measureText(str).width <= SW - 8) {
    sctx.restore();
    if (maxBottom && y + s * 0.3 > maxBottom) y -= (y + s * 0.3 - maxBottom);
    inkText(sctx, str, x, y, s);
    noteText(name, str, x, y, s);
    return;
  }
  // wrap to two lines at a word boundary rather than truncating
  const words = str.split(' ');
  let best = 0, bestW = 0;
  for (let i = 1; i < words.length; i++) {
    const w = sctx.measureText(words.slice(0, i).join(' ')).width;
    if (x + w <= SW - 8 && w >= bestW) { best = i; bestW = w; }
  }
  const line1 = best ? words.slice(0, best).join(' ') : str;
  let line2 = best ? words.slice(best).join(' ') : '';
  while (line2.length > 4 && x + sctx.measureText(line2).width > SW - 8) {
    line2 = line2.slice(0, -5).trimEnd() + '…';
  }
  sctx.restore();
  if (maxBottom) {
    const lastBase = y + (line2 ? s + 3 : 0);
    if (lastBase + s * 0.3 > maxBottom) y -= (lastBase + s * 0.3 - maxBottom);
  }
  inkText(sctx, line1, x, y, s);
  noteText(name, line1, x, y, s);
  if (line2) { inkText(sctx, line2, x, y + s + 3, s); noteText(name + '2', line2, x, y + s + 3, s); }
}
/* mirror of fitCaption's fit/wrap logic: bottom y of the drawn block, without drawing */
function measureBottom(str, x, y, size) {
  let s = px(size);
  sctx.save();
  while (s > px(10)) {
    sctx.font = `600 ${s}px ${UI_FONT}`;
    if (x + sctx.measureText(str).width <= SW - 8) break;
    s -= 1;
  }
  sctx.font = `600 ${s}px ${UI_FONT}`;
  const one = x + sctx.measureText(str).width <= SW - 8;
  sctx.restore();
  return (one ? y : y + s + 3) + s * 0.3;
}
function noteText(name, str, x, y, size, align = 'left') {
  size = px(size);
  sctx.save();
  sctx.font = `600 ${size}px ${UI_FONT}`;
  const w = sctx.measureText(str).width;
  sctx.restore();
  const x0 = align === 'center' ? x - w / 2 : x;
  noteRect(name, x0, y - size, x0 + w, y + size * 0.3);
  if (layoutMarks[name]) layoutMarks[name].kind = 'text';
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


/* ---------- choice cards: pictures, not sentences (Dec 5 rule) ---------- */
function drawChoiceArt(canvas, key) {
  const ctx = canvas.getContext('2d');
  const W = 150, H = 100;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const cs = getComputedStyle(document.documentElement);
  const C = { ink: palette.ink, paper: palette.paper, coral: palette.coral, sky: palette.sky, clay: cs.getPropertyValue('--clay').trim() || '#ffdbac' };
  const seed0 = 900 + (key || '').length * 31;
  ctx.lineCap = 'round';
  const lump = (x, y, r, color) => { ctx.save(); ctx.fillStyle = color || C.clay; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; inkCircle(ctx, x, y, r, seed0 + x + y, 0.6); ctx.fill(); inkCircle(ctx, x, y, r, seed0 + x + y, 0.6); ctx.restore(); };
  const ball = (x, y) => { ctx.save(); ctx.fillStyle = C.coral; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); };
  const bh = (x, y, r) => { ctx.save(); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.strokeStyle = C.coral; ctx.lineWidth = 1.4; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(x, y, r + 5, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); };
  const star = (x, y, r) => { ctx.save(); ctx.fillStyle = C.sky; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); };
  const arrow = (x0, y0, x1, y1, color) => {
    ctx.save(); ctx.strokeStyle = color || C.coral; ctx.lineWidth = 1.8;
    inkLine(ctx, x0, y0, x1, y1, seed0 + x0 + y0, 0.3);
    const a = Math.atan2(y1 - y0, x1 - x0);
    inkLine(ctx, x1 - 6 * Math.cos(a - 0.5), y1 - 6 * Math.sin(a - 0.5), x1, y1, seed0 + x0, 0.2);
    inkLine(ctx, x1 - 6 * Math.cos(a + 0.5), y1 - 6 * Math.sin(a + 0.5), x1, y1, seed0 + y0, 0.2);
    ctx.restore();
  };
  const orbit = (x, y, rx, ry, dash) => { ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.2; if (dash) ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); };
  const ground = (y) => { ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.4; inkLine(ctx, 18, y, 132, y, seed0 + 11, 0.5); ctx.restore(); };
  const light = (x, y, dx) => { ctx.save(); ctx.strokeStyle = C.sky; ctx.lineWidth = 1.6; for (let i = 0; i < 3; i++) inkLine(ctx, x, y - 8 + i * 8, x + dx, y - 8 + i * 8, seed0 + i, 0.2); ctx.restore(); };
  switch (key) {
    case 'bigpull': lump(40, 30, 16); lump(110, 30, 7); ground(88); ball(40, 60); ball(110, 60); arrow(40, 66, 40, 84); arrow(110, 66, 110, 84, C.ink); break;
    case 'smallpull': lump(40, 30, 7); lump(110, 30, 16); ground(88); ball(40, 60); ball(110, 60); arrow(40, 66, 40, 84, C.ink); arrow(110, 66, 110, 84); break;
    case 'samepull': lump(40, 30, 11); lump(110, 30, 11); ground(88); ball(40, 60); ball(110, 60); arrow(40, 66, 40, 84); arrow(110, 66, 110, 84); break;
    case 'samepath': star(30, 50, 9); orbit(75, 50, 40, 26); ball(75, 24); bh(120, 50, 6); break;
    case 'suckedin': bh(75, 50, 8); orbit(75, 50, 44, 28, true); ball(100, 44); arrow(100, 44, 82, 50); break;
    case 'flewaway': bh(40, 50, 7); orbit(40, 50, 22, 16, true); ball(70, 40); arrow(76, 38, 128, 18); break;
    case 'closer': lump(40, 50, 26); ball(90, 50); arrow(84, 50, 70, 50, C.ink); lump(125, 50, 5, C.ink); break;
    case 'heavier': ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6; inkLine(ctx, 30, 70, 120, 56, seed0 + 4, 0.3); inkLine(ctx, 75, 63, 75, 84, seed0 + 5, 0.3); ctx.restore(); lump(40, 56, 9); lump(108, 44, 9); break;
    case 'timefast': ctx.save(); ctx.fillStyle = C.paper; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6; inkCircle(ctx, 75, 50, 24, seed0 + 6, 0.5); ctx.fill(); inkCircle(ctx, 75, 50, 24, seed0 + 6, 0.5); inkLine(ctx, 75, 50, 75, 32, seed0 + 7, 0.2); inkLine(ctx, 75, 50, 88, 56, seed0 + 8, 0.2); ctx.restore(); break;
    case 'noescape': bh(75, 50, 14); light(70, 50, 0); arrow(92, 50, 108, 50, C.sky); arrow(58, 38, 44, 30, C.sky); break;
    case 'wall': bh(60, 50, 11); ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; inkLine(ctx, 100, 18, 100, 82, seed0 + 9, 0.4); ctx.restore(); ball(85, 50); break;
    case 'surface': ctx.save(); ctx.fillStyle = C.clay; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(75, 100, 40, Math.PI, 0); ctx.fill(); ctx.stroke(); ctx.restore(); ball(75, 54); arrow(75, 40, 75, 54, C.ink); break;
    case 'circling': bh(75, 50, 8); orbit(75, 50, 50, 32); ball(125, 50); ball(25, 50); break;
    case 'spiral': bh(75, 50, 7); ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.3; ctx.beginPath(); for (let t = 0; t < 12; t += 0.2) { const r = 46 - t * 3.2; const x = 75 + Math.cos(t) * r, y = 50 + Math.sin(t) * r * 0.65; t ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.restore(); ball(121, 50); break;
    case 'grabbed': bh(60, 50, 9); ball(120, 36); arrow(116, 38, 74, 49); break;
    case 'loopweighs': star(95, 28, 6); orbit(75, 50, 32, 20, true); ctx.save(); ctx.strokeStyle = C.coral; ctx.lineWidth = 1.6; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.arc(75, 50, 6, 0, 7); ctx.stroke(); ctx.restore(); break;
    case 'glowing': bh(75, 50, 9); ctx.save(); ctx.strokeStyle = C.sky; ctx.lineWidth = 1.5; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; inkLine(ctx, 75 + Math.cos(a) * 20, 50 + Math.sin(a) * 20, 75 + Math.cos(a) * 32, 50 + Math.sin(a) * 32, seed0 + i, 0.2); } ctx.restore(); break;
    case 'guess': ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.4; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(75, 50, 22, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = C.ink; ctx.font = '700 28px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 75, 52); ctx.restore(); break;
    case 'keepcircling': star(75, 50, 8); orbit(75, 50, 48, 30); ball(123, 50); break;
    case 'suckedstraight': bh(75, 50, 8); ball(125, 30); arrow(120, 33, 86, 48); break;
    case 'driftsaway': bh(40, 50, 8); ball(70, 50); arrow(76, 50, 130, 50); break;
    default: bh(75, 50, 10);
  }
}

/* ---------- canvas sizing ---------- */
let SW = 1, SH = 1, CW = 1;
/* landscape-first: hero subjects grow with the free area (the band terms still stop any overlap) */
const GROW = () => (matchMedia('(min-aspect-ratio: 1/1) and (min-width: 561px)').matches ? 1.45 : 1);
/* landscape-first: the guide floats over the right of a full-bleed scene; the scene lays itself out in the free part */
const landInset = () => { if (!matchMedia('(min-aspect-ratio: 1/1) and (min-width: 561px)').matches) return 0; const g = document.getElementById('guide'); return g ? Math.max(0, innerWidth - g.getBoundingClientRect().left + 8) + (innerHeight <= 450 ? 54 : 0) : 0; };
function fit() {
  const r = sceneCanvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  SW = r.width - landInset(); SH = r.height; CW = r.width;
  sceneCanvas.width = Math.round(CW * dpr); sceneCanvas.height = Math.round(SH * dpr);
  sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}
addEventListener('resize', fit);
/* the stage can change height when the zone swaps (cards, feedback): refit so the scene is never stretched */
{ let lastW = 0, lastH = 0, raf = 0;
  new ResizeObserver(() => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const r = sceneCanvas.parentElement.getBoundingClientRect(); if (Math.abs(r.width - lastW) > 0.5 || Math.abs(r.height - lastH) > 0.5) { lastW = r.width; lastH = r.height; fit(); } }); }).observe(sceneCanvas.parentElement); }
// the dock can settle to a different height after a draw (hint rows, button reflow);
// redraw so art and layout marks always match the dock that is actually on screen
new ResizeObserver(() => { if (typeof scene !== 'undefined' && scene) draw(); }).observe($('scene-dock'));
// late font arrival changes measured text boxes - redraw once fonts settle
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (typeof scene !== 'undefined' && scene) draw(); });

/* stage geometry: content zone below the message line, above dock + caption */
const STAGE_TOP = 44;
const bandTop = (msg) => (landShort() ? 12 : Math.max(44, measureBottom(msg, 16, 19, 14) + 14));
function stageBox() {
  // reserve the dock's real height (it wraps to two rows on narrow screens)
  // plus a caption row and margins, so the caption can never meet the dock
  const ls = landShort();
  const dockH = $('scene-dock').offsetHeight || 0;
  const availH = SH - dockH - 8 - 10;
  window.__lastBox = { SH, dockH, availH, draws: (window.__lastBox ? window.__lastBox.draws + 1 : 1) };
  const top = ls ? 12 : STAGE_TOP;
  return { availH, cx: SW / 2, cy: top + (availH - top) / 2 };
}

/* ---------- scene drawing ---------- */
function drawStar(cx, cy, r, seed) {
  sctx.save();
  wash(sctx, cx, cy, r, palette.clay);
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.6;
  sctx.fillStyle = palette.paper;
  inkCircle(sctx, cx, cy, r, seed, 1.4);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    inkLine(sctx, cx + Math.cos(a) * (r + 4), cy + Math.sin(a) * (r + 4),
      cx + Math.cos(a) * (r + 12), cy + Math.sin(a) * (r + 12), seed + i * 13, 0.5);
  }
  sctx.restore();
}
function drawHole(cx, cy, rBoundary, seed) {
  // compact dark center, dashed boundary, thin accretion ring - schematic
  // the accretion ellipse never crosses the panel edge
  const rx = Math.max(0, Math.min(rBoundary * 1.85, cx - 20, SW - cx - 20));
  sctx.save();
  wash(sctx, cx, cy, rBoundary, palette.coral);
  if (rx > 4) {
    sctx.globalAlpha = 0.16; sctx.fillStyle = palette.coral;
    sctx.save(); sctx.translate(cx, cy); sctx.scale(1, 0.32);
    sctx.beginPath(); sctx.arc(0, 0, rx, 0, 7); sctx.fill();
    sctx.restore(); sctx.globalAlpha = 1;
  }
  // the hero: a large dark disc, rimmed in ink
  const rCore = Math.max(6, rBoundary * 0.66);
  sctx.fillStyle = palette.ink;
  sctx.beginPath(); sctx.arc(cx, cy, rCore, 0, 7); sctx.fill();
  sctx.strokeStyle = palette.paper; sctx.lineWidth = 1.2; sctx.globalAlpha = 0.5;
  inkCircle(sctx, cx, cy, rCore + 2.5, seed + 3, 0.5);
  sctx.globalAlpha = 1;
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 2; sctx.setLineDash([5, 6]);
  inkCircle(sctx, cx, cy, rBoundary, seed, 0.8);
  sctx.setLineDash([]);
  if (rx > 4) {
    sctx.strokeStyle = palette.coral; sctx.lineWidth = 2.2;
    sctx.save(); sctx.translate(cx, cy); sctx.scale(1, 0.32);
    sctx.beginPath(); sctx.arc(0, 0, rx * 0.92, 0, 7); sctx.stroke();
    sctx.restore();
    noteRect('holeGlow', cx - rx, cy - rx * 0.32 - 2, cx + rx, cy + rx * 0.32 + 2);
  }
  sctx.restore();
}
function drawBall(x, y) {
  sctx.save();
  wash(sctx, x, y, 12, palette.coral);
  sctx.fillStyle = palette.coral; sctx.strokeStyle = palette.ink; sctx.lineWidth = 2;
  sctx.beginPath(); sctx.arc(x, y, 12, 0, 7); sctx.fill(); sctx.stroke();
  sctx.globalAlpha = 0.5; sctx.fillStyle = palette.paper;
  sctx.beginPath(); sctx.arc(x - 4, y - 4, 3.5, 0, 7); sctx.fill();
  sctx.restore();
}
function drawPlanetOnRing(cx, cy, rOrbitPx, angle) {
  sctx.save();
  // two-pass ring: a wide soft wash under the ink line gives the orbit depth
  sctx.globalAlpha = 0.14; sctx.strokeStyle = palette.sky; sctx.lineWidth = 6;
  sctx.beginPath(); sctx.arc(cx, cy, rOrbitPx, 0, 7); sctx.stroke();
  sctx.globalAlpha = 1; sctx.lineWidth = 2.6;
  inkCircle(sctx, cx, cy, rOrbitPx, 55, 1.0);
  const px = cx + Math.cos(angle) * rOrbitPx, py = cy + Math.sin(angle) * rOrbitPx;
  sctx.save(); sctx.globalAlpha = 0.22; sctx.fillStyle = palette.sky;
  sctx.beginPath(); sctx.arc(px, py, 13, 0, 7); sctx.fill(); sctx.restore();
  if ((scene.ping ?? 1) < 1) {
    const pr = 12 + scene.ping * 22;
    sctx.save(); sctx.globalAlpha = (1 - scene.ping) * 0.45;
    sctx.strokeStyle = palette.ink; sctx.lineWidth = 2 * (1 - scene.ping) + 0.5;
    sctx.beginPath(); sctx.arc(px, py, pr, 0, 7); sctx.stroke(); sctx.restore();
  }
  wash(sctx, px, py, 8, palette.sky);
  sctx.fillStyle = palette.sky; sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.8;
  sctx.beginPath(); sctx.arc(px, py, 8, 0, 7); sctx.fill(); sctx.stroke();
  sctx.restore();
  noteRect('orbitRing', cx - rOrbitPx - 8, cy - rOrbitPx - 8, cx + rOrbitPx + 8, cy + rOrbitPx + 8);
}

function draw() {
  const st = STEPS[journey.step];
  sctx = realCtx;
  // phone question zone: the stage is a short strip, so show only the scene's one-line message
  // (the full-size drawing is laid out off-screen to keep the scene state and measurements)
  const shortQ = false && isPhone() && !!document.getElementById('workshop') && document.getElementById('workshop').dataset.zone === 'question';
  sctx.clearRect(0, 0, CW, SH);
  markReset();
  if (!scene) return;
  if (shortQ) {
    ghostCanvas.width = sceneCanvas.width; ghostCanvas.height = sceneCanvas.height;
    ghostCtx.setTransform(realCtx.getTransform());
    sctx = ghostCtx;
  }
  sceneCanvas.dataset.sceneId = scene.id;
  const box = stageBox();
  const id = scene.id;

  if (id === 'cover') {
    drawCover(box);
    markActed();
    return;
  }

  const { cx, cy } = box;
  const answered = st.question ? journey.answers[st.question] !== undefined : (st.transfer ? journey.transferChoice !== null : false);
  if (!landShort() && $('stage-msg') && $('stage-msg').textContent) $('stage-msg').textContent = '';
  let msg = '';
  let caption = '';

  if (id === 'pull') {
    msg = scene.landed
      ? 'The big lump\'s ball took 2 ticks. The small lump\'s took 4.'
      : 'The ruler counts steps. The clock counts ticks.';
    caption = 'pull = mass ÷ distance²';
    const smallX = SW * 0.28, bigX = SW * 0.72;
    // by construction: message band measured first, then lumps fill the remaining band
    const cramped = box.availH < 150;
    const bandT = bandTop(msg);
    const rBig = Math.max(11, Math.min(SW * 0.2 * GROW(), box.availH * 0.25 * GROW(), (box.availH - (cramped ? 26 : 34) - bandT) / 2)), rSmall = Math.max(8, rBig * 0.53);
    const groundY = box.availH - rBig - (cramped ? 26 : 34), topY = cramped ? bandT : STAGE_TOP + 26;
    drawLump(smallX, groundY, rSmall, 11);
    drawLump(bigX, groundY, rBig, 12);
    noteRect('lumpSmall', smallX - rSmall - 2, groundY - rSmall - 2, smallX + rSmall + 2, groundY + rSmall + 2);
    noteRect('lumpBig', bigX - rBig - 2, groundY - rBig - 2, bigX + rBig + 2, groundY + rBig + 2);
    const durBig = 1.6, durSmall = durBig * Math.sqrt(pullAt(M_PULL_BIG, PULL_R) / pullAt(M_PULL_SMALL, PULL_R));
    const fBig = scene.dropped ? Math.min(scene.t / durBig, 1) : 0;
    const fSmall = scene.dropped ? Math.min(scene.t / durSmall, 1) : 0;
    drawBall(smallX, topY + (groundY - rSmall - 13 - topY) * fSmall);
    drawBall(bigX, topY + (groundY - rBig - 13 - topY) * fBig);
    inkLine(sctx, smallX - 40, groundY + rSmall + 1, smallX + 40, groundY + rSmall + 1, 91, 0.7);
    inkLine(sctx, bigX - 48, groundY + rBig + 1, bigX + 48, groundY + rBig + 1, 92, 0.7);
    // a ruler and a clock earn the units the journey later counts in: steps and ticks
    drawRuler(26, topY, groundY + rBig, 20, 101);
    drawClock(SW - 34, Math.max(bandT + 24, topY + 2), 15, scene.landed ? 0.5 : (scene.dropped ? Math.min(scene.t / 3.2, 1) * 0.5 : 0), 102);
    noteRect('ruler', 14, topY - 4, 40, groundY + rBig + 4);
    noteRect('clock', SW - 52, Math.max(bandT + 24, topY + 2) - 18, SW - 16, Math.max(bandT + 24, topY + 2) + 18);
    if (scene.landed) {
      if ((scene.ping ?? 1) < 1) {
        const pr = 10 + scene.ping * 22;
        sctx.save(); sctx.globalAlpha = (1 - scene.ping) * 0.45;
        sctx.strokeStyle = palette.ink; sctx.lineWidth = 2 * (1 - scene.ping) + 0.5;
        sctx.beginPath(); sctx.arc(smallX, groundY - rSmall - 14, pr, 0, 7); sctx.stroke(); sctx.restore();
      }
      const ps = pullAt(M_PULL_SMALL, PULL_R).toFixed(1), pb = pullAt(M_PULL_BIG, PULL_R).toFixed(1);
      const labY = groundY + rBig + (cramped ? 13 : 16), labPx = cramped ? 12 : 13;
      inkText(sctx, `pull ${ps}`, smallX - 26, labY, labPx); noteText('pullSmall', `pull ${ps}`, smallX - 26, labY, labPx);
      inkText(sctx, `pull ${pb}`, bigX - 26, labY, labPx); noteText('pullBig', `pull ${pb}`, bigX - 26, labY, labPx);
    }
    noteRect('subject', bigX - rBig - 2, groundY - rBig - 2, bigX + rBig + 2, groundY + rBig + 2);
    noteRect('stageBand', 0, bandT, SW, box.availH - 2);
  } else if (id === 'swap' || id === 'transferScene' || id === 'orbit') {
    if (id === 'swap') {
      msg = scene.swapped
        ? (answered ? 'The middle has the same mass, so the path did not change.' : 'The star is now a black hole.')
        : 'The planet circles its star.';
      caption = 'same mass at the center, star or black hole';
    } else if (id === 'orbit') {
      msg = scene.looped
        ? (answered ? `One full loop: ${SYS.orbitTicks.toFixed(0)} ticks, the same as around the star.` : `One full loop: ${SYS.orbitTicks.toFixed(0)} ticks.`)
        : 'A planet circles.';
      const esc = SYS.hole.escape(SYS.orbitR).toFixed(1);
      caption = scene.looped ? `escape speed needed out here: ${esc}, nowhere near ${LIGHT_SPEED}` : '';
    } else {
      msg = scene.looked ? 'The star is a tiny dark spot now.' : 'A faraway planet circles a bright star.'; /* review v12: neutral pre-pick */
      caption = 'a fresh sky, a fresh question';
    }
    // band-fit: measure the message, then size and center the orbital system in what remains
    const bandT = bandTop(msg);
    let bandB = box.availH - 4;
    if (bandB - bandT < 96) { caption = ''; bandB = box.availH - 4; } // caption line yields to the subject at short stages; the message already carries the takeaway
    const rOrbit = Math.max(14, Math.min(SW * 0.44, (bandB - bandT - 20) / 2, box.availH < 150 ? 1e9 : Math.min(SW, box.availH) * 0.4 * GROW()));
    const cyO = Math.max(bandT + rOrbit + 10, Math.min(cy, bandB - rOrbit - 10));
    const collapsed = id === 'orbit' || scene.swapped || (id === 'transferScene' && scene.looked);
    const angle = scene.angle + (scene.loopT !== null ? scene.loopT * (Math.PI * 2 / LOOP_SECONDS) : 0);
    drawPlanetOnRing(cx, cyO, rOrbit, angle);
    const rCtr = collapsed ? Math.max(14, Math.min(26, rOrbit * 0.5)) : Math.max(13, Math.min(24, rOrbit - 7));
    if (collapsed) drawHole(cx, cyO, rCtr, 31);
    else drawStar(cx, cyO, rCtr, 5);
    noteRect(collapsed ? 'holeArt' : 'starArt', cx - rCtr, cyO - rCtr, cx + rCtr, cyO + rCtr);
    noteRect('subject', cx - rOrbit, cyO - rOrbit, cx + rOrbit, cyO + rOrbit);
    noteRect('stageBand', 0, bandT, SW, bandB);
  } else if (id === 'squeeze') {
    const atBoundary0 = scene.level >= SQUEEZE_LEVELS.length - 1;
    msg = atBoundary0
      ? (answered ? 'Escape now needs light speed, 100. Only the closeness changed.' : `Speed to escape at the closest spot: ${escapeSpeed(M_SQ, 8 * SQUEEZE_LEVELS[scene.level]).toFixed(0)} steps per tick.`) /* review v12: no conclusion pre-pick */
      : `Speed to escape at the closest spot: ${escapeSpeed(M_SQ, 8 * SQUEEZE_LEVELS[scene.level]).toFixed(0)} steps per tick.`; // plain words here; the step copy coins 'escape speed'
    caption = answered ? 'closeness changed; the mass never moved' : ''; // premise only after the answer
    const bandT = bandTop(msg);
    let bandB = box.availH - 4;
    if (bandB - bandT < 96) { caption = ''; bandB = box.availH - 4; } // caption line yields to the subject at short stages
    const starR = Math.max(11, Math.min(SW * 0.42, box.availH * 0.24 * GROW(), (bandB - bandT) / 2 - 14));
    const frac = SQUEEZE_LEVELS[scene.level];
    const rNow = Math.max(14, starR * frac);
    const cyS = Math.max(bandT + starR + 22, Math.min(cy, bandB - starR - 22));
    const rToy = 8 * frac; // toy units: star ball is 8 u at this mass
    drawLump(cx, cyS, rNow, 21);
    sctx.save();
    sctx.strokeStyle = palette.sky; sctx.lineWidth = 1.3; sctx.setLineDash([3, 5]);
    // the closest-approach boundary is a fixed physical radius - it does not shrink
    // with the star. Holds the composition at every level and is truer physics.
    const boundR = starR + 14;
    inkCircle(sctx, cx, cyS, boundR, 77, 0.5);
    sctx.setLineDash([]); sctx.restore();
    noteRect('subject', cx - boundR, cyS - boundR, cx + boundR, cyS + boundR);
    noteRect('stageBand', 0, bandT, SW, bandB);
    const marker = 'closest a visitor can stand';
    sctx.save(); sctx.font = `600 ${px(12)}px ${UI_FONT}`;
    const mw = sctx.measureText(marker).width; sctx.restore();
    const capY = box.availH + (box.availH < 150 ? 10 : 24);
    const crampedS = box.availH < 150;
    // at short stages the label appears only at the boundary, when there is room for it
    if ((!crampedS || atBoundary0) && cyS + boundR + 14 + 4.6 <= capY - 12 - (isPhone() ? 20 : 0)) { // phone captions may wrap to two rows: keep the marker clear of them
      inkText(sctx, marker, cx - mw / 2, cyS + boundR + 14, 12);
      noteText('marker', marker, cx - mw / 2, cyS + boundR + 14, 12);
    }
    if (atBoundary0) {
      sctx.save(); sctx.strokeStyle = palette.ink; sctx.setLineDash([4, 5]); sctx.lineWidth = 1.6;
      inkCircle(sctx, cx, cyS, rNow + 2, 88, 0.4); sctx.setLineDash([]); sctx.restore();
    }
  } else if (id === 'horizon') {
    const rB = Math.min(SW, box.availH) * (isPhone() && !scene.shown ? 0.125 : 0.17) * GROW();
    if (!scene.shown) {
      drawLump(cx, cy, 16, 41);
      let side = 1;
      for (const [rr, label] of [[rB * 2.6, 'far: escape 13'], [rB * 1.6, 'nearer: escape 32']]) {
        sctx.save(); sctx.strokeStyle = palette.sky; sctx.lineWidth = 1.2; sctx.setLineDash([2, 6]);
        inkCircle(sctx, cx, cy, rr, 50 + rr, 0.6); sctx.setLineDash([]); sctx.restore();
        sctx.save(); sctx.font = `600 ${px(12)}px ${UI_FONT}`;
        const lw = sctx.measureText(label).width; sctx.restore();
        const lx = side > 0 ? Math.max(8, Math.min(cx + rr * 0.72, SW - 8 - lw)) : Math.max(8, cx - rr * 0.72 - lw);
        const ly = Math.max(14, cy - rr * 0.72 - (isPhone() ? 9 : 0));
        side = -side;
        inkText(sctx, label, lx, ly, 12, palette.sky);
        noteText('approach' + rr, label, lx, ly, 12);
      }
      msg = 'The numbers count steps per tick.';
    } else {
      // fully constructive: the bottom text rows anchor to the caption band, the top text
      // is measured after fonts settle, and the hole fills what is left between them.
      // If the 28px minimum radius does not fit below the subtitle, the subtitle drops
      // (the illustration tail already folded at cramped sizes) - lines yield, art never clips.
      const cramped = box.availH < 170;
      const capY = box.availH + (box.availH < 150 ? 22 : 24);
      const escY = cramped ? capY : capY - 21;
      const labY = escY - 21;
      const holeBottom = labY - 16; // label ascenders clear the hole by ~3px
      const msgBottom = measureBottom('The event horizon is not a wall or a floor. Nothing is there to touch.', 16, 26, 14);
      let noteStr = cramped ? 'even light, thrown straight out, falls back' : 'even light, thrown straight out, falls back (illustration)';
      let rayY = Math.max(STAGE_TOP + 14, msgBottom + px(11) + 2); // box top = baseline - px(11): keeps a wrapped second message line clear
      let rayBottom = measureBottom(noteStr, 16, rayY, 11) + 3;
      if ((holeBottom - rayBottom - 4) / 2.05 < 28) {
        noteStr = null; // subtitle yields so the minimum subject survives
        rayBottom = msgBottom + 4;
      }
      // third level: when even the subtitle-free band cannot hold the 28px hole,
      // the escape line folds into the label line, freeing a 19px row for the art
      const mergedLab = cramped; // always one merged bottom row when cramped - separate rows stacked with the done-state caption (review r3)
      const labYY = mergedLab ? capY : labY;
      const holeB = mergedLab ? capY - 16 - (isPhone() ? 22 : 0) : holeBottom;
      const rS = Math.max(30, Math.min(SW * 0.36 * GROW(), box.availH * 0.42 * GROW(), (holeB - rayBottom - 4) / 2.05));
      const cyH = holeB - rS;
      drawHole(cx, cyH, rS, 31);
      noteRect('holeArt', cx - rS, cyH - rS, cx + rS, cyH + rS);
      noteRect('subject', cx - rS, cyH - rS, cx + rS, cyH + rS);
      noteRect('stageBand', 0, rayBottom, SW, box.availH + 20);
      const wide = box.availH > 300;
      const ctr = (t) => {
        if (!wide) return 16;
        sctx.save(); sctx.font = `600 ${px(12)}px ${UI_FONT}`;
        const w = sctx.measureText(t).width; sctx.restore();
        return Math.max(16, cx - w / 2);
      };
      if (cramped) {
        if (mergedLab) {
          const lab = isPhone() ? `event horizon · escape = ${LIGHT_SPEED} = light speed (schematic)` : `event horizon · escape = ${LIGHT_SPEED} = light speed`;
          fitCaption('hLabel', lab, ctr(lab), capY, 12, box.availH + 30);
        } else {
          sctx.save(); sctx.font = `600 ${px(13)}px ${UI_FONT}`;
          const hw = sctx.measureText('event horizon').width; sctx.restore();
          inkText(sctx, 'event horizon', cx - hw / 2, labYY, 13);
          noteText('hLabel', 'event horizon', cx - hw / 2, labYY, 13);
          fitCaption('hEscape', `escape = ${LIGHT_SPEED} = light speed (schematic)`, ctr(`escape = ${LIGHT_SPEED} = light speed (schematic)`), escY, 12, box.availH + 30);
        }
      } else {
        sctx.save(); sctx.font = `600 ${px(13)}px ${UI_FONT}`;
        const hw = sctx.measureText('event horizon').width; sctx.restore();
        inkText(sctx, 'event horizon', cx - hw / 2, labY, 13);
        noteText('hLabel', 'event horizon', cx - hw / 2, labY, 13);
        fitCaption('hEscape', `escape = ${LIGHT_SPEED} = light speed (schematic)`, ctr(`escape = ${LIGHT_SPEED} = light speed (schematic)`), escY, 12, box.availH + 30);
      }
      // the old third row ('a schematic - nothing inside is computed') stacked 0.8px from the
      // escape row (review r3): folded into the escape line above as '(schematic)'
      caption = '';
      // light bolt thrown out from inside, curving back - illustration only
      sctx.save(); sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.6;
      sctx.beginPath(); sctx.moveTo(cx - 4, cyH - 2);
      sctx.quadraticCurveTo(cx - rS * 0.5, cyH - rS * 0.75, cx - rS * 0.8, cyH - 2);
      sctx.stroke();
      sctx.beginPath(); sctx.moveTo(cx - rS * 0.8 - 5, cyH - 8); sctx.lineTo(cx - rS * 0.8, cyH - 2); sctx.lineTo(cx - rS * 0.8 + 6, cyH - 7); sctx.stroke();
      sctx.restore();
      if (noteStr) fitCaption('rayNote', noteStr, 16, rayY, 11);
      msg = answered
        ? 'The event horizon is not a wall or a floor. Nothing is there to touch.'
        : 'A dashed ring appears.';
    }
    if (!scene.shown) caption = 'a schematic: nothing inside is computed';
  } else if (id === 'evidence') {
    const msgE = scene.weighed
      ? (answered ? `A ${EVID.companionPeriod.toFixed(0)}-tick loop, ${Math.round(EVID.companionOrbitR)} steps wide: hidden mass about ${Math.round(EVID.implied)} lumps.` : `A ${EVID.companionPeriod.toFixed(0)}-tick loop, ${Math.round(EVID.companionOrbitR)} steps wide.`) /* review v12: no conclusion pre-pick */
      : 'An empty spot holds the star: a hidden mass, heavy and dark.';
    const bandT = Math.max(46, measureBottom(msgE, 16, 26, 14) + 5);
    let bandB = box.availH - 4;
    const yieldCapE = bandB - bandT < 96;
    if (yieldCapE) bandB = box.availH + 22; // caption line yields to the subject at short stages
    // stacked-left label needs the ring's left edge clear of its measured width (the old
    // static cx - 95 cap was sized for 12px text; the 14px floor makes 'shines here' ~92px)
    let stackW = 0;
    {
      sctx.save(); sctx.font = `600 ${px(12)}px ${UI_FONT}`;
      stackW = 8 + Math.max(sctx.measureText('nothing').width, sctx.measureText('shines here').width) + 6;
      sctx.restore();
    }
    const rOrbit = Math.max(14, Math.min(SW * 0.44, (bandB - bandT) / 2 - 6, box.availH < 150 ? 1e9 : Math.min(SW, box.availH) * 0.38 * GROW(), cx - stackW));
    const cyE = Math.max(bandT + rOrbit + 8, Math.min(cy, bandB - rOrbit - 8));
    drawPlanetOnRing(cx, cyE, rOrbit, 2.4);
    noteRect('subject', cx - rOrbit, cyE - rOrbit, cx + rOrbit, cyE + rOrbit);
    noteRect('stageBand', 0, bandT, SW, bandB);
    // nothing at the center but a crosshair
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
    inkLine(sctx, cx - 8, cyE, cx + 8, cyE, 61, 0.3); inkLine(sctx, cx, cyE - 8, cx, cyE + 8, 62, 0.3);
    sctx.restore();
    const nothing = 'nothing shines here';
    sctx.save(); sctx.font = `600 ${px(12)}px ${UI_FONT}`;
    const nw = sctx.measureText(nothing).width; sctx.restore();
    if (cx + rOrbit + 10 + nw <= SW - 8) {
      // one line, just outside the ring's right edge
      inkText(sctx, nothing, cx + rOrbit + 10, cyE + 4, 12, palette.sky); noteText('nothing', nothing, cx + rOrbit + 10, cyE + 4, 12);
    } else {
      // narrow stage: stack the words left of the ring, clear of it
      inkText(sctx, 'nothing', 8, cyE - 6, 12, palette.sky); noteText('nothing', 'nothing', 8, cyE - 6, 12);
      inkText(sctx, 'shines here', 8, cyE + 12, 12, palette.sky); noteText('nothing2', 'shines here', 8, cyE + 12, 12);
    }
    if (scene.weighed) {
      msg = answered ? `A ${EVID.companionPeriod.toFixed(0)}-tick loop, ${Math.round(EVID.companionOrbitR)} steps wide: hidden mass about ${Math.round(EVID.implied)} lumps.` : `A ${EVID.companionPeriod.toFixed(0)}-tick loop, ${Math.round(EVID.companionOrbitR)} steps wide.`;
      caption = answered ? 'even an unseen mass can hold a loop' : '';
    } else {
      msg = 'The star loops around an empty spot.';
      caption = '';
    }
    if (yieldCapE) caption = '';
  }

  if (shortQ) { sctx = realCtx; sctx.clearRect(0, 0, SW, SH); caption = ''; }
  if (msg) fitCaption('message', msg, 16, shortQ ? Math.max(26, Math.round(SH / 2) - 4) : 26, 14);
  if (caption) fitCaption('caption', caption, 16, box.availH + (box.availH < 150 ? 10 : 24), 12, box.availH + 30);
  markActed();
}
function drawLump(cx, cy, r, seed) {
  sctx.save();
  // a heavy lump: sits hard on the ground, dark and dense
  sctx.globalAlpha = 0.16; sctx.fillStyle = palette.ink;
  sctx.beginPath(); sctx.ellipse(cx, cy + r * 0.96, r * 1.2, Math.max(2, r * 0.2), 0, 0, 7); sctx.fill();
  sctx.globalAlpha = 1;
  sctx.fillStyle = palette.ink;
  sctx.beginPath(); sctx.arc(cx, cy, r, 0, 7); sctx.fill();
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 2.2;
  inkCircle(sctx, cx, cy, r, seed, 1.6);
  // dense paper-colored hatching over the dark fill, tighter toward the base
  sctx.strokeStyle = palette.paper; sctx.globalAlpha = 0.28; sctx.lineWidth = 1;
  const rows = Math.max(3, Math.round(r / 2.6));
  for (let i = 0; i < rows; i++) {
    const y = cy - r * 0.72 + i * (r * 1.44 / rows);
    const half = Math.sqrt(Math.max(0, r * r - (y - cy) * (y - cy))) * 0.82;
    inkLine(sctx, cx - half, y, cx + half, y + 1.5, seed + i * 7, 0.7);
  }
  sctx.restore();
}
/* a ruler earns "steps": vertical bar with n ticks between y0 and y1, no numbers */
function drawRuler(x, y0, y1, ticks, seed) {
  sctx.save();
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.6;
  inkLine(sctx, x, y0, x, y1, seed, 0.4);
  for (let i = 0; i <= ticks; i++) {
    const y = y0 + ((y1 - y0) * i) / ticks;
    const w = i % 5 === 0 ? 9 : 5;
    inkLine(sctx, x, y, x + w, y, seed + i * 3, 0.25);
  }
  sctx.restore();
}
/* a clock earns "ticks": plain face, one hand whose angle is the elapsed fraction */
function drawClock(cx, cy, r, frac, seed) {
  sctx.save();
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.6;
  sctx.fillStyle = palette.paper;
  sctx.beginPath(); sctx.arc(cx, cy, r, 0, 7); sctx.fill();
  inkCircle(sctx, cx, cy, r, seed, 0.5);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    inkLine(sctx, cx + Math.cos(a) * (r - 3.5), cy + Math.sin(a) * (r - 3.5),
      cx + Math.cos(a) * (r - 1), cy + Math.sin(a) * (r - 1), seed + 40 + i, 0.15);
  }
  const a = -Math.PI / 2 + frac * Math.PI * 2;
  sctx.lineWidth = 2;
  inkLine(sctx, cx, cy, cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4), seed + 50, 0.2);
  sctx.restore();
}
function drawCover(box) {
  const { cx, cy } = box;
  // hilltop observatory: dome, telescope, dotted sky
  sctx.save();
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.8;
  const groundY = cy + Math.min(SW, box.availH) * 0.3;
  inkLine(sctx, 16, groundY, SW - 16, groundY, 3, 1.8);
  // dome
  sctx.beginPath(); sctx.arc(cx - 40, groundY, 46, Math.PI, 0); sctx.stroke();
  inkLine(sctx, cx - 86, groundY, cx + 6, groundY, 4, 1);
  // telescope poking out
  inkLine(sctx, cx - 52, groundY - 46, cx - 24, groundY - 78, 5, 0.8);
  inkLine(sctx, cx - 24, groundY - 78, cx - 14, groundY - 86, 6, 0.8);
  // sky: dotted boundary circle + stars
  sctx.setLineDash([2, 6]);
  inkCircle(sctx, cx + 90, groundY - 90, 38, 17, 1.6);
  sctx.setLineDash([]);
  for (let i = 0; i < 7; i++) {
    const a = hash(i + 3) * Math.PI * 2, r = 14 + hash(i + 40) * 20;
    const x = cx + 90 + Math.cos(a) * r, y = groundY - 90 + Math.sin(a) * r;
    inkLine(sctx, x - 2.4, y, x + 2.4, y, 80 + i, 0.2);
    inkLine(sctx, x, y - 2.4, x, y + 2.4, 90 + i, 0.2);
  }
  sctx.fillStyle = palette.ink;
  sctx.beginPath(); sctx.arc(cx + 90, groundY - 90, 5, 0, 7); sctx.fill();
  sctx.restore();
  fitCaption('caption', 'find what hides by what it does', 16, box.availH + (box.availH < 150 ? 10 : 24), 12, box.availH + 30);
}

/* ---------- animation: on-demand, learner-started ---------- */
const LOOP_SECONDS = 4.5;
let lastWall = null, rafId = null;
function loopActive() { return scene && !reducedMotion && (scene.playing || (scene.ping ?? 1) < 1); }
function tick(now) {
  rafId = null;
  if (!loopActive()) return;
  if (lastWall === null) lastWall = now;
  const dt = Math.min(0.1, (now - lastWall) / 1000);
  lastWall = now;
  scene.t += dt;
  if (scene.id === 'pull') {
    const durBig = 1.6, durSmall = durBig * Math.sqrt(pullAt(M_PULL_BIG, PULL_R) / pullAt(M_PULL_SMALL, PULL_R));
    if (scene.t >= durSmall) { if (!scene.landed) scene.ping = 0; scene.playing = false; scene.landed = true; }
  }
  if (scene.loopT !== null && scene.loopT !== undefined) {
    scene.loopT += dt;
    if (scene.loopT >= LOOP_SECONDS) {
      scene.angle = (scene.angle + Math.PI * 2) % (Math.PI * 2);
      scene.loopT = null;
      scene.playing = false;
      if (scene.id === 'orbit') scene.looped = true;
      if (scene.id === 'orbit' || scene.id === 'pull') scene.ping = 0;
    }
  }
  if ((scene.ping ?? 1) < 1) scene.ping = Math.min(1, scene.ping + dt / 0.45);
  draw();
  if (loopActive()) rafId = requestAnimationFrame(tick);
}
function startLoop() {
  if (reducedMotion) {
    // static equivalent: show the end state at once
    if (scene.id === 'pull') { scene.dropped = true; scene.landed = true; }
    else if (scene.loopT !== undefined) { scene.looped = scene.id === 'orbit' ? true : scene.looped; }
    draw(); renderGuide(); return;
  }
  scene.playing = true; scene.ping = 1; lastWall = null;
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
    /* no "answer first" words: the asleep dock (space reserved) and the pulsing chips carry it */
    [...dock.querySelectorAll('button, input')].forEach((b) => { b.classList.add('away'); b.inert = true; b.tabIndex = -1; });
  }
}
function placeDock() {
  const dock = $('scene-dock');
  const want = landShort() ? $('guide-content') : $('model-stage');
  if (dock.parentElement !== want) { if (landShort()) want.insertBefore(dock, $('answers')); else want.appendChild(dock); }
}
/* the step title gets its own row on portrait phones - above the card while the
   scene is the work, below the card once the words are - so the scrolling port
   can never cut it in half */
function placeTitle() {
  const t = $('step-title');
  if (!t) return;
  const phone = isPhone() && !landShort() && matchMedia('(orientation: portrait)').matches;
  const zone = zoneState(STEPS[journey.step]).active;
  if (phone && zone === 'scene') {
    if (t.nextElementSibling !== $('model-stage')) $('workshop').insertBefore(t, $('model-stage'));
  } else if (phone && (zone === 'question' || zone === 'done')) {
    if (t.nextElementSibling !== $('guide')) $('workshop').insertBefore(t, $('guide'));
  } else if (t.parentElement !== $('guide-content')) {
    $('guide-content').insertBefore(t, $('step-copy'));
  }
}
matchMedia('(orientation: landscape) and (max-height: 450px)').addEventListener('change', () => { placeDock(); placeTitle(); if (typeof draw === 'function') draw(); });
matchMedia('(max-width: 760px)').addEventListener('change', () => { placeTitle(); });
function buildDock() {
  const dock = $('scene-dock');
  dock.innerHTML = '';
  if (!scene) return;
  const id = scene.id;
  const ms = $('model-stage');
  if (ms) {
    ms.classList.toggle('stage-roomy', id === 'pull' || id === 'swap' || id === 'horizon' || id === 'orbit' || id === 'transferScene');
    ms.classList.toggle('stage-mid', id === 'squeeze' || id === 'evidence');
  }
  if (id === 'pull') {
    dock.appendChild(dockButton(scene.dropped ? 'Drop them again' : 'Drop the balls', () => {
      scene.dropped = true; scene.landed = false; scene.t = 0;
      if (reducedMotion) { scene.landed = true; scene.t = 99; }
      else startLoop();
    }));
  } else if (id === 'swap') {
    dock.appendChild(dockButton(scene.swapped ? 'Swap the star back' : 'Swap in a black hole', () => { scene.swapped = !scene.swapped; }));
    if (scene.swapped) dock.appendChild(dockButton('Watch it loop', () => { scene.loopT = 0; startLoop(); }));
  } else if (id === 'squeeze') {
    // one slider, four stops - the size is the value that matters
    const wrap = document.createElement('div');
    wrap.className = 'watch-slider';
    const lab = document.createElement('span');
    lab.className = 'dock-label';
    const slider = document.createElement('input');
    slider.type = 'range'; slider.min = '0'; slider.max = String(SQUEEZE_LEVELS.length - 1); slider.step = '1';
    slider.value = String(scene.level);
    slider.setAttribute('aria-label', 'Squeeze the lump smaller');
    const escAt = (lv) => escapeSpeed(M_SQ, 8 * SQUEEZE_LEVELS[lv]).toFixed(0);
    const syncLab = () => {
      lab.textContent = "Slide to squeeze";
    };
    slider.addEventListener('input', () => {
      scene.level = Number(slider.value);
      syncLab(); draw(); markActed();
    });
    syncLab();
    wrap.append(lab, slider);
    dock.appendChild(wrap);
  } else if (id === 'horizon') {
    dock.appendChild(dockButton(scene.shown ? 'Hide the boundary' : 'Show the boundary', () => { scene.shown = !scene.shown; }));
  } else if (id === 'orbit') {
    dock.appendChild(dockButton(scene.looped ? 'Watch it again' : 'Watch one loop', () => { scene.loopT = 0; startLoop(); }));
  } else if (id === 'evidence') {
    dock.appendChild(dockButton('Weigh the loop', () => { scene.weighed = true; }, { pressed: scene.weighed }));
  } else if (id === 'transferScene') {
    dock.appendChild(dockButton('Hear the announcement', () => { scene.looked = true; }, { pressed: scene.looked }));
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
  { /* phones and short landscape: once answered, the picked chip sits alone above its explanation, so nothing scrolls */
    const cp = $('step-copy'); gc.classList.remove('alone'); if (cp) cp.style.display = '';
    if ($('feedback').textContent && (matchMedia('(max-width: 760px) and (orientation: portrait)').matches || matchMedia('(orientation: landscape) and (max-height: 450px)').matches)) { if (cp) cp.style.display = 'none'; gc.classList.add('alone'); const p0 = $('feedback').querySelector('p'); if (p0 && /^(Yes|Right|Exactly)\.$/.test(p0.textContent.trim())) p0.classList.add('ack'); }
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
      anchor = picked || $('feedback'); // the picked chip leads; overflowing feedback reads below the bottom fade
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
    gc.scrollTop = Math.max(0, top - (isPhone() ? 10 : 0)); // anchored row lands below the port's top fade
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
  if (snap !== null && gr.bottom - snap > 1.5 && isPhone() && !gc.classList.contains('alone')) {
    gc.style.maxHeight = `${Math.floor(gc.clientHeight - (gr.bottom - snap))}px`;
  }
  if (anchor && gc.scrollHeight > gc.clientHeight + 2 && !matchMedia('(orientation: landscape) and (max-height: 450px)').matches) {
    const t2 = anchor.getBoundingClientRect().top - gc.getBoundingClientRect().top + gc.scrollTop;
    gc.scrollTop = Math.max(0, t2 - (isPhone() ? 10 : 0)); // re-pin after the snap resized the port, below the fade
  }
  { const pk = gc.querySelector('#answers button.picked'); if (pk && !matchMedia('(orientation: landscape) and (max-height: 450px)').matches) { const r = pk.getBoundingClientRect(), g = gc.getBoundingClientRect(); if (r.top < g.top - 1 && r.bottom > g.top + 1) gc.scrollTop += Math.ceil(r.bottom - g.top) + 1; } } // never leave a chip half cut at the top edge
  { const g = gc.getBoundingClientRect(); for (const e of gc.querySelectorAll('h1, h2, #step-title, p')) { const r = e.getBoundingClientRect(); if (r.height > 0 && r.top < g.top - 1 && r.bottom > g.top + 1) { gc.scrollTop += Math.ceil(r.bottom - g.top) + 2; } } } // never leave any text row half cut at the top edge

  updateScrollCues();
}
function updateScrollCues() {
  const gc = $('guide-content');
  if (!gc) return;
  gc.classList.toggle('has-above', gc.scrollTop > 2);
  // fade only when REAL copy is hidden below the port: scrollHeight includes
  // bottom padding, so it exceeds clientHeight even when every line is visible
  // and the fade lay over the last copy line at all sizes (review Nov 21)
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
/* the stage's height is layout-driven - auto, with flex doing the growing - so a CSS transition on
   height never runs. This animates the change in pixels: hold the old height, transition to the new
   one, then hand the element back to its own declaration. The fallback timer matters: if
   transitionend never fires the stage would stay pinned at a pixel height and only break on the
   next resize. */
function stageHeightFrom(from) {
  const ms = $('model-stage');
  if (!ms || !(from > 0) || reducedMotion) return;
  const to = ms.getBoundingClientRect().height;
  if (!(to > 0) || Math.abs(to - from) < 1) return;
  let timer = 0;
  const clear = () => { clearTimeout(timer); ms.style.removeProperty('height'); ms.style.removeProperty('transition'); ms.style.removeProperty('flex'); };
  ms.style.setProperty('transition', 'none', 'important');
  ms.style.setProperty('flex', 'none', 'important'); /* flex-basis would otherwise recompute the size each frame */
  ms.style.setProperty('height', from + 'px', 'important');
  ms.getBoundingClientRect(); /* commit the start value in this frame */
  requestAnimationFrame(() => requestAnimationFrame(() => {
    ms.style.setProperty('transition', 'height 0.35s cubic-bezier(.22,1,.36,1)', 'important');
    ms.style.setProperty('height', to + 'px', 'important');
  }));
  ms.addEventListener('transitionend', clear, { once: true });
  timer = setTimeout(clear, 700);
}
function renderGuide() {
  const st = STEPS[journey.step];
  const __stageFrom = ($('model-stage') || { getBoundingClientRect: () => ({ height: 0 }) }).getBoundingClientRect().height;
  const zone = zoneState(st);
  const ws = $('workshop');
  ws.dataset.zone = zone.active;
  ws.classList.toggle('covering', st.id === 'cover');
  ws.dataset.last = String(journey.step === STEP_COUNT - 1);
  ws.dataset.taught = String(!!journey.taughtBack); /* review v12: teachback layout hook */
  const cr = $('credit'); if (cr) cr.hidden = journey.step !== STEP_COUNT - 1;
  const hint = $('zone-hint');
  if (hint) hint.textContent = zone.nextEnabled ? '' : (zone.why || '');
  $('step-title').textContent = st.title;
  placeTitle();
  const isTransfer = !!st.transfer;
  $('step-copy').textContent = isTransfer
    ? 'A new sky, a new question.'
    : ((zone.active === 'question' || zone.active === 'done') && matchMedia('(max-width: 760px)').matches
        ? (st.phoneCopy || st.copy).split(/(?<=[.!?])\s+/).filter((t) => !/^(Tap|Slide|Watch|Show|Weigh) /.test(t)).join(' ') /* the control is already used in the scene zone */
        : st.copy);
  { // a blank line in copy splits it into two paragraphs (the cover carries the term tellings)
    const halves = ($('step-copy').textContent || '').split('\n\n');
    $('step-copy').textContent = halves[0];
    let p2 = $('step-copy-2');
    if (halves.length > 1 && halves[1]) {
      if (!p2) { p2 = document.createElement('p'); p2.id = 'step-copy-2'; $('step-copy').after(p2); }
      p2.textContent = halves.slice(1).join('\n\n'); p2.hidden = false;
    } else if (p2) p2.hidden = true;
  }
  const box = $('answers');
  box.innerHTML = '';
  answerEls.length = 0;
  const q = isTransfer ? transfer : st.question ? questions[st.question] : null;
  box.classList.toggle('locked', zone.active === 'scene');
  if (q) {
    if (zone.active === 'scene') {
      const lab = document.createElement('p');
      lab.className = 'zone-label';
      lab.textContent = 'First: use the scene';
      box.appendChild(lab);
    }
    const grid = document.createElement('div');
    grid.className = 'vchoices';
    q.choices.forEach((c, i) => {
      const b = document.createElement('button');
      b.className = 'vchoice';
      b.setAttribute('aria-label', c);
      if (zone.active === 'scene') { b.classList.add('away'); b.inert = true; b.tabIndex = -1; }
      const chosen = isTransfer ? journey.transferChoice : journey.answers[st.question];
      if (chosen === i) { b.setAttribute('aria-pressed', 'true'); b.classList.add('picked'); }
      if ((isTransfer ? journey.transferFeedback : journey.feedbackFor === st.question) && i === q.answer) b.classList.add('correct');
      const cv = document.createElement('canvas');
      cv.className = 'vart'; cv.width = 300; cv.height = 200; cv.setAttribute('aria-hidden', 'true');
      b.appendChild(cv);
      if (q.caps && q.caps[i]) {
        const s = document.createElement('span');
        s.className = 'vcap'; s.textContent = q.caps[i]; s.setAttribute('aria-hidden', 'true');
        b.appendChild(s);
      }
      drawChoiceArt(cv, q.arts && q.arts[i]);
      b.addEventListener('click', () => {
        journey = reduceJourney(journey, isTransfer ? { type: 'answerTransfer', choice: i } : { type: 'answer', question: st.question, choice: i });
        renderGuide();
      });
      grid.appendChild(b);
      answerEls.push(b);
    });
    box.appendChild(grid);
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
  if (isTransfer && journey.taughtBack) fb += `\n\n${teachback.ask} ${teachback.reveal}`;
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
  stageHeightFrom(__stageFrom);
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
/* the Dark choice persists (user rule); storage can be denied: a failed read
   falls back to Light, a failed write still lets the palette apply in memory */
const THEME_KEY = 'bho-theme';
const themeRead = () => { try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; } };
const themeWrite = (v) => { try { localStorage.setItem(THEME_KEY, v); } catch (e) { /* best-effort */ } };
if (themeRead() === 'dark') {
  document.documentElement.dataset.theme = 'dark';
  $('theme').setAttribute('aria-pressed', 'true');
  $('theme').textContent = '☀';
  syncPalette(); draw();
}
$('theme').addEventListener('click', () => {
  const root = document.documentElement;
  const dark = root.dataset.theme === 'dark';
  root.dataset.theme = dark ? '' : 'dark';
  $('theme').setAttribute('aria-pressed', String(!dark));
  $('theme').textContent = dark ? '☾' : '☀';
  syncPalette(); draw(); renderGuide();
  themeWrite(dark ? '' : 'dark'); // after the palette: a denied write never blocks the flip
});
$('about-open').addEventListener('click', () => {
  const st = STEPS[journey.step];
  const more = st.more;
  $('about-step').hidden = !more;
  if (more) $('about-step-more').textContent = more;
  $('about').showModal();
});
$('about-close').addEventListener('click', () => $('about').close());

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
    nextDisabled: $('next').classList.contains('gone'), // key kept for probes; now means hidden
    nextText: $('next').textContent,
    cue: $('cue').hidden ? null : z.active,
    answersLocked: $('answers').classList.contains('locked'),
    dockLocked: $('scene-dock').classList.contains('locked'),
    transferChoice: journey.transferChoice,
    feedback: $('feedback').textContent,
    sceneT: scene ? scene.t : null,
    landed: scene ? !!scene.landed : null,
    swapped: scene ? !!scene.swapped : null,
    level: scene && scene.level !== undefined ? scene.level : null,
    shown: scene ? !!scene.shown : null,
    looped: scene ? !!scene.looped : null,
    weighed: scene ? !!scene.weighed : null,
    looked: scene ? !!scene.looked : null,
    layout: { ...layoutMarks },
    dockRect: dockCanvasRect(),
    sceneSize: { w: SW, h: SH },
    domRects: (() => {
      const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x0: b.left, y0: b.top, x1: b.right, y1: b.bottom }; };
      const ans = document.querySelectorAll('#answers .answer-enter');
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

/* ---------- test hooks ---------- */
window.__bho = { ev: journeyEvidence };
{
  const pStep = parseInt(new URLSearchParams(location.search).get('step') || '0', 10);
  if (pStep > 0 && pStep < STEP_COUNT) {
    journey = { ...createJourney(), step: pStep };
  }
}

/* ---------- go ---------- */
syncPalette();
enterScene();
renderGuide();
fit();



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
