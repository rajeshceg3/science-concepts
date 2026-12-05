// The Hidden-Planet Observatory - main app. Charcoal-and-ink scenes driven
// only by model.js. One active zone at a time; calm main view;
// learner-started motion; the honest limits stay visible.
import { makeSystem, starPos, planetPos } from './model.js';
import {
  questions, transfer, teachback, STEP_COUNT, createJourney, reduceJourney,
} from './learning.js';

const $ = (id) => document.getElementById(id);
const sceneCanvas = $('scene');
const sctx = sceneCanvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const STEPS = [
  { id: 'cover', title: 'How do you find a planet nobody can see?',
    copy: 'Some planets are too dim to see. But a hidden planet still tugs its star. How can you find what nobody can see? Watch one star long enough.',
    scene: 'cover' },
  { id: 'still', title: 'What does a star do when nothing pulls it?',
    copy: 'Start with a star that has nothing pulling it. Tap Watch and mark its place, tick after tick. Eight ticks, eight marks.',
    more: 'This is the control - the boring case every good detective needs. With no planet pulling, the star simply sits. Eight patient marks pile onto one spot. Only against this quiet baseline does a wobble mean anything.',
    question: 'still', scene: 'watch', sys: { planetMass: 1e-9 }, ticks: 8 },
  { id: 'wobble', title: 'Why does this second star circle?',
    preTitle: 'What will this second star do?', // Gate 3 A (r7): before the watch the title must not presuppose the circle
    copy: 'A second star. Same patient watching, 24 ticks this time. Tap Watch and mark its place as the ticks pass.',
    more: 'The marks do not pile up - they draw a tiny circle, around and around, exactly on time. A circle that steady cannot be an accident: something keeps pulling the star around. Real planet hunters watch for exactly this, for months and years.',
    question: 'wobble', scene: 'watch', sys: {}, ticks: 24 },
  { id: 'reveal', title: 'What is pulling the star?',
    copy: 'You have never seen the planet - no one has. Watch once more: now the toy shows what pulled all along. Tap Show the puller.',
    more: 'Both partners circle their shared balance point: the big star a little, the small planet a lot. The star\'s tiny circle IS the planet\'s pull, made visible. Neptune was found this way - with math, before any telescope saw it.',
    question: 'expert', scene: 'watch', sys: {}, ticks: 24, reveal: true },
  { id: 'compare', title: 'Does a heavier planet wobble its star more?',
    copy: 'Two stars, exactly alike. Each hides a planet - but one planet is light and one is heavy. Tap Compare and watch both circles grow.',
    more: 'Same star, same distance: the heavier planet pulls harder, and the harder pull swings the star through a wider circle. The wobble\'s size is a scale for weighing things you cannot see.',
    question: 'compare', scene: 'compare' },
  { id: 'patience', title: 'How many marks until the secret shows?',
    copy: 'Tap Watch 3 ticks and look at what you have. Then keep watching, and watch the secret appear. How many marks does it take?',
    more: 'Three marks are just dots - any star could sit near them. But keep going, and the dots become a circle, and the circle is proof. This is why real planet hunters are patient people: the evidence only appears to those who keep watching.',
    question: 'patience', scene: 'watch', sys: {}, ticks: 24, pauseAt: 3 },
  { id: 'transfer', title: 'How do you see a wind you cannot see?', scene: 'transferScene', transfer: true },
];

/* ---------- one active zone at a time ---------- */
function stepNeeds(st) {
  if (st.id === 'cover') return null;
  const action = {
    still: 'watch', wobble: 'watch', reveal: 'reveal',
    compare: 'compare', patience: 'watch', transfer: 'gust',
  }[st.id];
  return { action, question: st.transfer ? 'transfer' : st.question || null };
}
const WHY_ACT = { // r8.2 (Gate 3W): no instruction text anywhere - the zone
  // layout itself says what is available (verb in the dock, cards when they
  // unlock, Next only when the step is done). Kept as data only for gates.
  watch: 'watch', reveal: 'reveal', compare: 'compare', gust: 'gust',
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
  if (!questionDone(st)) return { active: 'question', nextEnabled: false, why: 'question' };
  return { active: 'done', nextEnabled: true };
}
function markActed() {
  const st = STEPS[journey.step];
  const n = stepNeeds(st);
  if (!n || journey.acted[st.id] || !scene) return;
  let ok = false;
  if (n.action === 'watch') ok = scene.marks.length >= scene.target;
  else if (n.action === 'reveal') ok = !!scene.revealed;
  else if (n.action === 'compare') ok = !!scene.compared;
  else if (n.action === 'gust') ok = !!scene.gusted;
  if (ok) {
    journey = reduceJourney(journey, { type: 'acted', step: st.id });
    renderGuide();
  }
}

/* ---------- scene state ---------- */
let journey = createJourney();
let scene = null;
function makeScene(step) {
  const base = { id: step.scene, stepId: step.id, playing: false, t: 0, idle: 0 };
  if (step.scene === 'watch') {
    return {
      ...base, sys: makeSystem(step.sys || {}), marks: [], target: step.ticks,
      pauseAt: step.pauseAt || 0, reveal: !!step.reveal, revealed: false, phase: 'a',
    };
  }
  if (step.scene === 'compare') {
    return {
      ...base, a: makeSystem({ planetMass: 4 }), b: makeSystem({ planetMass: 24 }),
      marksA: [], marksB: [], compared: false,
    };
  }
  if (step.scene === 'transferScene') return { ...base, gusted: false, gustT: 0 };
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
function rightText(name, str, y, size, color) {
  sctx.save();
  sctx.font = `600 ${size}px system-ui, sans-serif`;
  const w = sctx.measureText(str).width;
  sctx.restore();
  const x = Math.max(8, SW - 14 - w);
  inkText(sctx, str, x, y, size, color);
  noteText(name, str, x, y, size);
}
function chipText(name, str, x, y, size, color) {
  let s = size;
  sctx.save();
  while (s > 14) {
    sctx.font = `600 ${s}px system-ui, sans-serif`;
    if (x + sctx.measureText(str).width + 6 <= SW - 8) break;
    s -= 1;
  }
  const w = sctx.measureText(str).width;
  sctx.fillStyle = palette.paper;
  sctx.fillRect(x - 3, y - s - 2, w + 6, s * 1.3 + 6);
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
  noteRect(name, x0, y - size * k, x0 + w, y + size * 0.3 * k);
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
// the stage panel can settle to a new size after first paint (dock wrap, fonts) - refit so the bitmap matches the rendered panel
new ResizeObserver(() => { const r = sceneCanvas.parentElement.getBoundingClientRect(); if (Math.abs(r.width - SW) > 1 || Math.abs(r.height - SH) > 1) fit(); }).observe(sceneCanvas.parentElement);

const STAGE_TOP = 40;
let DS = 1; // desktop art scale (ART_DESK = min-width 761 AND min-height 500); 1 everywhere else, so non-desk drawing is byte-identical
const ART_DESK = () => innerWidth >= 761 && innerHeight >= 500;
const TUNED_AH = 139; // the art + fixed chips were tuned for this availH (short-band stage floor with the acted dock)
function stageBox() {
  const dockH = $('scene-dock').offsetHeight || 0;
  const availH = SH - dockH - 12 - (innerWidth <= 420 ? 56 : 34); // narrow: room for a two-line caption below the art
  // short stages: draw in the tuned reference frame (centre cyRef) and scale the
  // whole frame - art AND fixed chips together - onto the actual centre, so the
  // tuned relative geometry (and its clearances) is preserved exactly
  const k = Math.min(1, availH / TUNED_AH);
  const cyActual = STAGE_TOP + (availH - STAGE_TOP) / 2;
  const cyRef = STAGE_TOP + (TUNED_AH - STAGE_TOP) / 2;
  return { availH, cx: SW / 2, cy: k < 1 ? cyRef : cyActual, cyActual, cyRef, k, hArt: k < 1 ? TUNED_AH : availH };
}

/* ---------- sky-drawing helpers ---------- */
const SCALE = 12; // pixels per world unit of wobble (enormously enlarged!)
function drawSky(seed0, box, t = 0) {
  sctx.save(); sctx.strokeStyle = palette.ink;
  for (let i = 0; i < 8; i++) {
    const x = 20 + hash(seed0 + i) * (SW - 40);
    const y = STAGE_TOP + 6 + hash(seed0 + i + 40) * (box.hArt - STAGE_TOP - 40);
    // ambient idle: the far sky twinkles gently while the learner decides
    sctx.globalAlpha = 0.55 + 0.35 * (0.5 + 0.5 * Math.sin(t * 0.8 + hash(seed0 + i + 80) * 6.3));
    inkLine(sctx, x - 2, y, x + 2, y, seed0 + 60 + i, 0.2);
    inkLine(sctx, x, y - 2, x, y + 2, seed0 + 70 + i, 0.2);
  }
  sctx.restore();
}
function drawStarArt(x, y, seed) {
  // the star, modeled in parts: glow halo, two-tone disc with a bright core,
  // ink limb, four sparkle rays - the reticle stays a separate instrument layer
  sctx.save();
  if (DS !== 1) { sctx.translate(x, y); sctx.scale(DS, DS); sctx.translate(-x, -y); }
  // soft glow halo (two washes, warm then wide faint)
  sctx.fillStyle = palette.coral; sctx.globalAlpha = 0.12;
  sctx.beginPath(); sctx.arc(x, y, 14, 0, 7); sctx.fill();
  sctx.globalAlpha = 0.2;
  sctx.beginPath(); sctx.arc(x, y, 10, 0, 7); sctx.fill();
  sctx.globalAlpha = 1;
  // disc: paper base with a warm lower limb (key from the upper left)
  sctx.fillStyle = palette.paper;
  sctx.beginPath(); sctx.arc(x, y, 7, 0, 7); sctx.fill();
  sctx.fillStyle = palette.coral; sctx.globalAlpha = 0.35;
  sctx.beginPath(); sctx.arc(x + 1.4, y + 1.6, 5.4, 0, 7); sctx.fill();
  sctx.globalAlpha = 1;
  // bright core, offset to the key side
  sctx.fillStyle = palette.paper;
  sctx.beginPath(); sctx.arc(x - 1.8, y - 1.8, 2.6, 0, 7); sctx.fill();
  // ink limb
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.5;
  inkCircle(sctx, x, y, 7, seed, 0.8);
  sctx.stroke();
  // sparkle rays: long N/S, short E/W, slight hand wobble
  for (const [dx, dy, len] of [[0, -1, 14], [0, 1, 14], [-1, 0, 11], [1, 0, 11]]) {
    inkLine(sctx, x + dx * 8, y + dy * 8, x + dx * len, y + dy * len, seed + dx * 3 + dy * 5 + 30, 0.15);
  }
  sctx.restore();
}
function drawMarks(marks, cx, cy, scale, seed0) {
  sctx.save(); sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.6;
  marks.forEach((m, i) => {
    const px = cx + m.x * scale, py = cy + m.y * scale, h = 3 * DS;
    inkLine(sctx, px - h, py - h, px + h, py + h, (seed0 || 900) + i, 0.15);
    inkLine(sctx, px - h, py + h, px + h, py - h, (seed0 || 900) + 40 + i, 0.15);
  });
  sctx.restore();
  if (seed0 !== null && marks.length) {
    const xs = marks.map((m) => cx + m.x * scale), ys = marks.map((m) => cy + m.y * scale);
    noteRect(`marks${seed0}`, Math.min(...xs) - 4, Math.min(...ys) - 4, Math.max(...xs) + 4, Math.max(...ys) + 4);
  }
}
function drawReticle(x, y, seed) {
  sctx.save();
  sctx.strokeStyle = palette.sky; sctx.lineWidth = 1.2; sctx.setLineDash([3, 4]);
  inkCircle(sctx, x, y, 20, seed, 0.4);
  inkLine(sctx, x - 27, y, x - 21, y, seed + 1, 0.1);
  inkLine(sctx, x + 21, y, x + 27, y, seed + 2, 0.1);
  inkLine(sctx, x, y - 27, x, y - 21, seed + 3, 0.1);
  inkLine(sctx, x, y + 21, x, y + 27, seed + 4, 0.1);
  sctx.setLineDash([]);
  sctx.restore();
  noteRect(`reticle${seed}`, x - 27, y - 27, x + 27, y + 27);
}

/* ---------- scene drawing ---------- */
function draw() {
  const st = STEPS[journey.step];
  sctx.clearRect(0, 0, SW, SH);
  markReset();
  if (!scene) return;
  sceneCanvas.dataset.sceneId = st.scene;
  const box = stageBox();
  DS = 1;
  if (st.scene !== 'cover' && box.k >= 1 && ART_DESK()) DS = Math.max(1, Math.min(3, box.availH / 150, SW / 260));

  // commit-before-reveal: until the learner has answered this step's question, captions never state the answer
  const committed = st.transfer ? journey.transferChoice !== null : (st.question ? journey.answers[st.question] !== undefined : true);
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

  if (st.scene === 'watch') {
    drawSky(300 + journey.step * 17, box, scene.playing ? scene.t : scene.idle);
    const rMax = ((scene.sys && scene.sys.starR ? scene.sys.starR * 6 : 20) + 10) * DS;
    // slivers (k<1): the ref frame is already tuned to fit - sit at its centre,
    // shrink the ring a touch, and let labels/orbits yield instead of grazing
    // the message above or the caption below
    const sliver = box.k < 1;
    const cx = box.cx;
    const cy = sliver ? box.cy : Math.max(box.cy - 6, STAGE_TOP + Math.max(30, rMax + 16));
    const msc = sliver ? SCALE * 0.8 : SCALE * DS;
    const done = scene.marks.length >= scene.target;
    const now = starPos(scene.sys, scene.marks.length);
    // the balance point the whole story turns on (revealed step only)
    if (scene.reveal && scene.revealed) {
      const pp = planetPos(scene.sys, scene.marks.length);
      const ang = Math.atan2(pp.y, pp.x);
      if (sliver) {
        // extreme sliver: the dashed orbit and label yield; the planet dot rides
        // just outside the marks ring, and ring + dot combine into one scene mark
        const ringR = scene.sys.starR * msc;
        const ppx = cx + Math.cos(ang) * (ringR + 7), ppy = cy + Math.sin(ang) * (ringR + 7);
        sctx.save(); sctx.fillStyle = palette.coral; sctx.globalAlpha = 0.8;
        sctx.beginPath(); sctx.arc(ppx, ppy, 4.5, 0, 7); sctx.fill();
        sctx.restore();
        drawMarks(scene.marks, cx, cy, msc, null);
        noteRect('revealSliver', Math.min(cx - ringR, ppx - 5), Math.min(cy - ringR, ppy - 5), Math.max(cx + ringR, ppx + 5), Math.max(cy + ringR, ppy + 5));
      } else {
        sctx.save(); sctx.strokeStyle = palette.sky; sctx.lineWidth = 1.3;
        inkLine(sctx, cx - 5, cy, cx + 5, cy, 401, 0.1);
        inkLine(sctx, cx, cy - 5, cx, cy + 5, 402, 0.1);
        sctx.restore();
        // the hidden planet, shown at last: true DIRECTION from the balance
        // point, distance squeezed to fit (its real circle is far bigger)
        const rp = Math.min(scene.sys.planetR * SCALE, Math.min(SW, box.hArt) * 0.42);
        const ppx = cx + Math.cos(ang) * rp, ppy = cy + Math.sin(ang) * rp;
        sctx.save(); sctx.globalAlpha = 0.55;
        sctx.strokeStyle = palette.coral; sctx.setLineDash([3, 4]);
        inkCircle(sctx, cx, cy, rp, 410, 0.8);
        sctx.setLineDash([]); sctx.restore();
        sctx.save(); sctx.fillStyle = palette.coral; sctx.globalAlpha = 0.8;
        sctx.beginPath(); sctx.arc(ppx, ppy, 4.5, 0, 7); sctx.fill();
        sctx.restore();
        noteRect('planetArt', ppx - 5, ppy - 5, ppx + 5, ppy + 5);
        const pl = 'the hidden one';
        // pinned clear of the orbit: follows nothing, collides with nothing
        // r8.3 (Gate 4C): the 568 band's stage card is ~210px wide, so the
        // message wraps to two lines there too - the label must clear it by
        // stage width, not viewport width (it overlapped 'along.')
        const py = SW < 300 ? STAGE_TOP + 62 : innerWidth <= 420 ? STAGE_TOP + 26 : STAGE_TOP + 14;
        inkText(sctx, pl, 24, py, 14, palette.coralInk);
        noteText('planetLab', pl, 24, py, 14);
      }
    }
    if (!sliver || !scene.reveal || !scene.revealed) {
      if (scene.marks.length === 0) drawReticle(cx, cy, 420 + journey.step);
      drawMarks(scene.marks, cx, cy, msc, 430 + journey.step * 10);
    }
    drawStarArt(cx + now.x * msc, cy + now.y * msc, 450 + journey.step);
    if (scene.reveal && !scene.revealed && !sliver) {
      sctx.save(); sctx.font = '600 14px system-ui, sans-serif';
      const hfull = 'no planet drawn - it is really hidden';
      const hlab = sctx.measureText(hfull).width > SW - 40 ? 'planet hidden, not drawn' : hfull; // never run off the card
      sctx.restore();
      const hy = SW < 330 ? STAGE_TOP + 22 : STAGE_TOP + 14;
      inkText(sctx, hlab, 24, hy, 14, palette.sky);
      noteText('hiddenLab', hlab, 24, hy, 14);
    }
    if (st.pauseAt && !done && scene.marks.length >= st.pauseAt && scene.phase === 'a') {
      msg = 'Three marks. Just dots so far.';
    } else if (done) {
      msg = st.id === 'still'
        ? (committed ? 'Eight marks. One spot. Nothing pulling.' : 'Eight marks. What do they show?')
        : scene.reveal
          ? (committed ? 'The puller was there all along.' : 'The watch is done. How did you know?')
          : st.pauseAt
            ? (committed ? 'Tick by tick, the dots drew a circle.' : 'The watch is done. Look at the marks.')
            : 'A tiny circle, right on time. Why?';
    } else {
      msg = st.id === 'still' ? 'A star with nothing pulling it.' : 'Mark its place, tick by tick.';
    }
    // caption: pre-tap it must not hand the question's answer away (leak audit,
    // Nov 20); the lesson lines are earned once the watch is complete
    if (!done) {
      caption = st.id === 'still'
        ? 'eight ticks, eight marks, one quiet star'
        : scene.reveal
          ? 'drawn near - really far, really unseen'
          : st.pauseAt
            ? 'real wobbles are tiny - drawn huge here'
            : 'twenty-four ticks of patient watching';
    } else {
      caption = st.id === 'still'
        ? (committed ? 'nothing pulling means nothing moves' : 'eight ticks, eight marks, one quiet star')
        : scene.reveal
          ? 'drawn near - really far, really unseen'
          : st.pauseAt
            ? 'real wobbles are tiny - drawn huge here'
            : (committed ? 'a steady wobble needs a steady puller' : 'twenty-four ticks of patient watching');
    }
  } else if (st.scene === 'compare') {
    const sc = 6 * DS;
    const pa = starPos(scene.a, scene.marksA.length), pb = starPos(scene.b, scene.marksB.length);
    const narrowCard = SW < 330; // narrow cards: short labels so the two never overlap
    const labA = narrowCard ? 'light puller' : 'a light hidden puller';
    const labB = narrowCard ? 'heavy puller' : 'a heavy hidden puller';
    sctx.save(); sctx.font = '600 14px system-ui, sans-serif';
    const wa = sctx.measureText(labA).width, wb = sctx.measureText(labB).width;
    sctx.restore();
    if (box.k < 1) {
      // extreme sliver: smaller rings at the ref centre, labels yield - the
      // size contrast carries the lesson on its own
      const sc5 = 5;
      const off = Math.min(90, SW * 0.24);
      const ax = box.cx - off, bx = box.cx + off, cyy = box.cy;
      drawMarks(scene.marksA, ax, cyy, sc5, 510);
      drawMarks(scene.marksB, bx, cyy, sc5, 520);
      drawStarArt(ax + pa.x * sc5, cyy + pa.y * sc5, 530);
      drawStarArt(bx + pb.x * sc5, cyy + pb.y * sc5, 531);
    } else if (box.availH < 260) {
      // short stage: side by side, labels under the circles
      const off = Math.min(90, SW * 0.24);
      const ax = box.cx - off, bx = box.cx + off, cyy = box.cy - 4;
      drawMarks(scene.marksA, ax, cyy, sc, 510);
      drawMarks(scene.marksB, bx, cyy, sc, 520);
      drawStarArt(ax + pa.x * sc, cyy + pa.y * sc, 530);
      drawStarArt(bx + pb.x * sc, cyy + pb.y * sc, 531);
      const rMaxAB = Math.max(scene.a && scene.a.starR ? scene.a.starR : 4, scene.b && scene.b.starR ? scene.b.starR : 4) * sc + 6;
      const ly = Math.min(cyy + rMaxAB + 18, box.availH - 2);
      inkText(sctx, labA, Math.max(8, ax - wa / 2), ly, 14, palette.sky);
      noteText('labA', labA, Math.max(8, ax - wa / 2), ly, 14);
      inkText(sctx, labB, Math.min(SW - 8 - wb, bx - wb / 2), ly, 14, palette.coralInk);
      noteText('labB', labB, Math.min(SW - 8 - wb, bx - wb / 2), ly, 14);
    } else {
      const cyA = box.cy - 30 * DS, cyB = box.cy + 34 * DS;
      drawMarks(scene.marksA, box.cx, cyA, sc, 510);
      drawMarks(scene.marksB, box.cx, cyB, sc, 520);
      drawStarArt(box.cx + pa.x * sc, cyA + pa.y * sc, 530);
      drawStarArt(box.cx + pb.x * sc, cyB + pb.y * sc, 531);
      inkText(sctx, labA, SW - 16 - wa, cyA - 24, 14, palette.sky);
      noteText('labA', labA, SW - 16 - wa, cyA - 24, 14);
      const rB = (scene.b && scene.b.starR ? scene.b.starR * sc : 24) + 8;
      const lby = Math.min(cyB + rB + 14, box.availH + 6);
      inkText(sctx, labB, SW - 16 - wb, lby, 14, palette.coralInk);
      noteText('labB', labB, SW - 16 - wb, lby, 14);
    }
    msg = scene.compared
      ? (committed ? 'Same star - heavier puller, wider circle.' : 'Two circles, side by side.')
      : 'Two stars, two hidden pullers. Compare them.';
    caption = scene.compared && committed
      ? "the wobble's size weighs the puller"
      : 'two pullers, two circles - look closely';
  } else if (st.scene === 'transferScene') {
    // a flagpole, a flag, and wind you cannot see
    const sliverT = box.k < 1;
    // extreme sliver (dock tall, stage a slit): micro-composition hugging the
    // ref centre so the whole scene lands between message and caption
    const groundY = sliverT ? box.cy + 22 : Math.min(box.cy + 46, box.hArt - 40);
    const poleH = sliverT ? 30 : Math.max(64, Math.min(108 * Math.min(DS, 1.4), box.hArt - 112));
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
    inkLine(sctx, 16, groundY, SW - 16, groundY, 600, 0.8);
    sctx.restore();
    const poleX = box.cx - 30;
    inkLine(sctx, poleX, groundY, poleX, groundY - poleH, 601, 0.5);
    noteRect('poleArt', poleX - 2, groundY - poleH + 22, poleX + 2, groundY);
    // the flag: waves when the gust passes; breathes very slightly at rest
    const flap = scene.gusted ? Math.sin(scene.gustT * 9) * 8 : Math.sin(scene.idle * 1.2) * 1.6;
    sctx.save();
    sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.7;
    sctx.fillStyle = scene.gusted ? palette.coral : palette.paper;
    sctx.beginPath();
    sctx.moveTo(poleX, groundY - poleH + 2);
    sctx.lineTo(poleX + 34 * Math.min(DS, 1.4), groundY - poleH + 10 * Math.min(DS, 1.4) + flap * Math.min(DS, 1.4));
    sctx.lineTo(poleX, groundY - poleH + 20 * Math.min(DS, 1.4));
    sctx.closePath(); sctx.fill(); sctx.stroke();
    sctx.restore();
    noteRect('flagArt', poleX, groundY - poleH, poleX + 36 * Math.min(DS, 1.4), groundY - poleH + 22 * Math.min(DS, 1.4));
    // the wind, drawn honestly: dashed and labelled invisible
    if (scene.gusted) {
      sctx.save();
      sctx.strokeStyle = palette.sky; sctx.lineWidth = 1.4; sctx.setLineDash([3, 5]);
      for (let i = 0; i < 3; i++) {
        const wy = groundY - poleH + 12 + i * (sliverT ? 10 : 16);
        const off = Math.sin(scene.gustT * 5 + i) * 10;
        inkLine(sctx, 28 + off, wy, poleX - 12 + off, wy + 3, 610 + i, 2.2);
      }
      sctx.setLineDash([]); sctx.restore();
      if (!sliverT && !(SW < 300 && innerWidth >= 560)) { // landscape phone card (<300 wide): the message already says the wind is invisible; the label would crowd the flag
        const wly = Math.max(STAGE_TOP + 8, groundY - poleH + 8);
        const wlab = committed ? 'wind (invisible)' : 'the gust';
        inkText(sctx, wlab, 24, wly, 14, palette.sky);
        noteText('windLab', wlab, 24, wly, 14);
      }
    }
    if (!sliverT) {
      sctx.save(); sctx.font = '600 14px system-ui, sans-serif';
      const flw = sctx.measureText(committed ? 'the flag (you CAN see this)' : 'the flag').width; sctx.restore();
      const flx = Math.max(12, Math.min(poleX - 6, SW - 12 - flw)); // narrow stages: slide the label back inside the card
      const flab = committed ? 'the flag (you CAN see this)' : 'the flag';
      inkText(sctx, flab, flx, groundY + 20, 14);
      noteText('flagLab', flab, flx, groundY + 20, 14);
    }
    msg = scene.gusted
      ? (committed ? 'The wind is invisible. The flag is not.' : 'You made a gust. Look at the flag.')
      : 'A still flag. The air is invisible.'; // r8.4 (your call): descriptive, never instructive
    caption = committed ? (SW < 300 ? 'what the invisible pushes' : 'watch what the invisible pushes') : 'a still flag, then a gust'; // r8.3: one line in the band card
  }

  if (artTf) { sctx.restore(); artTf = null; }
  if (msg) fitCaption('message', msg, 16, 26, 14);
  fitCaption('caption', caption, 16, box.availH + 24, 14, box.availH + (innerWidth <= 420 ? 48 : 30));
  markActed();
}

function drawCover(box) {
  const t = scene ? scene.t : 0;
  // round 3 recompose (gate Nov 21): the subject fills the card - a modeled
  // observatory (dome + real telescope) on a hill that extends to the panel
  // bottom at every ratio. The signature mechanics stay: the star rides its
  // wobble circle leaving a fading trail of observation marks, the unseen
  // planet rides the big circle opposite as a ghost disc.
  const top = STAGE_TOP + 6;
  const groundY = Math.min(box.availH - 26, box.availH * 0.6);
  const s = Math.max(0.7, Math.min(3.6, Math.min((SW - 70) / 170, (groundY - top) / 100)));
  const cx = SW / 2 + 20 * s; // nudge right; the observatory breathes at left
  const cy = top + (groundY - top) / 2 - 6 * s;
  const r = 26 * s;   // the star's wobble circle (seen)
  const R = 48 * s;   // the hidden planet's circle (unseen)
  const a = t * 0.45;
  // night sky down to the hill
  const sky = sctx.createLinearGradient(0, 0, 0, groundY + 4);
  sky.addColorStop(0, '#161d36'); sky.addColorStop(0.7, '#232b4e'); sky.addColorStop(1, '#3a3a5e');
  sctx.save(); sctx.fillStyle = sky;
  sctx.beginPath(); sctx.rect(0, 0, SW, groundY + 4); sctx.fill(); sctx.restore();
  // pale field stars: the patient sky the whole story is about watching
  sctx.save(); sctx.strokeStyle = '#e9e4f2'; sctx.fillStyle = '#e9e4f2';
  for (let i = 0; i < 24; i++) {
    const x = 14 + hash(900 + i) * (SW - 28);
    const y = STAGE_TOP - 32 + hash(940 + i) * Math.max(10, groundY - STAGE_TOP + 20);
    sctx.globalAlpha = 0.3 + 0.5 * hash(985 + i) * (reducedMotion ? 1 : (0.55 + 0.45 * Math.sin(t * 0.9 + hash(980 + i) * 6.3)));
    if (hash(955 + i) > 0.72) {
      sctx.lineWidth = 1.1;
      sctx.beginPath(); sctx.moveTo(x - 2.2, y); sctx.lineTo(x + 2.2, y);
      sctx.moveTo(x, y - 2.2); sctx.lineTo(x, y + 2.2); sctx.stroke();
    } else { sctx.beginPath(); sctx.arc(x, y, 0.8 + hash(990 + i) * 0.9, 0, 7); sctx.fill(); }
  }
  sctx.restore();
  // the hill band, then the foreground slope filling the panel below it
  sctx.save();
  sctx.fillStyle = '#221c33';
  sctx.beginPath();
  sctx.moveTo(0, groundY - 3);
  sctx.quadraticCurveTo(cx - R - 30 * s, groundY - 12 * s, cx - R - 8 * s, groundY - 3);
  sctx.quadraticCurveTo(cx, groundY + 1.5, SW, groundY - 4);
  sctx.lineTo(SW, groundY + 4); sctx.lineTo(0, groundY + 4); sctx.closePath(); sctx.fill();
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.6;
  sctx.beginPath();
  sctx.moveTo(16, groundY);
  sctx.quadraticCurveTo(cx - R - 30 * s, groundY - 7 * s, cx - R - 8 * s, groundY - 2 * s);
  sctx.quadraticCurveTo(cx, groundY + 1.5, SW - 16, groundY);
  sctx.stroke();
  sctx.restore();
  if (groundY < box.availH - 2) {
    const fg = sctx.createLinearGradient(0, groundY, 0, box.availH);
    fg.addColorStop(0, '#28223c'); fg.addColorStop(1, '#161124');
    sctx.save(); sctx.fillStyle = fg;
    sctx.beginPath(); sctx.rect(0, groundY, SW, box.availH - groundY); sctx.fill();
    // starlight sheen pooling under the wobble system
    const sheen = sctx.createRadialGradient(cx, groundY + 2, 2, cx, groundY + 2, R * 1.4);
    sheen.addColorStop(0, 'rgba(255,214,150,0.1)'); sheen.addColorStop(1, 'rgba(255,214,150,0)');
    sctx.fillStyle = sheen;
    sctx.beginPath(); sctx.ellipse(cx, groundY + 3, R * 1.4, Math.max(6, 10 * s), 0, 0, 7); sctx.fill();
    // a footpath up to the observatory, stones scattered on the slope
    sctx.strokeStyle = 'rgba(233,226,212,0.14)'; sctx.lineWidth = Math.max(1.2, 2 * s);
    sctx.beginPath();
    sctx.moveTo(cx - R - 34 * s, groundY + 2);
    sctx.quadraticCurveTo(cx - R - 10 * s, groundY + (box.availH - groundY) * 0.5, cx - R + 6 * s, box.availH);
    sctx.stroke();
    sctx.fillStyle = '#2f2946';
    for (let i = 0; i < 6; i++) {
      const px = 20 + hash(600 + i) * (SW - 40), py = groundY + 8 + hash(640 + i) * (box.availH - groundY - 16);
      sctx.beginPath(); sctx.ellipse(px, py, 2 + hash(660 + i) * 3.5, 1.4 + hash(680 + i) * 1.8, 0, 0, 7); sctx.fill();
    }
    sctx.restore();
  }
  // the big unseen orbit: pale, present but ghostly
  sctx.save();
  sctx.strokeStyle = '#a9c3de'; sctx.globalAlpha = 0.55; sctx.setLineDash([3, 6]); sctx.lineWidth = Math.max(1.1, 1.4 * s);
  inkCircle(sctx, cx, cy, R, 690, 0.9);
  sctx.setLineDash([]); sctx.restore();
  // the fading trail of observation marks along the wobble circle - small
  // dots now, so the mark language does not shout over the star
  sctx.save();
  for (let i = 1; i <= 12; i++) {
    const am = a - i * 0.19;
    const px = cx + Math.cos(am) * r, py = cy + Math.sin(am) * r;
    sctx.globalAlpha = Math.max(0.14, 0.8 - i * 0.055);
    sctx.fillStyle = palette.coral;
    sctx.beginPath(); sctx.arc(px, py, Math.max(1, 1.7 * s), 0, 7); sctx.fill();
  }
  sctx.restore();
  // the wobble circle itself: warm and clear against the night
  sctx.save();
  sctx.strokeStyle = palette.coral; sctx.globalAlpha = 0.9; sctx.setLineDash([3, 4]); sctx.lineWidth = Math.max(1.1, 1.5 * s);
  inkCircle(sctx, cx, cy, r, 700, 0.6);
  sctx.setLineDash([]); sctx.restore();
  // the star, alive on its circle: a warm modeled disc with glow and rays
  const sx = cx + Math.cos(a) * r, sy = cy + Math.sin(a) * r;
  const starR = 12 * s;
  const sg = sctx.createRadialGradient(sx, sy, starR * 0.4, sx, sy, starR * 2.6);
  sg.addColorStop(0, 'rgba(255,214,150,0.55)'); sg.addColorStop(1, 'rgba(255,214,150,0)');
  sctx.save(); sctx.fillStyle = sg;
  sctx.beginPath(); sctx.arc(sx, sy, starR * 2.6, 0, 7); sctx.fill(); sctx.restore();
  sctx.save(); sctx.strokeStyle = 'rgba(255,226,170,0.8)'; sctx.lineWidth = Math.max(1, 1.1 * s); sctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const aa = i * Math.PI / 2 + 0.4;
    sctx.beginPath();
    sctx.moveTo(sx + Math.cos(aa) * starR * 1.25, sy + Math.sin(aa) * starR * 1.25);
    sctx.lineTo(sx + Math.cos(aa) * starR * 1.75, sy + Math.sin(aa) * starR * 1.75);
    sctx.stroke();
  }
  sctx.restore();
  const sb = sctx.createRadialGradient(sx - starR * 0.3, sy - starR * 0.35, starR * 0.1, sx, sy, starR);
  sb.addColorStop(0, '#fff6e2'); sb.addColorStop(0.55, '#f7c98e'); sb.addColorStop(1, palette.coral);
  sctx.save(); sctx.fillStyle = sb;
  sctx.beginPath(); sctx.arc(sx, sy, starR, 0, 7); sctx.fill(); sctx.restore();
  // the hidden planet rides the big circle on the OPPOSITE side: a ghost
  // disc with a night side and a faint lit limb, its question breathing soft
  const qx = cx + Math.cos(a + Math.PI) * R, qy = cy + Math.sin(a + Math.PI) * R;
  sctx.save();
  const qp = sctx.createRadialGradient(qx - 3 * s, qy - 3 * s, 1, qx, qy, 10 * s);
  qp.addColorStop(0, 'rgba(120,130,170,0.55)'); qp.addColorStop(1, 'rgba(60,58,88,0.45)');
  sctx.fillStyle = qp;
  sctx.beginPath(); sctx.arc(qx, qy, 9.5 * s, 0, 7); sctx.fill();
  sctx.strokeStyle = '#8f9cc4'; sctx.globalAlpha = 0.55; sctx.lineWidth = Math.max(1, 1.1 * s);
  sctx.beginPath(); sctx.arc(qx, qy, 9.5 * s, -2.4, 0.6); sctx.stroke();
  sctx.restore();
  sctx.save();
  sctx.globalAlpha = 0.5 + (reducedMotion ? 0 : Math.sin(t * 1.1) * 0.15);
  const qSize = Math.max(14, 17 * s); // the badge glyph keeps the 14px floor at every width (gate Nov 22)
  inkText(sctx, '?', qx - 4.5 * (qSize / 17), qy + 6 * (qSize / 17), qSize, '#f0b49a');
  sctx.restore();
  // the observatory: a dome with an open slit on the hill, and a real
  // telescope beside it - shaded tube, dew shield, finder, mount, tripod -
  // aimed at the star
  const dx = cx - R - 44 * s, dy = groundY - 1.5 * s;
  sctx.save();
  // dome base + hemisphere
  sctx.fillStyle = '#38334e';
  sctx.beginPath(); sctx.rect(dx - 13 * s, dy - 10 * s, 26 * s, 10 * s); sctx.fill();
  sctx.strokeStyle = palette.ink; sctx.lineWidth = Math.max(1.1, 1.5 * s);
  sctx.beginPath(); sctx.rect(dx - 13 * s, dy - 10 * s, 26 * s, 10 * s); sctx.stroke();
  const dg = sctx.createLinearGradient(dx - 13 * s, dy - 26 * s, dx + 13 * s, dy - 8 * s);
  dg.addColorStop(0, '#8e8ab0'); dg.addColorStop(0.5, '#6b6690'); dg.addColorStop(1, '#46416a');
  sctx.fillStyle = dg;
  sctx.beginPath(); sctx.arc(dx, dy - 10 * s, 13 * s, Math.PI, 0); sctx.closePath(); sctx.fill();
  sctx.beginPath(); sctx.arc(dx, dy - 10 * s, 13 * s, Math.PI, 0); sctx.closePath(); sctx.stroke();
  // the open slit, turned toward the star, warm inside
  const slitA = Math.atan2(sy - (dy - 16 * s), sx - dx);
  sctx.save(); sctx.translate(dx, dy - 10 * s); sctx.rotate(slitA + Math.PI / 2);
  sctx.fillStyle = '#1d1830';
  sctx.beginPath(); sctx.rect(-2.6 * s, -13.5 * s, 5.2 * s, 13.5 * s); sctx.fill();
  sctx.fillStyle = 'rgba(255,214,150,0.5)';
  sctx.beginPath(); sctx.rect(-2.6 * s, -6 * s, 5.2 * s, 2.2 * s); sctx.fill();
  sctx.restore();
  // a small lit window on the base
  sctx.fillStyle = 'rgba(255,214,150,0.75)';
  sctx.beginPath(); sctx.rect(dx + 5 * s, dy - 6.5 * s, 3.4 * s, 4 * s); sctx.fill();
  sctx.restore();
  // the telescope, in front of the dome on its own tripod
  const tx = cx - R - 18 * s, ty = groundY - 1.5 * s;
  const aim = Math.atan2(sy - (ty - 17 * s), sx - tx);
  sctx.save();
  sctx.strokeStyle = '#e6dcc8'; sctx.lineWidth = Math.max(1.3, 2 * s); sctx.lineCap = 'round';
  // tripod legs with spread and feet
  inkLine(sctx, tx, ty - 10 * s, tx - 8.5 * s, ty, 910, 0.2);
  inkLine(sctx, tx, ty - 10 * s, tx + 8.5 * s, ty, 911, 0.2);
  inkLine(sctx, tx, ty - 10 * s, tx + 1.5 * s, ty, 912, 0.2);
  // mount head + slow-motion rod
  sctx.fillStyle = '#e6dcc8';
  sctx.beginPath(); sctx.arc(tx, ty - 11.5 * s, 3 * s, 0, 7); sctx.fill();
  // the tube: shaded body, dew shield, finder scope, eyepiece
  sctx.translate(tx, ty - 11.5 * s); sctx.rotate(aim);
  const tg = sctx.createLinearGradient(0, -4 * s, 0, 4 * s);
  tg.addColorStop(0, '#575176'); tg.addColorStop(0.45, '#3a3452'); tg.addColorStop(1, '#262142');
  sctx.fillStyle = tg;
  sctx.beginPath(); sctx.rect(-6 * s, -3.6 * s, 26 * s, 7.2 * s); sctx.fill(); sctx.stroke();
  // dew shield at the front, slightly wider
  sctx.fillStyle = '#2e2948';
  sctx.beginPath(); sctx.rect(19 * s, -4.3 * s, 4.5 * s, 8.6 * s); sctx.fill(); sctx.stroke();
  // finder scope on top
  sctx.lineWidth = Math.max(1, 1.2 * s);
  sctx.beginPath(); sctx.rect(2 * s, -6.3 * s, 8 * s, 2.4 * s); sctx.fill(); sctx.stroke();
  // eyepiece at the back
  sctx.beginPath(); sctx.rect(-8.4 * s, -1.8 * s, 2.6 * s, 3.6 * s); sctx.fill(); sctx.stroke();
  // the lens catches the starlight
  sctx.fillStyle = palette.coral; sctx.globalAlpha = 0.9;
  sctx.beginPath(); sctx.arc(22.6 * s, 0, 2.2 * s, 0, 7); sctx.fill();
  sctx.restore();
  // one combined mark for the whole moving composition (internal overlaps are
  // the point: the star rides its trail); it must clear the fixed text
  const rr = R + 16 * s;
  noteRect('coverArt', cx - rr, cy - rr, cx + rr, cy + rr);
  fitCaption('caption', 'find what you cannot see', 16, box.availH + 24, 14);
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
  if (st.scene === 'watch') {
    if (!scene._mkT || scene.t - scene._mkT > 0.18) {
      scene._mkT = scene.t;
      scene.marks.push(starPos(scene.sys, scene.marks.length));
      const pauseNow = st.pauseAt && scene.phase === 'a' && scene.marks.length >= st.pauseAt;
      if (scene.marks.length >= scene.target || pauseNow) {
        scene.playing = false;
        if (pauseNow) buildDock();
        if (scene.reveal && scene.marks.length >= scene.target) { scene.revealed = true; buildDock(); }
      }
    }
  } else if (st.scene === 'compare') {
    if (!scene._mkT || scene.t - scene._mkT > 0.16) {
      scene._mkT = scene.t;
      scene.marksA.push(starPos(scene.a, scene.marksA.length));
      scene.marksB.push(starPos(scene.b, scene.marksB.length));
      if (scene.marksA.length >= 24) {
        scene.playing = false; scene.compared = true;
      }
    }
  } else if (st.scene === 'transferScene') {
    scene.gustT += dt;
    if (scene.t > 1.6) { scene.playing = false; }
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
  const st = STEPS[journey.step];
  if (st.scene === 'watch') {
    while (scene.marks.length < scene.target) {
      scene.marks.push(starPos(scene.sys, scene.marks.length));
    }
    if (scene.reveal) scene.revealed = true;
  } else if (st.scene === 'compare') {
    while (scene.marksA.length < 24) {
      scene.marksA.push(starPos(scene.a, scene.marksA.length));
      scene.marksB.push(starPos(scene.b, scene.marksB.length));
    }
    scene.compared = true;
  } else if (st.scene === 'transferScene') { scene.gusted = true; scene.gustT = 0.7; }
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
    // r8.2 (Gate 3W): no 'Answer below' label - the cards themselves are the
    // affordance. Spent scene controls still leave (hidden-not-disabled).
    [...dock.querySelectorAll('button')].forEach((b) => { b.classList.add('gone'); b.tabIndex = -1; });
  }
}
function buildDock() {
  const dock = $('scene-dock');
  dock.innerHTML = '';
  if (!scene) return;
  const st = STEPS[journey.step];
  if (st.scene === 'watch') {
    const done = scene.marks.length >= scene.target;
    const paused = st.pauseAt && scene.phase === 'a' && scene.marks.length >= st.pauseAt;
    if (done) {
      dock.appendChild(dockButton('Watch again', () => {
        scene.marks = []; scene.phase = 'a'; scene.revealed = false; scene._mkT = null;
        startLoop();
      }, { pressed: true }));
    } else if (paused) {
      dock.appendChild(dockButton('Keep watching', () => {
        scene.phase = 'b'; startLoop();
      }));
    } else if (scene.marks.length === 0) {
      const label = st.reveal ? 'Show the puller' : st.pauseAt ? 'Watch 3 ticks' : `Watch ${scene.target} ticks`;
      dock.appendChild(dockButton(label, () => startLoop()));
    } else {
      dock.appendChild(dockButton('Watch the rest', () => startLoop()));
    }
  } else if (st.scene === 'compare') {
    dock.appendChild(dockButton(scene.compared ? 'Compare again' : 'Compare them', () => {
      scene.marksA = []; scene.marksB = []; scene.compared = false; scene._mkT = null;
      startLoop();
    }, { pressed: scene.compared }));
  } else if (st.scene === 'transferScene') {
    dock.appendChild(dockButton(scene.gusted ? 'Make another gust' : 'Make a gust', () => {
      scene.gusted = true; scene.gustT = 0;
      startLoop();
    }, { pressed: scene.gusted }));
  }
  finishDock(dock);
}


/* ---------- visual choice cards (Dec 5: no text multiple-choice) ----------
   Each MCQ option is a small ink drawing the learner taps; the full sentence
   stays only as the aria-label. Deterministic seeded strokes, house palette. */
function drawChoiceArt(canvas, key) {
  const ctx = canvas.getContext('2d');
  const W = 150, H = 100;
  ctx.setTransform(2, 0, 0, 2, 0, 0); // 300x200 backing store, 150x100 art space
  ctx.clearRect(0, 0, W, H);
  const C = palette;
  const seed0 = 700 + key.length * 13;
  const dots = (pts, r, color, alpha) => {
    ctx.save(); ctx.fillStyle = color || C.coral; if (alpha !== undefined) ctx.globalAlpha = alpha;
    pts.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); });
    ctx.restore();
  };
  const star = (x, y, r) => {
    ctx.save(); ctx.fillStyle = C.coral; ctx.globalAlpha = 0.14;
    ctx.beginPath(); ctx.arc(x, y, (r || 7) + 5, 0, 7); ctx.fill(); ctx.restore();
    ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6;
    inkCircle(ctx, x, y, r || 7, seed0 + 1, 0.7); ctx.restore();
  };
  const qmark = (x, y, size, color) => {
    ctx.save(); ctx.font = `700 ${size || 18}px system-ui, sans-serif`;
    ctx.fillStyle = color || C.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', x, y); ctx.restore();
  };
  const sparkle = (x, y, r, color) => {
    ctx.save(); ctx.strokeStyle = color || C.coral; ctx.lineWidth = 1.5;
    inkLine(ctx, x - r, y, x + r, y, x + y, 0.3); inkLine(ctx, x, y - r, x, y + r, x - y, 0.3);
    ctx.restore();
  };
  const ring = (x, y, r, n, dash) => {
    ctx.save(); ctx.strokeStyle = C.coral; ctx.lineWidth = 1.4;
    if (dash) ctx.setLineDash([3, 4]);
    inkCircle(ctx, x, y, r, seed0 + 3, 0.9);
    ctx.setLineDash([]);
    if (n) dots(Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return [x + Math.cos(a) * r, y + Math.sin(a) * r];
    }), 2.2);
    ctx.restore();
  };
  const ellipseDots = (x, y, rx, ry, n) => dots(Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [x + Math.cos(a) * rx, y + Math.sin(a) * ry];
  }), 2.2);
  const flag = (x, y, magic) => {
    ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
    inkLine(ctx, x, y - 32, x, y + 30, seed0 + 5, 0.5); // pole
    ctx.restore();
    ctx.save(); ctx.fillStyle = C.coral; ctx.globalAlpha = magic ? 0.45 : 0.8;
    ctx.beginPath(); ctx.moveTo(x, y - 32);
    ctx.quadraticCurveTo(x + 16, y - 38, x + 30, y - 30);
    ctx.quadraticCurveTo(x + 16, y - 22, x, y - 24);
    ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(x, y - 32);
    ctx.quadraticCurveTo(x + 16, y - 38, x + 30, y - 30);
    ctx.quadraticCurveTo(x + 16, y - 22, x, y - 24);
    ctx.stroke(); ctx.restore();
  };
  const wind = (x, y) => {
    ctx.save(); ctx.strokeStyle = C.sky; ctx.lineWidth = 1.4;
    inkLine(ctx, x, y, x + 22, y - 3, seed0 + 7, 1.2);
    inkLine(ctx, x + 3, y + 9, x + 25, y + 6, seed0 + 8, 1.2);
    ctx.restore();
  };
  switch (key) {
    case 'pile': {
      star(75, 50);
      dots(Array.from({ length: 8 }, (_, i) => [75 + (hash(seed0 + i) - 0.5) * 14, 50 + (hash(seed0 + 40 + i) - 0.5) * 14]), 2.4);
      break;
    }
    case 'drift': {
      star(38, 56);
      dots(Array.from({ length: 8 }, (_, i) => [48 + i * 10, 54 - i * 2.6 + (hash(seed0 + i) - 0.5) * 3]), 2.2);
      break;
    }
    case 'scatter': {
      star(75, 50);
      dots(Array.from({ length: 8 }, (_, i) => [22 + hash(seed0 + i * 3) * 106, 18 + hash(seed0 + i * 7) * 64]), 2.2);
      break;
    }
    case 'pulled': {
      star(62, 54);
      ring(62, 54, 26, 0, true);
      // arrowhead on the ring: around and around, on time
      ctx.save(); ctx.strokeStyle = C.coral; ctx.lineWidth = 1.6;
      const ax = 62 + Math.cos(-0.7) * 26, ay = 54 + Math.sin(-0.7) * 26;
      inkLine(ctx, ax - 7, ay - 2, ax, ay, seed0 + 9, 0.3);
      inkLine(ctx, ax - 2, ay - 7, ax, ay, seed0 + 10, 0.3);
      ctx.restore();
      ctx.save(); ctx.strokeStyle = C.coralInk; ctx.lineWidth = 1.2; ctx.setLineDash([2, 3]);
      inkLine(ctx, 62 + 26 * 0.7, 54 - 26 * 0.7, 116, 26, seed0 + 11, 0.6);
      ctx.setLineDash([]); ctx.restore();
      dots([[116, 26]], 4.5, C.coral);
      qmark(128, 16, 13, C.coralInk);
      break;
    }
    case 'broken': {
      star(75, 50);
      ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(69, 40); ctx.lineTo(76, 47); ctx.lineTo(71, 53); ctx.lineTo(79, 60); ctx.stroke();
      ctx.restore();
      ctx.save(); ctx.strokeStyle = C.coral; ctx.lineWidth = 1.4;
      [[50, 28, 38, 18], [100, 26, 112, 16], [46, 72, 34, 82], [104, 74, 116, 84]].forEach(([a, b, c, d], i) => inkLine(ctx, a, b, c, d, seed0 + 12 + i, 0.6));
      ctx.restore();
      dots([[36, 17], [114, 15], [32, 84], [118, 86]], 2.2);
      break;
    }
    case 'telescope': {
      ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 2.2;
      inkLine(ctx, 52, 62, 96, 40, seed0 + 13, 0.5); // tube
      ctx.lineWidth = 1.6;
      inkLine(ctx, 66, 58, 58, 84, seed0 + 14, 0.5); // tripod legs
      inkLine(ctx, 74, 55, 82, 84, seed0 + 15, 0.5);
      ctx.restore();
      dots([[96, 40]], 3.2, C.ink);
      ctx.save(); ctx.strokeStyle = C.sky; ctx.lineWidth = 1.4; // shaky arcs
      ctx.beginPath(); ctx.arc(104, 30, 8, -0.6, 0.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(110, 24, 13, -0.6, 0.9); ctx.stroke();
      ctx.restore();
      break;
    }
    case 'startells': {
      star(75, 50);
      ring(75, 50, 27, 12, false);
      break;
    }
    case 'guess': {
      ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.8;
      inkCircle(ctx, 75, 46, 24, seed0 + 16, 0.8);
      inkLine(ctx, 61, 74, 89, 74, seed0 + 17, 0.5); // base
      inkLine(ctx, 65, 78, 85, 78, seed0 + 18, 0.5);
      ctx.restore();
      qmark(75, 48, 22);
      sparkle(102, 22, 4); sparkle(50, 20, 3);
      break;
    }
    case 'secret': {
      ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(75, 42, 12, Math.PI, 0); ctx.stroke(); // shackle
      ctx.strokeRect ? null : null;
      ctx.restore();
      ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
      const bx = 57, by = 42, bw = 36, bh = 30;
      ctx.beginPath();
      ctx.moveTo(bx + 5, by); ctx.lineTo(bx + bw - 5, by);
      ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + 5);
      ctx.lineTo(bx + bw, by + bh - 5);
      ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - 5, by + bh);
      ctx.lineTo(bx + 5, by + bh);
      ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - 5);
      ctx.lineTo(bx, by + 5);
      ctx.quadraticCurveTo(bx, by, bx + 5, by);
      ctx.stroke(); ctx.restore();
      dots([[75, 56]], 3, C.ink);
      ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6;
      inkLine(ctx, 75, 59, 75, 65, seed0 + 19, 0.2); ctx.restore();
      break;
    }
    case 'bigheavy': {
      ellipseDots(68, 44, 44, 26, 12);
      star(68, 44, 5);
      dots([[126, 76]], 9, C.coral, 0.85);
      break;
    }
    case 'tinyheavy': {
      ring(60, 44, 13, 8, false);
      star(60, 44, 5);
      dots([[118, 76]], 9, C.coral, 0.85);
      break;
    }
    case 'canttell': {
      ring(42, 44, 12, 8, false);
      ring(88, 44, 19, 10, false);
      qmark(65, 82, 16);
      break;
    }
    case 'manymarks': {
      star(75, 48, 5);
      ring(75, 48, 28, 18, false);
      break;
    }
    case 'firstmark': {
      star(75, 48);
      dots([[75, 48]], 3.4);
      break;
    }
    case 'neverdots': {
      dots([[52, 40], [78, 52], [60, 68]], 2.6);
      ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 2.2;
      inkLine(ctx, 42, 30, 92, 76, seed0 + 20, 0.8);
      inkLine(ctx, 92, 30, 42, 76, seed0 + 21, 0.8);
      ctx.restore();
      break;
    }
    case 'flag': {
      flag(62, 52, false);
      wind(16, 40);
      break;
    }
    case 'cantknow': {
      ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(45, 50); ctx.quadraticCurveTo(75, 26, 105, 50);
      ctx.quadraticCurveTo(75, 74, 45, 50); ctx.closePath(); ctx.stroke();
      ctx.restore();
      dots([[75, 50]], 6, C.ink);
      ctx.save(); ctx.strokeStyle = C.coralInk; ctx.lineWidth = 2.4;
      inkLine(ctx, 48, 74, 102, 26, seed0 + 22, 0.6);
      ctx.restore();
      break;
    }
    case 'magic': {
      flag(56, 56, true);
      sparkle(98, 30, 5); sparkle(112, 52, 3.5); sparkle(92, 66, 4);
      break;
    }
    default: {
      qmark(75, 50, 20);
    }
  }
  // the chosen marker is the CSS badge on the card, not ink on the art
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
if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => alignPreTapSheet());
function alignPreTapSheet() {
  const sheet = $('sheet');
  if (!sheet || getComputedStyle(sheet).display === 'contents') return;
  if ($('workshop').classList.contains('settled')) return;
  const q = document.querySelector('#answers .question');
  if (!q) return; // scene zone renders no chips (Nov 20) - the question is the last row
  const copyEl = $('step-copy');
  if (copyEl) copyEl.style.display = ''; // each step re-earns its copy; it yields again below if it cannot fit
  /* Gate ruling (SS r2.6 + Nov 20 livecheck): at rest the heading sits fully below
     the card, the question is fully visible and clears the bar, and the fold falls
     in clear space - no text line crosses a scrollport edge. The scene zone renders
     no answer chips, so the question is the last row the fold must clear.
     Model: rest at scroll 0 (heading always at the port top, fully visible), and
     end the scrollport in the clear space below the question (--sheetB). Rows past
     the fold are clipped whole, never sliced. */
  const prev = sheet.scrollTop;
  const bar = $('journey-controls').getBoundingClientRect().top;
  const applyFold = (margin) => {
    sheet.scrollTop = 0;
    const portBottom = Math.min(bar - margin, q.getBoundingClientRect().bottom + 3);
    sheet.style.setProperty('--sheetB', Math.max(96, Math.round(innerHeight - portBottom)) + 'px');
  };
  applyFold(8);
  // mandatory check: heading + question fully inside the port
  // (copy may be display:none on short screens - only visible rows count.)
  const okRow = (el) => { const b = el.getBoundingClientRect(); const p = sheet.getBoundingClientRect(); return b.top >= p.top - 1 && b.bottom <= p.bottom + 1; };
  let must = [$('step-title'), $('step-copy'), q].filter((el) => el && el.getBoundingClientRect().height > 0);
  if (!must.every(okRow) && copyEl && copyEl.getBoundingClientRect().height > 0) {
    // copy yields when it cannot fit (same trade as the short-band CSS yield):
    // heading + question fully visible is the minimum (gate r2.6).
    copyEl.style.display = 'none';
    applyFold(8);
    must = [$('step-title'), q].filter((el) => el && el.getBoundingClientRect().height > 0);
  }
  if (!must.every(okRow)) applyFold(1); // tight-margin retry: fold one row higher
  if (!must.every(okRow)) {
    // content taller than the port at this viewport: last resort, end the port at
    // the bar itself and settle at the smallest scroll that keeps title + q whole
    sheet.style.setProperty('--sheetB', Math.max(96, Math.round(innerHeight - bar)) + 'px');
    const E2 = sheet.getBoundingClientRect().top;
    const sMin = Math.max(0, Math.ceil(q.getBoundingClientRect().bottom - bar - 1));
    const sMax = Math.floor($('step-title').getBoundingClientRect().top - E2 + 1);
    if (sMin <= sMax) sheet.scrollTop = sMin; else sheet.scrollTop = Math.max(0, sMax);
  } else {
    sheet.scrollTop = 0;
  }
  if (Math.abs(sheet.scrollTop - prev) > 1) sheet.dispatchEvent(new Event('scroll'));
}
let lastZone = '';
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
  $('step-title').textContent = (zone.active === 'scene' && st.preTitle) ? st.preTitle : st.title; // commit-before-reveal: a preTitle never presupposes what the watch will show
  const isTransfer = !!st.transfer;
  $('step-copy').textContent = isTransfer
    ? 'You cannot see the air. You can see what it pushes.' // r8.2: descriptive, never instructive
    : st.copy;
  const box = $('answers');
  box.innerHTML = '';
  answerEls.length = 0;
  const q = isTransfer ? transfer : st.question ? questions[st.question] : null;
  if (q) {
    const h = document.createElement('p');
    h.className = 'question';
    h.textContent = (zone.active === 'scene' && q.pre) ? q.pre : q.title; // commit-before-reveal: before the action only the prediction question shows
    box.appendChild(h);
    box.classList.toggle('locked', zone.active === 'scene');
    // scene zone (Nov 20 livecheck FAIL on cur): chips do not render until the action
    // unlocks the question - locked chips collided with the fixed bar on tall
    // phones, and a visible locked chip leaks the answer shapes pre-action.
    const answered = isTransfer ? !!journey.transferFeedback : journey.answers[st.question] !== undefined;
    const chosen = isTransfer ? journey.transferChoice : journey.answers[st.question];
    if (zone.active !== 'scene') {
      // visual choices (Dec 5, his call: no text multiple-choice - the learner
      // taps a picture or drags, never reads a list of sentences). The full
      // sentence stays as the aria-label; the after-commit feedback is unchanged.
      const grid = document.createElement('div');
      grid.className = 'vchoices';
      q.choices.forEach((c, i) => {
        const art = q.arts && q.arts[i];
        const cap = q.caps && q.caps[i];
        const mkArt = (host) => {
          const cv = document.createElement('canvas');
          cv.className = 'vart'; cv.width = 300; cv.height = 200;
          cv.setAttribute('aria-hidden', 'true');
          host.appendChild(cv);
          if (cap) {
            const s = document.createElement('span');
            s.className = 'vcap'; s.textContent = cap; s.setAttribute('aria-hidden', 'true');
            host.appendChild(s);
          }
          return cv;
        };
        if (answered) {
          // answered choices settle into static markers, not disabled buttons
          const d = document.createElement('div');
          d.className = 'choice-settled vsettled' + (i === chosen ? ' chosen ' + (i === q.answer ? 'right' : 'wrong') : '');
          d.setAttribute('role', 'img');
          d.setAttribute('aria-label', c + (i === chosen ? ' - your answer' : ''));
          drawChoiceArt(mkArt(d), art);
          grid.appendChild(d);
          return;
        }
        const b = document.createElement('button');
        b.className = 'answer-enter vchoice';
        b.setAttribute('aria-label', c);
        drawChoiceArt(mkArt(b), art);
        b.addEventListener('click', () => {
          journey = reduceJourney(journey, isTransfer
            ? { type: 'answerTransfer', choice: i }
            : { type: 'answer', question: st.question, choice: i });
          renderGuide();
        });
        grid.appendChild(b);
        answerEls.push(b);
      });
      box.appendChild(grid);
    }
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
  if (isTransfer && journey.taughtBack) {
    // teach-back screen: only the prompt and the short model answer (the verdict and chip were already read)
    fb = `${teachback.prompt}\n\n${teachback.reveal}`;
    box.innerHTML = '';
  }
  $('feedback').textContent = fb;
  // desktop: the port is the scroller - bring the active read into view on zone
  // transitions (question after acting, feedback after answering) so no chip or
  // feedback line ever rests sliced by the port edge (cur 1280 find, Nov 20)
  const gc = $('guide-content');
  // deferred one frame: sibling renderGuide calls in the same batch rebuild the
  // answers box, and the empty-box moment clamps scrollTop back to 0 (Nov 20)
  if (gc && sheet && getComputedStyle(sheet).display === 'contents') {
    const z = zone.active, from = zoneChangedFrom, hasFb = !!fb;
    requestAnimationFrame(() => {
      const gc2 = $('guide-content');
      if (!gc2 || getComputedStyle($('sheet')).display !== 'contents') return;
      if (z === 'question' && from === 'scene') {
        const qEl = document.querySelector('#answers .question');
        if (qEl) gc2.scrollTop = Math.max(0, gc2.scrollTop + qEl.getBoundingClientRect().top - gc2.getBoundingClientRect().top - 8);
      } else if (z === 'done' && from === 'question' && hasFb && !bandMQ.matches) {
        const d = $('feedback').getBoundingClientRect().bottom - gc2.getBoundingClientRect().bottom + 8;
        if (d > 0) gc2.scrollTop += d;
      }
    });
  }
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
  // no disabled-looking chrome (his rule) and no instruction text (Gate 3W,
  // r8.2): pre-answer there is no note and no hint - the hidden Next and the
  // visible verb or cards carry the whole story.
  if (journey.step === 0) next.innerHTML = 'Start learning <span aria-hidden="true">→</span>';
  else if (journey.step === STEP_COUNT - 1) next.innerHTML = 'Begin again <span aria-hidden="true">↺</span>';
  else next.innerHTML = 'Next <span aria-hidden="true">→</span>';
  const scroller = () => { const sh = $('sheet'); return (sh && getComputedStyle(sh).display !== 'contents') ? sh : $('guide-content'); };
  if (fb && bandMQ.matches) { scroller().scrollTop = 0; } // landscape band: pin the question and the chosen answer; the why scrolls below them, never the other way round
  else if (fb) { $('feedback').scrollIntoView({ block: 'nearest' }); } // r8.2 (Gate 4C): no forced +10 nudge - it jumped the whole stack 10px post-answer
  else { scroller().scrollTop = 0; }
  $('step-title').focus({ preventScroll: true });
  buildDock();
  fitBand();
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
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { syncBarH(); fit(); });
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
    marks: scene && scene.marks ? scene.marks.length : null,
    target: scene && scene.target !== undefined ? scene.target : null,
    revealed: scene ? !!scene.revealed : null,
    compared: scene ? !!scene.compared : null,
    gusted: scene ? !!scene.gusted : null,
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
        choiceCards: [...document.querySelectorAll('#answers .vchoice, #answers .vsettled')].map((el) => ({
          ...r(el),
          settled: el.classList.contains('vsettled'),
          chosen: el.classList.contains('chosen'),
          cap: (el.querySelector('.vcap') || {}).textContent || null,
          label: el.getAttribute('aria-label'),
        })),
        viewport: { w: innerWidth, h: innerHeight },
      };
    })(),
  };
}


/* Desktop keyboard journey: Right = next, Left = back at every size. Gated Next stays gated (hidden = no-op).
   Controls swallow keys except the journey's own #next/#back; every modifier and held-key repeat is ignored;
   Right on the last step (Begin again) is a no-op so a stray key never wipes a finished journey. */
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.repeat) return;
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
  const t = e.target;
  const journeyBtn = t && (t.id === 'next' || t.id === 'back');
  if (!journeyBtn && t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.tagName === 'BUTTON' || t.tagName === 'A' || t.isContentEditable)) return;
  if (document.querySelector('dialog[open]')) return;
  const fire = (id) => { const b = $(id); if (b && !b.classList.contains('gone')) { e.preventDefault(); b.click(); } };
  if (e.key === 'ArrowRight') { if (journey.step < STEP_COUNT - 1) fire('next'); }
  else fire('back');
});

/* landscape-phone band: size the column from the height it actually has. If the answers do not all fit
   above the controls (a wider font stack wraps more), the progress dots row yields so every chip rests whole. */
const bandMQ = matchMedia('(min-width: 560px) and (max-height: 450px)');
function fitBand() {
  const ws = $('workshop');
  ws.classList.remove('tight');
  if (!bandMQ.matches) return;
  const gc = $('guide-content'), box = $('answers');
  if (!gc || !box || !box.lastElementChild) return;
  const over = () => (box.getBoundingClientRect().top - gc.getBoundingClientRect().top + box.offsetHeight) > gc.clientHeight + 1; // box has no transform; chips' entrance slide does not count
  if (over()) ws.classList.add('tight');
}
addEventListener('resize', () => requestAnimationFrame(fitBand));
document.fonts && document.fonts.ready && document.fonts.ready.then(() => fitBand());

/* ---------- go ---------- */
syncPalette();
enterScene();
renderGuide();
fit();
