// The Stored-Energy Lab (Batteries) - main app. Paper-and-ink scenes driven
// only by the learner: one active zone, honest arithmetic, calm motion;
// the honest limits stay visible.
import { AA_JOULES, bulbHours, DRIFT_MM_S, SNAIL_MM_S, VOLTA } from './model.js';
import {
  questions, transfer, teachback, STEP_COUNT, createJourney, reduceJourney,
} from './learning.js';

const $ = (id) => document.getElementById(id);
const sceneCanvas = $('scene');
const sctx = sceneCanvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const STEPS = [
  { id: 'cover', title: 'The Stored-Energy Lab',
    copy: 'A battery has no moving parts. How does it make a toy go - and why does the toy stop?',
    scene: 'cover' },
  { id: 'store', title: 'Where the go waits',
    copy: 'Nothing is plugged in, yet the fan can spin. Where does the go wait?',
    more: 'A battery carries its go in a store. Fill the store earlier and the go waits inside until you ask for it. One AA keeps about 15,000 joules - enough to light a small torch bulb for hours. The store is called chemical energy: go kept in the way tiny parts are arranged.',
    question: 'store', scene: 'store' },
  { id: 'path', title: 'The open gate',
    copy: 'The store is full, but the fan stays still. What does the go need to travel?',
    more: 'The store pushes only when there is a full path from one end back to the other: out one wire, through the fan, home by the other. A full path like this is called a circuit. Break the loop anywhere and everything stops - the go waits at the gap.',
    question: 'path', scene: 'path' },
  { id: 'drift', title: 'Fast news, slow feet',
    copy: 'The lamp lights at once - but how slowly does each tiny charge drift?',
    more: 'The wire is always full of charge. When the store pushes, every bit moves at once, so the news races down the wire at a good fraction of light speed - while each charge itself creeps at about a third of a millimetre per second, slower than a snail. The slow river of moving charge is called electric current.',
    question: 'drift', scene: 'drift' },
  { id: 'ends', title: 'Two different ends',
    copy: 'The two ends of a battery are different. What does the fan do when they swap?',
    more: 'Go leaves by one end and returns to the other. Flip the battery and the river runs backwards - the fan spins the other way. The ends are called terminals: plus (+) and minus (-). Volta built the first battery in 1800 from discs of zinc and copper; the volt, the unit of push, is named for him.',
    question: 'ends', scene: 'ends' },
  { id: 'empty', title: 'Nothing left to give',
    copy: 'The store is full and the loop is closed. What happens to the store when the motor runs?',
    more: 'A battery is a store, not a fountain. Every spin spends a little of the store; the push weakens as it empties, and it stops when nothing is left. A battery that is all spent is called a flat battery - a store with nothing left to give.',
    question: 'empty', scene: 'empty' },
  { id: 'transfer', title: 'Which store spins the car?', scene: 'shelf', transfer: true },
];

/* ---------- one active zone at a time ---------- */
function stepNeeds(st) {
  if (st.id === 'cover') return null;
  const action = {
    store: 'fill', path: 'close', drift: 'push',
    ends: 'flip', empty: 'run', transfer: 'try',
  }[st.id];
  return { action, question: st.transfer ? 'transfer' : st.question || null };
}
/* gated state is visual only: the Next control keeps its neutral label and takes
   not-ready styling (hidden, space reserved); no pre-action imperative renders anywhere. */
function questionDone(st) {
  const n = stepNeeds(st);
  if (!n || !n.question) return true;
  return n.question === 'transfer' ? journey.transferChoice !== null : journey.answers[st.question] !== undefined;
}
function zoneState(st) {
  const n = stepNeeds(st);
  if (!n) return { active: 'none', nextEnabled: true };
  if (!journey.acted[st.id]) return { active: 'scene', nextEnabled: false };
  if (!questionDone(st)) return { active: 'question', nextEnabled: false };
  return { active: 'done', nextEnabled: true };
}
function markActed() {
  const st = STEPS[journey.step];
  const n = stepNeeds(st);
  if (!n || journey.acted[st.id] || !scene) return;
  let ok = false;
  if (n.action === 'fill') ok = !!scene.filled;
  else if (n.action === 'close') ok = !!scene.closed;
  else if (n.action === 'push') ok = !!scene.pushed;
  else if (n.action === 'flip') ok = !!scene.flipped;
  else if (n.action === 'run') ok = !!scene.drained;
  else if (n.action === 'try') ok = !!scene.tried;
  if (ok) {
    journey = reduceJourney(journey, { type: 'acted', step: st.id });
    renderGuide();
  }
}

/* ---------- scene state ---------- */
let journey = createJourney();
let scene = null;
function makeScene(step) {
  const base = { id: step.scene, stepId: step.id, playing: false, t: 0, prog: 0 };
  if (step.scene === 'store') return { ...base, filled: false };
  if (step.scene === 'path') return { ...base, closed: false };
  if (step.scene === 'drift') return { ...base, pushed: false };
  if (step.scene === 'ends') return { ...base, flipped: false };
  if (step.scene === 'empty') return { ...base, drained: false };
  if (step.scene === 'shelf') return { ...base, tried: false };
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
let artTf = null; // {cx, cyActual, cyRef, k} while scene art draws under a fit-scale
const tfX = (x) => (artTf ? artTf.cx + (x - artTf.cx) * artTf.k : x);
const tfY = (y) => (artTf ? artTf.cyActual + (y - artTf.cyRef) * artTf.k : y);
function noteRect(name, x0, y0, x1, y1) {
  x0 = tfX(x0); x1 = tfX(x1); y0 = tfY(y0); y1 = tfY(y1);
  const cur = layoutMarks[name];
  layoutMarks[name] = cur
    ? { x0: Math.min(cur.x0, x0), y0: Math.min(cur.y0, y0), x1: Math.max(cur.x1, x1), y1: Math.max(cur.y1, y1) }
    : { x0, y0, x1, y1 };
}
function fitCaption(name, str, x, y, size, chip = false) {
  let s = size;
  let out = str;
  sctx.save();
  while (s > 9) {
    sctx.font = `600 ${s}px system-ui, sans-serif`;
    if (x + sctx.measureText(out).width <= SW - 8) break;
    s -= 1;
  }
  while (out.length > 4 && x + sctx.measureText(out).width > SW - 8) {
    out = out.slice(0, -5).trimEnd() + '…';
  }
  const w = sctx.measureText(out).width;
  sctx.restore();
  if (chip) {
    sctx.save(); sctx.fillStyle = palette.paper;
    sctx.fillRect(x - 3, y - s - 2, w + 6, s * 1.3 + 6);
    sctx.restore();
  }
  inkText(sctx, out, x, y, s);
  noteText(name, out, x, y, s);
}
function chipText(name, str, x, y, size, color) {
  sctx.save();
  sctx.font = `600 ${size}px system-ui, sans-serif`;
  const w = sctx.measureText(str).width;
  sctx.fillStyle = palette.paper;
  sctx.fillRect(x - 3, y - size - 2, w + 6, size * 1.3 + 6);
  sctx.restore();
  inkText(sctx, str, x, y, size, color);
  noteText(name, str, x, y, size);
}
function noteText(name, str, x, y, size, align = 'left') {
  const k = artTf ? artTf.k : 1;
  sctx.save();
  sctx.font = `600 ${size}px system-ui, sans-serif`;
  const w = sctx.measureText(str).width * k;
  sctx.restore();
  const x0 = align === 'center' ? x - w / 2 : x;
  noteRect(name, x0, y - size * k, x0 + w, y + size * 0.3 * k);
}

/* ---------- palette (read from the theme; copper is the pointing accent) ---------- */
const palette = { ink: '#2a2016', paper: '#f7f1e4', copper: '#9a4d1c', glow: '#e8b04a', zinc: '#8d949c' };
function syncPalette() {
  const cs = getComputedStyle(document.documentElement);
  palette.ink = cs.getPropertyValue('--ink').trim() || palette.ink;
  palette.paper = cs.getPropertyValue('--paper').trim() || palette.paper;
  palette.copper = cs.getPropertyValue('--copper').trim() || palette.copper;
  palette.glow = cs.getPropertyValue('--glow').trim() || palette.glow;
  palette.zinc = cs.getPropertyValue('--zinc').trim() || palette.zinc;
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

const STAGE_TOP = 40;
const TUNED_AH = 208; // the art + fixed chips were tuned for this availH (stage 300 with dock)
function stageBox() {
  const dockH = $('scene-dock').offsetHeight || 0;
  const availH = SH - dockH - 12 - 34;
  // short stages: draw in the tuned reference frame (centre cyRef) and scale the
  // whole frame - art AND fixed chips together - onto the actual centre, so the
  // tuned relative geometry (and its clearances) is preserved exactly
  const k = Math.min(1, availH / TUNED_AH);
  const cyActual = STAGE_TOP + (availH - STAGE_TOP) / 2;
  const cyRef = STAGE_TOP + (TUNED_AH - STAGE_TOP) / 2;
  return { availH, cx: SW / 2, cy: k < 1 ? cyRef : cyActual, cyActual, cyRef, k };
}

/* ---------- part-drawing helpers ---------- */
// a battery lying sideways: zinc-grey body, copper cap on the + end,
// a store gauge on the body, plus/minus marks once the ends are named
function drawBattery(x, y, w, h, storeFrac, flipped, showEnds, seed) {
  const nub = Math.max(4, w * 0.07);
  const bodyW = w - nub;
  const left = flipped ? x + nub : x;
  const right = flipped ? x + w : x + bodyW;
  sctx.save();
  // body (zinc jacket)
  sctx.fillStyle = palette.zinc;
  sctx.fillRect(left, y, bodyW, h);
  // copper cap on the + end
  sctx.fillStyle = palette.copper;
  const capW = bodyW * 0.28;
  if (flipped) sctx.fillRect(left, y, capW, h);
  else sctx.fillRect(right - capW, y, capW, h);
  // nub (the + bump)
  sctx.fillStyle = palette.copper;
  sctx.fillRect(flipped ? x : right, y + h * 0.28, nub, h * 0.44);
  sctx.restore();
  sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.5;
  inkLine(sctx, x, y, x + w, y, seed, 0.5);
  inkLine(sctx, x, y + h, x + w, y + h, seed + 1, 0.5);
  inkLine(sctx, left, y, left, y + h, seed + 2, 0.4);
  inkLine(sctx, right, y, right, y + h, seed + 3, 0.4);
  sctx.restore();
  // the store gauge: a window of charge on the zinc jacket
  if (storeFrac !== null) {
    const gx0 = left + bodyW * 0.42, gw = bodyW * 0.36, gh = h * 0.52, gy = y + h * 0.24;
    sctx.save();
    sctx.strokeStyle = palette.paper; sctx.lineWidth = 1;
    sctx.strokeRect(gx0, gy, gw, gh);
    sctx.fillStyle = palette.glow;
    sctx.fillRect(gx0 + 1, gy + gh * (1 - Math.max(0, storeFrac)) + 1, gw - 2, Math.max(0, (gh - 2) * storeFrac));
    sctx.restore();
  }
  if (showEnds) {
    const px = flipped ? x + nub + 10 : right - 10;
    const mx = flipped ? right - 12 : left + 14;
    inkText(sctx, '+', px, y - 6, 13, palette.copper);
    noteText('plusMark', '+', px, y - 6, 13);
    inkText(sctx, '-', mx, y - 6, 13, palette.ink);
    noteText('minusMark', '-', mx, y - 6, 13);
  }
  noteRect('batteryArt', x, y, x + w, y + h);
}

// a little fan: hub plus three blades at an angle; arcs mean "spinning"
function drawFan(cx, cy, r, angle, spinning) {
  sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
  inkCircle(sctx, cx, cy, r, 400 + Math.round(cx), 0.5);
  for (let k = 0; k < 3; k++) {
    const a = angle + (k * Math.PI * 2) / 3;
    inkLine(sctx, cx, cy, cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3), 401 + k, 0.4);
  }
  sctx.restore();
  sctx.save(); sctx.fillStyle = palette.ink;
  sctx.beginPath(); sctx.arc(cx, cy, 3, 0, 7); sctx.fill();
  sctx.restore();
  if (spinning) {
    sctx.save(); sctx.strokeStyle = palette.copper; sctx.lineWidth = 1.2;
    sctx.beginPath(); sctx.arc(cx, cy, r + 6, 0.3, 1.4); sctx.stroke();
    sctx.beginPath(); sctx.arc(cx, cy, r + 6, Math.PI + 0.3, Math.PI + 1.4); sctx.stroke();
    sctx.restore();
  }
  noteRect('fanArt', cx - r - 8, cy - r - 8, cx + r + 8, cy + r + 8);
}

// a lamp bulb; lit = warm glow circle
function drawLamp(cx, cy, r, lit) {
  if (lit) {
    sctx.save(); sctx.fillStyle = palette.glow;
    sctx.beginPath(); sctx.arc(cx, cy, r * 0.9, 0, 7); sctx.fill();
    sctx.restore();
  }
  sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
  inkCircle(sctx, cx, cy, r, 410 + Math.round(cx), 0.4);
  inkLine(sctx, cx - r * 0.5, cy + r, cx - r * 0.5, cy + r + 8, 411, 0.3);
  inkLine(sctx, cx + r * 0.5, cy + r, cx + r * 0.5, cy + r + 8, 412, 0.3);
  sctx.restore();
  noteRect('lampArt', cx - r - 2, cy - r - 2, cx + r + 2, cy + r + 10);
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

  if (box.k < 1) {
    sctx.save();
    sctx.translate(box.cx, box.cyActual); sctx.scale(box.k, box.k); sctx.translate(-box.cx, -box.cyRef);
    artTf = { cx: box.cx, cyActual: box.cyActual, cyRef: box.cyRef, k: box.k };
  }

  if (st.scene === 'store') {
    const bw = Math.min(150, SW * 0.34), bh = 46;
    const bx = box.cx - bw - 30, by = box.cy - bh / 2;
    const frac = scene.filled ? 1 : scene.prog;
    drawBattery(bx, by, bw, bh, frac, false, false, 420);
    const fanX = box.cx + 70, fanY = box.cy;
    drawFan(fanX, fanY, 24, scene.filled ? scene.prog * 10 : scene.prog * 0.2, scene.filled);
    // one loose wire, not yet a loop
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
    inkLine(sctx, bx + bw, by + bh / 2, fanX - 26, fanY, 421, 0.6);
    sctx.restore();
    noteRect('wireArt', bx + bw + 1, box.cy - 2, fanX - 34, box.cy + 2);
    if (scene.filled) {
      chipText('storeLab', 'the go sits in the store, waiting', 28, by + bh + 26, 11, palette.copper);
      msg = 'Full - and it keeps. Nothing is spent yet.';
    } else if (scene.prog > 0) {
      msg = 'Filling the store...';
    } else {
      msg = 'An empty store. Fill it.';
    }
    caption = `one AA keeps about ${(AA_JOULES / 1000).toFixed(0)},000 joules`;
  } else if (st.scene === 'path') {
    const bw = Math.min(130, SW * 0.3), bh = 44;
    const bx = 34, by = box.cy - bh / 2;
    drawBattery(bx, by, bw, bh, 1, false, false, 430);
    const fanX = SW - 80, fanY = box.cy;
    const spinning = scene.closed || scene.prog > 0.35;
    drawFan(fanX, fanY, 24, scene.prog * 14, spinning);
    // the loop: top wire (with a gap at the switch), right, bottom wire home
    const topY = by + bh / 2 - 30, gapX = box.cx;
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
    const gap = scene.prog < 0.35 ? 18 * (1 - scene.prog / 0.35) : 0;
    inkLine(sctx, bx + bw, by + bh / 2, gapX - 40, topY, 431, 0.6);
    inkLine(sctx, gapX - 40, topY, gapX - gap, topY, 432, 0.6);
    if (gap > 1) inkLine(sctx, gapX + gap, topY, fanX, topY, 433, 0.6);
    else inkLine(sctx, gapX, topY, fanX, topY, 433, 0.6);
    inkLine(sctx, fanX, topY, fanX, fanY - 26, 434, 0.6);
    inkLine(sctx, fanX, fanY + 26, fanX, by + bh + 24, 435, 0.6);
    inkLine(sctx, fanX, by + bh + 24, bx, by + bh + 24, 436, 0.6);
    inkLine(sctx, bx, by + bh + 24, bx, by + bh / 2, 437, 0.6);
    sctx.restore();
    noteRect('wireTopA', bx + bw + 1, topY - 2, gapX - 40, box.cy + 2);
    noteRect('wireTopB', gapX - 40, topY - 2, fanX - 34, topY + 2);
    noteRect('wireDropR', fanX - 2, fanY + 34, fanX + 2, by + bh + 24);
    noteRect('wireBottom', bx - 2, by + bh + 22, fanX - 2, by + bh + 26);
    noteRect('wireDropL', bx - 2, by + bh / 2 + 2, bx - 1, by + bh + 22);
    if (!scene.closed) {
      chipText('gapLab', 'the gap', gapX - 20, topY - 12, 11, palette.ink);
      msg = 'The go waits at the gap.';
    } else {
      chipText('loopLab', 'a full path: the go travels', 16, by + bh + 44, 11, palette.copper); // below the art: at (16,52) it crossed the message line under fit-scale (r3)
      msg = 'Close the loop and the go flows.';
    }
    caption = 'break the path anywhere - everything stops';
  } else if (st.scene === 'drift') {
    const wy = box.cy - 6;
    const x0 = 30, x1 = SW - 30;
    // the wire, already full of charge
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
    inkLine(sctx, x0, wy, x1, wy, 440, 0.6);
    sctx.restore();
    noteRect('wireArt', x0 - 4, wy - 4, x1 + 4, wy + 4);
    const lampX = x1 - 26, lampY = wy - 34;
    // the news: a fast copper pulse along the wire in the first beat
    const pulse = Math.min(1, scene.prog * 3);
    const lit = scene.prog > 0.28 || scene.pushed;
    drawLamp(lampX, lampY, 10, lit);
    inkLine(sctx, lampX, lampY + 10, lampX, wy, 441, 0.3);
    // charges: creep slowly; the pulse highlight races ahead
    const dots = Math.floor((x1 - x0) / 26);
    for (let i = 0; i <= dots; i++) {
      const baseX = x0 + 8 + i * 26;
      const creep = scene.pushed ? 6 : scene.prog * 6; // slow drift
      const dx = baseX + creep;
      const pulseX = x0 + (x1 - x0) * pulse;
      const near = Math.abs(dx - pulseX) < 30 && pulse < 1;
      sctx.save(); sctx.fillStyle = near ? palette.copper : palette.ink;
      sctx.beginPath(); sctx.arc(dx, wy, near ? 3.4 : 2.6, 0, 7); sctx.fill();
      sctx.restore();
    }
    if (scene.pushed) {
      chipText('newsLab', 'the news: arrives almost at once', 28, box.cy + 26, 11, palette.copper);
      chipText('driftLab', 'each charge: creeps slower than a snail', 28, box.cy + 44, 11, palette.ink);
      msg = 'The lamp lit - and no charge has arrived.';
    } else if (scene.prog > 0.28) {
      msg = 'The lamp is lit - the charges have barely moved.';
    } else {
      msg = 'A wire full of charge. Send the push.';
    }
    caption = `real drift: ~${DRIFT_MM_S} mm/s; a snail does ${SNAIL_MM_S} mm/s`;
  } else if (st.scene === 'ends') {
    const bw = Math.min(220, Math.max(110, SW * 0.26));
    const bh = Math.max(44, bw * 0.32);
    const bx = Math.max(30, SW * 0.1), by = box.cy - bh / 2;
    const flip = scene.flipped ? 1 : scene.prog;
    drawBattery(bx, by, bw, bh, 0.8, flip > 0.5, true, 450);
    const fanX = SW - Math.max(70, SW * 0.14), fanY = box.cy;
    const dir = flip > 0.5 ? -1 : 1;
    const spinning = scene.flipped || scene.prog > 0.5;
    drawFan(fanX, fanY, Math.max(20, SW * 0.032), dir * scene.prog * 10, spinning);
    if (scene.flipped) {
      chipText('termLab', 'the ends are different: plus and minus', 28, by + bh + 30, 11, palette.copper);
      msg = 'Same store, flipped: the river runs backwards.';
    } else {
      msg = 'Flip the battery. Watch the fan turn.';
    }
    caption = `the first battery: Volta's pile, ${VOLTA.year}`;
  } else if (st.scene === 'empty') {
    const bw = Math.min(140, SW * 0.32), bh = 44;
    const bx = 40, by = box.cy - bh / 2;
    const frac = 1 - (scene.drained ? 1 : scene.prog);
    drawBattery(bx, by, bw, bh, frac, false, false, 460);
    const fanX = SW - 90, fanY = box.cy;
    const speed = Math.max(0, 14 * (1 - scene.prog));
    const spinning = scene.prog > 0 && frac > 0.02;
    drawFan(fanX, fanY, 24, scene.t * speed, spinning);
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
    inkLine(sctx, bx + bw, by + bh / 2, fanX - 26, fanY, 461, 0.6);
    inkLine(sctx, bx, by + bh / 2, bx, by + bh + 22, 462, 0.6);
    inkLine(sctx, bx, by + bh + 22, fanX, by + bh + 22, 463, 0.6);
    inkLine(sctx, fanX, fanY + 26, fanX, by + bh + 22, 464, 0.6);
    sctx.restore();
    noteRect('wireTop', bx + bw + 1, box.cy - 2, fanX - 34, box.cy + 2);
    noteRect('wireDropL', bx - 2, by + bh / 2 + 2, bx - 1, by + bh + 20);
    noteRect('wireBottom', bx - 2, by + bh + 21, fanX - 2, by + bh + 24);
    noteRect('wireDropR', fanX - 2, fanY + 34, fanX + 2, by + bh + 22);
    if (scene.drained) {
      chipText('flatLab', 'a flat battery: an empty store', 16, by + bh + 40, 11, palette.copper); // below the art: at (16,52) it crossed the message line under fit-scale (r3)
      msg = 'All spent. The fan slowed, then stopped.';
    } else if (scene.prog > 0) {
      msg = 'Spin by spin, the store empties.';
    } else {
      msg = 'A full store, a closed loop. Run it.';
    }
    caption = 'every spin spends a little of the store';
  } else if (st.scene === 'shelf') {
    const sy = box.cy - 10;
    const items = [
      { x: box.cx - Math.min(110, SW * 0.26), kind: 'candle' },
      { x: box.cx, kind: 'battery' },
      { x: box.cx + Math.min(110, SW * 0.26), kind: 'apple' },
    ];
    // the shelf line
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.5;
    inkLine(sctx, 26, sy + 34, SW - 26, sy + 34, 470, 0.6);
    sctx.restore();
    noteRect('shelfArt', 22, sy + 36, SW - 22, sy + 40);
    items.forEach((it) => {
      if (it.kind === 'candle') {
        sctx.save(); sctx.fillStyle = palette.paper; sctx.fillRect(it.x - 7, sy - 6, 14, 40);
        sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.3;
        inkLine(sctx, it.x - 7, sy - 6, it.x - 7, sy + 34, 471, 0.3);
        inkLine(sctx, it.x + 7, sy - 6, it.x + 7, sy + 34, 472, 0.3);
        inkLine(sctx, it.x - 7, sy - 6, it.x + 7, sy - 6, 473, 0.3);
        sctx.restore();
        sctx.save(); sctx.fillStyle = palette.glow;
        sctx.beginPath(); sctx.ellipse(it.x, sy - 14, 4, 7, 0, 0, 7); sctx.fill();
        sctx.restore();
        noteRect('candleArt', it.x - 10, sy - 24, it.x + 10, sy + 36);
      } else if (it.kind === 'battery') {
        drawBattery(it.x - 26, sy + 2, 52, 30, 0.85, false, false, 474);
      } else {
        sctx.save(); sctx.fillStyle = palette.copper;
        sctx.beginPath(); sctx.arc(it.x, sy + 16, 13, 0, 7); sctx.fill();
        sctx.restore();
        sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.2;
        inkLine(sctx, it.x, sy + 4, it.x + 4, sy - 4, 475, 0.3);
        sctx.restore();
        noteRect('appleArt', it.x - 15, sy - 6, it.x + 15, sy + 30);
      }
    });
    // the toy car, waiting for a store it can eat
    const carX = box.cx, carY = sy + 62;
    const roll = scene.tried ? 46 : scene.prog * 46;
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
    sctx.strokeRect(carX - 26 + roll, carY - 14, 52, 16);
    sctx.fillStyle = palette.ink;
    sctx.beginPath(); sctx.arc(carX - 14 + roll, carY + 5, 4, 0, 7); sctx.fill();
    sctx.beginPath(); sctx.arc(carX + 14 + roll, carY + 5, 4, 0, 7); sctx.fill();
    sctx.restore();
    noteRect('carArt', carX - 30, carY - 18, carX + 78, carY + 10);
    if (scene.tried) {
      fitCaption('carLab', 'only the battery feeds a motor', 16, sy - 40, 11, true); // above the shelf: (16,52) crossed the message line and sy+92 the caption under fit-scale (r3)
      msg = 'The car rolls. The others cannot feed a motor.';
    } else {
      msg = 'A candle, a battery, an apple. Try the battery.';
    }
    caption = 'a motor eats go that travels as moving charge';
  }

  if (artTf) { sctx.restore(); artTf = null; }
  if (msg) fitCaption('message', msg, 16, 26, 14);
  fitCaption('caption', caption, 16, box.availH + 24, 12);
  markActed();
}

function drawCover(box) {
  const { cx, cy } = box;
  // a battery standing tall, its store window full, a fan beside it
  const bw = 56, bh = Math.min(110, box.availH * 0.5);
  const bx = cx - 76, by = cy - bh / 2;
  // upright battery: copper cap on top, zinc body
  sctx.save();
  sctx.fillStyle = palette.zinc;
  sctx.fillRect(bx, by + 12, bw, bh - 12);
  sctx.fillStyle = palette.copper;
  sctx.fillRect(bx, by + 12, bw, (bh - 12) * 0.3);
  sctx.fillRect(bx + bw / 2 - 7, by, 14, 12);
  sctx.restore();
  sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.6;
  inkLine(sctx, bx, by + 12, bx, by + bh, 480, 0.5);
  inkLine(sctx, bx + bw, by + 12, bx + bw, by + bh, 481, 0.5);
  inkLine(sctx, bx, by + 12, bx + bw, by + 12, 482, 0.5);
  inkLine(sctx, bx, by + bh, bx + bw, by + bh, 483, 0.5);
  sctx.restore();
  // store window
  sctx.save();
  sctx.strokeStyle = palette.paper; sctx.lineWidth = 1;
  sctx.strokeRect(bx + bw * 0.3, by + bh * 0.52, bw * 0.4, bh * 0.34);
  sctx.fillStyle = palette.glow;
  sctx.fillRect(bx * 1 + bw * 0.3 + 1, by + bh * 0.52 + 1, bw * 0.4 - 2, bh * 0.34 - 2);
  sctx.restore();
  noteRect('coverBattery', bx - 4, by - 4, bx + bw + 4, by + bh + 4);
  // waiting fan
  drawFan(cx + 64, cy + 8, 22, 0.6, false);
  // a quiet wire between them, unconnected
  sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.3;
  inkLine(sctx, bx + bw, by + bh - 8, cx + 40, cy + 24, 484, 0.6);
  sctx.restore();
  noteRect('coverWire', bx + bw, cy + 18, cx + 42, cy + 28);
  fitCaption('caption', 'stored go, waiting to travel', 16, box.availH + 24, 12);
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
  const DUR = { store: 2.2, path: 2.6, drift: 3.2, ends: 2.2, empty: 3.4, shelf: 2.4 }[st.scene] || 1;
  scene.prog = Math.min(1, scene.t / DUR);
  if (scene.prog >= 1) {
    scene.playing = false;
    if (st.scene === 'store') scene.filled = true;
    else if (st.scene === 'path') scene.closed = true;
    else if (st.scene === 'drift') scene.pushed = true;
    else if (st.scene === 'ends') scene.flipped = true;
    else if (st.scene === 'empty') scene.drained = true;
    else if (st.scene === 'shelf') scene.tried = true;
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
  if (!scene) return;
  scene.prog = 1;
  const st = STEPS[journey.step];
  if (st.scene === 'store') scene.filled = true;
  else if (st.scene === 'path') scene.closed = true;
  else if (st.scene === 'drift') scene.pushed = true;
  else if (st.scene === 'ends') scene.flipped = true;
  else if (st.scene === 'empty') scene.drained = true;
  else if (st.scene === 'shelf') scene.tried = true;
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
    lab.textContent = 'Answer to go on';
    dock.appendChild(lab);
    [...dock.querySelectorAll('button')].forEach((b) => {
      b.classList.add('not-ready'); b.inert = true; b.setAttribute('aria-hidden', 'true');
    });
  }
}
function buildDock() {
  const dock = $('scene-dock');
  dock.innerHTML = '';
  if (!scene) return;
  const st = STEPS[journey.step];
  const rerun = () => { scene.t = 0; scene.prog = 0; startLoop(); };
  const buttons = {
    store: ['Fill the store', 'Fill it again', 'filled'],
    path: ['Close the loop', 'Close it again', 'closed'],
    drift: ['Send the push', 'Send it again', 'pushed'],
    ends: ['Flip the battery', 'Flip it back', 'flipped'],
    empty: ['Run the motor', 'Run it again', 'drained'],
    shelf: ['Try the battery', 'Try it again', 'tried'],
  }[st.scene];
  if (buttons) {
    dock.appendChild(dockButton(scene[buttons[2]] ? buttons[1] : buttons[0], () => { scene[buttons[2]] = false; rerun(); }, { pressed: scene[buttons[2]] }));
  }
  finishDock(dock);
}

/* ---------- journey rendering ---------- */
const answerEls = [];
let replayStep = -1;
let sheetAlignTimer = 0;
function schedulePreTapAlign() {
  clearTimeout(sheetAlignTimer);
  // #guide-content's transform transition (350ms) means rects measured on entry
  // still carry the settled translation; wait it out unless motion is reduced.
  // Re-run twice after the first pass: late layout (fonts, bar growth) can shift
  // rows, and the at-rest state must still hold when the gate screenshots (r2.6).
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gaps = reduced ? [0, 250, 450] : [400, 400, 400];
  const run = () => { alignPreTapSheet(); if (gaps.length) sheetAlignTimer = setTimeout(run, gaps.shift()); };
  const first = gaps.shift();
  if (first === 0) run(); else sheetAlignTimer = setTimeout(run, first);
}
// late font loading shifts rows after the timed passes; re-fold when fonts settle
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => alignPreTapSheet());
if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => alignPreTapSheet());
function alignPreTapSheet() {
  const sheet = $('sheet');
  if (!sheet || getComputedStyle(sheet).display === 'contents') return;
  if ($('workshop').classList.contains('settled')) return;
  const q = document.querySelector('#answers .question');
  const a1 = document.querySelector('#answers button');
  if (!q || !a1) return;
  const copyEl = $('step-copy');
  if (copyEl) copyEl.style.display = ''; // each step re-earns its copy; it yields again below if it cannot fit
  /* Gate ruling (SS r2.6, Nov 20): at rest the heading sits fully below the card,
     question + answer 1 are fully visible, and the fold falls BETWEEN rows or in
     clear space - no text line and no button box crosses a scrollport edge.
     Model: rest at scroll 0 (heading always at the port top, fully visible), and
     end the scrollport in the clear space after the last answer that fits whole
     above the bar (--sheetB). Rows past the fold are clipped whole, never sliced. */
  const prev = sheet.scrollTop;
  const bar = $('journey-controls').getBoundingClientRect().top;
  const rows = [...document.querySelectorAll('#answers button'), $('feedback')].filter(Boolean); /* v8: the feedback row counts for the fold - a revisited answered step must not clip it */
  // largest k (1-based answer index) whose button bottom clears the bar by >=8px;
  // answer 1 is mandatory: if even it misses, keep it anyway (CSS owns the fit).
  const applyFold = (margin) => {
    sheet.scrollTop = 0;
    let fold = a1.getBoundingClientRect().bottom;
    for (let k = 1; k < rows.length; k++) {
      const b = rows[k].getBoundingClientRect().bottom;
      if (b <= bar - margin) fold = b; else break;
    }
    const portBottom = Math.min(bar - margin, fold + 16); /* v5: +16 so the port fully contains the last row's margins and the guide padding - scrollHeight <= clientHeight, no rest-state scrollbar */
    sheet.style.setProperty('--sheetB', Math.max(96, Math.round(innerHeight - portBottom)) + 'px');
  };
  applyFold(8);
  // mandatory check: heading + question + answer 1 fully inside the port
  // (copy may be display:none on short screens - only visible rows count.)
  const okRow = (el) => { const b = el.getBoundingClientRect(); const p = sheet.getBoundingClientRect(); return b.top >= p.top - 1 && b.bottom <= p.bottom + 1; };
  let must = [$('step-title'), $('step-copy'), q, a1].filter((el) => el && el.getBoundingClientRect().height > 0);
  if (!must.every(okRow) && copyEl && copyEl.getBoundingClientRect().height > 0) {
    // copy yields when it cannot fit (same trade as the short-band CSS yield):
    // heading + question + answer 1 fully visible is the minimum (gate r2.6).
    copyEl.style.display = 'none';
    applyFold(8);
    must = [$('step-title'), q, a1].filter((el) => el && el.getBoundingClientRect().height > 0);
  }
  if (!must.every(okRow)) applyFold(1); // tight-margin retry: fold one row higher
  if (!must.every(okRow)) {
    // content taller than the port at this viewport: last resort, end the port at
    // the bar itself and settle at the smallest scroll that keeps title + q + a1 whole
    sheet.style.setProperty('--sheetB', Math.max(96, Math.round(innerHeight - bar)) + 'px');
    const E2 = sheet.getBoundingClientRect().top;
    const sMin = Math.max(0, Math.ceil(a1.getBoundingClientRect().bottom - bar - 1));
    const sMax = Math.floor($('step-title').getBoundingClientRect().top - E2 + 1);
    if (sMin <= sMax) sheet.scrollTop = sMin; else sheet.scrollTop = Math.max(0, sMax);
  } else {
    sheet.scrollTop = 0;
  }
  if (Math.abs(sheet.scrollTop - prev) > 1) sheet.dispatchEvent(new Event('scroll'));
}
function renderGuide() {
  const st = STEPS[journey.step];
  const zone = zoneState(st);
  const settled = zone.active === 'question' || zone.active === 'done';
  $('step-copy').classList.toggle('settled', settled);
  $('workshop').classList.toggle('settled', settled);
  const sheet = $('sheet');
  if (sheet && sheet.scrollTop) sheet.scrollTop = 0;
  const rp = $('replay');
  if (rp) {
    if (replayStep !== journey.step) { $('workshop').classList.remove('replay'); rp.textContent = 'Show it again'; rp.setAttribute('aria-label', 'Show it again'); }
    rp.onclick = () => {
      const on = $('workshop').classList.toggle('replay');
      replayStep = on ? journey.step : -1;
      rp.textContent = on ? 'Back to the question' : 'Show it again'; rp.setAttribute('aria-label', rp.textContent);
    };
  }
  $('step-title').textContent = st.title;
  const isTransfer = !!st.transfer;
  $('step-copy').textContent = isTransfer
    ? 'Three stores on the shelf - each one can take a turn on the car.'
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
    q.choices.forEach((c, i) => {
      const b = document.createElement('button');
      b.textContent = c;
      b.className = 'answer-enter';
      const chipNr = zone.active === 'scene' || (isTransfer ? !!journey.transferFeedback : journey.answers[st.question] !== undefined);
      b.classList.toggle('not-ready', chipNr); b.inert = chipNr;
      if (chipNr) b.setAttribute('aria-hidden', 'true');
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
  const prog = $('progress');
  prog.innerHTML = '';
  for (let i = 0; i < STEP_COUNT; i++) {
    const d = document.createElement('span');
    if (i === journey.step) d.className = 'here';
    prog.appendChild(d);
  }
  const backNr = journey.step === 0;
  $('back').classList.toggle('not-ready', backNr); $('back').inert = backNr;
  if (backNr) $('back').setAttribute('aria-hidden', 'true'); else $('back').removeAttribute('aria-hidden');
  const next = $('next');
  const nextNr = !zone.nextEnabled;
  next.classList.toggle('not-ready', nextNr); next.inert = nextNr;
  if (nextNr) next.setAttribute('aria-hidden', 'true'); else next.removeAttribute('aria-hidden');
  if (journey.step === 0) next.innerHTML = 'Start learning <span aria-hidden="true">→</span>';
  else if (journey.step === STEP_COUNT - 1) next.innerHTML = 'Begin again <span aria-hidden="true">↺</span>';
  else next.innerHTML = 'Next <span aria-hidden="true">→</span>';
  const scroller = () => { const sh = $('sheet'); return (sh && getComputedStyle(sh).display !== 'contents') ? sh : $('guide-content'); };
  if (fb) { $('feedback').scrollIntoView({ block: 'nearest' }); const gp = scroller(); gp.scrollTop = Math.min(gp.scrollTop + 10, gp.scrollHeight); }
  else { scroller().scrollTop = 0; }
  $('workshop').dataset.zone = zone.active;
  fit();
  $('step-title').focus({ preventScroll: true });
  buildDock();
  draw();
  schedulePreTapAlign();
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
$('reset').addEventListener('click', () => go('reset'));
function reflectTheme() {
  const paper = document.documentElement.dataset.theme === 'paper';
  $('theme').setAttribute('aria-pressed', String(paper));
  $('theme').textContent = paper ? '☾' : '☀';
  $('theme').setAttribute('aria-label', paper ? 'Use dark theme' : 'Use paper theme');
}
$('theme').addEventListener('click', () => {
  const root = document.documentElement;
  const paper = root.dataset.theme === 'paper';
  root.dataset.theme = paper ? '' : 'paper';
  try { localStorage.setItem('se-theme', paper ? 'dark' : 'paper'); } catch (e) {}
  reflectTheme();
  syncPalette(); draw();
});
reflectTheme();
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
    nextDisabled: $('next').classList.contains('not-ready'),
    nextText: $('next').textContent,
    cue: $('cue').hidden ? null : z.active,
    answersLocked: $('answers').classList.contains('locked'),
    dockLocked: $('scene-dock').classList.contains('locked'),
    transferChoice: journey.transferChoice,
    feedback: $('feedback').textContent,
    filled: scene ? !!scene.filled : null,
    closed: scene ? !!scene.closed : null,
    pushed: scene ? !!scene.pushed : null,
    flipped: scene ? !!scene.flipped : null,
    drained: scene ? !!scene.drained : null,
    tried: scene ? !!scene.tried : null,
    prog: scene ? scene.prog : null,
    aaJoules: AA_JOULES,
    bulbHours: bulbHours(),
    layout: { ...layoutMarks },
    dockRect: dockCanvasRect(),
    sceneSize: { w: SW, h: SH },
    domRects: (() => {
      const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x0: b.left, y0: b.top, x1: b.right, y1: b.bottom }; };
      const ans = document.querySelectorAll('#answers button');
      return {
        dock: r($('scene-dock')),
        stepTitle: r($('step-title')),
        stepCopy: r($('step-copy')),
        feedback: r($('feedback')),
        guidePort: (() => {
          const sh = $('sheet');
          if (sh && getComputedStyle(sh).display !== 'contents') {
            const sr = r(sh); const bar = r($('journey-controls'));
            return { x0: sr.x0, y0: sr.y0, x1: sr.x1, y1: Math.min(sr.y1, bar.y0) };
          }
          return r($('guide-content'));
        })(),
        settled: $('workshop').classList.contains('settled'),
        bar: r($('journey-controls')),
        lastAnswer: ans.length ? r(ans[ans.length - 1]) : null,
        viewport: { w: innerWidth, h: innerHeight },
      };
    })(),
  };
}


/* Desktop keyboard journey (standing rule): Right/Space = next, Left = back at >=900px.
   Gated Next stays gated; ignored in inputs/buttons/dialogs and with modifiers. */
window.addEventListener('keydown', (e) => {
  if (innerWidth < 900 || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.tagName === 'BUTTON' || t.isContentEditable)) return;
  if (document.querySelector('dialog[open]')) return;
  const fire = (id) => { const b = $(id); if (b && !b.classList.contains('not-ready')) { e.preventDefault(); b.click(); } };
  if (e.key === 'ArrowRight' || e.key === ' ') fire('next');
  else if (e.key === 'ArrowLeft') fire('back');
});

/* ---------- go ---------- */
syncPalette();
enterScene();
renderGuide();
fit();
