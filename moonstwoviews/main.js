// The Moon's Two Views - main app. Charcoal-and-ink scenes driven only by
// model.js. One active zone at a time; calm main view; learner-started
// motion; the honest limits stay visible.
import {
  TICKS_PER_TRIP, DAYS_PER_TICK, PHASE_MONTH_DAYS, orbitTurn, spinTurn, apparentTurn,
  litFraction, isSunlit,
} from './model.js';
import {
  questions, transfer, teachback, STEP_COUNT, createJourney, reduceJourney,
} from './learning.js';

const $ = (id) => document.getElementById(id);
const sceneCanvas = $('scene');
const sctx = sceneCanvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const STEPS = [
  { id: 'cover', title: 'The Moon\'s Two Views',
    copy: 'Look up any night: the Moon\'s face is always the same one. From a spaceship you could fly around and see every side. Two views, one Moon - how can both be true?',
    scene: 'cover' },
  { id: 'watch', title: 'Does the Moon turn?',
    copy: 'A crater is painted on the Moon. Tap Watch one trip and follow the Moon all the way around Earth - from space, and in the little "from Earth" window.',
    more: 'People have watched the Moon for thousands of years, and the face has never changed: the same dark patches, the same bright spots, always aimed at us. This app paints one crater on the near face so you can track it.',
    question: 'sameface', scene: 'system', mode: 'locked' },
  { id: 'spin', title: 'The secret turn',
    copy: 'Here is the trick question: is the Moon spinning, or holding still? Tap Watch it turn and follow the little arrow on the Moon.',
    more: 'It really looks like the Moon never turns - we never see it rotate. But watch from space: during one trip around Earth, the Moon makes exactly one full turn. The trip and the turn take the same time.',
    question: 'spin', scene: 'system', mode: 'locked', arrow: true },
  { id: 'still', title: '',
    copy: 'What if the Moon NEVER spun? Same trip, no turning at all. Tap Run the pretend Moon and watch where the crater points this time.',
    more: 'This is the question that separates knowing from guessing. A Moon that never spins keeps its crater pointing at one fixed direction in space - so as it travels around Earth, every side sweeps past our view, one after another.',
    question: 'nospin', scene: 'system', mode: 'still' },
  { id: 'match', title: 'The trip and the turn',
    copy: 'Trip and spin, side by side. Tap Run the match and watch the two bars - one counts the trip, one counts the turn.',
    more: 'The trip takes 27.3 days. The turn takes 27.3 days. Because the two match exactly, the near face stays aimed at Earth the whole way around. Long ago, tides between Earth and the Moon slowed the Moon\'s spin until it matched - that part takes millions of years, so this app just shows the match. Astronomers call this match tidal locking.',
    question: 'match', scene: 'system', mode: 'locked', bars: true },
  { id: 'sunlit', title: 'The far side',
    copy: 'A song calls the far side "the dark side of the Moon". Tap Follow the sunlight and watch where the Sun\'s light actually falls.',
    more: 'The Sun lights exactly half of the Moon, always the half facing it. As the Moon travels, the lit half sweeps over every part of the surface - the far side gets two weeks of sunshine, then two weeks of night, just like the side we see.',
    question: 'darkside', scene: 'system', mode: 'locked', sun: true },
  { id: 'phases', title: 'The changing view',
    copy: 'So why does the Moon seem to change shape? Tap Run one month and watch the row of moons fill in - each one is what we see from Earth that night.',
    more: 'The Sun always lights one half of the Moon. From Earth we see different slices of that lit half as the Moon travels: none (new), a sliver, half, all (full), and back. The Moon\'s shape never changes - our view does. Earth\'s shadow has nothing to do with it; a shadow on the Moon is an eclipse, and it is rare.',
    question: 'phases', scene: 'phasesRow' },
  { id: 'transfer', title: 'The pen pal', scene: 'transferScene', transfer: true },
];

/* ---------- one active zone at a time ---------- */
function stepNeeds(st) {
  if (st.id === 'cover') return null;
  const action = {
    watch: 'trip', spin: 'trip', still: 'trip', match: 'trip',
    sunlit: 'trip', phases: 'trip', transfer: 'letter',
  }[st.id];
  return { action, question: st.transfer ? 'transfer' : st.question || null };
}
const WHY_ACT = {
  trip: 'Watch the trip first',
  letter: 'Read the letter first',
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
  if (n.action === 'trip') ok = !!scene.arrived;
  else if (n.action === 'letter') ok = !!scene.letterRead;
  if (ok) {
    journey = reduceJourney(journey, { type: 'acted', step: st.id });
    renderGuide();
  }
}

/* ---------- scene state ---------- */
let journey = createJourney();
let scene = null;
function makeScene(step) {
  const base = { id: step.scene, stepId: step.id, playing: false, t: 0, tickF: 0, arrived: false };
  if (step.scene === 'system') {
    return { ...base, mode: step.mode || 'locked', arrow: !!step.arrow, bars: !!step.bars, sun: !!step.sun };
  }
  if (step.scene === 'phasesRow') return { ...base };
  if (step.scene === 'transferScene') return { ...base, letterRead: false };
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
/* shrink a caption until it fits inside the canvas (never clip at the edge) */
function fitCaption(name, str, x, y, size, maxBottom, weight = 600) {
  let s = size;
  let out = str;
  sctx.save();
  while (s > 14) {
    sctx.font = `${weight} ${s}px system-ui, sans-serif`;
    if (x + sctx.measureText(out).width <= SW - 8) break;
    s -= 1;
  }
  sctx.font = `${weight} ${s}px system-ui, sans-serif`; // the loop leaves the font unset at s == size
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
  syncMoreCue();
}
addEventListener('resize', fit);
// the stage panel can settle to a new size after first paint (dock wrap, fonts) - refit so the bitmap matches the rendered panel
new ResizeObserver(() => { const r = sceneCanvas.parentElement.getBoundingClientRect(); if (Math.abs(r.width - SW) > 1 || Math.abs(r.height - SH) > 1) fit(); }).observe(sceneCanvas.parentElement);

/* stage geometry: content zone below the message line, above dock + caption */
const STAGE_TOP = 40;
function stageBox() {
  const dockH = $('scene-dock').offsetHeight || 0;
  const availH = SH - dockH - 12 - (innerWidth <= 420 ? 56 : 58); // dock + bottom offset + caption row/gap (narrow: counter + wrapped caption stack; wide: readout + a guaranteed two-line caption lane - gate Nov 24: the pair lifted into the readout row and the card bottom clipped the last line)
  return { availH, cx: SW / 2, cy: STAGE_TOP + (availH - STAGE_TOP) / 2 };
}

/* ---------- moon-drawing helpers ---------- */
// Screen mapping: model turn 0 (toward the Sun) is screen LEFT (angle PI).
const M = (turn) => Math.PI + turn * 2 * Math.PI;

function systemGeom(box, withBars = false) {
  const short = SH < 280;
  // tall + match bars: slide the system left so the orbiting disc never reaches
  // the bar block on the right (gate Nov 22 r6: disc crossed the bar text at 390)
  const earthX = short ? SW * 0.36 : (withBars ? SW * 0.32 : SW * 0.44);
  const earthY = short ? Math.min(box.cy + 2, box.availH - 40) : box.cy + 6;
  const R = short
    ? Math.min(SW * 0.24, Math.max(30, (box.availH - STAGE_TOP) * 0.36))
    : Math.min(SW * 0.24, (box.availH - STAGE_TOP) * 0.36);
  const insetX = short ? SW - 44 : SW - 52, insetY = short ? STAGE_TOP + 20 : STAGE_TOP + 40;
  return { earthX, earthY, R, insetX, insetY, short };
}

function drawSunRays(box, opts = {}) {
  const { sunLabAtRight = false, rowY = null, labelBands = [] } = opts;
  // the Sun is far off to the left: parallel rays at the left edge. On short
  // stages the strokes stay in the clear band between the (two-line) message
  // lane and the counter lane, skip the phases row, and dodge every text ink
  // box that reaches the ray x-range - Sun/Moon/'new' labels included, measured
  // per frame so a moving label is avoided too (gate Nov 22 r5)
  sctx.save();
  sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.3;
  const sunLabY = Math.max(box.cy - 52, (innerWidth <= 420 || SW <= 480) ? 60 : 0); // narrow stage: below the two-line message zone
  const bands = labelBands.slice();
  if (!(sunLabAtRight && SH < 280)) bands.push([sunLabY - 18, sunLabY + 8]); // left-edge 'Sun' ink (baseline y)
  if (rowY !== null) bands.push([rowY - 16, rowY + 16]); // the phases row itself
  const freeIn = (top, bot) => {
    const cuts = [[top, bot]];
    bands.forEach(([y0, y1]) => {
      for (let i = cuts.length - 1; i >= 0; i--) {
        const [a, b] = cuts[i];
        if (y1 <= a || y0 >= b) continue;
        cuts.splice(i, 1);
        if (y0 - a >= 8) cuts.push([a, y0]);
        if (b - y1 >= 8) cuts.push([y1, b]);
      }
    });
    return cuts.sort((p, q) => p[0] - q[0]);
  };
  const spread = (cuts) => {
    const total = cuts.reduce((s, [a, b]) => s + (b - a), 0);
    if (total <= 0) return [];
    const n = Math.max(1, Math.min(3, Math.round(total / 30)));
    const ys = [];
    for (let i = 0; i < n; i++) {
      let d = (total * (i + 0.5)) / n;
      for (const [a, b] of cuts) { if (d <= b - a) { ys.push(Math.round(a + d)); break; } d -= (b - a); }
    }
    return ys;
  };
  let ys;
  if (SH < 280) {
    ys = spread(freeIn(52, box.availH - 10));
    // no free band: draw no rays rather than cross a label (the Sun label still marks the side)
  } else {
    ys = [box.cy - 40, box.cy, box.cy + 40].filter(y => !bands.some(([a, b]) => y > a && y < b));
    if (!ys.length) ys = spread(freeIn(STAGE_TOP + 12, box.availH - 10));
  }
  ys.forEach((y, i) => {
    inkLine(sctx, 14, y, 34, y, 300 + i, 0.4);
    inkLine(sctx, 34, y, 40, y - 4, 310 + i, 0.3);
    inkLine(sctx, 34, y, 40, y + 4, 320 + i, 0.3);
  });
  if (sunLabAtRight && SH < 280) {
    const sw = 30; // 'Sun' at 14px
    inkText(sctx, 'Sun', SW - 40, box.cy + 26, 14, palette.coral);
    noteText('sunLab', 'Sun', SW - 40, box.cy + 26, 14);
  } else {
    inkText(sctx, 'Sun', 12, sunLabY, 14, palette.coral);
    noteText('sunLab', 'Sun', 12, sunLabY, 14);
  }
  sctx.restore();
}

function drawMoonDisc(x, y, r, seed, mode, tickF, withCrater) {
  // moon body
  sctx.save();
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.6;
  inkCircle(sctx, x, y, r, seed, 0.9);
  // sunlit half faces screen-left (the Sun); shade the half facing away
  sctx.beginPath();
  sctx.arc(x, y, r - 1, Math.PI / 2, -Math.PI / 2); // right half (screen-right)
  sctx.closePath();
  sctx.globalAlpha = 0.16; sctx.fillStyle = palette.ink; sctx.fill();
  sctx.globalAlpha = 1;
  // rim light on the sunlit (left) edge
  sctx.save();
  sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.5;
  sctx.beginPath(); sctx.arc(x, y, r - 1.2, Math.PI / 2 + 0.35, Math.PI * 1.5 - 0.35); sctx.stroke();
  sctx.restore();
  if (withCrater) {
    const tick = Math.min(tickF, TICKS_PER_TRIP);
    const d = spinTurn(mode, tick) + 0.5; // absolute direction of the crater
    const ca = M(d);
    const cxx = x + Math.cos(ca) * (r - 4), cyy = y + Math.sin(ca) * (r - 4);
    sctx.fillStyle = palette.coral;
    sctx.beginPath(); sctx.arc(cxx, cyy, 3, 0, 7); sctx.fill();
    // secondary craters: same spin, fixed offsets from the hero crater
    sctx.strokeStyle = palette.ink; sctx.lineWidth = 1;
    for (const [off, ring, cr] of [[0.19, 0.45, 2.4], [0.62, 0.6, 1.8]]) {
      const a2 = M(d + off);
      const x2 = x + Math.cos(a2) * r * ring, y2 = y + Math.sin(a2) * r * ring;
      inkCircle(sctx, x2, y2, cr, seed + Math.round(off * 100), 0.4);
    }
  }
  sctx.restore();
  noteRect(`moon${seed}`, x - r - 2, y - r - 2, x + r + 2, y + r + 2);
}

function drawEarthView(x, y, r, mode, tickF, seed) {
  // the "from Earth" window: what an Earth watcher sees of the Moon
  const tick = Math.min(tickF, TICKS_PER_TRIP);
  const f = litFraction(tick);
  const waxing = orbitTurn(tick) <= 0.5;
  sctx.save();
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.5;
  inkCircle(sctx, x, y, r, seed, 0.9);
  // dark part = 1 - f, eaten from the left when waxing, right when waning
  sctx.save();
  sctx.beginPath(); sctx.arc(x, y, r - 1, 0, 7); sctx.clip();
  sctx.globalAlpha = 0.16; sctx.fillStyle = palette.ink;
  const darkW = (1 - f) * 2 * r;
  sctx.fillRect(waxing ? x - r : x + r - darkW, y - r, darkW, 2 * r);
  sctx.restore();
  // the crater, placed by its apparent position (0 = center of the face)
  const a = apparentTurn(mode, tick, 0);
  const onNear = a < 0.25 || a > 0.75;
  const cxOff = Math.sin(a * 2 * Math.PI) * (r - 8);
  const cyOff = -Math.cos(a * 2 * Math.PI) * 3; // slight vertical life
  sctx.fillStyle = palette.coral;
  sctx.globalAlpha = onNear ? 1 : 0.25;
  sctx.beginPath(); sctx.arc(x + cxOff, y + cyOff, onNear ? 3 : 2, 0, 7); sctx.fill();
  sctx.globalAlpha = 1;
  // secondary surface marks, same apparent rotation, quieter
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1;
  for (const off of [0.18, 0.68]) {
    const a2 = apparentTurn(mode, tick, off);
    const near2 = a2 < 0.25 || a2 > 0.75;
    sctx.globalAlpha = near2 ? 0.5 : 0.12;
    inkCircle(sctx, x + Math.sin(a2 * 2 * Math.PI) * (r - 9), y - Math.cos(a2 * 2 * Math.PI) * 3 + 4, 2.1, seed + Math.round(off * 90), 0.35);
  }
  sctx.globalAlpha = 1;
  sctx.restore();
  noteRect(`earthview${seed}`, x - r - 2, y - r - 2, x + r + 2, y + r + 2);
}

function drawSpinArrow(x, y, r, mode, tickF, seed) {
  // curved arrow around the Moon showing its turn so far
  const tick = Math.min(tickF, TICKS_PER_TRIP);
  const s = spinTurn(mode, tick);
  sctx.save();
  sctx.strokeStyle = palette.sky; sctx.lineWidth = 1.4;
  sctx.setLineDash([3, 4]);
  const a0 = M(0.25), a1 = M(0.25 + Math.max(0.02, s % 1 === 0 && tick > 0 ? 1 : s % 1));
  sctx.beginPath();
  sctx.arc(x, y, r + 7, Math.min(a0, a1), Math.max(a0, a1));
  sctx.stroke();
  sctx.setLineDash([]);
  sctx.restore();
}

/* phase glyph: the Earth-view of the Moon at tick t, small disc */
function drawPhaseGlyph(x, y, r, tick, seed) {
  const f = litFraction(tick);
  const waxing = orbitTurn(tick) <= 0.5;
  sctx.save();
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.3;
  inkCircle(sctx, x, y, r, seed, 0.6);
  sctx.save();
  sctx.beginPath(); sctx.arc(x, y, r - 1, 0, 7); sctx.clip();
  sctx.globalAlpha = 0.16; sctx.fillStyle = palette.ink;
  const darkW = (1 - f) * 2 * r;
  sctx.fillRect(waxing ? x - r : x + r - darkW, y - r, darkW, 2 * r);
  sctx.restore();
  sctx.restore();
  noteRect(`phase${seed}`, x - r - 1, y - r - 1, x + r + 1, y + r + 1);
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
    drawCover(box);
    markActed();
    return;
  }

  let msg = '';
  let caption = '';
  let captionLight = false; // the twoViews caption is the key only: smaller and lighter than the tally

  if (st.scene === 'system') {
    const g = systemGeom(box, !!scene.bars);
    const tick = Math.min(scene.tickF, TICKS_PER_TRIP);
    const o = orbitTurn(tick);
    // orbit ring
    sctx.save();
    sctx.strokeStyle = palette.ink; sctx.setLineDash([2, 7]); sctx.lineWidth = 1.1;
    inkCircle(sctx, g.earthX, g.earthY, g.R, 71, 0.8);
    sctx.setLineDash([]); sctx.restore();
    // Moon position + label box first: the sun rays dodge the labels (r5)
    const mx = g.earthX + Math.cos(M(o)) * g.R;
    const my = g.earthY + Math.sin(M(o)) * g.R;
    sctx.save(); sctx.font = '600 14px system-ui, sans-serif';
    const mw = sctx.measureText('Moon').width;
    const ew = sctx.measureText('Earth').width; sctx.restore();
    // short stages: the bar block owns the disc's right flank, so the Earth
    // label rides above it (gate 4 fail at 568x320: it printed over trip/turn)
    const earthLabX = g.short ? SW - 142 : g.earthX - ew / 2;
    const earthLabY = g.short ? g.insetY + 26 : g.earthY + 34;
    // Moon label: candidate spots around the disc; the first whose ink box clears
    // the message lane, the counter lane, the stage edges, the Earth label and the
    // from-Earth window wins - re-evaluated every frame (gate Nov 22 r6: per-frame
    // ink-box avoidance between Moon and Earth labels, same treatment as the rays)
    const mdx = mx - g.earthX, mdy = my - g.earthY;
    // text boxes to dodge: Earth label, 'from Earth' inset label, match bars,
    // left-edge 'Sun' label (ink boxes, margins included)
    const iw2 = (() => { sctx.save(); sctx.font = '600 14px system-ui, sans-serif'; const w = sctx.measureText('from Earth').width; sctx.restore(); return w; })();
    const insetLabY2 = g.short ? g.insetY + 30 : g.insetY + 44; // short: +30 keeps the caption off the trip bar below (was a 1.2px touch at 320x568, gate nit Nov 25)
    const avoid = [
      { x0: earthLabX - 4, y0: earthLabY - 18, x1: earthLabX + ew + 4, y1: earthLabY + 8 },
      { x0: g.insetX - iw2 / 2 - 4, y0: insetLabY2 - 18, x1: g.insetX + iw2 / 2 + 4, y1: insetLabY2 + 8 },
    ];
    if (scene.bars) avoid.push({ x0: SW - (g.short ? 126 : 190), y0: g.insetY + (g.short ? 36 : 56), x1: SW - 4, y1: g.insetY + (g.short ? 74 : 116) });
    if (scene.sun) {
      const sly2 = Math.max(box.cy - 52, (innerWidth <= 420 || SW <= 480) ? 60 : 0); // matches drawSunRays' left-edge 'Sun'
      avoid.push({ x0: 8, y0: sly2 - 18, x1: 50, y1: sly2 + 8 });
    }
    // art ink (circles, not their padded boxes): the Earth, the Moon disc itself,
    // the from-Earth window
    const artCircles = [
      [g.earthX, g.earthY, (g.short ? 14 : 17) + 2],
      [mx, my, (g.short ? 8 : 13) + 2],
      [g.insetX, g.insetY, (g.short ? 18 : 26) + 2],
    ];
    // ring of 12 anchor points around the disc, outward-radial first; each is
    // clamped into the lanes and scored against every avoid box and art ink -
    // first clean wins, else fewest collisions (never glued onto the Earth label)
    const rad = Math.atan2(mdy, mdx);
    const offs = [0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150, 180];
    const rx = g.short ? 40 : 46, ry = g.short ? 28 : 34;
    const laneTop = g.short ? 52 : STAGE_TOP + 2;
    const laneBot = box.availH - (g.short ? 6 : 14); // stay clear of the counter ink (tall branch draws it higher)
    const cands = offs.map((dg) => {
      const a = rad + (dg * Math.PI) / 180;
      const lx = mx + Math.cos(a) * rx - mw / 2;
      const ly = Math.min(Math.max(my + Math.sin(a) * ry + 5, laneTop + 14), laneBot);
      return [lx, ly];
    });
    // the corridor right of the Earth is crowded at 3-5 o'clock: the clean spot
    // is directly under (or over) the Earth label itself
    cands.push([earthLabX + ew / 2 - mw / 2, earthLabY + 24]);
    cands.push([earthLabX + ew / 2 - mw / 2, earthLabY - 40]);
    // far sideways at the disc's own height: the escape when the Earth sits
    // between the disc and the only near ring spots (bars scene at 3-5 o'clock)
    const away2 = (g.earthX > mx ? -1 : 1);
    cands.push([mx + away2 * 65 - mw / 2, Math.min(Math.max(my + 5, laneTop + 14), laneBot)]);
    cands.push([mx - away2 * 65 - mw / 2, Math.min(Math.max(my + 5, laneTop + 14), laneBot)]);
    const hits = (lx, ly) =>
      (ly - 14 < laneTop ? 1 : 0) + (ly + 4 > box.availH - (g.short ? 2 : 10) ? 1 : 0) +
      (lx < 4 || lx + mw > SW - 4 ? 1 : 0) +
      avoid.reduce((n, b) => n + ((lx < b.x1 && lx + mw > b.x0 && ly - 14 < b.y1 && ly + 4 > b.y0) ? 1 : 0), 0) +
      artCircles.reduce((n, c) => {
        const px = Math.max(lx, Math.min(lx + mw, c[0])), py = Math.max(ly - 14, Math.min(ly + 4, c[1]));
        const dx = px - c[0], dy = py - c[1];
        return n + (dx * dx + dy * dy < c[2] * c[2] ? 1 : 0);
      }, 0);
    const pick = cands.find(([lx, ly]) => hits(lx, ly) === 0)
      || cands.reduce((best, c) => (hits(c[0], c[1]) < hits(best[0], best[1]) ? c : best), cands[0]);
    const labX = pick[0], labY = pick[1];
    // Sun side - rays treat the label ink boxes reaching their x-range as avoid bands
    if (scene.sun) {
      const bands = [];
      if (labX < 44 && labX + mw > 10) bands.push([labY - 18, labY + 8]);
      drawSunRays(box, { labelBands: bands });
    }
    // Earth
    sctx.save();
    sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.8; sctx.fillStyle = palette.sky;
    const earthR = g.short ? 14 : 17;
    inkCircle(sctx, g.earthX, g.earthY, earthR, 72, 1.2);
    sctx.fill();
    sctx.restore();
    noteRect('earthArt', g.earthX - earthR - 2, g.earthY - earthR - 2, g.earthX + earthR + 2, g.earthY + earthR + 2);
    inkText(sctx, 'Earth', earthLabX, earthLabY, 14);
    noteText('earthLab', 'Earth', earthLabX, earthLabY, 14);
    // Moon on its orbit
    drawMoonDisc(mx, my, g.short ? 8 : 13, 73, scene.mode, scene.tickF, true);
    inkText(sctx, 'Moon', labX, labY, 14);
    noteText('moonLab', 'Moon', labX, labY, 14);
    if (scene.arrow) drawSpinArrow(mx, my, 13, scene.mode, scene.tickF, 74);
    // the from-Earth window
    drawEarthView(g.insetX, g.insetY, g.short ? 18 : 26, scene.mode, scene.tickF, 75);
    sctx.save(); sctx.font = '600 14px system-ui, sans-serif';
    const iw = sctx.measureText('from Earth').width; sctx.restore();
    const insetLabY = g.short ? g.insetY + 30 : g.insetY + 44;
    inkText(sctx, 'from Earth', g.insetX - iw / 2, insetLabY, 14, palette.sky);
    noteText('insetLab', 'from Earth', g.insetX - iw / 2, insetLabY, 14);
    // tick counter
    const day = Math.round(tick * DAYS_PER_TICK);
    const counter = innerWidth <= 420
      ? `tick ${Math.round(tick)}/${TICKS_PER_TRIP}, day ${day}`
      : `tick ${Math.round(tick)} of ${TICKS_PER_TRIP} - day ${day}`;
    fitCaption('counter', counter, 16, box.availH + (g.short ? 12 : 6), 14);
    // optional match bars
    if (scene.bars) {
      const barW = g.short ? 80 : Math.min(150, SW * 0.3), barY = g.short ? g.insetY + 38 : g.insetY + 58;
      const frac = tick / TICKS_PER_TRIP;
      const bars = [
        ['trip', frac], ['turn', scene.mode === 'still' ? 0 : frac],
      ];
      bars.forEach(([lab, fr], i) => {
        const bx = SW - barW - (g.short ? 8 : 16), by = barY + i * (g.short ? 20 : 22);
        inkText(sctx, lab, bx - 34, by + 9, 14);
        noteText(`barLab${i}`, lab, bx - 34, by + 9, 14);
        sctx.save();
        sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.3;
        sctx.strokeRect(bx, by, barW, 12);
        sctx.fillStyle = palette.coral;
        sctx.fillRect(bx + 1, by + 1, Math.max(0, (barW - 2) * fr), 10);
        sctx.restore();
        noteRect(`bar${i}`, bx - 1, by - 1, bx + barW + 1, by + 13);
      });
    }
    // far-side highlight on the sunlit step: coral arc when the far side is lit
    if (scene.sun && scene.arrived) {
      sctx.save();
      sctx.strokeStyle = palette.coral; sctx.lineWidth = 2;
      sctx.setLineDash([4, 4]);
      inkCircle(sctx, g.insetX, g.insetY, 32, 76, 0.8);
      sctx.setLineDash([]); sctx.restore();
    }
    const narrow = innerWidth <= 420;
    if (!scene.arrived && scene.tickF === 0) {
      msg = {
        watch: narrow ? 'A painted crater. One trip.' : 'A painted crater. One trip around Earth.',
        spin: narrow ? 'Same trip - watch the arrow.' : 'Same trip - now watch the arrow on the Moon.',
        still: '',
        match: narrow ? 'Two bars: trip and turn.' : 'Two bars: one counts the trip, one the turn.',
        sunlit: narrow ? 'The Sun lights one half.' : 'The Sun lights one half. Watch it travel.',
      }[st.id] || '';
    } else if (scene.arrived) {
      msg = {
        watch: narrow ? 'One trip - crater stays put.' : 'One whole trip - the crater stayed in the middle.',
        spin: narrow ? 'One turn in one trip - a match.' : 'One full turn in one full trip - a perfect match.',
        still: '',
        match: narrow ? 'Both end together - the face stays.' : 'Trip and turn finish together. The face stays.',
        sunlit: narrow ? 'Sunlight visits every side.' : 'Sunlight visited every side - even the far side.',
      }[st.id] || '';
    } else {
      msg = 'Following the Moon...';
    }
    caption = '1 tick = 1 day';
    captionLight = true;
  } else if (st.scene === 'phasesRow') {
    const tick = Math.min(scene.tickF, TICKS_PER_TRIP);
    const n = 8;
    const rowY = box.cy - 6;
    for (let i = 0; i < n; i++) {
      const t = (TICKS_PER_TRIP / n) * i;
      if (t <= tick + 0.001) {
        const x = 34 + ((SW - 68) / (n - 1)) * i;
        drawPhaseGlyph(x, rowY, 13, t, 80 + i);
      }
    }
    // labels under the two anchors
    sctx.save(); sctx.font = '600 14px system-ui, sans-serif';
    const nw = sctx.measureText('new').width, fw = sctx.measureText('full').width;
    sctx.restore();
    inkText(sctx, 'new', 34 - nw / 2, rowY + 32, 14);
    noteText('newLab', 'new', 34 - nw / 2, rowY + 32, 14);
    const fullX = 34 + ((SW - 68) / (n - 1)) * 4;
    inkText(sctx, 'full', fullX - fw / 2, rowY + 32, 14);
    noteText('fullLab', 'full', fullX - fw / 2, rowY + 32, 14);
    // the month counter
    const night = Math.min(29, Math.floor(tick * PHASE_MONTH_DAYS / TICKS_PER_TRIP));
    fitCaption('counter', `night ${night} of about 29.5`, 16, box.availH + (SH < 280 ? 12 : 6), 14);
    // sun reminder at the left edge (bottom-right on short stages: the row owns the left)
    // r5: rays also dodge the 'new' label, whose ink box reaches the ray x-range
    drawSunRays(box, { sunLabAtRight: true, rowY, labelBands: [[rowY + 32 - 18, rowY + 32 + 8]] });
    msg = scene.arrived
      ? (innerWidth <= 420 ? 'Same Moon - only our view changes.' : 'Same Moon, same light - only our view changed.')
      : scene.tickF === 0
        ? (innerWidth <= 420 ? 'One month of moons.' : 'One month of moons. Sunlight from the left.')
        : 'The month is running...';
    caption = 'the shape never changes - our view of the sunlit half does';
  } else if (st.scene === 'transferScene') {
    // one Earth, two friends on opposite sides, the same Moon overhead
    const gcx = box.cx, gcy = box.cy + 16, gr = Math.min(SW, box.availH - STAGE_TOP) * 0.22;
    sctx.save();
    sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.8; sctx.fillStyle = palette.sky;
    inkCircle(sctx, gcx, gcy, gr, 90, 1.4);
    sctx.fill();
    sctx.restore();
    noteRect('globeArt', gcx - gr - 2, gcy - gr - 2, gcx + gr + 2, gcy + gr + 2);
    // two friends: left and right of the globe
    const drawKid = (x, y, seed) => {
      sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.5;
      inkCircle(sctx, x, y - 8, 4, seed, 0.5);
      inkLine(sctx, x, y - 4, x, y + 8, seed + 1, 0.4);
      inkLine(sctx, x, y + 8, x - 5, y + 16, seed + 2, 0.4);
      inkLine(sctx, x, y + 8, x + 5, y + 16, seed + 3, 0.4);
      sctx.restore();
      noteRect(`kid${seed}`, x - 7, y - 13, x + 7, y + 17);
    };
    drawKid(gcx - gr - 26, gcy, 91);
    drawKid(gcx + gr + 26, gcy, 95);
    // the Moon overhead, crater facing down toward ALL of Earth
    const moonY = STAGE_TOP + 20;
    drawMoonDisc(gcx, moonY, 14, 99, 'locked', TICKS_PER_TRIP / 4, true);
    sctx.save(); sctx.setLineDash([2, 6]); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.1;
    inkLine(sctx, gcx - 10, moonY + 12, gcx - gr - 22, gcy - 14, 101, 0.4);
    inkLine(sctx, gcx + 10, moonY + 12, gcx + gr + 22, gcy - 14, 102, 0.4);
    sctx.setLineDash([]); sctx.restore();
    // the letter
    if (scene.letterRead) {
      const lx = gcx + gr + 26, ly = gcy - 34;
      sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
      sctx.strokeRect(lx - 13, ly - 9, 26, 18);
      inkLine(sctx, lx - 13, ly - 9, lx, ly + 2, 103, 0.3);
      inkLine(sctx, lx + 13, ly - 9, lx, ly + 2, 104, 0.3);
      sctx.restore();
      noteRect('letterArt', lx - 14, ly - 10, lx + 14, ly + 10);
    }
    msg = scene.letterRead
      ? (innerWidth <= 420 ? 'The letter: "we see the far side."' : 'The letter says: "we only see the far side here."')
      : (innerWidth <= 420 ? 'Two friends, two sides, one Moon.' : 'Two friends, two sides of Earth - and one Moon.');
    caption = 'one Moon, one whole Earth underneath it';
  }

  const shortStage = SH < 280;
  if (msg) fitCaption('message', msg, 16, 26, 14);
  fitCaption('caption', caption, captionLight ? 14 : 16, box.availH + (shortStage ? 30 : 22), 14, box.availH + (shortStage ? 58 : 56), captionLight ? 400 : 600); // wide too: two lines fit below the readout without lifting into its row
  markActed();
}

function drawCover(box) {
  // the cover owns its geometry (gate Nov 21: stageBox's cy squashes short stages)
  // round 3 (gate Nov 21): a real night - sky gradient, layered hills, a big low
  // modeled Moon with terminator and craters, moonlight pooling on the ground,
  // and a modeled observer in silhouette with a moonlit rim. Composed in stage
  // coordinates so the subject stays large on a 320x568 phone.
  const groundY = Math.min(box.availH - 18, box.availH * 0.62);
  const cx = box.cx;
  // night sky (only down to the ground; the strip below keeps the page's paper
  // so the caption stays readable in both themes)
  const sky = sctx.createLinearGradient(0, 0, 0, groundY + 4);
  sky.addColorStop(0, '#1f2542'); sky.addColorStop(0.72, '#3a3f66'); sky.addColorStop(1, '#5c5470');
  sctx.save(); sctx.fillStyle = sky;
  sctx.beginPath(); sctx.rect(0, 0, SW, groundY + 4); sctx.fill(); sctx.restore();
  // stars: sparkles and dust, only in the sky
  sctx.save(); sctx.strokeStyle = '#e9e4f2'; sctx.fillStyle = '#e9e4f2';
  for (let i = 0; i < 14; i++) {
    const x = 14 + hash(i + 11) * (SW - 28), y = 6 + hash(i + 30) * Math.max(10, groundY - 26);
    sctx.globalAlpha = 0.35 + hash(i + 77) * 0.5;
    if (hash(i + 51) > 0.6) {
      sctx.lineWidth = 1.2;
      sctx.beginPath(); sctx.moveTo(x - 2.6, y); sctx.lineTo(x + 2.6, y);
      sctx.moveTo(x, y - 2.6); sctx.lineTo(x, y + 2.6); sctx.stroke();
    } else { sctx.beginPath(); sctx.arc(x, y, 0.9 + hash(i + 5), 0, 7); sctx.fill(); }
  }
  sctx.restore();
  // the Moon, modeled: warm glow, keyed body, painted craters, a shaded limb
  const moonR = Math.max(22, Math.min(120, (groundY - 16) * 0.42));
  const mx = cx + SW * 0.16, my = Math.max(moonR + 6, groundY * 0.45);
  const glow = sctx.createRadialGradient(mx, my, moonR * 0.6, mx, my, moonR * 2.1);
  glow.addColorStop(0, 'rgba(255,244,214,0.5)'); glow.addColorStop(1, 'rgba(255,244,214,0)');
  sctx.save(); sctx.fillStyle = glow;
  sctx.beginPath(); sctx.arc(mx, my, moonR * 2.1, 0, 7); sctx.fill(); sctx.restore();
  const body = sctx.createRadialGradient(mx - moonR * 0.35, my - moonR * 0.4, moonR * 0.1, mx, my, moonR);
  body.addColorStop(0, '#fff9e9'); body.addColorStop(0.75, '#f3e7cd'); body.addColorStop(1, '#ddcba9');
  sctx.fillStyle = body;
  sctx.beginPath(); sctx.arc(mx, my, moonR, 0, 7); sctx.fill();
  sctx.save(); sctx.beginPath(); sctx.arc(mx, my, moonR, 0, 7); sctx.clip();
  for (let i = 0; i < 5; i++) {
    const a = hash(200 + i) * 6.28, d = hash(300 + i) * moonR * 0.62;
    const kx = mx + Math.cos(a) * d, ky = my + Math.sin(a) * d;
    const kr = moonR * (0.07 + hash(400 + i) * 0.09);
    sctx.fillStyle = 'rgba(168,148,120,0.55)';
    sctx.beginPath(); sctx.ellipse(kx, ky, kr, kr * 0.82, 0, 0, 7); sctx.fill();
    sctx.strokeStyle = 'rgba(255,250,238,0.7)'; sctx.lineWidth = Math.max(0.8, moonR * 0.012);
    sctx.beginPath(); sctx.ellipse(kx - kr * 0.14, ky - kr * 0.16, kr * 0.86, kr * 0.7, 0, 3.4, 5.9); sctx.stroke();
  }
  // terminator: the lower-right limb falls into soft shade
  sctx.fillStyle = 'rgba(84,70,104,0.16)';
  sctx.beginPath(); sctx.arc(mx + moonR * 0.58, my + moonR * 0.52, moonR * 1.02, 0, 7); sctx.fill();
  sctx.restore();
  sctx.save(); sctx.strokeStyle = 'rgba(255,248,230,0.5)'; sctx.lineWidth = Math.max(1, moonR * 0.014);
  sctx.beginPath(); sctx.arc(mx, my, moonR, 0, 7); sctx.stroke(); sctx.restore();
  // layered hills for depth, cresting under the Moon
  sctx.save();
  sctx.fillStyle = '#332e49';
  sctx.beginPath(); sctx.moveTo(0, groundY - 10);
  sctx.quadraticCurveTo(SW * 0.22, groundY - 26, SW * 0.46, groundY - 11);
  sctx.quadraticCurveTo(SW * 0.7, groundY + 1, SW, groundY - 14);
  sctx.lineTo(SW, groundY); sctx.lineTo(0, groundY); sctx.closePath(); sctx.fill();
  sctx.fillStyle = '#272136';
  sctx.beginPath(); sctx.moveTo(0, groundY - 3);
  sctx.quadraticCurveTo(SW * 0.3, groundY - 14, SW * 0.58, groundY - 3);
  sctx.quadraticCurveTo(SW * 0.82, groundY + 6, SW, groundY - 4);
  sctx.lineTo(SW, groundY); sctx.lineTo(0, groundY); sctx.closePath(); sctx.fill();
  sctx.restore();
  // foreground terrain fills the panel below the crest (gate Nov 21: the scene
  // must fill the desktop panel, no dead band above the tagline). The crest
  // line, observer and sight line keep their shipped positions and angle.
  if (groundY < box.availH - 2) {
    const fg = sctx.createLinearGradient(0, groundY, 0, box.availH);
    fg.addColorStop(0, '#262134'); fg.addColorStop(1, '#171223');
    sctx.save(); sctx.fillStyle = fg;
    sctx.beginPath(); sctx.rect(0, groundY, SW, box.availH - groundY); sctx.fill();
    // moonlight sheen running down the slope from the pool
    const sheen = sctx.createLinearGradient(0, groundY, 0, box.availH);
    sheen.addColorStop(0, 'rgba(255,244,214,0.22)'); sheen.addColorStop(1, 'rgba(255,244,214,0)');
    sctx.fillStyle = sheen;
    sctx.beginPath();
    sctx.moveTo(mx - moonR * 0.55, groundY); sctx.lineTo(mx + moonR * 0.55, groundY);
    sctx.lineTo(mx + moonR * 0.9, box.availH); sctx.lineTo(mx - moonR * 0.9, box.availH);
    sctx.closePath(); sctx.fill();
    // foreground grass tufts and stones for near-field texture
    sctx.strokeStyle = '#4a4361'; sctx.lineWidth = 1.3;
    for (let i = 0; i < 8; i++) {
      const gx = 20 + hash(600 + i) * (SW - 40), gy = groundY + 12 + hash(620 + i) * (box.availH - groundY - 20);
      const gs = 2.5 + hash(640 + i) * 3;
      sctx.beginPath();
      sctx.moveTo(gx, gy); sctx.lineTo(gx - gs * 0.5, gy - gs);
      sctx.moveTo(gx, gy); sctx.lineTo(gx + gs * 0.4, gy - gs * 1.1);
      sctx.stroke();
    }
    sctx.fillStyle = '#332e49';
    for (let i = 0; i < 3; i++) {
      const sx2 = 30 + hash(660 + i) * (SW - 60), sy2 = groundY + 16 + hash(680 + i) * (box.availH - groundY - 24);
      sctx.beginPath(); sctx.ellipse(sx2, sy2, 4 + hash(690 + i) * 5, 2.5 + hash(695 + i) * 2.5, 0, 0, 7); sctx.fill();
    }
    sctx.restore();
  }
  // moonlight pooling on the ground
  const pool = sctx.createRadialGradient(mx, groundY + 2, 2, mx, groundY + 2, moonR * 1.1);
  pool.addColorStop(0, 'rgba(255,244,214,0.4)'); pool.addColorStop(1, 'rgba(255,244,214,0)');
  sctx.save(); sctx.fillStyle = pool;
  sctx.beginPath(); sctx.ellipse(mx, groundY + 2, moonR * 1.1, Math.max(4, moonR * 0.12), 0, 0, 7); sctx.fill();
  sctx.restore();
  // the ground line
  sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.8;
  inkLine(sctx, 16, groundY, SW - 16, groundY, 3, 1.8); sctx.restore();
  // the observer, modeled: night silhouette with a moonlit rim, looking up
  const H = Math.max(34, Math.min(150, groundY * 0.55));
  const ox = cx - SW * 0.2, oy = groundY;
  const u = H / 100;
  sctx.save(); sctx.translate(ox, oy);
  sctx.fillStyle = 'rgba(20,16,28,0.35)';
  sctx.beginPath(); sctx.ellipse(0, 1.5, 14 * u, 3 * u, 0, 0, 7); sctx.fill();
  sctx.fillStyle = '#241d31';
  sctx.beginPath(); sctx.rect(-7 * u, -34 * u, 5.4 * u, 34 * u); sctx.rect(1.6 * u, -34 * u, 5.4 * u, 34 * u); sctx.fill();
  sctx.beginPath();
  sctx.moveTo(-9.5 * u, -30 * u);
  sctx.quadraticCurveTo(-11 * u, -62 * u, -6 * u, -72 * u);
  sctx.quadraticCurveTo(0, -78 * u, 6 * u, -72 * u);
  sctx.quadraticCurveTo(11 * u, -62 * u, 9.5 * u, -30 * u);
  sctx.closePath(); sctx.fill();
  sctx.beginPath(); sctx.arc(3 * u, -84 * u, 8.5 * u, 0, 7); sctx.fill();
  // moonlit rim on the side facing the Moon
  sctx.strokeStyle = 'rgba(255,244,214,0.75)'; sctx.lineWidth = Math.max(1, 2.2 * u); sctx.lineCap = 'round';
  sctx.beginPath(); sctx.arc(3 * u, -84 * u, 9.3 * u, -0.9, 1.05); sctx.stroke();
  sctx.beginPath(); sctx.moveTo(6 * u, -72 * u);
  sctx.quadraticCurveTo(11 * u, -62 * u, 9.5 * u, -30 * u); sctx.stroke();
  sctx.restore();
  // sight line from the observer's eyes to the Moon
  sctx.save(); sctx.strokeStyle = 'rgba(233,228,242,0.6)'; sctx.lineWidth = 1.3; sctx.setLineDash([2, 7]);
  sctx.beginPath(); sctx.moveTo(ox + 10 * u, oy - 88 * u);
  sctx.lineTo(mx - moonR * 0.72, my + moonR * 0.52); sctx.stroke();
  sctx.setLineDash([]); sctx.restore();
  noteRect('coverMoon', mx - moonR, my - moonR, mx + moonR, my + moonR);
  fitCaption('caption', 'one face, always - here is why', 16, box.availH + 24, 14);
}


/* ---------- animation: on-demand, learner-started ---------- */
const TRIP_SECONDS = 7; // one 28-tick trip, calm pace
let lastWall = null, rafId = null;
function loopActive() { return scene && scene.playing && !reducedMotion; }
function tick(now) {
  rafId = null;
  if (!loopActive()) return;
  if (lastWall === null) lastWall = now;
  const dt = Math.min(0.1, (now - lastWall) / 1000);
  lastWall = now;
  scene.t += dt;
  scene.tickF += (dt / TRIP_SECONDS) * TICKS_PER_TRIP;
  if (scene.tickF >= TICKS_PER_TRIP) {
    scene.tickF = TICKS_PER_TRIP;
    scene.arrived = true;
    scene.playing = false;
  }
  draw();
  if (loopActive()) rafId = requestAnimationFrame(tick);
}
function startLoop() {
  scene.playing = true; lastWall = null;
  if (!rafId) rafId = requestAnimationFrame(tick);
}
function runTrip() {
  scene.tickF = 0; scene.arrived = false;
  if (reducedMotion) {
    // static equivalent: jump to the completed state at once
    scene.tickF = TICKS_PER_TRIP; scene.arrived = true;
    draw(); renderGuide(); return;
  }
  startLoop();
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
    lab.textContent = innerWidth <= 420 ? 'Answer below ↓' : 'Answer below to go on ↓';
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
  if (st.scene === 'system') {
    const labels = {
      watch: ['Watch one trip', 'Watch it again'],
      spin: ['Watch it turn', 'Watch it again'],
      still: ['Run the pretend Moon', 'Run it again'],
      match: ['Run the match', 'Run it again'],
      sunlit: ['Follow the sunlight', 'Follow it again'],
    };
    const pair = labels[st.id] || ['Watch one trip', 'Watch it again'];
    dock.appendChild(dockButton(scene.tickF > 0 || scene.arrived ? pair[1] : pair[0], () => {
      runTrip();
    }));
  } else if (st.scene === 'phasesRow') {
    dock.appendChild(dockButton(scene.tickF > 0 || scene.arrived ? 'Run the month again' : 'Run one month', () => {
      runTrip();
    }));
  } else if (st.scene === 'transferScene') {
    dock.appendChild(dockButton('Read the letter', () => {
      scene.letterRead = true;
    }, { pressed: scene.letterRead }));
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
    ? 'Read the letter first, then answer.'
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
  requestAnimationFrame(syncMoreCue); // after layout: the port may or may not scroll this step
}

/* Is there more of the guide below the fold? A clipped paragraph with no cue
   reads as a typo rather than as overflow, so the port says so out loud. */
function syncMoreCue() {
  const g = $('guide-content'), guide = $('guide');
  if (!g || !guide) return;
  const more = g.scrollHeight - g.scrollTop - g.clientHeight > 6;
  guide.dataset.more = more ? '1' : '0';
}
$('guide-content').addEventListener('scroll', syncMoreCue, { passive: true });
addEventListener('resize', syncMoreCue);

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

/* light by default; only a saved choice turns dark on (dark is a choice, never the device default) */
{
  let t = '';
  try { t = localStorage.getItem('theme') || ''; } catch (e) {}
  document.documentElement.dataset.theme = t;
  syncPalette(); draw();
}

/* The theme button and the About panel are real controls: they shipped in the
   markup with nothing wired to them, so both were dead on screen. The theme
   system itself was already here (saved choice applied at load) - this is the
   switch that was missing. */
{
  const btn = $('theme-toggle');
  const paint = () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    btn.setAttribute('aria-pressed', String(dark));
    btn.setAttribute('aria-label', dark ? 'Switch to light' : 'Switch to dark');
    btn.title = dark ? 'Switch to light' : 'Switch to dark';
    btn.textContent = dark ? '\u2600' : '\u263e';
  };
  paint();
  btn.addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    document.documentElement.dataset.theme = dark ? '' : 'dark';
    try { localStorage.setItem('theme', dark ? '' : 'dark'); } catch (e) {}
    paint(); syncPalette(); draw();
  });
  $('about-open').addEventListener('click', () => $('about').showModal());
  $('about-close').addEventListener('click', () => $('about').close());
}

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
    nextGone: $('next').classList.contains('gone'),
    nextText: $('next').textContent,
    cue: $('cue').hidden ? null : z.active,
    answersLocked: $('answers').classList.contains('locked'),
    dockLocked: $('scene-dock').classList.contains('locked'),
    transferChoice: journey.transferChoice,
    feedback: $('feedback').textContent,
    tickF: scene ? scene.tickF : null,
    arrived: scene ? !!scene.arrived : null,
    letterRead: scene ? !!scene.letterRead : null,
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
