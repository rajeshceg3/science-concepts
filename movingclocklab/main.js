// The Moving-Clock Lab - main app. Charcoal-and-ink scenes driven only by
// model.js. One active zone at a time; calm main view; learner-started
// motion; the honest limits stay visible.
import { makeClock, flashAt, gamma } from './model.js';
import {
  questions, transfer, teachback, STEP_COUNT, createJourney, reduceJourney,
} from './learning.js';

const $ = (id) => document.getElementById(id);
const sceneCanvas = $('scene');
const sctx = sceneCanvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const STEPS = [
  { id: 'cover', title: 'How can both clocks be right?',
    copy: 'Hi, I am your clock coach! Two clocks, built alike. One stays home, one rides very fast. When they meet, they disagree. How can both be right?',
    scene: 'cover' },
  { id: 'still', title: 'What makes a flash of light a clock?',
    copy: 'Our clock is a flash of light bouncing between two mirrors. Flash up, flash down: one tick. Tap Run the clock and count 6 ticks.',
    question: 'still', scene: 'clock', v: 0, ticks: 6 },
  { id: 'rule', title: 'Does anyone measure a different speed for the same flash?',
    copy: 'Before the ride, one rule to hold tight. Tap Measure the flash: what do three watchers get for the same light?',
    question: 'rule', scene: 'rule' },
  { id: 'cart', title: 'How can two perfect clocks disagree?',
    copy: 'The same clock on a cart at 80% of light speed, fast enough to see the difference. Tap Ride the cart and watch the flash.',
    question: 'expert', scene: 'clock', v: 0.8, ticks: 4 },
  { id: 'race', title: 'What did the clock race prove?',
    copy: 'Home clock and cart clock, started together, stopped together. Tap Race the clocks and watch both counters the whole time.',
    question: 'compare', scene: 'race2' },
  { id: 'dial', title: 'Which dial makes the cart clock fall behind less?',
    copy: 'You get to turn one dial and test it. Your idea runs beside the home clock and the cart clock, so you can compare the counts.',
    question: 'dial', scene: 'dial' },
  { id: 'real', title: 'Did real clocks ever do this?',
    copy: 'Not just a toy story. Scientists flew super-accurate clocks around the world on jets. Tap Fly the jet and watch the counters.',
    question: 'real', scene: 'plane' },
  { id: 'transfer', title: 'The drummers: who is behind at the eighth beat?', scene: 'transferScene', transfer: true },
];

/* ---------- one active zone at a time ---------- */
function stepNeeds(st) {
  if (st.id === 'cover') return null;
  const action = {
    still: 'run', rule: 'measure', cart: 'ride',
    race: 'race', dial: 'test', real: 'fly', transfer: 'walk',
  }[st.id];
  return { action, question: st.transfer ? 'transfer' : st.question || null };
}
const WHY_ACT = {
  run: 'Run the clock first',
  measure: 'Measure the flash first',
  ride: 'Ride the cart first',
  race: 'Race the clocks first',
  test: 'Test the idea first',
  fly: 'Fly the jet first',
  walk: 'Walk the beat first',
};
function guessMade(st) {
  const n = stepNeeds(st);
  if (!n || !n.question) return true;
  return journey.guesses[n.question] !== undefined;
}
function questionDone(st) {
  const n = stepNeeds(st);
  if (!n || !n.question) return true;
  return n.question === 'transfer' ? journey.transferChoice !== null : journey.answers[st.question] !== undefined;
}
function zoneState(st) {
  const n = stepNeeds(st);
  if (!n) return { active: 'none', nextEnabled: true };
  /* Socratic order (his rule, Nov 26 PM): the question comes FIRST ('What do
     you think?') and the toy stays locked until he commits a guess; then he
     touches and watches; the toy confirms or contradicts the guess; a wrong
     guess earns one more try. Next only ever on his press. */
  if (!guessMade(st)) return { active: 'question', nextEnabled: false, why: 'Make your guess first' };
  if (!journey.acted[st.id]) return { active: 'scene', nextEnabled: false, why: WHY_ACT[n.action] };
  if (!questionDone(st)) return { active: 'question', nextEnabled: false, why: 'Pick once more' };
  return { active: 'done', nextEnabled: true };
}
function markActed() {
  const st = STEPS[journey.step];
  const n = stepNeeds(st);
  if (!n || journey.acted[st.id] || !scene) return;
  let ok = false;
  if (n.action === 'run') ok = scene.ticks >= 6;
  else if (n.action === 'ride') ok = scene.ticks >= 4;
  else if (n.action === 'measure') ok = !!scene.measured;
  else if (n.action === 'race') ok = !!scene.raced;
  else if (n.action === 'test') ok = !!scene.tested;
  else if (n.action === 'fly') ok = !!scene.flew;
  else if (n.action === 'walk') ok = !!scene.walked;
  if (ok) {
    journey = reduceJourney(journey, { type: 'acted', step: st.id });
    /* verdict on a RIGHT guess: the toy confirmed it, so settle on the spot
       and Next arms. A wrong guess stays open: the verdict state offers one
       more try. */
    if (n.question) {
      const q = n.question === 'transfer' ? transfer : questions[n.question];
      const g = journey.guesses[n.question];
      if (g !== undefined && g === q.answer) {
        journey = reduceJourney(journey, n.question === 'transfer'
          ? { type: 'answerTransfer', choice: g }
          : { type: 'answer', question: n.question, choice: g });
      }
    }
    renderGuide();
  }
}

/* ---------- scene state ---------- */
let journey = createJourney();
let scene = null;
function makeScene(step) {
  const base = { id: step.scene, stepId: step.id, playing: false, t: 0, idle: 0 };
  if (step.scene === 'clock') {
    return { ...base, clock: makeClock({ h: 6, v: step.v || 0 }), v: step.v || 0, target: step.ticks, ticks: 0, tm: 0 };
  }
  if (step.scene === 'rule') return { ...base, measured: false, sweep: 0 };
  if (step.scene === 'race2') {
    return { ...base, home: makeClock({ h: 6, v: 0 }), cart: makeClock({ h: 6, v: 0.8 }), tm: 0, raced: false };
  }
  if (step.scene === 'dial') return { ...base, tm: 0, tested: false };
  if (step.scene === 'plane') return { ...base, flew: false, home: 0, jet: 0 };
  if (step.scene === 'transferScene') return { ...base, walked: false, beats: 0, straight: [], zig: [] };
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
  // under the art fit-scale the canvas multiplies the font by k - ask for size/k so the
  // RENDERED text keeps the 14px floor (gate: effective size after scene scaling)
  const eff = (typeof artTf !== 'undefined' && artTf) ? size / artTf.k : size;
  ctx.font = `600 ${eff}px system-ui, sans-serif`;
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
function chipText(name, str, x, y, size, color) {
  let s = size;
  sctx.save();
  while (s > 14) {
    sctx.font = `600 ${s}px system-ui, sans-serif`;
    if (x + sctx.measureText(str).width + 6 <= SW - 8) break;
    s -= 1;
  }
  /* set the font unconditionally (the loop leaves it unset when size == 14, so
     the backing was measured at a STALE font and came out undersized - gate r5
     item 5's truncated "still c"/"riding" chips) and measure at the size inkText
     will render (s/k under the art fit-scale) so the rect covers painted glyphs */
  const k = artTf ? artTf.k : 1;
  sctx.font = `600 ${s / k}px system-ui, sans-serif`;
  const w = sctx.measureText(str).width;
  sctx.fillStyle = palette.paper;
  sctx.fillRect(x - 3, y - s / k - 2, w + 6, (s / k) * 1.3 + 6);
  sctx.restore();
  inkText(sctx, str, x, y, s, color);
  noteText(name, str, x, y, s);
}
function noteText(name, str, x, y, size, align = 'left') {
  const k = artTf ? artTf.k : 1;
  sctx.save();
  sctx.font = `600 ${size}px system-ui, sans-serif`;
  const w = sctx.measureText(str).width * k;
  sctx.restore();
  const x0 = align === 'center' ? x - w / 2 : x;
  noteRect(name, x0, y - size * 0.8 * k, x0 + w, y + size * 0.22 * k);
}

/* ---------- palette ---------- */
const palette = { ink: '#3d2f26', paper: '#fff8ed', coral: '#e8735a', coralInk: '#a5422c', sky: '#7a9cc4' };
function syncPalette() {
  const cs = getComputedStyle(document.documentElement);
  palette.ink = cs.getPropertyValue('--ink').trim() || palette.ink;
  palette.paper = cs.getPropertyValue('--paper').trim() || palette.paper;
  palette.coral = cs.getPropertyValue('--coral').trim() || palette.coral;
  palette.coralInk = cs.getPropertyValue('--coral-ink').trim() || palette.coralInk;
  palette.sky = cs.getPropertyValue('--sky').trim() || palette.sky;
}

/* ---------- canvas sizing ---------- */
let SW = 1, SH = 1;
let stackedShell = true; // refreshed in fit(): false when the sheet unwraps (desktop shell, incl. the 700-760 short-landscape band)
function fit() {
  const r = sceneCanvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  SW = r.width; SH = r.height;
  stackedShell = getComputedStyle($('sheet')).display !== 'contents';
  sceneCanvas.width = Math.round(SW * dpr); sceneCanvas.height = Math.round(SH * dpr);
  sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}
addEventListener('resize', fit);
// the stage panel can settle to a new size after first paint (dock wrap, fonts) - refit so the bitmap matches the rendered panel
new ResizeObserver(() => { const r = sceneCanvas.parentElement.getBoundingClientRect(); if (Math.abs(r.width - SW) > 1 || Math.abs(r.height - SH) > 1) fit(); }).observe(sceneCanvas.parentElement);

const STAGE_TOP = 40;
const TUNED_AH = 139; // the art + fixed chips were tuned for this availH (short-band stage floor 300 with the acted dock)
function stageBox() {
  const dockH = $('scene-dock').offsetHeight || 0;
  const availH = SH - dockH - 12 - (innerWidth <= 420 ? 56 : 34); // narrow: room for a two-line caption below the art
  // short stages: draw in the tuned reference frame (centre cyRef) and scale the
  // whole frame - art AND fixed chips together - onto the actual centre, so the
  // tuned relative geometry (and its clearances) is preserved exactly
  const k = Math.min(1, availH / TUNED_AH);
  const cyActual = STAGE_TOP + (availH - STAGE_TOP) / 2;
  const cyRef = STAGE_TOP + (TUNED_AH - STAGE_TOP) / 2;
  return { availH, cx: SW / 2, cy: k < 1 ? cyRef : cyActual, cyActual, cyRef, k };
}

/* ---------- clock-drawing helpers ---------- */
const YS = 8;     // pixels per world unit of mirror height (h=6 -> 48px)
const XS = 0.9;   // pixels per world unit of cart travel
let XS_SCALE = 1; // race2 scales horizontal travel with the art (gate r6); every other scene runs at 1
const UPS = 34;   // model time units per second of animation

// draw one light clock: mirror bars at column baseX (world x=0 maps to
// baseX), flash position from the model, wheels when it rides a cart
function drawClockArt(clock, baseX, topY, tm, seed, riding, ys = YS) {
  const hpx = clock.h * ys;
  const botY = topY + hpx;
  const drift = clock.v * tm * XS * XS_SCALE;
  const x0 = baseX + drift;
  const u = ys / YS; // gate r3: art scales to the stage - every fixed dim scales too (marks stay honest)
  const lw = (w) => Math.max(1.1, Math.min(3.2, w * u));
  sctx.save();
  sctx.strokeStyle = palette.ink; sctx.lineWidth = lw(1.8);
  inkLine(sctx, x0 - 18 * u, topY, x0 + 88 * u, topY, seed, 0.5);
  inkLine(sctx, x0 - 18 * u, botY, x0 + 88 * u, botY, seed + 1, 0.5);
  sctx.restore();
  if (riding) {
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = lw(1.4);
    inkCircle(sctx, x0 + 10 * u, botY + 9 * u, 5 * u, seed + 2, 0.4);
    inkCircle(sctx, x0 + 60 * u, botY + 9 * u, 5 * u, seed + 3, 0.4);
    sctx.restore();
    noteRect(`wheels${seed}`, x0 + 4 * u, botY + 3 * u, x0 + 66 * u, botY + 15 * u);
  } else {
    // bench hatching under the still clock's lower mirror
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = lw(1);
    for (let hx = x0 - 10 * u; hx <= x0 + 80 * u; hx += 15 * u) {
      inkLine(sctx, hx, botY + 1, hx - 3 * u, botY + 5 * u, seed + 30 + Math.round(hx), 0.15);
    }
    sctx.restore();
  }
  // the honest path template: straight dashed for still, zigzag for riding
  sctx.save();
  sctx.strokeStyle = palette.sky; sctx.lineWidth = 1.1; sctx.setLineDash([3, 4]);
  if (clock.v === 0) {
    inkLine(sctx, x0 + 35 * u, topY, x0 + 35 * u, botY, seed + 4, 0.3);
  } else {
    // zigzag from t=0 forward: up-down legs across the track
    const legT = clock.tickTime / 2;
    for (let k = 0; k < 8; k++) {
      const t0 = k * legT, t1 = (k + 1) * legT;
      inkLine(sctx, baseX + clock.v * t0 * XS * XS_SCALE + 35 * u, (k % 2 === 0) ? botY : topY,
        baseX + clock.v * t1 * XS * XS_SCALE + 35 * u, (k % 2 === 0) ? topY : botY, seed + 10 + k, 0.3);
    }
  }
  sctx.setLineDash([]); sctx.restore();
  // the flash itself, from the model
  const f = flashAt(clock, tm);
  const fx = baseX + f.x * XS * XS_SCALE + 35 * u;
  const fy = topY + (clock.h - f.y) * ys;
  sctx.save(); sctx.fillStyle = palette.coral;
  const breathe = (scene && !scene.playing && scene.id !== 'cover') ? Math.sin(scene.idle * 2.2) : 0;
  sctx.beginPath(); sctx.arc(fx, fy, 4.5 * u + breathe, 0, 7); sctx.fill();
  sctx.restore();
  noteRect(`mirrors${seed}`, x0 - 18 * u, topY - 2, x0 + 88 * u, botY + (riding ? 2 : 6) * u);
  return { fx, fy };
}


/* ---------- the dial test (wrong-guess lesson, r7) ----------
   A wrong idea is DATA: one parameter change. The engine runs it beside the normal pair and the
   counts come from the model, so the verdict is measured, never scripted. Mass is not in the clock. */
const DIAL_T = 60; // model time units per test: the normal home clock ticks 5 times, the cart clock 3
const DIAL_IDEAS = [
  { id: 'mirrors', match: 'mirrors closer', pair: { h: 3, v: 0.8 }, home: { h: 3, v: 0 }, label: 'closer mirrors' },
  { id: 'mass', match: 'cart lighter', pair: { h: 6, v: 0.8 }, home: { h: 6, v: 0 }, label: 'lighter cart' }, // mass changes nothing a flash can feel
  { id: 'slow', match: 'Slow the cart', pair: { h: 6, v: 0.6 }, home: { h: 6, v: 0 }, label: 'slower cart', right: true },
];
function dialIdea() {
  const c = journey.feedbackFor === 'dial' && journey.feedbackChoice != null ? journey.feedbackChoice : journey.guesses.dial;
  const text = c != null ? questions.dial.choices[c] : questions.dial.choices[questions.dial.answer];
  return DIAL_IDEAS.find((i) => text.includes(i.match)) || DIAL_IDEAS[2];
}
function dialCounts(idea) {
  const home = makeClock(idea.home), cart = makeClock(idea.pair);
  return { home: Math.floor(DIAL_T / home.tickTime + 1e-9), cart: Math.floor(DIAL_T / cart.tickTime + 1e-9) };
}
function drawDial(box, idea) {
  const k = box.k;
  const top = k < 1 ? 36 : 30, bot = k < 1 ? 155 : box.availH + 6; // 28..153 is the tuned ref band
  const rowH = (bot - top - 20) / 3; // r8: 20px kept under the lanes for the measured verdict, clear of the caption
  const ys = Math.max(1.8, Math.min(8, (rowH - 24) / 6));
  const c = dialCounts(idea);
  const rows = [
    { lab: 'home', n: Math.floor(scene.tm / 12 + 1e-9), clock: makeClock({ h: 6, v: 0 }), col: palette.ink },
    { lab: 'cart', n: Math.floor(scene.tm / (12 * gamma(0.8)) + 1e-9), clock: makeClock({ h: 6, v: 0.8 }), col: palette.ink },
    { lab: 'your idea', n: Math.floor(scene.tm / makeClock(idea.pair).tickTime + 1e-9), clock: makeClock(idea.pair), col: palette.coralInk },
  ];
  const x0 = 16, laneW = Math.max(120, SW - 32), kx = 0.9 * laneW / 92; // r7: lanes use the full stage width, label and counter share one line
  rows.forEach((r, i) => {
    const y0 = top + i * rowH, base = y0 + rowH - 5;
    const tag = i === 2 ? ` (${idea.label})` : '';
    inkText(sctx, `${r.lab}${tag}: ${r.n} ${r.n === 1 ? 'tick' : 'ticks'}`, x0, y0 + 13, 14, r.col);
    const hh = r.clock.h * ys;
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.6;
    // the changed dial is drawn: the gap between the mirrors is a tinted band, so a closer mirror pair is a visibly thinner band
    sctx.globalAlpha = 0.22; sctx.fillStyle = r.col === palette.ink ? palette.sky : palette.coralInk;
    sctx.fillRect(x0, base - hh, laneW, hh); sctx.globalAlpha = 1;
    inkLine(sctx, x0, base, x0 + laneW, base, 900 + i, 0.4);
    inkLine(sctx, x0, base - hh, x0 + laneW, base - hh, 910 + i, 0.4);
    // a little cart on the lane for riding clocks: lighter cart = smaller body, slower cart = shorter arrow
    if (r.clock.v > 0) {
      const lite = i === 2 && idea.id === 'mass';
      const cw = lite ? 14 : 22, chh = lite ? 6 : 9, cx0 = x0 + laneW - 44;
      sctx.fillStyle = palette.ink; sctx.fillRect(cx0, base - 7 - chh, cw, chh);
      sctx.beginPath(); sctx.arc(cx0 + 4, base - 3, 2.6, 0, 7); sctx.arc(cx0 + cw - 4, base - 3, 2.6, 0, 7); sctx.fill();
      const al = 6 + r.clock.v * 22;
      sctx.strokeStyle = r.col; sctx.lineWidth = 1.6; sctx.beginPath(); sctx.moveTo(cx0 + cw + 3, base - 9); sctx.lineTo(cx0 + cw + 3 + al * 0.5, base - 9); sctx.stroke();
    }
    const f = flashAt(r.clock, scene.tm);
    sctx.fillStyle = r.col === palette.ink ? palette.coral : palette.coralInk;
    sctx.beginPath(); sctx.arc(x0 + 6 + f.x * kx, base - f.y * ys, 3.6, 0, 7); sctx.fill();
    sctx.restore();
  });
  if (scene.tested) {
    // measured verdict, from the model's own counts
    const note = idea.right ? `${c.cart} of ${c.home}: the gap shrank` : `${c.cart} of ${c.home}: same gap`;
    inkText(sctx, note, x0, top + 3 * rowH + 12, 14, palette.coralInk);
  }
  return `Your idea: ${idea.label}.`;
}
/* ---------- scene drawing ---------- */
/* fix 4 (gate r3): on phones the question/done phase slides the answer sheet
   over the whole stage - the scene vanishes and the question loses its context.
   The sheet now leaves a 92px strip (styles.css); paint a small frozen vignette
   of the step's scene into that strip - art only, no labels. */
function drawSceneThumb(sctx, name, SW, palette) {
  const cy = 46, cx = SW / 2;
  sctx.save(); sctx.lineWidth = 1.6; sctx.strokeStyle = palette.ink; sctx.fillStyle = palette.coral;
  if (name === 'clock') {
    inkLine(sctx, cx - 64, cy - 11, cx + 64, cy - 11, 700, 0.5);
    inkLine(sctx, cx - 64, cy + 11, cx + 64, cy + 11, 701, 0.5);
    sctx.beginPath(); sctx.arc(cx, cy + 11, 3.2, 0, 7); sctx.fill();
    noteRect('thumbClock', cx - 68, cy - 15, cx + 68, cy + 17);
  } else if (name === 'race2') {
    for (let r = 0; r < 2; r++) {
      const ry = cy - 15 + r * 30;
      inkLine(sctx, cx - 64, ry - 11, cx + 64, ry - 11, 702 + r * 10, 0.5);
      inkLine(sctx, cx - 64, ry + 11, cx + 64, ry + 11, 703 + r * 10, 0.5);
      sctx.beginPath(); sctx.arc(cx, ry + 11, 3.2, 0, 7); sctx.fill();
      noteRect('thumbRace' + r, cx - 68, ry - 12, cx + 68, ry + 13);
    }
  } else if (name === 'plane') {
    inkLine(sctx, 20, cy + 18, SW - 20, cy + 18, 720, 0.6);
    const hx = SW - 62;
    inkLine(sctx, hx, cy + 18, hx, cy + 2, 721, 0.3);
    inkLine(sctx, hx, cy + 2, hx + 12, cy - 6, 722, 0.3);
    inkLine(sctx, hx + 12, cy - 6, hx + 24, cy + 2, 723, 0.3);
    inkLine(sctx, hx + 24, cy + 2, hx + 24, cy + 18, 724, 0.3);
    inkLine(sctx, 48, cy - 4, 84, cy - 4, 725, 0.4);
    inkLine(sctx, 84, cy - 4, 90, cy - 7, 726, 0.3);
    noteRect('thumbPlane', 44, cy - 12, 96, cy + 2);
    noteRect('thumbHouse', hx - 2, cy - 8, hx + 26, cy + 19);
  } else if (name === 'transferScene') {
    inkLine(sctx, cx - 70, cy - 10, cx + 70, cy - 10, 730, 0.5);
    sctx.save(); sctx.strokeStyle = palette.sky; sctx.setLineDash([3, 4]);
    inkLine(sctx, cx - 70, cy + 12, cx - 35, cy + 4, 731, 0.2);
    inkLine(sctx, cx - 35, cy + 4, cx, cy + 12, 732, 0.2);
    inkLine(sctx, cx, cy + 12, cx + 35, cy + 4, 733, 0.2);
    inkLine(sctx, cx + 35, cy + 4, cx + 70, cy + 12, 734, 0.2);
    sctx.restore();
    noteRect('thumbWalk', cx - 72, cy - 14, cx + 72, cy + 16);
  } else {
    // rule / intro: a flash and its watchers
    sctx.beginPath(); sctx.arc(cx, cy - 4, 4, 0, 7); sctx.fill();
    for (let i = -1; i <= 1; i++) { sctx.beginPath(); sctx.arc(cx + i * 60, cy + 16, 2.4, 0, 7); sctx.fill(); }
    noteRect('thumbRule', cx - 66, cy - 10, cx + 66, cy + 20);
  }
  sctx.restore();
}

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

  // question/done phases on phones: the sheet covers all but a 92px strip of the
  // stage - paint the scene vignette there instead of the full scene.
  if (st.scene && stackedShell && SH < 200 && $('workshop').classList.contains('settled')) { // gate r3 round 3: a tall strip (212px, verdict states) draws the full toy with 14px labels; only the short pre-guess strip gets the label-free vignette
    drawSceneThumb(sctx, st.scene, SW, palette);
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

  if (st.scene === 'clock') {
    // scale the clock to fill the stage at full size (gate r3): height cap 55% of the
    // available band, width cap 62% of the panel (the art is 13.25px wide per ys unit);
    // labels scale with the art, never below the 14px floor
    const compactLand = SW > 0 && innerWidth > 420 && innerWidth <= 760 && innerHeight <= 450; // matches the styles.css short-landscape block (740x360 is inside it - mcl r1)
    const uMaxW = (SW * 0.75) / 13.25;
    // short landscape: the readouts lane lives below the clock, so the art band is
    // 51 (two-line message + 4) .. availH-31 (two-line caption + lane + air) (gate r4 r2 math)
    const rideLane = scene.v > 0 && (compactLand || SW < 520); // wheels need the deep lane on every narrow stage (gate r5: 320 portrait put the speed label on the top mirror)
    const lowLane = compactLand || SW < 520;
    const ysEff = box.k < 1 ? YS : Math.max(YS, Math.min((box.availH * 0.55) / scene.clock.h, uMaxW,
      lowLane && box.availH < 260 ? (box.availH - 93) / (scene.clock.h + (scene.v > 0 ? 1.875 : 0)) : (compactLand ? (box.availH - 93) / (scene.clock.h + (scene.v > 0 ? 1.875 : 0)) : 99))); // narrow: mirrors + wheels + readout lane + air inside 53..availH-11
    const uEff = ysEff / YS;
    const labPx = compactLand ? 14 : Math.max(14, Math.min(19, Math.round(7 * uEff + 5))); // short landscape: 14px floor so the readout row fits beside the counter
    const topY = box.k < 1 ? box.cy - 34
      : (lowLane && box.availH < 260 ? 53 : box.cy - (scene.clock.h * ysEff) / 2); // short landscape: pin below the two-line message zone (mcl r1)
    const botY = topY + scene.clock.h * ysEff;
    const riding = scene.v > 0;
    const speedTxt = (compactLand || SW < 520) ? '80% of light speed' : 'cart: 80% of light speed'; // narrow stages: the full row must share one lane with the tick counter (mcl r1, gate r5 320)
    let speedW = 0;
    if (riding) {
      const sly = rideLane ? botY + 15 * uEff + 24 : (box.k < 1 ? botY + 16 : STAGE_TOP + 13); // gate r5: 4px read as jammed against the wheels - 10px air // short landscape: readout lane sits 4px under the wheels (mcl r1)
      sctx.save(); sctx.font = `600 ${labPx}px system-ui, sans-serif`; speedW = sctx.measureText(speedTxt).width; sctx.restore();
      inkText(sctx, speedTxt, 24, sly, labPx, palette.sky);
      noteText('speedLab', speedTxt, 24, sly, labPx);
    }
    const artX = box.k < 1 ? (riding ? Math.max(40, box.cx - 130) : box.cx - 52)
      : (riding ? Math.max(24, box.cx - 53 * uEff - XS * scene.clock.tickTime * scene.v * scene.target / 2) : box.cx - 35 * uEff);
    drawClockArt(scene.clock, artX, topY, scene.tm, 300 + journey.step * 20, riding, ysEff);
    const t = `ticks: ${scene.ticks}`;
    sctx.save(); sctx.font = `600 ${labPx}px system-ui, sans-serif`; const tickW = sctx.measureText(t).width; sctx.restore();
    let tx = (box.k < 1 || lowLane) ? Math.min(SW - 16 - tickW, artX + 160) : Math.min(SW - 16 - tickW, artX + 106 * uEff + 20); // gate r5: never run to the stage edge
    if (lowLane && riding) tx = Math.max(tx, 24 + speedW + 10) <= SW - 8 - tickW ? Math.max(tx, 24 + speedW + 10) : tx; // never overlap the speed readout (mcl r1)
    // riding on narrow stages: the top row already carries the speed label -
    // park the counter below the clock instead of letting them collide
    const ty = rideLane ? botY + 15 * uEff + 24 : (lowLane ? botY + 14 + labPx : (box.k < 1 ? botY + 10 + labPx : topY - 10)); // gate r5: lane clears the wheels / the bench hatching; gate r6: >=10px ink air under the hatching // short landscape: readout lane below the art with 4px air (mcl r1)
    inkText(sctx, t, tx, ty, labPx, palette.ink);
    noteText('tickCount', t, tx, ty, labPx);
    if (scene.ticks >= scene.target) {
      msg = riding
        ? 'Same clock, riding. The ticks stretch.'
        : 'Up, down, one tick. You counted 6.';
    } else {
      msg = riding ? 'The mirrors slide. Watch the flash\'s path.' : 'A flash, two mirrors. Run it.';
    }
    // narrow stages: a two-line message wrap collides with the top-row labels -
    // keep the riding copy to one line (standing rule: captions may shorten at 14px+).
    // Measure exactly like fitCaption('message', msg, 16, 26, 14) decides the wrap.
    if (riding) {
      sctx.save(); sctx.font = '600 14px system-ui, sans-serif';
      const msgFits = 16 + sctx.measureText(msg).width <= SW - 8;
      sctx.restore();
      if (!msgFits) msg = scene.ticks >= scene.target ? 'Same clock, riding.' : 'The mirrors slide.';
    }
    const done = scene.ticks >= scene.target;
    caption = riding
      ? (done ? 'a longer path, and light never hurries' : 'same clock, now rolling')
      : (done ? 'a clock is anything that repeats' : 'flash up, flash down');
  } else if (st.scene === 'rule') {
    const compactLand = innerWidth > 420 && innerWidth <= 760 && innerHeight <= 450; // matches the styles.css short-landscape block (mcl r1)
    const compact = box.k < 1 && (innerWidth <= 420 || compactLand);
    const stackMeas = scene.measured && (compact || SW < 520); // gate r5 (a): name and value shared one lane at the row x start - stack name above value
    // short landscape: the message wraps two lines here, so rows start at 66 (not 52)
    // and the caption lane stays clear below (gate r4 r2 math)
    const top0 = stackMeas ? 49 : (compact ? (compactLand ? 66 : 52) : (box.k < 1 ? box.cyRef - 22 : Math.max(box.cy - 56, STAGE_TOP + 34)));
    const gapY = stackMeas ? 40 : (compact ? (compactLand ? 26 : 24) : (box.k < 1 ? 32 : Math.min(48, Math.max(34, (box.availH - 24 - top0) / 2)))); // gate r6: stackMeas rows start at 49 (one-line measured message), 4px ink air between a value and the next name, third value clears the caption (568x320 find)
    const rows = [
      { lab: 'standing kid', y: top0, seed: 330 },
      { lab: 'fast cart', y: top0 + gapY, seed: 340 },
      { lab: 'super rocket', y: top0 + gapY * 2, seed: 350 },
    ];
    sctx.save(); sctx.font = '600 14px system-ui, sans-serif';
    const measW = sctx.measureText('same 186,000 mi/s').width; sctx.restore();
    rows.forEach((r, i) => {
      if (!stackMeas) { // stacked rows have no lane for the rule line
        sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.2;
        inkLine(sctx, 24, r.y + 12, SW - 24, r.y + 12, r.seed, 0.6);
        sctx.restore();
      }
      // a little figure per watcher: kid, cart, rocket (premise art, pre-measure only)
      if (scene.measured || compact) {
        // the measured numbers (or the compact phone layout) carry the row now
      } else if (i === 0) {
        kidFigure(42, r.y + 1, r.seed + 40);
        noteRect('ruleFig0', 32, r.y - 15, 54, r.y + 6);
      } else if (i === 1) {
        sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.3;
        inkLine(sctx, 32, r.y - 6, 52, r.y - 6, r.seed + 41, 0.2);
        inkLine(sctx, 34, r.y - 6, 34, r.y, r.seed + 42, 0.2);
        inkLine(sctx, 50, r.y - 6, 50, r.y, r.seed + 43, 0.2);
        sctx.restore();
        sctx.save(); sctx.fillStyle = palette.ink;
        sctx.beginPath(); sctx.arc(37, r.y + 2, 2.4, 0, 7); sctx.fill();
        sctx.beginPath(); sctx.arc(47, r.y + 2, 2.4, 0, 7); sctx.fill();
        sctx.restore();
        sctx.save(); sctx.strokeStyle = palette.sky; sctx.lineWidth = 1.1;
        inkLine(sctx, 22, r.y - 4, 28, r.y - 4, r.seed + 44, 0.2);
        inkLine(sctx, 22, r.y, 28, r.y, r.seed + 45, 0.2);
        sctx.restore();
        noteRect('ruleFig1', 22, r.y - 10, 56, r.y + 6);
      } else {
        sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.3;
        inkLine(sctx, 32, r.y + 3, 44, r.y - 9, r.seed + 46, 0.2);
        inkLine(sctx, 44, r.y - 9, 52, r.y + 3, r.seed + 47, 0.2);
        inkLine(sctx, 32, r.y + 3, 52, r.y + 3, r.seed + 48, 0.2);
        sctx.restore();
        sctx.save(); sctx.strokeStyle = palette.sky; sctx.lineWidth = 1.1;
        inkLine(sctx, 20, r.y - 3, 28, r.y - 3, r.seed + 49, 0.2);
        inkLine(sctx, 20, r.y + 1, 28, r.y + 1, r.seed + 50, 0.2);
        sctx.restore();
        noteRect('ruleFig2', 20, r.y - 12, 56, r.y + 7);
      }
      inkText(sctx, r.lab, 64, r.y, 14, palette.ink);
      noteText(`ruleLab${i}`, r.lab, 64, r.y, 14);
      // the flash sweeping this row (all rows at the same visual speed)
      const fx = scene.measured
        ? Math.min(SW - 21, (stackMeas ? 64 : SW - 150) + measW + 14) // gate r6: the parked marker clears the value it confirms
        : Math.min(SW - 40, 150 + scene.sweep * 220);
      if (scene.sweep > 0 || scene.measured) {
        sctx.save(); sctx.fillStyle = palette.coral; sctx.globalAlpha = 0.35;
        sctx.beginPath(); sctx.arc(fx, r.y + 12, 5, 0, 7); sctx.fill();
        sctx.restore();
      }
      if (scene.measured) {
        const m = 'same 186,000 mi/s';
        const mx = stackMeas ? 64 : SW - 150;
        const my = stackMeas ? r.y + 18 : r.y - 2;
        inkText(sctx, m, mx, my, 14, palette.coralInk);
        noteText(`ruleMeas${i}`, m, mx, my, 14);
      }
    });
    if (!scene.measured && scene.sweep === 0) {
      const hy = top0 + gapY + 12;
      const pulse = 0.14 + 0.1 * Math.sin(scene.idle * 2);
      sctx.save(); sctx.fillStyle = palette.coral;
      sctx.globalAlpha = Math.max(0.06, pulse);
      sctx.beginPath(); sctx.arc(150, hy, 9, 0, 7); sctx.fill();
      sctx.globalAlpha = Math.min(0.9, pulse + 0.3);
      sctx.beginPath(); sctx.arc(150, hy, 4, 0, 7); sctx.fill();
      sctx.restore();
      noteRect('ruleGlow', 138, hy - 10, 162, hy + 10);
    }
    msg = scene.measured
      ? 'Every watcher agrees.' // one line at stackMeas widths - the stacked rows need its second lane (gate r6)
      : 'One flash, three watchers. Measure it.';
    caption = 'the one strange rule, tested for a century';
  } else if (st.scene === 'dial') {
    msg = drawDial(box, dialIdea());
    caption = 'same time, three counters';
  } else if (st.scene === 'race2') {
    const dockR = dockCanvasRect();
    // gate r6: plan both bounds in ACTUAL pixels (the message and caption are drawn unscaled
    // at fixed positions) and map them into the art frame, so a two-line title or a caption
    // can never meet the art at any viewport
    const toRef = (y) => (box.k < 1 ? box.cyRef + (y - box.cyActual) / box.k : y);
    const capTop = Math.min(box.k < 1 ? box.cyRef + 44 : (dockR ? dockR.y0 - 26 : SH - 30), toRef(box.availH + 2));
    const compactLand = innerWidth > 420 && innerWidth <= 760 && innerHeight <= 450; // matches the styles.css short-landscape block (mcl r1)
    const msgB = box.k < 1 ? 56 : (compactLand ? 52 : 34); // short landscape: clear the two-line message zone (gate r4 r2)
    // two h=6 clocks; gate r6: plan BOTH a stacked and a side-by-side layout per
    // viewport and use the one that renders bigger - short stages go side-by-side
    // so the art fills the free band instead of shrinking to a stamp. Horizontal
    // travel scales with the art (XS_SCALE) so the run stays proportional at any u,
    // and every candidate budgets the FULL run's drift, so layout never re-sizes mid-run.
    sctx.save(); sctx.font = '600 14px system-ui, sans-serif';
    const msgProbe = scene.raced ? 'Same start, same stop: 10 ticks vs 6.' : 'Two perfect clocks. Race them together.';
    const msgTwoLines = 16 + sctx.measureText(msgProbe).width > SW - 8; sctx.restore();
    const topY = Math.max(msgB + 2, toRef((msgTwoLines ? 26 + 17 : 26) + 10 + 8));
    const driftU = scene.cart.v * 10 * scene.home.tickTime * XS; // full-run travel at u=1
    const labFor = (u) => Math.max(14, Math.min(19, Math.round(7 * u + 5)));
    const labWFor = (u, str) => { sctx.save(); sctx.font = `600 ${labFor(u)}px system-ui, sans-serif`; const w = sctx.measureText(str).width + 8; sctx.restore(); return w; };
    const B = capTop - topY - 4;
    // stacked candidate (gate r5 lanes below each clock, anchors scale with the art)
    let uStk = Math.min((SW - 28) / Math.max(124, driftU + 53), ((B - 41) / 12) / YS, 1.6);
    while (uStk > 0.3 && 12 * YS * uStk + 15 * uStk + 5 + 2 * labFor(uStk) + 39 > B) uStk -= 0.03; // 39: the real stacked bottom ran ~14px past the old constant and met the caption (740x360 find, gate r6)
    uStk = Math.max(0.3, uStk);
    // side-by-side candidate: home left, cart right, two-line readouts under each
    let uSide = 1.6;
    while (uSide > 0.3) {
      const colW = Math.max(106 * uSide, labWFor(uSide, '10 ticks'));
      if (2 * colW + 18 + driftU * uSide <= SW - 40 && 6 * YS * uSide + 15 * uSide + 12 + 2 * labFor(uSide) + 7 <= B) break;
      uSide -= 0.03;
    }
    uSide = Math.max(0.3, uSide);
    const ht = Math.floor(scene.tm / scene.home.tickTime + 1e-6);
    const ct = Math.floor(scene.tm / scene.cart.tickTime + 1e-6);
    const hTop = 'home:', cTop = 'cart:';
    const tickN = (n) => `${n} ${n === 1 ? 'tick' : 'ticks'}`; // gate r6: "cart: 1 ticks" read as a typo
    const hBot = tickN(Math.min(ht, 10)), cBot = tickN(ct);
    const side = uSide > uStk;
    const u2 = side ? uSide : uStk, labPx2 = labFor(u2), ys = YS * u2;
    XS_SCALE = u2;
    if (side) {
      const colW = Math.max(106 * u2, labWFor(u2, '10 ticks'));
      const totalW = 2 * colW + 18 + driftU * u2;
      const startX = Math.max(12, (SW - totalW) / 2);
      const homeX = startX + 18 * u2;
      const cartX = startX + colW + 18 + 18 * u2;
      drawClockArt(scene.home, homeX, topY, scene.tm, 400, false, ys);
      drawClockArt(scene.cart, cartX, topY, scene.tm, 420, true, ys);
      const ly1 = topY + scene.home.h * ys + 15 * u2 + 8 + labPx2; // one aligned two-line lane under the deeper (wheeled) column
      const ly2 = ly1 + labPx2 + 3;
      const hx = homeX - 18 * u2 + 2, cx2 = cartX - 18 * u2 + 2;
      inkText(sctx, hTop, hx, ly1, labPx2, palette.ink);
      noteText('homeCount', hTop, hx, ly1, labPx2);
      inkText(sctx, hBot, hx, ly2, labPx2, palette.ink);
      noteText('homeCount2', hBot, hx, ly2, labPx2);
      inkText(sctx, cTop, cx2, ly1, labPx2, palette.coralInk);
      noteText('cartCount', cTop, cx2, ly1, labPx2);
      inkText(sctx, cBot, cx2, ly2, labPx2, palette.coralInk);
      noteText('cartCount2', cBot, cx2, ly2, labPx2);
    } else {
      const topY2 = topY + scene.home.h * ys + labPx2 + 20; // home readout lane + 4px air lives in the gap
      const artW = Math.max(124 * u2, (driftU + 53) * u2);
      const x0R = Math.max(14, (SW - artW) / 2 + 18 * u2);
      drawClockArt(scene.home, x0R, topY, scene.tm, 400, false, ys);
      drawClockArt(scene.cart, x0R, topY2, scene.tm, 420, true, ys);
      const hlab = `${hTop} ${hBot}`, clab = `${cTop} ${cBot}`;
      const labX2 = Math.max(14, x0R - 18 * u2 + 2);
      const hcy = topY + scene.home.h * ys + 10 + labPx2; // 5px air under the bench hatching
      const ccy = topY2 + scene.cart.h * ys + 15 * u2 + 10 + labPx2; // 10px under the wheels
      inkText(sctx, hlab, labX2, hcy, labPx2, palette.ink);
      noteText('homeCount', hlab, labX2, hcy, labPx2);
      inkText(sctx, clab, labX2, ccy, labPx2, palette.coralInk);
      noteText('cartCount', clab, labX2, ccy, labPx2);
    }
    XS_SCALE = 1;
    if (scene.raced) {
      msg = 'Same start, same stop: 10 ticks vs 6.';
    } else {
      msg = 'Two perfect clocks. Race them together.';
    }
    caption = scene.raced ? 'both honest, less time passed on the cart' : 'same start, same stop';
  } else if (st.scene === 'plane') {
    const compactLand = innerWidth > 420 && innerWidth <= 760 && innerHeight <= 450; // matches the styles.css short-landscape block (mcl r1)
    // short landscape: keep the house bottom 6px above the two-line caption lane (gate r4 r2)
    const groundY = compactLand ? Math.min(box.cy + 40, box.availH - 35) : box.cy + 40; // short landscape: house + readout lane + caption share the bottom band (mcl r1)
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
    inkLine(sctx, 16, groundY, SW - 16, groundY, 450, 0.8);
    sctx.restore();
    // little house for the stay-home clock, on the right so the jet starts clear
    const hx = SW - 104;
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.5;
    inkLine(sctx, hx, groundY, hx, groundY - 22, 451, 0.3);
    inkLine(sctx, hx, groundY - 22, hx + 16, groundY - 32, 452, 0.3);
    inkLine(sctx, hx + 16, groundY - 32, hx + 32, groundY - 22, 453, 0.3);
    inkLine(sctx, hx + 32, groundY - 22, hx + 32, groundY, 454, 0.3);
    sctx.restore();
    // a clock face in the house window
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.2;
    sctx.beginPath(); sctx.arc(hx + 16, groundY - 12, 5, 0, 7); sctx.stroke();
    inkLine(sctx, hx + 16, groundY - 12, hx + 16, groundY - 15.5, 455, 0.1);
    inkLine(sctx, hx + 16, groundY - 12, hx + 18.5, groundY - 11, 456, 0.1);
    sctx.restore();
    noteRect('houseArt', hx - 2, groundY - 34, hx + 34, groundY + 1);
    // clouds + the dashed round-the-world route
    if (!scene.flew) {
      const bob = Math.sin(scene.idle * 0.9) * 1.5;
      sctx.save(); sctx.strokeStyle = palette.sky; sctx.lineWidth = 1.2;
      sctx.beginPath(); sctx.arc(SW - 70, STAGE_TOP + 22 + bob, 7, 3.4, 6.0); sctx.stroke();
      sctx.beginPath(); sctx.arc(SW - 58, STAGE_TOP + 20 + bob, 8, 3.6, 6.2); sctx.stroke();
      sctx.beginPath(); sctx.arc(SW - 150, STAGE_TOP + 34 + bob, 6, 3.4, 6.0); sctx.stroke();
      sctx.restore();
      noteRect('planeSky', SW - 82, STAGE_TOP + 8, SW - 44, STAGE_TOP + 34);
    }
    // the jet
    const jx = 30 + Math.min(SW - 90, scene.t * 95);
    const jy = Math.max(box.cy - 38, STAGE_TOP + 44);
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.6;
    inkLine(sctx, jx, jy, jx + 40, jy, 460, 0.4);
    inkLine(sctx, jx + 40, jy, jx + 48, jy - 3, 461, 0.3);
    inkLine(sctx, jx + 10, jy, jx + 4, jy - 8, 462, 0.3);
    inkLine(sctx, jx + 10, jy, jx + 4, jy + 8, 463, 0.3);
    sctx.restore();
    // a clock face on the jet
    sctx.save(); sctx.strokeStyle = palette.coralInk; sctx.lineWidth = 1.1;
    sctx.beginPath(); sctx.arc(jx + 22, jy, 4.4, 0, 7); sctx.stroke();
    inkLine(sctx, jx + 22, jy, jx + 22, jy - 3, 464, 0.1);
    inkLine(sctx, jx + 22, jy, jx + 24.4, jy + 1, 465, 0.1);
    sctx.restore();
    noteRect('jetArt', jx - 2, jy - 10, jx + 50, jy + 10);
    const hlab = `clock at home: ${scene.home}`;
    const jlab = `clock on the jet: ${scene.jet}`;
    if (box.k < 1) {
      inkText(sctx, hlab, hx - 110, groundY - 12, 14, palette.ink);
      noteText('homeClockLab', hlab, hx - 110, groundY - 12, 14);
    } else {
      const homeLabY = compactLand ? Math.min(groundY + 19, box.availH - 16) : Math.min(groundY + 18, box.availH + 6); // short landscape: 4px air under the house, 4px above the caption (mcl r1)
      inkText(sctx, hlab, 24, homeLabY, 14, palette.ink);
      noteText('homeClockLab', hlab, 24, homeLabY, 14);
    }
    inkText(sctx, jlab, 24, jy - 18, 14, palette.coralInk);
    noteText('jetClockLab', jlab, 24, jy - 18, 14);
    if (scene.flew) {
      msg = 'The jet clock landed a little behind.';
      // short landscape: the parenthetical has no lane below the two-line message -
      // the teachback carries the billionths note (gate r4 r2)
      if (!compactLand && !(box.k >= 1 && innerWidth <= 430)) { // 320: the feedback carries the billionths note
        inkText(sctx, '(real difference: billionths, drawn bigger)', 24, box.k < 1 ? STAGE_TOP + 18 : STAGE_TOP + 9, 14, palette.sky);
        noteText('tinyLab', '(real difference: billionths, drawn bigger)', 24, box.k < 1 ? STAGE_TOP + 18 : STAGE_TOP + 9, 14);
      }
    } else {
      msg = 'One clock stays, one flies around the world.';
    }
    caption = 'really measured, and GPS allows for it';
  } else if (st.scene === 'transferScene') {
    const compactLand = innerWidth > 420 && innerWidth <= 760 && innerHeight <= 450; // matches the styles.css short-landscape block (mcl r1)
    const nar = box.k >= 1 && innerWidth <= 380; // 320 portrait at the 212px verdict strip: unscaled, so fixed rows under the two-line message
    const y1 = nar ? 76 : (compactLand && box.k < 1) ? 72 : box.k < 1 ? Math.max(box.cyRef - 14, 78) : Math.max(box.cy - 30, STAGE_TOP + 30, compactLand ? 75 : 0); // gate r5: 320 portrait - the label clears the two-line message
    const y2 = nar ? 120 : (compactLand && box.k < 1) ? 118 : box.k < 1 ? Math.min(Math.max(box.cyRef + 22, y1 + 48), box.availH - 34) : Math.max(Math.min(box.cy + 36, box.availH - 52), y1 + 44); // gate r5: zigzag label off the ground line, line off the caption
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.2;
    inkLine(sctx, 24, y1 + 16, SW - 24, y1 + 16, 500, 0.6);
    inkLine(sctx, 24, y2 + 16, SW - 24, y2 + 16, 501, 0.6);
    sctx.restore();
    const walkLabDy = (box.k < 1 || compactLand) ? 12 : 8; // gate r5: 4px air between the label and the path/line
    inkText(sctx, 'straight walker', 28, y1 - walkLabDy, 14, palette.ink);
    noteText('walkLab1', 'straight walker', 28, y1 - walkLabDy, 14);
    inkText(sctx, 'zigzag walker', 28, y2 - walkLabDy, 14, palette.ink);
    noteText('walkLab2', 'zigzag walker', 28, y2 - walkLabDy, 14);
    if (!scene.straight.length && !scene.zig.length) {
      // pre-tap premise art: the two walkers and their paths (the question says
      // who walks how - the art shows the premise, never the answer)
      kidFigure(44, y1 + 14, 510);
      kidFigure(44, y2 + 14, 511);
      noteRect('walkFig1', 34, y1 - 2, 56, y1 + 20);
      noteRect('walkFig2', 34, y2 - 2, 56, y2 + 20);
      sctx.save(); sctx.strokeStyle = palette.sky; sctx.lineWidth = 1.2; sctx.setLineDash([2, 5]);
      sctx.lineDashOffset = -((scene.idle * 10) % 9);
      inkLine(sctx, 64, y1 + 4, SW - 30, y1 + 4, 512, 0.2);
      sctx.setLineDash([]);
      let zz = 0;
      for (let px = 64; px < SW - 40; px += 22, zz++) {
        inkLine(sctx, px, y2 + 4 + (zz % 2 ? -6 : 9), px + 22, y2 + 4 + ((zz + 1) % 2 ? -6 : 9), 513 + px, 0.2);
      }
      sctx.restore();
      noteRect('path1', 62, y1 + 2, SW - 28, y1 + 6);
      noteRect('path2', 62, y2 - 4, SW - 28, y2 + 15);
    } else {
      // the walkers stand on their latest footprints
      if (scene.straight.length) kidFigure(120 + scene.straight[scene.straight.length - 1], y1 + 14, 514);
      if (scene.zig.length) kidFigure(120 + scene.zig[scene.zig.length - 1].x, y2 + 14 + scene.zig[scene.zig.length - 1].dy, 515);
    }
    // footprints: one per beat, same beat, same stride length
    sctx.save(); sctx.fillStyle = palette.coral;
    scene.straight.forEach((x, i) => {
      sctx.beginPath(); sctx.arc(120 + x, y1 + 4, 3.4, 0, 7); sctx.fill();
    });
    sctx.restore();
    sctx.save(); sctx.fillStyle = palette.sky;
    scene.zig.forEach((p, i) => {
      sctx.beginPath(); sctx.arc(120 + p.x, y2 + 4 + p.dy, 3.4, 0, 7); sctx.fill();
    });
    sctx.restore();
    noteRect('prints1', 116, y1, 124 + (scene.straight[scene.straight.length - 1] || 0), y1 + 8);
    if (scene.zig.length) {
      noteRect('prints2', 116, y2 - 2, 124 + scene.zig[scene.zig.length - 1].x, y2 + 10);
    }
    if (scene.walked) {
      const gap = Math.round((scene.straight[scene.straight.length - 1] - scene.zig[scene.zig.length - 1].x));
      // short landscape: the full line wraps two rows into the caption lane - one short
      // line parked between the footprints and the caption (gate r4 r2)
      const gapShort = compactLand || (innerWidth > 760 && innerHeight <= 430); // wide short landscape: same one-short-line label
      const gl = gapShort ? `behind by ${gap}` : `same 8 beats, behind by ${gap}`;
      fitCaption('gapLab', gl, (gapShort || nar) ? 24 : 120, nar ? y2 + 30 : box.k < 1 ? y2 + 17.5 : (compactLand ? Math.min(y2 + 34, box.availH - 15) : Math.min(y2 + 30, box.availH + 6)), 14);
    }
    msg = scene.walked
      ? 'Same beat, same speed. The zigzag lags.'
      : 'Two walkers, one drumbeat. Walk them.';
    caption = 'the moving clock, in footprints';
  }

  if (artTf) { sctx.restore(); artTf = null; }
  if (msg) fitCaption('message', msg, 16, 26, 14);
  fitCaption('caption', caption, 16, box.availH + 24, 14, box.availH + (innerWidth <= 420 ? 48 : 30));
  markActed();
}

function drawCover(box) {
  const { cx, availH } = box;
  // ambient attract loop: a still clock and a riding clock, ticking side by side -
  // the whole lesson on the cover. reduced motion / first paint: a composed still.
  const t = reducedMotion ? 4.4 : (scene ? scene.t : 0);
  // compact mode (gate Nov 21): below ~281px of art height the two lanes must
  // shrink into the stage instead of being clipped by it
  const compact = availH < 281;
  const zoneH = compact ? Math.max(48, (availH - 96) / 2) : Math.max(84, (availH - 120) / 2);
  const y1 = compact ? 34 + zoneH / 2 : 40 + 26 + zoneH / 2; // still-clock lane centre
  const y2 = y1 + (compact ? zoneH + 26 : Math.min(zoneH + 44, 220)); // riding-clock lane centre (capped: no dead band on tall canvases)
  const gap = compact ? Math.min(64, zoneH * 0.55) : Math.min(120, Math.max(64, zoneH * 0.5)); // mirror spacing (desktop density, gate Nov 21)
  const w = Math.min(SW * 0.68, 620);          // device length (desktop scale-up, gate Nov 21)
  // the cart may never leave the stage: with a w-wide cart the drift range is
  // derived from what fits, not from the bar length (gate Nov 21: at 780px stage
  // the old w*0.3 drift pushed the cart 34px off the left edge and cropped its label)
  const dMax = Math.max(24, SW / 2 - w / 2 - 14);
  const driftAt = (tt) => ((tt * 26) % (2 * dMax)) - dMax;
  const cartBase = compact ? 8 : 12, wheelY = compact ? 13 : 17; // cart geometry hugs the lane in compact mode
  const railT = compact ? 5 : 8;               // modeled rail thickness
  const rnd = (i) => { const v = Math.sin(i * 127.1 + 13.7) * 43758.5453; return v - Math.floor(v); };

  const glow = (x, y, r, a) => {
    sctx.save();
    const g = sctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, palette.coral);
    g.addColorStop(1, 'rgba(232,115,90,0)');
    sctx.globalAlpha = a; sctx.fillStyle = g;
    sctx.beginPath(); sctx.arc(x, y, r, 0, 7); sctx.fill();
    sctx.restore();
  };
  const pulse = (x, y, ph, span) => {
    if (ph <= 0 || ph >= 1) return;
    sctx.save();
    sctx.globalAlpha = (1 - ph) * 0.55;
    sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.6;
    sctx.beginPath(); sctx.arc(x, y, ph * span, 0, 7); sctx.stroke();
    sctx.restore();
  };
  // a light clock as a real bench instrument: wooden rails with bevels and bolt
  // heads, end posts joining them into a frame, ruler ticks along the lower rail
  const deviceRails = (x0, x1, ym) => {
    const topY = ym - gap / 2, botY = ym + gap / 2;
    sctx.save();
    // the interior is an enclosure, not a void: a pale back panel with grain
    // sits behind the light path so the gauge reads as a housed instrument
    sctx.fillStyle = 'rgba(246,233,210,0.55)';
    sctx.fillRect(x0 + 2, topY - railT / 2 + 1, x1 - x0 - 4, gap + railT - 2);
    sctx.strokeStyle = 'rgba(61,47,38,0.16)'; sctx.lineWidth = 1;
    for (let gxi = x0 + 16; gxi < x1 - 10; gxi += compact ? 26 : 22) {
      sctx.beginPath(); sctx.moveTo(gxi, topY + 2); sctx.lineTo(gxi, botY - 2); sctx.stroke();
    }
    // modeled mirror plates at both ends: wood-backed, silvered inner face
    const mw = compact ? 5 : 7.5;
    for (const [mx, dir] of [[x0 + 3 + mw / 2, 1], [x1 - 3 - mw / 2, -1]]) {
      const g = sctx.createLinearGradient(mx - mw / 2, 0, mx + mw / 2, 0);
      if (dir > 0) { g.addColorStop(0, '#a87c4e'); g.addColorStop(1, '#dfe6ee'); }
      else { g.addColorStop(0, '#dfe6ee'); g.addColorStop(1, '#a87c4e'); }
      sctx.fillStyle = g;
      sctx.fillRect(mx - mw / 2, topY - railT / 2, mw, gap + railT);
      sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.3;
      sctx.strokeRect(mx - mw / 2, topY - railT / 2, mw, gap + railT);
      // the silvered face catches a highlight stripe
      sctx.strokeStyle = 'rgba(255,255,255,0.7)'; sctx.lineWidth = 1.2;
      const hx = mx + dir * mw * 0.22;
      sctx.beginPath(); sctx.moveTo(hx, topY + 3); sctx.lineTo(hx, botY - 3); sctx.stroke();
    }
    for (const ry of [topY, botY]) {
      const g = sctx.createLinearGradient(0, ry - railT / 2, 0, ry + railT / 2);
      g.addColorStop(0, '#d9b98c'); g.addColorStop(0.5, '#c39a68'); g.addColorStop(1, '#a87c4e');
      sctx.fillStyle = g;
      sctx.fillRect(x0, ry - railT / 2, x1 - x0, railT);
      sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
      sctx.strokeRect(x0, ry - railT / 2, x1 - x0, railT);
      sctx.strokeStyle = 'rgba(255,248,237,0.6)'; sctx.lineWidth = 1;
      sctx.beginPath(); sctx.moveTo(x0 + 2, ry - railT / 2 + 1); sctx.lineTo(x1 - 2, ry - railT / 2 + 1); sctx.stroke();
    }
    // end posts join the rails into a frame, with pale bolt heads
    for (const px of [x0 + 3, x1 - 3]) {
      sctx.fillStyle = palette.ink;
      sctx.fillRect(px - 2.5, topY - railT / 2, 5, gap + railT);
      for (const by of [topY, botY]) {
        sctx.fillStyle = palette.paper;
        sctx.beginPath(); sctx.arc(px, by, 1.6, 0, 7); sctx.fill();
        sctx.fillStyle = palette.ink;
      }
    }
    // ruler ticks along the bottom rail: a measuring instrument, not a sketch
    sctx.strokeStyle = 'rgba(61,47,38,0.55)'; sctx.lineWidth = 1;
    const tickTop = botY + railT / 2 - 1;
    const step = compact ? 18 : 14;
    let ti = 0;
    for (let tx = x0 + 12; tx < x1 - 8; tx += step, ti++) {
      sctx.beginPath(); sctx.moveTo(tx, tickTop); sctx.lineTo(tx, tickTop + (ti % 5 === 0 ? 5 : 3)); sctx.stroke();
    }
    sctx.restore();
  };
  const tri = (u) => { const f = u % 2; return f < 1 ? f : 2 - f; }; // 0..1..0 triangle wave

  // ---- setting: a lamp-lit evening lab (gate Nov 21 round 3) ----
  // wall: warm gradient over the art region; the strip below availH keeps the
  // page's paper so the caption stays readable in both themes
  const wall = sctx.createLinearGradient(0, 0, 0, availH);
  wall.addColorStop(0, '#f6e9d2'); wall.addColorStop(0.75, '#eeddbd'); wall.addColorStop(1, '#e7d3b0');
  sctx.save(); sctx.fillStyle = wall; sctx.beginPath(); sctx.rect(0, 0, SW, availH); sctx.fill(); sctx.restore();

  if (!compact && SW > 560) {
    // dusk window, back right: sky gradient, stars, a moon - depth behind the bench
    const ww = Math.min(150, SW * 0.2), wh = Math.max(70, Math.min(130, y1 - gap / 2 - 46));
    const wx = SW - ww - 18, wy = 8;
    sctx.save();
    const wg = sctx.createLinearGradient(0, wy, 0, wy + wh);
    wg.addColorStop(0, '#2c3358'); wg.addColorStop(0.7, '#5c5578'); wg.addColorStop(1, '#c98a6d');
    sctx.fillStyle = wg;
    sctx.beginPath(); sctx.rect(wx, wy, ww, wh); sctx.fill();
    sctx.fillStyle = '#efe9f4';
    for (let i = 0; i < 6; i++) {
      sctx.globalAlpha = 0.35 + rnd(i + 60) * 0.4;
      sctx.beginPath(); sctx.arc(wx + 8 + rnd(i + 31) * (ww - 16), wy + 6 + rnd(i + 47) * wh * 0.55, 0.9 + rnd(i + 3) * 0.8, 0, 7); sctx.fill();
    }
    sctx.globalAlpha = 1;
    sctx.fillStyle = '#f6ead2';
    sctx.beginPath(); sctx.arc(wx + ww * 0.68, wy + wh * 0.3, wh * 0.13, 0, 7); sctx.fill();
    sctx.fillStyle = 'rgba(61,47,38,0.25)';
    sctx.beginPath(); sctx.arc(wx + ww * 0.65, wy + wh * 0.32, wh * 0.03, 0, 7); sctx.fill();
    sctx.beginPath(); sctx.arc(wx + ww * 0.72, wy + wh * 0.26, wh * 0.02, 0, 7); sctx.fill();
    // frame + muntins + sill
    sctx.strokeStyle = palette.ink; sctx.lineWidth = 3;
    sctx.strokeRect(wx, wy, ww, wh);
    sctx.lineWidth = 1.6;
    sctx.beginPath(); sctx.moveTo(wx + ww / 2, wy); sctx.lineTo(wx + ww / 2, wy + wh);
    sctx.moveTo(wx, wy + wh / 2); sctx.lineTo(wx + ww, wy + wh / 2); sctx.stroke();
    sctx.fillStyle = '#b98d5e'; sctx.fillRect(wx - 5, wy + wh, ww + 10, 6);
    sctx.restore();
    // hanging lamp above the still clock: cord, shade, bulb, and a cone of warm
    // light that lands on the bench below (scene light lands on the subject)
    const lampX = cx + w * 0.1, shadeY = 30;
    const benchTopY = y1 + gap / 2 + cartBase + 2;
    sctx.save();
    sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.6;
    sctx.beginPath(); sctx.moveTo(lampX, 0); sctx.lineTo(lampX, shadeY); sctx.stroke();
    const cone = sctx.createLinearGradient(0, shadeY + 12, 0, benchTopY);
    cone.addColorStop(0, 'rgba(255,205,140,0.32)'); cone.addColorStop(1, 'rgba(255,205,140,0.05)');
    sctx.fillStyle = cone;
    sctx.beginPath();
    sctx.moveTo(lampX - 13, shadeY + 12); sctx.lineTo(lampX + 13, shadeY + 12);
    sctx.lineTo(cx + w * 0.32, benchTopY); sctx.lineTo(cx - w * 0.32, benchTopY);
    sctx.closePath(); sctx.fill();
    sctx.fillStyle = palette.ink;
    sctx.beginPath(); sctx.moveTo(lampX - 16, shadeY + 12); sctx.lineTo(lampX + 16, shadeY + 12);
    sctx.lineTo(lampX + 8, shadeY); sctx.lineTo(lampX - 8, shadeY); sctx.closePath(); sctx.fill();
    sctx.fillStyle = palette.coral;
    sctx.beginPath(); sctx.arc(lampX, shadeY + 17, 4, 0, 7); sctx.fill();
    sctx.restore();
  }

  if (compact) {
    // a hint of the lab survives at phone sizes: a small lamp over the still
    // lane, its warm pool landing on the bench (gate Nov 21 round 4)
    const lampX = cx + w * 0.22, shadeY = 14;
    sctx.save();
    sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.3;
    sctx.beginPath(); sctx.moveTo(lampX, 0); sctx.lineTo(lampX, shadeY); sctx.stroke();
    sctx.fillStyle = palette.ink;
    sctx.beginPath(); sctx.moveTo(lampX - 9, shadeY + 8); sctx.lineTo(lampX + 9, shadeY + 8);
    sctx.lineTo(lampX + 5, shadeY); sctx.lineTo(lampX - 5, shadeY); sctx.closePath(); sctx.fill();
    sctx.fillStyle = palette.coral;
    sctx.beginPath(); sctx.arc(lampX, shadeY + 11, 2.6, 0, 7); sctx.fill();
    const pool = sctx.createRadialGradient(lampX, y1, 4, lampX, y1, w * 0.45);
    pool.addColorStop(0, 'rgba(255,205,140,0.3)'); pool.addColorStop(1, 'rgba(255,205,140,0)');
    sctx.fillStyle = pool;
    sctx.beginPath(); sctx.ellipse(lampX, y1, w * 0.45, zoneH * 0.9, 0, 0, 7); sctx.fill();
    sctx.restore();
  }

  // board floor under the riding lane, with plank seams
  const wr = compact ? 7 : 11;                 // modeled wheel radius (gate Nov 21 round 4: real wheels, not dots)
  const wy = y2 + gap / 2 + wheelY + 2.5;        // wheel centre (keeps the old wheel line)
  const floorY = wy + wr + 0.5;
  if (floorY < availH - 6) {
    const fg = sctx.createLinearGradient(0, floorY, 0, availH);
    fg.addColorStop(0, '#caa06a'); fg.addColorStop(1, '#a87c4e');
    sctx.save(); sctx.fillStyle = fg; sctx.fillRect(0, floorY, SW, availH - floorY);
    sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.6;
    inkLine(sctx, 0, floorY, SW, floorY, 730, 0.8);
    sctx.strokeStyle = 'rgba(61,47,38,0.35)'; sctx.lineWidth = 1;
    for (let fy = floorY + 9; fy < availH - 3; fy += 9) inkLine(sctx, 0, fy, SW, fy, 731 + fy, 1.2);
    sctx.restore();
  }

  // still clock: flash straight up-down, honest ticks
  // (teaser drawn after the setting so the wall never paints over it)
  if (!compact) chipText('coverTeaser', 'Light keeps time. Take it for a ride.', 16, 40, 14, palette.ink);
  const tkA = 1.1;
  const phA = (t % tkA) / tkA;
  const fyA = y1 - gap / 2 + tri(t / tkA) * gap;
  // the still clock stands on a bench: modeled plank with bevel and grain,
  // contact shadow, legs or brackets - the exact parallel of the cart (gate Nov 21)
  const benchY = y1 + gap / 2 + cartBase + 2;
  const benchH = compact ? 6 : 9;
  const bx0 = cx - w / 2 - 16, bx1 = cx + w / 2 + 16;
  sctx.save(); sctx.fillStyle = palette.ink; sctx.globalAlpha = 0.22;
  sctx.beginPath(); sctx.ellipse(cx, benchY + 1, w * 0.42, 3.6, 0, 0, 7); sctx.fill(); sctx.restore();
  {
    const g = sctx.createLinearGradient(0, benchY, 0, benchY + benchH);
    g.addColorStop(0, '#cfa878'); g.addColorStop(1, '#a87c4e');
    sctx.save(); sctx.fillStyle = g; sctx.fillRect(bx0, benchY, bx1 - bx0, benchH);
    sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4; sctx.strokeRect(bx0, benchY, bx1 - bx0, benchH);
    sctx.strokeStyle = 'rgba(255,248,237,0.55)'; sctx.lineWidth = 1;
    sctx.beginPath(); sctx.moveTo(bx0 + 2, benchY + 1); sctx.lineTo(bx1 - 2, benchY + 1); sctx.stroke();
    sctx.strokeStyle = 'rgba(61,47,38,0.3)';
    for (let i = 0; i < 3; i++) {
      const gy = benchY + 2.5 + i * (benchH - 4) / 2;
      inkLine(sctx, bx0 + 8, gy, bx1 - 8, gy, 720 + i, 0.8);
    }
    sctx.restore();
  }
  // legs when there is room above the riding lane, wall brackets otherwise
  const legRoom = (y2 - gap / 2 - 10) - (benchY + benchH);
  sctx.save(); sctx.strokeStyle = palette.ink; sctx.fillStyle = '#a87c4e'; sctx.lineWidth = 1.4;
  if (legRoom >= 26) {
    const legH = Math.min(34, legRoom - 4);
    for (const px of [bx0 + 10, bx1 - 10]) {
      sctx.fillRect(px - 3, benchY + benchH, 6, legH);
      sctx.strokeRect(px - 3, benchY + benchH, 6, legH);
    }
  } else {
    for (const px of [bx0 + 12, bx1 - 12]) {
      sctx.beginPath(); sctx.moveTo(px - 8, benchY + benchH); sctx.lineTo(px + 8, benchY + benchH);
      sctx.lineTo(px, benchY + benchH + 9); sctx.closePath(); sctx.fill(); sctx.stroke();
    }
  }
  sctx.restore();
  // lamplight pooling on the bench where the still clock stands
  {
    const bpool = sctx.createRadialGradient(cx, benchY, 4, cx, benchY, w * 0.4);
    bpool.addColorStop(0, 'rgba(255,205,140,0.4)'); bpool.addColorStop(1, 'rgba(255,205,140,0)');
    sctx.save(); sctx.fillStyle = bpool;
    sctx.beginPath(); sctx.ellipse(cx, benchY + 1, w * 0.4, compact ? 5 : 8, 0, 0, 7); sctx.fill(); sctx.restore();
  }
  deviceRails(cx - w / 2, cx + w / 2, y1);
  sctx.save(); sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.3; sctx.setLineDash([3, 5]);
  inkLine(sctx, cx, y1 - gap / 2 + railT, cx, y1 + gap / 2 - railT, 705, 0.3);
  sctx.setLineDash([]); sctx.restore();
  for (let i = 1; i <= 18; i++) {
    const tp = t - i * 0.09;
    if (tp < 0) break;
    sctx.save(); sctx.globalAlpha = 0.45 * (1 - i / 19); sctx.fillStyle = palette.coral;
    sctx.beginPath(); sctx.arc(cx, y1 - gap / 2 + tri(tp / tkA) * gap, 2.2, 0, 7); sctx.fill();
    sctx.restore();
  }
  glow(cx, fyA, 16, 0.5);
  sctx.save(); sctx.fillStyle = palette.coral;
  sctx.beginPath(); sctx.arc(cx, fyA, 5, 0, 7); sctx.fill(); sctx.restore();
  pulse(cx, fyA, phA < 0.5 ? phA * 2 : 0, 30);
  chipText('coverStillLab', 'still clock', cx - w / 2, y1 - gap / 2 - 12, 14, palette.ink);
  const cntA = Math.floor(t / tkA);
  chipText('coverStillCnt', `${cntA} tick${cntA === 1 ? '' : 's'}`, cx + w / 2 - 62, y1 - gap / 2 - 12, 14, palette.coralInk);
  noteRect('coverClockA', cx - w / 2 - 8, y1 - gap / 2 - 4, cx + w / 2 + 8, y1 + gap / 2 + 4);

  // riding clock: the cart slides, the flash zigzags a LONGER path, ticks fall behind
  const tkB = 1.55;
  const drift = driftAt(t);
  const bx = cx + drift;
  const phB = (t % tkB) / tkB;
  const fyB = y2 - gap / 2 + tri(t / tkB) * gap;
  // motion streaks trail the cart while it rolls - drawn only while they fit
  // fully on the stage (gate Nov 21: nothing rides off the edge)
  sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.2;
  for (let i = 0; i < 3; i++) {
    const sy = y2 - gap / 2 + 6 + i * ((gap - 12) / 2);
    const sx1 = bx - w / 2 - 6, sl = Math.min(26, sx1 - 6);
    if (sl > 8) {
      sctx.globalAlpha = 0.3 - i * 0.07;
      inkLine(sctx, sx1, sy, sx1 - sl, sy, 740 + i, 0.4);
    }
  }
  sctx.restore();
  // warm pool on the floor tracking the cart, and contact shadows under the wheels
  if (floorY < availH - 6) {
    const fp = sctx.createRadialGradient(bx, floorY + 4, 2, bx, floorY + 4, w * 0.36);
    fp.addColorStop(0, 'rgba(255,205,140,0.35)'); fp.addColorStop(1, 'rgba(255,205,140,0)');
    sctx.save(); sctx.fillStyle = fp;
    sctx.beginPath(); sctx.ellipse(bx, floorY + 4, w * 0.36, Math.max(4, (availH - floorY) * 0.5), 0, 0, 7); sctx.fill();
    sctx.fillStyle = palette.ink; sctx.globalAlpha = 0.3;
    for (const wxp of [bx - w / 4, bx + w / 4]) {
      sctx.beginPath(); sctx.ellipse(wxp, wy + wr + 1.5, wr + 3, 2.2, 0, 0, 7); sctx.fill();
    }
    sctx.globalAlpha = 0.12;
    sctx.beginPath(); sctx.ellipse(bx, wy + wr + 2, w * 0.4, 3.4, 0, 0, 7); sctx.fill();
    sctx.restore();
  }
  // cart: a modeled wooden dolly - plank with bevel, two wheels with hubs + spokes
  const cartY = y2 + gap / 2 + cartBase;
  const cartH = compact ? 6 : 8;
  {
    const g = sctx.createLinearGradient(0, cartY, 0, cartY + cartH);
    g.addColorStop(0, '#cfa878'); g.addColorStop(1, '#a87c4e');
    sctx.save(); sctx.fillStyle = g; sctx.fillRect(bx - w / 2, cartY, w, cartH);
    sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4; sctx.strokeRect(bx - w / 2, cartY, w, cartH);
    sctx.strokeStyle = 'rgba(255,248,237,0.55)'; sctx.lineWidth = 1;
    sctx.beginPath(); sctx.moveTo(bx - w / 2 + 2, cartY + 1); sctx.lineTo(bx + w / 2 - 2, cartY + 1); sctx.stroke();
    sctx.restore();
  }
  for (const wxp of [bx - w / 4, bx + w / 4]) {
    sctx.save();
    // rubber tire with a shaded sidewall, wooden hub, iron spokes
    const tg = sctx.createRadialGradient(wxp - wr * 0.25, wy - wr * 0.3, wr * 0.15, wxp, wy, wr);
    tg.addColorStop(0, '#4a4038'); tg.addColorStop(1, '#241d16');
    sctx.fillStyle = tg;
    sctx.beginPath(); sctx.arc(wxp, wy, wr, 0, 7); sctx.fill();
    const hg = sctx.createRadialGradient(wxp - wr * 0.18, wy - wr * 0.22, 1, wxp, wy, wr * 0.6);
    hg.addColorStop(0, '#d9b98c'); hg.addColorStop(1, '#a87c4e');
    sctx.fillStyle = hg;
    sctx.beginPath(); sctx.arc(wxp, wy, wr * 0.58, 0, 7); sctx.fill();
    sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.3;
    sctx.beginPath(); sctx.arc(wxp, wy, wr * 0.58, 0, 7); sctx.stroke();
    sctx.lineWidth = Math.max(1.2, wr * 0.14);
    for (let a = 0; a < 4; a++) {
      const ang = a * Math.PI / 4 + t * 2;
      sctx.beginPath(); sctx.moveTo(wxp, wy);
      sctx.lineTo(wxp + Math.cos(ang) * wr * 0.5, wy + Math.sin(ang) * wr * 0.5); sctx.stroke();
    }
    sctx.fillStyle = palette.ink;
    sctx.beginPath(); sctx.arc(wxp, wy, Math.max(1.6, wr * 0.18), 0, 7); sctx.fill();
    sctx.restore();
  }
  deviceRails(bx - w / 2 + 20, bx + w / 2 - 20, y2);
  sctx.save(); sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.3; sctx.setLineDash([4, 4]);
  inkLine(sctx, bx - 24, y2 - gap / 2 + railT, bx - 8, y2 + gap / 2 - railT, 707, 0.3);
  inkLine(sctx, bx - 8, y2 + gap / 2 - railT, bx + 8, y2 - gap / 2 + railT, 708, 0.3);
  sctx.setLineDash([]); sctx.restore();
  for (let i = 1; i <= 22; i++) {
    const tp = t - i * 0.1;
    if (tp < 0) break;
    const bxp = cx + driftAt(tp);
    const zp = ((tp % (2 * tkB)) / tkB - 1) * 26; // the slant: sideways while it bounces
    sctx.save(); sctx.globalAlpha = 0.45 * (1 - i / 23); sctx.fillStyle = palette.coral;
    sctx.beginPath(); sctx.arc(bxp + zp, y2 - gap / 2 + tri(tp / tkB) * gap, 2.2, 0, 7); sctx.fill();
    sctx.restore();
  }
  glow(bx, fyB, 16, 0.5);
  sctx.save(); sctx.fillStyle = palette.coral;
  sctx.beginPath(); sctx.arc(bx, fyB, 5, 0, 7); sctx.fill(); sctx.restore();
  pulse(bx, fyB, phB < 0.5 ? phB * 2 : 0, 30);
  const cntB = Math.floor(t / tkB);
  // 'behind' only once it truly is (gate Nov 21: '0 ticks - behind!' contradicted itself)
  const cntStr = `${cntB} tick${cntB === 1 ? '' : 's'}${cntB < cntA ? ', behind!' : ''}`;
  sctx.save(); sctx.font = '600 14px system-ui, sans-serif';
  const cntW = sctx.measureText(cntStr).width, labW = sctx.measureText('riding clock').width;
  sctx.restore();
  const rcX = Math.max(8, SW - 16 - cntW - 6);
  const labX = Math.max(8, Math.min(bx - w / 2 + 20, rcX - labW - 16)); // the cart label never crosses the pinned counter
  chipText('coverRideLab', 'riding clock', labX, y2 - gap / 2 - 12, 14, palette.ink);
  chipText('coverRideCnt', cntStr, rcX, y2 - gap / 2 - 12, 14, palette.coralInk);
  noteRect('coverClockB', bx - w / 2 + 12, y2 - gap / 2 - 4, bx + w / 2 - 8, wy + wr + 2);

  fitCaption('caption', 'good clocks can disagree', 16, availH + 24, 14);
}


function kidFigure(x, yBase, seed, color) {
  sctx.save(); sctx.strokeStyle = color || palette.ink; sctx.lineWidth = 1.4;
  sctx.beginPath(); sctx.arc(x, yBase - 12, 4, 0, 7); sctx.stroke();
  inkLine(sctx, x, yBase - 8, x, yBase - 2, seed, 0.2);
  inkLine(sctx, x, yBase - 2, x - 4, yBase + 4, seed + 1, 0.2);
  inkLine(sctx, x, yBase - 2, x + 4, yBase + 4, seed + 2, 0.2);
  sctx.restore();
}

/* ---------- ambient idle: alive before the tap, never runs the model ---------- */
let idleRaf = null, idleLast = null, idleAcc = 0;
function idleActive() { return scene && !scene.playing && !reducedMotion && scene.id !== 'cover'; }
function idleFrame(now) {
  idleRaf = null;
  if (!idleActive()) return;
  if (idleLast === null) idleLast = now;
  idleAcc += now - idleLast; idleLast = now;
  if (idleAcc >= 50) { scene.idle += idleAcc / 1000; idleAcc = 0; draw(); }
  if (idleActive()) idleRaf = requestAnimationFrame(idleFrame);
}
function ensureIdle() { if (idleActive() && !idleRaf) { idleLast = null; idleAcc = 0; idleRaf = requestAnimationFrame(idleFrame); } }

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
  if (st.scene === 'clock') {
    scene.tm += dt * UPS;
    scene.ticks = Math.floor(scene.tm / scene.clock.tickTime);
    if (scene.ticks >= scene.target) {
      scene.ticks = scene.target;
      scene.tm = scene.target * scene.clock.tickTime;
      scene.playing = false;
    }
  } else if (st.scene === 'rule') {
    scene.sweep = Math.min(1, scene.sweep + dt / 2.4);
    if (scene.sweep >= 1) { scene.measured = true; scene.playing = false; }
  } else if (st.scene === 'race2') {
    scene.tm += dt * UPS;
    if (scene.tm >= 10 * scene.home.tickTime) {
      scene.tm = 10 * scene.home.tickTime;
      scene.raced = true; scene.playing = false;
    }
  } else if (st.scene === 'dial') {
    scene.tm += dt * UPS;
    if (scene.tm >= DIAL_T) { scene.tm = DIAL_T; scene.tested = true; scene.playing = false; }
  } else if (st.scene === 'plane') {
    scene.home = Math.floor(scene.t / 0.3);
    scene.jet = Math.floor(scene.t / (0.3 * 1.15));
    if (scene.t > 3.1) { scene.flew = true; scene.playing = false; }
  } else if (st.scene === 'transferScene') {
    const beat = Math.floor(scene.t / 0.45);
    const { s: ws, z: wz } = walkStrides();
    while (scene.beats < Math.min(beat, 8)) {
      scene.beats += 1;
      scene.straight.push(scene.beats * ws);
      const k = scene.beats;
      scene.zig.push({ x: k * wz, dy: (k % 2 === 0 ? -8 : 8) });
    }
    if (scene.beats >= 8) { scene.walked = true; scene.playing = false; }
  }
  draw();
  markActed();
  if (loopActive()) rafId = requestAnimationFrame(tickFrame);
  else ensureIdle();
}
function startLoop() {
  if (reducedMotion) { applyEndState(); draw(); markActed(); renderGuide(); return; }
  scene.playing = true; scene.t = 0; lastWall = null;
  if (!rafId) rafId = requestAnimationFrame(tickFrame);
}
function applyEndState() {
  // reduced-motion static equivalent: jump the model to the same end state
  const st = STEPS[journey.step];
  if (st.scene === 'clock') {
    scene.ticks = scene.target;
    scene.tm = scene.target * scene.clock.tickTime;
  } else if (st.scene === 'rule') { scene.sweep = 1; scene.measured = true; }
  else if (st.scene === 'race2') { scene.tm = 10 * scene.home.tickTime; scene.raced = true; }
  else if (st.scene === 'dial') { scene.tm = DIAL_T; scene.tested = true; }
  else if (st.scene === 'plane') { scene.t = 3.2; scene.home = Math.floor(scene.t / 0.3); scene.jet = Math.floor(scene.t / (0.3 * 1.15)); scene.flew = true; }
  else if (st.scene === 'transferScene') {
    scene.straight = []; scene.zig = [];
    const { s: ws, z: wz } = walkStrides();
    for (let k = 1; k <= 8; k++) {
      scene.straight.push(k * ws);
      scene.zig.push({ x: k * wz, dy: (k % 2 === 0 ? -8 : 8) });
    }
    scene.beats = 8; scene.walked = true;
  }
}

// gate r6: the walk must end on the ground line inside the card's inner width.
// A fixed stride of 16 parks the straight walker's last footprint at x 248 -
// past the inner right edge of a narrow two-column stage (568x320: SW-24 = 223),
// floating the figure off the line and under the answer chips. Scale both
// strides (16:11 ratio kept, so the zigzag still loses honestly) to fit the stage.
const walkStrides = () => {
  const s = Math.max(6, Math.min(16, (SW - 162) / 8));
  return { s, z: s * 11 / 16 };
};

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
  /* the toy stays locked until the guess is committed; once it has run the
     dock stays live, its chip is the replay ('watch again' backs the second try) */
  const locked = zone.active === 'question' && !journey.acted[st.id];
  dock.classList.toggle('locked', locked);
  if (locked) {
    const lab = document.createElement('p');
    lab.className = 'dock-label';
    lab.textContent = 'Make your guess first';
    dock.appendChild(lab);
    [...dock.querySelectorAll('button')].forEach((b) => { b.disabled = true; });
  }
}
function buildDock() {
  const dock = $('scene-dock');
  dock.innerHTML = '';
  if (!scene) return;
  const st = STEPS[journey.step];
  if (st.scene === 'clock') {
    const done = scene.ticks >= scene.target;
    const label = st.v > 0
      ? (done ? 'Show it again' : 'Ride the cart')
      : (done ? 'Show it again' : 'Run the clock');
    dock.appendChild(dockButton(label, () => {
      scene.tm = 0; scene.ticks = 0; scene._mkT = null;
      startLoop();
    }, { pressed: done }));
  } else if (st.scene === 'rule') {
    dock.appendChild(dockButton(scene.measured ? 'Show it again' : 'Measure the flash', () => {
      scene.sweep = 0; scene.measured = false;
      startLoop();
    }, { pressed: scene.measured }));
  } else if (st.scene === 'race2') {
    dock.appendChild(dockButton(scene.raced ? 'Show it again' : 'Race the clocks', () => {
      scene.tm = 0; scene.raced = false;
      startLoop();
    }, { pressed: scene.raced }));
  } else if (st.scene === 'dial') {
    const hold = scene.tested && !scene.seen && journey.acted && journey.acted[st.id] && !$('workshop').classList.contains('replay');
    dock.appendChild(dockButton(hold ? 'Read what it says' : scene.tested ? 'Show it again' : 'Test the idea', () => {
      if (hold) { scene.seen = true; buildDock(); syncScreen(); renderGuide(); return; }
      scene.seen = true; /* v3: no hold - one press runs the test and the question follows, like every other scene */
      scene.tm = 0; scene.tested = false;
      startLoop();
    }, { pressed: scene.tested && !hold }));
  } else if (st.scene === 'plane') {
    dock.appendChild(dockButton(scene.flew ? 'Show it again' : 'Fly the jet', () => {
      scene.home = 0; scene.jet = 0; scene.flew = false;
      startLoop();
    }, { pressed: scene.flew }));
  } else if (st.scene === 'transferScene') {
    dock.appendChild(dockButton(scene.walked ? 'Show it again' : 'Walk the beat', () => {
      scene.beats = 0; scene.straight = []; scene.zig = []; scene.walked = false;
      startLoop();
    }, { pressed: scene.walked }));
  }
  finishDock(dock);
}

/* ---------- journey rendering ---------- */
const answerEls = [];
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
if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { alignPreTapSheet(); if (!document.querySelector('#answers button[aria-pressed="true"]')) questionRestFold(); });
function alignPreTapSheet() {
  const sheet = $('sheet');
  if (!sheet || getComputedStyle(sheet).display === 'contents') return;
  if ($('workshop').classList.contains('settled')) return;
  const q = document.querySelector('#answers .question');
  const copyEl = $('step-copy');
  if (copyEl) copyEl.style.display = ''; // each step re-earns its copy; it yields again below if it cannot fit
  // pre-tap the question is not rendered (spoiler fix, gate r3): fold after the copy
  // hidden anchors measure zero and collapse the port (mcl r5 follow-up): only
  // visible rows may anchor the fold; if everything yields, end the port at the bar
  const visEl = (el) => (el && el.getBoundingClientRect().height > 0) ? el : null;
  const anchor = visEl(q) || visEl(copyEl) || visEl($('step-title'));
  if (!anchor) {
    // everything pre-tap yields to the canvas message: collapse the port entirely
    sheet.style.setProperty('--sheetB', Math.max(0, Math.round(innerHeight - sheet.getBoundingClientRect().top)) + 'px');
    return;
  }
  /* Gate ruling (SS r2.6, Nov 20; pre-action fold Nov 20 PM): chips do not
     render while the scene action is pending, so the pre-tap port folds after
     the QUESTION, not after answer 1. At rest the heading sits fully below the
     card, the question is fully visible and clears the fixed bar, and the fold
     falls in clear space - no text line crosses a scrollport edge or the bar.
     Model: rest at scroll 0, end the scrollport just past the question bottom. */
  const prev = sheet.scrollTop;
  const bar = $('journey-controls').getBoundingClientRect().top;
  let applyFoldAnchor = anchor;
  const applyFold = (margin) => {
    sheet.scrollTop = 0;
    const portBottom = Math.min(bar - margin, applyFoldAnchor.getBoundingClientRect().bottom + 3);
    sheet.style.setProperty('--sheetB', Math.max(96, Math.round(innerHeight - portBottom)) + 'px');
  };
  applyFold(8);
  // mandatory check: heading + question fully inside the port and clear of the
  // bar (copy may be display:none on short screens - only visible rows count.)
  const okRow = (el) => { const b = el.getBoundingClientRect(); const p = sheet.getBoundingClientRect(); return b.top >= p.top - 1 && b.bottom <= p.bottom + 1; };
  let must = [$('step-title'), $('step-copy'), q].filter((el) => el && el.getBoundingClientRect().height > 0); // q is null pre-tap (spoiler fix)
  if (!must.every(okRow) && copyEl && copyEl.getBoundingClientRect().height > 0) {
    // copy yields when it cannot fit (same trade as the short-band CSS yield):
    // heading + question fully visible is the minimum (gate r2.6).
    copyEl.style.display = 'none';
    if (anchor === copyEl) applyFoldAnchor = $('step-title');
    applyFold(8);
    must = [$('step-title'), q].filter((el) => el && el.getBoundingClientRect().height > 0);
  }
  if (!must.every(okRow)) applyFold(1); // tight-margin retry
  if (!must.every(okRow)) {
    // content taller than the port at this viewport: last resort, end the port at
    // the bar itself and settle at the smallest scroll that keeps title + q whole
    sheet.style.setProperty('--sheetB', Math.max(96, Math.round(innerHeight - bar)) + 'px');
    const E2 = sheet.getBoundingClientRect().top;
    const sMin = Math.max(0, Math.ceil(applyFoldAnchor.getBoundingClientRect().bottom - bar - 1));
    const sMax = Math.floor($('step-title').getBoundingClientRect().top - E2 + 1);
    if (sMin <= sMax) sheet.scrollTop = sMin; else sheet.scrollTop = Math.max(0, sMax);
  } else {
    sheet.scrollTop = 0;
  }
  if (Math.abs(sheet.scrollTop - prev) > 1) sheet.dispatchEvent(new Event('scroll'));
}
let lastZone = '';
/* a row that cannot rest whole above the fold (the long verdict needs the
   room) is hidden while it straddles the port's top edge, so no glyph is ever
   sliced there. Applies to the answer rows only; the verdict never hides. */
function hideCutRows() {
  const g = $('guide-content');
  const sh = $('sheet');
  if (!g || !sh) return;
  const stacked = getComputedStyle(sh).display !== 'contents';
  const port = stacked ? sh : g; // the scroller that owns the rows
  const gt = port.getBoundingClientRect().top;
  const gb = Math.min(port.getBoundingClientRect().bottom, $('journey-controls').getBoundingClientRect().top) - 4; /* the pinned bar's top edge is the visible port bottom */
  g.querySelectorAll('#answers .question, #answers .choice-settled, #answers button').forEach((el) => {
    if (el.id === 'teachback') { el.style.visibility = ''; return; } /* a real control: never hidden, the scroller brings it in */
    const r = el.getBoundingClientRect();
    const cutTop = r.top < gt - 1 && r.bottom > gt + 1;
    const cutBottom = g.classList.contains('retry') && r.top < gb && r.bottom > gb + 1;
    el.style.visibility = (cutTop || cutBottom) ? 'hidden' : '';
  });
}
{ const g0 = $('guide-content'); if (g0) g0.addEventListener('scroll', hideCutRows, { passive: true }); const s0 = $('sheet'); if (s0) s0.addEventListener('scroll', hideCutRows, { passive: true }); }
let replayStep = -1;
/* ONE thing at a time on a phone (the user's rule, Nov 27 PM). Each step is a
   playlist of single-focus screens, only the current one visible:
   ask (question + chips) -> watch (the toy alone) -> result (verdict + the
   answer) or retry (repair + the remaining chips). Show-it-again re-enters
   watch; the bar's replay returns to the result. Desktop keeps two columns. */
function screenOf() {
  const st = STEPS[journey.step];
  if (st.id === 'cover') return null;
  const zone = zoneState(st);
  if ($('workshop').classList.contains('replay')) return 'watch';
  if (zone.active === 'scene') return 'watch';
  if (st.id === 'dial' && scene && scene.tested && !scene.seen && journey.acted && journey.acted[st.id]) return 'watch'; // r8: hold the counters and the measured verdict until the child presses
  if (zone.active === 'question') return journey.acted[st.id] ? 'retry' : 'ask';
  return 'result';
}
function syncScreen() {
  const w = $('workshop');
  const sc = screenOf();
  const prev = w.getAttribute('data-screen');
  if (sc) w.setAttribute('data-screen', sc); else w.removeAttribute('data-screen');
  { const st0 = STEPS[journey.step]; const held = !!(st0.id === 'dial' && scene && scene.tested && !scene.seen && journey.acted && journey.acted[st0.id] && sc === 'watch' && !w.classList.contains('replay')); w.toggleAttribute('data-hold', held); }
  if (prev !== sc) { syncBarH(); fit(); draw(); setTimeout(() => { syncBarH(); fit(); draw(); }, 80); }
}
function renderGuide() {
  const st = STEPS[journey.step];
  const zone = zoneState(st);
  const settled = zone.active === 'question' || zone.active === 'done';
  $('step-copy').classList.toggle('settled', settled);
  $('workshop').classList.toggle('settled', settled);
  const sheet = $('sheet');
  if (sheet && sheet.scrollTop) sheet.scrollTop = 0;
  const zoneChangedFrom = lastZone;
  lastZone = zone.active;
  $('step-title').textContent = st.title;
  const isTransfer = !!st.transfer;
  const acted = !!journey.acted[st.id];
  const guessed = guessMade(st);
  const qid = isTransfer ? 'transfer' : st.question;
  /* the predict state asks the question; the scene zone carries the action
     instruction; verdict and done let the feedback speak */
  $('step-copy').textContent = zone.active === 'question' && !acted
    ? ''
    : zone.active === 'scene'
      ? (isTransfer ? 'Your guess is in. Now walk the beat and watch.' : st.copy)
      : (st.id === 'cover' ? st.copy : '');
  /* desktop port, question zone: the intro copy is stale once the question
     arrives, and the scroll-to-question clamp (maxS) can leave its last line
     sliced at the port's top edge (1280x800 find, gate r6). The phone fold
     already hides it in this zone; match that here. Desktop-only: the fold JS
     early-returns when the sheet is display:contents, so hiding the copy here
     cannot collapse the phone port's anchor geometry. */
  const desktopPort = sheet && getComputedStyle(sheet).display === 'contents';
  const qZone = desktopPort && zone.active === 'question';
  $('step-copy').style.display = qZone ? 'none' : '';
  /* and the title goes too: with only the copy hidden, title+question+chips
     still exceed the port by ~13px at 1280x800, so the scroll-to-question
     lands mid-title and slices it; dropping the stale header rows lets the
     active read (question + chips) rest whole with no scroll at all. */
  $('step-title').style.display = qZone ? 'none' : '';
  /* replay: after the toy has run, 'Show it again' hands the whole stage back
     (the sheet steps aside) so the second try is a real re-watch; the verdict
     beat and the done state both keep it live */
  const rp = $('replay');
  if (rp) {
    const showRp = settled && !!journey.acted[st.id] && !!st.question || (settled && isTransfer && !!journey.acted[st.id]);
    rp.style.display = showRp ? '' : 'none';
    if (replayStep !== journey.step) { $('workshop').classList.remove('replay'); rp.querySelector('span').textContent = 'Show it again'; rp.setAttribute('aria-label', 'Show it again'); }
    rp.onclick = () => {
      const on = $('workshop').classList.toggle('replay');
      const sh = $('sheet'); if (sh) sh.scrollTop = 0;
      const gc = $('guide-content'); if (gc) gc.scrollTop = 0;
      syncBarH(); fit();
      setTimeout(() => { syncBarH(); fit(); draw(); }, 420);
      replayStep = on ? journey.step : -1;
      rp.querySelector('span').textContent = on ? 'Back to the question' : 'Show it again';
      rp.setAttribute('aria-label', rp.querySelector('span').textContent);
    };
  }
  const box = $('answers');
  box.innerHTML = '';
  answerEls.length = 0;
  const q = isTransfer ? transfer : st.question ? questions[st.question] : null;
  if (q) {
    box.classList.toggle('locked', zone.active === 'scene');
    const answered = isTransfer ? journey.transferChoice !== null : journey.answers[st.question] !== undefined;
    const wrongList = journey.wrongs[qid] || [];
    const pickMsgFor = (i) => isTransfer ? { type: 'answerTransfer', choice: i } : { type: 'answer', question: st.question, choice: i };
    if (zone.active !== 'scene') {
      const h = document.createElement('p');
      h.className = 'question';
      h.textContent = q.title;
      box.appendChild(h);
    }
    if (!guessed) {
      /* PREDICT: chips are GUESSES, neutral, no right or wrong yet */
      q.choices.forEach((c, i) => {
        const b = document.createElement('button');
        b.textContent = c;
        b.className = 'answer-enter guess';
        b.addEventListener('click', () => {
          journey = reduceJourney(journey, { type: 'guess', question: qid, choice: i });
          renderGuide(); buildDock(); draw();
        });
        box.appendChild(b);
        answerEls.push(b);
      });
    } else if (zone.active === 'scene') {
      const g = journey.guesses[qid];
      const m = document.createElement('p');
      m.className = 'choice-settled guess-pinned';
      m.setAttribute('role', 'note');
      m.setAttribute('aria-label', `Your guess: ${q.choices[g]}`);
      m.textContent = `Your guess: ${q.choices[g]}`;
      box.appendChild(m);
      answerEls.push(m);
    } else if (!answered) {
      /* VERDICT on a wrong guess: the guess locks as an X marker and the other
         chips stay live for the second try */
      const g = journey.guesses[qid];
      const w = document.createElement('p');
      w.className = 'choice-settled chosen wrong';
      w.setAttribute('role', 'note');
      w.setAttribute('aria-label', `Your guess: ${q.choices[g]}: not what the toy showed`);
      w.textContent = q.choices[g];
      box.appendChild(w);
      answerEls.push(w);
      q.choices.forEach((c, i) => {
        if (i === g || wrongList.includes(i)) return;
        const b = document.createElement('button');
        b.textContent = c;
        b.className = 'answer-enter';
        b.addEventListener('click', () => { journey = reduceJourney(journey, pickMsgFor(i)); renderGuide(); });
        box.appendChild(b);
        answerEls.push(b);
      });
    } else {
      /* DONE: the right choice is always SHOWN; wrong tries stay as X markers,
         evidence of what he tried, never a score */
      const picked = isTransfer ? journey.transferChoice : journey.answers[st.question];
      const g2 = journey.guesses[qid];
      const xMarks = [...new Set([...(g2 !== undefined && g2 !== picked ? [g2] : []), ...wrongList])];
      for (const wi of xMarks) {
        const w = document.createElement('p');
        w.className = 'choice-settled wrong';
        w.setAttribute('role', 'note');
        w.setAttribute('aria-label', `Try: ${q.choices[wi]}: not quite`);
        w.textContent = q.choices[wi];
        box.appendChild(w);
        answerEls.push(w);
      }
      const m = document.createElement('p');
      m.className = 'choice-settled chosen right';
      m.setAttribute('role', 'note');
      m.setAttribute('aria-label', `The answer: ${q.choices[picked]}: correct`);
      m.textContent = q.choices[picked];
      box.appendChild(m);
      answerEls.push(m);
    }
  }
  let fb = '';
  if (isTransfer && journey.transferFeedback) fb = transfer.why[journey.feedbackChoice ?? journey.transferChoice];
  else if (st.question && journey.feedbackFor === st.question) fb = questions[st.question].why[journey.feedbackChoice ?? journey.answers[st.question]];
  if (fb && q) {
    const rightIdx = q.answer;
    const settledQ = isTransfer ? journey.transferChoice !== null : journey.answers[qid] !== undefined;
    const pickRight = journey.feedbackChoice === rightIdx;
    const wrongL = journey.wrongs[qid] || [];
    const CALL_PREFIX = { still: 'You called it!', rule: 'Sharp call!', expert: 'Right on the nose!', compare: 'You saw it coming!', real: 'Spot on!', transfer: 'Nailed it!' };
    const RETRY_PREFIX = { still: 'Got it!', rule: 'There it is!', expert: 'Now you see it!', compare: 'That is the one!', real: 'Got it now!', transfer: 'There it is!' };
    if (pickRight && wrongL.length === 0 && journey.guesses[qid] === rightIdx) fb = (CALL_PREFIX[qid] || 'You called it!') + ' ' + fb;
    else if (pickRight) fb = (RETRY_PREFIX[qid] || 'Got it!') + ' ' + fb;
    else fb += settledQ ? ` The one that fits is marked above.` : ' Watch what happened, then pick once more.';
  } else if (q && acted && guessed) {
    /* the verdict beat: the toy just contradicted the guess; that choice's own repair speaks */
    const open = isTransfer ? journey.transferChoice === null : journey.answers[qid] === undefined;
    if (open) { const g = journey.guesses[qid]; fb = (g !== undefined && g !== q.answer) ? q.why[g] : ''; }
  }
  if (isTransfer && journey.transferFeedback && !journey.taughtBack) {
    const tb = document.createElement('button');
    tb.id = 'teachback';
    tb.className = 'icon-text';
    tb.textContent = 'Say it in your own words';
    tb.style.marginTop = '16px';
    tb.addEventListener('click', () => {
      journey = reduceJourney(journey, { type: 'teachback' }); renderGuide();
      /* gate 3 r3: the teach-back opens at the top of the feedback, never mid-sentence */
      const toFb = () => { const sh = $('sheet'); const port = (sh && getComputedStyle(sh).display !== 'contents') ? sh : $('guide-content'); const f = $('feedback'); if (!port || !f) return; port.scrollTop = Math.max(0, port.scrollTop + f.getBoundingClientRect().top - port.getBoundingClientRect().top - 8); };
      requestAnimationFrame(toFb); setTimeout(toFb, 80); setTimeout(toFb, 520);
    });
    box.appendChild(tb);
  }
  const teachState = isTransfer && journey.taughtBack; // r8: the teach-back is its own screen, question first
  $('workshop').classList.toggle('teach', teachState);
  document.querySelectorAll('#teachback2').forEach((x) => x.remove());
  if (teachState) {
    fb = journey.taughtShown ? `${teachback.prompt}\n\n${teachback.reveal}` : teachback.prompt;
    if (!journey.taughtShown) {
      const t2 = document.createElement('button');
      t2.id = 'teachback2'; t2.className = 'icon-text'; t2.textContent = 'Show one good way'; t2.style.margin = '16px 0 0'; t2.style.order = '99';
      t2.addEventListener('click', () => { journey = reduceJourney(journey, { type: 'teachback' }); renderGuide(); const f = $('feedback'); if (f) { f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); const sh = $('sheet'); const port = (sh && getComputedStyle(sh).display !== 'contents') ? sh : $('guide-content'); if (port) port.scrollTop = 0; } });
      $('feedback').insertAdjacentElement('afterend', t2);
    }
  }
  $('feedback').textContent = fb;
  /* gate 3 r2: a repair that waits on a second pick reads FIRST, the question and
     chips sit below it, and the port rests with the repair at its top edge */
  const retryOpen = !!(fb && q && (isTransfer ? journey.transferChoice === null : journey.answers[qid] === undefined));
  { const gcm = $('guide-content'), fbm = $('feedback'), ans = $('answers');
    if (retryOpen) gcm.insertBefore(fbm, ans); else if (gcm.lastElementChild !== fbm) gcm.appendChild(fbm); }
  { const b2 = $("teachback2"); if (b2 && b2.parentNode) b2.parentNode.appendChild(b2); } /* r8: the press sits below the question */
  $('guide-content').classList.toggle('retry', retryOpen);
  const restRetry = () => {
    if (!retryOpen) return;
    const sh = $('sheet'); const stacked = sh && getComputedStyle(sh).display !== 'contents';
    const port = stacked ? sh : $('guide-content');
    if (!port) return;
    const f = $('feedback');
    const d = f.getBoundingClientRect().top - port.getBoundingClientRect().top;
    const maxS = port.scrollHeight - port.clientHeight;
    port.scrollTop = Math.max(0, Math.min(port.scrollTop + d, maxS));
    hideCutRows();
  };
  if (retryOpen) { requestAnimationFrame(restRetry); setTimeout(restRetry, 80); setTimeout(restRetry, 520); }
  // desktop: the port is the scroller - bring the active read into view on zone
  // transitions (question after acting, feedback after answering) so no chip or
  // feedback line ever rests sliced by the port edge (cur 1280 find, Nov 20)
  const gc = $('guide-content');
  // deferred one frame: sibling renderGuide calls in the same batch rebuild the
  // answers box, and the empty-box moment clamps scrollTop back to 0 (Nov 20)
  if (gc && sheet && getComputedStyle(sheet).display === 'contents') {
    const z = zone.active, from = zoneChangedFrom, hasFb = !!fb;
    if (z === 'done' && hasFb) { /* v5: ONE owner for the post-answer rest - keep an enabled #teachback in view; re-applied after every later settle/snap scroll (80ms..2.6s), same step only */
          const stp5 = journey.step;
          const ownRest = () => { if (journey.step !== stp5) return; const g5 = $('guide-content'); const tbE = $('teachback');
            if (!g5 || !tbE || tbE.disabled || tbE.getBoundingClientRect().height <= 0 || getComputedStyle($('sheet')).display !== 'contents') return;
            const dt = tbE.getBoundingClientRect().top - g5.getBoundingClientRect().top; if (dt < 0 || dt > g5.clientHeight - 20) g5.scrollTop = Math.max(0, Math.min(g5.scrollHeight - g5.clientHeight, g5.scrollTop + dt - 8)); };
          ownRest(); [80, 300, 600, 1000, 1500, 2100, 2600].forEach((ms) => setTimeout(ownRest, ms)); }
    requestAnimationFrame(() => {
      const gc2 = $('guide-content');
      if (!gc2 || getComputedStyle($('sheet')).display !== 'contents') return;
      if (z === 'question' && from === 'scene') {
        const qEl = document.querySelector('#answers .question');
        if (qEl) gc2.scrollTop = Math.max(0, gc2.scrollTop + qEl.getBoundingClientRect().top - gc2.getBoundingClientRect().top - 8);
      } else if (z === 'done' && from === 'question' && hasFb) {
        const d = $('feedback').getBoundingClientRect().bottom - gc2.getBoundingClientRect().bottom + 8;
        if (d > 0) {
          /* gate r3: scrolling the feedback into view must not slice a row at the
             port's top edge - land on the smallest whole-row boundary that still
             reaches the feedback (row tops measured in scroll coordinates) */
          const maxS = gc2.scrollHeight - gc2.clientHeight;
          const want = Math.min(gc2.scrollTop + d, maxS);
          const gcTop = gc2.getBoundingClientRect().top;
          const rows = [$('step-title'), $('step-copy'), ...gc2.querySelectorAll('#answers .question, #answers button, #answers .choice-settled, #feedback, #teachback')]
            .filter(Boolean)
            .map((el) => el.getBoundingClientRect().top - gcTop + gc2.scrollTop)
            .sort((a, b) => a - b);
          const boundary = rows.find((t) => t >= want - 1);
          gc2.scrollTop = Math.max(0, Math.min(boundary === undefined ? maxS : boundary, maxS));
        }

      }
    });
    /* no row may rest sliced at the port's top edge: after the verdict lands
       (and again once the settle animation is done) move down to the next
       whole row. Rows measured in scroll coordinates. */
    const snapRows = () => {
      const g = $('guide-content');
      if (!g || !$('sheet') || getComputedStyle($('sheet')).display !== 'contents') return;
      const gt = g.getBoundingClientRect().top;
      const rows = [$('step-title'), $('step-copy'), ...g.querySelectorAll('#answers .question, #answers button, #answers .choice-settled, #feedback, #teachback')]
        .filter((el) => el && el.getBoundingClientRect().height > 0)
        .map((el) => { const r = el.getBoundingClientRect(); return { top: r.top - gt + g.scrollTop, bottom: r.bottom - gt + g.scrollTop }; });
      const s = g.scrollTop;
      const cut = rows.find((r) => r.top < s - 1 && r.bottom > s + 1);
      if (cut) {
        const next = rows.filter((r) => r.top >= s - 1).map((r) => r.top).sort((a, b) => a - b)[0];
        g.scrollTop = Math.min(next === undefined ? g.scrollHeight : next, g.scrollHeight - g.clientHeight);
      }
      hideCutRows();
    };
    setTimeout(snapRows, 60); setTimeout(snapRows, 500);
  }
  /* coach-voice round (user's designed-progress rule, Nov 27): the generic dots
     become a TICK TRAIL, one named tick per chapter, the app's own motif
     (the clock ticks). Done = filled, current = filled and twice as tall,
     not yet visited = outline, so state reads without color. Decorative on
     purpose (Back/Next stay the navigation) with per-chapter accessible names. */
  const prog = $('progress');
  prog.innerHTML = '';
  const progName = document.createElement('span');
  progName.id = 'progress-name';
  progName.textContent = STEPS[journey.step].title;
  prog.appendChild(progName);
  const track = document.createElement('span');
  track.className = 'track';
  for (let i = 1; i < STEP_COUNT; i++) {
    const stI = STEPS[i];
    const qidI = stI.transfer ? 'transfer' : stI.question;
    const done = stI.transfer ? journey.transferChoice !== null : (qidI ? journey.answers[qidI] !== undefined : journey.step > i);
    const d = document.createElement('span');
    d.className = 'seg' + (i === journey.step ? ' current' : done ? ' done' : '');
    const state = i === journey.step ? 'current chapter' : done ? 'completed' : 'not yet visited';
    d.setAttribute('role', 'img');
    d.setAttribute('aria-label', `Chapter ${i} of ${STEP_COUNT - 1}: ${stI.title}, ${state}`);
    track.appendChild(d);
  }
  prog.appendChild(track);
  const back = $('back');
  const backGone = journey.step === 0;
  back.disabled = false;
  back.classList.toggle('gone', backGone);
  back.tabIndex = backGone ? -1 : 0;
  const next = $('next');
  const nextGone = !zone.nextEnabled;
  next.disabled = false;
  next.classList.toggle('gone', nextGone);
  next.tabIndex = nextGone ? -1 : 0;
  const note = $('gate-note');
  if (note) { note.textContent = nextGone ? zone.why : ''; note.hidden = !nextGone; }
  syncBarH(); // the note and Next visibility change the bar height per state: keep --barH live or the settled sheet slides under the bar (gate r5, 320 step 3)
  // a hidden Next keeps a short one-line label: the why lives only in the gate-note -
  // a wrapping hidden label inflates the actions row (gate r4: bar swallowed chip 3)
  if (journey.step === 0) next.innerHTML = 'Start learning <span aria-hidden="true">→</span>';
  else if (journey.step === STEP_COUNT - 1) next.innerHTML = 'Begin again <span aria-hidden="true">↺</span>';
  else next.innerHTML = 'Next <span aria-hidden="true">→</span>';
  const scroller = () => { const sh = $('sheet'); return (sh && getComputedStyle(sh).display !== 'contents') ? sh : $('guide-content'); };
  if (fb) {
    const gp = scroller();
    if (gp === $('sheet')) {
      /* stacked shell (r5 item 7): scrollIntoView + 10 could rest with the top
         answer row sliced under the header (gate: 320x568, wrong pick). Land on
         the smallest whole-row scroll that still shows the CHOSEN chip and the
         full feedback. All math in rendered-rect deltas from the current scroll,
         so the settled translateY cancels out. */
      const pr = gp.getBoundingClientRect();
      const cur = gp.scrollTop;
      const fbEl = $('feedback');
      const chosen = document.querySelector('#answers button[aria-pressed="true"]');
      const lo = Math.max(cur + (fbEl.getBoundingClientRect().bottom - pr.bottom),
        chosen ? cur + (chosen.getBoundingClientRect().bottom - pr.bottom) : 0, 0);
      const maxS = gp.scrollHeight - gp.clientHeight;
      const rows = [$('step-title'), $('step-copy'), document.querySelector('#answers .question'), ...document.querySelectorAll('#answers button'), fbEl, $('teachback')]
        .filter(Boolean)
        .map((el) => cur + (el.getBoundingClientRect().top - pr.top))
        .filter((s) => s >= lo - 1)
        .sort((a, b) => a - b);
      /* when chosen + full feedback fit together the boundary keeps both (the
         gate's wrong-pick case); when they cannot (long correct-pick feedback),
         the feedback rests fully visible like the desktop rule and the chosen
         chip scrolls out whole - never sliced at either port edge */
      const s = Math.max(0, Math.min(rows.length ? rows[0] : lo, maxS));
      gp.scrollTop = s;
      setTimeout(hideCutRows, 60); setTimeout(hideCutRows, 520);
    } else {
      /* short-landscape two-column: rest at the bottom - the bottom pad (>= bar
         height) lifts the feedback end clear of the pinned bar; the fades cue
         both port edges (gate r5 d: feedback ran under the Next bar) */
      gp.scrollTop = gp.scrollHeight;
    }
  }
  else {
    const gp = scroller();
    gp.scrollTop = 0;
    if (gp === $('sheet')) {
      /* fold after the 350ms settle transition lands - rects mid-slide are wrong */
      const atStep = journey.step;
      setTimeout(() => {
        if (journey.step !== atStep) return;
        if (document.querySelector('#answers button[aria-pressed="true"]')) return; // answered: the feedback fold owns the scroll
        if ($('feedback').textContent.trim()) return; // a verdict is showing (auto-settled right guess has no pressed chip): its fold owns the scroll
        questionRestFold();
      }, 460);
    }
  }
  $('step-title').focus({ preventScroll: true });
  buildDock();
  draw();
  schedulePreTapAlign();
  syncScreen();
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
  const covering = st.scene === 'cover';
  $('workshop').classList.toggle('covering', covering);
  syncBarH();
  fit();
  if (covering && !reducedMotion && !scene.playing) {
    scene.playing = true; lastWall = null;
    if (!rafId) rafId = requestAnimationFrame(tickFrame);
  }
  draw();
  ensureIdle();
}

/* settled question rest fold (gate r5, 320x568 step 3): the settled port has no
   whole-row rule, so a third tall chip could rest sliced at the port bottom with
   the fade crossing text. Fold in the gap after the last fully-fitting row: the
   next row's edge peeks through the 12px fade as the scroll cue, no text crosses. */
function questionRestFold() {
  const sheet = $('sheet');
  if (!sheet || getComputedStyle(sheet).display === 'contents') return;
  if (!$('workshop').classList.contains('settled')) return;
  const fade = 12;
  const rows = [$('step-title'), $('step-copy'), document.querySelector('#answers .question'), ...document.querySelectorAll('#answers button')]
    .filter((el) => el && el.getBoundingClientRect().height > 0);
  if (!rows.length) return;
  const pr = sheet.getBoundingClientRect();
  const last = rows[rows.length - 1].getBoundingClientRect();
  const first = rows[0].getBoundingClientRect();
  /* smallest scroll that rests the LAST row whole above the fade; clamped so the
     first row never slices at the top edge. Everything visible beats a hidden
     answer below the fold for a kids' quiz; the scene strip yields the space. */
  const need = last.bottom - (pr.bottom - fade - 4);
  const maxS = sheet.scrollHeight - sheet.clientHeight;
  let d = Math.min(need, first.top - pr.top - 6);
  d = Math.max(-sheet.scrollTop, Math.min(d, maxS - sheet.scrollTop));
  if (Math.abs(d) >= 1) sheet.scrollTop += d;
}

/* ---------- chrome ---------- */
function syncBarH() {
  const bar = $('journey-controls');
  if (bar) $('workshop').style.setProperty('--barH', `${bar.offsetHeight}px`);
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { syncBarH(); fit(); });
$('next').addEventListener('click', () => {
  if (journey.step === STEP_COUNT - 1) go('reset');
  else go(journey.step === 0 ? 'start' : 'next');
});
$('back').addEventListener('click', () => go('back'));

/* theme: Light default + a manual Dark choice, persisted (user rule: no OS-follow) */
const THEME_KEY = 'mcl-theme';
/* storage can be denied (private modes, embedded contexts): a failed read falls
   back to Light; a failed write still lets the palette apply in memory (r6) */
const themeRead = () => { try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; } };
const themeWrite = (v) => { try { localStorage.setItem(THEME_KEY, v); } catch (e) { /* persistence is best-effort */ } };
const applyTheme = (t) => {
  const dark = t === 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : '';
  const tb = $('theme-toggle');
  if (tb) {
    tb.setAttribute('aria-pressed', dark ? 'true' : 'false');
    tb.textContent = dark ? '☀' : '☾';
    const lab = dark ? 'Switch to light' : 'Switch to dark';
    tb.title = lab; tb.setAttribute('aria-label', lab);
  }
  syncPalette(); draw();
};
applyTheme(themeRead() === 'dark' ? 'dark' : 'light');
$('theme-toggle').addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  applyTheme(dark ? 'dark' : 'light'); // palette first: applies even if the save throws
  themeWrite(dark ? 'dark' : 'light');
});

/* ---------- test evidence ---------- */
function dockCanvasRect() {
  const stage = sceneCanvas.parentElement.getBoundingClientRect();
  const d = $('scene-dock').getBoundingClientRect();
  if (!d.height) return null;
  return { x0: d.left - stage.left, y0: d.top - stage.top, x1: d.right - stage.left, y1: d.bottom - stage.top };
}
export function sceneMarks() { return JSON.parse(JSON.stringify(layoutMarks)); }
export function journeyEvidence() {
  const z = zoneState(STEPS[journey.step]);
  return {
    step: journey.step,
    stepId: STEPS[journey.step].id,
    playing: !!(scene && scene.playing),
    dock: [...$('scene-dock').children].map((b) => b.textContent),
    answers: { ...journey.answers },
    guesses: { ...journey.guesses },
    wrongs: { ...journey.wrongs },
    acted: { ...journey.acted },
    zone: z.active,
    nextEnabled: z.nextEnabled,
    nextDisabled: $('next').classList.contains('gone'),
    stageVisibleH: Math.round(Math.min($('model-stage').getBoundingClientRect().bottom, $('sheet').getBoundingClientRect().top > $('model-stage').getBoundingClientRect().top ? $('sheet').getBoundingClientRect().top : 1e9) - $('model-stage').getBoundingClientRect().top),
    nextGone: $('next').classList.contains('gone'),
    gateNote: ($('gate-note') && !$('gate-note').hidden) ? $('gate-note').textContent : '',
    nextText: $('next').textContent,
    cue: $('cue').hidden ? null : z.active,
    answersLocked: $('answers').classList.contains('locked'),
    dockLocked: $('scene-dock').classList.contains('locked'),
    transferChoice: journey.transferChoice,
    feedback: $('feedback').textContent,
    ticks: scene && scene.ticks !== undefined ? scene.ticks : null,
    measured: scene ? !!scene.measured : null,
    raced: scene ? !!scene.raced : null,
    flew: scene ? !!scene.flew : null,
    walked: scene ? !!scene.walked : null,
    homeTicks: scene && scene.home && scene.home.tickTime !== undefined && scene.tm !== undefined ? Math.floor(scene.tm / scene.home.tickTime + 1e-6) : null,
    cartTicks: scene && scene.cart && scene.tm !== undefined ? Math.floor(scene.tm / scene.cart.tickTime + 1e-6) : null,
    gamma: scene && scene.cart ? scene.cart.g : (scene && scene.clock ? scene.clock.g : null),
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


/* Desktop keyboard journey (standing rule): ArrowRight = next, ArrowLeft = back at every size; last step no-op.
   Gated Next stays gated; ignored in inputs/buttons/dialogs and with modifiers. */
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.repeat) return;
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
  if (document.querySelector('dialog[open]')) return;
  if (e.key === 'ArrowRight' && journey.step === STEP_COUNT - 1 && !['scene', 'review'].includes(zoneState(STEPS[journey.step]).active)) return; /* last step: ArrowRight is a no-op (restart stays a button); a scene verb or reveal still answers to the key */
  const fire = (id) => { const b = $(id); if (b && !b.disabled && !b.classList.contains('gone')) { e.preventDefault(); b.click(); } };
  if (e.key === 'ArrowRight') fire('next');
  else if (e.key === 'ArrowLeft') fire('back');
});

/* ---------- go ---------- */
syncPalette();
enterScene();
renderGuide();
fit();
