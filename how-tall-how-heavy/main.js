// How Tall, How Heavy: a measuring bench you can point at.
// One idea per beat. The scene answers the tap, the copy says why afterwards.
// No build step, no CDN: one canvas, plain modules, on demand drawing.

import { beats } from './learning.js';

const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');
const wrap = document.getElementById('stage-wrap');
const titleEl = document.getElementById('step-title');
const copyEl = document.getElementById('step-copy');
const answersEl = document.getElementById('answers');
const nextEl = document.getElementById('next');
const nextLabel = document.getElementById('next-label');
const dotsEl = document.getElementById('dots');
const sheetEl = document.getElementById('sheet');
const sheetClose = document.getElementById('sheet-close');

const state = {
  i: 0,
  chosen: -1,
  acted: false,
  anim: 0,
  animTarget: 0,
  theme: 'light',
};

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function palette() {
  const cs = getComputedStyle(document.documentElement);
  return {
    paper: cs.getPropertyValue('--paper').trim(),
    stage: cs.getPropertyValue('--stage').trim(),
    ink: cs.getPropertyValue('--ink').trim(),
    clay: cs.getPropertyValue('--clay').trim(),
    coral: cs.getPropertyValue('--coral').trim(),
    sky: cs.getPropertyValue('--sky').trim(),
    gold: cs.getPropertyValue('--gold').trim(),
    leaf: cs.getPropertyValue('--leaf').trim(),
  };
}
let P = palette();

/* ---------- drawing helpers ---------- */

function rr(x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.lineTo(x + w - k, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + k);
  ctx.lineTo(x + w, y + h - k);
  ctx.quadraticCurveTo(x + w, y + h, x + w - k, y + h);
  ctx.lineTo(x + k, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - k);
  ctx.lineTo(x, y + k);
  ctx.quadraticCurveTo(x, y, x + k, y);
  ctx.closePath();
}

function fillRr(x, y, w, h, r, fill) {
  rr(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function strokeRr(x, y, w, h, r, stroke, width) {
  rr(x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
}

// a block seen slightly from above and the left: front face plus a top face
function block(x, y, w, h, colour) {
  const d = Math.max(3, w * 0.16);
  fillRr(x, y, w, h, 4, colour);
  strokeRr(x, y, w, h, 4, P.ink, 2);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + d, y - d);
  ctx.lineTo(x + w + d, y - d);
  ctx.lineTo(x + w, y);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(str, x, y, size, colour, align = 'left', weight = 600) {
  ctx.save();
  ctx.font = weight + ' ' + size + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.fillStyle = colour || P.ink;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
  ctx.restore();
}

function measure(str, size, weight = 600) {
  ctx.save();
  ctx.font = weight + ' ' + size + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const w = ctx.measureText(str).width;
  ctx.restore();
  return w;
}

function pencil(x, y, len, thick) {
  const tip = Math.min(26, len * 0.12);
  fillRr(x, y, len - tip, thick, 6, P.gold);
  strokeRr(x, y, len - tip, thick, 6, P.ink, 2);
  ctx.beginPath();
  ctx.moveTo(x + len - tip, y);
  ctx.lineTo(x + len, y + thick / 2);
  ctx.lineTo(x + len - tip, y + thick);
  ctx.closePath();
  ctx.fillStyle = P.clay;
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  // graphite tip
  ctx.beginPath();
  ctx.moveTo(x + len - tip * 0.34, y + thick * 0.28);
  ctx.lineTo(x + len, y + thick / 2);
  ctx.lineTo(x + len - tip * 0.34, y + thick * 0.72);
  ctx.closePath();
  ctx.fillStyle = P.ink;
  ctx.fill();
  fillRr(x - 8, y - 2, 12, thick + 4, 5, P.coral);
  strokeRr(x - 8, y - 2, 12, thick + 4, 5, P.ink, 2);
}

// a paperclip is a long flat loop with a shorter inner loop inside it
function paperclip(x, y, w, h) {
  const r = h / 2;
  strokeRr(x, y, w, h, r, P.sky, 2.6);
  strokeRr(x + 5, y + h * 0.26, w - 10, h * 0.48, h * 0.24, P.sky, 2.2);
}

function ball(x, y, r, colour) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.34, r * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fill();
}

function bench(w, h) {
  const y = h * 0.8;
  ctx.fillStyle = 'rgba(47,42,36,0.06)';
  ctx.fillRect(0, y, w, h - y);
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(w, y);
  ctx.strokeStyle = P.ink;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.globalAlpha = 1;
  return y;
}

/* ---------- scenes ---------- */

function sceneTowers(w, h, near) {
  const gy = bench(w, h);
  const bw = Math.min(w * 0.19, 74);
  const gap = Math.min(w * 0.16, 110);
  const leftH = near ? 5 : 6;
  const rightH = near ? 5 : 4;
  const unit = Math.min((gy - h * 0.12) / 6.6, bw * 0.44);
  const grow = near ? 1.06 : 1;
  const cx = w / 2;
  const drawStack = (x, count, scale) => {
    for (let i = 0; i < count; i++) {
      const bh = unit * scale;
      block(x, gy - (i + 1) * bh - i * 2, bw, bh, i % 2 ? P.clay : P.coral);
    }
  };
  drawStack(cx - gap / 2 - bw, leftH, 1);
  drawStack(cx + gap / 2, rightH, grow);
  if (state.acted) {
    const topL = gy - leftH * (unit + 2);
    const topR = gy - rightH * (unit * grow + 2);
    ctx.beginPath();
    ctx.setLineDash([6, 6]);
    ctx.moveTo(cx - gap / 2 - bw - 14, topL);
    ctx.lineTo(cx + gap / 2 + bw + 20, topL);
    ctx.strokeStyle = P.ink;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    text('same height here', cx - gap / 2 - bw - 12, topL - 10, 14, P.ink, 'left');
  }
}

function scenePencilClips(w, h) {
  const gy = bench(w, h);
  const len = Math.min(w * 0.8, 520);
  const thick = Math.max(18, Math.min(len * 0.07, h * 0.13));
  const x = (w - len) / 2;
  const room = gy - thick - 20;
  const y = Math.max(h * 0.16, room - thick * 0.5);
  pencil(x, y, len, thick);
  const n = 6;
  const cw = (len * 0.84) / n;
  const shown = state.acted ? Math.round(n * state.anim) : 0;
  const clipH = thick + Math.min(18, thick * 0.7);
  for (let i = 0; i < shown; i++) {
    paperclip(x + i * cw + 3, y - (clipH - thick) / 2, cw - 6, clipH);
  }
  const labelY = Math.min(gy + 26, y + thick + 52);
  if (state.acted && state.anim > 0.98) {
    text('six paperclips', w / 2, labelY, 15, P.ink, 'center');
  } else if (!state.acted) {
    text('tap the button to lay them', w / 2, labelY, 14, P.ink, 'center', 500);
  }
}

function sceneTable(w, h) {
  const gy = bench(w, h);
  const tw = Math.min(w * 0.66, 380);
  const x = (w - tw) / 2;
  // fit the whole bench in whatever height the stage has: spans row, table, clips row, two labels
  const s = Math.max(0.62, Math.min(1, h / 240));
  const th = Math.max(12, tw * 0.06) * s;
  const rowH = 20 * s;
  const labelGap = 17 * s;
  const top = gy - th - rowH * 1.1;
  fillRr(x, top, tw, th, 6, P.clay);
  strokeRr(x, top, tw, th, 6, P.ink, 2);
  fillRr(x + tw * 0.1, top + th, 9, gy - top - th, 3, P.clay);
  fillRr(x + tw * 0.82, top + th, 9, gy - top - th, 3, P.clay);
  const spans = 4;
  const sw = tw / spans;
  for (let i = 0; i < spans; i++) {
    strokeRr(x + i * sw + 4, top - rowH - 8 * s, sw - 8, rowH, rowH / 2, P.sky, 2.4);
  }
  text('four spans', x + tw / 2, top - rowH - 12 * s, 14 * Math.min(1, s + 0.15), P.sky, 'center');
  const clips = 12;
  const cw = tw / clips;
  for (let i = 0; i < clips; i++) {
    paperclip(x + i * cw + 1.5, top + th + 6 * s, cw - 3, rowH * 0.86);
  }
  text('twelve paperclips', x + tw / 2, top + th + 6 * s + rowH * 0.86 + labelGap, 14 * Math.min(1, s + 0.15), P.sky, 'center');
}

function sceneRuler(w, h) {
  const gy = bench(w, h);
  const len = Math.min(w * 0.72, 470);
  const thick = Math.max(20, len * 0.07);
  const x = (w - len) / 2;
  const y = gy - thick - Math.max(40, h * 0.2);
  pencil(x, y, len, thick);
  const rl = len * 0.62;
  const rx = x + len * 0.42;
  const ry = y + thick + 10;
  fillRr(rx, ry, rl, 26, 4, P.paper);
  strokeRr(rx, ry, rl, 26, 4, P.ink, 2);
  for (let i = 0; i <= 6; i++) {
    const px = rx + (rl / 6) * i;
    ctx.beginPath();
    ctx.moveTo(px, ry);
    ctx.lineTo(px, ry + (i % 2 ? 8 : 13));
    ctx.strokeStyle = P.ink;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  text('0', rx + 4, ry + 24, 13, P.ink, 'left', 500);
  text('4', rx + rl * 0.72, ry + 24, 14, P.coral, 'left', 700);
  // the zero sits under the pencil's middle: say so with a guide, not with a sentence
  ctx.beginPath();
  ctx.setLineDash([4, 5]);
  ctx.moveTo(rx + 2, ry);
  ctx.lineTo(rx + 2, y + thick + 2);
  ctx.strokeStyle = P.ink;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  if (state.chosen >= 0) {
    // the right answer: a bracket from the pencil's own end to its tip
    const by = y - 16;
    ctx.beginPath();
    ctx.moveTo(x, by + 10);
    ctx.lineTo(x, by);
    ctx.lineTo(x + len, by);
    ctx.lineTo(x + len, by + 10);
    ctx.strokeStyle = P.coral;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    text('the whole pencil', x + 4, by - 6, 14, P.coral, 'left');
  }
}

function sceneBalance(w, h) {
  const gy = bench(w, h);
  const s = Math.min(1, Math.max(0.55, h / 320));
  const cx = w / 2;
  const tilt = state.acted ? state.anim * 0.16 * s : 0;
  const rBig = 24 * s;
  const rSmall = 14 * s;
  const armL = Math.min(w * 0.26, 150 * s);
  const dip = Math.sin(Math.abs(tilt)) * armL;
  const below = 12 * s + 2 * rBig;
  const postH = Math.max(56 * s, Math.min(200 * s, gy - 14 * s - below - dip));
  const topY = gy - postH;
  ctx.beginPath();
  ctx.moveTo(cx, gy);
  ctx.lineTo(cx, topY);
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 34 * s, gy);
  ctx.lineTo(cx + 34 * s, gy);
  ctx.stroke();
  // the small ball is the heavy one, so its side of the beam goes down
  const ly = topY - Math.sin(tilt) * armL;
  const ry = topY + Math.sin(tilt) * armL;
  ctx.beginPath();
  ctx.moveTo(cx - armL, ly);
  ctx.lineTo(cx + armL, ry);
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  const pan = (px, py, colour, r) => {
    const cupR = r + 10 * s;
    const cupY = py + 12 * s + 2 * r;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - cupR, cupY);
    ctx.moveTo(px, py);
    ctx.lineTo(px + cupR, cupY);
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px - cupR, cupY);
    ctx.lineTo(px + cupR, cupY);
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ball(px, cupY - r, r, colour);
  };
  pan(cx - armL, ly, P.gold, rBig);
  pan(cx + armL, ry, P.sky, rSmall);
}

function sceneBenchClose(w, h) {
  const gy = bench(w, h);
  const slot = w / 3;
  const base = gy - 14;
  const unit = Math.min(slot * 0.62, h * 0.42, 78);
  const y = base - unit * 0.5;

  // one: two paperclips, side by side
  const cx1 = slot * 0.5;
  const clipW = unit * 0.52;
  paperclip(cx1 - clipW * 0.62, y, clipW, unit * 0.42);
  paperclip(cx1 + clipW * 0.1, y, clipW, unit * 0.42);

  // two: a short ruler with its zero end marked
  const cx2 = slot * 1.5;
  const rw = unit * 0.92;
  const rh = unit * 0.34;
  const rx = cx2 - rw / 2;
  const ry = y + unit * 0.04;
  fillRr(rx, ry, rw, rh, 4, P.paper);
  strokeRr(rx, ry, rw, rh, 4, P.ink, 2);
  for (let i = 0; i <= 4; i++) {
    const px = rx + (rw / 4) * i;
    ctx.beginPath();
    ctx.moveTo(px, ry);
    ctx.lineTo(px, ry + (i % 2 ? rh * 0.3 : rh * 0.5));
    ctx.strokeStyle = P.ink;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // three: a small balance, one pan lower
  const cx3 = slot * 2.5;
  const arm = unit * 0.4;
  const beamY = y + unit * 0.12;
  ctx.beginPath();
  ctx.moveTo(cx3, beamY);
  ctx.lineTo(cx3, base);
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx3 - arm, beamY + arm * 0.12);
  ctx.lineTo(cx3 + arm, beamY - arm * 0.12);
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ball(cx3 - arm, beamY + arm * 0.12 - unit * 0.1, unit * 0.12, P.gold);
  ball(cx3 + arm, beamY - arm * 0.12 - unit * 0.08, unit * 0.09, P.sky);
}

/* ---------- render ---------- */

function draw() {
  const w = canvas.width / (window.devicePixelRatio || 1);
  const h = canvas.height / (window.devicePixelRatio || 1);
  const dpr = window.devicePixelRatio || 1;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  fillRr(0, 0, w, h, 0, P.stage);
  const beat = beats[state.i];
  switch (beat.scene) {
    case 'towers-far': sceneTowers(w, h, false); break;
    case 'towers-near': sceneTowers(w, h, true); break;
    case 'pencil-clips': scenePencilClips(w, h); break;
    case 'table-two-ways': sceneTable(w, h); break;
    case 'ruler-middle': sceneRuler(w, h); break;
    case 'balance': sceneBalance(w, h); break;
    default: sceneBenchClose(w, h);
  }
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const r = wrap.getBoundingClientRect();
  canvas.width = Math.max(1, Math.round(r.width * dpr));
  canvas.height = Math.max(1, Math.round(r.height * dpr));
  draw();
}

let raf = 0;
function animateTo(target) {
  state.animTarget = target;
  if (reduce) { state.anim = target; draw(); return; }
  cancelAnimationFrame(raf);
  const step = () => {
    const d = state.animTarget - state.anim;
    if (Math.abs(d) < 0.01) { state.anim = state.animTarget; draw(); return; }
    state.anim += d * 0.16;
    draw();
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}

/* ---------- ui ---------- */

function paintDots() {
  dotsEl.innerHTML = '';
  beats.forEach((b, i) => {
    const d = document.createElement('i');
    if (i < state.i) d.className = 'on';
    if (i === state.i) d.className = 'now';
    dotsEl.appendChild(d);
  });
}

function paintAnswers() {
  const beat = beats[state.i];
  answersEl.innerHTML = '';
  const ready = !beat.act || state.acted;
  if (!ready) return;
  beat.choices.forEach((c, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-pressed', state.chosen === idx ? 'true' : 'false');
    const dot = document.createElement('span');
    dot.className = 'dot';
    const label = document.createElement('span');
    label.textContent = c;
    b.appendChild(dot);
    b.appendChild(label);
    b.addEventListener('click', () => choose(idx));
    answersEl.appendChild(b);
  });
}

function paintCopy() {
  const beat = beats[state.i];
  titleEl.textContent = beat.title;
  const answered = state.chosen >= 0;
  copyEl.textContent = answered ? beat.why[Math.min(state.chosen, beat.why.length - 1)] : beat.copy;
}

function paintNext() {
  const beat = beats[state.i];
  if (beat.act && !state.acted) {
    nextLabel.textContent = beat.act;
    nextEl.classList.remove('gone');
    return;
  }
  if (state.chosen < 0) {
    nextEl.classList.add('gone');
    return;
  }
  nextEl.classList.remove('gone');
  nextLabel.textContent = state.i === beats.length - 1 ? 'Start over' : 'Next';
}

function choose(idx) {
  const beat = beats[state.i];
  state.chosen = idx;
  paintAnswers();
  paintCopy();
  paintNext();
  animateTo(1);
}

function advance() {
  const beat = beats[state.i];
  if (beat.act && !state.acted) {
    state.acted = true;
    paintAnswers();
    paintNext();
    animateTo(1);
    return;
  }
  if (state.chosen < 0) return;
  if (state.i === beats.length - 1) {
    state.i = 0;
    state.chosen = -1;
    state.acted = false;
    state.anim = 0;
    paintAll();
    return;
  }
  state.i += 1;
  state.chosen = -1;
  state.acted = false;
  state.anim = 0;
  paintAll();
}

function paintAll() {
  paintCopy();
  paintAnswers();
  paintDots();
  paintNext();
  draw();
}

nextEl.addEventListener('click', advance);
document.getElementById('btnReset').addEventListener('click', () => {
  state.i = 0; state.chosen = -1; state.acted = false; state.anim = 0;
  paintAll();
});
document.getElementById('btnInfo').addEventListener('click', () => { sheetEl.hidden = false; sheetClose.focus(); });
sheetClose.addEventListener('click', () => { sheetEl.hidden = true; });
sheetEl.addEventListener('click', (e) => { if (e.target === sheetEl) sheetEl.hidden = true; });
document.getElementById('btnTheme').addEventListener('click', () => {
  state.theme = state.theme === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', state.theme);
  P = palette();
  draw();
});

new ResizeObserver(resize).observe(wrap);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));
paintAll();
resize();
