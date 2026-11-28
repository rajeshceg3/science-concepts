// The Light Messenger - main app. Charcoal-and-ink scenes driven only by
// model.js. One active zone at a time; calm main view; learner-started
// motion; the honest limits stay visible.
import { LIGHT_SPEED, genTrip } from './model.js';
import {
  questions, transfer, teachback, STEP_COUNT, createJourney, reduceJourney,
} from './learning.js';

const $ = (id) => document.getElementById(id);
const sceneCanvas = $('scene');
const sctx = sceneCanvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- steps ---------- */
const TRIP_ROOM = genTrip(60);   // 0.6 ticks - a room
const TRIP_MOON = genTrip(130);  // 1.3 ticks - 1 tick = 1 second
const TRIP_SUN = genTrip(830);   // 8.3 ticks - 1 tick = 1 minute

const STEPS = [
  { id: 'cover', title: 'The Light Messenger',
    copy: 'A lamp, an eye, and the fastest traveler in the universe. Why does every picture arrive a little late? Follow one messenger of light and see.',
    scene: 'cover' },
  { id: 'room', title: 'Is anything instant?',
    copy: 'A dark room. Tap Switch it on, and watch the messenger - hugely slowed down - carry the bright from the lamp to the eye.',
    more: 'Light is a traveler. Real light crosses a whole room in a few billionths of a second, which is why switching on a lamp feels instant. Nothing in the universe is truly instant - not even light.',
    question: 'room', scene: 'room' },
  { id: 'straight', title: 'A straight road',
    copy: 'The messenger walks a straight road. Tap Slide in a card and watch what the light cannot do.',
    more: 'Because light travels in straight lines, a solid card blocks it cleanly and the far side gets a sharp-edged shadow. If light bent around things, shadows would be blurry or gone. Shadows are everyday proof of the straight road.',
    question: 'straight', scene: 'straight' },
  { id: 'bounce', title: 'The mirror by the wall',
    copy: 'A mirror leans by the wall and the eye waits up high. Tap Bounce the light to send the messenger on its new path.',
    more: 'A bounce changes the messenger\'s direction, never its speed. The real-world name for the bounce is reflection - every mirror does it. This is not a small thing: every bit of moonlight you have ever seen is the Sun\'s light, reflected off the Moon, still traveling at full light speed.',
    question: 'bounce', scene: 'bounce' },
  { id: 'moon', title: 'Counting to the Moon',
    copy: 'Now the trip is real: the Moon. Tap Send the light and count the ticks - 1 tick is 1 second on this road.',
    more: 'The Moon is about 384,000 km away, and light covers about 300,000 km every second. So moonlight is about 1.3 seconds old when it arrives: you always see the Moon as it was a little over a second ago. NASA says exactly this.',
    question: 'moon', scene: 'moon' },
  { id: 'sun', title: 'The longer road',
    copy: 'The same messenger, a much longer road. Tap Send the light - now 1 tick is 1 minute.',
    more: 'The Sun is about 150 million km away, so its light needs about 8 minutes and 20 seconds for the trip. The Sun you see is the Sun as it was 8 minutes ago. Bigger distance, older news - the rule never changes.',
    question: 'sun', scene: 'sun' },
  { id: 'star', title: 'Tonight\'s starlight',
    copy: 'The nearest star beyond the Sun. Tap Check its message to learn when tonight\'s starlight actually left.',
    more: 'The nearest star is about 4.3 light-years away: its light travels 4.3 years to reach us. When you see it tonight, you see it as it was 4.3 years ago. Looking far away IS looking back in time - every telescope is a time machine.',
    question: 'star', scene: 'star' },
  { id: 'transfer', title: 'The noon flash', scene: 'transferScene', transfer: true },
];

/* ---------- one active zone at a time ---------- */
function stepNeeds(st) {
  if (st.id === 'cover') return null;
  const action = { room: 'switch', straight: 'block', bounce: 'bounce', moon: 'send', sun: 'send', star: 'check', transfer: 'see' }[st.id];
  return { action, question: st.transfer ? 'transfer' : st.question || null };
}
const WHY_ACT = {
  switch: 'Switch on the lamp first',
  block: 'Slide in the card first',
  bounce: 'Bounce the light first',
  send: 'Send the light first',
  check: 'Check its message first',
  see: 'See the flash first',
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
  if (n.action === 'switch') ok = !!scene.arrived;
  else if (n.action === 'block') ok = !!scene.blocked;
  else if (n.action === 'bounce') ok = !!scene.bounced;
  else if (n.action === 'send') ok = !!scene.arrived;
  else if (n.action === 'check') ok = !!scene.checked;
  else if (n.action === 'see') ok = !!scene.flashSeen;
  if (ok) {
    journey = reduceJourney(journey, { type: 'acted', step: st.id });
    renderGuide();
  }
}

/* ---------- scene state ---------- */
let journey = createJourney();
let scene = null;
function makeScene(id) {
  const base = { id, playing: false, t: 0, pulseT: null, arrived: false, fx: [], fxT: 0 };
  if (id === 'cover') return { ...base };
  if (id === 'room') return { ...base, lit: false, trip: TRIP_ROOM, secPerTick: 1.0 };
  if (id === 'straight') return { ...base, blocked: false };
  if (id === 'bounce') return { ...base, bounced: false };
  if (id === 'moon') return { ...base, trip: TRIP_MOON, secPerTick: 0.7 };
  if (id === 'sun') return { ...base, trip: TRIP_SUN, secPerTick: 0.35 };
  if (id === 'star') return { ...base, checked: false };
  if (id === 'transferScene') return { ...base, flashSeen: false };
  return base;
}

/* ---------- seeded ink strokes (deterministic for stable frames) ---------- */
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
function inkLine(ctx, x0, y0, x1, y1, seed, wobble = 1.6, frac = 1) {
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy), n = Math.max(2, Math.round(len / 14));
  const m = Math.max(1, Math.round(n * Math.min(1, frac))); // frac: draw only the head of the stroke
  ctx.beginPath();
  for (let i = 0; i <= m; i++) {
    const t = i / n;
    const off = (hash(seed + i) - 0.5) * wobble;
    const px = x0 + dx * t - (dy / (len || 1)) * off;
    const py = y0 + dy * t + (dx / (len || 1)) * off;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.stroke();
}
function inkCircle(ctx, cx, cy, r, seed, wobble = 1.2, frac = 1) {
  ctx.beginPath();
  const n = Math.max(24, Math.round(r / 3));
  const m = Math.max(1, Math.round(n * Math.min(1, frac)));
  for (let i = 0; i <= m; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r + (hash(seed + i) - 0.5) * wobble * 2;
    const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.stroke();
}

/* ---------- motion craft (elevation pass) ----------
   A small vocabulary of easings and transient flourishes. Every flourish
   ends on exactly the settled frame the r8 candidate ships, and reduced
   motion skips straight to that frame. Trips stay linear on purpose:
   the messenger's constant speed IS the lesson, easing would lie. */
const EASE = {
  linear: (t) => t,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  outBackSoft: (t) => { const c = 1.15, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; },
};
function inkText(ctx, str, x, y, size = 14, color) {
  ctx.save();
  ctx.font = `600 ${size}px ${UI_FONT}`;
  ctx.fillStyle = color || palette.ink;
  ctx.fillText(str, x, y);
  ctx.restore();
}

/* layout marks: bounding boxes of drawn text/art, for the no-overlap gate */
const layoutMarks = {};
function markReset() { for (const key in layoutMarks) delete layoutMarks[key]; sctx.letterSpacing = '0px'; }
function noteRect(name, x0, y0, x1, y1) {
  const cur = layoutMarks[name];
  layoutMarks[name] = cur
    ? { kind: 'rect', x0: Math.min(cur.x0, x0), y0: Math.min(cur.y0, y0), x1: Math.max(cur.x1, x1), y1: Math.max(cur.y1, y1) }
    : { kind: 'rect', x0, y0, x1, y1 };
}
/* wrapped bottom edge of a fitCaption message line set, measured with the live font */
function measureBottom(str, x, y, size) {
  let s = size;
  sctx.save();
  while (s > 14) {
    sctx.font = `600 ${s}px ${UI_FONT}`;
    if (x + sctx.measureText(str).width <= SW - 8) break;
    s -= 1;
  }
  sctx.font = `600 ${s}px ${UI_FONT}`; // the loop leaves the font unset at s == size
  const one = x + sctx.measureText(str).width <= SW - 8;
  sctx.restore();
  return (one ? y : y + s + 3) + s * 0.3;
}
/* art band top: strictly below the measured message bottom, live font (bho rule) */
function artTop(msg) { return Math.max(46, measureBottom(msg, 16, 26, 14) + 6); }
/* caption's real top edge, replicating fitCaption's shrink + wrap + maxBottom lift, live font */
function captionTop(str, y, size, maxBottom) {
  let s = size;
  sctx.save();
  while (s > 14) {
    sctx.font = `600 ${s}px ${UI_FONT}`;
    if (16 + sctx.measureText(str).width <= SW - 8) break;
    s -= 1;
  }
  sctx.font = `600 ${s}px ${UI_FONT}`; // the loop leaves the font unset at s == size
  const one = 16 + sctx.measureText(str).width <= SW - 8;
  sctx.restore();
  let yy = y;
  if (maxBottom) {
    const lastBase = yy + (one ? 0 : s + 3);
    if (lastBase + s * 0.3 > maxBottom) yy -= (lastBase + s * 0.3 - maxBottom);
  }
  return yy - s - (one ? 0 : s + 3);
}
/* free band for art: below the measured message, above the measured caption */
function artBand(msg, caption, availH) {
  const top = artTop(msg);
  if (!caption) return { top, bottom: availH + 26 };
  const capY = availH + (availH < 150 ? 10 : 24);
  return { top, bottom: captionTop(caption, capY, 14, availH + 30) - 6 };
}
/* register the scene's main subject (largest named art mark) for the size assertion */
function subjectFrom(...names) {
  let best = null, bm = 0;
  for (const n of names) {
    const m = layoutMarks[n];
    if (m) { const s = Math.max(m.x1 - m.x0, m.y1 - m.y0); if (s > bm) { bm = s; best = m; } }
  }
  if (best) noteRect('subject', best.x0, best.y0, best.x1, best.y1);
}
/* shrink a caption until it fits inside the canvas (never clip at the edge) */
function fitCaption(name, str, x, y, size, maxBottom) {
  let s = size;
  sctx.save();
  while (s > 14) {
    sctx.font = `600 ${s}px ${UI_FONT}`;
    if (x + sctx.measureText(str).width <= SW - 8) break;
    s -= 1;
  }
  sctx.font = `600 ${s}px ${UI_FONT}`; // the loop leaves the font unset at s == size
  if (x + sctx.measureText(str).width <= SW - 8) {
    sctx.restore();
    if (maxBottom && y + s * 0.3 > maxBottom) y -= (y + s * 0.3 - maxBottom);
    if (y < s + 2) y = s + 2; // never lift text off the canvas top
    inkText(sctx, str, x, y, s);
    noteText(name, str, x, y, s);
    return;
  }
  // wrap to two lines at a word boundary rather than truncating
  sctx.font = `600 ${s}px ${UI_FONT}`;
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
    if (y < s + 2) y = s + 2; // never lift text off the canvas top
  }
  inkText(sctx, line1, x, y, s);
  noteText(name, line1, x, y, s);
  if (line2) { inkText(sctx, line2, x, y + s + 3, s); noteText(name + '2', line2, x, y + s + 3, s); }
}
function noteText(name, str, x, y, size, align = 'left') {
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
// the dock can settle to a different height after a draw (hint rows, button reflow) - redraw with the settled height
new ResizeObserver(() => { if (typeof scene !== 'undefined' && scene) draw(); }).observe($('scene-dock'));
// the stage itself can also settle taller/wider after first paint (dock wrap, fonts) - refit so SH/SW match the real box
new ResizeObserver(() => { const r = sceneCanvas.parentElement.getBoundingClientRect(); if (Math.abs(r.width - SW) > 1 || Math.abs(r.height - SH) > 1) fit(); }).observe(sceneCanvas.parentElement);

/* stage geometry: content zone below the message line, above dock + caption */
const STAGE_TOP = 40;
/* test hook: ?narrow swaps the canvas font for a condensed face, so the layout can be
   verified under a second font metric - positions must hold either way */
const _qp = new URLSearchParams(location.search);
const UI_FONT = _qp.has('narrow') ? "'DejaVu Sans Condensed', 'Liberation Sans Narrow', sans-serif" : (_qp.has('wide') ? "'DejaVu Sans', system-ui, sans-serif" : "system-ui, sans-serif");
/* test hook: ?wide adds letter-spacing everywhere, reproducing a wider-font environment */
const WIDE = new URLSearchParams(location.search).has('wide');
if (WIDE) document.documentElement.classList.add('wide-test');
function stageBox() {
  // reserve the dock's real height (it wraps to two rows on narrow screens)
  // plus a caption row and margins, so the caption can never meet the dock
  const dockH = $('scene-dock').offsetHeight || 0;
  const availH = SH - dockH - 12 - (innerWidth <= 360 ? 24 : 34); // dock + bottom offset + caption row/gap; narrow reserve 24: the folded-caption band reaches availH+26 and its labels availH+30, which the dock covered at 320x568 (gate Nov 25)
  return { availH, cx: SW / 2, cy: STAGE_TOP + (availH - STAGE_TOP) / 2, dockH };
}

/* ---------- scene drawing helpers ---------- */
function drawShadow(x, y, w, seed) {
  // soft contact shadow: a flattened, low-alpha inked ellipse
  sctx.save();
  sctx.globalAlpha = 0.16; sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
  sctx.beginPath();
  sctx.ellipse(x, y, w, Math.max(2, w * 0.22), 0, 0, 7);
  sctx.stroke();
  sctx.globalAlpha = 0.08; sctx.fillStyle = palette.ink;
  sctx.beginPath();
  sctx.ellipse(x, y, w * 0.8, Math.max(1.6, w * 0.16), 0, 0, 7);
  sctx.fill();
  sctx.restore();
}
function drawLamp(x, floorY, lit, seed, k = 1, glow = 1) {
  // table lantern: shadow, base, stem, shade + ribs, knob, pull-chain, bulb + glow
  // glow scales the lit bloom only: 1 is the settled frame, smaller while igniting
  if (k !== 1) { sctx.save(); sctx.translate(x, floorY); sctx.scale(k, k); sctx.translate(-x, -floorY); }
  sctx.save();
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.8;
  drawShadow(x, floorY + 3, 15, seed + 40);
  // base: small flat ellipse foot
  sctx.beginPath(); sctx.ellipse(x, floorY, 10, 3, 0, 0, 7); sctx.stroke();
  inkLine(sctx, x, floorY, x, floorY - 34, seed, 0.6);
  // shade: trapezoid, paper fill, two rib lines
  sctx.beginPath();
  sctx.moveTo(x - 14, floorY - 34); sctx.lineTo(x + 14, floorY - 34);
  sctx.lineTo(x + 8, floorY - 52); sctx.lineTo(x - 8, floorY - 52);
  sctx.closePath();
  sctx.fillStyle = palette.paper; sctx.fill(); sctx.stroke();
  sctx.lineWidth = 1;
  inkLine(sctx, x - 9, floorY - 36, x - 5, floorY - 50, seed + 1, 0.3);
  inkLine(sctx, x + 9, floorY - 36, x + 5, floorY - 50, seed + 2, 0.3);
  // knob on top
  sctx.lineWidth = 1.6;
  sctx.beginPath(); sctx.arc(x, floorY - 55, 2.5, 0, 7); sctx.stroke();
  // pull-chain with end dot
  sctx.lineWidth = 1;
  inkLine(sctx, x + 11, floorY - 38, x + 12, floorY - 30, seed + 3, 0.3);
  sctx.beginPath(); sctx.arc(x + 12, floorY - 28, 1.6, 0, 7); sctx.stroke();
  if (lit) {
    sctx.fillStyle = palette.coral;
    sctx.beginPath(); sctx.arc(x, floorY - 40, 5 * (0.8 + 0.2 * glow), 0, 7); sctx.fill();
    // two-layer glow: soft fill ring + dashed halo
    sctx.globalAlpha = 0.14 * glow;
    sctx.beginPath(); sctx.arc(x, floorY - 41, 9 * (0.6 + 0.4 * glow), 0, 7); sctx.fill();
    sctx.globalAlpha = 1;
    sctx.setLineDash([2, 5]);
    inkCircle(sctx, x, floorY - 42, 12 * (0.55 + 0.45 * glow), seed + 5, 0.8);
    sctx.setLineDash([]);
  }
  sctx.restore();
  if (k !== 1) sctx.restore();
}
function drawEye(x, y, seed) {
  sctx.save();
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.7;
  sctx.beginPath();
  sctx.moveTo(x - 16, y);
  sctx.quadraticCurveTo(x, y - 14, x + 16, y);
  sctx.quadraticCurveTo(x, y + 14, x - 16, y);
  sctx.stroke();
  sctx.fillStyle = palette.sky;
  sctx.beginPath(); sctx.arc(x, y, 6.4, 0, 7); sctx.fill();
  sctx.fillStyle = palette.ink;
  sctx.beginPath(); sctx.arc(x, y, 3.4, 0, 7); sctx.fill();
  sctx.fillStyle = palette.paper;
  sctx.beginPath(); sctx.arc(x - 1.6, y - 1.8, 1.2, 0, 7); sctx.fill();
  sctx.restore();
  noteRect('eyeArt', x - 18, y - 15, x + 18, y + 15);
}
function drawBody(x, y, r, seed, filled) {
  sctx.save();
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.8;
  if (filled) { sctx.fillStyle = palette.sky; }
  inkCircle(sctx, x, y, r, seed, 1.4);
  if (filled) {
    sctx.fill();
    // two-tone: shaded lower-left crescent, clipped to the disc
    sctx.save();
    sctx.beginPath(); sctx.arc(x, y, r - 1, 0, 7); sctx.clip();
    sctx.globalAlpha = 0.22; sctx.fillStyle = palette.ink;
    sctx.beginPath(); sctx.arc(x - r * 0.55, y + r * 0.45, r * 0.95, 0, 7); sctx.fill();
    sctx.restore();
    // rim light upper-right
    sctx.save();
    sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.6;
    sctx.beginPath(); sctx.arc(x, y, r - 1.2, -1.25, -0.15); sctx.stroke();
    sctx.restore();
    // continents: two blobs + two speckles (Earth read at small size)
    sctx.fillStyle = palette.paper;
    sctx.beginPath(); sctx.ellipse(x - r * 0.2, y - r * 0.25, r * 0.3, r * 0.2, 0.5, 0, 7); sctx.fill();
    sctx.beginPath(); sctx.ellipse(x + r * 0.3, y + r * 0.3, r * 0.22, r * 0.14, -0.4, 0, 7); sctx.fill();
    sctx.beginPath(); sctx.arc(x + r * 0.45, y - r * 0.4, Math.max(1.2, r * 0.07), 0, 7); sctx.fill();
    sctx.beginPath(); sctx.arc(x - r * 0.5, y + r * 0.05, Math.max(1, r * 0.06), 0, 7); sctx.fill();
  } else {
    // unfilled body (Moon): craters + a short rim arc
    sctx.lineWidth = 1.1;
    inkCircle(sctx, x - r * 0.3, y - r * 0.2, Math.max(2, r * 0.28), seed + 11, 0.5);
    inkCircle(sctx, x + r * 0.35, y + r * 0.25, Math.max(1.6, r * 0.2), seed + 12, 0.5);
    sctx.fillStyle = palette.ink;
    sctx.beginPath(); sctx.arc(x + r * 0.1, y - r * 0.45, Math.max(1, r * 0.07), 0, 7); sctx.fill();
    sctx.save();
    sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.4;
    sctx.beginPath(); sctx.arc(x, y, r - 1, -1.3, -0.3); sctx.stroke();
    sctx.restore();
  }
  sctx.restore();
  noteRect(`body${seed}`, x - r - 2, y - r - 2, x + r + 2, y + r + 2);
}
function drawPulseDot(x, y) {
  sctx.save();
  sctx.fillStyle = palette.coral;
  sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.2;
  sctx.beginPath(); sctx.arc(x, y, 5, 0, 7); sctx.fill(); sctx.stroke();
  sctx.restore();
}
/* a soft ring that blooms and fades where the messenger arrives.
   p is eased 0..1; at p == 1 nothing is drawn (settled frame untouched). */
function drawArriveRing(x, y, p, seed, maxR = 25) {
  if (p >= 1) return;
  sctx.save();
  sctx.globalAlpha = 0.45 * (1 - p);
  sctx.strokeStyle = palette.coral;
  sctx.lineWidth = 1.9 - p;
  inkCircle(sctx, x, y, 7 + p * (maxR - 7), seed, 0.9);
  sctx.restore();
}
// fraction of the trip completed, for pulse scenes
function pulseFrac(sc) {
  if (sc.arrived) return 1;
  if (sc.pulseT === null) return null;
  return Math.min(sc.pulseT / sc.trip.ticks, 1);
}

/* ---------- scene drawing ---------- */
function draw() {
  const st = STEPS[journey.step];
  sctx.clearRect(0, 0, SW, SH);
  markReset();
  if (!scene) return;
  sceneCanvas.dataset.sceneId = scene.id;
  const box = stageBox();
  const id = scene.id;

  if (id === 'cover') {
    drawCover(box);
    markActed();
    return;
  }

  const { cx, cy } = box;
  const NV = innerWidth <= 360; // 320-class phones: caption folds into the message, band grows
  let msg = '';
  let caption = '';

  if (id === 'room') {
    msg = scene.arrived ? 'Light got there in billionths of a second.' : 'A dark room. A lamp. An eye, waiting.'; // observation only: never the answer text
    caption = 'a real room trip: billionths of a second';
    if (NV) { msg = scene.arrived ? 'Light got there in billionths of a second.' : 'A dark room. A lamp. A waiting eye.'; caption = ''; }
    const band = artBand(msg, caption, box.availH);
    const top = band.top;
    const floorY = Math.min(NV ? box.availH - 8 : box.availH - 26, NV ? band.bottom - 16 : (box.availH < 150 ? band.bottom - 10 : band.bottom - 36)); // lamp label clears the caption
    // scene-first: the lamp fills tall stages, but lamp top (59k) and eye top (52k+15) stay below the message
    const kL = Math.min(Math.max(NV ? 0.95 : 0.4, Math.min(4.0, Math.max(1, box.availH / 170), (floorY - top) / 59)), Math.max(0.4, (floorY - top - 6) / 59)); // clearance beats size
    const lampX = SW * 0.2, eyeX = SW * 0.8, beamY = floorY - 40 * kL;
    const eyeY = Math.max(top + 15, Math.min(floorY - 34 * kL, floorY - 20)); // the eye sits lower than the bulb
    inkLine(sctx, 16, floorY + 1, SW - 16, floorY + 1, 91, 0.8);
    drawLamp(lampX, floorY, scene.lit, 11, kL, fxProg(scene.igniteFx)); // the lamp blooms awake
    drawEye(eyeX, eyeY, 12);
    noteRect('lampArt', lampX - 17 * kL, floorY - 59 * kL, lampX + 17 * kL, floorY + 6);
    // the road the messenger takes
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.setLineDash([2, 6]); sctx.lineWidth = 1.2;
    inkLine(sctx, lampX + 16 * kL, beamY, eyeX - 18, eyeY, 93, 0.5);
    sctx.setLineDash([]); sctx.restore();
    const f = pulseFrac(scene);
    if (f !== null && scene.lit) drawPulseDot(lampX + 16 * kL + (eyeX - 18 - (lampX + 16 * kL)) * f, beamY + (eyeY - beamY) * f);
    drawArriveRing(eyeX, eyeY, fxProg(scene.arriveFx), 170);
    const labBeside = box.availH < 150 || NV, lampLabX = labBeside ? lampX + 20 : lampX - 16, lampLabY = labBeside ? floorY - 4 : floorY + 20;
    inkText(sctx, 'lamp', lampLabX, lampLabY, 14); noteText('lampLab', 'lamp', lampLabX, lampLabY, 14);
    if (box.availH >= 150 && !NV) { inkText(sctx, 'eye', eyeX - 11, eyeY + 32, 14); noteText('eyeLab', 'eye', eyeX - 11, eyeY + 32, 14); }
  } else if (id === 'straight') {
    const cramped = box.availH < 150;
    msg = scene.blocked ? 'The card stopped the light. Behind it: shadow.' : 'A clear road from the lamp to the far wall.';
    caption = cramped ? 'a card in the beam' : 'one card, one beam, one sharp shadow'; // describes the drawing; never the inference
    if (NV) { msg = scene.blocked ? 'Blocked light makes a sharp shadow.' : 'A clear road from lamp to wall.'; caption = ''; }
    const band = artBand(msg, caption, box.availH);
    const top = band.top;
    const floorY = Math.min(NV ? box.availH - 8 : box.availH - 26, NV ? band.bottom - 16 : (cramped ? band.bottom - 10 : band.bottom - 34));
    const kL = (cramped || NV)
      ? Math.min(Math.max(NV ? 0.95 : 0.4, Math.min(1, (floorY - top) / 59)), Math.max(0.4, (floorY - top - 6) / 59))
      : Math.max(0.4, Math.min(4.0, Math.max(1, box.availH / 170), (floorY - top) / 59));
    const cardH = NV ? 28 : (cramped ? 20 : 38 * Math.min(kL, 1.6));
    const lampX = SW * 0.18, wallX = SW * 0.86, beamY = Math.max(top + cardH + 4, floorY - 56 * kL);
    const cardX = SW * 0.5 - 15;
    inkLine(sctx, 16, floorY + 1, SW - 16, floorY + 1, 91, 0.8);
    inkLine(sctx, wallX, (cramped || NV) ? top : floorY - 120 * Math.min(kL, 1.8), wallX, floorY, 92, 0.8); // the far wall
    drawLamp(lampX, floorY, true, 21, kL);
    noteRect('lampArt', lampX - 17 * kL, floorY - 59 * kL, lampX + 17 * kL, floorY + 6);
    // beam edges: straight rays
    sctx.save(); sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.4;
    const stopX = scene.blocked ? cardX : wallX;
    inkLine(sctx, lampX + 14 * kL, beamY - 8, stopX, beamY - (scene.blocked ? cardH - 4 : 10), 94, 0.4);
    inkLine(sctx, lampX + 14 * kL, beamY + 8, stopX, beamY + (scene.blocked ? cardH - 4 : 10), 95, 0.4);
    sctx.restore();
    if (scene.blocked || (scene.cardFx && !scene.cardFx.done)) {
      // the card slides in from above and settles with a soft overshoot;
      // sliding away it lifts off and fades. Settled frame is unchanged.
      const cardP = fxProg(scene.cardFx, scene.cardOut ? EASE.outCubic : EASE.outBackSoft);
      const dy = scene.cardOut ? -30 * cardP : -30 * (1 - cardP);
      sctx.save();
      sctx.translate(0, dy);
      if (scene.cardOut) sctx.globalAlpha = Math.max(0, 1 - cardP);
      // the card: hand-inked edges over a paper fill
      sctx.fillStyle = palette.paper; sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.8;
      sctx.beginPath(); sctx.rect(cardX, beamY - cardH, 30, cardH * 2); sctx.fill();
      inkLine(sctx, cardX, beamY - cardH, cardX + 30, beamY - cardH, 950, 0.5);
      inkLine(sctx, cardX + 30, beamY - cardH, cardX + 30, beamY + cardH, 951, 0.5);
      inkLine(sctx, cardX + 30, beamY + cardH, cardX, beamY + cardH, 952, 0.5);
      inkLine(sctx, cardX, beamY + cardH, cardX, beamY - cardH, 953, 0.5);
      for (let i = 0; i < 3; i++) inkLine(sctx, cardX + 4, beamY - cardH + 10 + i * Math.max(10, cardH - 12), cardX + 26, beamY - cardH + 14 + i * Math.max(10, cardH - 12), 96 + i, 0.5);
      sctx.restore();
      noteRect('cardArt', cardX - 2, beamY - cardH - 2, cardX + 32, beamY + cardH + 2);
      // shadow wedge on the wall: it draws itself outward from the card
      if (scene.blocked) {
        const shP = fxProg(scene.shadowFx, EASE.outCubic);
        sctx.save(); sctx.strokeStyle = palette.ink; sctx.setLineDash([2, 5]); sctx.lineWidth = 1.2;
        inkLine(sctx, cardX + 30, beamY - cardH + 4, wallX, beamY - cardH - 6, 97, 0.4, shP);
        inkLine(sctx, cardX + 30, beamY + cardH - 4, wallX, beamY + cardH + 6, 98, 0.4, shP);
        sctx.setLineDash([]); sctx.restore();
        if (!cramped && !NV) { inkText(sctx, 'shadow', cardX + 44, beamY + 60, 14, palette.sky); noteText('shadowLab', 'shadow', cardX + 44, beamY + 60, 14); }
      }
    }
  } else if (id === 'bounce') {
    msg = scene.bounced ? 'Bounced! The beam left the mirror.' : 'A mirror leans by the wall. The eye waits up high.'; // observation only: never the answer
    caption = 'one mirror, one beam, one bounce'; // describes the drawing; never the answer
    if (NV) { msg = scene.bounced ? 'Bounced! The beam left the mirror.' : 'A mirror waits. Bounce the light.'; caption = ''; }
    const band = artBand(msg, caption, box.availH);
    const top = band.top;
    const floorY = Math.min(NV ? box.availH - 8 : box.availH - 26, NV ? band.bottom - 16 : band.bottom - 8);
    const lampX = SW * 0.2, eyeX = SW * 0.8, eyeY = Math.max(top + 15, cy - 52);
    const mirX = SW * 0.68, mirY0 = Math.max(cy + 6, top + 10), mirY1 = floorY;
    inkLine(sctx, 16, floorY + 1, SW - 16, floorY + 1, 91, 0.8);
    const kL = Math.min(Math.max(NV ? 0.95 : 0.4, Math.min(4.0, Math.max(1, box.availH / 170), (floorY - top) / 59)), Math.max(0.4, (floorY - top - 6) / 59));
    drawLamp(lampX, floorY, scene.bounced, 31, kL);
    noteRect('lampArt', lampX - 17 * kL, floorY - 59 * kL, lampX + 17 * kL, floorY + 6);
    // leaning mirror
    drawShadow(mirX + 16, mirY1 + 3, 12, 150);
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 2.2;
    inkLine(sctx, mirX, mirY0, mirX + 18, mirY1, 99, 0.5);
    sctx.lineWidth = 1.1; // frame back edge
    inkLine(sctx, mirX + 4, mirY0 + 1, mirX + 20, mirY1, 98, 0.4);
    sctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) inkLine(sctx, mirX + 4 + i * 4, mirY0 + 3 + i * 4, mirX + 12 + i * 4, mirY0 - 4 + i * 4, 100 + i, 0.4);
    sctx.fillStyle = palette.ink; // pivot screws
    sctx.beginPath(); sctx.arc(mirX + 1, mirY0 + 1, 1.4, 0, 7); sctx.fill();
    sctx.beginPath(); sctx.arc(mirX + 17, mirY1 - 1, 1.4, 0, 7); sctx.fill();
    sctx.restore();
    noteRect('mirrorArt', mirX - 4, mirY0 - 8, mirX + 22, mirY1 + 2);
    drawEye(eyeX, eyeY, 32);
    const lampTop = { x: lampX, y: floorY - 42 * kL };
    const bouncePt = { x: mirX + 6, y: mirY0 + 8 };
    if (scene.bounced) {
      // the beam draws itself: lamp to mirror, a flash at the bounce, mirror to eye
      const bp = fxProg(scene.beamFx, EASE.linear);
      const p1 = Math.min(1, bp / 0.45);
      const p2 = Math.min(1, Math.max(0, (bp - 0.55) / 0.45));
      sctx.save(); sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.5;
      inkLine(sctx, lampTop.x, lampTop.y, bouncePt.x, bouncePt.y, 101, 0.4, p1);
      if (p2 > 0) inkLine(sctx, bouncePt.x, bouncePt.y, eyeX - 16, eyeY + 4, 102, 0.4, p2);
      sctx.restore();
      if (bp > 0.42 && bp < 0.68) drawArriveRing(bouncePt.x, bouncePt.y, (bp - 0.42) / 0.26, 175, 18);
      if (bp >= 1) drawPulseDot(bouncePt.x, bouncePt.y);
    } else {
      sctx.save(); sctx.strokeStyle = palette.ink; sctx.setLineDash([2, 6]); sctx.lineWidth = 1.2;
      inkLine(sctx, lampTop.x, lampTop.y, bouncePt.x, bouncePt.y, 101, 0.5);
      sctx.setLineDash([]); sctx.restore();
    }
  } else if (id === 'moon') {
    msg = scene.arrived ? '1.3 ticks later, the Moon-news arrives.' : 'The Moon shines at us from far away.';
    caption = box.availH < 150 ? 'real moonlight takes 1.3 s' : '1 tick = 1 second - real moonlight takes about 1.3 s';
    if (NV) { msg = scene.arrived ? 'Moon-news took 1.3 real seconds.' : 'The Moon shines from far away.'; caption = ''; }
    const band = artBand(msg, caption, box.availH);
    const top = band.top;
    const eR = Math.min(Math.max(NV ? 28 : 18, Math.min(Math.max(26, box.availH * 0.19), (band.bottom - 22 - top) / 2)), Math.max(18, (band.bottom - 26 - top) / 2)); // clearance beats size
    const mR = Math.min(Math.max(NV ? 15 : 12, Math.min(Math.max(15, box.availH * 0.1), (band.bottom - 22 - top) / 3)), Math.max(12, (band.bottom - 26 - top) / 3));
    const earthX = SW * 0.22, moonX = SW * 0.78, bodyY = Math.min(Math.max(cy - 6, top + Math.max(eR, mR + 8) + (NV ? 4 : 0)), band.bottom - 22 - eR);
    drawBody(earthX, bodyY, eR, 41, true);
    drawBody(moonX, bodyY - 8, mR, 42, false);
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.setLineDash([2, 6]); sctx.lineWidth = 1.2;
    inkLine(sctx, moonX - mR - 1, bodyY - 8, earthX + eR + 2, bodyY, 103, 0.5);
    sctx.setLineDash([]); sctx.restore();
    const f = pulseFrac(scene);
    if (f !== null) {
      const mx0 = moonX - mR - 1, my0 = bodyY - 8, mx1 = earthX + eR + 2, my1 = bodyY;
      if (!scene.arrived) {
        // comet tail: three fading beads where the messenger has just been
        for (let i = 1; i <= 3; i++) {
          const tf = f - i * 0.03;
          if (tf <= 0) break;
          sctx.save(); sctx.globalAlpha = 0.36 - i * 0.09; sctx.fillStyle = palette.coral;
          sctx.beginPath(); sctx.arc(mx0 + (mx1 - mx0) * tf, my0 + (my1 - my0) * tf, 3.4 - i * 0.7, 0, 7); sctx.fill();
          sctx.restore();
        }
      }
      drawPulseDot(mx0 + (mx1 - mx0) * f, my0 + (my1 - my0) * f);
    }
    drawArriveRing(earthX, bodyY, fxProg(scene.arriveFx), 176, 22);
    const et = 'Earth', mt = 'Moon';
    sctx.save(); sctx.font = `600 14px ${UI_FONT}`;
    const ew = sctx.measureText(et).width, mw2 = sctx.measureText(mt).width; sctx.restore();
    inkText(sctx, et, earthX - ew / 2, bodyY + eR + 18, 14); noteText('earthLab', et, earthX - ew / 2, bodyY + eR + 18, 14);
    inkText(sctx, mt, moonX - mw2 / 2, bodyY - 8 + mR + 18, 14); noteText('moonLab', mt, moonX - mw2 / 2, bodyY - 8 + mR + 18, 14);
  } else if (id === 'sun') {
    const crampedS = box.availH < 150;
    const ssK = Math.max(1, box.availH / 170);
    const sunR = NV ? 28 : (crampedS ? 26 : Math.min(box.availH * 0.17, 32 * ssK)), earthR = NV ? 12 : (crampedS ? 12 : Math.min(box.availH * 0.08, 14 * ssK));
    msg = scene.arrived ? '8.3 ticks later, the sunshine arrives.' : 'Sunshine is about to leave the Sun.';
    caption = crampedS ? 'real sunshine takes 8 min 20 s' : '1 tick = 1 minute - real sunshine takes 8 min 20 s';
    if (NV) { msg = scene.arrived ? 'Sunshine took 8 min 20 s to arrive.' : 'Sunshine is leaving the Sun.'; caption = ''; }
    const band = artBand(msg, caption, box.availH);
    const top = band.top;
    const sunX = Math.max(58, sunR + 20), earthX = SW - 72, bodyY = Math.min(Math.max(crampedS && !NV ? Math.min(cy - 4, box.availH - 48) : cy - 4, top + sunR + (NV ? 14 : 10)), band.bottom - 20 - earthR);
    drawBody(sunX, bodyY, sunR, 51, false);
    sctx.save(); sctx.fillStyle = palette.coral;
    sctx.beginPath(); sctx.arc(sunX, bodyY, sunR * 0.31, 0, 7); sctx.fill();
    sctx.globalAlpha = 0.25; sctx.beginPath(); sctx.arc(sunX, bodyY, sunR * 0.5, 0, 7); sctx.fill();
    sctx.globalAlpha = 1; sctx.restore();
    // corona ticks, upper half only (the label sits below)
    sctx.save(); sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.6;
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i / 6) * Math.PI;
      const c = Math.cos(a), s2 = Math.sin(a);
      inkLine(sctx, sunX + c * (sunR + 3), bodyY + s2 * (sunR + 3), sunX + c * (sunR + 10), bodyY + s2 * (sunR + 10), 130 + i, 0.3);
    }
    sctx.restore();
    noteRect('body51', sunX - sunR - 12, bodyY - sunR - 12, sunX + sunR + 12, bodyY + sunR + 2); // rays (upper half only) included in the sun's bounds
    drawBody(earthX, bodyY, earthR, 52, true);
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.setLineDash([2, 6]); sctx.lineWidth = 1.2;
    inkLine(sctx, sunX + sunR + 2, bodyY, earthX - earthR - 2, bodyY, 104, 0.5);
    sctx.setLineDash([]); sctx.restore();
    const f = pulseFrac(scene);
    if (f !== null) {
      const sx0 = sunX + sunR + 2, sx1 = earthX - earthR - 2;
      if (!scene.arrived) {
        for (let i = 1; i <= 3; i++) {
          const tf = f - i * 0.03;
          if (tf <= 0) break;
          sctx.save(); sctx.globalAlpha = 0.36 - i * 0.09; sctx.fillStyle = palette.coral;
          sctx.beginPath(); sctx.arc(sx0 + (sx1 - sx0) * tf, bodyY, 3.4 - i * 0.7, 0, 7); sctx.fill();
          sctx.restore();
        }
      }
      drawPulseDot(sx0 + (sx1 - sx0) * f, bodyY);
    }
    drawArriveRing(earthX, bodyY, fxProg(scene.arriveFx), 177, 20);
    const st2 = 'Sun', et = 'Earth';
    sctx.save(); sctx.font = `600 14px ${UI_FONT}`;
    const sw2 = sctx.measureText(st2).width, ew = sctx.measureText(et).width; sctx.restore();
    // labels sit a fixed 16px below their bodies; the cramped bodyY cap keeps them off the caption
    // narrow: the sun's label rides its right edge instead - below it, the two-row dock covers it (gate Nov 25)
    const sunLabY = NV ? bodyY - 6 : bodyY + sunR + 16, earthLabY = bodyY + earthR + 16;
    inkText(sctx, st2, NV ? sunX + sunR + 6 : sunX - sw2 / 2, sunLabY, 14); noteText('sunLab', st2, NV ? sunX + sunR + 6 : sunX - sw2 / 2, sunLabY, 14);
    inkText(sctx, et, earthX - ew / 2, earthLabY, 14); noteText('earthLab', et, earthX - ew / 2, earthLabY, 14);
  } else if (id === 'star') {
    msg = scene.checked
      ? 'Tonight\'s light left that star 4.3 years ago.'
      : 'One small star, very far away. Its light is on the road.';
    if (NV) msg = scene.checked ? 'This light left the star 4.3 years ago.' : 'One small star, very far away.';
    caption = '1 tick = 1 year - its light really travels 4.3 years';
    const crampedK = box.availH < 150;
    if (crampedK || NV) caption = ''; // the message already carries the 4.3-year fact
    const band = artBand(msg, caption, box.availH);
    const rStar = Math.max(28, Math.min(box.availH * 0.17, SW * 0.3)); // circle stays 56px+
    const starFloor = band.top + rStar;
    const starX = SW * 0.66, starY = Math.min(Math.max(starFloor, Math.min(cy - 34, box.availH - rStar - (crampedK ? 19 : 22))), band.bottom - 20 - rStar);
    const stl = 'the nearest star';
    sctx.save(); sctx.font = `600 14px ${UI_FONT}`;
    const sw3 = sctx.measureText(stl).width; sctx.restore();
    const labBox = { x0: starX - sw3 / 2 - 8, y0: starY + rStar + 16 - 14, x1: starX + sw3 / 2 + 8, y1: starY + rStar + 16 + 6 };
    // night field: scattered dots, kept out of the label box and the message band
    sctx.save(); sctx.strokeStyle = palette.ink;
    for (let i = 0; i < 14; i++) {
      const x = 20 + hash(i + 60) * (SW - 40), y = band.top + 2 + hash(i + 90) * Math.max(10, band.bottom - band.top - 8);
      if (x > labBox.x0 - 4 && x < labBox.x1 + 4 && y > labBox.y0 - 4 && y < labBox.y1 + 4) continue;
      inkLine(sctx, x - 2, y, x + 2, y, 110 + i, 0.2);
      inkLine(sctx, x, y - 2, x, y + 2, 120 + i, 0.2);
    }
    sctx.restore();
    // the star carries a quiet halo, so it reads as a source, not a speck
    const sg = sctx.createRadialGradient(starX, starY, 2, starX, starY, 24);
    sg.addColorStop(0, 'rgba(232,115,90,0.32)'); sg.addColorStop(1, 'rgba(232,115,90,0)');
    sctx.save(); sctx.fillStyle = sg;
    sctx.beginPath(); sctx.arc(starX, starY, 24, 0, 7); sctx.fill();
    sctx.restore();
    sctx.save(); sctx.fillStyle = palette.coral;
    sctx.beginPath(); sctx.arc(starX, starY, 6, 0, 7); sctx.fill();
    sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.4;
    inkLine(sctx, starX - 11, starY, starX + 11, starY, 140, 0.25);
    inkLine(sctx, starX, starY - 11, starX, starY + 11, 141, 0.25);
    inkLine(sctx, starX - 7, starY - 7, starX + 7, starY + 7, 142, 0.2);
    inkLine(sctx, starX - 7, starY + 7, starX + 7, starY - 7, 143, 0.2);
    sctx.strokeStyle = palette.ink; sctx.setLineDash([3, 4]); sctx.lineWidth = 1.3;
    inkCircle(sctx, starX, starY, rStar, 55, 0.6);
    sctx.setLineDash([]); sctx.restore();
    noteRect('starArt', starX - rStar - 2, starY - rStar - 2, starX + rStar + 2, starY + rStar + 2);
    const eyeX = SW * 0.24, eyeY = Math.min(cy + 42, box.availH - 22);
    drawEye(eyeX, eyeY, 56);
    inkText(sctx, stl, starX - sw3 / 2, starY + rStar + 16, 14); noteText('starLab', stl, starX - sw3 / 2, starY + rStar + 16, 14);
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.setLineDash([2, 6]); sctx.lineWidth = 1.2;
    inkLine(sctx, starX - rStar * 0.7, starY + rStar * 0.7, eyeX + 14, eyeY - 10, 105, 0.5);
    sctx.setLineDash([]); sctx.restore();
    if (scene.checked) {
      // the message rides home along the road, then blooms at the eye
      const cp = fxProg(scene.checkFx, EASE.outCubic);
      if (cp < 1) drawPulseDot(
        starX - rStar * 0.7 + (eyeX + 14 - (starX - rStar * 0.7)) * cp,
        starY + rStar * 0.7 + (eyeY - 10 - (starY + rStar * 0.7)) * cp,
      );
      if (cp > 0.8) drawArriveRing(eyeX + 10, eyeY - 6, (cp - 0.8) / 0.2, 178, 20);
    }
  } else if (id === 'transferScene') {
    // a far lighthouse planet and a clock reading noon
    msg = scene.flashSeen ? 'The flash arrived at exactly noon.' : 'A far planet has a lighthouse-lamp.';
    caption = box.availH < 150 ? 'the trip: 10 light-minutes' : 'the trip: 10 light-minutes - so when did it flash?';
    if (NV) { msg = scene.flashSeen ? 'Flash arrived at noon - a 10 light-minute trip.' : 'A far planet has a lighthouse-lamp.'; caption = ''; }
    const band = artBand(msg, caption, box.availH);
    const top = band.top;
    let clockR = Math.max(30, Math.min(box.availH * 0.17, SW * 0.2));
    clockR = Math.max(NV ? 14 : 24, Math.min(clockR, (band.bottom - 14 - top) / 2)); // NV floor 14: at 320x568 the band is ~40px, so a 30-floor clock overruns the band and its bottom edge meets the dock button (gate Nov 25)
    const clockX = SW * 0.26, clockY = Math.max(Math.min(cy - 2, box.availH - clockR - 14), top + clockR);
    const fp = scene.flashSeen ? fxProg(scene.flashFx, EASE.outCubic) : 1;
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.8;
    inkCircle(sctx, clockX, clockY, clockR, 61, 1.2);
    // quarter ticks: a real clock face, not a bare circle
    sctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 - Math.PI / 2;
      inkLine(sctx, clockX + Math.cos(a) * (clockR - 4), clockY + Math.sin(a) * (clockR - 4),
        clockX + Math.cos(a) * (clockR - 10), clockY + Math.sin(a) * (clockR - 10), 660 + i, 0.2);
    }
    sctx.lineWidth = 1.8;
    // the hands give the smallest celebratory quiver when the flash lands
    const wob = fp < 1 ? Math.sin(fp * 14) * (1 - fp) * 0.07 : 0;
    sctx.save();
    sctx.translate(clockX, clockY); sctx.rotate(wob); sctx.translate(-clockX, -clockY);
    inkLine(sctx, clockX, clockY, clockX, clockY - clockR + 8, 62, 0.3);
    inkLine(sctx, clockX, clockY, clockX, clockY - clockR + 14, 63, 0.3);
    sctx.restore();
    sctx.restore();
    noteRect('clockArt', clockX - clockR - 2, clockY - clockR - 2, clockX + clockR + 2, clockY + clockR + 2);
    // 'noon' sits right of the clock face, never under it
    inkText(sctx, 'noon', clockX + clockR + 8, clockY + 12, 14); noteText('noonLab', 'noon', clockX + clockR + 8, clockY + 12, 14);
    const plX = SW * 0.76, plY = Math.min(Math.max(Math.min(cy - 2, box.availH - 44), top + 28), band.bottom - 36);
    if (clockR > 44) { /* planet stays small: it is the far lighthouse */ }
    drawBody(plX, plY, 16, 64, false);
    // lighthouse beam stub
    sctx.save(); sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.5;
    inkLine(sctx, plX - 4, plY - 16, plX - 4, plY - 28, 65, 0.3);
    sctx.restore();
    const pll = innerWidth <= 360 ? 'lighthouse' : 'lighthouse planet'; // 320: the full pair overflows the canvas right edge when parked beside 'noon' (gate Nov 25)
    sctx.save(); sctx.font = `600 14px ${UI_FONT}`;
    const pw = sctx.measureText(pll).width, noonW = sctx.measureText('noon').width; sctx.restore();
    const plLabY = Math.min(plY + (innerWidth <= 360 ? 40 : 32), SH - box.dockH - 12); // plY is capped so this always clears the caption; +8 and a dock-aware ceiling at <=360 (gate Nov 25)
    // narrow: the pw-based right clamp jams the label against the noon label; park its left edge right of 'noon' instead
    const plLabX = innerWidth <= 360
      ? clockX + clockR + 8 + noonW + 8
      : Math.max(6, Math.min(plX - pw / 2, SW - pw - 6)); // clamp inside the canvas
    inkText(sctx, pll, plLabX, plLabY, 14); noteText('plLab', pll, plLabX, plLabY, 14);
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.setLineDash([2, 6]); sctx.lineWidth = 1.2;
    inkLine(sctx, plX - 20, plY - 8, clockX + clockR + 4, clockY - 14, 106, 0.5);
    sctx.setLineDash([]); sctx.restore();
    if (scene.flashSeen) {
      // the flash rides the road home, then rings the noon bell
      if (fp < 0.7) {
        const tt = fp / 0.7;
        drawPulseDot(plX - 20 + (clockX + clockR + 4 - (plX - 20)) * tt, plY - 8 + (clockY - 14 - (plY - 8)) * tt);
      } else {
        drawPulseDot(clockX + clockR + 8, clockY - 18);
        drawArriveRing(clockX, clockY, (fp - 0.7) / 0.3, 180, clockR + 6);
      }
    }
  }

  const subjMarks = { room: ['lampArt', 'eyeArt'], straight: ['lampArt', 'cardArt'], bounce: ['lampArt', 'mirrorArt', 'eyeArt'], moon: ['body41'], sun: ['body51'], star: ['starArt', 'eyeArt'], transferScene: ['clockArt'] }[id];
  if (subjMarks) {
    subjectFrom(...subjMarks);
    noteRect('stageBand', 0, 46, SW, box.availH + 20);
  }

  if (msg) fitCaption('message', msg, 16, 26, 14);
  if (caption) fitCaption('caption', caption, 16, box.availH + (box.availH < 150 ? 10 : 24), 14, box.availH + 30);
  markActed();
}

function drawCover(box) {
  // the cover owns its geometry (gate Nov 21: stageBox's cy squashes short stages)
  const narrow0 = innerWidth <= 360;
  const paintH = box.availH - (narrow0 ? 10 : 0); // 10px paper gap: the tagline's top edge touched the painted ground at 320x568 (gate Nov 24)
  // round 3 (gate Nov 21): a real dusk setting with depth - gradient sky, layered
  // hills, a ground plane that fills the stage, a winding road from the lantern
  // down to the waiting eye, lamplight pooling on the road, light pulses riding
  // the path, and the tagline drawn at every width.
  const availH = paintH;
  const t = scene ? scene.t : 0;
  const hy = Math.round(availH * (availH < 200 ? 0.42 : 0.52)); // horizon
  const depth = availH - hy;
  // dusk sky down to the horizon
  const sky = sctx.createLinearGradient(0, 0, 0, hy + 4);
  sky.addColorStop(0, '#2c3358'); sky.addColorStop(0.66, '#5c5578'); sky.addColorStop(1, '#c98a6d');
  sctx.save(); sctx.fillStyle = sky;
  sctx.beginPath(); sctx.rect(0, 0, SW, hy + 4); sctx.fill(); sctx.restore();
  // early stars
  sctx.save(); sctx.strokeStyle = '#efe9f4'; sctx.fillStyle = '#efe9f4';
  for (let i = 0; i < 12; i++) {
    const x = 14 + hash(i + 11) * (SW - 28), y = 6 + hash(i + 30) * Math.max(8, hy * 0.6);
    sctx.globalAlpha = 0.3 + hash(i + 77) * 0.4;
    if (hash(i + 51) > 0.62) {
      sctx.lineWidth = 1.1;
      sctx.beginPath(); sctx.moveTo(x - 2.2, y); sctx.lineTo(x + 2.2, y);
      sctx.moveTo(x, y - 2.2); sctx.lineTo(x, y + 2.2); sctx.stroke();
    } else { sctx.beginPath(); sctx.arc(x, y, 0.8 + hash(i + 5) * 0.8, 0, 7); sctx.fill(); }
  }
  sctx.restore();
  // ground plane fills the stage below the horizon (dusk-lit near it, dark below)
  const gr = sctx.createLinearGradient(0, hy, 0, availH);
  gr.addColorStop(0, '#6b4a55'); gr.addColorStop(0.35, '#463552'); gr.addColorStop(1, '#2e2740');
  sctx.save(); sctx.fillStyle = gr;
  sctx.beginPath(); sctx.rect(0, hy, SW, depth); sctx.fill(); sctx.restore();
  // layered hill silhouettes for depth
  sctx.save();
  sctx.fillStyle = '#3a3153';
  sctx.beginPath();
  sctx.moveTo(0, hy + depth * 0.1);
  sctx.quadraticCurveTo(SW * 0.25, hy - depth * 0.12, SW * 0.5, hy + depth * 0.06);
  sctx.quadraticCurveTo(SW * 0.75, hy + depth * 0.2, SW, hy + depth * 0.02);
  sctx.lineTo(SW, hy + depth * 0.34); sctx.lineTo(0, hy + depth * 0.34);
  sctx.closePath(); sctx.fill();
  sctx.fillStyle = '#332a48';
  sctx.beginPath();
  sctx.moveTo(0, hy + depth * 0.3);
  sctx.quadraticCurveTo(SW * 0.3, hy + depth * 0.16, SW * 0.62, hy + depth * 0.28);
  sctx.quadraticCurveTo(SW * 0.85, hy + depth * 0.38, SW, hy + depth * 0.3);
  sctx.lineTo(SW, hy + depth * 0.52); sctx.lineTo(0, hy + depth * 0.52);
  sctx.closePath(); sctx.fill();
  sctx.restore();
  // the cast: lantern high on the left, the waiting eye lower right
  const lampH = Math.max(26, Math.min(190, depth * (availH < 200 ? 0.72 : 0.62)));
  const lx = SW * 0.2, baseY = hy + depth * 0.38;
  const eyeX = SW * 0.78, eyeY = hy + depth * 0.62;
  const es = Math.min(lampH / 40, 3.4);
  // warm glow on the horizon behind the lantern (scene light lands on the road)
  const hor = sctx.createRadialGradient(lx, baseY, 4, lx, baseY, lampH * 1.4);
  hor.addColorStop(0, 'rgba(255,180,130,0.5)'); hor.addColorStop(1, 'rgba(255,180,130,0)');
  sctx.save(); sctx.fillStyle = hor;
  sctx.beginPath(); sctx.arc(lx, baseY, lampH * 1.4, 0, 7); sctx.fill(); sctx.restore();
  // the road: a lit surface widening toward the eye, edges + dashed centre
  const mx = (lx + eyeX) / 2 + lampH * 0.1, my = (baseY + eyeY) / 2 - depth * 0.1;
  sctx.save();
  sctx.beginPath();
  sctx.moveTo(lx - lampH * 0.14, baseY + 1);
  sctx.quadraticCurveTo(mx - lampH * 0.12, my, eyeX - es * 15, eyeY + es * 10);
  sctx.lineTo(eyeX + es * 15, eyeY + es * 16);
  sctx.quadraticCurveTo(mx + lampH * 0.3, my + depth * 0.08, lx + lampH * 0.14, baseY + 1);
  sctx.closePath();
  sctx.fillStyle = 'rgba(233,226,212,0.14)'; sctx.fill();
  sctx.strokeStyle = 'rgba(233,226,212,0.5)'; sctx.lineWidth = Math.max(1, lampH * 0.012);
  sctx.beginPath(); sctx.moveTo(lx - lampH * 0.14, baseY + 1);
  sctx.quadraticCurveTo(mx - lampH * 0.12, my, eyeX - es * 15, eyeY + es * 10);
  sctx.moveTo(lx + lampH * 0.14, baseY + 1);
  sctx.quadraticCurveTo(mx + lampH * 0.3, my + depth * 0.08, eyeX + es * 15, eyeY + es * 16);
  sctx.stroke();
  sctx.setLineDash([3, 7]);
  sctx.strokeStyle = 'rgba(255,214,150,0.85)'; sctx.lineWidth = Math.max(1.2, lampH * 0.018);
  sctx.beginPath(); sctx.moveTo(lx, baseY + 1);
  sctx.quadraticCurveTo(mx + lampH * 0.06, my + depth * 0.03, eyeX, eyeY + es * 13);
  sctx.stroke();
  sctx.setLineDash([]); sctx.restore();
  // lamplight pooling on the road at the post's foot
  const pool = sctx.createRadialGradient(lx, baseY, 2, lx, baseY, lampH * 0.5);
  pool.addColorStop(0, 'rgba(255,196,150,0.6)'); pool.addColorStop(1, 'rgba(255,196,150,0)');
  sctx.save(); sctx.fillStyle = pool;
  sctx.beginPath(); sctx.ellipse(lx, baseY + 1, lampH * 0.5, Math.max(4, lampH * 0.08), 0, 0, 7); sctx.fill();
  sctx.restore();
  // the lantern, modeled: post, cap, paper-panel lamp with a warm flame, glow
  sctx.save(); sctx.translate(lx, baseY);
  const u = lampH / 100;
  sctx.strokeStyle = palette.ink; sctx.lineWidth = Math.max(1.4, 2.4 * u);
  sctx.lineCap = 'round';
  sctx.beginPath(); sctx.moveTo(0, 0); sctx.lineTo(0, -62 * u); sctx.stroke();
  sctx.save(); sctx.fillStyle = palette.ink; sctx.globalAlpha = 0.25;
  sctx.beginPath(); sctx.ellipse(0, 1, 16 * u, 2.8 * u, 0, 0, 7); sctx.fill(); sctx.restore();
  const gg = sctx.createRadialGradient(0, -70 * u, 3, 0, -70 * u, 34 * u);
  gg.addColorStop(0, palette.coral); gg.addColorStop(1, 'rgba(232,115,90,0)');
  sctx.save(); sctx.globalAlpha = 0.65; sctx.fillStyle = gg;
  sctx.beginPath(); sctx.arc(0, -70 * u, 34 * u, 0, 7); sctx.fill(); sctx.restore();
  // cap
  sctx.fillStyle = palette.ink;
  sctx.beginPath(); sctx.moveTo(-10 * u, -86 * u); sctx.lineTo(10 * u, -86 * u);
  sctx.lineTo(6 * u, -92 * u); sctx.lineTo(-6 * u, -92 * u); sctx.closePath(); sctx.fill();
  // paper-panel lamp body
  sctx.fillStyle = palette.paper;
  sctx.beginPath();
  sctx.moveTo(-15 * u, -62 * u); sctx.lineTo(15 * u, -62 * u);
  sctx.lineTo(9 * u, -86 * u); sctx.lineTo(-9 * u, -86 * u);
  sctx.closePath(); sctx.fill();
  sctx.strokeStyle = palette.ink; sctx.lineWidth = Math.max(1.2, 1.8 * u);
  sctx.beginPath();
  sctx.moveTo(-15 * u, -62 * u); sctx.lineTo(15 * u, -62 * u);
  sctx.lineTo(9 * u, -86 * u); sctx.lineTo(-9 * u, -86 * u);
  sctx.closePath(); sctx.stroke();
  // frame ribs
  sctx.beginPath(); sctx.moveTo(0, -62 * u); sctx.lineTo(0, -86 * u); sctx.stroke();
  // the flame inside
  sctx.fillStyle = palette.coral;
  sctx.beginPath(); sctx.arc(0, -72 * u, 5.6 * u, 0, 7); sctx.fill();
  sctx.fillStyle = '#fff3df';
  sctx.beginPath(); sctx.arc(-1.3 * u, -73.4 * u, 2.2 * u, 0, 7); sctx.fill();
  sctx.restore();
  // the waiting eye, modeled and large
  sctx.save(); sctx.translate(eyeX, eyeY);
  sctx.scale(es, es); drawEye(0, 0, 7);
  sctx.restore();
  // light pulses riding the road from the lamp to the eye (attract loop)
  sctx.save();
  for (let j = 0; j < 3; j++) {
    const ph = ((t * 0.4 + j / 3) % 1);
    const bx = (1 - ph) * (1 - ph) * lx + 2 * (1 - ph) * ph * (mx + lampH * 0.06) + ph * ph * eyeX;
    const by = (1 - ph) * (1 - ph) * (baseY + 1) + 2 * (1 - ph) * ph * (my + depth * 0.03) + ph * ph * (eyeY + es * 13);
    sctx.globalAlpha = 0.9 * (1 - Math.abs(ph - 0.5) * 0.7);
    if (j === 0) {
      const pg2 = sctx.createRadialGradient(bx, by, 1, bx, by, 9);
      pg2.addColorStop(0, palette.coral); pg2.addColorStop(1, 'rgba(232,115,90,0)');
      sctx.fillStyle = pg2;
      sctx.beginPath(); sctx.arc(bx, by, 9, 0, 7); sctx.fill();
    }
    sctx.fillStyle = palette.coral;
    sctx.beginPath(); sctx.arc(bx, by, 3.2 - j * 0.5, 0, 7); sctx.fill();
  }
  sctx.restore();
  noteRect('coverLamp', lx - lampH * 0.5, baseY - lampH, lx + lampH * 0.5, baseY + 4);
  // the tagline is drawn at every width (gate Nov 21): at <=360 the stage reserves
  // only a 20px gap above the dock, so the caption sits tighter there
  const narrow = narrow0;
  fitCaption('caption', 'every picture arrives a little late', 16,
    narrow ? box.availH + 14 : box.availH + (box.availH < 150 ? 10 : 24),
    14, narrow ? box.availH + 19 : box.availH + 30);
}


/* ---------- animation: on-demand, learner-started ---------- */
let lastWall = null, rafId = null;
/* start a transient flourish; returns a handle whose progress is read in draw(). */
function startFx(dur) {
  const f = { t0: scene.fxT, dur, done: false };
  scene.fx.push(f);
  if (!rafId && !reducedMotion) { lastWall = null; rafId = requestAnimationFrame(tick); }
  return f;
}
/* eased progress of a flourish; a missing or finished flourish reads as 1 (settled). */
function fxProg(f, ease = EASE.outCubic) {
  if (!f) return 1;
  const raw = Math.min(1, (scene.fxT - f.t0) / f.dur);
  if (raw >= 1) f.done = true;
  return ease(raw);
}
function fxPending() { return !!(scene && scene.fx.some((f) => !f.done)); }
function loopActive() { return scene && !reducedMotion && (scene.playing || fxPending()); }
function tick(now) {
  rafId = null;
  if (!loopActive()) return;
  if (lastWall === null) lastWall = now;
  const dt = Math.min(0.1, (now - lastWall) / 1000);
  lastWall = now;
  scene.fxT += dt;
  if (scene.playing) scene.t += dt;
  if (scene.playing && scene.trip && scene.pulseT !== null && !scene.arrived) {
    scene.pulseT += dt / scene.secPerTick;
    if (scene.pulseT >= scene.trip.ticks) {
      scene.arrived = true; scene.playing = false;
      if (!scene.arriveFx) scene.arriveFx = startFx(0.55); // the arrival bloom
    }
  }
  draw();
  if (scene.fx.length > 12) scene.fx = scene.fx.filter((f) => !f.done);
  if (loopActive() && !rafId) rafId = requestAnimationFrame(tick);
}
function startLoop() {
  if (reducedMotion) {
    // static equivalent: show the end state at once
    if (scene.trip) scene.arrived = true;
    draw(); renderGuide(); return;
  }
  scene.playing = true; lastWall = null;
  if (!rafId) rafId = requestAnimationFrame(tick);
}
function sendPulse() {
  scene.pulseT = 0; scene.arrived = false; scene.arriveFx = null;
  if (reducedMotion) { scene.arrived = true; }
  else startLoop();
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
  const lab = document.createElement('p');
  lab.className = 'dock-label';
  lab.textContent = 'Answer below to go on ↓';
  if (!(locked && zone.active === 'question')) lab.style.visibility = 'hidden'; // row keeps its height: no entry->acted jump
  dock.appendChild(lab);
  if (locked && zone.active === 'question') {
    // hidden-not-disabled: spent scene controls leave; the plain-text label stays
    [...dock.querySelectorAll('button')].forEach((b) => { b.classList.add('gone'); b.tabIndex = -1; });
  }
}
function buildDock() {
  const dock = $('scene-dock');
  dock.innerHTML = '';
  if (!scene) return;
  const id = scene.id;
  const ms = $('model-stage');
  if (ms) {
    ms.classList.toggle('stage-mid', id === 'transferScene');
    ms.classList.toggle('stage-roomy', id !== 'cover' && id !== 'transferScene');
  }
  if (id === 'room') {
    dock.appendChild(dockButton(scene.lit ? 'Send it again' : 'Switch it on', () => {
      scene.lit = true;
      if (!reducedMotion) scene.igniteFx = startFx(0.45);
      sendPulse();
    }));
  } else if (id === 'straight') {
    dock.appendChild(dockButton(scene.blocked ? 'Slide the card away' : 'Slide in a card', () => {
      scene.blocked = !scene.blocked;
      if (!reducedMotion) {
        scene.cardOut = !scene.blocked;
        scene.cardFx = startFx(scene.blocked ? 0.38 : 0.26);
        if (scene.blocked) scene.shadowFx = startFx(0.55);
      }
    }));
  } else if (id === 'bounce') {
    dock.appendChild(dockButton(scene.bounced ? 'Bounce it again' : 'Bounce the light', () => {
      scene.bounced = true;
      if (!reducedMotion) scene.beamFx = startFx(0.75);
    }, { pressed: scene.bounced }));
  } else if (id === 'moon' || id === 'sun') {
    dock.appendChild(dockButton(scene.pulseT !== null ? 'Send it again' : 'Send the light', () => {
      sendPulse();
    }));
  } else if (id === 'star') {
    dock.appendChild(dockButton('Check its message', () => {
      scene.checked = true;
      if (!reducedMotion) scene.checkFx = startFx(0.6);
    }, { pressed: scene.checked }));
  } else if (id === 'transferScene') {
    dock.appendChild(dockButton('See the flash arrive', () => {
      scene.flashSeen = true;
      if (!reducedMotion) scene.flashFx = startFx(0.8);
    }, { pressed: scene.flashSeen }));
  }
  finishDock(dock);
}

/* ---------- journey rendering ---------- */
const answerEls = [];
let lastGuideStep = -1;

function renderGuide() {
  const st = STEPS[journey.step];
  // a fresh step rises in gently; re-renders within a step stay still
  if (journey.step !== lastGuideStep) {
    lastGuideStep = journey.step;
    if (!reducedMotion) {
      const g = $('guide');
      g.classList.remove('step-enter'); void g.offsetWidth; g.classList.add('step-enter');
      clearTimeout(g._seT);
      g._seT = setTimeout(() => g.classList.remove('step-enter'), 500);
    }
  }
  const zone = zoneState(st);
  $('workshop').dataset.zone = zone.active; // dots-hide keys on this: hidden only while the question is unanswered
  $('step-title').textContent = st.title;
  const isTransfer = !!st.transfer;
  $('step-copy').textContent = isTransfer
    ? 'See the flash arrive first, then answer.'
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
      if (zone.active === 'scene') { b.classList.add('gone'); b.tabIndex = -1; }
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
  {
    const fbEl = $('feedback');
    fbEl.innerHTML = '';
    if (fb) {
      const parts = fb.split(/\n\n+/).flatMap((part) => part.match(/(?:[^.!?]|\.\d)+(?:[.!?]+(?!\d)\s*|$)/g) || [part]); // decimals are not sentence ends: '4.3 years' stays whole (release find, Nov 25)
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
  if (fb) { // feedback must never rest clipped at the port's bottom edge (gate Nov 24)
    const fbEl = $('feedback');
    fbEl.scrollIntoView({ block: 'nearest' });
    const chip = document.querySelector('#answers .choice-settled.chosen');
    if (chip) { // lift the chip in too when it costs the feedback nothing
      const port = $('guide-content').getBoundingClientRect();
      const cr = chip.getBoundingClientRect();
      const fr = fbEl.getBoundingClientRect();
      if (cr.top < port.top - 1 && fr.bottom + (port.top - cr.top) <= port.bottom) chip.scrollIntoView({ block: 'nearest' });
    }
  }
  else $('guide-content').scrollTop = 0; // a fresh step always starts at its top
  $('step-title').focus({ preventScroll: true });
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
    sceneT: scene ? scene.t : null,
    lit: scene ? !!scene.lit : null,
    arrived: scene ? !!scene.arrived : null,
    blocked: scene ? !!scene.blocked : null,
    bounced: scene ? !!scene.bounced : null,
    checked: scene ? !!scene.checked : null,
    flashSeen: scene ? !!scene.flashSeen : null,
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

/* ---------- test hooks ---------- */
window.__lm = { ev: journeyEvidence };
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
