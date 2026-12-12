// The Space Ripple Detector - main app. Charcoal-and-ink scenes driven
// only by the learner: one active zone, honest arithmetic, calm motion.
// motion; the honest limits stay visible.
import { STRAIN_TYPICAL, stretchM, protonWidths, lightPathKm, EVENT } from './model.js';
import {
  questions, transfer, teachback, STEP_COUNT, createJourney, reduceJourney,
} from './learning.js';

const $ = (id) => document.getElementById(id);
const sceneCanvas = $('scene');
const sctx = sceneCanvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const STEPS = [
  { id: 'cover', title: 'How can anyone catch a ripple in space?',
    copy: 'Throw a stone in a pond: ripples race outward. What if space itself could ripple? Would the ruler stretch too?',
    scene: 'cover' },
  { id: 'pond', title: 'What happens where two ripples cross?',
    copy: 'First, a pond. Tap Drop the stones and watch what their rings do where they cross.',
    more: 'Peak meeting peak makes a bigger wave; peak meeting valley cancels to flat. The crossing pattern carries news of where the stones fell. Light waves make the same pattern - and that is the trick the detector is built on.',
    question: 'pond', scene: 'pond' },
  { id: 'ripple', title: 'What could make space itself ripple?',
    copy: 'Two black holes, circling closer and faster for ages. Tap Crash the pair and watch what escapes.',
    more: 'Real event: September 14, 2015. Two black holes - 29 and 36 times the sun\'s mass - became one, 1.3 billion years ago. The crash shook space itself, and the ripple reached Earth exactly 100 years after Einstein said it should exist. Drawn slow; the real ripple raced here at light speed.',
    question: 'ripple', scene: 'ripple' },
  { id: 'stretch', title: 'What does the ripple do to distances?',
    copy: 'The ripple passes through a grid of dots. Tap Pass the ripple and watch the distances.',
    more: 'The ripple never stretches everything the same way: it pulls one direction while it squeezes the other, then swaps. That difference is the signature - and the reason the detector is an L: when one arm grows, the other shrinks, so comparing them doubles the news.',
    question: 'stretch', scene: 'stretch' },
  { id: 'ruler', title: 'Which ruler still tells the truth?',
    copy: 'If space stretches, does the ruler not stretch too? Tap Test both rulers - metal against light.',
    more: 'A metal ruler really does stretch with space - it sees nothing. But light keeps its own pace: on a longer path it simply arrives LATER. The ruler is not a thing. The ruler is the steady pace of light - and time does not stretch.',
    question: 'ruler', scene: 'ruler' },
  { id: 'arms', title: 'How does the L-shaped detector feel a ripple?',
    copy: 'The real detector: an L with 4 km arms and one split laser. Tap Listen for ripples.',
    more: 'Each beam bounces about 300 times - 1,200 km of light path. A ripple makes one trip longer and the other shorter, so the beams come home out of step and the meeting pattern wobbles. On September 14, 2015, that wobble was the first ripple ever felt. One beam is drawn as a single trip; the real light walks 300.',
    question: 'arms', scene: 'arms' },
  { id: 'tiny', title: 'How tiny is the real stretch?',
    copy: 'So how big is the stretch, really? Tap Zoom to real size.',
    more: 'Over 4 km, the arm grows by about 1/1,000 of a proton\'s width - the smallest measurement ever made. That is why the arms are long and the light bounces 300 times: length turns the unfeelable into a wobble you can count. Every stretch on these screens is drawn enormously bigger.',
    question: 'tiny', scene: 'tiny' },
  { id: 'transfer', title: 'The far drum: how do you know it sounded?', scene: 'drum', transfer: true },
];

/* ---------- one active zone at a time ---------- */
function stepNeeds(st) {
  if (st.id === 'cover') return null;
  const action = {
    pond: 'splash', ripple: 'merge', stretch: 'pass',
    ruler: 'test', arms: 'listen', tiny: 'zoom', transfer: 'beat',
  }[st.id];
  return { action, question: st.transfer ? 'transfer' : st.question || null };
}
const WHY_ACT = {
  splash: 'Drop the stones first',
  merge: 'Crash the pair first',
  pass: 'Pass the ripple first',
  test: 'Test both rulers first',
  listen: 'Listen for ripples first',
  zoom: 'Zoom to real size first',
  beat: 'Beat the drum first',
};
/* phone bar hint while a step is gated: one calm line instead of a dead button */
const HINT_ACT = {
  splash: 'Drop the stones',
  merge: 'Crash the pair',
  pass: 'Pass the ripple',
  test: 'Test both rulers',
  listen: 'Listen for ripples',
  zoom: 'Zoom to real size',
  beat: 'Beat the drum',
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
  /* r17 (his rule Nov 26): after the interaction the app stays on the toy -
     the move to the question happens only on his Next press, so the action
     can be re-run and the illustration re-watched (review zone). */
  if (!journey.revealed[st.id]) return { active: 'review', nextEnabled: true };
  if (!questionDone(st)) return { active: 'question', nextEnabled: false, why: 'Answer the question first' };
  return { active: 'done', nextEnabled: true };
}
function markActed() {
  const st = STEPS[journey.step];
  const n = stepNeeds(st);
  if (!n || journey.acted[st.id] || !scene) return;
  let ok = false;
  if (n.action === 'splash') ok = !!scene.splashed;
  else if (n.action === 'merge') ok = !!scene.merged;
  else if (n.action === 'pass') ok = !!scene.passed;
  else if (n.action === 'test') ok = !!scene.tested;
  else if (n.action === 'listen') ok = !!scene.listened;
  else if (n.action === 'zoom') ok = !!scene.zoomed;
  else if (n.action === 'beat') ok = !!scene.beaten;
  if (ok) {
    journey = reduceJourney(journey, { type: 'acted', step: st.id });
    renderGuide();
  }
}

/* ---------- scene state ---------- */
let journey = createJourney();
let scene = null;
function makeScene(step) {
  const base = { id: step.scene, stepId: step.id, playing: false, t: 0, prog: 0, idle: 0 };
  if (step.scene === 'pond') return { ...base, splashed: false };
  if (step.scene === 'ripple') return { ...base, merged: false };
  if (step.scene === 'stretch') return { ...base, passed: false };
  if (step.scene === 'ruler') return { ...base, tested: false };
  if (step.scene === 'arms') return { ...base, listened: false };
  if (step.scene === 'tiny') return { ...base, zoomed: false };
  if (step.scene === 'drum') return { ...base, beaten: false };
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
  ctx.font = `600 ${size}px 'Fraunces', Georgia, serif`;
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
/* 13px floor (gate HOLD Nov 26): canvas text never renders under 13 CSS px.
   Instead of shrinking, wrap to two lines at the floor; only a single word
   wider than the lane ellipsizes (never happens with these strings). */
function fitLines(str, s, maxW) {
  sctx.font = `600 ${s}px 'Fraunces', Georgia, serif`;
  if (sctx.measureText(str).width <= maxW) return [str];
  const words = str.split(' ');
  let cut = 0;
  for (let i = 1; i < words.length; i++) {
    if (sctx.measureText(words.slice(0, i).join(' ')).width <= maxW) cut = i; else break;
  }
  if (cut === 0) {
    let out = str;
    while (out.length > 4 && sctx.measureText(out).width > maxW) out = out.slice(0, -5).trimEnd() + '\u2026';
    return [out];
  }
  /* narrow lanes (short-landscape band, stage ~172px): two lines cannot hold the
     honesty captions and the ellipsis read as a clipped defect (v3 find, Nov 30).
     Wrap greedily to three lines - the caption anchor already grows UP into the
     art zone per capLines - and ellipsize only the last line. */
  const lines = [words.slice(0, cut).join(' ')];
  let rest = words.slice(cut);
  while (rest.length && lines.length < 3) {
    let c2 = 0;
    for (let i = 1; i <= rest.length; i++) {
      if (sctx.measureText(rest.slice(0, i).join(' ')).width <= maxW) c2 = i; else break;
    }
    if (c2 === 0) break;
    lines.push(rest.slice(0, c2).join(' '));
    rest = rest.slice(c2);
  }
  if (rest.length) {
    let b = lines.pop();
    while (b.length > 4 && sctx.measureText(b).width > maxW) b = b.slice(0, -5).trimEnd() + '\u2026';
    lines.push(b);
  }
  return lines;
}
function fitCaption(name, str, x, y, size) {
  const s = Math.max(14, size); // Dec 5 gate: 14px floor
  sctx.save();
  const lines = fitLines(str, s, SW - 8 - x);
  sctx.restore();
  lines.forEach((ln, i) => {
    inkText(sctx, ln, x, y + i * (s + 4), s);
    noteText(name, ln, x, y + i * (s + 4), s);
  });
  return lines.length;
}
function rightText(name, str, y0, size0, color) {
  const y = y0, size = Math.max(14, size0); // Dec 5 gate: 14px floor
  sctx.save();
  sctx.font = `600 ${size}px 'Fraunces', Georgia, serif`;
  const w = sctx.measureText(str).width;
  sctx.restore();
  const x = Math.max(8, SW - 14 - w);
  inkText(sctx, str, x, y, size, color);
  noteText(name, str, x, y, size);
}
function chipText(name, str, x, y, size, color, bottomUp) {
  /* 13px floor is on RENDERED css px: under a k<1 fit-scale the tuned frame
     shrinks, so the draw size is lifted by 1/k to land on 13 rendered (gate 4,
     Nov 26: pullLab/km labels rendered 12.3 at k=0.946). noteText multiplies
     size*k back down, so marks keep recording rendered geometry. */
  const k = artTf ? artTf.k : 1;
  const s = Math.max(14, size) / k; // Dec 5 gate: 14px floor
  sctx.save();
  const lines = fitLines(str, s, SW - 8 - x - 6);
  sctx.restore();
  if (bottomUp && lines.length > 1) y -= (lines.length - 1) * (s + 4); // wrap upward, away from the caption below
  lines.forEach((ln, i) => {
    sctx.save();
    sctx.font = `600 ${s}px 'Fraunces', Georgia, serif`;
    const w = sctx.measureText(ln).width;
    sctx.fillStyle = palette.paper;
    sctx.fillRect(x - 3, y + i * (s + 4) - s - 2, w + 6, s * 1.3 + 6);
    sctx.restore();
    inkText(sctx, ln, x, y + i * (s + 4), s, color);
    noteText(name, ln, x, y + i * (s + 4), s);
  });
  return lines.length * (s + 4); // height used, so stacked labels never overlap (Dec 5 gate)
}
function noteText(name, str, x, y, size, align = 'left') {
  const k = artTf ? artTf.k : 1;
  sctx.save();
  sctx.font = `600 ${size}px 'Fraunces', Georgia, serif`;
  const w = sctx.measureText(str).width * k;
  sctx.restore();
  const x0 = align === 'center' ? x - w / 2 : x;
  noteRect(name, x0, y - size * k, x0 + w, y + size * 0.3 * k);
  layoutMarks[name].fs = Math.min(layoutMarks[name].fs || 1e9, size * k); // effective CSS px, for the 13px gate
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
/* the stage's box also changes WITHOUT a window resize: the short-landscape band
   re-splits its grid columns when the zone flips (answering zones widen the read
   column, Nov 30 v3). Window resize never fires for that, and a stale SW drew
   wrapped captions clipped mid-word at the narrower column. Re-fit on the stage
   box itself; the guard keeps the observer's initial fire and no-ops cheap. */
let lastFitW = 0, lastFitH = 0;
new ResizeObserver(() => {
  const r = sceneCanvas.parentElement.getBoundingClientRect();
  if (Math.round(r.width) === lastFitW && Math.round(r.height) === lastFitH) return;
  lastFitW = Math.round(r.width); lastFitH = Math.round(r.height);
  fit();
}).observe(sceneCanvas.parentElement);

const STAGE_TOP = 40;
const TUNED_AH = 139; // the art + fixed chips were tuned for this availH (short-band stage floor with the acted dock)
function stageBox() {
  const dockEl = $('scene-dock');
  /* settled stacked phone: the sheet slides over the whole stage, dock
     included - a covered dock must not eat the art frame. At 320x568 it
     wrapped to 115px, availH collapsed to 43, and the tuned frame scaled to
     0.31x: labels rendered ~4px and the caption sank into the message
     (gate HOLD Nov 26 probes). Only zero it when the sheet truly covers it,
     so partly-visible docks (390 settled) keep their room. */
  const sheetEl = $('sheet');
  const dockCovered = sheetEl && getComputedStyle(sheetEl).display !== 'contents'
    && dockEl.offsetHeight > 0
    && dockEl.getBoundingClientRect().top >= sheetEl.getBoundingClientRect().top - 2;
  /* gate 4 (Nov 26): in scene zone the dock renders no visible button ever
     (the verb lives in the bar) - its ghost slot ate ~50px of stage height,
     a quarter of the stage at 320x568, and read as the "empty lower third".
     Only a dock with VISIBLE content (the question-zone label) claims room. */
  const dockVisible = dockEl.offsetHeight > 0 && [...dockEl.children].some((c) => c.offsetHeight > 0 && getComputedStyle(c).visibility !== 'hidden');
  const dockH = (dockCovered || !dockVisible) ? 0 : (dockEl.offsetHeight || 0);
  const availH = SH - dockH - 12 - 34;
  /* the art spread must stop above the caption's lane: caption sits
     dock-aware bottom-anchored (below), so the growth factor caps out where
     the tuned art zone would meet it - bigger art only where room exists */
  const capLinesGuess = SW < 340 ? 2 : 1;
  /* v2.0 phone: the caption lane only needs room for the line itself - the old
     reservation (20 + line + 13 of gutter) left a dead band under the art in
     the question beat, where the plate is short and every pixel counts */
  const capTop = phoneView()
    ? SH - dockH - 22 - capLinesGuess * 16
    : SH - dockH - 20 - capLinesGuess * 17 - 13;
  /* short-landscape band (568x320 ... 844x390): the DOM right column already
     carries the title + question, so the canvas drops its duplicate question
     line and the art claims that room (gate 4: the art read as a ~110px strip) */
  const inBand = matchMedia('(min-width: 421px) and (max-width: 900px) and (max-height: 460px)').matches;
  const msgBottom = inBand ? 18 : (SW < 500 ? 52 : 33); // question line wraps under ~500px
  const artZone = capTop - 8 - (msgBottom + 6);
  const vCap = Math.min(availH / TUNED_AH, Math.max(1, artZone / (TUNED_AH - STAGE_TOP)));
  /* centre the tuned frame in the room ABOVE the caption lane, not in raw
     availH: at 320 availH is 19px taller than tuned and the old centre sank
     the ripple rings 2px into a wrapped caption */
  const cyRoom = msgBottom + 6 + Math.max(0, capTop - 8 - (msgBottom + 6)) / 2;
  // short stages: draw in the tuned reference frame (centre cyRef) and scale the
  // whole frame - art AND fixed chips together - onto the actual centre, so the
  // tuned relative geometry (and its clearances) is preserved exactly
  const k = Math.min(1, availH / TUNED_AH);
  const cyActual = cyRoom;
  const cyRef = STAGE_TOP + (TUNED_AH - STAGE_TOP) / 2;
  /* desktop art-scale pass (his call, Nov 30): the paper plate stays, but the
     FIGURES were tuned at phone scale and read small on the desktop plate -
     per-scene caps below lift on the tall desktop shell (>=761w, never the
     short-landscape band, which keeps its own tuned sizes). */
  const desk = matchMedia('(min-width: 761px)').matches && !inBand;
  return { availH, dockH, msgBottom, inBand, desk, capTop, cx: SW / 2, cy: k < 1 ? cyRef : cyActual, cyActual, cyRef, k, v: vCap, portrait: SH > SW * 1.15 };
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

  if (st.scene === 'pond') {
    /* r14 wow lift (approach A): the pond is WATER and the rings show the
       physics. Each wavefront is drawn from the live two-source wave sum:
       where the other stone's crest crosses, the stroke doubles bright
       (coral); where a trough crosses, the ring fades back to the flat
       waterline. The message only names what the water already showed. */
    /* r15 portrait re-plan (gate 4 r14 HOLD: pond art was sized from card
       WIDTH - tall cards got ~60px arcs on a flat slab with dead air above
       and below). In portrait the pond composes from the card HEIGHT: the
       waterline drops toward the caption lane, the water runs deep, the arc
       crowns grow tall (squash 0.72) and the stones fall from high. */
    const portrait = !!box.portrait;
    const t = scene.idle;
    /* r16 (gate 5 HOLD): the mid-drop frame is the scored frame - users see it
       ~1s after every tap - but the ring timeline only filled the card at the
       end, and the pond was planned from the caption cap, so the upper card
       stayed empty at every size. Now the pond anchors its bottom just above
       the caption lane in EVERY regime (landscape included), arcs widen toward
       the card edges, an adaptive squash lifts the final crown to just under
       the question line, and the fronts meet by ~half the animation. */
    const depth = Math.max(40, Math.min(box.availH * 0.2, 150)); // a real body of water, scaled to the stage
    const wy = Math.max(box.msgBottom + 40, box.capTop - 14 - depth); // slab bottom anchored above the caption lane
    const maxR = portrait
      ? Math.min(SW * 0.62, box.availH * 0.5) // arcs widen to the card edges (borrowed from approach C)
      : Math.min(SW * 0.38, box.availH * 0.52);
    const squash = Math.min(0.92, Math.max(0.5, (wy - box.msgBottom - 24) / (1.7 * maxR))); // crown reaches just under the question line; rings still read as lying ON water
    const holdH = portrait ? Math.min(maxR * 1.7 * squash + 34, wy - box.msgBottom - 30) : 20; // r15: a long visible fall on tall cards
    const dSep = Math.min(70 * Math.max(1, box.v * 0.55), (SW - 170) / 2, maxR * 0.55); // fronts meet by ~half the animation at every size (gate 5)
    const drops = [box.cx - dSep, box.cx + dSep];
    const dropP = scene.prog > 0 ? Math.min(1, scene.prog / 0.12) : 0; // stones fall in the first beat
    const ringP = Math.max(0, (scene.prog - 0.12) / 0.88);
    const LAM = 13; // wavefront spacing = the drawn wavelength
    if (scene.splashed) noteRect('pondFull', 20, wy - maxR * 1.7 * squash - 10, SW - 20, wy + depth + 2);
    else noteRect('pondArt', 50, wy - (portrait ? holdH + 14 : 26), SW - 50, wy + depth + 2);
    // water body: a quiet sky wash under the line + drifting glints
    sctx.save();
    sctx.globalAlpha = 0.16; sctx.fillStyle = palette.sky;
    sctx.fillRect(30, wy + 1, SW - 60, depth);
    sctx.restore();
    sctx.save(); sctx.strokeStyle = palette.sky; sctx.lineWidth = 1.1;
    for (let gi = 0; gi < 3; gi++) {
      const gy = wy + 6 + gi * (depth / 3.4);
      if (gy > wy + depth - 2) break;
      const gx = 40 + ((t * (6 + gi * 3) + gi * 97) % Math.max(60, SW - 140));
      sctx.globalAlpha = 0.16 + 0.1 * Math.sin(t * 1.3 + gi * 2);
      inkLine(sctx, gx, gy, gx + 26 + gi * 8, gy, 510 + gi, 0.4);
    }
    sctx.restore();
    // water line
    sctx.save(); sctx.strokeStyle = palette.sky; sctx.lineWidth = 1.6;
    inkLine(sctx, 24, wy, SW - 24, wy, 300, 0.8);
    sctx.restore();
    // reeds on both banks
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.1; sctx.globalAlpha = 0.7;
    const reedH = portrait ? 1.6 : 1;
    for (const rx of [26, 34, 42]) inkLine(sctx, rx, wy, rx + 2, wy - (14 + (rx % 3) * 4) * reedH, 380 + rx, 0.5);
    for (const rx of [SW - 42, SW - 34, SW - 26]) inkLine(sctx, rx, wy, rx - 2, wy - (13 + (rx % 3) * 4) * reedH, 390 + rx, 0.5);
    sctx.restore();
    if (!scene.splashed) {
      noteRect('reedsL', 22, wy - 30, 48, wy + 2);
      noteRect('reedsR', SW - 48, wy - 30, SW - 22, wy + 2);
    }
    // stones: held above the water (idle bob), they FALL on the tap, sink away
    const bobS = (!scene.playing && !scene.splashed) ? Math.sin(t * 2.2) * 1.5 : 0;
    drops.forEach((dx, di) => {
      if (dropP >= 1) { // sunk: the stone sinks through the water, fading, bubbles climbing (r15, borrowed from approach C)
        if (ringP < 0.45) {
          const sink = ringP / 0.45;
          sctx.save(); sctx.globalAlpha = 0.55 * (1 - sink); sctx.fillStyle = palette.ink;
          sctx.beginPath(); sctx.arc(dx, wy + 3 + sink * Math.min(depth * 0.55, 46), 4 * (1 - sink * 0.4), 0, 7); sctx.fill();
          sctx.globalAlpha = 0.3 * (1 - sink);
          sctx.beginPath(); sctx.arc(dx + 4 + sink * 5, wy + 14 - sink * 9, 1.1, 0, 7); sctx.fill();
          sctx.beginPath(); sctx.arc(dx - 3 - sink * 4, wy + 20 - sink * 11, 0.9, 0, 7); sctx.fill();
          sctx.restore();
          sctx.save(); sctx.globalAlpha = 0.5 * (1 - sink); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1;
          sctx.beginPath(); sctx.ellipse(dx, wy + 3, 5 + ringP * 8, 1.6 + ringP, 0, 0, 7); sctx.stroke();
          sctx.restore();
        }
        return;
      }
      const ease = dropP * dropP * (3 - 2 * dropP);
      const sy = wy - holdH + bobS + ease * (holdH + 1 - bobS);
      // reflection on the water, growing as the stone nears
      sctx.save(); sctx.globalAlpha = 0.1 + ease * 0.12; sctx.fillStyle = palette.ink;
      sctx.beginPath(); sctx.ellipse(dx, wy + 3, 4 + ease * 1.5, 1.4, 0, 0, 7); sctx.fill();
      sctx.restore();
      sctx.save(); sctx.fillStyle = palette.ink;
      sctx.beginPath(); sctx.arc(dx, sy, 4, 0, 7); sctx.fill();
      sctx.restore();
    });
    // droplet fan on entry
    if (ringP > 0 && ringP <= 0.45) {
      const tp = ringP / 0.45;
      drops.forEach((dx, di) => {
        for (let i = 0; i < 6; i++) {
          const vx = (i - 2.5) * 3 + (hash(di * 17 + i) - 0.5) * 2;
          const vy = (24 + hash(di * 31 + i * 7) * 12) * (portrait ? 1.1 : 0.6);
          const px = dx + vx * tp * 2.2, py = wy - (vy * tp - 18 * tp * tp);
          if (py > wy + 1) continue;
          sctx.save(); sctx.globalAlpha = 0.75 * (1 - tp); sctx.fillStyle = palette.ink;
          sctx.beginPath(); sctx.arc(px, py, 1.5, 0, 7); sctx.fill();
          sctx.restore();
        }
      });
    }
    // rings: semi-ellipses displaced by the two-source interference sum
    if (ringP > 0) {
      /* r16: the front races early in EVERY regime (ringP^0.45) so the two
         ring sets meet by ~half the animation and the mid-drop frame - the
         one users actually watch - already shows the overlap arcs (gate 5:
         mid-drop was two separate small ring sets until the done state). */
      const front = maxR * 1.7 * Math.pow(ringP, 0.45); // rings run to the banks, not a frozen radius
      const ph = scene.playing ? 0 : t * 1.2; // ambient shimmer once settled
      drops.forEach((sx, si) => {
        const osx = drops[1 - si];
        for (let k = 0; k < (portrait ? 6 : 4); k++) {
          const r0 = front - k * LAM;
          if (r0 <= 2) continue;
          const damp1 = 1 / (1 + r0 * 0.008);
          let px = 0, py = 0, started = false;
          const n = 72;
          for (let i = 0; i <= n; i++) {
            const a = 0.06 + (Math.PI - 0.12) * (i / n);
            const x = sx + r0 * Math.cos(a);
            const rise = r0 * Math.sin(a);
            // physical distance to the OTHER source, in unsquashed space
            const d2 = Math.hypot(x - osx, rise);
            const reached = d2 <= front + LAM * 0.6; // the other wave is not here yet
            const w2 = reached ? Math.cos((d2 - front) * (2 * Math.PI / LAM) + ph) / (1 + d2 * 0.008) : 0;
            const A = damp1 + w2;
            /* the crest is a smooth ellipse (its own amplitude only); the
               interference shows as TEXTURE along it - bright doubled coral
               where crests add, dashes fading to the waterline where they
               cancel. Displacing by the full sum zigzagged at the fringe
               wavelength (LAM/2 head-on) and read as noise, not water. */
            const y = wy - rise * squash - damp1 * 2.6;
            if (started && x >= 26 && x <= SW - 26 && px >= 26 - 8 && px <= SW - 26 + 8) {
              const strong = A > damp1 * 1.55;
              sctx.save();
              sctx.strokeStyle = strong ? palette.coralInk : palette.ink;
              let al = 0.3 + 0.6 * Math.min(1, Math.abs(A) / 1.4);
              if (A < damp1 * 0.45) al *= 0.45; // cancelled: fades to the waterline
              sctx.globalAlpha = Math.min(0.95, al);
              sctx.lineWidth = 1 + 1.6 * Math.min(1, Math.max(0, A) / 1.6);
              sctx.beginPath(); sctx.moveTo(px, py); sctx.lineTo(x, y); sctx.stroke();
              sctx.restore();
            }
            px = x; py = y; started = true;
          }
        }
      });
    }
    if (scene.splashed) {
      msg = 'Peaks add, peaks and valleys cancel.';
    } else {
      msg = 'Two stones, one pond. Drop them.';
    }
    caption = zoneState(STEPS[journey.step]).active === 'done' ? 'light waves make this same pattern' : '';
  } else if (st.scene === 'ripple') {
    const spread = Math.max(1, Math.min(box.v, box.desk ? 2.7 : 1.8)); // desk: the crash pair + orbit claimed ~1/3 of the plate
    const pr = box.desk ? 1.45 : 1; // desk: the idle pair itself was small against its own aftermath (both gates, Nov 30)
    const sep = Math.max(0, 44 * spread * (1 - scene.prog * 1.6));
    const hx = box.cx, hy = box.cy + 6 + ((!scene.playing && !scene.merged) ? Math.sin(scene.idle * 1.7) * 2 : 0);
    if (!scene.merged && box.availH >= 260) {
      // the long inspiral that brought them here
      sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1; sctx.globalAlpha = 0.45;
      sctx.setLineDash([3, 5]); sctx.lineDashOffset = -((scene.idle * 8) % 9);
      sctx.beginPath(); sctx.arc(hx, hy, sep + 24, 0, 7); sctx.stroke();
      sctx.setLineDash([]);
      sctx.restore();
      noteRect('orbitArt', hx - sep - 28, hy - sep - 28, hx + sep + 28, hy + sep + 28);
    }
    if (sep > 2) {
      sctx.save(); sctx.fillStyle = palette.ink;
      sctx.beginPath(); sctx.arc(hx - sep, hy, 11 * pr, 0, 7); sctx.fill();
      sctx.beginPath(); sctx.arc(hx + sep, hy, 13 * pr, 0, 7); sctx.fill();
      sctx.restore();
      sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.1;
      inkCircle(sctx, hx - sep, hy, 11 * pr, 310, 0.3);
      inkCircle(sctx, hx + sep, hy, 13 * pr, 311, 0.3);
      sctx.restore();
    } else {
      sctx.save(); sctx.fillStyle = palette.ink;
      sctx.beginPath(); sctx.arc(hx, hy, 16 * pr, 0, 7); sctx.fill();
      sctx.restore();
      sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.1;
      inkCircle(sctx, hx, hy, 16 * pr, 312, 0.3);
      sctx.restore();
    }
    // rings need a real band between message and caption (4px clearance both
    // sides); on an extreme sliver they yield - the merged hole + msg carry it
    const bandMax = box.k < 1 ? (box.availH - 48) / 2 : box.availH / 2 - 20;
    const maxR = Math.min(110 * spread, box.availH * 0.42, bandMax);
    if (scene.prog > 0.6 && maxR >= 20) {
      const rp = (scene.prog - 0.6) / 0.4;
      for (let k = 0; k < 3; k++) {
        const r = rp * maxR - k * (maxR / 5);
        if (r <= 0) continue;
        sctx.save(); sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.3;
        sctx.beginPath(); sctx.arc(hx, hy, r, 0, 7); sctx.stroke();
        sctx.restore();
      }
      noteRect('rippleArt', hx - maxR - 2, hy - maxR - 2, hx + maxR + 2, hy + maxR + 2);
    }
    if (scene.merged) {
      msg = 'Space itself rings - at light speed.';
    } else {
      msg = 'Closer, faster... then one crash.';
    }
    caption = 'drawn slow - 1.3 billion years on the way';
  } else if (st.scene === 'stretch') {
    const breathe = Math.sin(scene.prog * Math.PI * 2);
    const sxx = 1 + 0.28 * breathe * scene.prog;
    const syy = 1 - 0.28 * breathe * scene.prog;
    const gs = Math.max(1, Math.min(box.v * 0.62, (SW - 100) / (6 * 30 * 1.3), box.desk ? 3.0 : 2.4)); // desk: the SW cap governs, the grid claims its room
    const gx = 30 * gs, gy = 17 * gs;
    const rows = box.availH < 200 ? 1 : (box.availH >= 380 ? 3 : 2); // short stages: compress the grid so the label lane stays clear
    sctx.save(); sctx.fillStyle = palette.ink;
    for (let i = -3; i <= 3; i++) {
      for (let j = -rows; j <= rows; j++) {
        sctx.beginPath();
        sctx.arc(box.cx + i * gx * sxx, box.cy + j * gy * syy, 2.2, 0, 7);
        sctx.fill();
      }
    }
    sctx.restore();
    // corner crosses: this is a patch of space, not dots on a page
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.2; sctx.globalAlpha = 0.65;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const cxx = box.cx + sx * 3 * gx * 1.15, cyy = box.cy + sy * rows * gy * 1.15;
      inkLine(sctx, cxx - 5, cyy, cxx + 5, cyy, 400 + sx * 3 + sy, 0.2);
      inkLine(sctx, cxx, cyy - 5, cxx, cyy + 5, 410 + sx * 3 + sy, 0.2);
    }
    sctx.restore();
    if (!scene.playing && !scene.passed) {
      sctx.save(); sctx.globalAlpha = 0.55 + 0.35 * Math.sin(scene.idle * 2.4); sctx.fillStyle = palette.coral;
      sctx.beginPath(); sctx.arc(box.cx, box.cy, 3.2, 0, 7); sctx.fill();
      sctx.restore();
    }
    noteRect('gridArt', box.cx - 3 * gx * 1.3 - 4, box.cy - rows * gy * 1.3 - 4, box.cx + 3 * gx * 1.3 + 4, box.cy + rows * gy * 1.3 + 4);
    if (scene.prog > 0.15 && scene.prog < 0.65) {
      // stretch arrows: out sideways, in up-down
      sctx.save(); sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.6;
      const ay = box.cy - rows * gy * syy - 14;
      inkLine(sctx, box.cx - 30, ay, box.cx - 8, ay, 320, 0.3);
      inkLine(sctx, box.cx + 30, ay, box.cx + 8, ay, 321, 0.3);
      sctx.restore();
    }
    if (scene.passed) {
      if (SH >= 120) chipText('pullLab', 'one way pulls - the other squeezes', 28, box.cy + rows * gy * 1.3 + 20, 14, palette.coralInk, true);
      msg = 'One way grows, the other shrinks.';
    } else {
      msg = 'A grid of dots sits in space. Pass a ripple.';
    }
    caption = 'real stretch: 1/1000 of a proton (drawn bigger)';
  } else if (st.scene === 'ruler') {
    /* gate 4 re-plan (Nov 26, r9 HOLD item 3): a REAL ruler drawing, not two
       thin lines - thicker strokes, a ticked strip with numbered kilometres,
       taller end caps, lanes spread with the room, and an idle light pulse so
       the card is alive before the verb. */
    const lane = Math.min(Math.max(8, box.availH * (box.desk ? 0.34 : 0.28)), box.desk ? 180 : 104); // desk: lanes spread with the taller plate
    const ay = box.cy + (box.k < 1 ? 16 : lane);
    const stretch = scene.prog * 16;
    // the arm, with end caps
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 2.2;
    inkLine(sctx, 40, ay, SW - 40 + stretch, ay, 330, 0.6);
    inkLine(sctx, 40, ay - 9, 40, ay + 9, 336, 0.3);
    inkLine(sctx, SW - 40 + stretch, ay - 9, SW - 40 + stretch, ay + 9, 337, 0.3);
    sctx.restore();
    // the light source
    const srcA = (!scene.playing && !scene.tested) ? 0.5 + 0.4 * Math.sin(scene.idle * 3) : 1;
    sctx.save(); sctx.globalAlpha = srcA; sctx.fillStyle = palette.coral;
    sctx.beginPath(); sctx.arc(30, ay, 5.5, 0, 7); sctx.fill();
    sctx.restore();
    noteRect('armArt', 22, ay - 12, SW - 36 + stretch, ay + 12);
    // metal ruler above: it stretches exactly with the arm
    // never into the question line's lane (it wraps to 2 lines under ~500px)
    const ry = Math.max(box.cy - (box.k < 1 ? 8 : lane + 10), box.msgBottom + 20);
    sctx.save(); sctx.strokeStyle = palette.sky; sctx.lineWidth = 2.2;
    inkLine(sctx, 40, ry, SW - 40 + stretch, ry, 331, 0.6);
    const tickStep = 20 * (1 + scene.prog * 0.06);
    let km = 0;
    for (let x = 48; x < SW - 44 + stretch; x += tickStep, km++) {
      inkLine(sctx, x, ry, x, ry - 10, 332, 0.3);
    }
    sctx.restore();
    /* the lesson drawn literally: faint connectors from every second ruler tick
       down to the arm - the ruler's marks stretch WITH the arm, so they never
       notice. Numbered kilometres on wide cards (13px floor). */
    /* the lesson drawn literally, only with real room (unscaled frame, tall
       lanes): faint connectors from every second ruler tick down to the arm -
       the ruler's marks stretch WITH the arm, so they never notice - and
       numbered kilometres under the ruler. In the compact scaled frame these
       would crowd the arm, so the ruler falls back to strip + ticks. */
    const kmY = ry + 20; // numbers sit UNDER the ruler strip, clear of rulerArt's mark (rulerLab owns the row above when tested)
    if (box.k === 1 && ay - ry >= 56 && SW >= 300) {
      sctx.save(); sctx.strokeStyle = palette.sky; sctx.lineWidth = 1; sctx.globalAlpha = 0.28;
      sctx.setLineDash([2, 6]);
      for (let x = 48; x < SW - 44 + stretch; x += tickStep * 2) {
        inkLine(sctx, x, kmY + 14, x, ay - 10, 620 + x, 0.2);
      }
      sctx.setLineDash([]);
      sctx.restore();
      let kn = 0;
      for (let x = 48; x < SW - 44 + stretch; x += tickStep * 2, kn++) {
        chipText('km' + kn, String(kn), x - 5, kmY, 13, palette.skyInk || palette.ink);
      }
    }
    noteRect('rulerArt', 36, ry - 14, SW - 36 + stretch, ry + 4);
    // idle pulse walking the arm even pre-test: the card is alive
    const idlePx = 40 + ((scene.idle * 46) % Math.max(60, SW - 80));
    if (scene.prog === 0 && !scene.tested && box.k === 1) {
      sctx.save(); sctx.fillStyle = palette.coral; sctx.globalAlpha = 0.85;
      sctx.beginPath(); sctx.arc(idlePx, ay, 4, 0, 7); sctx.fill();
      sctx.restore();
    }
    // light pulse walking the arm: arrives late when stretched
    if (scene.prog > 0) {
      const px = 40 + (SW - 80 + stretch) * Math.min(1, scene.prog * 1.15);
      sctx.save(); sctx.fillStyle = palette.coral;
      sctx.beginPath(); sctx.arc(px, ay, 4.5, 0, 7); sctx.fill();
      sctx.restore();
    }
    if (scene.tested && box.availH >= 260) {
      sctx.save(); const rl = fitLines('metal ruler: stretched too - sees nothing', 14, SW - 8 - 28 - 6).length; sctx.restore();
      chipText('rulerLab', 'metal ruler: stretched too - sees nothing', 28, ry - 26 - (rl - 1) * 17, 13, palette.ink); // wrapped lines grow UP, never onto the ruler
      chipText('lightLab', 'light: arrives late - that is the signal', 28, ay + 30, 14, palette.coralInk, true);
      msg = 'The ruler lies. The light tells.';
    } else {
      msg = 'One metal ruler, one beam of light. Test both.';
    }
    caption = zoneState(STEPS[journey.step]).active === 'done' ? 'the metal ruler stretches too - the light does not' : '';
  } else if (st.scene === 'arms') {
    const vx = 64, vy = box.cy - Math.max(16, box.availH * 0.16);      // the corner
    const hx = SW - 40 + scene.prog * 10; // horizontal end (grows)
    const dy = box.cy + (box.k < 1 ? Math.min(52, Math.max(28, (box.availH - 40) / 2)) : Math.min(box.desk ? 300 : 220, Math.max(52, box.availH * 0.42))) - scene.prog * 8; // vertical end (shrinks; capped on short stages)
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.6;
    inkLine(sctx, vx, vy, hx, vy, 340, 0.5);
    inkLine(sctx, vx, vy, vx, dy, 341, 0.5);
    sctx.restore();
    // ticks along the arms: the kilometres
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1; sctx.globalAlpha = 0.55;
    for (let tx = vx + 40; tx < hx - 20; tx += 40) inkLine(sctx, tx, vy, tx, vy - 6, 420 + tx, 0.2);
    for (let ty = vy + 30; ty < dy - 12; ty += 30) inkLine(sctx, vx, ty, vx - 6, ty, 460 + ty, 0.2);
    sctx.restore();
    if (scene.listened) noteRect('armsFull', vx - 8, vy - 8, hx, dy);
    else {
      noteRect('armH', vx + 12, vy - 8, hx, vy + 4);
      noteRect('armV', vx - 8, vy + 12, vx + 4, dy);
    }
    if (!scene.listened && box.availH >= 260) {
      // the incoming ripple, arriving from far above-left
      sctx.save(); sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.2; sctx.globalAlpha = 0.5;
      sctx.setLineDash([4, 6]); sctx.lineDashOffset = -((scene.idle * 10) % 10);
      for (const rr of [10, 17, 24]) {
        sctx.beginPath(); sctx.arc(vx - 26, vy - 26, rr, 0.3, 1.35); sctx.stroke();
      }
      sctx.setLineDash([]);
      sctx.restore();
      noteRect('inArt', vx - 52, vy - 52, vx - 2, vy - 10);
      const spA = 0.55 + 0.35 * Math.sin(scene.idle * 2.6);
      sctx.save(); sctx.globalAlpha = spA; sctx.fillStyle = palette.coral;
      sctx.beginPath(); sctx.arc(vx, vy, 4, 0, 7); sctx.fill();
      sctx.restore();
    }
    // mirrors
    sctx.save(); sctx.fillStyle = palette.ink;
    sctx.fillRect(hx - 3, vy - 9, 6, 18);
    sctx.fillRect(vx - 9, dy - 3, 18, 6);
    sctx.fillRect(vx - 4, vy - 4, 8, 8);
    sctx.restore();
    // the light: out and back on each arm
    if (scene.prog > 0) {
      const leg = (scene.prog * 2) % 1;
      const horiz = scene.prog * 2 < 1;
      const t = leg < 0.5 ? leg * 2 : 2 - leg * 2;
      const px = horiz ? vx + (hx - vx) * t : vx;
      const py = horiz ? vy : vy + (dy - vy) * t;
      sctx.save(); sctx.fillStyle = palette.coral;
      sctx.beginPath(); sctx.arc(px, py, 4, 0, 7); sctx.fill();
      sctx.restore();
    }
    if (scene.listened) {
      // fringes: meeting arcs at the corner, shifted out of step
      for (let k = 0; k < 3; k++) {
        sctx.save(); sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.2;
        sctx.beginPath(); sctx.arc(vx + 10 + k * 7, vy + 12, 5 + k * 6, 0, 1.4); sctx.stroke();
        sctx.restore();
      }
      // fringes fold into armsFull (marked above)
      if (box.availH >= 260) {
        rightText('lateLab', 'long arm: light home late', vy - 40, 13, palette.coralInk);
        rightText('earlyLab', 'short arm: light home early', vy - 20, 13, palette.ink);
      }
      msg = 'Out of step: the meeting pattern wobbles.';
    } else {
      msg = 'One laser, split two ways. Listen.';
    }
    caption = 'real: 300 trips per arm (drawn as one)';
  } else if (st.scene === 'tiny') {
    const ay = box.cy - Math.max(14, box.availH * 0.12);
    // the 4 km arm
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.5;
    inkLine(sctx, 28, ay, SW - 28, ay, 350, 0.6);
    sctx.save(); sctx.globalAlpha = 0.6;
    for (const tx of [SW * 0.25, SW * 0.5, SW * 0.75]) inkLine(sctx, tx, ay + 1, tx, ay + 8, 470 + tx, 0.2);
    sctx.restore(); sctx.restore();
    if (!scene.playing && !scene.zoomed) {
      sctx.save(); sctx.globalAlpha = 0.5 + 0.4 * Math.sin(scene.idle * 3); sctx.fillStyle = palette.coral;
      sctx.beginPath(); sctx.arc(28, ay, 4, 0, 7); sctx.fill();
      sctx.restore();
    }
    noteRect('armArt', 24, ay - 3, SW - 24, ay + 10);
    // bounce zigzag above the arm (tall stages only: unreadable on a fit-scaled sliver)
    if (scene.prog > 0 && box.k === 1) {
      const hops = 12;
      sctx.save(); sctx.strokeStyle = palette.sky; sctx.lineWidth = 1.2;
      for (let k = 0; k < hops; k++) {
        const x0 = 28 + ((SW - 56) * k) / hops;
        const x1 = 28 + ((SW - 56) * (k + 1)) / hops;
        inkLine(sctx, x0, k % 2 ? ay - 18 : ay - 6, x1, k % 2 ? ay - 6 : ay - 18, 351 + k, 0.3);
      }
      sctx.restore();
      noteRect('pathArt', 24, ay - 22, SW - 24, ay - 5);
    }
    let ly = ay + 26;
    if (box.k === 1) ly += chipText('armLab', 'arms: 4 km', 28, ly, 13, palette.ink);
    if (scene.zoomed) {
      if (box.k === 1) ly += chipText('pathLab', '300 bounces: 1,200 km of light', 28, ly, 13, palette.ink);
      chipText('stretchLab', 'the stretch: 1/1,000 of a proton', 28, box.k === 1 ? ly : box.cy + 16, 13, palette.coralInk);
      msg = 'So small - yet the L can count it.';
    } else {
      msg = 'Big arms, busy light. Zoom to real.';
    }
    caption = 'drawn much bigger than real';
  } else if (st.scene === 'drum') {
    /* r14 wow lift (approach A): the beat is FELT. The membrane dips on a
       spring, the boom crosses the gap as a pressure pulse that stirs dust
       motes on its way, and the window shutters rattle when it arrives -
       then keep a faint tremble: the rattle remains. */
    /* r15 portrait re-plan (gate 4 r14 HOLD: small drum and window floating
       mid-card with ~150px empty above and below). In portrait the scene
       grows from the card height (dScale cap 3.0), the window runs taller,
       and the composition goes gently diagonal: drum high, window low, the
       pulse travelling downhill through a taller mote corridor. */
    const portrait = !!box.portrait;
    const dScale = Math.max(1.15, Math.min(box.v * 0.85, portrait ? 3.0 : (box.desk ? 3.0 : 2.2))); // r14: the drum + window were thumbnail-sized at band/desktop; r15: 1.15 floor so 568x320 doesn't shrink it back; desk: the tall plate gets the portrait scale
    const dr = 16 * dScale;
    const ww = 16 * dScale, wh = 20 * dScale;
    const whp = wh * (portrait ? 1.25 : 1);
    const dx = Math.max(dr + 18, SW * 0.16);
    const dyy = portrait
      ? Math.max(box.msgBottom + 24 + dr, box.cy - box.availH * 0.16)
      : box.cy - 6; // r15: never crowd the title lane
    const t = scene.idle;
    const wx = Math.min(SW - ww - 10 * dScale - 8, SW * 0.84);
    const wy2 = portrait
      ? Math.min(box.capTop - whp - 14 * dScale - 44, box.cy + box.availH * 0.14)
      : box.cy - 10; // r15: shadow stops above the caption lane AND a 44px text lane stays free for winLab
    // membrane dip: pushed in on the beat, spring rebound with one overshoot
    let dip = 0;
    if (scene.prog > 0 && scene.prog < 0.12) dip = Math.sin((scene.prog / 0.12) * Math.PI / 2);
    else if (scene.prog >= 0.12) dip = Math.cos((scene.prog - 0.12) * 20) * Math.exp(-(scene.prog - 0.12) * 6);
    const memY = dyy - dr * 0.5, memRx = dr, memRy = dr * 0.36;
    // soft ground shadows
    sctx.save(); sctx.globalAlpha = 0.12; sctx.fillStyle = palette.ink;
    sctx.beginPath(); sctx.ellipse(dx, dyy + 26 * dScale, dr + 6, 3 * dScale, 0, 0, 7); sctx.fill();
    sctx.beginPath(); sctx.ellipse(wx, wy2 + whp + 14 * dScale, ww + 8, 3 * dScale, 0, 0, 7); sctx.fill();
    sctx.restore();
    // drum body: side lines + a front bottom arc
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
    inkLine(sctx, dx - memRx, memY, dx - memRx, dyy + 20 * dScale, 360, 0.4);
    inkLine(sctx, dx + memRx, memY, dx + memRx, dyy + 20 * dScale, 361, 0.4);
    sctx.beginPath(); sctx.ellipse(dx, dyy + 20 * dScale, memRx, memRy, 0, 0, Math.PI); sctx.stroke();
    sctx.restore();
    // membrane: a filled skin that deforms with the beat
    sctx.save();
    sctx.beginPath();
    sctx.ellipse(dx, memY, memRx, memRy, 0, Math.PI, 2 * Math.PI); // back rim
    sctx.quadraticCurveTo(dx, memY + memRy + dip * dr * 0.9, dx - memRx, memY); // front skin dips
    sctx.closePath();
    sctx.fillStyle = palette.paper; sctx.fill();
    sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4; sctx.stroke();
    sctx.restore();
    if (!scene.playing && !scene.beaten) { // the affordance: a soft breathing ring
      const skA = 0.35 + 0.3 * Math.sin(t * 2.2);
      sctx.save(); sctx.globalAlpha = skA; sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.3;
      sctx.beginPath(); sctx.ellipse(dx, memY, memRx + 5, memRy + 4, 0, 0, 7); sctx.stroke();
      sctx.restore();
    }
    // dust motes in the corridor (seeded, drifting; the pulse stirs them)
    const fxp = Math.min(1, Math.max(0, (scene.prog - 0.08) / 0.74));
    const fx = dx + dr + fxp * (wx - ww - dx - dr);
    const fy = (dyy + 2) + (wy2 - dyy - 2) * fxp; // r15: the pulse follows the diagonal
    for (let i = 0; i < 16; i++) {
      const mx0 = dx + dr + 12 + hash(i * 7 + 3) * Math.max(20, wx - ww - dx - dr - 26);
      const mAlong = (mx0 - dx - dr) / Math.max(1, wx - ww - dx - dr);
      const my0 = dyy + (wy2 - dyy) * mAlong - (10 + 6 * dScale) + hash(i * 13 + 5) * (26 + 10 * dScale);
      const g = scene.prog > 0.08 ? Math.exp(-((mx0 - fx) * (mx0 - fx)) / (2 * 11 * 11)) : 0;
      const mx = mx0 + g * 7 + (g < 0.05 ? Math.sin(t * 0.7 + i * 1.9) * 1.2 : 0);
      const my = my0 + Math.sin(t * 0.9 + i * 1.7) * 1.4 - g * 3;
      sctx.save();
      sctx.globalAlpha = 0.28 + g * 0.55;
      sctx.fillStyle = g > 0.45 ? palette.coral : palette.ink;
      sctx.beginPath(); sctx.arc(mx, my, 1.2 + g * 1.1, 0, 7); sctx.fill();
      sctx.restore();
    }
    // the boom: a bright pressure front with two fading trails
    if (scene.prog > 0.08 && fxp < 1) {
      sctx.save();
      sctx.globalAlpha = 0.5 * (1 - fxp * 0.35); sctx.fillStyle = palette.coral;
      sctx.beginPath(); sctx.ellipse(fx, fy, 4 + 3 * fxp, 16 * dScale * 0.8, 0, 0, 7); sctx.fill();
      sctx.restore();
      for (let k = 1; k <= 2; k++) {
        sctx.save();
        sctx.globalAlpha = 0.3 / k; sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.2;
        sctx.beginPath(); sctx.arc(fx - k * 13 * dScale, fy, (7 + k * 4) * dScale * 0.8, -0.9, 0.9); sctx.stroke();
        sctx.restore();
      }
    }
    // the window: frame, cross, shutters - it rattles when the boom arrives
    const arr = Math.max(0, (scene.prog - 0.82) / 0.18);
    const shake = scene.beaten ? Math.sin(t * 6) * 0.7
      : (arr > 0 ? Math.sin(scene.prog * 46) * 3 * Math.exp(-arr * 2.2) : 0);
    const glowA = scene.beaten ? 0.22 + 0.08 * Math.sin(t * 2)
      : (arr > 0 ? Math.exp(-arr * 2.5) * 0.7 : 0);
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.2; // shutters
    sctx.strokeRect(wx - ww - 7 * dScale + shake, wy2 - whp * 0.8, 5 * dScale, whp * 1.6);
    sctx.strokeRect(wx + ww + 2 * dScale + shake, wy2 - whp * 0.8, 5 * dScale, whp * 1.6);
    sctx.restore();
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.5;
    sctx.strokeRect(wx - ww + shake, wy2 - whp, ww * 2, whp * 2);
    inkLine(sctx, wx + shake, wy2 - whp, wx + shake, wy2 + whp, 361, 0.3);
    if (portrait) { // r15: taller window gets an extra mullion row
      inkLine(sctx, wx - ww + shake, wy2 - whp / 3, wx + ww + shake, wy2 - whp / 3, 363, 0.3);
      inkLine(sctx, wx - ww + shake, wy2 + whp / 3, wx + ww + shake, wy2 + whp / 3, 364, 0.3);
    } else {
      inkLine(sctx, wx - ww + shake, wy2, wx + ww + shake, wy2, 362, 0.3);
    }
    sctx.restore();
    if (glowA > 0.02) { // the news arrives warm, then fades
      sctx.save(); sctx.globalAlpha = glowA; sctx.strokeStyle = palette.coral; sctx.lineWidth = 2.2;
      sctx.strokeRect(wx - ww + shake - 1.5, wy2 - whp - 1.5, ww * 2 + 3, whp * 2 + 3);
      sctx.restore();
    }
    // marks: one spread once the beat is going; separate zones before it
    if (scene.prog > 0 || scene.beaten) {
      noteRect('drumScene', dx - dr - 6, dyy - dr - 10, wx + ww + 10 * dScale + 4, Math.max(dyy + 30 * dScale, wy2 + whp + 14 * dScale + 6) + 4);
    } else {
      noteRect('drumArt', dx - dr - 6, dyy - dr - 10, dx + dr + 6, dyy + 30 * dScale);
      noteRect('motesArt', dx + dr + 8, Math.min(dyy, wy2) - 12 - 6 * dScale, wx - ww - 12 * dScale, Math.max(dyy, wy2) + 14 + 8 * dScale);
      noteRect('windowArt', wx - ww - 10 * dScale - 4, wy2 - whp - 4, wx + ww + 10 * dScale + 4, wy2 + whp + 4);
    }
    if (scene.beaten) {
      if (box.k === 1) chipText('winLab', 'the window keeps the news', box.cx - 80, portrait ? Math.min(box.capTop - 9, Math.max(dyy + 30 * dScale, wy2 + whp + 14 * dScale + 6) + 25) : box.cy + 52 * dScale, 13, palette.coralInk, portrait);
      msg = 'The boom is gone. The rattle remains.';
    } else {
      msg = 'A far drum you cannot see. Beat it.';
    }
    caption = 'the real drum sits 1.3 billion years off';
  }

  if (artTf) { sctx.restore(); artTf = null; }
  /* the reveal is earned (audit Nov 30): no headline on the canvas before the
     answer - the button is the verb, the h1 is the name, and the stamp lands
     only after the learner commits */
  if (msg && !box.inBand && zoneState(STEPS[journey.step]).active === 'done' && !(SW < 340 && msg === 'The boom is gone. The rattle remains.')) fitCaption('message', msg, 16, 26, 15); /* v5: narrow finale - the drum art owns the top; h1 and caption carry the line */
  { // caption keeps its last line on the tuned spot; a wrapped second line grows UP into the art zone (re-laid out to make room)
    sctx.save(); const capLines = fitLines(caption, 13, SW - 24).length; sctx.restore();
    /* dock-aware canvas-bottom anchor: the caption's last line rests just
       above the dock (or the canvas floor when the sheet covers the dock);
       wrapped lines grow UP into the art zone (re-laid out to make room) */
    if (SH >= 120) fitCaption('caption', caption, 16, SH - box.dockH - 20 - (capLines - 1) * 17, 13); /* v5: a stage under 120px tall (320x568 finale peek) is art only - the caption crossed the icons */
  }
  markActed();
}

function drawCover(box) {
  const { cx } = box;
  // ambient attract loop: the crash above, the L-shaped ear below, light
  // walking both arms out of step - the whole lesson on the cover.
  // reduced motion / first paint: a composed still.
  const t = reducedMotion ? 4.4 : (scene ? scene.t : 0);
  const compact = !!box.inBand;
  /* v2.0: the cover is composed for the plate it is given. Two lanes anchored
     to the plate's own height (the crash in the upper third, the ear in the
     lower third), the ear scaled to the plate's width, and a field of space
     dots as the ground the ripple travels through. A tall phone plate is then a
     drawing that fills its frame, not two marks with air between them. */
  const H = Math.max(120, SH);
  const y1 = Math.round(H * (compact ? 0.30 : 0.23));
  const y2 = Math.round(H * (compact ? 0.64 : 0.72));
  const ringMax = Math.max(44, Math.min(compact ? 54 : Math.round(H * 0.19), 108));
  const w = Math.min(SW * (compact ? 0.66 : 0.74), 430);
  const armDrop = Math.min(Math.round(H * 0.17), 132, H - y2 - 24);
  const tri = (u) => { const f = u % 2; return f < 1 ? f : 2 - f; };
  /* the title sits under the plate on a phone, so the teaser chip would be a
     second headline over the same drawing. It yields there (one headline per
     screen); desktop keeps it - the title is across the page. */
  if (SW >= 500) chipText('coverTeaser', 'Space rang once. We built an ear.', 16, 40, 13, palette.ink);

  /* the ground: space as a field of dots, bent outward by the ripple leaving
     the crash. Quiet ink, no line - it gives the plate a fabric to ripple. */
  sctx.save();
  sctx.fillStyle = palette.ink;
  const stepX = 21, stepY = 19, amp = Math.min(9, 4 + H * 0.011);
  for (let gy = 58; gy < H - 26; gy += stepY) {
    for (let gx = 26; gx < SW - 22; gx += stepX) {
      const dx = gx - cx, dy = gy - y1;
      const dist = Math.hypot(dx, dy) || 1;
      const off = Math.sin(dist / 33 - t * 1.1) * amp * Math.min(1, 130 / dist);
      const px = gx + (dx / dist) * off, py = gy + (dy / dist) * off;
      sctx.globalAlpha = 0.065;
      sctx.beginPath(); sctx.arc(px, py, 1.15, 0, 7); sctx.fill();
    }
  }
  sctx.restore();

  /* the ripple itself: wavefronts leaving the crash and crossing the band the
     two lanes used to leave empty. Quiet coral, behind the ear. */
  const travel = y2 - y1;
  for (let i = 0; i < 4; i++) {
    const rr = ringMax * 1.15 + (i + 1) * (travel * 0.16) + ((t * 10) % (travel * 0.16));
    if (rr > travel + 30) continue;
    sctx.save();
    sctx.globalAlpha = 0.13 - i * 0.02;
    sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.2;
    sctx.beginPath(); sctx.arc(cx, y1, rr, Math.PI * 0.18, Math.PI * 0.82); sctx.stroke();
    sctx.restore();
  }

  // the crash: two black holes spiralling in, rings racing out
  const sep = 24 + 8 * Math.cos(t * 0.5);
  const bob = Math.sin(t * 0.9) * 4;
  for (let k = 0; k < 3; k++) {
    const ph = (t * 0.45 + k / 3) % 1;
    sctx.save(); sctx.globalAlpha = (1 - ph) * 0.5;
    sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.3;
    sctx.beginPath(); sctx.arc(cx, y1, 24 + ph * (ringMax - 24), 0, 7); sctx.stroke();
    sctx.restore();
  }
  sctx.save(); sctx.fillStyle = palette.ink;
  sctx.beginPath(); sctx.arc(cx - sep, y1 + bob, 11, 0, 7); sctx.fill();
  sctx.beginPath(); sctx.arc(cx + sep, y1 - bob, 13, 0, 7); sctx.fill();
  sctx.restore();
  sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.1;
  inkCircle(sctx, cx - sep, y1 + bob, 11, 310, 0.3);
  inkCircle(sctx, cx + sep, y1 - bob, 13, 311, 0.3);
  sctx.restore();
  noteRect('coverCrash', cx - ringMax - 2, y1 - ringMax - 2, cx + ringMax + 2, y1 + ringMax + 2);

  // the ear: an L of light, one beam home late - out of step, always
  const vx = cx - w / 2, vy = y2;
  const hx = cx + w / 2, dy = y2 + armDrop;
  // the news racing from the crash down to the ear
  sctx.save(); sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.3; sctx.globalAlpha = 0.55;
  sctx.setLineDash([3, 6]); sctx.lineDashOffset = -((t * 22) % 9);
  if (y1 + ringMax + 14 < vy - 34) {
    inkLine(sctx, cx, y1 + ringMax + 8, vx + 14, vy - 34, 720, 0.4);
    noteRect('coverBeam', Math.min(cx, vx + 14) - 3, y1 + ringMax + 6, Math.max(cx, vx + 14) + 3, vy - 36);
  }
  sctx.setLineDash([]);
  sctx.restore();
  /* the label hangs below the horizontal arm, clear of the corner fringes */
  chipText('coverEarLab', 'the ear: an L of light', vx + 58, vy + 34, 13, palette.ink);
  sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.8;
  inkLine(sctx, vx, vy, hx, vy, 370, 0.5);
  inkLine(sctx, vx, vy, vx, dy, 371, 0.5);
  sctx.restore();
  sctx.save(); sctx.fillStyle = palette.ink;
  sctx.fillRect(hx - 3, vy - 9, 6, 18);
  sctx.fillRect(vx - 9, dy - 3, 18, 6);
  sctx.fillRect(vx - 4, vy - 4, 8, 8);
  sctx.restore();
  const px = vx + tri(t / 1.4) * (hx - vx);
  const py = vy + tri((t + 0.45) / 1.4) * (dy - vy);
  sctx.save(); sctx.fillStyle = palette.coral;
  sctx.beginPath(); sctx.arc(px, vy, 4.5, 0, 7); sctx.fill();
  sctx.beginPath(); sctx.arc(vx, py, 4.5, 0, 7); sctx.fill();
  sctx.restore();
  // meeting fringes at the corner: the wobble is the signal
  for (let k = 0; k < 3; k++) {
    sctx.save(); sctx.globalAlpha = 0.35 + 0.3 * Math.sin(t * 3 - k * 0.7);
    sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.3;
    sctx.beginPath(); sctx.arc(vx + 11 + k * 8, vy + 11, 5 + k * 6, 0, 1.4); sctx.stroke();
    sctx.restore();
  }
  noteRect('coverEar', vx - 10, vy - 10, hx + 8, dy + 8);
  /* phone redesign (Nov 21): no bottom caption - the title under the plate says
     it, and one caption per card keeps attention on the crash and the ear. */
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
  if (st.scene !== 'cover') {
    const DUR = { pond: 2.4, ripple: 3.0, stretch: 2.8, ruler: 2.4, arms: 3.0, tiny: 2.0, drum: 2.6 }[st.scene] || 1;
    scene.prog = Math.min(1, scene.t / DUR);
    if (scene.prog >= 1) {
      scene.playing = false;
      if (st.scene === 'pond') scene.splashed = true;
      else if (st.scene === 'ripple') scene.merged = true;
      else if (st.scene === 'stretch') scene.passed = true;
      else if (st.scene === 'ruler') scene.tested = true;
      else if (st.scene === 'arms') scene.listened = true;
      else if (st.scene === 'tiny') scene.zoomed = true;
      else if (st.scene === 'drum') scene.beaten = true;
    }
  }
  draw();
  markActed();
  if (loopActive()) rafId = requestAnimationFrame(tickFrame);
  else ensureIdle();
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
  if (st.scene === 'pond') scene.splashed = true;
  else if (st.scene === 'ripple') scene.merged = true;
  else if (st.scene === 'stretch') scene.passed = true;
  else if (st.scene === 'ruler') scene.tested = true;
  else if (st.scene === 'arms') scene.listened = true;
  else if (st.scene === 'tiny') scene.zoomed = true;
  else if (st.scene === 'drum') scene.beaten = true;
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
  /* r17: the review zone keeps the dock live - its chip is the replay */
  const locked = zone.active !== 'scene' && zone.active !== 'review';
  dock.classList.toggle('locked', locked);
  if (locked && zone.active === 'question') {
    /* Dec 5 gates (HPO r8.2 3W/4C, applied fleet-wide): no instruction text -
       the visible cards are the affordance; no 'Answer ... to go on' label. */
    // hide-not-disable (Nov 26 rollout): locked actions leave via visibility so the
    // dock keeps its height (the slot feeds scene geometry; display:none re-scales
    // art). No disabled controls anywhere (SCL r6 port).
    [...dock.querySelectorAll('button')].forEach((b) => { b.classList.add('gone'); b.tabIndex = -1; });
  }
}
/* approach C (his Nov 25 one-adaptive-primary pilot): the scene verb IS the
   bar's primary button. The dock keeps its element and an invisible slot (dock
   height feeds scene geometry) but renders no visible button ever. */
const SCENE_ACTIONS = {
  pond: ['Drop the stones', 'Drop them again', 'splashed'],
  ripple: ['Crash the pair', 'Crash them again', 'merged'],
  stretch: ['Pass the ripple', 'Pass it again', 'passed'],
  ruler: ['Test both rulers', 'Test them again', 'tested'],
  arms: ['Listen for ripples', 'Listen again', 'listened'],
  tiny: ['Zoom to real size', 'Zoom again', 'zoomed'],
  drum: ['Beat the drum', 'Beat it again', 'beaten'],
};
function sceneAction() {
  const st = STEPS[journey.step];
  return scene && st ? SCENE_ACTIONS[st.scene] || null : null;
}
function fireSceneAction() {
  const b = sceneAction();
  if (!b || !scene) return;
  scene[b[2]] = false;
  scene.t = 0; scene.prog = 0; startLoop();
  buildDock(); draw(); markActed();
}
function buildDock() {
  const dock = $('scene-dock');
  dock.innerHTML = '';
  if (!scene) return;
  const buttons = sceneAction();
  if (buttons) {
    /* r17: in the review zone the verb returns to the dock as the REPLAY
       (its done label was written for exactly this: 'Drop them again') -
       one tap re-runs the illustration while Next stays in the bar. */
    const review = zoneState(STEPS[journey.step]).active === 'review';
    /* r18 (gate 3 HOLD Nov 26): in review the chip label is ALWAYS the replay
       label - the flag flips false while the replay runs (and the completion
       frame may not re-render), which briefly showed the opening verb under a
       Next bar. Pin the review label regardless of the pressed state. */
    const ghost = dockButton(review ? buttons[1] : (scene[buttons[2]] ? buttons[1] : buttons[0]), () => fireSceneAction(), { pressed: !review && scene[buttons[2]] });
    if (!review) {
      ghost.classList.add('gone'); // the verb lives in the bar; the slot stays for geometry
      ghost.tabIndex = -1;
    }
    dock.appendChild(ghost);
  }
  finishDock(dock);
}

/* ---------- journey rendering ---------- */
const answerEls = [];
let lastPrimaryKey = '';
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
  /* v2.0: the phone layout guarantees the fit (one read block, no inner scroll),
     so the fold machinery - written for the scrolling port - owns nothing here.
     It was hiding the title and shrinking the sheet once a run had been through
     a few steps. */
  if (phoneView()) return;
  const sheet = $('sheet');
  if (!sheet || getComputedStyle(sheet).display === 'contents') return;
  if ($('workshop').classList.contains('settled')) return;
  const prev = sheet.scrollTop;
  const bar = $('journey-controls').getBoundingClientRect().top;
  /* cover (phone redesign Nov 21): the sheet is a flex column that centers title +
     opener in the whole band between the stage card and the bar - no fold to find,
     no void under the opener. */
  if ($('workshop').classList.contains('covering')) {
    sheet.style.setProperty('--sheetB', Math.max(24, Math.round(innerHeight - bar + 8)) + 'px');
    sheet.scrollTop = 0;
    return;
  }
  /* the sheet is display:contents on desktop and in the short-landscape band:
     there the port (guide-content) is owned by the zone-align rAF + noSliceTop,
     and this aligner's fold math reads the sheet's zero rect, fails every
     mandatory row check, and mis-clamps (Nov 26 find). It owns nothing there. */
  if (getComputedStyle(sheet).display === 'contents') return;
  /* scene zone (phone redesign Nov 21): the question sleeps until the action earns
     it, so the fold anchors on the last VISIBLE row - title, or copy, or nothing. */
  const visible = (el) => el && el.getBoundingClientRect().height > 0;
  const qEl = document.querySelector('#answers .question');
  const q = visible(qEl) ? qEl : null;
  const copyEl = $('step-copy');
  if (copyEl) copyEl.style.display = ''; // each step re-earns its copy; it yields again below if it cannot fit
  const anchor = q || [$('step-copy'), $('step-title')].filter(visible).pop() || null;
  if (!anchor) {
    // nothing to show pre-tap (short screens): the port owns the band, empty and calm
    sheet.style.setProperty('--sheetB', Math.max(24, Math.round(innerHeight - bar + 8)) + 'px');
    sheet.scrollTop = 0;
    return;
  }
  /* Gate ruling (SS r2.6 + Nov 20 livecheck): at rest the heading sits fully below
     the card, the anchor row is fully visible and clears the bar, and the fold falls
     in clear space - no text line crosses a scrollport edge.
     Model: rest at scroll 0 and end the scrollport in the clear space below the
     anchor row (--sheetB). Rows past the fold are clipped whole, never sliced. */
  const applyFold = (margin) => {
    sheet.scrollTop = 0;
    const portBottom = Math.min(bar - margin, anchor.getBoundingClientRect().bottom + 3);
    sheet.style.setProperty('--sheetB', Math.max(96, Math.round(innerHeight - portBottom)) + 'px');
  };
  /* 36px margin: the fold lands in clear space AND reserves the cue gutter
     below the port - the fade/chevron never rest on the anchor row (gate 4) */
  applyFold(36);
  // mandatory check: every visible row fully inside the port
  const okRow = (el) => { const b = el.getBoundingClientRect(); const p = sheet.getBoundingClientRect(); return b.top >= p.top - 1 && b.bottom <= p.bottom + 1; };
  let must = [...new Set([$('step-title'), $('step-copy'), anchor])].filter(visible);
  if (!must.every(okRow) && copyEl && visible(copyEl)) {
    // copy yields when it cannot fit (same trade as the short-band CSS yield):
    // heading + anchor fully visible is the minimum (gate r2.6).
    copyEl.style.display = 'none';
    applyFold(36);
    must = [...new Set([$('step-title'), anchor])].filter(visible);
  }
  if (!must.every(okRow)) applyFold(1); // tight-margin retry: fold one row higher
  if (!must.every(okRow)) {
    // content taller than the port at this viewport: last resort, end the port at
    // the bar itself and settle at the smallest scroll that keeps title + anchor whole
    sheet.style.setProperty('--sheetB', Math.max(96, Math.round(innerHeight - bar + 36)) + 'px');
    const E2 = sheet.getBoundingClientRect().top;
    const sMin = Math.max(0, Math.ceil(anchor.getBoundingClientRect().bottom - bar + 35));
    const sMax = Math.floor($('step-title').getBoundingClientRect().top - E2 + 1);
    if (sMin <= sMax) sheet.scrollTop = sMin; else sheet.scrollTop = Math.max(0, sMax);
  } else {
    sheet.scrollTop = 0;
  }
  if (Math.abs(sheet.scrollTop - prev) > 1) sheet.dispatchEvent(new Event('scroll'));
}
let lastZone = '';
let pendingZoneAlign = null; // latest zone-align closure; the port ResizeObserver re-runs it

/* no line rests sliced at a reading port's top edge, phone sheet or desktop
   guide-content (gate HOLD Nov 26). Yieldable context (title/copy) is pushed
   out whole when the scroll reaches, else it yields (re-earned on the next
   render); the question stem yields only when the full read is taller than the
   port (the settled chip + feedback carry the answer); a keep block (chip,
   teachback, feedback) rests its top at the edge + 8. */
/* landscape band fold (gate 4, Nov 26): the band's scroller (guide-content)
   has no sheet fold, so a row could rest SLICED at the port's bottom edge.
   Cap the port's max-height so the fold falls between rows - rows past the
   fold are clipped whole, and the cue (gutter below) says more is there.
   Runs idempotently from the settle/align passes; converges with the
   ResizeObserver-driven align (same value in, no box change out). */
function snapBandFold(port) {
  const band = matchMedia('(min-width: 421px) and (max-width: 900px) and (max-height: 460px)').matches;
  if (!band || !port || port.id !== 'guide-content') { if (port) port.style.maxHeight = ''; return; }
  /* signature-gated, no clearing: the cap depends only on the ROOM (guide
     cell minus the controls tail) and the row layout, both measurable with
     the cap in place. The old clear+measure+set toggled the box every pass
     against the ResizeObserver-driven align and the entry transform - the
     window question at 844x390 oscillated 253<->225 at 2Hz (chips
     unclickable), and a mid-transition pass once froze the 96px floor. */
  const g = $('guide');
  const gR = g.getBoundingClientRect();
  const pr = port.getBoundingClientRect();
  /* the tail is the journey-controls block (it CONTAINS the dots row): one
     in-flow bottom-pinned block, no overlays (gate 4 r12). */
  const jcEl = $('journey-controls');
  const tail = jcEl ? jcEl.getBoundingClientRect().height : 0;
  const roomFull = Math.max(96, Math.round(gR.bottom - pr.top - tail - 6)); // 6: band margins (styles.css, keep in step)
  const room0 = roomFull;
  if (journey.taughtBack && STEPS[journey.step].transfer) { port.style.maxHeight = room0 + 'px'; port.dataset.foldSig = ''; return; } /* v6: the teach-back is one long read, not rows - it gets the full port, no 96px fold */
  /* scroll-normalized content coords (gate 4 r11 self-test): a scrolled port
     shifts getBoundingClientRect up by scrollTop; a cap computed from shifted
     rows lands mid-row and SLICES it. offset work in content space. */
  const st = port.scrollTop;
  const topC = pr.top + st;
  /* shadow room (gate 4 r14: chip 3's shadow cut flat at 844x390): overflow
     clips at the PADDING-box edge, so padding does not inset the fold - the
     fold itself must land reserve px above the content it cuts. The CSS
     bottom padding still earns the fully-scrolled end its shadow. */
  const padB = parseFloat(getComputedStyle(port).paddingBottom) || 0;
  const reserve = Math.max(6, padB);
  const rows = [...port.querySelectorAll('#step-title, #step-copy, #answers .question, #answers button, #answers .choice-settled, #feedback, #teachback')]
    .map((el) => { const r = el.getBoundingClientRect(); return { el, t: r.top + st, b: r.bottom + st, h: r.height }; })
    .filter((r) => r.h > 0);
  /* when content overflows, the cue needs its own lane BELOW the port edge
     and ABOVE the dots row (gate 4 r12: the chevron rested on the dots).
     Reserve 34px only in the overflow case, then fold inside what remains.
     Overflow = any content below the room, straddling or not (568x320 q4:
     chip 3 started 4px under the room edge - no straddler, no lane, and
     the fade landed on the dots). */
  const straddlerAt = (rm) => rows.find((r) => r.t < topC + rm - 1 && r.b > topC + rm + 1); /* rows carry .el */
  const contentBottom = rows.reduce((m, r) => Math.max(m, r.b), 0);
  let cap = 0;
  if (contentBottom > topC + room0 - reserve + 1) {
    /* answering zones: chips are CONTROLS, not read rows. Gate 3+4 (Nov 30): at
       568x320 every chip must be discoverable AND tappable with NO scroll gesture.
       Content is squeezed to fit outright (styles.css band block); when a longer
       stem still overflows, the fold lands 10px INTO the straddling chip - the
       slice is inside the port, so it is visible, tappable, and no text is cut -
       and the cue is the chevron alone in a 24px lane below the port (the fade
       may never rest on a chip). */
    const zn = $('workshop').dataset.zone;
    const answering = zn === 'question' || zn === 'done';
    const room = Math.max(96, room0 - (answering ? 24 : 34));
    if (answering) {
      /* the FIRST row crossing or past the fold gets the fold - a chip wholly below
         it must still show its tappable 8-10px slice (a chip that starts past the
         fold is no straddler, gate 4's dead slot, Nov 30) */
      const nxt = rows.find((r) => r.b > topC + room + 1);
      if (nxt && nxt.el && nxt.el.matches('#answers button, #answers .choice-settled')) {
        const slice = Math.round(nxt.t - topC + 10);
        const maxCap = Math.max(96, room0 - 6); // the fold never reaches into the controls tail
        cap = slice <= maxCap ? slice : Math.max(96, Math.round(nxt.t - topC - 2));
      } else if (nxt) {
        cap = Math.max(96, Math.round(nxt.t - topC - 2));
      } else {
        cap = room;
      }
    } else {
      const s = straddlerAt(room);
      /* no straddler at the reduced room = a row starts EXACTLY on the fold
         line (844x390 q6: chip3 top == room edge). Fold at the room itself so
         the cue lane still gets reserved and the row scrolls up whole. */
      cap = s ? Math.max(96, Math.round(s.t - topC - 2)) : room; // fold 2px above the cut row: its top is fully clipped, the previous row keeps 4px of gap for its shadow
    }
  }
  /* topC belongs in the signature: noSliceTop can scroll the port AFTER the
     cap is set, shifting the visible window down over the fold row (740x360
     q2: cap 197 computed at scroll 0, then scrollTop 24 sliced chip 3). Row
     coords alone are scroll-invariant, so without topC the pass looked
     unchanged and the stale cap survived. */
  const sig = room0 + ':' + Math.round(topC) + ':' + rows.map((r) => Math.round(r.t) + '-' + Math.round(r.b)).join(',');
  if (port.dataset.foldSig === sig) return; // nothing moved: no write, no RO echo
  port.dataset.foldSig = sig;
  /* ALWAYS cap at room0, overflow or not (gate 4 r13 self-test, 568x320):
     an uncapped port stretches 6px past room0 to the controls block, and
     that 6px can slice a row the straddler check had judged below the
     fold. Capping makes the checked edge and the real edge the same line. */
  port.style.maxHeight = (cap || room0) + 'px';
  queueScrollCue(); // the cap moved the port's edge: re-ask what hides below
}
/* scroll cue: when the active port hides content below its edge, say so -
   a cut chip with no cue read as a defect at the gate (Nov 26, 1024x768) */
let cueRaf = 0;
function cueScroller() { const sh = $('sheet'); return (sh && getComputedStyle(sh).display !== 'contents') ? sh : $('guide-content'); }
function updateScrollCue() {
  cueRaf = 0;
  const port = cueScroller(), g = $('guide');
  if (!port || !g) return;
  /* Gate 4 (Nov 26): scrollHeight fired the cue on bottom PADDING alone, and
     its fade + chevron then rested on fully-visible text (drum feedback, the
     scene step titles). The cue now answers "is a real row cut below the port
     edge?" - never "is padding below?". The furniture anchor (--cueB) is also
     measured live from the port rect: the landscape band and desktop unwrap
     the sheet, where the old --sheetB default floated the fade over chips. */
  const portR = port.getBoundingClientRect();
  let lastBottom = 0;
  for (const el of port.querySelectorAll('#step-title, #step-copy, #answers .question, #answers button, #answers .choice-settled, #feedback, #teachback, .next-wrap')) {
    const r = el.getBoundingClientRect();
    if (r.height > 0 && r.bottom > lastBottom) lastBottom = r.bottom;
  }
  const gR = g.getBoundingClientRect();
  /* answering zones in the short-landscape band: the cue is the chevron alone in a
     24px lane below the port (the fade is display:none there - it may never rest on
     an answer chip, gate ruling Nov 30). Everywhere else the fade keeps its 34px lane. */
  const wsEl = $('workshop');
  const bandQ = matchMedia('(min-width: 421px) and (max-width: 900px) and (max-height: 460px)').matches
    && wsEl && (wsEl.dataset.zone === 'question' || wsEl.dataset.zone === 'done');
  const lanePx = Math.round(gR.bottom - portR.bottom);
  g.style.setProperty('--cueB', Math.max(0, lanePx - (bandQ ? 24 : 34)) + 'px');
  /* settled phone: keep --barH honest so the sheet reserves the cue gutter
     above the real bar (cached write - no reflow churn while scrolling) */
  const ws = $('workshop');
  if (ws && ws.classList.contains('settled')) {
    const barH = Math.round(innerHeight - $('journey-controls').getBoundingClientRect().top);
    if (Math.abs(barH - (updateScrollCue._barH || 0)) > 1) {
      updateScrollCue._barH = barH;
      $('sheet').style.setProperty('--barH', barH + 'px');
    }
  }
  g.classList.toggle('cue-below', lastBottom - portR.bottom > 24 && !(bandQ && lanePx < 16)); /* band answering with a sub-16px lane: the chip slice alone says more-below - a chevron on the bar would mislead (gate 4 r12) */
}
function queueScrollCue() { if (!cueRaf) cueRaf = requestAnimationFrame(updateScrollCue); }
for (const id of ['sheet', 'guide-content']) {
  const el = $(id);
  if (el) el.addEventListener('scroll', queueScrollCue, { passive: true });
}
addEventListener('resize', queueScrollCue);

function noSliceTop(port, skipKeep) {
  for (let guard = 0; guard < 5; guard++) {
    const pr = port.getBoundingClientRect();
    const els = [...port.querySelectorAll('#step-title, #step-copy, #answers .question, #answers button, #answers .choice-settled, #feedback, #teachback')];
    const cross = els.find((el) => { const r = el.getBoundingClientRect(); return r.height > 0 && r.top < pr.top - 1 && r.bottom > pr.top + 1; });
    if (!cross) return;
    const r = cross.getBoundingClientRect();
    const maxS = port.scrollHeight - port.clientHeight;
    const push = r.bottom - pr.top + 6;
    if (cross.id === 'step-title' || cross.id === 'step-copy') {
      if (port.scrollTop + push <= maxS + 1) port.scrollTop += push;
      else { cross.style.display = 'none'; port.scrollTop = Math.max(0, Math.min(port.scrollTop, port.scrollHeight - port.clientHeight)); }
    } else if (cross.classList.contains('question')) {
      cross.style.display = 'none';
      port.scrollTop = Math.max(0, Math.min(port.scrollTop, port.scrollHeight - port.clientHeight));
    } else {
      if (skipKeep) return; // answered payload scroll owns the port this pass
      port.scrollTop = Math.max(0, port.scrollTop + (r.top - pr.top) - 8);
      return;
    }
  }
}

/* ---------- visual choice cards (Dec 5: no text multiple-choice) ----------
   Each option is a small ink drawing the learner taps; the full sentence stays
   only as the aria-label. Deterministic seeded strokes, house palette. */
function drawChoiceArt(canvas, key) {
  canvas.dataset.art = key;
  const ctx = canvas.getContext('2d');
  /* v2.0: the card art is drawn at the size it is shown at. The backing store
     follows the card's CSS box times the device pixel ratio (capped at 3), and
     every stroke is authored in display pixels, so a 92px card at 320 and a
     138px card at 430 both get ink at the weight the drawing wants - not a
     150x100 canvas squeezed into 108 and softened by the upscale. */
  const cssW = canvas.clientWidth || 121;
  const dpr = Math.min(devicePixelRatio || 1, 3);
  const k = cssW / 150;                       // the art is composed on a 150-unit grid
  const bw = Math.round(cssW * dpr), bh = Math.round(cssW * 2 / 3 * dpr);
  if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
  const s = k * dpr;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  const W = 150, H = 100;
  ctx.clearRect(0, 0, W, H);
  const L = (v) => v / k;                     // a length that lands at v CSS px
  const C = palette;
  const seed0 = 900 + key.length * 17;
  const dots = (pts, r, color, alpha) => {
    ctx.save(); ctx.fillStyle = color || C.coral; if (alpha !== undefined) ctx.globalAlpha = alpha;
    pts.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, L(r), 0, 7); ctx.fill(); });
    ctx.restore();
  };
  const arcs = (x, y, r0, n, color, dash) => {
    ctx.save(); ctx.strokeStyle = color || C.sky; ctx.lineWidth = L(1.7);
    if (dash) ctx.setLineDash([L(3.4), L(4.2)]);
    for (let i = 0; i < n; i++) inkCircle(ctx, x, y, r0 + i * 8.5, seed0 + i, 0.8);
    ctx.setLineDash([]); ctx.restore();
  };
  const wave = (x0, x1, y, amp, color) => {
    ctx.save(); ctx.strokeStyle = color || C.sky; ctx.lineWidth = L(1.9);
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 3) {
      const yy = y + Math.sin((x - x0) / 9) * amp;
      x === x0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    ctx.stroke(); ctx.restore();
  };
  const grid = (sx, sy, nx, ny, dx, dy) => {
    const pts = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) pts.push([sx + i * dx, sy + j * dy]);
    dots(pts, 2.6, C.ink);
  };
  const ruler = (x, y, w, rot) => {
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
    ctx.strokeStyle = C.ink; ctx.lineWidth = L(2);
    ctx.strokeRect(-w / 2, -7, w, 14);
    ctx.lineWidth = L(1.4);
    for (let i = 1; i < 8; i++) { const tx = -w / 2 + (i * w) / 8; inkLine(ctx, tx, -7, tx, i % 2 ? -2 : 1, seed0 + 30 + i, 0.2); }
    ctx.restore();
  };
  const drum = (x, y) => {
    ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = L(2);
    ctx.beginPath(); ctx.ellipse(x, y - 12, 16, 6, 0, 0, 7); ctx.stroke();
    inkLine(ctx, x - 16, y - 12, x - 14, y + 12, seed0 + 31, 0.4);
    inkLine(ctx, x + 16, y - 12, x + 14, y + 12, seed0 + 32, 0.4);
    ctx.beginPath(); ctx.ellipse(x, y + 12, 14, 5, 0, 0, Math.PI); ctx.stroke();
    ctx.restore();
  };
  const burst = (x, y, r0, r1, n, color) => {
    ctx.save(); ctx.strokeStyle = color || C.coral; ctx.lineWidth = L(2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      inkLine(ctx, x + Math.cos(a) * r0, y + Math.sin(a) * r0, x + Math.cos(a) * r1, y + Math.sin(a) * r1, seed0 + 40 + i, 0.4);
    }
    ctx.restore();
  };
  const arrow = (x0, y0, x1, y1, color) => {
    ctx.save(); ctx.strokeStyle = color || C.coral; ctx.lineWidth = L(1.8);
    inkLine(ctx, x0, y0, x1, y1, seed0 + x0 + y0, 0.3);
    const a = Math.atan2(y1 - y0, x1 - x0);
    inkLine(ctx, x1 - 7 * Math.cos(a - 0.5), y1 - 7 * Math.sin(a - 0.5), x1, y1, seed0 + x0, 0.2);
    inkLine(ctx, x1 - 7 * Math.cos(a + 0.5), y1 - 7 * Math.sin(a + 0.5), x1, y1, seed0 + y0, 0.2);
    ctx.restore();
  };
  const label = (str, x, y, size, color) => {
    ctx.save(); ctx.font = `600 ${L(size || 14)}px 'Fraunces', Georgia, serif`;
    ctx.fillStyle = color || C.coralInk; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y); ctx.restore();
  };
  switch (key) {
    case 'interfere': {
      arcs(52, 50, 10, 3, C.sky); arcs(98, 50, 10, 3, C.coral);
      dots([[52, 50], [98, 50]], 3, C.ink);
      dots([[75, 36], [75, 64]], 2.6, C.coralInk); // crossings: bigger where they meet
      break;
    }
    case 'stopdead': {
      wave(18, 92, 50, 10, C.sky);
      ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = L(3);
      inkLine(ctx, 100, 24, 100, 76, seed0 + 50, 0.6); ctx.restore();
      break;
    }
    case 'passthrough': {
      arcs(52, 50, 10, 3, C.sky, true); arcs(98, 50, 10, 3, C.coral, true);
      dots([[52, 50], [98, 50]], 3, C.ink);
      break;
    }
    case 'spaceripple': {
      dots([[66, 50], [84, 50]], 8, C.ink);
      arcs(75, 50, 22, 3, C.coral, true);
      break;
    }
    case 'flash': {
      burst(75, 50, 8, 30, 10);
      dots([[75, 50]], 6, C.coral);
      break;
    }
    case 'drumsound': {
      drum(60, 52);
      arcs(100, 34, 8, 3, C.sky);
      break;
    }
    case 'breathe': {
      grid(42, 32, 5, 4, 16, 10);
      arrow(30, 86, 66, 86); arrow(124, 86, 88, 86);
      arrow(24, 26, 24, 44); arrow(24, 74, 24, 56);
      break;
    }
    case 'growall': {
      grid(50, 28, 4, 4, 14, 14);
      arrow(75, 50, 40, 50, C.sky); arrow(75, 50, 110, 50, C.sky);
      arrow(75, 50, 75, 18, C.sky); arrow(75, 50, 75, 84, C.sky);
      break;
    }
    case 'windall': {
      grid(34, 26, 4, 4, 13, 13);
      [[86, 30], [86, 48], [86, 66], [86, 84]].forEach(([x, y], i) => arrow(x, y, x + 34, y, C.sky));
      break;
    }
    case 'lightruler': {
      ctx.save(); ctx.strokeStyle = C.coral; ctx.lineWidth = L(2);
      inkLine(ctx, 24, 46, 116, 46, seed0 + 51, 0.4); ctx.restore();
      burst(24, 46, 4, 10, 6, C.coral);
      dots([[70, 46], [94, 46]], 2.4, C.coralInk); // late arrivals along the way
      ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = L(1.6);
      inkCircle(ctx, 118, 70, 11, seed0 + 52, 0.5);
      inkLine(ctx, 118, 70, 118, 62, seed0 + 53, 0.2); inkLine(ctx, 118, 70, 124, 72, seed0 + 54, 0.2);
      ctx.restore();
      break;
    }
    case 'metalruler': {
      ruler(75, 50, 100, -0.08);
      break;
    }
    case 'noruler': {
      ruler(75, 50, 96, -0.08);
      ctx.save(); ctx.strokeStyle = C.coralInk; ctx.lineWidth = L(2.4);
      inkLine(ctx, 38, 28, 112, 74, seed0 + 55, 0.7);
      inkLine(ctx, 112, 28, 38, 74, seed0 + 56, 0.7);
      ctx.restore();
      break;
    }
    case 'beams': {
      ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = L(2.4);
      inkLine(ctx, 40, 78, 40, 26, seed0 + 57, 0.5); // the L
      inkLine(ctx, 40, 78, 116, 78, seed0 + 58, 0.5);
      ctx.restore();
      dots([[40, 78]], 4, C.ink);
      wave(46, 112, 72, 4, C.coral); // early beam
      wave(44, 36, 30, 4, C.sky);    // late beam
      burst(40, 78, 7, 13, 5, C.coralInk); // the wobble where they meet
      break;
    }
    case 'brighter': {
      ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = L(1.8);
      ctx.strokeRect(28, 42, 22, 16); ctx.restore();
      ctx.save(); ctx.strokeStyle = C.coral; ctx.lineWidth = L(2);
      inkLine(ctx, 52, 50, 108, 50, seed0 + 59, 0.3); ctx.restore();
      burst(112, 50, 6, 18, 8);
      break;
    }
    case 'mirrorshake': {
      ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = L(2.6);
      inkLine(ctx, 75, 26, 75, 74, seed0 + 60, 0.5); ctx.restore();
      ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = L(1.1);
      for (let i = 0; i < 5; i++) inkLine(ctx, 75, 30 + i * 10, 68, 36 + i * 10, seed0 + 61 + i, 0.2);
      ctx.restore();
      arcs(58, 50, 8, 2, C.sky); arcs(92, 50, 8, 2, C.sky);
      break;
    }
    case 'proton': {
      ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = L(1.8);
      inkCircle(ctx, 66, 50, 20, seed0 + 70, 0.7); ctx.restore();
      dots([[66, 50]], 1.6, C.coralInk); // the stretch: a thousandth of THIS
      dots([[112, 50]], 5, C.coral, 0.85);
      label('vs a proton', 66, 84, 11, C.ink);
      break;
    }
    case 'centimeter': {
      ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = L(2);
      inkLine(ctx, 30, 56, 120, 56, seed0 + 71, 0.5);
      inkLine(ctx, 30, 48, 30, 64, seed0 + 72, 0.3); inkLine(ctx, 120, 48, 120, 64, seed0 + 73, 0.3);
      ctx.restore();
      label('1 cm', 75, 38, 14, C.ink);
      break;
    }
    case 'hair': {
      ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = L(1.4);
      ctx.beginPath();
      for (let x = 24; x <= 126; x += 4) {
        const y = 50 + Math.sin(x / 7) * 6 + Math.sin(x / 3) * 2;
        x === 24 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke(); ctx.restore();
      break;
    }
    case 'window': {
      ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = L(1.8);
      ctx.strokeRect(52, 24, 46, 52);
      inkLine(ctx, 75, 24, 75, 76, seed0 + 74, 0.3); inkLine(ctx, 52, 50, 98, 50, seed0 + 75, 0.3);
      ctx.restore();
      wave(16, 44, 50, 6, C.coral); wave(106, 134, 50, 6, C.coral); // rattle
      break;
    }
    case 'drumair': {
      drum(48, 52);
      arcs(92, 40, 8, 3, C.sky); // straight through the air
      break;
    }
    case 'textmsg': {
      ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = L(1.8);
      ctx.strokeRect(58, 20, 34, 60);
      inkLine(ctx, 66, 74, 84, 74, seed0 + 76, 0.2);
      ctx.restore();
      ctx.save(); ctx.fillStyle = C.sky; ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.roundRect(66, 30, 20, 12, 4); ctx.fill(); ctx.restore();
      dots([[88, 46]], 2, C.coralInk);
      break;
    }
    default: label('?', 75, 50, 20, C.ink);
  }
}

/* repaint every card drawing once the card has a box (a canvas measured before
   it is in the document has none), and again whenever that box changes */
function paintCardArt(root) {
  (root || document).querySelectorAll('canvas.vart').forEach((cv) => {
    if (cv.dataset.art) drawChoiceArt(cv, cv.dataset.art);
    if (!cv.__artObserved && typeof ResizeObserver === 'function') {
      cv.__artObserved = true;
      new ResizeObserver(() => { if (cv.dataset.art) drawChoiceArt(cv, cv.dataset.art); }).observe(cv);
    }
  });
}

function renderGuide() {
  const st = STEPS[journey.step];
  const zone = zoneState(st);
  /* v2.0: the plate's height is about to change with the beat - remember where
     the eye last saw it so the move can be played rather than snapped */
  const stageH0 = phoneView() && $('model-stage') ? $('model-stage').getBoundingClientRect().height : 0;
  /* re-earn the yielded reads: copy/title hidden by the settled-zone yield come
     back each render and yield again below if they still cannot fit (Nov 26) */
  const copyR = $('step-copy'); if (copyR) copyR.style.display = '';
  const titleR = $('step-title'); if (titleR) titleR.style.display = '';
  const settled = zone.active === 'question' || zone.active === 'done';
  $('step-copy').classList.toggle('settled', settled);
  $('workshop').classList.toggle('settled', settled);
  $('workshop').dataset.zone = zone.active;
  fit(); // the watch-moment stage grows on phones; refit the canvas to the new card
  const sheet = $('sheet');
  if (sheet && sheet.scrollTop) sheet.scrollTop = 0;
  const zoneChangedFrom = lastZone;
  lastZone = zone.active;
  $('step-title').textContent = st.title;
  const isTransfer = !!st.transfer;
  $('step-copy').textContent = isTransfer
    ? 'Beat the drum first, then answer.'
    : st.copy;
  const box = $('answers');
  box.innerHTML = '';
  answerEls.length = 0;
  const q = isTransfer ? transfer : st.question ? questions[st.question] : null;
  if (q) {
    const h = document.createElement('p');
    h.className = 'question';
    h.textContent = q.title;
    /* the question speaks only in its own zones (audit Nov 30): on desktop it
       rendered beside the toy from the scene zone on - a spoiler and a rival */
    if (zone.active === 'question' || zone.active === 'done') box.appendChild(h);
    box.classList.toggle('locked', zone.active === 'scene' || zone.active === 'review');
    // scene zone (Nov 20 livecheck FAIL on cur): chips do not render until the action
    // unlocks the question - locked chips collided with the fixed bar on tall
    // phones, and a visible locked chip leaks the answer shapes pre-action.
    // r17: the review zone keeps the same seal - chips render only after he
    // presses Next to reveal the question.
    const answered = isTransfer ? !!journey.transferFeedback : journey.answers[st.question] !== undefined;
    const ord = (journey.order && journey.order[isTransfer ? 'transfer' : st.question]) || q.choices.map((_, i) => i);
    if (zone.active !== 'scene' && zone.active !== 'review' && !answered) {
      // visual choices (Dec 5, his call: no text multiple-choice - the learner
      // taps a picture; the sentence stays only as the aria-label). The dealt
      // order still shuffles, so the right picture never sits in one slot.
      const grid = document.createElement('div');
      grid.className = 'vchoices';
      ord.forEach((oi, ci) => {
        const b = document.createElement('button');
        b.className = 'answer-enter vchoice';
        b.style.setProperty('--i', ci); /* v2.0: the three cards deal in, one after the other */
        b.setAttribute('aria-label', q.choices[oi]);
        const cv = document.createElement('canvas');
        cv.className = 'vart'; cv.width = 300; cv.height = 200; cv.setAttribute('aria-hidden', 'true');
        b.appendChild(cv);
        if (q.caps && q.caps[oi]) {
          const s = document.createElement('span');
          s.className = 'vcap'; s.textContent = q.caps[oi]; s.setAttribute('aria-hidden', 'true');
          b.appendChild(s);
        }
        drawChoiceArt(cv, q.arts && q.arts[oi]);
        b.addEventListener('click', () => {
          journey = reduceJourney(journey, isTransfer
            ? { type: 'answerTransfer', choice: oi }
            : { type: 'answer', question: st.question, choice: oi });
          renderGuide();
        });
        grid.appendChild(b);
        answerEls.push(b);
      });
      box.appendChild(grid);
      paintCardArt(grid); /* v2.0: draw each card at the size it is actually shown at */
    }
    // rollout (Nov 26): once answered, the two unchosen chips are not rendered
    // (hide-not-disable) and the chosen one stays as a settled MARKER - a note,
    // not a disabled button (SCL r6 port).
    if (zone.active !== 'scene' && answered) {
      const picked = isTransfer ? journey.transferChoice : journey.answers[st.question];
      const right = picked === (q.answer ?? 0);
      // the settled receipt is the chosen PICTURE card (hide-not-disable: the
      // two unchosen cards leave), same marker role as before
      const m = document.createElement('div');
      m.className = 'choice-settled chosen vsettled ' + (right ? 'right' : 'wrong');
      m.setAttribute('role', 'note');
      m.setAttribute('aria-label', `Your answer: ${q.choices[picked]} - ${right ? 'correct' : 'not quite'}`);
      const cv = document.createElement('canvas');
      cv.className = 'vart'; cv.width = 300; cv.height = 200; cv.setAttribute('aria-hidden', 'true');
      m.appendChild(cv);
      if (q.caps && q.caps[picked]) {
        const s = document.createElement('span');
        s.className = 'vcap'; s.textContent = q.caps[picked]; s.setAttribute('aria-hidden', 'true');
        m.appendChild(s);
      }
      drawChoiceArt(cv, q.arts && q.arts[picked]);
      box.appendChild(m);
      paintCardArt(m);
      answerEls.push(m);
    }
  }
  let fb = '';
  if (isTransfer && journey.transferFeedback) fb = transfer.why[journey.transferChoice];
  else if (st.question && journey.feedbackFor === st.question) fb = questions[st.question].why[journey.answers[st.question]];
  /* visual-first (audit Nov 30): a right answer earns its verdict line, not a
     six-line wall - the full why waits in the About sheet's answer section.
     A wrong answer keeps the whole correction inline: that IS the lesson. */
  if (fb && !(isTransfer && journey.taughtBack)) {
    const qFb = isTransfer ? transfer : questions[st.question];
    const pickedFb = isTransfer ? journey.transferChoice : journey.answers[st.question];
    if (pickedFb === (qFb.answer ?? 0)) {
      const m = fb.match(/^[^.!?]*[.!?]/);
      if (m && m[0].length < fb.length) fb = m[0];
    }
  }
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
  if (isTransfer && journey.taughtBack) {
    /* v6: the teach-back rests at the TOP of its own text (prompt first), never at the end of the read */
    const fbEl = $('feedback'); fbEl.textContent = ''; /* v7: the verdict was on the previous screen - the teach-back screen is only the prompt and the model answer */
    const sp = document.createElement('span'); sp.id = 'tb-prompt'; sp.style.display = 'block'; sp.style.marginTop = '12px'; sp.textContent = teachback.prompt + ' ' + teachback.reveal; fbEl.appendChild(sp);
    const restTb = () => {
      const s = $('tb-prompt'); if (!s) return;
      const sh = $('sheet'); const port = (sh && getComputedStyle(sh).display !== 'contents') ? sh : $('guide-content');
      if (!port) return;
      const maxS = port.scrollHeight - port.clientHeight;
      port.scrollTop = Math.max(0, Math.min(maxS, port.scrollTop + s.getBoundingClientRect().top - port.getBoundingClientRect().top - 1));
    };
    requestAnimationFrame(restTb); setTimeout(restTb, 120); setTimeout(restTb, 600); setTimeout(restTb, 1100);
  } else $('feedback').textContent = fb;
  // desktop: the port is the scroller - bring the active read into view on zone
  // transitions (question after acting, feedback after answering) so no chip or
  // feedback line ever rests sliced by the port edge (cur 1280 find, Nov 20)
  const gc = $('guide-content');
  // deferred one frame: sibling renderGuide calls in the same batch rebuild the
  // answers box, and the empty-box moment clamps scrollTop back to 0 (Nov 20)
  if (gc && sheet && getComputedStyle(sheet).display === 'contents') {
    const z = zone.active, from = zoneChangedFrom, hasFb = !!fb;
    let alignTries = 0;
    const alignStep = journey.step, alignZoneName = zone.active;
    const alignZone = () => {
      const z = zone.active, from = zoneChangedFrom, hasFb = !!fb;
      const gc2 = $('guide-content');
      if (!gc2 || getComputedStyle($('sheet')).display !== 'contents') return;
      /* bail if the journey moved on since this align was scheduled */
      if (journey.step !== alignStep || zoneState(STEPS[journey.step]).active !== alignZoneName) return;
      if (z === 'question' && (from === 'scene' || from === 'review')) { /* r17: the reveal enters question from review */
        const qEl = document.querySelector('#answers .question');
        if (qEl) {
          /* 1280 find (Nov 26): when the content is only a little taller than the
             port, maxScroll sits BELOW the align target - the copy can neither
             rest whole above the read nor scroll out whole, and lands sliced on
             the port's top edge. Then it yields (the settled-sheet pattern the
             phone already uses); schedulePreTapAlign re-earns it on the next
             step's scene zone. */
          const copy = $('step-copy');
          const target = gc2.scrollTop + qEl.getBoundingClientRect().top - gc2.getBoundingClientRect().top - 8;
          const maxScroll = gc2.scrollHeight - gc2.clientHeight;
          if (copy && maxScroll > 1 && target > maxScroll + 1) {
            copy.style.display = 'none';
            gc2.scrollTop = 0;
          } else {
            gc2.scrollTop = Math.max(0, target);
          }
        }
      } else if (z === 'done' && from === 'question' && hasFb) {
        const d = $('feedback').getBoundingClientRect().bottom - gc2.getBoundingClientRect().bottom + 8;
        if (d > 0) gc2.scrollTop += d;
      }
      noSliceTop(gc2);
      snapBandFold(gc2);
      queueScrollCue();
      if (++alignTries < 3) requestAnimationFrame(alignZone);
    };
    requestAnimationFrame(alignZone);
    /* 1280 find (Nov 26): the stage/bar keep resizing for a beat after the zone
       flip (morph, --stageH transition); each resize can grow the port and make
       the browser CLAMP scrollTop back into the copy, leaving a line sliced at
       the port's top edge at rest. Re-run the same idempotent align whenever the
       port's box changes, and a couple of times on the clock for good measure.
       The align writes the same value at rest, so this converges; it never
       touches scrollTop when the geometry is already right... well, it writes
       the same number, which is a no-op. */
    const roTarget = $('guide-content');
    if (roTarget && !roTarget.__alignObserved) {
      roTarget.__alignObserved = true;
      new ResizeObserver(() => { if (pendingZoneAlign) pendingZoneAlign(); }).observe(roTarget);
    }
    pendingZoneAlign = alignZone;
    setTimeout(alignZone, 400);
    setTimeout(alignZone, 900);
  }
  const prog = $('progress');
  prog.innerHTML = '';
  for (let i = 0; i < STEP_COUNT; i++) {
    const d = document.createElement('span');
    if (i === journey.step) d.className = 'here';
    else if (i < journey.step) d.className = 'done'; /* v2.0: the trail shows the walk, not just the spot */
    prog.appendChild(d);
  }
  const back = $('back');
  const backGone = journey.step === 0;
  back.disabled = false;
  back.classList.toggle('gone', backGone);
  back.tabIndex = backGone ? -1 : 0;
  const next = $('next');
  /* C: the bar's primary slot morphs to the ONE move available now. Scene zone:
     the verb itself (nothing gated, nothing to explain). Question zone: no
     primary - the chips are the move (his Nov 21 question-alone moment). Done:
     Next / Begin again. The gate-note machinery stays for the A fallback but C
     never shows it: no gated control exists. */
  const nextGone = !zone.nextEnabled && zone.active !== 'scene';
  next.disabled = false;
  next.classList.toggle('gone', nextGone);
  next.tabIndex = nextGone ? -1 : 0;
  const note = $('gate-note');
  if (note) { note.textContent = ''; note.hidden = true; }
  const act = sceneAction();
  let label;
  if (zone.active === 'scene' && act) label = act[0];
  else if (zone.active === 'review') label = 'Next \u2192'; /* review's primary REVEALS the question, even on the last step */
  else if (journey.step === 0) label = 'Start learning \u2192';
  else if (journey.step === STEP_COUNT - 1) label = 'Begin again \u21ba';
  else label = 'Next \u2192';
  const key = zone.active + '|' + label;
  next.textContent = label;
  if (key !== lastPrimaryKey) {
    next.classList.remove('morph');
    void next.offsetWidth; /* restart the morph: one button changing its mind, not buttons swapping */
    next.classList.add('morph');
    lastPrimaryKey = key;
  }
  /* v2.0: a beat change arrives - the read rises in, the plate moves over 420ms
     instead of snapping, and the trail's current stone swells into place */
  if (zoneChangedFrom !== zone.active) {
    if (phoneView()) {
      const gc0 = $('guide-content');
      if (gc0 && !reducedMotion) { gc0.classList.remove('beat-in'); void gc0.offsetWidth; gc0.classList.add('beat-in'); }
      morphStage(stageH0);
    }
  }
    syncBarH();
  const scroller = () => { const sh = $('sheet'); return (sh && getComputedStyle(sh).display !== 'contents') ? sh : $('guide-content'); };
  if (fb) { $('feedback').scrollIntoView({ block: 'nearest' }); const gp = scroller(); gp.scrollTop = Math.min(gp.scrollTop + 10, gp.scrollHeight); }
  else { scroller().scrollTop = 0; }
  const portNow = scroller();
  const landscapeBand = matchMedia('(min-width: 421px) and (max-width: 900px) and (max-height: 460px)').matches;
  if ((zone.active === 'question' || zone.active === 'done') && !phoneView() && ((sheet && getComputedStyle(sheet).display !== 'contents') || landscapeBand)) {
    /* the answered read never rests sliced under the header (gate HOLD Nov 26);
       re-run after the settle slide + answer fade land. Desktop >=761 is
       excluded: alignZone's rAF owns that port. */
    const stp = journey.step, zn = zone.active;
    const settle = () => {
      if (journey.step !== stp || zoneState(STEPS[journey.step]).active !== zn) return;
      const port = scroller();
      noSliceTop(port);
      snapBandFold(port);
      const f = $('feedback');
      if (f && f.textContent) {
        const fr = f.getBoundingClientRect(), pr = port.getBoundingClientRect();
        if (fr.bottom > pr.bottom - 2) { // answered payload cut at the bottom edge: scroll it in, then re-guard the top
          port.scrollTop += Math.min(fr.bottom - pr.bottom + 10, port.scrollHeight - port.clientHeight - port.scrollTop);
          noSliceTop(port, true);
        }
        const chip = port.querySelector('#answers .choice-settled');
        if (chip) {
          const cr = chip.getBoundingClientRect(), pr2 = port.getBoundingClientRect();
          if (cr.top < pr2.top - 1 && cr.bottom > pr2.top + 1) chip.style.display = 'none'; // can't fit whole above the feedback: yields, never rests sliced
        }
      }
      queueScrollCue();
    };
    noSliceTop(portNow);
    snapBandFold(portNow);
    setTimeout(settle, 420);
    setTimeout(settle, 1000);
  }
  queueScrollCue();
  $('step-title').focus({ preventScroll: true });
  buildDock();
  draw();
  schedulePreTapAlign();
  positionCue(zone);
}

function positionCue(zone) {
  const cue = $('cue');
  // C: the bar primary IS the scene verb and needs no arrow; the cue only
  // points at the answers in the question zone (its pre-C job).
  if (!zone || zone.active !== 'question') { cue.hidden = true; return; }
  const target = $('answers');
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

/* ---------- chrome ---------- */
function syncBarH() {
  const bar = $('journey-controls');
  if (bar) $('workshop').style.setProperty('--barH', `${bar.offsetHeight}px`);
}

/* ---------- v2.0 phone view: the trail lives at the top ---------- */
const railMQ = matchMedia('(max-width: 760px)');
function phoneView() { return railMQ.matches; }
/* The step trail moves to the rail above the plate on phones and back into the
   run bar on desktop. It is the same #progress node in both places, so the
   trail keeps one source of truth. */
function placeProgress() {
  const prog = $('progress'), rail = $('rail'), bar = $('journey-controls');
  if (!prog || !rail || !bar) return;
  if (railMQ.matches) { if (prog.parentElement !== rail) rail.appendChild(prog); }
  else if (prog.parentElement !== bar) bar.insertBefore(prog, bar.firstChild);
  syncBarH();
}
railMQ.addEventListener('change', () => { placeProgress(); renderGuide(); });

/* The plate grows and shrinks between beats. Left alone that is a snap: the
   column re-flows in one frame. Measure the plate before the rebuild and after
   it, then play the difference through the CSS height transition (FLIP), so the
   drawing re-fits on every frame of the move instead of jumping size. */
let stageMorphRaf = 0;
function morphStage(fromH) {
  const stage = $('model-stage');
  if (!stage || !phoneView() || reducedMotion || !fromH) return;
  cancelAnimationFrame(stageMorphRaf);
  stage.style.transition = 'none';
  stage.style.flex = '0 0 auto';
  stage.style.height = `${fromH}px`;
  stageMorphRaf = requestAnimationFrame(() => {
    stage.style.flex = '';                          /* let the column decide the target */
    stage.style.height = '';
    const to = stage.getBoundingClientRect().height;   // what the new beat asks for
    if (Math.abs(to - fromH) < 1) { stage.style.transition = ''; return; }
    stage.style.flex = '0 0 auto';
    stage.style.height = `${fromH}px`;                 // back to where the eye left it
    void stage.offsetHeight;
    stage.style.transition = 'height 420ms var(--ease)';
    stage.style.height = `${to}px`;
    const settle = () => {
      if (!stage.style.height) return;
      stage.style.transition = ''; stage.style.flex = ''; stage.style.height = '';
      stage.removeEventListener('transitionend', settle);
      fit();
    };
    stage.addEventListener('transitionend', settle);
    setTimeout(settle, 560);
  });
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { syncBarH(); fit(); });
$('next').addEventListener('click', () => {
  const z = zoneState(STEPS[journey.step]);
  if (z.active === 'scene') { fireSceneAction(); return; } // C: the primary IS the scene verb
  if (z.active === 'review') { journey = reduceJourney(journey, { type: 'reveal', step: STEPS[journey.step].id }); renderGuide(); return; } // r17: the move to the question is HIS button press
  if (journey.step === STEP_COUNT - 1) go('reset');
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
$('about-open').addEventListener('click', () => { $('about').showModal(); });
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
    order: journey.order ? { ...journey.order } : null,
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
    splashed: scene ? !!scene.splashed : null,
    merged: scene ? !!scene.merged : null,
    passed: scene ? !!scene.passed : null,
    tested: scene ? !!scene.tested : null,
    listened: scene ? !!scene.listened : null,
    zoomed: scene ? !!scene.zoomed : null,
    beaten: scene ? !!scene.beaten : null,
    prog: scene ? scene.prog : null,
    stretchProton: protonWidths(stretchM(STRAIN_TYPICAL)),
    lightPathKmReal: lightPathKm(),
    detectorDelayMs: EVENT.detectorDelayMs,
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


/* Desktop keyboard journey (standing rule): ArrowRight = next, ArrowLeft = back, at every size (last step: no-op).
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
placeProgress();
enterScene();
renderGuide();
fit();
/* the paper's own face: measure and draw with Fraunces once it has loaded,
   never with the fallback (canvas text does not re-flow by itself) */
if (document.fonts && document.fonts.load) {
  Promise.all([
    document.fonts.load("600 16px 'Fraunces'"),
    document.fonts.load("400 17px 'Fraunces'"),
    document.fonts.load("italic 400 17px 'Fraunces'"),
  ]).then(() => { fit(); draw(); }).catch(() => {});
}

