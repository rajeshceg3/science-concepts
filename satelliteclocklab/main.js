// The Satellite-Clock Lab - main app. Charcoal-and-ink scenes driven only
// by model.js. One active zone at a time; calm main view; learner-started
// motion; the honest limits stay visible.
import { motionSlowPerDay, heightFastPerDay, netFastPerDay, mapErrorKm, MICRO } from './model.js';
import {
  questions, transfer, teachback, STEP_COUNT, createJourney, reduceJourney,
} from './learning.js';

const $ = (id) => document.getElementById(id);
const sceneCanvas = $('scene');
const sctx = sceneCanvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const STEPS = [
  { id: 'cover', title: 'How can your map be right with clocks that disagree?',
    copy: 'Come try a puzzle with me. Your phone finds you using clocks in the sky, but those clocks don\'t quite agree. How can your map still get your position right?',
    scene: 'cover' },
  { id: 'pings', title: 'How do ticking satellites find you?',
    copy: 'Remember counting the seconds between lightning and thunder to tell how far the storm is? Your phone plays that game with ticking satellites. Tap Send the ticks and watch it catch them.',
    more: 'The phone times each shout; a nearer satellite\'s arrives sooner. A ring that far around each satellite crosses in one place: you. So the clocks need billionths of a second.',
    question: 'pings', scene: 'pings' },
  { id: 'fast', title: 'What does speed do to a clock?',
    copy: 'You know how time seems to crawl in a long queue? That is just a feeling, but a racing clock really does tick slower, and scientists measure it. Tap Race the satellite and watch both clocks count.',
    more: 'A racing clock ticks slower: at GPS speed, 7 millionths of a second behind every day, measured again and again. We drew the gap much bigger so you can see it.',
    question: 'fast', scene: 'fastsat' },
  { id: 'high', title: 'What does weaker gravity do to a clock?',
    copy: 'Think of gravity like a backpack: the heavier it feels, the slower you go. Way up high the backpack is lighter, and the clock ticks faster. Tap Lift the clock and watch its tick change.',
    more: 'Weaker gravity, faster clock. In orbit the clock runs 45 millionths of a second ahead every day, measured. Even one foot of height changes a lab clock\'s tick: gravity changes time itself.',
    question: 'high', scene: 'lift' },
  { id: 'both', title: 'Which change wins, speed or height?',
    copy: 'Imagine a scorekeeper adding 45 points and taking 7 away each round. The score still grows. The clock\'s two changes work like that, in millionths of a second each day. Tap Weigh the effects and watch which side wins.',
    more: 'Speed slows the clock 7 millionths of a second a day; height speeds it 45. They subtract: 38 ahead every day, 38,000 billionths, and the map needs billionths. Speed and gravity are the real causes.',
    question: 'both', scene: 'ledger' },
  { id: 'drift', title: 'What happens to the dot on your map if nobody fixes it?',
    copy: 'A watch that gains a second a day feels fine, until you are late for lunch. Now imagine nobody ever fixed the satellite clocks. Tap Skip the fix and watch ten days go by.',
    more: 'The error grows 38 millionths of a second a day; at light speed each day becomes about 10 km of map error. Two minutes and the fix is false; ten days, 115 km off. Real arithmetic.',
    question: 'drift', scene: 'drift' },
  { id: 'fix', title: 'How do engineers keep your map right anyway?',
    copy: 'You know the trick of setting your watch a few minutes fast so you are never late? That is what the engineers really do. Tap Fix the clock, then watch the same ten days.',
    more: 'Before launch each satellite clock is set a hair slow, exactly 38 millionths of a second a day, so racing and high it ticks on time. Receivers correct the rest. GPS passes Einstein\'s test daily.',
    question: 'fix', scene: 'fix' },
  { id: 'transfer', title: 'The leaky boat: what happens to it?', scene: 'boat', transfer: true },
];

/* ---------- one active zone at a time ---------- */
function stepNeeds(st) {
  if (st.id === 'cover') return null;
  const action = {
    pings: 'ping', fast: 'race', high: 'lift',
    both: 'weigh', drift: 'drift', fix: 'fix', transfer: 'pour',
  }[st.id];
  return { action, question: st.transfer ? 'transfer' : st.question || null };
}
const WHY_ACT = {
  ping: 'Send the ticks first',
  race: 'Race the satellite first',
  lift: 'Lift the clock first',
  weigh: 'Weigh the effects first',
  drift: 'Skip the fix first',
  fix: 'Fix the clock first',
  pour: 'Pour the day first',
};
function questionDone(st) {
  const n = stepNeeds(st);
  if (!n || !n.question) return true;
  return n.question === 'transfer' ? journey.transferChoice !== null : journey.answers[st.question] !== undefined;
}
function guessMade(st) {
  const n = stepNeeds(st);
  if (!n || !n.question) return true;
  return journey.guesses[n.question] !== undefined;
}
function zoneState(st) {
  const n = stepNeeds(st);
  if (!n) return { active: 'none', nextEnabled: true };
  /* Socratic order (his rule, Nov 26 PM; Gate B: prediction before reveal):
     the question comes FIRST ('What do you think?') and the toy stays locked
     until he commits a guess; then he touches and watches; the toy confirms
     or contradicts the guess; a wrong guess earns one more try. Next only
     ever on his press; replay stays live once the toy has run. */
  if (!guessMade(st)) return { active: 'question', nextEnabled: false, why: 'Your guess comes first' };
  if (!journey.acted[st.id]) return { active: 'scene', nextEnabled: false, why: WHY_ACT[n.action] };
  if (!questionDone(st)) return { active: 'question', nextEnabled: false, why: 'Watch what happened, then pick once more' };
  return { active: 'done', nextEnabled: true };
}
function markActed() {
  const st = STEPS[journey.step];
  const n = stepNeeds(st);
  if (!n || journey.acted[st.id] || !scene) return;
  let ok = false;
  if (n.action === 'ping') ok = !!scene.pinged;
  else if (n.action === 'race') ok = !!scene.raced;
  else if (n.action === 'lift') ok = !!scene.lifted;
  else if (n.action === 'weigh') ok = !!scene.weighed;
  else if (n.action === 'drift') ok = !!scene.drifted;
  else if (n.action === 'fix') ok = !!scene.fixed;
  else if (n.action === 'pour') ok = !!scene.poured;
  if (ok) {
    journey = reduceJourney(journey, { type: 'acted', step: st.id });
    /* verdict on a RIGHT guess: the toy confirmed it - settle on the spot so
       the feedback says 'You called it!' and Next arms (Gate B flow). A wrong
       guess stays open: verdict state offers the second try. */
    if (n.question) {
      const q = n.question === 'transfer' ? transfer : questions[n.question];
      const g = journey.guesses[n.question];
      if (g !== undefined && g === (q.answer ?? 0)) {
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
  const base = { id: step.scene, stepId: step.id, playing: false, t: 0, prog: 0 };
  if (step.scene === 'pings') return { ...base, pinged: false };
  if (step.scene === 'fastsat') return { ...base, raced: false };
  if (step.scene === 'lift') return { ...base, lifted: false };
  if (step.scene === 'ledger') return { ...base, weighed: false };
  if (step.scene === 'drift') return { ...base, drifted: false };
  if (step.scene === 'fix') return { ...base, fixed: false };
  if (step.scene === 'boat') return { ...base, poured: false };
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
  /* labels NEVER scale with the art fit-transform: positions map through
     tfX/tfY, but the glyphs keep their real px size (gate r10: the 13px
     legibility floor applies to RENDERED pixels - 11px labels under k~0.6
     painted at 7px). */
  ctx.save();
  if (artTf) { const dpr = Math.min(devicePixelRatio || 1, 2); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color || palette.ink;
  ctx.fillText(str, tfX(x), tfY(y));
  ctx.restore();
}

/* layout marks: bounding boxes of drawn text/art, for the no-overlap gate.
   Text marks are recorded in SCREEN space (they are drawn there) and carry
   the rendered px size (s) and final string (t) so the audit can assert the
   13px floor and catch any ellipsized string. */
const layoutMarks = {};
const layoutTexts = new Set();  // every text mark
const layoutChips = new Set();  // text marks with a paper chip behind (art may tuck under by design)
function markReset() { for (const key in layoutMarks) delete layoutMarks[key]; layoutTexts.clear(); layoutChips.clear(); }
let artTf = null; // {cx, cyActual, cyRef, k} while scene art draws under a fit-scale
const tfX = (x) => (artTf ? artTf.cx + (x - artTf.cx) * artTf.k : x);
const tfY = (y) => (artTf ? artTf.cyActual + (y - artTf.cyRef) * artTf.k : y);
function noteRect(name, x0, y0, x1, y1) {
  x0 = tfX(x0); x1 = tfX(x1); y0 = tfY(y0); y1 = tfY(y1);
  mergeMark(name, { x0: Math.min(x0, x1), y0: Math.min(y0, y1), x1: Math.max(x0, x1), y1: Math.max(y0, y1) });
}
function mergeMark(name, r) {
  const cur = layoutMarks[name];
  layoutMarks[name] = cur
    ? { x0: Math.min(cur.x0, r.x0), y0: Math.min(cur.y0, r.y0), x1: Math.max(cur.x1, r.x1), y1: Math.max(cur.y1, r.y1), ...(cur.s ? { s: cur.s, t: cur.t } : {}) }
    : r;
}
/* narrow stages: if the full scene headline would need to render under 13px
   (the legibility floor), swap in a short variant instead of shrinking or
   ellipsizing (gate r8: 'Three shouts...' truncated at 568x320). */
function pickMsg(long, short) {
  sctx.save(); sctx.font = '600 13px system-ui, sans-serif';
  const w = sctx.measureText(long).width; sctx.restore();
  return 16 + w <= SW - 8 ? long : short;
}
function textW(str, size) {
  sctx.save(); sctx.font = `600 ${size}px system-ui, sans-serif`;
  const w = sctx.measureText(str).width; sctx.restore();
  return w;
}
/* screen-space draw primitives: take already-mapped coordinates */
function chipAtScreen(name, str, sx, sy, size, color) {
  layoutChips.add(name);
  const w = textW(str, size);
  sctx.save();
  if (artTf) { const dpr = Math.min(devicePixelRatio || 1, 2); sctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  sctx.fillStyle = palette.paper;
  sctx.fillRect(sx - 3, sy - size - 2, w + 6, size * 1.3 + 6);
  sctx.font = `600 ${size}px system-ui, sans-serif`;
  sctx.fillStyle = color || palette.ink;
  sctx.fillText(str, sx, sy);
  sctx.restore();
  noteTextScreen(name, str, sx, sy, size);
}
function noteTextScreen(name, str, sx, sy, size, align = 'left') {
  layoutTexts.add(name);
  const w = textW(str, size);
  const x0 = align === 'center' ? sx - w / 2 : sx;
  mergeMark(name, { x0, y0: sy - size, x1: x0 + w, y1: sy + size * 0.3, s: size, t: str });
}
/* art-space publics: positions in the (possibly scaled) scene frame, sizes
   always in screen px */
function fitCaption(name, str, x, y, size, chip = false) {
  let s = size;
  let out = str;
  let sx = tfX(x);
  const sy = tfY(y);
  sctx.save();
  while (s > 13) {           /* gate r10: never render scene text under 13px */
    sctx.font = `600 ${s}px system-ui, sans-serif`;
    if (sx + sctx.measureText(out).width <= SW - 8) break;
    s -= 1;
  }
  sctx.font = `600 ${s}px system-ui, sans-serif`;
  /* v2.7e: a line that fits the card whole but not from the left margin slides left instead of ending in an ellipsis */
  { const w0 = sctx.measureText(out).width; if (sx + w0 > SW - 8 && w0 <= SW - 8) { x = Math.max(4, Math.min(Math.floor((SW - w0) / 2), SW - 8 - Math.ceil(w0))); sx = tfX(x); } }
  while (out.length > 4 && sx + sctx.measureText(out).width > SW - 8) {
    out = out.slice(0, -5).trimEnd() + '\u2026';
  }
  const w = sctx.measureText(out).width;
  sctx.restore();
  if (chip) {
    sctx.save();
    if (artTf) { const dpr = Math.min(devicePixelRatio || 1, 2); sctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    sctx.fillStyle = palette.paper;
    sctx.fillRect(sx - 3, sy - s - 2, w + 6, s * 1.3 + 6);
    sctx.restore();
  }
  inkText(sctx, out, x, y, s);
  if (chip) layoutChips.add(name);
  noteText(name, out, x, y, s);
}
function chipRight(name, str, y, size, color) {
  chipAtScreen(name, str, Math.max(8, SW - 14 - textW(str, size)), tfY(y), size, color);
}
function chipEndsAt(name, str, x1, y, size, color) {
  chipAtScreen(name, str, Math.max(16, tfX(x1) - textW(str, size)), tfY(y), size, color);
}
function chipCenter(name, str, cx, y, size, color) {
  const w = textW(str, size);
  chipAtScreen(name, str, Math.max(16, Math.min(tfX(cx) - w / 2, SW - 16 - w)), tfY(y), size, color);
}
function labelScreen(name, str, sx, sy, size, color) {
  sctx.save();
  if (artTf) { const dpr = Math.min(devicePixelRatio || 1, 2); sctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  sctx.font = `600 ${size}px system-ui, sans-serif`;
  sctx.fillStyle = color || palette.ink;
  sctx.fillText(str, sx, sy);
  sctx.restore();
  noteTextScreen(name, str, sx, sy, size);
}
function labelScreenRight(name, str, sy, size, color) {
  labelScreen(name, str, Math.max(8, SW - 14 - textW(str, size)), sy, size, color);
}
function rightText(name, str, y, size, color) {
  const sx = Math.max(8, SW - 14 - textW(str, size));
  const sy = tfY(y);
  sctx.save();
  if (artTf) { const dpr = Math.min(devicePixelRatio || 1, 2); sctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  sctx.font = `600 ${size}px system-ui, sans-serif`;
  sctx.fillStyle = color || palette.ink;
  sctx.fillText(str, sx, sy);
  sctx.restore();
  noteTextScreen(name, str, sx, sy, size);
}
function chipText(name, str, x, y, size, color) {
  chipAtScreen(name, str, tfX(x), tfY(y), size, color);
}
function noteText(name, str, x, y, size, align = 'left') {
  noteTextScreen(name, str, tfX(x), tfY(y), size, align);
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
function fit() {
  const r = sceneCanvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  SW = r.width; SH = r.height;
  sceneCanvas.width = Math.round(SW * dpr); sceneCanvas.height = Math.round(SH * dpr);
  sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}
addEventListener('resize', fit);
/* v2.7c: the stage can change height without a window resize (the re-pick strip takes its height from the
   sheet's content), which left the canvas drawn for the old box and stretched. Refit whenever the box moves. */
if (window.ResizeObserver) new ResizeObserver(() => {
  const r = sceneCanvas.parentElement.getBoundingClientRect();
  if (Math.abs(r.height - SH) > 1 || Math.abs(r.width - SW) > 1) fit();
}).observe(sceneCanvas.parentElement);

const STAGE_TOP = 40;
const TUNED_AH = 139; // the art + fixed chips were tuned for this availH (stage floor 300 with the acted dock)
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

/* ---------- clock-drawing helpers ---------- */
const YS = 8;     // pixels per world unit of mirror height (h=6 -> 48px)
const XS = 0.9;   // pixels per world unit of cart travel
const UPS = 34;   // model time units per second of animation

// draw one light clock: mirror bars at column baseX (world x=0 maps to
// baseX), flash position from the model, wheels when it rides a cart
/* ---------- scene drawing ---------- */
function draw() {
  const st = STEPS[journey.step];
  sctx.clearRect(0, 0, SW, SH);
  markReset();
  if (!scene) return;
  sceneCanvas.dataset.sceneId = st.scene;
  const box = stageBox();
  /* r13 Gate 4: stages under 130px (the preguess nap strip, 96-102px at
     320x568) get each scene's simple form - no fixed stat labels, their
     lanes were tuned for the full stage and collapse at strip heights. */
  const tinyStage = SH < 130;

  if (st.scene === 'cover') {
    drawCover(box);
    markActed();
    return;
  }

  let msg = '';
  let caption = '';
  let capCenter = false;

  if (box.k < 1) {
    sctx.save();
    sctx.translate(box.cx, box.cyActual); sctx.scale(box.k, box.k); sctx.translate(-box.cx, -box.cyRef);
    artTf = { cx: box.cx, cyActual: box.cyActual, cyRef: box.cyRef, k: box.k };
  }

  if (st.scene === 'pings') {
    const earthY = box.cy + 14;
    /* short-landscape (gate r8 nit): cy-64 put the centre satellite UNDER the
       headline chip at 568x320 (cy~94 -> sat at 30 vs chip bottom ~31). */
    const shortLand = innerWidth <= 900 && innerHeight <= 540 && innerWidth > innerHeight;
    /* r12 Gate 4 craft: at short-landscape the corner satellites' rings ran off
       the card edges (a ring's reach = its distance to the phone) - inset them
       so every ring stays inside the card. */
    const satX = shortLand ? 88 : 60, satY = box.cy - (shortLand ? 44 : 40);
    const sats = [{ x: satX, y: satY }, { x: box.cx, y: box.cy - (shortLand ? 44 : 64) }, { x: SW - satX, y: satY }];
    const phone = { x: box.cx, y: box.cy + 10 };
    // Earth and the phone
    sctx.save(); sctx.fillStyle = palette.sky;
    sctx.beginPath(); sctx.arc(box.cx, earthY, 20, 0, 7); sctx.fill();
    sctx.restore();
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
    inkCircle(sctx, box.cx, earthY, 20, 500, 0.4);
    sctx.restore();
    noteRect('earthArt', box.cx - 22, earthY - 22, box.cx + 22, earthY + 22);
    sctx.save(); sctx.fillStyle = palette.coral;
    sctx.beginPath(); sctx.arc(phone.x, phone.y, 5, 0, 7); sctx.fill();
    sctx.restore();
    /* stopwatch (gate r10): the phone TIMES each shout - the glyph carries
       the instrument before the words say it */
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.5;
    inkCircle(sctx, phone.x + 40, phone.y + 3, 10, 510, 0.3);
    inkLine(sctx, phone.x + 40, phone.y + 3, phone.x + 40, phone.y - 4, 511, 0.2);
    sctx.fillStyle = palette.ink; sctx.fillRect(phone.x + 36.5, phone.y - 11, 7, 4);
    sctx.restore();
    noteRect('watchArt', phone.x + 28, phone.y - 12, phone.x + 52, phone.y + 15);
    // satellites + their tick rings
    sats.forEach((sat, i) => {
      sctx.save(); sctx.fillStyle = palette.ink;
      sctx.fillRect(sat.x - 7, sat.y - 3, 14, 6);
      sctx.fillRect(sat.x - 13, sat.y - 1.5, 4, 3);
      sctx.fillRect(sat.x + 9, sat.y - 1.5, 4, 3);
      sctx.restore();
      noteRect(`satArt${i}`, sat.x - 14, sat.y - 5, sat.x + 14, sat.y + 5);
      if (scene.prog > 0 || ambientActive()) {
        const d = Math.hypot(phone.x - sat.x, phone.y - sat.y);
        const pulse = scene.prog > 0 ? scene.prog : 0.3 + 0.14 * Math.sin(ambT * 2 + i * 2.1);
        const r = Math.min(d, pulse * (d + 30));
        sctx.save(); sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.2;
        if (scene.prog === 0) sctx.globalAlpha = 0.45;
        sctx.beginPath(); sctx.arc(sat.x, sat.y, r, 0, 7); sctx.stroke();
        sctx.restore();
      }
    });
    if (scene.pinged) {
      const tl = 'satellites shout TICK';
      /* r12 Gate 4 craft: below 568px of stage width both captions landed ON
         the art (tickLab on the Earth disc, phoneLab over ring lines at
         568x320) - drop them there; the message line carries the words. */
      if (SW >= 568) {
        if (shortLand) {
          /* gate r8 nit: (28, cy-20) put the chip on the centre ring's line at
             568x320. (2, cy+2) clears all three rings and the earth mark.
             Short-landscape tier only - the portrait/wide lanes were clean. */
          chipText('tickLab', tl, 2, box.cy + 2, 13, palette.ink);
        } else if (box.k < 1) {
          chipText('tickLab', tl, 28, box.cyRef - 26, 13, palette.ink);
        } else {
          /* cy-20: the lane between the satellite row (cy-40) and the earth (cy+14).
             cy-78/52 clipped the centre satellite at narrow stages (568x320, gate r4) */
          chipText('tickLab', tl, 28, box.cy - 20, 13, palette.ink);
        }
        chipText('phoneLab', 'the phone times each shout', 28, box.k < 1 ? Math.min(box.cy + 70, box.cyRef + 36) : Math.min(box.cy + 70, box.availH + 4), 13, palette.coralInk);
      }
      msg = pickMsg('Three shouts, three rings, and they cross at you.', 'Three rings cross at you.');
      capCenter = shortLand; /* the ring bottoms pass through the bottom-left corner; the lane under the earth is clear */
    } else {
      msg = pickMsg('Every satellite shouts TICK. Send them.', 'Every satellite shouts TICK.');
    }
    caption = 'timed to billionths of a second';
  } else if (st.scene === 'fastsat') {
    /* narrow stages (short-landscape tier): cap the orbit at 34 so the right-lane
       clock labels keep clear of it (568x320 gate r4 overlap) */
    const R = box.k < 1 ? Math.min(34, Math.max(box.availH, TUNED_AH) * 0.28) : Math.min(SW < 480 ? 34 : 44, box.availH * 0.28);
    const ex = box.cx - 30, ey = box.k < 1 ? box.cyRef + 2 : box.cy + 14;
    sctx.save(); sctx.fillStyle = palette.sky;
    sctx.beginPath(); sctx.arc(ex, ey, 22, 0, 7); sctx.fill();
    sctx.restore();
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.2; sctx.setLineDash([3, 5]);
    sctx.beginPath(); sctx.arc(ex, ey, R, 0, 7); sctx.stroke();
    sctx.setLineDash([]); sctx.restore();
    noteRect('orbitArt', ex - R - 4, ey - R - 4, ex + R + 4, ey + R + 4);
    const a = scene.prog * Math.PI * 4 - Math.PI / 2;
    const sx = ex + R * Math.cos(a), sy = ey + R * Math.sin(a);
    sctx.save(); sctx.fillStyle = palette.ink;
    sctx.fillRect(sx - 7, sy - 3, 14, 6);
    sctx.restore();
    const gt = Math.round(scene.prog * 100);
    const st2 = Math.round(scene.prog * 98);   // gap drawn hugely bigger than life
    if (scene.raced && box.k < 1) {
      /* short tier: ref-frame lane pitch scales by k but the glyphs never
         shrink - stacked lanes collide (overlap gate) and a second lane
         reaches the caption. One shared lane, short variants, side by side. */
      const gl = `ground: ${gt} ticks`, sl = `satellite: ${st2} ticks`;
      const laneY = tfY(box.cyRef + 34);
      chipAtScreen('groundLab', gl, 16, laneY, 13, palette.ink);
      chipAtScreen('satLab', sl, 16 + textW(gl, 13) + 10, laneY, 13, palette.coralInk);
    } else if (scene.raced) {
      /* 18px lane pitch: -46/-30 left <2px between the noteText rects (gate r4).
         Chip-backed (gate r6): the orbit's bounding box reaches these lanes -
         paper under the text, same language as the message line. */
      chipRight('groundLab', `ground clock: ${gt} ticks`, box.cy - 52, 13, palette.ink);
      chipRight('satLab', `satellite: ${st2} ticks`, box.cy - 32, 13, palette.coralInk);
    }
    msg = scene.raced ? pickMsg('Same seconds, fewer ticks on the racer.', 'Same seconds, fewer ticks.') : pickMsg('Race the satellite around Earth.', 'Race the satellite.');
    caption = '7 millionths a day, drawn bigger';
  } else if (st.scene === 'lift') {
    const gy = box.k < 1 ? box.cyRef + 30 : box.cy + 36, hy = box.k < 1 ? box.cyRef - 22 : box.cy - 40;
    // height ruler
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.1;
    inkLine(sctx, 40, gy + 8, 40, hy - 12, 540, 0.4);
    sctx.restore();
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
    inkLine(sctx, 24, gy + 8, SW - 24, gy + 8, 541, 0.6);
    sctx.restore();
    // ground clock stays; its twin lifts
    const clockAt = (x, y, seed) => {
      sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.5;
      inkCircle(sctx, x, y, 12, seed, 0.4);
      inkLine(sctx, x, y, x, y - 7, seed + 1, 0.2);
      inkLine(sctx, x, y, x + 5, y + 2, seed + 2, 0.2);
      sctx.restore();
    };
    clockAt(70, gy - 4, 550);
    noteRect('groundClock', 56, gy - 18, 84, gy + 10);
    const ly = gy - 4 - scene.prog * (gy - hy - 4);
    const hcx = SW < 300 ? 114 : 140; /* v2.7e: narrow cards pull the high twin left so its label ends inside the card */
    clockAt(hcx, ly, 560);
    noteRect('highClock', hcx - 14, ly - 14, hcx + 14, ly + 14);
    /* gravity pull arrows (gate r10): strong solid pull at the ground clock,
       weak dashed pull at the high twin - the picture says 'gravity is weaker
       up high' before the words do */
    const gArrow = (x, y0, len, dashed, seed) => {
      sctx.save(); sctx.strokeStyle = palette.coralInk; sctx.lineWidth = 1.6;
      if (dashed) sctx.setLineDash([3, 3]);
      inkLine(sctx, x, y0, x, y0 + len, seed, 0.2);
      sctx.setLineDash([]);
      sctx.beginPath(); sctx.moveTo(x - 4, y0 + len - 5); sctx.lineTo(x, y0 + len); sctx.lineTo(x + 4, y0 + len - 5); sctx.stroke();
      sctx.restore();
    };
    /* straight down into the ground at the clock's own column: gravity pulls
       IN here (crossing the ground line is the point) */
    gArrow(70, gy + 12, 14, false, 570);
    noteRect('gravGroundArt', 64, gy + 11, 76, gy + 27);
    gArrow(hcx + 18, ly + 16, 10, true, 571);
    noteRect('gravHighArt', hcx + 12, ly + 14, hcx + 24, ly + 28);
    if (scene.lifted) {
      const gl = 'ground: 100 ticks';
      const gly = box.k < 1 ? box.cyRef + (SW <= 340 ? 27 : 38) : box.cy + 58; /* v2.7d: on the 320 strip the label sits just above the ground line, not on it */
      inkText(sctx, gl, 100, gly, 13, palette.ink);
      noteText('groundLab', gl, 100, gly, 13);
      const hl = 'high: 104 ticks';
      const hly = box.k < 1 ? box.cyRef - 26 : Math.max(box.cy - 52, 52);
      inkText(sctx, hl, hcx + 20, hly, 13, palette.coralInk);
      noteText('highLab', hl, hcx + 20, hly, 13);
      msg = pickMsg('Weaker gravity up high: the clock runs faster.', 'Weaker gravity: faster clock.');
    } else {
      msg = pickMsg('Two twin clocks. Lift one 20,000 km up.', 'Two twin clocks. Lift one up.');
    }
    caption = '45 millionths a day, drawn bigger';
  } else if (st.scene === 'ledger') {
    /* r13 Gate 4: below a 130px stage (the preguess nap strip) the chart's
       fixed label lanes collapse onto each other - the fit transform
       compresses y, and 13px text never shrinks. Hide the whole chart until
       the stage has height; the message + caption carry the ask. */
    const lsp = box.k < 1 ? Math.min(24, box.availH * 0.45) : 24;
    const rows = [
      { lab: 'speed: 7 behind', u: 7, y: box.cy + 2 - lsp, color: palette.sky, dir: -1, seed: 600 },
      { lab: 'height: 45 ahead', u: 45, y: box.cy + 2, color: palette.coral, dir: 1, seed: 601 },
      { lab: 'each day: 38 ahead', u: 38, y: box.cy + 2 + lsp, color: palette.coral, dir: 1, seed: 602 },
    ];
    /* bar anchor past the widest label (13px floor grew them), one anchor for
       the chart; px capped so the longest bar stays on-stage at narrow widths */
    /* screen-space anchor: under k<1 tfX compresses x toward cx, so an
       art-space anchor lands LEFT of the label row's real end (r10 walk4
       320: 'speed: 7 behind' painted over its bar). Anchor where the label
       ends on SCREEN, invert tfX for the art-space bar start. */
    const kk = Math.max(0.2, box.k);
    const labEndS = tfX(30) + Math.max(...rows.map((r) => textW(r.lab, 13))) + 12;
    const labEnd = box.cx + (labEndS - box.cx) / kk;
    const px = Math.min(2.6, (SW - 8 - labEndS) / (45 * kk)); // toy scale: px per millionth
    if (!tinyStage) rows.forEach((r, i) => {
      const w = r.u * px * Math.min(1, scene.prog * 1.2);
      inkText(sctx, r.lab, 30, r.y, 13, i === 2 ? palette.coralInk : palette.ink);
      noteText(`ledgerLab${i}`, r.lab, 30, r.y, 13);
      if (w > 0.5) {
        const x0 = r.dir < 0 ? labEnd - w : labEnd;
        sctx.save(); sctx.fillStyle = r.color;
        sctx.fillRect(x0, r.y - 8, w, 10);
        sctx.restore();
        noteRect(`ledgerBar${i}`, x0, r.y - 8, x0 + w, r.y + 2);
      }
    });
    msg = scene.weighed ? pickMsg('The bigger push wins: 38 ahead, every day.', 'The bigger push wins: 38 a day.') : pickMsg('Two pushes, opposite ways. Weigh them.', 'Two pushes. Weigh them.');
    caption = pickMsg('millionths off; maps need billionths', 'the map needs billionths');
  } else if (st.scene === 'drift') {
    const roadY = Math.min(box.cy + 34, Math.max(box.availH, TUNED_AH) - 24);
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
    inkLine(sctx, 24, roadY - 12, SW - 24, roadY - 12, 640, 0.6);
    inkLine(sctx, 24, roadY + 12, SW - 24, roadY + 12, 641, 0.6);
    sctx.setLineDash([8, 8]);
    inkLine(sctx, 24, roadY, SW - 24, roadY, 642, 0.4);
    sctx.setLineDash([]);
    sctx.restore();
    noteRect('roadArt', 20, roadY - 16, SW - 20, roadY + 16);
    /* ruler (gate r10): the scene's number is kilometres of map error - the
       glyph carries the measuring instrument */
    const rx = SW - 70, ry = roadY + 22;
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.2;
    sctx.strokeRect(rx, ry, 46, 8);
    for (let ti = 1; ti < 6; ti++) { inkLine(sctx, rx + ti * 7.6, ry + 8, rx + ti * 7.6, ry + (ti % 2 ? 4 : 2), 645 + ti, 0.15); }
    sctx.restore();
    noteRect('rulerArt', rx - 2, ry - 2, rx + 48, ry + 10);
    const days = Math.round(scene.prog * 10);
    const errKm = Math.round(mapErrorKm(Math.max(1, days)));
    const narrow = SW <= 340; /* v2.7c: on the 320 strip the end of the dot's walk sat on the error label; it stops 24px lower */
    const dx = box.cx - scene.prog * 60, dy = roadY - scene.prog * (narrow ? 28 : 52);
    sctx.save(); sctx.fillStyle = palette.coral;
    sctx.beginPath(); sctx.arc(dx, dy, 6, 0, 7); sctx.fill();
    sctx.restore();
    const dl = `day ${days}`;
    /* short tier: one shared screen lane (stacked ref lanes collide under k);
       day counter left, error right - horizontally clear at every width */
    const dLane = box.k < 1 ? tfY(box.cyRef - 20) : 0;
    if (box.k < 1) {
      labelScreen('dayLab', dl, 16, dLane, 13, palette.ink);
    } else {
      inkText(sctx, dl, SW - 140, box.cy - 46, 13, palette.ink);
      noteText('dayLab', dl, SW - 140, box.cy - 46, 13);
    }
    if (scene.drifted) {
      const el = `map wrong by about ${errKm} km`;
      if (box.k < 1) labelScreenRight('errLab', el, dLane, 13, palette.coralInk);
      else rightText('errLab', el, box.cy - 28, 13, palette.coralInk);
      msg = pickMsg('No fix: the dot wanders off the road.', 'The dot wanders off the road.');
    } else {
      msg = pickMsg('Nobody fixes the clocks. Watch ten days.', 'No fix: watch ten days.');
    }
    caption = 'about 10 km of error a day';
  } else if (st.scene === 'fix') {
    const roadY = Math.min(box.cy + 34, Math.max(box.availH, TUNED_AH) - 24);
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
    inkLine(sctx, 24, roadY - 12, SW - 24, roadY - 12, 660, 0.6);
    inkLine(sctx, 24, roadY + 12, SW - 24, roadY + 12, 661, 0.6);
    sctx.setLineDash([8, 8]);
    inkLine(sctx, 24, roadY, SW - 24, roadY, 662, 0.4);
    sctx.setLineDash([]);
    sctx.restore();
    noteRect('roadArt', 20, roadY - 16, SW - 20, roadY + 16);
    // the dot stays home once the clock is fixed
    sctx.save(); sctx.fillStyle = palette.coral;
    sctx.beginPath(); sctx.arc(box.cx, roadY, 6, 0, 7); sctx.fill();
    sctx.restore();
    // the satellite clock with its factory dial
    const cx2 = box.cx - 100, cy2 = box.k < 1 ? Math.max(box.cy - 52, 74) : Math.max(box.cy - 52, 70);
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.5;
    inkCircle(sctx, cx2, cy2, 14, 670, 0.4);
    sctx.restore();
    sctx.save(); sctx.strokeStyle = palette.coral; sctx.lineWidth = 2;
    inkLine(sctx, cx2, cy2, cx2 - 8 - scene.prog * 4, cy2 - 6, 671, 0.2);
    sctx.restore();
    noteRect('dialArt', cx2 - 18, cy2 - 18, cx2 + 18, cy2 + 18);
    /* short tier (k<1): no free lane for the day counter beside the dial -
       every candidate row collides with dialLab/okLab or the road, so the fix
       scene drops it there (gate r5 BLOCKER: dayLab printed over dialLab at
       568x320). The drift scene keeps its counter. */
    if (box.k >= 1) {
      const days = Math.round(scene.prog * 10);
      const dl = `day ${days}`;
      inkText(sctx, dl, SW - 140, cy2 - 24, 13, palette.ink);
      noteText('dayLab', dl, SW - 140, cy2 - 24, 13);
    }
    if (scene.fixed) {
      const fl = 'built slow on purpose';
      /* k<1 lifts the dial label 8px ref: the 18px dialLab->okLab pitch scales
         to ~15px on stage at k~0.82 (r10 walk6 320 overlap). k>=1 keeps the
         tuned lane - dayLab (only drawn there) sits 18px above it. */
      const dLabY = box.k < 1 ? cy2 - 14 : cy2 - 6;
      inkText(sctx, fl, cx2 + 26, dLabY, 13, palette.ink);
      noteText('dialLab', fl, cx2 + 26, dLabY, 13);
      const olLong = 'after fix: the dot stays home';
      /* r17: the label must end inside the panel; short form when the long one would touch the edge (320 cut the last letter) */
      const ol = (cx2 + 26 + textW(olLong, 13) <= SW - 12) ? olLong : 'after fix: dot stays home';
      inkText(sctx, ol, cx2 + 26, cy2 + 12, 13, palette.coralInk);
      noteText('okLab', ol, cx2 + 26, cy2 + 12, 13);
      msg = pickMsg('Set slow on purpose: right on time in orbit.', 'Set slow: on time in orbit.');
    } else {
      msg = pickMsg('Engineers set the clock slow before launch.', 'Engineers set the clock slow.');
    }
    caption = 'every satellite, every day';
  } else if (st.scene === 'boat') {
    /* scale the scene to the card (gate r6 craft: on the 900-1100 tablet frame
       the tuned 140px boat floated tiny in a tall, mostly empty card). s = 1
       reproduces the tuned geometry exactly; it grows on tall, wide cards only. */
    const s = box.k < 1 ? 1 : Math.max(1, Math.min(box.availH / TUNED_AH, SW / 240, 2.2));
    const hw = 70 * s, bh = 46 * s;
    const bx0 = box.cx - hw, bx1 = box.cx + hw;
    const by = box.k < 1 ? box.cyRef + 26 : Math.min(box.cy + 44 * s, box.availH - 6);
    const t12 = 12 * s;
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.6;
    inkLine(sctx, bx0, by - bh, bx0 + t12, by, 700, 0.5);
    inkLine(sctx, bx0 + t12, by, bx1 - t12, by, 701, 0.5);
    inkLine(sctx, bx1 - t12, by, bx1, by - bh, 702, 0.5);
    sctx.restore();
    const level = scene.prog * 34 * s;
    if (level > 0.5) {
      sctx.save(); sctx.fillStyle = palette.sky; sctx.globalAlpha = 0.5;
      sctx.fillRect(bx0 + 8 * s, by - level, bx1 - bx0 - 16 * s, level);
      sctx.restore();
      noteRect('waterArt', bx0 + 8 * s, by - level, bx1 - 8 * s, by);
    }
    noteRect('boatArt', bx0 - 4, by - bh - 4, bx1 + 4, by - 38 * s);
    const ls = Math.min(16, Math.max(13, 13 * s)), pitch = ls + 7; /* 13px floor: gate r10 */
    const big = s > 1.2;
    const ly = box.k < 1 ? Math.max(box.cy - 56, 62) : Math.max(box.cy - 56 * s, 52);
    const il = 'in: 40 buckets';
    const ol = 'out: 12 scoops';
    /* r13: at strip heights the stat labels crowd the caption lane - the hull
       and the message carry the ask until the stage has height. */
    if (!tinyStage && big) {
      /* tall card: the labels tuck beside the hull (right edge at bx0-24) instead
         of the far left rail, and grow with the scene */
      chipEndsAt('inLab', il, bx0 - 24, ly, ls, palette.ink);
      chipEndsAt('outLab', ol, bx0 - 24, ly + pitch, ls, palette.ink);
    } else if (!tinyStage) {
      /* 26px ref pitch: glyphs never shrink with k but lane pitch does -
         18px ref is ~15px on stage at k~0.82 (r10 walk7 320 overlap) */
      /* v2.7f (Gate 4 HOLD 8.7): at 390 wide the label pair sat on the hull top and the water.
         Keep the pair above the hull's top edge (10px clear) and apart from each other. */
      if (by - bh - ly - 26 < 14) {
        /* tight stage: the pair shares one row above the hull so neither label touches the message, the hull or the net label */
        const rowY = Math.max(by - bh - 12, 48);
        const wIn = 158;
        chipText('inLab', il, 16, rowY, 13, palette.ink);
        chipText('outLab', ol, 16 + wIn + 8, rowY, 13, palette.ink);
      } else {
        chipText('inLab', il, 28, ly, 13, palette.ink);
        chipText('outLab', ol, 28, ly + 26, 13, palette.ink);
      }
    }
    if (scene.poured) {
      const nl = 'the boat fills: 28 a day';
      /* by+14: at by+12 the noteText rect top (y-11) touched the water's bottom
         edge within the 2px gate gap (short-landscape tier, gate r4) */
      if (big) chipCenter('netLab', nl, box.cx, by + 14 * s, ls, palette.coralInk);
      else if (!tinyStage) chipText('netLab', nl, 28, by + 14, 13, palette.coralInk);
      msg = '40 in, 12 out: the boat fills by 28.';
    } else {
      msg = pickMsg('One leaky boat, one busy bailer. Pour the day.', 'One leaky boat, one busy bailer.');
    }
    caption = 'two pushes: the bigger wins';
  }

  if (artTf) { sctx.restore(); artTf = null; }
  /* v2.7b: 320x568 strips (stage under 130px, 320 wide): headline and caption sit on paper chips so art
     tucked under them never hurts legibility */
  const chip = st.scene === 'pings' || (tinyStage && SW <= 340);
  if (msg) fitCaption('message', msg, 16, 26, 14, chip);
  if (capCenter) {
    sctx.save(); sctx.font = '600 13px system-ui, sans-serif';
    const cw = sctx.measureText(caption).width; sctx.restore();
    fitCaption('caption', caption, Math.max(16, Math.round((SW - cw) / 2)), box.availH + 24, 13, chip);
  } else {
    fitCaption('caption', caption, 16, box.availH + 24, 13, chip);
  }
  if (ambientActive() && !rafId) rafId = requestAnimationFrame(tickFrame);
  markActed();
}

function drawCover(box) {
  const { cx, cy } = box;
  // Earth, a satellite, and its tick ring: the whole story in one mark
  sctx.save(); sctx.fillStyle = palette.sky;
  sctx.beginPath(); sctx.arc(cx, cy + 30, 24, 0, 7); sctx.fill();
  sctx.restore();
  sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.5;
  inkCircle(sctx, cx, cy + 30, 24, 800, 0.4);
  sctx.restore();
  sctx.save(); sctx.fillStyle = palette.ink;
  sctx.fillRect(cx - 50, cy - 36, 14, 6);
  sctx.restore();
  sctx.save(); sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.2;
  sctx.beginPath(); sctx.arc(cx - 43, cy - 33, 18, 0, 7); sctx.stroke();
  sctx.beginPath(); sctx.arc(cx - 43, cy - 33, 30, 0, 7); sctx.stroke();
  sctx.restore();
  noteRect('coverArt', cx - 80, cy - 70, cx + 30, cy + 58);
  fitCaption('caption', 'two pushes, one fixed clock', 16, box.availH + 24, 13);
}

/* ---------- animation: on-demand, learner-started ---------- */
let lastWall = null, rafId = null, ambT = 0;
function loopActive() { return scene && scene.playing && !reducedMotion; }
/* Gate 4 r11 item C: the question-state stage read as empty (desktop gate
   catch). While the learner thinks, the satellites keep a slow tick shimmer
   going - the same rings the toy will fire, so the motion also foreshadows
   the mechanic. Reduced motion: no loop, static frame as before. */
function ambientActive() { return !reducedMotion && scene && !scene.playing && zoneState(STEPS[journey.step]).active === 'question'; }
function tickFrame(now) {
  rafId = null;
  if (!loopActive()) {
    /* ambient shimmer: ~12fps is plenty for a thinking-state pulse and keeps
       the suite's question-state waits cheap */
    if (ambientActive() && (!tickFrame.lastAmb || now - tickFrame.lastAmb > 80)) { tickFrame.lastAmb = now; ambT += 0.1; draw(); }
    else if (ambientActive()) rafId = requestAnimationFrame(tickFrame);
    return;
  }
  if (lastWall === null) lastWall = now;
  const dt = Math.min(0.1, (now - lastWall) / 1000);
  lastWall = now;
  scene.t += dt;
  const st = STEPS[journey.step];
  const DUR = { pings: 2.4, fastsat: 3.0, lift: 2.4, ledger: 1.8, drift: 3.0, fix: 3.0, boat: 2.6 }[st.scene] || 1;
  scene.prog = Math.min(1, scene.t / DUR);
  if (scene.prog >= 1) {
    scene.playing = false;
    if (st.scene === 'pings') scene.pinged = true;
    else if (st.scene === 'fastsat') scene.raced = true;
    else if (st.scene === 'lift') scene.lifted = true;
    else if (st.scene === 'ledger') scene.weighed = true;
    else if (st.scene === 'drift') scene.drifted = true;
    else if (st.scene === 'fix') scene.fixed = true;
    else if (st.scene === 'boat') scene.poured = true;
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
  if (st.scene === 'pings') scene.pinged = true;
  else if (st.scene === 'fastsat') scene.raced = true;
  else if (st.scene === 'lift') scene.lifted = true;
  else if (st.scene === 'ledger') scene.weighed = true;
  else if (st.scene === 'drift') scene.drifted = true;
  else if (st.scene === 'fix') scene.fixed = true;
  else if (st.scene === 'boat') scene.poured = true;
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
  /* question-first: the toy stays locked until he commits a guess; once the
     toy has run the dock stays live - its chip is the replay, even in the
     verdict and done states ('watch again' is how the second try works). */
  const locked = zone.active === 'question' && !journey.acted[st.id];
  dock.classList.toggle('locked', locked);
  if (locked) {
    const lab = document.createElement('p');
    lab.className = 'dock-label';
    const sideBySide = getComputedStyle($('workshop')).gridTemplateColumns.trim().split(/\s+/).length > 1;
    lab.textContent = sideBySide ? 'Make your guess on the right \u2192' : 'Make your guess below \u2193';
    dock.appendChild(lab);
    [...dock.querySelectorAll('button')].forEach((b) => { b.inert = true; b.classList.add('not-ready'); b.setAttribute('aria-hidden', 'true'); });
  }
}
function buildDock() {
  const dock = $('scene-dock');
  dock.innerHTML = '';
  if (!scene) return;
  const st = STEPS[journey.step];
  const rerun = () => { scene.t = 0; scene.prog = 0; startLoop(); };
  const buttons = {
    pings: ['Send the ticks', 'Send them again', 'pinged'],
    fastsat: ['Race the satellite', 'Race it again', 'raced'],
    lift: ['Lift the clock', 'Lift it again', 'lifted'],
    ledger: ['Weigh the effects', 'Weigh them again', 'weighed'],
    drift: ['Skip the fix', 'Skip it again', 'drifted'],
    fix: ['Fix the clock', 'Fix it again', 'fixed'],
    boat: ['Pour the day', 'Pour it again', 'poured'],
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
  if (!sheet) return;
  const unwrapped = getComputedStyle(sheet).display === 'contents';
  /* r11: the settled sheet is a plain scrollport now (the cover transform is
     gone), so its fold needs the same management as any other port - the
     question state at 320x568 sliced a chip at the port bottom without it. */
  const settledPort = $('workshop').classList.contains('settled');
  /* answered states (verdict / pick-once-more) carry feedback: land() owns the
     scroll there. The question fold's scroll-0 reset + port cap would undo the
     landing on every timed pass (r11: the short two-column port at 568-844
     landscape hid the feedback after the 400ms pass). */
  if ($('feedback') && $('feedback').textContent.trim()) {
    /* r14: while the reveal is open, land()'s line-grid snap owns the port's
       maxHeight - this 450ms pass lands after land()'s last pass and erased
       the snap (844x390 finale). land() itself clears at the top of every
       pass, so skipping this clear cannot leak a cap across states. */
    if (unwrapped && !$('workshop').classList.contains('reveal')) { const p = $('guide-content'); if (p) { p.style.maxHeight = ''; p.style.marginBottom = ''; } }
    sheet.style.removeProperty('--settledB'); /* answered: back to the barH+34 default; land() owns the scroll */
    return;
  }
  const q = document.querySelector('#answers .question');
  /* scene (watching) state: no .question row - the pinned guess is the read,
     and it deserves the same never-sliced fold (r10 fold probe: 3-7px slice
     at 568x320 s0/s5 when the port kept the question state's cap) */
  const pinnedGuess = document.querySelector('#answers .guess-pinned');
  if (!q && !pinnedGuess) return;
  const copyEl = $('step-copy');
  if (copyEl) copyEl.style.display = ''; // each step re-earns its copy; it yields again below if it cannot fit
  /* Gate ruling (SS r2.6, Nov 20): at rest the heading sits fully below the card,
     question + answer 1 are fully visible, and the fold falls BETWEEN rows or in
     clear space - no text line and no button box crosses a scrollport edge.
     Model: rest at scroll 0 (heading always at the port top, fully visible), and
     end the scrollport in the clear space after the last answer that fits whole
     above the bar. Rows past the fold are clipped whole, never sliced.
     SRD gate-4 port (Nov 26): the margin is 36 - the fold lands in clear space
     AND reserves the cue gutter below the port, so the scroll furniture never
     rests on the anchor row. Unwrapped layouts (desktop + landscape band, where
     the sheet is display:contents) get the same fold by capping the port's
     max-height - the 1024x768 sliced-chip find came from skipping them. */
  const port = unwrapped ? $('guide-content') : sheet;
  if (unwrapped) { port.style.maxHeight = ''; port.style.marginBottom = ''; } // clean slate before measuring
  const prev = port.scrollTop;
  const bar = $('journey-controls').getBoundingClientRect().top;
  /* r12: the 36 reserves the cue gutter; the 568x320 tier's real gutter is
     24px (CSS), and the 12px over-reserve folded a whole chip that fit (fast/
     both questions at 568x320). Match the reservation to the tier's gutter. */
  const tightLand = matchMedia('(orientation: landscape) and (max-height: 340px) and (max-width: 600px)').matches;
  const foldMargin = tightLand ? 24 : 36;
  // chips do not render while the scene action is pending (Nov 20 PM gate), so the
  // pre-tap port folds after the QUESTION, not after answer 1.
  const applyFold = (margin) => {
    port.scrollTop = 0;
    let foldAfter;
    let margin2 = margin;
    let restNearBar = false;
    if (q) {
      foldAfter = q.getBoundingClientRect().bottom + 3;
    } else {
      /* scene (watching) state: the pinned guess is the LAST row. When it
         fits whole it may rest 8px above the bar - nothing is hidden, so no
         cue gutter is owed (r10 fold probe: the 36px gutter sliced it at
         320x568/568x320). When it cannot fit whole, clip it whole in the gap
         after the title (cue shows) - never sliced. */
      const pg = pinnedGuess.getBoundingClientRect();
      if (pg.height > 0 && pg.bottom + 3 <= bar - 8) {
        foldAfter = pg.bottom + 3; margin2 = 8; restNearBar = true;
      } else if (pg.height > 0) {
        foldAfter = Math.max($('step-title').getBoundingClientRect().bottom + 1, pg.top - 2);
      } else {
        foldAfter = $('step-title').getBoundingClientRect().bottom + 3;
      }
    }
    if (unwrapped) {
      /* 740x360/844x390 slice fix (cue-gutter known-open): post-tap the chips
         exist - fold after the LAST WHOLE ROW that fits above the bar, never
         through one. Pre-tap no chips render, so the fold stays after the
         question. The old 96px floor overrode the fold and landed mid-chip. */
      for (const row of port.querySelectorAll('#answers button, #answers .choice-settled, #feedback, #teachback')) {
        const rb = row.getBoundingClientRect();
        if (rb.height > 0 && rb.bottom + 3 <= bar - margin2 + 1) foldAfter = rb.bottom + 3;
        else if (rb.height > 0) break;
      }
    } else if (q) {
      /* r11: the settled-wrapped fold folded after the QUESTION even when the
         guess chips render - at 390x844 every chip hid behind a scroll with
         300px of room to spare. Extend the fold over the whole chips that fit
         (same rule as the unwrapped port); at 320x568 this still folds
         between rows, so a clipped chip is whole, never sliced. */
      for (const row of port.querySelectorAll('#answers button, #answers .choice-settled')) {
        const rb = row.getBoundingClientRect();
        if (rb.height > 0 && rb.bottom + 3 <= bar - margin2 + 1) foldAfter = rb.bottom + 3;
        else if (rb.height > 0) break;
      }
    }
    /* v6 (Gate 4): when EVERY row (chips, feedback, teachback) fits whole above
       the bar, nothing is hidden, so no cue gutter is owed: the port reaches
       within 8px of the bar. The 36px gutter used to end the port above the
       last chip while that chip still sat in the bar's gap - an enabled chip
       outside its port, its taps landing on the guide behind it. */
    if (q) {
      const allRows = [...port.querySelectorAll('#answers button, #answers .choice-settled, #feedback, #teachback')].filter((r) => r.getBoundingClientRect().height > 0);
      const lastRow = allRows[allRows.length - 1];
      if (lastRow && lastRow.getBoundingClientRect().bottom + 2 <= bar - 6) { foldAfter = lastRow.getBoundingClientRect().bottom + 2; margin2 = 6; restNearBar = true; }
    }
    const portBottom = Math.min(bar - margin2, foldAfter);
    if (unwrapped) {
      /* the tight-landscape tier reserves a 24px cue gutter as CSS
         margin-bottom on the port (568x320 block). When the last row fits
         whole nothing is hidden, so no cue is owed - collapse the gutter so
         flex lets the port actually reach the fold (r10 probe: maxHeight said
         127px but flex starved the port to 118 and sliced the pinned guess). */
      port.style.marginBottom = '';
      if (restNearBar && parseFloat(getComputedStyle(port).marginBottom) > 9) port.style.marginBottom = '8px';
      /* floor 48 (was 96): below a row boundary the floor may never push the
         port INTO a row - 48 sits under any title+question fold */
      port.style.maxHeight = Math.max(48, Math.round(portBottom - port.getBoundingClientRect().top)) + 'px';
    } else {
      sheet.style.setProperty(settledPort ? '--settledB' : '--sheetB', Math.max(96, Math.round(innerHeight - portBottom)) + 'px');
    }
  };
  applyFold(foldMargin);
  // mandatory check: heading + question + answer 1 fully inside the port
  // (copy may be display:none on short screens - only visible rows count.)
  const okRow = (el) => { const b = el.getBoundingClientRect(); const p = port.getBoundingClientRect(); return b.top >= p.top - 1 && b.bottom <= p.bottom + 1; };
  let must = [$('step-title'), $('step-copy'), q].filter((el) => el && el.getBoundingClientRect().height > 0);
  if (!must.every(okRow) && copyEl && copyEl.getBoundingClientRect().height > 0) {
    // copy yields when it cannot fit (same trade as the short-band CSS yield):
    // heading + question + answer 1 fully visible is the minimum (gate r2.6).
    copyEl.style.display = 'none';
    applyFold(foldMargin);
    must = [$('step-title'), q].filter((el) => el && el.getBoundingClientRect().height > 0);
  }
  if (!must.every(okRow)) applyFold(12); // tight-margin retry: fold one row higher
  if (!must.every(okRow)) {
    // content taller than the port at this viewport: last resort, end the port at
    // the gutter and settle at the smallest scroll that keeps title + q + a1 whole
    if (unwrapped) {
      port.style.maxHeight = '';
      port.style.marginBottom = '';
      const pr = port.getBoundingClientRect();
      const sMin = Math.max(0, Math.ceil(q.getBoundingClientRect().bottom - pr.bottom + 1));
      const sMax = Math.floor($('step-title').getBoundingClientRect().top - pr.top + 1);
      if (sMin <= sMax) port.scrollTop = sMin; else port.scrollTop = Math.max(0, sMax);
    } else {
      sheet.style.setProperty(settledPort ? '--settledB' : '--sheetB', Math.max(96, Math.round(innerHeight - bar + 36)) + 'px');
      const E2 = sheet.getBoundingClientRect().top;
      const sMin = Math.max(0, Math.ceil(q.getBoundingClientRect().bottom - bar + 35));
      const sMax = Math.floor($('step-title').getBoundingClientRect().top - E2 + 1);
      if (sMin <= sMax) sheet.scrollTop = sMin; else sheet.scrollTop = Math.max(0, sMax);
    }
  } else {
    port.scrollTop = 0;
  }
  if (Math.abs(port.scrollTop - prev) > 1) port.dispatchEvent(new Event('scroll'));
}

/* scroll cue (SRD gate-4 port, Nov 26): the cue answers "is a real row cut
   below the port edge?" - never "is padding below?" - and anchors the fade +
   chevron live in the gutter below the port (--cueB), so the furniture never
   rests on text. */
let cueRaf = 0;
function cueScroller() { const sh = $('sheet'); return (sh && getComputedStyle(sh).display !== 'contents') ? sh : $('guide-content'); }
function updateScrollCue() {
  cueRaf = 0;
  const port = cueScroller(), g = $('guide');
  if (!port || !g) return;
  const portR = port.getBoundingClientRect();
  let lastBottom = 0;
  for (const el of port.querySelectorAll('#step-title, #step-copy, #answers .question, #answers button, #answers .choice-settled, #feedback, #teachback, .next-wrap')) {
    const r = el.getBoundingClientRect();
    if (r.height > 0 && r.bottom > lastBottom) lastBottom = r.bottom;
  }
  const gR = g.getBoundingClientRect();
  /* gate r8 nit: when the port is the unwrapped guide-content (short-landscape
     two-column), its rect runs past the guide bottom, the -34 gutter math went
     negative, and the fade + chevron landed ON the bar's progress dots (the
     'stray marks'). The furniture may never dip below the bar's top edge. */
  const barEl = $('journey-controls');
  const minB = barEl ? Math.max(0, Math.round(gR.bottom - barEl.getBoundingClientRect().top)) : 0;
  g.style.setProperty('--cueB', Math.max(minB, Math.max(0, Math.round(gR.bottom - portR.bottom) - 34)) + 'px');
  g.classList.toggle('cue-below', lastBottom - portR.bottom > 24);
}
function queueScrollCue() { if (!cueRaf) cueRaf = requestAnimationFrame(updateScrollCue); }
for (const id of ['sheet', 'guide-content']) {
  const el = $(id);
  if (el) el.addEventListener('scroll', queueScrollCue, { passive: true });
}
addEventListener('resize', () => { alignPreTapSheet(); queueScrollCue(); });
function syncBarH() {
  const bar = $('journey-controls');
  if (bar) $('workshop').style.setProperty('--barH', `${bar.offsetHeight}px`);
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { syncBarH(); fit(); });
function renderGuide() {
  const st = STEPS[journey.step];
  const zone = zoneState(st);
  const settled = zone.active === 'question' || zone.active === 'done';
  $('step-copy').classList.toggle('settled', settled);
  $('workshop').classList.toggle('settled', settled);
  /* r12 Gate 4: pre-guess the toy is not needed - the stage naps (96px strip
     portrait, covered by the 2-up question sheet at short landscape) so every
     chip fits above the bar; it springs back when the guess commits. */
  $('workshop').classList.toggle('preguess', zone.active === 'question'); /* v4: the re-pick state takes the guess layout too (full-width sheet over the napping stage) so the picks always fit (Gate 3 hold) */
  /* r15: the cover keeps its greeting visible even in the tight bands that
     hide pre-tap copy - the hello is the first beat of the coach arc, and
     the cover has no question or chips competing for the space. */
  $('workshop').classList.toggle('step-cover', st.id === 'cover');
  /* r13: the teach-back reveal rests at the TOP (reading state); at the
     short-landscape tier the title earns its row back for it - the answered
     state has no live chips to make room for (suite: title presented OR a
     tall feedback bottom-rested). */
  $('workshop').classList.toggle('reveal', journey.taughtBack === true);
  /* r14 Gate 4 polish: the reveal is also the FINALE - at the short-landscape
     tier the CSS turns it into a full-width reading page under a napping
     stage ribbon (docs/r14-approaches.md, approach C). The class is toggled
     everywhere; only the short-landscape tier styles it. */
  $('workshop').classList.toggle('finale', journey.transferFeedback === true); /* v3: the whole answered transfer is the finale - full-width sheet, no cap-and-scroll (Gate 3 hold) */
  fit(); /* settled changes the stage box (phone strip / short-landscape column): refit the canvas before the next draw (r11 item A) */
  const sheet = $('sheet');
  if (sheet && sheet.scrollTop) sheet.scrollTop = 0;
  syncBarH();
  const rp = $('replay');
  if (rp) {
    if (replayStep !== journey.step) { $('workshop').classList.remove('replay'); rp.querySelector('span').textContent = 'Show it again'; rp.setAttribute('aria-label', 'Show it again'); }
    rp.onclick = () => {
      const on = $('workshop').classList.toggle('replay');
      if (!on) {
        // restore lands on the question: the answered-state landing scroll (feedback
        // last line clear of the bar) otherwise survives the toggle and parks the
        // question above the fold on short screens (320x568 gate catch)
        const sh = $('sheet'); if (sh) sh.scrollTop = 0;
        const gc = $('guide-content'); if (gc) gc.scrollTop = 0;
      }
      syncBarH();
      fit();
      setTimeout(() => { syncBarH(); fit(); }, 420);
      replayStep = on ? journey.step : -1;
      rp.querySelector('span').textContent = on ? 'Back to the question' : 'Show it again'; rp.setAttribute('aria-label', rp.querySelector('span').textContent);
    };
  }
  $('step-title').textContent = st.title;
  const isTransfer = !!st.transfer;
  const acted = !!journey.acted[st.id];
  /* Gate 4 r11: 'Show it again' was visible in the question state when nothing
     had been shown yet - hide it until this step's toy has run (hide, not
     disable). In settled states CSS shows it; here we let CSS decide post-run. */
  if (rp) rp.style.display = acted ? '' : 'none';
  const guessed = guessMade(st);
  const qid = isTransfer ? 'transfer' : st.question;
  /* copy: the predict state asks the question ('What do you think?'); the
     scene zone carries the action instruction; verdict/done let the feedback
     speak. Gate 4 fix 5: the old copy repeated the question's own lead
     sentence in the question state - gone. */
  $('step-copy').textContent = zone.active === 'question' && !acted
    ? 'What do you think?'
    : zone.active === 'scene'
      ? (isTransfer ? 'Your guess is in. Now pour the day and watch.' : st.copy)
      /* r15: the cover greeting was in the data but never rendered (zone
         'none' fell to '') - the approved opening is the coach arc's first
         beat, so show it. */
      : (st.id === 'cover' ? st.copy : '');
  const box = $('answers');
  box.innerHTML = '';
  answerEls.length = 0;
  const q = isTransfer ? transfer : st.question ? questions[st.question] : null;
  if (q) {
    const answered = isTransfer ? journey.transferChoice !== null : journey.answers[st.question] !== undefined;
    const wrongList = journey.wrongs[qid] || [];
    if (zone.active !== 'scene') {
      const h = document.createElement('p');
      h.className = 'question';
      h.textContent = q.title;
      box.appendChild(h);
    }
    box.classList.toggle('locked', zone.active === 'scene');
    if (!guessed) {
      /* PREDICT (question first, Gate B): chips are GUESSES - neutral, no
         right/wrong yet. The toy stays locked until he commits one. */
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
      /* the committed guess rides along while he touches and watches */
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
         chips stay live for the second try (Gate 4 fix 7); the dock's replay
         stays live so 'watch again' is real. */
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
        b.addEventListener('click', () => {
          journey = reduceJourney(journey, isTransfer
            ? { type: 'answerTransfer', choice: i }
            : { type: 'answer', question: st.question, choice: i });
          renderGuide();
        });
        box.appendChild(b);
        answerEls.push(b);
      });
    } else {
      /* DONE: the right choice is always SHOWN (Gate A); a wrong guess and
         wrong tries stay as X markers - evidence of what he tried, never a
         score. */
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
    /* verdict wording (Gate B flow): a right GUESS is celebrated as a call;
       a right pick after a wrong try is a 'got it'; a wrong pick points back
       at the toy for one more try, and a second wrong shows the answer. */
    const rightIdx = q.answer ?? 0;
    const settled = isTransfer ? journey.transferChoice !== null : journey.answers[qid] !== undefined;
    const pickRight = journey.feedbackChoice === rightIdx; // the PICK was right (not merely settled on the reveal)
    const wrongList = journey.wrongs[qid] || [];
    /* r16 (Gate 4 fix 5): the praise openers vary per step - the same
       'You called it!'/'Got it!' on every step read as a template. The ledger
       keeps the owner's approved sample pair; no opener stutters against its
       reveal's first words. */
    const CALL_PREFIX = { pings: 'You called it!', fast: 'Sharp call!', high: 'Right on the nose!', both: 'You called it!', drift: 'You saw it coming!', fix: 'Spot on!', transfer: 'Nailed it!' };
    const RETRY_PREFIX = { pings: 'Got it!', fast: 'There it is!', high: 'Now you see it!', both: 'Got it!', drift: 'That is the one!', fix: 'Got it now!', transfer: 'There it is!' };
    if (pickRight && wrongList.length === 0 && journey.guesses[qid] === rightIdx) fb = (CALL_PREFIX[qid] || 'You called it!') + ' ' + fb;
    else if (pickRight) fb = (RETRY_PREFIX[qid] || 'Got it!') + ' ' + fb;
    else fb += settled ? ` The answer: "${q.choices[rightIdx]}"` : ' Watch what happened, then pick once more.';
  } else if (q && acted && guessed) {
    /* the verdict beat itself (Gate B): the toy just confirmed or contradicted
       the guess - say so in the sheet before he re-picks. r16 (Gate 4 fix 2):
       a wrong first guess earns THAT choice's own coach repair line after the
       toy, not the generic 'toy showed something else' (a right guess already
       auto-settled in markActed, so the open beat is always a wrong guess).
       The bar note carries 'Watch what happened, then pick once more'. */
    const open = isTransfer ? journey.transferChoice === null : journey.answers[qid] === undefined;
    if (open) {
      const g = journey.guesses[qid];
      fb = (g !== undefined && g !== (q.answer ?? 0)) ? q.why[g] : 'The toy showed something else.';
    }
  }
  /* v5 (Gate 3: no cap-and-scroll feedback): in the open re-pick state the
     feedback sits under the picks in a short port. Keep only its first sentence
     (the acknowledgement of the guess/pick); the bar note already says to watch
     and pick again, so the appended 'Watch what happened...' repeat goes too.
     The full explanation still lands in the settled reveal after the right pick. */
  if (fb && (st.question || isTransfer) && (isTransfer ? journey.transferChoice === null : journey.answers[st.question] === undefined)) { /* v2.7g: the transfer step has no st.question, so its re-pick feedback was never trimmed (390x844 sheet scroll) */
    fb = fb.replace(/\s*Watch what happened, then pick once more\.$/, '');
    const m1 = fb.match(/^.*?[.!?](?=\s|$)/);
    if (m1) fb = m1[0];
  }
  if (isTransfer && journey.transferFeedback && journey.transferChoice !== null && !journey.taughtBack) {
    const tb = document.createElement('button');
    tb.id = 'teachback';
    tb.className = 'icon-text';
    tb.textContent = 'Say it in your own words';
    tb.style.marginTop = '16px';
    tb.addEventListener('click', () => { journey = reduceJourney(journey, { type: 'teachback' }); renderGuide(); });
    box.appendChild(tb);
  }
  /* v2.7f (Gate 4 HOLD 8.7): the wrong-pick feedback plus the teach-back button
     overflowed the card at 568x320 and 390x844. At compact sizes the two wrong
     picks get one short sentence each (same facts, the correction kept). */
  if (isTransfer && journey.transferFeedback && !journey.taughtBack && matchMedia('(max-width: 760px), (max-height: 600px)').matches) {
    if (fb.startsWith(transfer.why[0].slice(0, 30))) fb = 'The bailer helps, but 12 is less than 40: it fills by 28 a day.';
    else if (fb.startsWith(transfer.why[1].slice(0, 30))) fb = 'They cancel only when they match. 40 and 12 do not: it fills by 28.';
  }
  if (isTransfer && journey.taughtBack && journey.finaleBeat >= 2) {
    /* v2.5 (Gate 4B HOLD 8.6): beat 2 is the full story ALONE - one reading
       focus per beat, so the finale copy never inner-scrolls. Beat 1 keeps
       the boat part (the settle feedback) as its own beat. Wording unchanged. */
    if (matchMedia('(max-width: 760px), (max-height: 600px)').matches) { /* v2.4 (Gate 4B): compact reveal at every small size, not just short-landscape desktop - the full reveal forced page scroll at 320x568 and 390x844 too */
      fb = teachback.revealShort;
    } else {
      fb = `${teachback.prompt} ${teachback.reveal}`;
    }
  }
  $('feedback').textContent = fb;
  /* r16 (Gate 4 fix 4, his designed-progress rule Nov 27): the generic
     stepper dots become a TICK TRAIL - one named signal tick per chapter
     (the app's own motif: the satellites shout ticks), the current chapter
     named in plain words beside the track. States read without color: a
     completed tick is filled, the current tick is filled AND twice as tall,
     an unvisited tick is an outline. The trail is decorative on purpose
     (Back/Next stay the navigation), with per-chapter accessible names. */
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
  if (journey.step === 0) next.innerHTML = 'Start learning <span aria-hidden="true">→</span>';
  else if (journey.step === STEP_COUNT - 1) next.innerHTML = (journey.taughtBack && journey.finaleBeat < 2) ? 'Next <span aria-hidden="true">→</span>' : 'Begin again <span aria-hidden="true">↺</span>'; /* v2.5: beat 1's one control is Next, beat 2's is Begin again */
  else next.innerHTML = 'Next <span aria-hidden="true">→</span>';
  /* v2.4 (Gate 4B one-focus): at the teach-back finale the only control
     possible now is Begin again - mark the state so CSS lifts Back, restart
     and Show-it-again (and the scene dock's replay chip) out of the bar. */
  document.body.classList.toggle('finale', journey.step === STEP_COUNT - 1 && journey.taughtBack);
  syncBarH(); // the gate-note and Next visibility change the bar height per state: keep --barH live (MCL port)
  const scroller = () => { const sh = $('sheet'); return (sh && getComputedStyle(sh).display !== 'contents') ? sh : $('guide-content'); };
  if (fb) {
    const gp = scroller();
    /* whole-row landing (MCL r5 port): the smallest scroll that shows the CHOSEN
       chip and the full feedback, snapped to a row boundary - no row is ever
       sliced at the port top, and the feedback's last line clears the pinned bar
       (the plain scrollIntoView + nudge did both, gate r4 frames). Rect deltas
       from the current scroll, so the settled translateY cancels out. */
    const fbEl = $('feedback');
    const chosen = document.querySelector('#answers .chosen');
    /* chosen + full feedback fit together when possible; otherwise the feedback
       rests fully visible and the chosen chip scrolls out whole, never sliced */
    const land = () => {
      /* grow the scrollable area with a real spacer element, never padding:
         Chrome does not count this absolute sheet's padding-bottom in
         scrollHeight, so the old padding bump clamped scrollTop at the natural
         max and the title half-clipped at the port top (c1a walk1/6/7 568l). */
      let spacer = gp.querySelector(':scope > .land-spacer');
      if (!spacer) {
        spacer = document.createElement('div');
        spacer.className = 'land-spacer';
        spacer.setAttribute('aria-hidden', 'true');
        gp.appendChild(spacer);
      }
      spacer.style.height = '0px'; // reset so a previous bump never accumulates
      /* the scene state's port caps (inline maxHeight/marginBottom on
         guide-content) must not leak into the settled overlay sheet: with a
         capped box the spacer would sit at the box bottom, under-counting the
         overflowing content. Desktop (gp === guide-content) owns those caps. */
      { const gc = $('guide-content'); if (gc) { gc.style.maxHeight = ''; gc.style.marginBottom = ''; } } /* clear always: at the short-landscape tier the settled port IS guide-content, so a scene-state cap leaks into the verdict otherwise (r11) */
      const pr2 = gp.getBoundingClientRect();
      const bar2 = $('journey-controls').getBoundingClientRect().top;
      const pb2 = (gp === $('sheet')) ? Math.min(pr2.bottom, bar2) : pr2.bottom;
      const cur2 = gp.scrollTop;
      const fbB = fbEl.getBoundingClientRect().bottom;
      /* r13 Gate 4: the teach-back reveal is a READING state, not a verdict -
         bottom-resting cut its first words (320x568 step 7). Rest at the top
         so he reads the reveal from its first line and scrolls for more. */
      const revealOpen = $('workshop').classList.contains('reveal');
      /* r14: a top-rested reveal that overflows the port can land its bottom
         cut mid-line (finale at 844x390). Shave the port's maxHeight to the
         feedback's line grid so the last visible line is whole - the freed
         pixels join the cue gutter (margin-top:auto keeps the bar pinned).
         guide-content only: land() clears its inline caps every pass above,
         so the snap never leaks into another state; the wrapped portrait
         sheet's maxHeight belongs to the fold, not to us. */
      if (revealOpen && gp === $('guide-content')) {
        const pr3 = gp.getBoundingClientRect();
        const fbTopIn = fbEl.getBoundingClientRect().top - pr3.top;
        /* the clip edge is the PADDING box: a line whose top lands inside the
           bottom padding still paints a sliver - snap the padding box itself
           to the line grid (no padB subtraction), whole lines flush to the
           edge, the next line fully clipped (844x390/740x360 sliver frames) */
        const room = gp.clientHeight - fbTopIn;
        const lh = parseFloat(getComputedStyle(fbEl).lineHeight) || 21;
        if (room > lh * 1.5 && fbEl.getBoundingClientRect().bottom > pr3.bottom + 1) {
          const shave = room % lh;
          if (shave > 0.5) gp.style.maxHeight = (gp.clientHeight - shave) + 'px';
        }
      }
      /* v4 (Gate 3 hold): in the post-watch "pick once more" state the enabled
         picks are the action - resting on the chosen chip + feedback scrolled
         them out above the port (320x568: clipped under the scene strip so real
         taps hit the scene; 568x320: offscreen entirely, no cue). Rest the
         question row (or the first pick) at the port top so every pick is
         visible; the feedback reads below with the scroll cue. */
      const repickFirst = document.querySelector('#answers button:not([disabled])');
      if (repickFirst && !revealOpen) {
        const anchor = document.querySelector('#answers .question') || repickFirst;
        const t0 = cur2 + (anchor.getBoundingClientRect().top - pr2.top);
        const maxS0 = gp.scrollHeight - gp.clientHeight;
        if (t0 > maxS0) spacer.style.height = (t0 - maxS0) + 'px';
        gp.scrollTop = Math.max(0, t0);
        return;
      }
      const lo = revealOpen ? 0 : Math.max(cur2 + (fbB - pb2), chosen ? cur2 + (chosen.getBoundingClientRect().bottom - pb2) : 0, 0);
      const rowEls = [$('step-title'), $('step-copy'), document.querySelector('#answers .question'), ...document.querySelectorAll('#answers button, #answers .choice-settled'), fbEl, $('teachback')]
        .filter(Boolean);
      const rows = rowEls
        .map((el) => cur2 + (el.getBoundingClientRect().top - pr2.top))
        .filter((s) => s >= lo - 1)
        .sort((a, b) => a - b);
      /* land on the first row boundary at or past the need. When that boundary
         sits beyond the natural max scroll, grow the bottom padding so it is
         reachable exactly - the max scroll is then a row boundary too, so no
         row is ever sliced at the port top (the 1024 gate frame's chip sliver). */
      let target = rows.length ? rows[0] : (gp.scrollHeight - gp.clientHeight);
      if (rows.length) {
        /* never slice a row at the port top: rows can overlap (the transfer
           teachback-reveal button's top lands INSIDE the chosen chip's span),
           so a row boundary can still cut a row - push past its bottom so it
           scrolls out whole; the feedback pulls back to its own top so it
           always shows fully (320x568 s6 verdict, fold probe top-edge find). */
        for (let pass = 0; pass < 2; pass++) {
          for (const el of rowEls) {
            const r = el.getBoundingClientRect();
            if (!r.height) continue;
            const t = cur2 + (r.top - pr2.top);
            const b = cur2 + (r.bottom - pr2.top);
            if (t < target - 1 && b > target + 1) target = (el === fbEl) ? t : b;
          }
        }
      }
      if (!rows.length) {
        /* the feedback is taller than the port: bottom-rest is right, but snap
           the top cut to a line boundary so no glyph is sliced (568l tier) */
        const lh = parseFloat(getComputedStyle(fbEl).lineHeight) || parseFloat(getComputedStyle(fbEl).fontSize) * 1.35;
        const fbTop = cur2 + (fbEl.getBoundingClientRect().top - pr2.top);
        if (lh > 0) target = fbTop + Math.max(0, Math.ceil((lo - fbTop - 0.5) / lh) * lh);
      }
      const maxS = gp.scrollHeight - gp.clientHeight;
      if (target > maxS) spacer.style.height = (target - maxS) + 'px';
      gp.scrollTop = Math.max(0, target);
    };
    land();
    /* browser scroll-anchoring re-adjusts after the synchronous pass (the settled
       re-render changes heights above the clicked chip): re-land after layout.
       And once more after the 350ms settle slide completes - in live motion a
       mid-slide re-land reads slide-shifted rects and lands deep (320-live:
       feedback top clipped 26px, non-deterministic scroll); reduce is instant
       and already correct. */
    setTimeout(() => { if (document.body.contains(fbEl)) land(); }, 120);
    setTimeout(() => { if (document.body.contains(fbEl)) land(); }, 420);
    queueScrollCue(); setTimeout(queueScrollCue, 160);
  }
  else { scroller().scrollTop = 0; }
  queueScrollCue(); setTimeout(queueScrollCue, 450); // after the settle slide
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
  const ready = zoneState(STEPS[journey.step]).nextEnabled;
  journey = reduceJourney(journey, { type, ready });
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
  if ($('next').classList.contains('gone')) return; // gate lives in the handler, not the styling
  if (journey.step === STEP_COUNT - 1) {
    if (journey.taughtBack && journey.finaleBeat < 2) { journey = reduceJourney(journey, { type: 'finaleNext' }); renderGuide(); } /* v2.5: beat 1 -> beat 2 */
    else go('reset');
  }
  else go(journey.step === 0 ? 'start' : 'next');
});
$('back').addEventListener('click', () => go('back'));
$('reset').addEventListener('click', () => go('reset'));
$('theme').addEventListener('click', () => {
  const root = document.documentElement;
  const dark = root.dataset.theme === 'dark';
  root.dataset.theme = dark ? '' : 'dark';
  $('theme').setAttribute('aria-pressed', String(!dark));
  $('theme').textContent = dark ? '☾' : '☀';
  syncPalette(); draw();
});
$('about-open').addEventListener('click', () => {
  const st = STEPS[journey.step];
  const more = st.more;
  $('about-step').hidden = !more;
  if (more) $('about-step-more').textContent = more;
  /* v2.3: mid-step the step text replaces the toy-level cover copy (no stacking), so the
     dialog never outgrows small viewports and Close stays reachable without inner-scroll */
  $('about').classList.toggle('step-mode', !!more);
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
    nextGone: $('next').classList.contains('gone'),
    gateNote: ($('gate-note') && !$('gate-note').hidden) ? $('gate-note').textContent : '',
    nextText: $('next').textContent,
    cue: $('cue').hidden ? null : z.active,
    answersLocked: $('answers').classList.contains('locked'),
    dockLocked: $('scene-dock').classList.contains('locked'),
    transferChoice: journey.transferChoice,
    feedback: $('feedback').textContent,
    pinged: scene ? !!scene.pinged : null,
    raced: scene ? !!scene.raced : null,
    lifted: scene ? !!scene.lifted : null,
    weighed: scene ? !!scene.weighed : null,
    drifted: scene ? !!scene.drifted : null,
    fixed: scene ? !!scene.fixed : null,
    poured: scene ? !!scene.poured : null,
    prog: scene ? scene.prog : null,
    motionUs: motionSlowPerDay() * MICRO,
    heightUs: heightFastPerDay() * MICRO,
    netUs: netFastPerDay() * MICRO,
    driftKm10: mapErrorKm(10),
    layout: { ...layoutMarks },
    layoutTexts: [...layoutTexts],
    layoutChips: [...layoutChips],
    dockRect: dockCanvasRect(),
    sceneSize: { w: SW, h: SH },
    domRects: (() => {
      const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x0: b.left, y0: b.top, x1: b.right, y1: b.bottom }; };
      const ans = document.querySelectorAll('#answers button, #answers .choice-settled');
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
  if (innerWidth < 900 || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.repeat) return;
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.tagName === 'BUTTON' || t.isContentEditable)) return;
  if (document.querySelector('dialog[open]')) return;
  const fire = (id) => { const b = $(id); if (b && !b.disabled && !b.classList.contains('gone')) { e.preventDefault(); b.click(); } };
  if (e.key === 'ArrowRight' || e.key === ' ') fire('next');
  else if (e.key === 'ArrowLeft') fire('back');
});

/* ---------- go ---------- */
syncPalette();
enterScene();
renderGuide();
fit();

