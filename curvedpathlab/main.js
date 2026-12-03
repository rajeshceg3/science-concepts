// The Curved-Path Lab - main app. Charcoal-and-ink scenes driven only by
// model.js. One active zone at a time; calm main view; learner-started
// motion; the honest limits stay visible.
import { grazingArcsec, drawnBendDegrees, R_SUN } from './model.js';
import {
  questions, transfer, teachback, STEP_COUNT, createJourney, reduceJourney,
} from './learning.js';

const $ = (id) => document.getElementById(id);
const sceneCanvas = $('scene');
const sctx = sceneCanvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const STEPS = [
  { id: 'cover', title: 'How can a straight line curve?',
    copy: 'Hi, I am your path coach! Light always takes the straightest path. Yet starlight grazing the Sun arrives bent, and we measured it. Let us find out how.',
    scene: 'cover' },
  { id: 'flat', title: 'What does a ball do on flat ground?',
    copy: 'First: ordinary flat ground. Where does a rolling ball go?',
    question: 'flat', scene: 'flat' },
  { id: 'dip', title: 'What happens when the ground has a dip?',
    copy: 'A heavy ball sits on the floor and makes a dip. One roll passes far from it, one close.',
    question: 'dip', scene: 'dip' },
  { id: 'picture', title: 'What is the dip really a picture of?',
    copy: 'Time for the honest step. The dip is a picture of something invisible.',
    question: 'picture', scene: 'grid' },
  { id: 'sunlight', title: 'Does the Sun really bend starlight?',
    copy: 'Starlight passes the Sun, one ray grazing close and one far away.',
    question: 'expert', scene: 'sun' },
  { id: 'eclipse', title: 'How do you check a bend that tiny?',
    copy: 'A bend that tiny needs the Sun hidden. In an eclipse, stars appear beside it.',
    question: 'eclipse', scene: 'eclipse' },
  { id: 'lens', title: 'What happens when something far bigger bends light?',
    copy: 'Now the huge view: a whole cluster of galaxies sits between us and a faraway galaxy.',
    question: 'lens', scene: 'lens' },
  { id: 'transfer', title: 'The globe walkers: do straight paths always stay apart?', scene: 'globe', transfer: true },
];

/* ---------- one active zone at a time ---------- */
function stepNeeds(st) {
  if (st.id === 'cover') return null;
  const action = {
    flat: 'roll', dip: 'dip', picture: 'curve',
    sunlight: 'shine', eclipse: 'eclipse', lens: 'look', transfer: 'walk',
  }[st.id];
  return { action, question: st.transfer ? 'transfer' : st.question || null };
}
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
  /* Socratic order (the user's rule): the question comes FIRST; the toy stays
     locked until a guess is committed; then touch and watch; a wrong guess earns
     one more try. Next only on the learner's press. */
  if (!guessMade(st)) return { active: 'question', nextEnabled: false };
  if (!journey.acted[st.id]) return { active: 'scene', nextEnabled: false };
  if (!questionDone(st)) return { active: 'question', nextEnabled: false };
  return { active: 'done', nextEnabled: true };
}
function markActed() {
  const st = STEPS[journey.step];
  const n = stepNeeds(st);
  if (!n || journey.acted[st.id] || !scene) return;
  let ok = false;
  if (n.action === 'roll') ok = !!scene.rolled;
  else if (n.action === 'dip') ok = !!scene.rolled;
  else if (n.action === 'curve') ok = !!scene.curved;
  else if (n.action === 'shine') ok = !!scene.shone;
  else if (n.action === 'eclipse') ok = !!scene.eclipsed;
  else if (n.action === 'look') ok = !!scene.looked;
  else if (n.action === 'walk') ok = !!scene.walked;
  if (ok) {
    journey = reduceJourney(journey, { type: 'acted', step: st.id });
    /* a RIGHT guess is confirmed by the toy: settle on the spot. A wrong guess
       stays open for the verdict state's second try. */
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
  const base = { id: step.scene, stepId: step.id, playing: false, t: 0, prog: 0, idle: 0 };
  if (step.scene === 'flat' || step.scene === 'dip') return { ...base, rolled: false };
  if (step.scene === 'grid') return { ...base, curved: false };
  if (step.scene === 'sun') return { ...base, shone: false };
  if (step.scene === 'eclipse') return { ...base, eclipsed: false };
  if (step.scene === 'lens') return { ...base, looked: false };
  if (step.scene === 'globe') return { ...base, walked: false };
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
const labX = (x) => (artTf && artTf.k > 1 ? artTf.vcx - (artTf.cx - 16) / artTf.k : x); // r8: under a scale-up, labels hug the real left margin
let artTf = null; // {cx, cyActual, cyRef, k} while scene art draws under a fit-scale
const tfX = (x) => (artTf ? artTf.cx + (x - (artTf.vcx ?? artTf.cx)) * artTf.k : x);
const tfY = (y) => (artTf ? artTf.cyActual + (y - artTf.cyRef) * artTf.k : y);
function noteRect(name, x0, y0, x1, y1) {
  x0 = tfX(x0); x1 = tfX(x1); y0 = tfY(y0); y1 = tfY(y1);
  const cur = layoutMarks[name];
  layoutMarks[name] = cur
    ? { x0: Math.min(cur.x0, x0), y0: Math.min(cur.y0, y0), x1: Math.max(cur.x1, x1), y1: Math.max(cur.y1, y1) }
    : { x0, y0, x1, y1 };
}
function planCaption(str, x, y, size, maxBottom) {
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
    return { lines: [{ str: out, y }], size: s, top: y - s, bottom: y + s * 0.3 };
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
  const lines = [{ str: line1, y: y1 }];
  if (line2) lines.push({ str: line2, y: y2 });
  return { lines, size: s, top: y1 - s, bottom: (line2 ? y2 : y1) + s * 0.3 };
}
function fitCaption(name, str, x, y, size, maxBottom) {
  const plan = planCaption(str, x, y, size, maxBottom);
  plan.lines.forEach((ln, i) => {
    inkText(sctx, ln.str, x, ln.y, plan.size);
    noteText(i ? name + '2' : name, ln.str, x, ln.y, plan.size);
  });
}
/* bottom label pairs (eclipse/lens/globe/sun): the pair stacks gap px apart and its
   rendered bottom stays 8px above the caption's rendered top. Labels draw under the
   fit transform, so the gap and the limit convert to REF space: rendered gaps no
   longer shrink with k, and a wrapped caption can never lift into the pair (gate r2:
   the 700-760 compact band's short stage collapsed all three lanes onto each other). */
function pairSlots(box, captionStr, preferredTop) {
  const compactLand = innerWidth > 420 && innerWidth < 700 && innerHeight <= 450; // short-landscape two-column band: plan like wide shells (gate r4: rows stacked onto the caption)
  if ((box.k || 1) > 1 && captionStr) {
    // r8 scale-up: the art grew, so the label pair rides just above the caption, in scaled-art coordinates
    const kk = box.k, plan = planCaption(captionStr, 16, box.availH + 24, 14, box.availH + (innerWidth <= 420 ? 48 : 30));
    const limCanvas = plan.top - 8 - 14 * 0.3;
    const limRef = box.cyRef + (limCanvas - box.cyActual) / kk;
    return [limRef - 22 / kk, limRef];
  }
  if (innerWidth < 700 && !compactLand) { const t = preferredTop; return [t, t + 16]; } // narrow stacked shells keep the gate-cleared tuned placements
  const k = box.k || 1;
  const gap = 22 / k; // 14px glyph box (baseline -14..+4.2) + ~4px air, rendered
  let top = preferredTop;
  if (captionStr) {
    const plan = planCaption(captionStr, 16, box.availH + 24, 14, box.availH + (innerWidth <= 420 ? 48 : 30));
    const limCanvas = plan.top - 8 - 14 * 0.3; // second label's baseline: box bottom stays 8px over the caption
    const limRef = k < 1 ? box.cyRef + (limCanvas - box.cyActual) / k : limCanvas;
    top = Math.min(top, limRef - gap);
  }
  return [top, top + gap];
}
function noteText(name, str, x, y, size, align = 'left') {
  // inkText compensates the fit-scale (font size/k under scale k), so glyphs
  // render at `size` px: record the TRUE rendered box, not the k-shrunk one
  // (gate Nov 22: marks reported narrower than the visible glyphs at k<1).
  sctx.save();
  sctx.font = `600 ${size}px system-ui, sans-serif`;
  const w = sctx.measureText(str).width;
  sctx.restore();
  const X = tfX(x), Y = tfY(y);
  const x0 = align === 'center' ? X - w / 2 : X;
  const r = { x0, y0: Y - size, x1: x0 + w, y1: Y + size * 0.3 };
  const cur = layoutMarks[name];
  layoutMarks[name] = cur
    ? { x0: Math.min(cur.x0, r.x0), y0: Math.min(cur.y0, r.y0), x1: Math.max(cur.x1, r.x1), y1: Math.max(cur.y1, r.y1) }
    : r;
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
const TUNED_AH = 139; // the art + fixed chips were tuned for this availH (short-band stage floor with the acted dock)
// the tuned frame's USED range: every scene mark lives inside ref y 28..153.
// The fixed chips (message above, caption below) do NOT scale - so the fit maps
// exactly that used range into the clear band between them, preserving every
// tuned relative clearance at any stage height (320 collision class, Nov 20).
const REF_TOP = 28, REF_BOT = 153, REF_CY = (REF_TOP + REF_BOT) / 2;
function stageBox() {
  const dockH = $('scene-dock').offsetHeight || 0;
  const availH = SH - dockH - 12 - (innerWidth <= 420 ? 56 : 34); // narrow: room for a two-line caption below the art
  const bandTop = 32, bandBot = availH + 10; // message ends ~30, caption starts ~availH+12
  // r8 (option C): on a tall portrait phone stage the art is drawn LARGER, not floated small: k may rise to 1.55
  const tallPhone = innerWidth <= 420 && innerHeight > innerWidth * 1.4;
  const k = Math.min(tallPhone ? 1.55 : 1, Math.max(0.05, (bandBot - bandTop) / (REF_BOT - REF_TOP)));
  const kk = k > 1 && k < 1.08 ? 1 : k; // a sliver of growth is not worth leaving the tuned frame
  const cyActual = (bandTop + bandBot) / 2;
  return { availH, cx: SW / 2, cy: kk !== 1 ? REF_CY : cyActual, cyActual, cyRef: REF_CY, k: kk, hArt: kk !== 1 ? TUNED_AH : availH };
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

  let realSW = null;
  if (box.k !== 1) {
    // k > 1 (tall phone): draw in a virtual width SW / k so full-width lanes still fit after the scale-up
    const cxReal = SW / 2;
    if (box.k > 1) { realSW = SW; SW = SW / box.k; box.cx = SW / 2; }
    sctx.save();
    sctx.translate(cxReal, box.cyActual); sctx.scale(box.k, box.k); sctx.translate(-box.cx, -box.cyRef);
    artTf = { cx: cxReal, vcx: box.cx, cyActual: box.cyActual, cyRef: box.cyRef, k: box.k };
  }

  if (st.scene === 'flat') {
    const floorY = box.cy + 30;
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.6;
    inkLine(sctx, 24, floorY, SW - 24, floorY, 600, 0.7);
    sctx.restore();
    noteRect('floorArt', 20, floorY - 4, SW - 20, floorY + 12);
    const bx = 30 + scene.prog * (SW - 92);
    if (scene.prog > 0) {
      sctx.save(); sctx.strokeStyle = palette.sky; sctx.lineWidth = 1.1; sctx.setLineDash([3, 5]);
      inkLine(sctx, 34, floorY - 8, bx, floorY - 8, 601, 0.3);
      sctx.setLineDash([]); sctx.restore();
    }
    sctx.save(); sctx.fillStyle = palette.coral;
    sctx.beginPath(); sctx.arc(bx, floorY - 8, 7, 0, 7); sctx.fill();
    sctx.restore();
    msg = scene.rolled ? 'Straight as a ruler, nothing bent it.' : 'Flat ground, one ball.';
    caption = 'the simplest ground in the world';
  } else if (st.scene === 'dip') {
    const cdip = SW / 2 + 40;
    // short landscape: lift the dip group so its arc bottom clears the caption lane (gate r4 r2)
    const dipLift = (innerWidth > 420 && innerWidth < 700 && innerHeight <= 450) ? 8 : 0;
    // heavy ball sitting in its dip
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.6;
    inkLine(sctx, 24, box.cy + 44 - dipLift, cdip - 40, box.cy + 44 - dipLift, 610, 0.5);
    inkLine(sctx, cdip + 40, box.cy + 44 - dipLift, SW - 24, box.cy + 44 - dipLift, 611, 0.5);
    sctx.beginPath(); sctx.arc(cdip, box.cy + 20 - dipLift, 40, 0.35, Math.PI - 0.35); sctx.stroke();
    sctx.restore();
    sctx.save(); sctx.fillStyle = palette.ink;
    sctx.beginPath(); sctx.arc(cdip, box.cy + 44 - dipLift, 14, 0, 7); sctx.fill();
    sctx.restore();
    noteRect('dipArt', cdip - 44, box.cy + 20 - dipLift, cdip + 44, box.cy + 62 - dipLift);
    const farY = (x) => box.cy - 30 + 10 * Math.exp(-(((x - cdip) / 80) ** 2));
    const nearY = (x) => box.cy + 6 + 30 * Math.exp(-(((x - cdip) / 70) ** 2));
    const trail = (yfn, upto, seed) => {
      sctx.save(); sctx.fillStyle = palette.sky;
      for (let x = 30; x <= upto; x += 12) {
        sctx.beginPath(); sctx.arc(x, yfn(x), 2.4, 0, 7); sctx.fill();
      }
      sctx.restore();
    };
    const p1 = Math.min(1, scene.prog / 0.5);          // far roll
    const p2 = Math.max(0, (scene.prog - 0.5) / 0.5);  // near roll
    if (p1 > 0) {
      const fx = 30 + p1 * (SW - 60);
      trail(farY, fx, 620);
      if (p1 < 1) { sctx.save(); sctx.fillStyle = palette.coral; sctx.beginPath(); sctx.arc(fx, farY(fx), 7, 0, 7); sctx.fill(); sctx.restore(); }
      noteRect('farPath', 28, box.cy - 40, SW - 28, box.cy - 18);
    }
    if (p2 > 0) {
      const nx = 30 + p2 * (SW - 60);
      trail(nearY, nx, 630);
      if (p2 < 1) { sctx.save(); sctx.fillStyle = palette.coral; sctx.beginPath(); sctx.arc(nx, nearY(nx), 7, 0, 7); sctx.fill(); sctx.restore(); }
      noteRect('nearPath', 28, box.cy + 2, cdip - 46, box.cy + 38);
    }
    if (scene.rolled) {
      if (!(innerWidth > 420 && innerWidth < 700 && innerHeight <= 450)) {
        // short landscape: the compressed stage leaves <4px between the path art and both
        // label rows - no clear lane, so the message carries the meaning (gate r4 r2 audit)
        const fl = 'far pass: barely bends';
        inkText(sctx, fl, 30, box.cy - 48, 14, palette.ink);
        noteText('farLab', fl, 30, box.cy - 48, 14);
        const nl = 'near pass: bends most';
        inkText(sctx, nl, 30, box.cy - 3, 14, palette.coralInk); // the 20px lane between the two path boxes (gate r2)
        noteText('nearLab', nl, 30, box.cy - 3, 14);
      }
      msg = 'Closer to the dip, harder the bend.';
    } else {
      msg = 'One heavy ball, one dip.';
    }
    caption = scene.rolled ? 'the ground changed shape, so the path did' : '';
  } else if (st.scene === 'grid') {
    const sunY = box.cy + 2;
    const sag = (yk) => scene.prog * 16 * Math.exp(-Math.abs(yk - sunY) / 26);
    const yk0 = Math.max(box.cy - 44, STAGE_TOP + 24);
    // short landscape: cap row spacing so the grid's bottom stroke box clears the caption
    // lane (availH+24) by 4px (gate r4 r2 audit)
    const compactSyCap = (innerWidth > 420 && innerWidth < 700 && innerHeight <= 450)
      ? Math.max(10, (box.availH - 29 - yk0) / 4) : 99;
    const sy = Math.min(23, (box.hArt - 24 - yk0) / 4, compactSyCap);
    for (let k = 0; k < 5; k++) {
      const yk = yk0 + k * sy;
      sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.1;
      sctx.beginPath();
      sctx.moveTo(24, yk);
      sctx.quadraticCurveTo(box.cx, yk + 2 * sag(yk), SW - 24, yk);
      sctx.stroke();
      sctx.restore();
    }
    noteRect('gridArt', 22, yk0 - 2, SW - 22, yk0 + 4 * sy + 18);
    if (scene.prog > 0.05) {
      sctx.save(); sctx.fillStyle = palette.coral; sctx.globalAlpha = Math.min(1, scene.prog * 2);
      sctx.beginPath(); sctx.arc(box.cx, sunY, 20, 0, 7); sctx.fill();
      sctx.restore();
    }
    // short landscape (421-699w x <=450h): no vertical room for the model label between the
    // two-line message and the grid's top stroke - the message carries the meaning (gate r4)
    const compactLand3 = innerWidth > 420 && innerWidth < 700 && innerHeight <= 450;
    if (!compactLand3) {
      const lab = scene.curved ? 'near the Sun: paths bend' : 'empty space: straight paths';
      const gly = Math.max(box.cy - 58, innerWidth <= 420 ? 54 : STAGE_TOP + 4); // narrow: stay below the two-line message zone
      inkText(sctx, lab, 30, gly, 14, palette.ink);
      noteText('gridLab', lab, 30, gly, 14);
    }
    if (scene.curved && box.k === 1 && box.availH >= 170) {
      // needs real room between the grid bottom and the caption; at tight
      // availH the caption already carries the honesty note
      const sheetPlan = planCaption('(a picture: space curves, no real sheet)', 16, box.hArt + 6, 14);
      const capPlan = planCaption('the picture is honest: only a picture', 16, box.availH + 24, 14, box.availH + (innerWidth <= 420 ? 48 : 30));
      const gridBot = layoutMarks.gridArt ? layoutMarks.gridArt.y1 : box.hArt;
      if (sheetPlan.top >= gridBot + 2 && sheetPlan.bottom <= capPlan.top + 0.5) {
        fitCaption('sheetLab', '(a picture: space curves, no real sheet)', 16, box.hArt + 6, 14);
      } // else: the caption carries the honesty note, as at availH < 170
    }
    // one line at 320 so the wrapped-message band never meets the model label (gate r3 hold)
    msg = scene.curved ? 'The Sun curves space around it.' : 'A flat grid of empty space.';
    caption = 'the picture is honest: only a picture';
  } else if (st.scene === 'sun') {
    const sunX = 110, sunY = box.cy - 10 - (innerHeight <= 450 && innerWidth > 420 ? 6 : 0);
    const grazeBend = drawnBendDegrees(R_SUN) * Math.PI / 180;      // toy: 24 degrees
    const farBend = drawnBendDegrees(4 * R_SUN) * Math.PI / 180;    // toy: 6 degrees
    const gy = sunY - 32;
    // short stages (fit-scale active): the far lane must stay inside the tuned
    // ref band - at ref y 6.5 the fit mapped it above the band top and it struck
    // through the fixed message line for the whole pass (livecheck, Nov 20 PM).
    const fy = Math.max(sunY - 74, innerWidth <= 420 ? 52 : ((innerWidth < 700 && innerHeight <= 450) ? 56 : REF_TOP + 12)); // lane top below the message zone even at the k=1 boundary; short landscape: the message wraps two lines (gate r4)
    // lane marks let the overlap gates check ray-vs-text on every pass, pre and
    // post action (horizontal segment only, clear of the sun disc it grazes).
    noteRect('farLane', 20, fy - 3, sunX - 38, fy + 3);
    noteRect('grazeLane', 20, gy - 3, sunX - 38, gy + 3);
    const ray = (y0, bend, prog, seed) => {
      // path: flat to the kink at the Sun, then deflected downward
      const kx = sunX;
      const xe = SW - 24;
      const ye = y0 + Math.tan(bend) * (xe - kx);
      const pts = [[24, y0], [kx, y0], [xe, ye]];
      const seg1 = (kx - 24), seg2 = Math.hypot(xe - kx, ye - y0);
      const total = seg1 + seg2;
      let d = prog * total;
      sctx.save(); sctx.strokeStyle = palette.coral; sctx.lineWidth = 1.6;
      sctx.beginPath(); sctx.moveTo(24, y0);
      if (d <= seg1) { sctx.lineTo(24 + d, y0); }
      else {
        sctx.lineTo(kx, y0); d -= seg1;
        const f = d / seg2;
        sctx.lineTo(kx + (xe - kx) * f, y0 + (ye - y0) * f);
      }
      sctx.stroke(); sctx.restore();
      // the flash at the tip
      let fx2, fy2;
      if (prog * total <= seg1) { fx2 = 24 + prog * total; fy2 = y0; }
      else { const f = (prog * total - seg1) / seg2; fx2 = kx + (xe - kx) * f; fy2 = y0 + (ye - y0) * f; }
      sctx.save(); sctx.fillStyle = palette.coral;
      sctx.beginPath(); sctx.arc(fx2, fy2, 4.5, 0, 7); sctx.fill();
      sctx.restore();
    };
    if (scene.prog > 0) { ray(fy, farBend, Math.min(1, scene.prog * 1.15), 650); ray(gy, grazeBend, scene.prog, 660); }
    sctx.save(); sctx.fillStyle = palette.coral; sctx.globalAlpha = 0.9;
    sctx.beginPath(); sctx.arc(sunX, sunY, 30, 0, 7); sctx.fill();
    sctx.restore();
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.4;
    inkCircle(sctx, sunX, sunY, 30, 670, 0.4);
    sctx.restore();
    noteRect('sunArt', sunX - 34, sunY - 34, sunX + 34, sunY + 33);
    if (scene.shone && !(innerWidth > 420 && innerWidth < 700 && innerHeight <= 450)) {
      // short landscape: disc bottom (~cy+23) to caption top leaves ~35px - no lane for two
      // label rows (need ~48 with air), and the deflected rays sweep the band (gate r4 r2)
      const fl = 'far pass: barely bends';
      const [fly, gly2] = pairSlots(box, 'real bend: dime-wide, a mile away', box.cy + (innerHeight <= 450 ? 47 : 40));
      inkText(sctx, fl, 28, fly, 14, palette.ink);
      noteText('farLab', fl, 28, fly, 14);
      const gl = 'grazing pass: bends most';
      inkText(sctx, gl, 28, gly2, 14, palette.coralInk);
      noteText('grazeLab', gl, 28, gly2, 14);
      msg = 'Both bend. Grazing bends most.'; // short form: the long line wrapped at the compact band and met the far ray (gate r2)
    } else {
      msg = 'One ray near, one ray far.';
    }
    caption = 'real bend: dime-wide, a mile away';
  } else if (st.scene === 'eclipse') {
    // short stages: the label pair needs a lane below the discs - lift the art
    const cx2 = box.cx, cy2 = box.cy + 8 - (innerWidth >= 700 && box.availH < 240 ? 26 : 0) - (box.k > 1 ? 14 : 0);
    // stars, shifted outward as the eclipse reveals them
    const shift = Math.max(0, Math.min(1, (scene.prog - 0.35) / 0.65));
    const stars = [35, 70, 105, 140].map((deg, i) => {
      const a = (deg * Math.PI) / 180;
      const r0 = box.k > 1 ? 46 : 58, r = r0 + shift * (box.k > 1 ? 6 : 8);
      return { oldX: cx2 + r0 * Math.cos(a), oldY: cy2 - r0 * Math.sin(a), x: cx2 + r * Math.cos(a), y: cy2 - r * Math.sin(a), seed: 700 + i };
    });
    if (scene.prog > 0.3) {
      sctx.save(); sctx.strokeStyle = palette.sky; sctx.lineWidth = 1; sctx.setLineDash([2, 3]);
      stars.forEach((st2) => { sctx.beginPath(); sctx.arc(st2.oldX, st2.oldY, 3, 0, 7); sctx.stroke(); });
      sctx.setLineDash([]); sctx.restore();
      sctx.save(); sctx.fillStyle = palette.coral;
      stars.forEach((st2) => { sctx.beginPath(); sctx.arc(st2.x, st2.y, 3.6, 0, 7); sctx.fill(); });
      sctx.restore();
      noteRect('starField', cx2 - 80, box.cy - 52, cx2 + 80, cy2 - 10);
    }
    // the Sun and the sliding Moon
    sctx.save(); sctx.fillStyle = palette.coral; sctx.globalAlpha = 0.9;
    sctx.beginPath(); sctx.arc(cx2, cy2, 26, 0, 7); sctx.fill();
    sctx.restore();
    const coverP = Math.min(1, scene.prog / 0.35);
    const moonX = cx2 + (box.k > 1 ? 62 : 90) * (1 - coverP);
    sctx.save(); sctx.fillStyle = palette.ink;
    sctx.beginPath(); sctx.arc(moonX, cy2, 26, 0, 7); sctx.fill();
    sctx.restore();
    noteRect('sunDisc', cx2 - 26, cy2 - 26, cx2 + 26, cy2 + 26);
    noteRect('moonDisc', moonX - 26, cy2 - 26, moonX + 26, cy2 + 26);
    if (scene.eclipsed && !(innerWidth > 420 && innerWidth < 700 && innerHeight <= 450)) {
      // short landscape: the discs and the two-line caption leave no lane for the label
      // pair - the star colors + message + caption carry it (gate r4: moon covered 'stars')
      const ol = 'where the stars were';
      const [oly, nly] = pairSlots(box, 'really photographed, at every total eclipse', Math.min(box.cy + 54, box.hArt - 12));
      inkText(sctx, ol, labX(28), oly, 14, palette.ink);
      noteText('oldLab', ol, labX(28), oly, 14);
      const nl = 'where they appear now'; // 'shifted' stays in the message; the long form ran off-canvas at 320 (gate r3)
      inkText(sctx, nl, labX(28), nly, 14, palette.coralInk);
      noteText('newLab', nl, labX(28), nly, 14);
      msg = 'Stars shifted, as predicted.';
    } else {
      msg = 'The Moon hides the glare.';
    }
    caption = 'really photographed, at every total eclipse';
  } else if (st.scene === 'lens') {
    // wide short stages: lift the ray system and soften the bend so the lower ray
    // clears the acted label pair's lane (gate r3: the lower cyan ray ran through
    // "a cluster bends light" at 740x360)
    const shortStage = innerWidth >= 700 && box.availH < 240;
    const lift = shortStage ? 18 : 0, bendS = shortStage ? 18 : 34;
    const cx2 = box.cx, cy2 = box.cy - 6 - lift - (box.k > 1 ? 10 : 0);
    // light lines bending around the cluster toward our eye
    sctx.save(); sctx.strokeStyle = palette.sky; sctx.lineWidth = 1.2;
    [-14, 0, 14].forEach((dy, i) => {
      const bend = (dy >= 0 ? bendS : -bendS) * scene.prog * (dy === 0 ? 0.2 : 1);
      sctx.beginPath();
      sctx.moveTo(24, cy2 + dy * 2);
      if (scene.prog > 0) {
        sctx.quadraticCurveTo(cx2, cy2 + dy * 2 + bend, cx2 + 60, cy2 + dy);
        sctx.lineTo(SW - 40, cy2 + dy * 0.5);
      } else {
        sctx.lineTo(SW - 40, cy2 + dy);
      }
      sctx.stroke();
      // mark the actual stroked path (sampled), so the no-overlap check sees rays (gate r3)
      for (let t = 0; t <= 1.001; t += 0.05) {
        let px, py;
        if (scene.prog > 0) {
          if (t <= 0.6) { // quadratic segment x: 24 -> cx2+60 over t 0..0.6
            const u = t / 0.6, v = 1 - u;
            px = v * v * 24 + 2 * v * u * cx2 + u * u * (cx2 + 60);
            py = v * v * (cy2 + dy * 2) + 2 * v * u * (cy2 + dy * 2 + bend) + u * u * (cy2 + dy);
          } else { // line segment to the eye
            const u = (t - 0.6) / 0.4;
            px = (cx2 + 60) + u * (SW - 40 - (cx2 + 60));
            py = (cy2 + dy) + u * (cy2 + dy * 0.5 - (cy2 + dy));
          }
        } else { px = 24 + t * (SW - 64); py = cy2 + dy + t * (cy2 + dy - (cy2 + dy)); }
        noteRect('ray' + i, px - 2, py - 2, px + 2, py + 2);
      }
    });
    sctx.restore();
    // the cluster
    sctx.save(); sctx.fillStyle = '#d98e32';
    sctx.beginPath(); sctx.arc(cx2, cy2, 18, 0, 7); sctx.fill();
    sctx.restore();
    noteRect('clusterDisc', cx2 - 20, cy2 - 20, cx2 + 20, cy2 + 20);
    noteRect('eyeMark', SW - 52, cy2 - 12, SW - 28, cy2 + 12);
    // the arc image of the far galaxy, revealed by the look
    if (scene.prog > 0) {
      const sweep = scene.prog * Math.PI * 1.1;
      sctx.save(); sctx.strokeStyle = palette.coral; sctx.lineWidth = 2.6;
      sctx.beginPath(); sctx.arc(cx2, cy2, 34, -Math.PI * 0.75, -Math.PI * 0.75 + sweep); sctx.stroke();
      sctx.restore();
      noteRect('arcArt', cx2 - 38, cy2 - 38, cx2 + 38, cy2 - 2);
    }
    // our eye
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.5;
    inkCircle(sctx, SW - 40, cy2, 8, 720, 0.3);
    sctx.restore();
    sctx.save(); sctx.fillStyle = palette.ink;
    sctx.beginPath(); sctx.arc(SW - 40, cy2, 3, 0, 7); sctx.fill();
    sctx.restore();
    if (scene.looked && !(innerWidth > 420 && innerWidth < 700 && innerHeight <= 450)) {
      // short landscape: the bent rays sweep down to ~cy+40 and the arc tops the message
      // zone if lifted - no lane for the label pair above the caption (gate r4 r2)
      const cl = 'a cluster bends light'; // short form: the full line ran off-canvas at 320 (gate r3)
      const [cly, aly] = pairSlots(box, 'Hubble photographs weigh the invisible.', Math.min(box.cy + 58, box.hArt - 8));
      inkText(sctx, cl, labX(28), cly, 14, palette.ink);
      noteText('clusterLab', cl, labX(28), cly, 14);
      const al = 'one far galaxy: an arc'; // 'stretched' stays in the message
      inkText(sctx, al, labX(28), aly, 14, palette.coralInk);
      noteText('arcLab', al, labX(28), aly, 14);
      msg = 'The far galaxy smears into an arc.';
    } else {
      msg = 'A huge cluster hides in front.';
    }
    caption = scene.looked ? 'Hubble photographs weigh the invisible.' : '';
  } else if (st.scene === 'globe') {
    const cx2 = box.cx, cy2 = box.cy - 4;
    const gr = Math.min(innerWidth >= 1000 ? 120 : 52, Math.max(30, Math.floor((box.hArt - 100) / 2))); // r7: the desktop stage has room, so the globe grows
    const gs = gr / 52;
    sctx.save(); sctx.strokeStyle = palette.ink; sctx.lineWidth = 1.6;
    inkCircle(sctx, cx2, cy2, gr, 760, 0.5);
    sctx.restore();
    noteRect('globeArt', cx2 - gr - 4, cy2 - gr - 4, cx2 + gr + 4, cy2 + gr - 8);
    // two straightest paths north: meridians that meet at the pole
    const pole = { x: cx2, y: cy2 - gr };
    const starts = [{ x: cx2 - 34 * gs, y: cy2 + 40 * gs }, { x: cx2 + 34 * gs, y: cy2 + 40 * gs }];
    const meridian = (sx, t) => {
      const cpx = sx + Math.sign(sx - cx2) * 10;
      const x = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * cpx + t * t * pole.x;
      const y = (1 - t) * (1 - t) * (cy2 + 40 * gs) + 2 * (1 - t) * t * (cy2 - 14 * gs) + t * t * pole.y;
      return { x, y };
    };
    starts.forEach((sp, i) => {
      sctx.save(); sctx.strokeStyle = i ? palette.coral : palette.sky; sctx.lineWidth = 1.3; sctx.setLineDash([3, 4]);
      sctx.beginPath();
      sctx.moveTo(sp.x, sp.y);
      for (let t = 0.06; t <= Math.max(0.06, scene.prog); t += 0.06) {
        const p = meridian(sp.x, t);
        sctx.lineTo(p.x, p.y);
      }
      sctx.stroke(); sctx.setLineDash([]); sctx.restore();
      const wp = meridian(sp.x, Math.max(0.02, scene.prog));
      sctx.save(); sctx.fillStyle = i ? palette.coral : palette.sky;
      sctx.beginPath(); sctx.arc(wp.x, wp.y, 5, 0, 7); sctx.fill();
      sctx.restore();
    });
    if (scene.walked) {
      if (!(innerWidth > 420 && innerWidth < 700 && innerHeight <= 450)) {
        // short landscape: the globe and walker marks reach ~14px into the label band above
        // the caption - no clear lane, so the message carries the meaning (gate r4 r2 audit)
        const sl = 'both walked north'; // 'straight' stays in the message
        const [sly, ely] = pairSlots(box, 'straightest paths on a curved world', Math.min(box.cy + 56, box.hArt - 12));
        inkText(sctx, sl, labX(28), sly, 14, palette.ink);
        noteText('startLab', sl, labX(28), sly, 14);
        const el = 'straightest paths meet';
        inkText(sctx, el, labX(28), ely, 14, palette.coralInk);
        noteText('endLab', el, labX(28), ely, 14);
      }
      msg = 'Both walked straight, yet closer!';
    } else {
      msg = 'Two walkers, one world.';
    }
    caption = 'straightest paths on a curved world';
  }

  if (artTf) { sctx.restore(); artTf = null; }
  if (realSW !== null) SW = realSW;
  if (msg) fitCaption('message', msg, 16, 26, 14);
  fitCaption('caption', caption, 16, box.availH + 24, 14, box.availH + (innerWidth <= 420 ? 48 : 30));
  markActed();
}

function drawCover(box) {
  const { cx } = box;
  const t = scene ? scene.t : 0;
  const H = box.availH;
  // round 3 recompose (gate Nov 21): the scene fills the whole panel - a
  // modeled spiral galaxy with presence, a Sun with a real granulated
  // surface and corona, a beam that bends in one smooth gravitational
  // curve (no kinks), and a planet large enough to receive it.
  const sky = sctx.createLinearGradient(0, 0, 0, H + 4);
  sky.addColorStop(0, '#121a30'); sky.addColorStop(0.7, '#1d2547'); sky.addColorStop(1, '#2a2c50');
  sctx.save(); sctx.fillStyle = sky;
  sctx.beginPath(); sctx.rect(0, 0, SW, H + 4); sctx.fill(); sctx.restore();
  // a broad milky-way band sweeping the lower panel, so the space below the
  // beam is lit dust, not a void
  const band = (by, rot, span, alpha) => {
    const bg = sctx.createRadialGradient(0, 0, 4, 0, 0, span);
    bg.addColorStop(0, `rgba(168,182,222,${alpha})`); bg.addColorStop(1, 'rgba(168,182,222,0)');
    sctx.save(); sctx.translate(cx, by); sctx.rotate(rot); sctx.scale(1, 0.22);
    sctx.fillStyle = bg; sctx.beginPath(); sctx.arc(0, 0, span, 0, 7); sctx.fill(); sctx.restore();
  };
  band(H * 0.78, -0.3, SW * 0.62, 0.13);
  band(H * 0.55, -0.34, SW * 0.4, 0.07);
  // nebula washes for depth
  const neb1 = sctx.createRadialGradient(SW * 0.2, H * 0.3, 4, SW * 0.2, H * 0.3, SW * 0.42);
  neb1.addColorStop(0, 'rgba(122,156,196,0.16)'); neb1.addColorStop(1, 'rgba(122,156,196,0)');
  sctx.save(); sctx.fillStyle = neb1; sctx.beginPath(); sctx.rect(0, 0, SW, H); sctx.fill(); sctx.restore();
  const neb2 = sctx.createRadialGradient(SW * 0.85, H * 0.85, 4, SW * 0.85, H * 0.85, SW * 0.3);
  neb2.addColorStop(0, 'rgba(232,115,90,0.1)'); neb2.addColorStop(1, 'rgba(232,115,90,0)');
  sctx.save(); sctx.fillStyle = neb2; sctx.beginPath(); sctx.rect(0, 0, SW, H); sctx.fill(); sctx.restore();
  // layered stars over the full height, twinkling out of phase
  for (let i = 0; i < 34; i++) {
    const sx = 10 + hash(i + 11) * (SW - 20), sy = 6 + hash(i + 30) * Math.max(10, H - 12);
    const a = 0.25 + 0.55 * hash(i + 77) * (reducedMotion ? 1 : (0.55 + 0.45 * Math.sin(t * 1.3 + i * 1.7)));
    sctx.save(); sctx.fillStyle = '#ece7f4'; sctx.globalAlpha = Math.min(0.9, a);
    if (hash(i + 51) > 0.8) {
      sctx.strokeStyle = '#ece7f4'; sctx.lineWidth = 1;
      sctx.beginPath(); sctx.moveTo(sx - 2.6, sy); sctx.lineTo(sx + 2.6, sy);
      sctx.moveTo(sx, sy - 2.6); sctx.lineTo(sx, sy + 2.6); sctx.stroke();
    } else {
      sctx.beginPath(); sctx.arc(sx, sy, 0.7 + hash(i + 5) * 1.2, 0, 7); sctx.fill();
    }
    sctx.restore();
  }
  // the cast: source galaxy -> Sun -> planet, sized to the panel
  const sunR = Math.max(30, Math.min(150, H * 0.2));
  const sunX = cx, sunY = H * 0.47;
  const gx0 = SW * 0.13, gy0 = H * 0.2;
  const gR = Math.max(16, Math.min(64, H * 0.085));
  const plX = SW * 0.86, plY = H * 0.72;
  const plR = Math.max(9, Math.min(38, H * 0.05));
  // the source galaxy, modeled: halo, bright core, two spiral arms of
  // star-dust dots, a small tilt
  sctx.save(); sctx.translate(gx0, gy0); sctx.rotate(-0.45);
  const halo = sctx.createRadialGradient(0, 0, 1, 0, 0, gR * 2.6);
  halo.addColorStop(0, 'rgba(200,205,240,0.28)'); halo.addColorStop(1, 'rgba(200,205,240,0)');
  sctx.fillStyle = halo;
  sctx.beginPath(); sctx.arc(0, 0, gR * 2.6, 0, 7); sctx.fill();
  for (let arm = 0; arm < 2; arm++) {
    for (let i = 0; i < 22; i++) {
      const f = i / 22;
      const rr = gR * (0.25 + 1.9 * f);
      const th = arm * Math.PI + f * 2.6;
      const dx = Math.cos(th) * rr, dy = Math.sin(th) * rr * 0.38;
      const dr = (1.6 - f * 1.1) * (gR / 34) + hash(i + arm * 40) * 0.9;
      sctx.globalAlpha = 0.75 - f * 0.5;
      sctx.fillStyle = f < 0.3 ? '#efe9f8' : '#c4c8eb';
      sctx.beginPath(); sctx.arc(dx, dy, Math.max(0.5, dr), 0, 7); sctx.fill();
    }
  }
  sctx.globalAlpha = 1;
  const gg = sctx.createRadialGradient(0, 0, 0.5, 0, 0, gR * 0.9);
  gg.addColorStop(0, 'rgba(255,248,228,0.98)'); gg.addColorStop(0.5, 'rgba(226,220,240,0.55)'); gg.addColorStop(1, 'rgba(226,220,240,0)');
  sctx.fillStyle = gg;
  sctx.beginPath(); sctx.ellipse(0, 0, gR * 0.9, gR * 0.42, 0, 0, 7); sctx.fill();
  sctx.restore();
  // the beam: one smooth gravitational curve - a Catmull-Rom spline through
  // the approach, the perihelion below the Sun, and the exit to the planet,
  // so every join is tangent-continuous (no kinks)
  const P0 = { x: gx0 + gR * 1.1, y: gy0 + gR * 0.15 };
  const P1 = { x: gx0 + (sunX - gx0) * 0.45, y: gy0 + (sunY - gy0) * 0.42 };
  const PA = { x: sunX + sunR * 0.3, y: sunY + sunR * 1.32 };  // perihelion, below the Sun
  const P2 = { x: sunX + sunR * 2.6, y: PA.y + (plY - PA.y) * 0.55 };
  const P3 = { x: plX - plR * 1.1, y: plY - plR * 0.5 };
  const cps = [
    { x: P0.x - (P1.x - P0.x), y: P0.y - (P1.y - P0.y) },
    P0, P1, PA, P2, P3,
    { x: P3.x + (P3.x - P2.x), y: P3.y + (P3.y - P2.y) },
  ];
  const pts = [];
  for (let seg = 0; seg + 3 < cps.length; seg++) {
    const p0 = cps[seg], p1 = cps[seg + 1], p2 = cps[seg + 2], p3 = cps[seg + 3];
    for (let i = seg === 0 ? 0 : 1; i <= 16; i++) {
      const u = i / 16, u2 = u * u, u3 = u2 * u;
      pts.push({
        x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * u + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * u2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * u3),
        y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * u + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * u2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * u3),
      });
    }
  }
  const pathStroke = (width, style, alpha) => {
    sctx.save(); sctx.strokeStyle = style; sctx.globalAlpha = alpha; sctx.lineWidth = width; sctx.lineCap = 'round'; sctx.lineJoin = 'round';
    sctx.beginPath(); sctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) sctx.lineTo(pts[i].x, pts[i].y);
    sctx.stroke(); sctx.restore();
  };
  // the ghost: where the beam would have gone without the Sun (faint, dashed)
  sctx.save(); sctx.strokeStyle = palette.sky; sctx.globalAlpha = 0.45; sctx.lineWidth = 1.2; sctx.setLineDash([2, 5]);
  const slope = (P1.y - P0.y) / (P1.x - P0.x);
  sctx.beginPath(); sctx.moveTo(P0.x, P0.y); sctx.lineTo(SW + 10, P0.y + slope * (SW + 10 - P0.x)); sctx.stroke();
  sctx.setLineDash([]); sctx.restore();
  // the real beam: warm glow underlay, then the lit core
  pathStroke(6, palette.coral, 0.2);
  pathStroke(1.7, '#ffd9a8', 0.9);
  // a light pulse rides the beam forever (attract loop)
  const segLens = [0]; let acc = 0;
  for (let i = 1; i < pts.length; i++) { acc += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); segLens.push(acc); }
  const total = acc;
  const sp = ((t % 2.6) / 2.6) * total;
  const atDist = (d) => {
    if (d <= 0) return pts[0];
    if (d >= total) return pts[pts.length - 1];
    let lo = 0, hi = segLens.length - 1;
    while (lo < hi - 1) { const m = (lo + hi) >> 1; if (segLens[m] < d) lo = m; else hi = m; }
    const f = (d - segLens[lo]) / Math.max(1e-6, segLens[hi] - segLens[lo]);
    return { x: pts[lo].x + (pts[hi].x - pts[lo].x) * f, y: pts[lo].y + (pts[hi].y - pts[lo].y) * f };
  };
  for (let j = 0; j < 4; j++) {
    const p = atDist(sp - j * 10);
    if (sp - j * 10 < 0) continue;
    const pr = 4.5 - j * 0.8;
    if (j === 0) {
      const pg = sctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, 11);
      pg.addColorStop(0, palette.coral); pg.addColorStop(1, 'rgba(232,115,90,0)');
      sctx.save(); sctx.globalAlpha = 0.6; sctx.fillStyle = pg;
      sctx.beginPath(); sctx.arc(p.x, p.y, 11, 0, 7); sctx.fill(); sctx.restore();
    }
    sctx.save(); sctx.fillStyle = palette.coral; sctx.globalAlpha = 1 - j * 0.24;
    sctx.beginPath(); sctx.arc(p.x, p.y, pr, 0, 7); sctx.fill();
    if (j === 0) { sctx.fillStyle = '#fff3df'; sctx.beginPath(); sctx.arc(p.x - 1, p.y - 1, pr * 0.45, 0, 7); sctx.fill(); }
    sctx.restore();
  }
  // the Sun, modeled: wide glow, soft corona ring, corona rays, granulated
  // surface with limb darkening - a star, not a glossy ball
  const g1 = sctx.createRadialGradient(sunX, sunY, sunR * 0.5, sunX, sunY, sunR * 2.2);
  g1.addColorStop(0, 'rgba(255,196,120,0.55)'); g1.addColorStop(1, 'rgba(232,115,90,0)');
  sctx.save(); sctx.globalAlpha = reducedMotion ? 0.42 : 0.34 + 0.08 * Math.sin(t * 2); sctx.fillStyle = g1;
  sctx.beginPath(); sctx.arc(sunX, sunY, sunR * 2.2, 0, 7); sctx.fill(); sctx.restore();
  const gc = sctx.createRadialGradient(sunX, sunY, sunR * 0.95, sunX, sunY, sunR * 1.35);
  gc.addColorStop(0, 'rgba(255,224,170,0.5)'); gc.addColorStop(1, 'rgba(255,224,170,0)');
  sctx.save(); sctx.fillStyle = gc;
  sctx.beginPath(); sctx.arc(sunX, sunY, sunR * 1.35, 0, 7); sctx.fill(); sctx.restore();
  sctx.save(); sctx.strokeStyle = 'rgba(255,214,150,0.6)'; sctx.lineWidth = Math.max(1, sunR * 0.028); sctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const a = i * 0.3927 + 0.19;
    const r1 = sunR * 1.16, r2 = sunR * (1.32 + 0.3 * hash(i + 900));
    sctx.beginPath();
    sctx.moveTo(sunX + Math.cos(a) * r1, sunY + Math.sin(a) * r1);
    sctx.lineTo(sunX + Math.cos(a) * r2, sunY + Math.sin(a) * r2);
    sctx.stroke();
  }
  sctx.restore();
  // the disc: lit from within, mottled with granulation, darkened at the limb
  const g2 = sctx.createRadialGradient(sunX, sunY, sunR * 0.05, sunX, sunY, sunR);
  g2.addColorStop(0, '#fff3df'); g2.addColorStop(0.55, '#f8bb80'); g2.addColorStop(1, '#e07a52');
  sctx.save(); sctx.fillStyle = g2;
  sctx.beginPath(); sctx.arc(sunX, sunY, sunR, 0, 7); sctx.fill();
  sctx.beginPath(); sctx.arc(sunX, sunY, sunR, 0, 7); sctx.clip();
  for (let i = 0; i < 30; i++) {
    const ga = hash(i + 310) * Math.PI * 2, gr = Math.sqrt(hash(i + 330)) * sunR * 0.86;
    const gx = sunX + Math.cos(ga) * gr, gy = sunY + Math.sin(ga) * gr;
    const gs = sunR * (0.05 + hash(i + 350) * 0.09);
    sctx.fillStyle = hash(i + 370) > 0.5 ? 'rgba(255,236,200,0.5)' : 'rgba(196,90,54,0.28)';
    sctx.beginPath(); sctx.arc(gx, gy, gs, 0, 7); sctx.fill();
  }
  const limb = sctx.createRadialGradient(sunX, sunY, sunR * 0.62, sunX, sunY, sunR);
  limb.addColorStop(0, 'rgba(160,60,36,0)'); limb.addColorStop(1, 'rgba(160,60,36,0.42)');
  sctx.fillStyle = limb;
  sctx.beginPath(); sctx.arc(sunX, sunY, sunR, 0, 7); sctx.fill();
  sctx.restore();
  // the planet, modeled: day/night shading toward the Sun, thin lit rim
  const pg1 = sctx.createRadialGradient(plX - plR * 0.5, plY - plR * 0.4, 1, plX, plY, plR);
  pg1.addColorStop(0, '#bcd7ea'); pg1.addColorStop(0.6, palette.sky); pg1.addColorStop(1, '#3d5470');
  sctx.save(); sctx.fillStyle = pg1;
  sctx.beginPath(); sctx.arc(plX, plY, plR, 0, 7); sctx.fill(); sctx.restore();
  sctx.save(); sctx.beginPath(); sctx.arc(plX, plY, plR, 0, 7); sctx.clip();
  sctx.fillStyle = 'rgba(20,24,44,0.4)';
  sctx.beginPath(); sctx.arc(plX + plR * 0.66, plY + plR * 0.4, plR * 1.05, 0, 7); sctx.fill();
  sctx.restore();
  // atmosphere rim on the sunlit side
  sctx.save(); sctx.strokeStyle = 'rgba(190,220,245,0.7)'; sctx.lineWidth = Math.max(1, plR * 0.09); sctx.lineCap = 'round';
  const rimA = Math.atan2(sunY - plY, sunX - plX);
  sctx.beginPath(); sctx.arc(plX, plY, plR * 1.02, rimA - 0.7, rimA + 0.7); sctx.stroke(); sctx.restore();
  noteRect('coverArt', 12, 8, SW - 12, H - 4);
  fitCaption('caption', 'straightest paths can curve', 16, box.availH + 24, 14);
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
  if (st.scene === 'cover') {
    // attract loop: the cover plays forever, the model never advances
  } else {
    const DUR = { flat: 2.0, dip: 2.8, grid: 1.6, sun: 2.6, eclipse: 2.8, lens: 2.2, globe: 3.0 }[st.scene] || 1;
    scene.prog = Math.min(1, scene.t / DUR);
    if (scene.prog >= 1) {
      scene.playing = false;
      if (st.scene === 'flat' || st.scene === 'dip') scene.rolled = true;
      else if (st.scene === 'grid') scene.curved = true;
      else if (st.scene === 'sun') scene.shone = true;
      else if (st.scene === 'eclipse') scene.eclipsed = true;
      else if (st.scene === 'lens') scene.looked = true;
      else if (st.scene === 'globe') scene.walked = true;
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
  if (st.scene === 'flat' || st.scene === 'dip') scene.rolled = true;
  else if (st.scene === 'grid') scene.curved = true;
  else if (st.scene === 'sun') scene.shone = true;
  else if (st.scene === 'eclipse') scene.eclipsed = true;
  else if (st.scene === 'lens') scene.looked = true;
  else if (st.scene === 'globe') scene.walked = true;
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
  /* the toy stays locked until the guess is committed; once it has run the
     dock stays live, its chip is the replay ('watch again' backs the second try) */
  const locked = zone.active === 'question' && !journey.acted[st.id];
  dock.classList.toggle('locked', locked);
  if (locked) {
    const lab = document.createElement('p');
    lab.className = 'dock-label';
    lab.textContent = 'The toy waits for your guess'; /* v8: scene text is a statement, never a pre-action imperative (gate 4) */
    dock.appendChild(lab);
    [...dock.querySelectorAll('button')].forEach((b) => { b.disabled = true; });
  }
}
function buildDock() {
  const dock = $('scene-dock');
  dock.innerHTML = '';
  if (!scene) return;
  const st = STEPS[journey.step];
  const rerun = () => { scene.t = 0; scene.prog = 0; startLoop(); };
  if (st.scene === 'flat') {
    dock.appendChild(dockButton(scene.rolled ? 'Show it again' : 'Roll the ball', () => { scene.rolled = false; rerun(); }, { pressed: scene.rolled }));
  } else if (st.scene === 'dip') {
    dock.appendChild(dockButton(scene.rolled ? 'Show it again' : 'Roll past the dip', () => { scene.rolled = false; rerun(); }, { pressed: scene.rolled }));
  } else if (st.scene === 'grid') {
    dock.appendChild(dockButton(scene.curved ? 'Take the Sun out' : 'Put the Sun in', () => {
      if (scene.curved) { scene.curved = false; scene.prog = 0; }
      else startLoop();
    }, { pressed: scene.curved }));
  } else if (st.scene === 'sun') {
    dock.appendChild(dockButton(scene.shone ? 'Show it again' : 'Shine the starlight', () => { scene.shone = false; rerun(); }, { pressed: scene.shone }));
  } else if (st.scene === 'eclipse') {
    dock.appendChild(dockButton(scene.eclipsed ? 'Show it again' : 'Watch the eclipse', () => { scene.eclipsed = false; rerun(); }, { pressed: scene.eclipsed }));
  } else if (st.scene === 'lens') {
    dock.appendChild(dockButton(scene.looked ? 'Show it again' : 'Through the cluster', () => { scene.looked = false; rerun(); }, { pressed: scene.looked }));
  } else if (st.scene === 'globe') {
    dock.appendChild(dockButton(scene.walked ? 'Show it again' : 'Walk the world', () => { scene.walked = false; rerun(); }, { pressed: scene.walked }));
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
  if (zone.active === 'question') return journey.acted[st.id] ? 'retry' : 'ask';
  return 'result';
}
function syncScreen() {
  const w = $('workshop');
  const sc = screenOf();
  const prev = w.getAttribute('data-screen');
  if (sc) w.setAttribute('data-screen', sc); else w.removeAttribute('data-screen');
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
      ? (isTransfer ? 'The walkers set off.' : st.copy)
      : (st.id === 'cover' ? st.copy : '');
  /* desktop port, question zone: the intro copy is stale once the question
     arrives, and the scroll-to-question clamp (maxS) can leave its last line
     sliced at the port's top edge (1280x800 find, gate r6). The phone fold
     already hides it in this zone; match that here. Desktop-only: the fold JS
     early-returns when the sheet is display:contents, so hiding the copy here
     cannot collapse the phone port's anchor geometry. */
  const desktopPort = sheet && getComputedStyle(sheet).display === 'contents';
  const qZone = desktopPort && (zone.active === 'question' || zone.active === 'done');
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
      syncScreen();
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
    const CALL_PREFIX = { flat: 'You called it!', dip: 'Sharp call!', picture: 'Right on the nose!', expert: 'You saw it coming!', eclipse: 'Spot on!', lens: 'Great call!', transfer: 'Nailed it!' };
    const RETRY_PREFIX = { flat: 'Got it!', dip: 'There it is!', picture: 'Now you see it!', expert: 'That is the one!', eclipse: 'Got it now!', lens: 'There it is!', transfer: 'There it is!' };
    if (pickRight && wrongL.length === 0 && journey.guesses[qid] === rightIdx) fb = (CALL_PREFIX[qid] || 'You called it!') + ' ' + fb;
    else if (pickRight) fb = (RETRY_PREFIX[qid] || 'Got it!') + ' ' + fb;
    else if (settledQ) fb = 'Here is why. ' + q.why[rightIdx]; // two misses: the reveal teaches the right answer in full (analogy, mapping, limit), not the last wrong repair
    else fb += ' Watch what happened, then pick once more.';
  } else if (q && acted && guessed) {
    /* the verdict beat: the toy just contradicted the guess; that choice's own repair speaks */
    const open = isTransfer ? journey.transferChoice === null : journey.answers[qid] === undefined;
    if (open) { const g = journey.guesses[qid]; fb = (g !== undefined && g !== q.answer) ? q.why[g] : ''; }
  }
  if (isTransfer && journey.transferFeedback && !journey.taughtBack) {
    const tb = document.createElement('button');
    tb.id = 'teachback';
    tb.className = 'icon-text';
    tb.textContent = 'Can you say it in your own words?';
    tb.style.marginTop = '16px';
    tb.addEventListener('click', () => {
      journey = reduceJourney(journey, { type: 'teachback' }); renderGuide();
      /* gate 3 r3: the teach-back opens at the top of the feedback, never mid-sentence */
      const toFb = () => { const sh = $('sheet'); const port = (sh && getComputedStyle(sh).display !== 'contents') ? sh : $('guide-content'); const f = $('feedback'); if (!port || !f) return; port.scrollTop = Math.max(0, port.scrollTop + f.getBoundingClientRect().top - port.getBoundingClientRect().top - 8); };
      requestAnimationFrame(toFb); setTimeout(toFb, 80); setTimeout(toFb, 520);
    });
    box.appendChild(tb);
  }
  const teachState = isTransfer && journey.taughtBack; // gate 4: the teach-back is its own screen (verdict, then teach-back), each under 45 words
  $('workshop').classList.toggle('teach', teachState);
  document.querySelectorAll('#teachback2').forEach(x => x.remove());
  if (teachState) {
    /* r6 gate 3: the child gets a turn: the question alone, then one press shows one good way */
    fb = journey.taughtShown ? `${teachback.prompt}\n\n${teachback.reveal}` : teachback.prompt;
    if (!journey.taughtShown) {
      const t2 = document.createElement('button');
      t2.id = 'teachback2'; t2.className = 'icon-text'; t2.textContent = 'Show one good way'; t2.style.margin = '16px 0 0'; t2.style.order = '99';
      t2.addEventListener('click', () => { journey = reduceJourney(journey, { type: 'teachback' }); renderGuide(); /* r7: focus moves to the revealed answer so keyboard and screen-reader users land on it */ const f = $('feedback'); if (f) { f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); const sh = $('sheet'); const port = (sh && getComputedStyle(sh).display !== 'contents') ? sh : $('guide-content'); if (port) port.scrollTop = 0; } });
      $('feedback').insertAdjacentElement('afterend', t2);
    }
  }
  $('feedback').textContent = fb;
  /* gate 3 r2: a repair that waits on a second pick reads FIRST, the question and
     chips sit below it, and the port rests with the repair at its top edge */
  const retryOpen = !!(fb && q && (isTransfer ? journey.transferChoice === null : journey.answers[qid] === undefined));
  { const gcm = $('guide-content'), fbm = $('feedback'), ans = $('answers');
    if (retryOpen) gcm.insertBefore(fbm, ans); else if (gcm.lastElementChild !== fbm) gcm.appendChild(fbm); }
  { const b2 = $("teachback2"); if (b2 && b2.parentNode) b2.parentNode.appendChild(b2); } /* r6: the press sits below the question */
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
     (the path itself). Done = filled, current = filled and twice as tall,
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
  if (note) { note.textContent = ''; note.hidden = true; } /* v3: no instruction copy in the bar; the dock label carries the action */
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
const THEME_KEY = 'cpl-theme';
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
    rolled: scene ? !!scene.rolled : null,
    curved: scene ? !!scene.curved : null,
    shone: scene ? !!scene.shone : null,
    eclipsed: scene ? !!scene.eclipsed : null,
    looked: scene ? !!scene.looked : null,
    walked: scene ? !!scene.walked : null,
    prog: scene ? scene.prog : null,
    grazing: grazingArcsec(),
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
        viewport: { w: innerWidth, h: innerHeight },
      };
    })(),
  };
}


/* Desktop keyboard journey (standing rule): Right/Space = next, Left = back at >=900px.
   Gated Next stays gated; ignored in inputs/buttons/dialogs and with modifiers. */
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.repeat) return;
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
  if (document.querySelector('dialog[open]')) return;
  if (e.key === 'ArrowRight' && journey.step === STEP_COUNT - 1 && !['scene', 'review'].includes(zoneState(STEPS[journey.step]).active)) return; /* last step: ArrowRight is a no-op (restart stays a button); a scene verb or reveal still answers to the key */
  const fire = (id) => { const b = $(id); if (b && !b.disabled && !b.classList.contains('gone')) { e.preventDefault(); b.click(); } };
  if (e.key === 'ArrowRight') fire('next');
  else if (e.key === 'ArrowLeft') {
    /* v7 (gate 3E): ArrowLeft mid-animation tore down step state (feedback never
       arrived, data-screen lost, Next could not recover). Mid-animation Back is a
       no-op now; the pointer Back control keeps its own gating. */
    if (scene && scene.playing) return;
    fire('back');
  }
});

/* ---------- go ---------- */
syncPalette();
enterScene();
renderGuide();
fit();
