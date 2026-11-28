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
  { id: 'cover', title: 'The Black-Hole Observatory',
    copy: 'Throw a ball up: it always comes back down. Could you throw one so hard it never comes back? Come up to the telescope.',
    scene: 'cover' },
  { id: 'pull', title: 'Mass pulls',
    copy: 'Two lumps, one small and one big. Drop a ball next to each from the same height and watch which lands first.',
    more: 'Everything with mass pulls on everything else. At the same distance, more mass pulls harder. This one rule runs the whole observatory: pull = mass divided by distance-squared.',
    question: 'pull', scene: 'pull' },
  { id: 'swap', title: 'Same mass, same pull',
    copy: 'A planet circles its star. Tap Swap in a black hole - a black hole with the VERY same mass. Watch what the path does.',
    more: 'The pull at a distance depends only on the mass and the distance - never on what the thing in the middle looks like. NASA says it plainly: from far enough away, a black hole\'s gravity is just like any other object\'s of the same mass. Black holes do not suck things in.',
    question: 'swap', scene: 'swap' },
  { id: 'squeeze', title: 'Squeeze it',
    copy: 'Now the experiment. Keep the mass exactly the same, but squeeze the lump smaller and smaller. Watch the escape speed at the closest spot a visitor could stand.',
    more: 'A star\'s bulk protects you: its surface stops you long before you feel all its mass up close. Squeeze the same mass small, and you can get much closer to all of it - and pull grows fast as distance shrinks. The scale never moved; only the closeness did.',
    question: 'squeeze', scene: 'squeeze' },
  { id: 'horizon', title: 'The point of no return',
    copy: 'Keep approaching. The escape speed climbs... and at one special closeness it reaches the speed of light. Tap Show the boundary.',
    more: 'Nothing moves faster than light, so inside that closeness nothing - not even light - can get out. That boundary is the event horizon. It is not a surface or a wall; there is nothing to touch. Our drawing is a schematic: the simple escape-speed arithmetic happens to give the same size as Einstein\'s full theory, but what is inside is not something we compute or claim to know.',
    question: 'horizon', scene: 'horizon' },
  { id: 'orbit', title: 'Far away is safe',
    copy: 'This planet loops the black hole from far away. Tap Watch one loop and time it: the same loop it had around the star.',
    more: 'Far away, the escape speed needed is modest - nowhere near light speed. Not everything near a black hole falls in. Distant things orbit quietly, year after year, exactly as they orbited the star before.',
    question: 'orbit', scene: 'orbit' },
  { id: 'evidence', title: 'Weighing the invisible',
    copy: 'A star is looping around... nothing we can see. Tap Weigh the loop: from the loop\'s size and speed, work out how heavy the invisible partner must be.',
    more: 'This is really how black holes are found. They give off no light of their own, so astronomers watch what they do to things we can see: stars looping around empty spots, gas glowing as it swirls near them, light from behind them being bent. At the center of our own galaxy, stars loop around something four million times the Sun\'s mass that does not shine - the 2020 Nobel Prize went to that detective work.',
    question: 'evidence', scene: 'evidence' },
  { id: 'transfer', title: 'A fresh sky', scene: 'transferScene', transfer: true },
];

/* ---------- one active zone at a time ---------- */
function stepNeeds(st) {
  if (st.id === 'cover') return null;
  const action = { pull: 'drop', swap: 'swap', squeeze: 'squeeze', horizon: 'show', orbit: 'watch', evidence: 'weigh', transfer: 'look' }[st.id];
  return { action, question: st.transfer ? 'transfer' : st.question || null };
}
const WHY_ACT = {
  drop: 'Drop the balls first',
  swap: 'Do the swap first',
  squeeze: 'Squeeze it first',
  show: 'Show the boundary first',
  watch: 'Watch one loop first',
  weigh: 'Weigh the loop first',
  look: 'Hear the announcement first',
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
const px = (n) => Math.max(n, 14); // 14px floor at every width (gate r3: floors are effective rendered px, desktop too)
const isPhone = () => matchMedia('(max-width: 760px)').matches;
function inkText(ctx, str, x, y, size = 14, color) {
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
/* layout marks: bounding boxes of drawn text/art, for the no-overlap gate */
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
// the dock can settle to a different height after a draw (hint rows, button reflow);
// redraw so art and layout marks always match the dock that is actually on screen
new ResizeObserver(() => { if (typeof scene !== 'undefined' && scene) draw(); }).observe($('scene-dock'));
// late font arrival changes measured text boxes - redraw once fonts settle
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (typeof scene !== 'undefined' && scene) draw(); });

/* stage geometry: content zone below the message line, above dock + caption */
const STAGE_TOP = 40;
function stageBox() {
  // reserve the dock's real height (it wraps to two rows on narrow screens)
  // plus a caption row and margins, so the caption can never meet the dock
  const dockH = $('scene-dock').offsetHeight || 0;
  const availH = SH - dockH - 8 - 30; // dock + bottom offset + caption row/gap
  window.__lastBox = { SH, dockH, availH, draws: (window.__lastBox ? window.__lastBox.draws + 1 : 1) };
  return { availH, cx: SW / 2, cy: STAGE_TOP + (availH - STAGE_TOP) / 2 };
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
  if (rx > 4) {
    sctx.globalAlpha = 0.12; sctx.fillStyle = palette.coral;
    sctx.save(); sctx.translate(cx, cy); sctx.scale(1, 0.32);
    sctx.beginPath(); sctx.arc(0, 0, rx, 0, 7); sctx.fill();
    sctx.restore(); sctx.globalAlpha = 1;
  }
  sctx.fillStyle = palette.ink;
  sctx.beginPath(); sctx.arc(cx, cy, Math.max(4, rBoundary * 0.45), 0, 7); sctx.fill();
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.6; sctx.setLineDash([4, 5]);
  inkCircle(sctx, cx, cy, rBoundary, seed, 0.8);
  sctx.setLineDash([]);
  if (rx > 4) {
    sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.4;
    sctx.save(); sctx.translate(cx, cy); sctx.scale(1, 0.32);
    sctx.beginPath(); sctx.arc(0, 0, rx * 0.92, 0, 7); sctx.stroke();
    sctx.restore();
    noteRect('holeGlow', cx - rx, cy - rx * 0.32 - 2, cx + rx, cy + rx * 0.32 + 2);
  }
  sctx.restore();
}
function drawBall(x, y) {
  sctx.save();
  wash(sctx, x, y, 6, palette.coral);
  sctx.fillStyle = palette.coral; sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.5;
  sctx.beginPath(); sctx.arc(x, y, 6, 0, 7); sctx.fill(); sctx.stroke();
  sctx.restore();
}
function drawPlanetOnRing(cx, cy, rOrbitPx, angle) {
  sctx.save();
  sctx.strokeStyle = palette.sky; sctx.lineWidth = 1.6;
  inkCircle(sctx, cx, cy, rOrbitPx, 55, 1.0);
  const px = cx + Math.cos(angle) * rOrbitPx, py = cy + Math.sin(angle) * rOrbitPx;
  sctx.save(); sctx.globalAlpha = 0.16; sctx.fillStyle = palette.sky;
  sctx.beginPath(); sctx.arc(px, py, 10, 0, 7); sctx.fill(); sctx.restore();
  if ((scene.ping ?? 1) < 1) {
    const pr = 10 + scene.ping * 20;
    sctx.save(); sctx.globalAlpha = (1 - scene.ping) * 0.45;
    sctx.strokeStyle = palette.ink; sctx.lineWidth = 2 * (1 - scene.ping) + 0.5;
    sctx.beginPath(); sctx.arc(px, py, pr, 0, 7); sctx.stroke(); sctx.restore();
  }
  wash(sctx, px, py, 6, palette.sky);
  sctx.fillStyle = palette.sky; sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
  sctx.beginPath(); sctx.arc(px, py, 6, 0, 7); sctx.fill(); sctx.stroke();
  sctx.restore();
  noteRect('orbitRing', cx - rOrbitPx - 8, cy - rOrbitPx - 8, cx + rOrbitPx + 8, cy + rOrbitPx + 8);
}

function draw() {
  const st = STEPS[journey.step];
  sctx = realCtx;
  // phone question zone: the stage is a short strip, so show only the scene's one-line message
  // (the full-size drawing is laid out off-screen to keep the scene state and measurements)
  const shortQ = isPhone() && !!document.getElementById('workshop') && document.getElementById('workshop').dataset.zone === 'question';
  sctx.clearRect(0, 0, SW, SH);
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
  let msg = '';
  let caption = '';

  if (id === 'pull') {
    msg = scene.landed ? 'Same start. The big lump won by a lot.' : 'Same height. Same start. Ready…';
    caption = 'pull = mass ÷ distance²';
    const smallX = SW * 0.28, bigX = SW * 0.72;
    // by construction: message band measured first, then lumps fill the remaining band
    const cramped = box.availH < 150;
    const bandT = Math.max(46, measureBottom(msg, 16, 26, 14) + 5);
    const rBig = Math.max(11, Math.min(SW * 0.2, box.availH * 0.25, (box.availH - (cramped ? 26 : 34) - bandT) / 2)), rSmall = Math.max(8, rBig * 0.53);
    const groundY = box.availH - rBig - (cramped ? 26 : 34), topY = cramped ? bandT : STAGE_TOP + 26;
    drawLump(smallX, groundY, rSmall, 11);
    drawLump(bigX, groundY, rBig, 12);
    noteRect('lumpSmall', smallX - rSmall - 2, groundY - rSmall - 2, smallX + rSmall + 2, groundY + rSmall + 2);
    noteRect('lumpBig', bigX - rBig - 2, groundY - rBig - 2, bigX + rBig + 2, groundY + rBig + 2);
    const durBig = 1.6, durSmall = durBig * Math.sqrt(pullAt(M_PULL_BIG, PULL_R) / pullAt(M_PULL_SMALL, PULL_R));
    const fBig = scene.dropped ? Math.min(scene.t / durBig, 1) : 0;
    const fSmall = scene.dropped ? Math.min(scene.t / durSmall, 1) : 0;
    drawBall(smallX, topY + (groundY - rSmall - 7 - topY) * fSmall);
    drawBall(bigX, topY + (groundY - rBig - 7 - topY) * fBig);
    inkLine(sctx, smallX - 40, groundY + rSmall + 1, smallX + 40, groundY + rSmall + 1, 91, 0.7);
    inkLine(sctx, bigX - 48, groundY + rBig + 1, bigX + 48, groundY + rBig + 1, 92, 0.7);
    if (scene.landed) {
      if ((scene.ping ?? 1) < 1) {
        const pr = 10 + scene.ping * 22;
        sctx.save(); sctx.globalAlpha = (1 - scene.ping) * 0.45;
        sctx.strokeStyle = palette.ink; sctx.lineWidth = 2 * (1 - scene.ping) + 0.5;
        sctx.beginPath(); sctx.arc(smallX, groundY - rSmall - 8, pr, 0, 7); sctx.stroke(); sctx.restore();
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
        ? `Same ${SYS.mass} lumps in the middle. The path never noticed.`
        : 'The planet circles its star, like always.';
      caption = 'same mass at the center - star or black hole';
    } else if (id === 'orbit') {
      msg = scene.looped
        ? `One full loop: ${SYS.orbitTicks.toFixed(0)} ticks, the same as around the star.`
        : 'Far away from the boundary, out here.';
      const esc = SYS.hole.escape(SYS.orbitR).toFixed(1);
      caption = scene.looped ? `escape speed needed out here: ${esc} - nowhere near ${LIGHT_SPEED}` : 'distant orbits are quiet orbits';
    } else {
      msg = scene.looked ? 'The star has collapsed. Same mass. Squeezed tiny.' : 'A faraway planet circles a bright star.';
      caption = 'a fresh sky, a fresh question';
    }
    // band-fit: measure the message, then size and center the orbital system in what remains
    const bandT = Math.max(46, measureBottom(msg, 16, 26, 14) + 5);
    let bandB = box.availH - 4;
    if (bandB - bandT < 96) { caption = ''; bandB = box.availH + 22; } // caption line yields to the subject at short stages; the message already carries the takeaway
    const rOrbit = Math.max(14, Math.min(SW * 0.42, (bandB - bandT) / 2 - 8, box.availH < 150 ? 1e9 : Math.min(SW, box.availH) * 0.3));
    const cyO = Math.max(bandT + rOrbit + 8, Math.min(cy, bandB - rOrbit - 8));
    const collapsed = id === 'orbit' || scene.swapped || (id === 'transferScene' && scene.looked);
    const angle = scene.angle + (scene.loopT !== null ? scene.loopT * (Math.PI * 2 / LOOP_SECONDS) : 0);
    drawPlanetOnRing(cx, cyO, rOrbit, angle);
    const rCtr = collapsed ? Math.max(12, Math.min(20, rOrbit * 0.6)) : Math.max(13, Math.min(24, rOrbit - 7));
    if (collapsed) drawHole(cx, cyO, rCtr, 31);
    else drawStar(cx, cyO, rCtr, 5);
    noteRect(collapsed ? 'holeArt' : 'starArt', cx - rCtr, cyO - rCtr, cx + rCtr, cyO + rCtr);
    noteRect('subject', cx - rOrbit, cyO - rOrbit, cx + rOrbit, cyO + rOrbit);
    noteRect('stageBand', 0, bandT, SW, bandB);
  } else if (id === 'squeeze') {
    const atBoundary0 = scene.level >= SQUEEZE_LEVELS.length - 1;
    msg = atBoundary0
      ? (isPhone() ? 'Escape needs light speed. No way out. Only closeness changed.' : 'Escape needs light speed. No way out. Same mass - only closeness changed.')
      : `Mass ${M_SQ}, unmoved. Escape at closest spot: ${escapeSpeed(M_SQ, 8 * SQUEEZE_LEVELS[scene.level]).toFixed(0)}`;
    caption = 'closeness changed; the mass never moved';
    const bandT = Math.max(46, measureBottom(msg, 16, 26, 14) + 5);
    let bandB = box.availH - 4;
    if (bandB - bandT < 96) { caption = ''; bandB = box.availH + 22; } // caption line yields to the subject at short stages
    const starR = Math.max(11, Math.min(SW * 0.42, box.availH * 0.24, (bandB - bandT) / 2 - 14));
    const frac = SQUEEZE_LEVELS[scene.level];
    const rNow = Math.max(7, starR * frac);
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
    const rB = Math.min(SW, box.availH) * (isPhone() && !scene.shown ? 0.125 : 0.17);
    if (!scene.shown) {
      drawLump(cx, cy, 10, 41);
      let side = 1;
      for (const [rr, label] of [[rB * 2.6, 'far: escape 13'], [rB * 1.6, 'nearer: escape 32']]) {
        sctx.save(); sctx.strokeStyle = palette.sky; sctx.lineWidth = 1.2; sctx.setLineDash([2, 6]);
        inkCircle(sctx, cx, cy, rr, 50 + rr, 0.6); sctx.setLineDash([]); sctx.restore();
        sctx.save(); sctx.font = `600 ${px(12)}px ${UI_FONT}`;
        const lw = sctx.measureText(label).width; sctx.restore();
        const lx = side > 0 ? Math.max(8, Math.min(cx + rr * 0.72, SW - 8 - lw)) : Math.max(8, cx - rr * 0.72 - lw);
        const ly = Math.max(14, cy - rr * 0.72 - (isPhone() ? 9 : 0));
        side = -side;
        sctx.save(); sctx.font = `600 ${px(12)}px ${UI_FONT}`; sctx.lineWidth = 4; sctx.strokeStyle = palette.paper; sctx.strokeText(label, lx, ly); sctx.restore();
        inkText(sctx, label, lx, ly, 12, palette.sky);
        noteText('approach' + rr, label, lx, ly, 12);
      }
      msg = 'Approach the squeezed lump. Escape speed climbs…';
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
      const msgBottom = measureBottom('Not a wall. Not a floor. A point of no return.', 16, 26, 14);
      let noteStr = cramped ? 'even light, thrown straight out, falls back' : 'even light, thrown straight out, falls back (illustration)';
      let rayY = Math.max(STAGE_TOP + 14, msgBottom + px(11) + 2); // box top = baseline - px(11): keeps a wrapped second message line clear
      let rayBottom = measureBottom(noteStr, 16, rayY, 11) + 3;
      if ((holeBottom - rayBottom - 4) / 2.05 < 28) {
        noteStr = null; // subtitle yields so the minimum subject survives
        rayBottom = msgBottom + 4;
      }
      // third level: when even the subtitle-free band cannot hold the 28px hole,
      // the escape line folds into the label line, freeing a 19px row for the art
      const mergedLab = cramped; // always one merged bottom row when cramped - separate rows stacked with the done-state caption (gate r3)
      const labYY = mergedLab ? capY : labY;
      const holeB = mergedLab ? capY - 16 - (isPhone() ? 22 : 0) : holeBottom;
      const rS = Math.max(28, Math.min(SW * 0.3, box.availH * 0.36, (holeB - rayBottom - 4) / 2.05));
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
      // escape row (gate r3): folded into the escape line above as '(schematic)'
      caption = '';
      // light bolt thrown out from inside, curving back - illustration only
      sctx.save(); sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.6;
      sctx.beginPath(); sctx.moveTo(cx - 4, cyH - 2);
      sctx.quadraticCurveTo(cx - rS * 0.5, cyH - rS * 0.75, cx - rS * 0.8, cyH - 2);
      sctx.stroke();
      sctx.beginPath(); sctx.moveTo(cx - rS * 0.8 - 5, cyH - 8); sctx.lineTo(cx - rS * 0.8, cyH - 2); sctx.lineTo(cx - rS * 0.8 + 6, cyH - 7); sctx.stroke();
      sctx.restore();
      if (noteStr) fitCaption('rayNote', noteStr, 16, rayY, 11);
      msg = 'Not a wall. Not a floor. A point of no return.';
    }
    if (!scene.shown) caption = 'a schematic - nothing inside is computed';
  } else if (id === 'evidence') {
    const msgE = scene.weighed
      ? `Loop ${EVID.companionOrbitR} u, ${EVID.companionPeriod.toFixed(0)} ticks → hidden mass ≈ ${Math.round(EVID.implied)} lumps.`
      : 'The star keeps looping around an empty spot.';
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
    const rOrbit = Math.max(14, Math.min(SW * 0.42, (bandB - bandT) / 2 - 8, box.availH < 150 ? 1e9 : Math.min(SW, box.availH) * 0.3, cx - stackW));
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
      msg = `Loop ${EVID.companionOrbitR} u, ${EVID.companionPeriod.toFixed(0)} ticks → hidden mass ≈ ${Math.round(EVID.implied)} lumps.`;
      caption = 'even an unseen mass can hold a loop';
    } else {
      msg = 'The star keeps looping around an empty spot.';
      caption = 'watch what it does, not how it looks';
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
  wash(sctx, cx, cy, r, palette.clay);
  sctx.fillStyle = palette.paper; sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.8;
  inkCircle(sctx, cx, cy, r, seed, 1.6);
  // charcoal shading
  sctx.lineWidth = 0.9;
  for (let i = 0; i < Math.round(r / 3); i++) {
    const y = cy - r * 0.6 + i * 4;
    inkLine(sctx, cx - r * 0.55, y, cx + r * 0.55, y + 2, seed + i * 7, 0.8);
  }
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
  if (opts.pressed) b.setAttribute('aria-pressed', 'true');
  b.addEventListener('click', () => { on(); buildDock(); draw(); requestAnimationFrame(() => draw()); markActed(); });
  return b;
}
function finishDock(dock) {
  const st = STEPS[journey.step];
  const zone = zoneState(st);
  const locked = zone.active === 'question';
  dock.classList.toggle('locked', locked);
  if (locked) {
    const lab = document.createElement('p');
    lab.className = 'dock-label';
    lab.textContent = 'Answer below to go on ↓';
    dock.appendChild(lab);
    [...dock.querySelectorAll('button')].forEach((b) => { b.classList.add('gone'); b.tabIndex = -1; }); // hidden, not disabled (user rule: a control shows only when it can act)
  }
}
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
      lab.textContent = `Escape: ${escAt(scene.level)}`;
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
  document.fonts.ready.then(() => draw());
}
function renderGuide() {
  const st = STEPS[journey.step];
  const zone = zoneState(st);
  const ws = $('workshop');
  ws.dataset.zone = zone.active;
  ws.classList.toggle('covering', st.id === 'cover');
  const hint = $('zone-hint');
  if (hint) hint.textContent = zone.nextEnabled ? '' : (zone.why || '');
  $('step-title').textContent = st.title;
  const isTransfer = !!st.transfer;
  const box = $('answers');
  box.innerHTML = '';
  answerEls.length = 0;
  const q = isTransfer ? transfer : st.question ? questions[st.question] : null;
  // the prompt advances with the zone (gate r3): once the scene action is done,
  // the copy stops instructing the completed action and asks the question
  $('step-copy').textContent = isTransfer
    ? 'Hear the announcement first, then answer.'
    : (zone.active !== 'scene' && q ? q.title : st.copy);
  box.classList.toggle('locked', zone.active === 'scene');
  if (q) {
    if (zone.active === 'scene') {
      const lab = document.createElement('p');
      lab.className = 'zone-label';
      lab.textContent = 'First: try the picture ↑';
      box.appendChild(lab);
    }
    const answered = isTransfer ? !!journey.transferFeedback : journey.answers[st.question] !== undefined;
    q.choices.forEach((c, i) => {
      // answered choices settle into static markers (not controls); not-yet-ready choices hide
      const b = document.createElement(answered ? 'span' : 'button');
      b.className = 'answer-enter';
      if (answered) b.classList.add('settled');
      else if (zone.active === 'scene') b.classList.add('gone');
      b.textContent = c;
      const chosen = isTransfer ? journey.transferChoice : journey.answers[st.question];
      if (chosen === i) { b.setAttribute('aria-pressed', 'true'); b.classList.add('picked'); }
      if ((isTransfer ? journey.transferFeedback : journey.feedbackFor === st.question) && i === q.answer) b.classList.add('correct');
      if (!answered) {
        b.addEventListener('click', () => {
          journey = reduceJourney(journey, isTransfer
            ? { type: 'answerTransfer', choice: i }
            : { type: 'answer', question: st.question, choice: i });
          renderGuide();
        });
      }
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
      const parts = fb.split(/\n\n+/).flatMap((part) => part.match(/[^.!?]+[.!?]+\s*/g) || [part]);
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
  const atStart = journey.step === 0;
  $('back').classList.toggle('gone', atStart); // hidden, not disabled
  $('back').tabIndex = atStart ? -1 : 0;
  const next = $('next');
  next.classList.toggle('gone', !zone.nextEnabled);
  next.tabIndex = zone.nextEnabled ? 0 : -1; // hidden until it can act; zone.why stays on #zone-hint
  if (journey.step === 0) next.innerHTML = 'Start learning <span aria-hidden="true">→</span>';
  else if (journey.step === STEP_COUNT - 1) next.innerHTML = 'Begin again <span aria-hidden="true">↺</span>';
  else next.innerHTML = 'Next <span aria-hidden="true">→</span>';
  if (fb) $('feedback').scrollIntoView({ block: 'nearest' });
  else $('guide-content').scrollTop = 0; // a fresh step always starts at its top
  $('step-title').focus({ preventScroll: true });
  { const sr = sceneCanvas.parentElement.getBoundingClientRect(); if (Math.abs(sr.width - SW) > 1 || Math.abs(sr.height - SH) > 1) fit(); }
  buildDock();
  draw(); // re-measure with this step's dock so the caption stays clear of it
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
$('reset').addEventListener('click', () => go('reset'));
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
  syncPalette(); draw();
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

