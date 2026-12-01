// Learning-playground engine (shared shell). Content and art live in app.js and content.js.
import { APP } from './app.js';
import {
  questions, transfer, teachback, STEP_COUNT, createJourney, reduceJourney,
} from './learning.js';

const $ = (id) => document.getElementById(id);
const sceneCanvas = $('scene');
let sctx = sceneCanvas.getContext('2d');
const realCtx = sctx;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STEPS = APP.steps;

/* ---------- one active zone at a time ---------- */
function stepNeeds(st) {
  if (st.id === 'cover') return null;
  return { action: st.act, question: st.transfer ? 'transfer' : st.question || null };
}
function questionDone(st) {
  const n = stepNeeds(st);
  if (!n || !n.question) return true;
  return n.question === 'transfer' ? journey.transferChoice !== null : journey.answers[st.question] !== undefined;
}
function zoneState(st) {
  const n = stepNeeds(st);
  if (!n) return { active: 'none', nextEnabled: true };
  if (!journey.acted[st.id]) return { active: 'scene', nextEnabled: false, why: st.why };
  if (!questionDone(st)) return { active: 'question', nextEnabled: false, why: '' };
  return { active: 'done', nextEnabled: true };
}
function markActed() {
  const st = STEPS[journey.step];
  const n = stepNeeds(st);
  if (!n || journey.acted[st.id] || !scene) return;
  if (scene.done) {
    journey = reduceJourney(journey, { type: 'acted', step: st.id });
    renderGuide();
  }
}

/* ---------- scene state ---------- */
let journey = createJourney();
let scene = null;
function makeScene(id) { return { id, playing: false, t: 0, done: false, ...APP.makeScene(id) }; }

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
const landShort = () => matchMedia('(orientation: landscape) and (max-height: 450px)').matches;
let textOn = false; // art carries no text: only the one message line is drawn, above the art
function inkText(ctx, str, x, y, size = 14, color) {
  if (!textOn) return;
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
  if (name !== 'message') return;
  const sm = $('stage-msg');
  if (landShort()) { if (sm && sm.textContent !== str) sm.textContent = str; return; }
  if (sm && sm.textContent) sm.textContent = '';
  y = isPhone() ? 19 : Math.max(19, capSize() + 5); textOn = true;
  try { fitCaptionDraw(name, str, x, y, size, maxBottom); } finally { textOn = false; }
}
function fitCaptionDraw(name, str, x, y, size, maxBottom) {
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
  // balanced split: both lines fit, line 2 is never a single word when 3+ words, shortest longer line wins
  let best = 0, bestScore = Infinity;
  for (let i = 1; i < words.length; i++) {
    const w1 = sctx.measureText(words.slice(0, i).join(' ')).width;
    const w2 = sctx.measureText(words.slice(i).join(' ')).width;
    if (x + w1 > SW - 8) continue;
    const orphan = words.length >= 3 && (words.length - i) < 2 ? 1e6 : 0;
    const over = x + w2 > SW - 8 ? 1e5 : 0;
    const score = Math.max(w1, w2) + orphan + over;
    if (score < bestScore) { best = i; bestScore = score; }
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
{ let lw = 0, lh = 0; new ResizeObserver(() => { const r = sceneCanvas.parentElement.getBoundingClientRect(); if (Math.abs(r.width - lw) > 1 || Math.abs(r.height - lh) > 1) { lw = r.width; lh = r.height; if (Math.abs(r.width - SW) > 1 || Math.abs(r.height - SH) > 1) fit(); } }).observe(sceneCanvas.parentElement); }
// the dock can settle to a different height after a draw (hint rows, button reflow);
// redraw so art and layout marks always match the dock that is actually on screen
new ResizeObserver(() => { if (typeof scene !== 'undefined' && scene) draw(); }).observe($('scene-dock'));
// late font arrival changes measured text boxes - redraw once fonts settle
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (typeof scene !== 'undefined' && scene) draw(); });

/* stage geometry: content zone below the message line, above dock + caption */
const STAGE_TOP = 44;
const capSize = () => (isPhone() ? 14 : Math.round(Math.max(14, Math.min(24, SW / 30))));
const bandTop = (msg) => (landShort() ? 12 : Math.max(44, measureBottom(msg, 16, isPhone() ? 19 : Math.max(19, capSize() + 5), capSize()) + 14));
function stageBox() {
  // reserve the dock's real height (it wraps to two rows on narrow screens)
  // plus a caption row and margins, so the caption can never meet the dock
  const ls = landShort();
  const dockEl = $('scene-dock'); const dockH = (getComputedStyle(dockEl).position === 'fixed' ? 0 : dockEl.offsetHeight) || 0;
  const availH = SH - dockH - 8 - 10;
  window.__lastBox = { SH, dockH, availH, draws: (window.__lastBox ? window.__lastBox.draws + 1 : 1) };
  const top = ls ? 12 : STAGE_TOP;
  return { availH, cx: SW / 2, cy: top + (availH - top) / 2 };
}


/* ---------- scene drawing: the app draws inside the band the engine hands it ---------- */
const H = {
  ctx: () => sctx, hash, inkLine, inkCircle, wash, palette, noteRect, noteText, px, isPhone, landShort,
  SW: () => SW, dark: () => document.documentElement.dataset.theme === 'dark',
};
function draw() {
  sctx = realCtx;
  sctx.clearRect(0, 0, SW, SH);
  markReset();
  if (!scene) return;
  sceneCanvas.dataset.sceneId = scene.id;
  const box = stageBox();
  if (!landShort() && $('stage-msg') && $('stage-msg').textContent) $('stage-msg').textContent = '';
  const msg = (APP.msg && APP.msg(scene)) || '';
  box.bandT = msg ? bandTop(msg) : 14;
  box.bandB = box.availH - 4;
  APP.draw(scene, box, H);
  if (msg) fitCaption('message', msg, 16, 26, capSize());
  markActed();
}

/* ---------- animation: on-demand, learner-started ---------- */
let lastWall = null, rafId = null;
function loopActive() { return scene && !reducedMotion && scene.playing; }
function tick(now) {
  rafId = null;
  if (!loopActive()) return;
  if (lastWall === null) lastWall = now;
  const dt = Math.min(0.1, (now - lastWall) / 1000);
  lastWall = now;
  scene.t += dt;
  if (APP.tick) APP.tick(scene, dt);
  draw();
  if (loopActive()) rafId = requestAnimationFrame(tick);
}
function startLoop() {
  if (reducedMotion) { if (APP.finish) APP.finish(scene); draw(); renderGuide(); return; }
  scene.playing = true; lastWall = null;
  if (!rafId) rafId = requestAnimationFrame(tick);
}

/* ---------- dock ---------- */
function dockButton(label, on, opts = {}) {
  const b = document.createElement('button');
  b.textContent = label;
  if (opts.aria) b.setAttribute('aria-label', opts.aria);
  if (opts.pressed) b.setAttribute('aria-pressed', 'true');
  b.addEventListener('click', () => { on(); buildDock(); draw(); markActed(); });
  return b;
}
function finishDock(dock) {
  const st = STEPS[journey.step];
  const zone = zoneState(st);
  const locked = zone.active === 'question';
  dock.classList.toggle('locked', locked);
  if (locked) {
    const lab = document.createElement('span');
    lab.className = 'dock-label';
    lab.textContent = 'Answer below to go on ↓';
    /* one status line only: the footer why-line */
    [...dock.querySelectorAll('button, input')].forEach((b) => { b.classList.add('away'); b.inert = true; b.tabIndex = -1; });
  }
}
function placeDock() {
  const dock = $('scene-dock');
  const want = landShort() ? $('guide-content') : $('model-stage');
  if (dock.parentElement !== want) { if (landShort()) want.insertBefore(dock, $('answers')); else want.appendChild(dock); }
}
matchMedia('(orientation: landscape) and (max-height: 450px)').addEventListener('change', () => { placeDock(); if (typeof draw === 'function') draw(); });

function buildDock() {
  const dock = $('scene-dock');
  dock.innerHTML = '';
  if (!scene) return;
  const st = STEPS[journey.step];
  const ms = $('model-stage');
  if (ms) {
    ms.classList.toggle('stage-roomy', st.layout !== 'mid');
    ms.classList.toggle('stage-mid', st.layout === 'mid');
  }
  APP.dock(scene, {
    button(label, on, opts) { dock.appendChild(dockButton(label, on, opts)); },
    start: startLoop,
    slider(min, max, value, aria, onInput, labelText) {
      const wrap = document.createElement('div');
      wrap.className = 'watch-slider';
      const lab = document.createElement('span');
      lab.className = 'dock-label';
      lab.textContent = labelText || 'Slide to change it';
      const s = document.createElement('input');
      s.type = 'range'; s.min = String(min); s.max = String(max); s.step = '1'; s.value = String(value);
      s.setAttribute('aria-label', aria);
      s.addEventListener('input', () => { onInput(Number(s.value)); draw(); markActed(); });
      wrap.append(lab, s);
      dock.appendChild(wrap);
    },
  });
  finishDock(dock);
}

/* ---------- journey rendering ---------- */
const answerEls = [];

/* keep the newest content fully visible above the journey controls */
let lastRenderedStep = -1;
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => { scrollGuide(zoneState(STEPS[journey.step])); });
}
let guideSettling = false;
function scrollGuide(zone) {
  scrollGuideNow(zone);
  if (guideSettling || !isPhone()) return;
  guideSettling = true;
  /* layout (dock, hint, fonts) can settle a frame later: re-anchor once so nothing is left cut at the top */
  requestAnimationFrame(() => requestAnimationFrame(() => { guideSettling = false; scrollGuideNow(zone, true); }));
}
function scrollGuideNow(zone, again) {
  const gc = $('guide-content');
  if (!gc) return;
  let sp = $('guide-spacer');
  if (!sp) { sp = document.createElement('div'); sp.id = 'guide-spacer'; sp.setAttribute('aria-hidden', 'true'); gc.appendChild(sp); }
  sp.style.height = '0px';
  gc.style.maxHeight = '';
  const fresh = again ? false : journey.step !== lastRenderedStep;
  if (!again) lastRenderedStep = journey.step;
  let anchor = null;
  const portH = gc.clientHeight;
  if (!fresh) {
    /* anchor on a whole element so nothing is cut at the top edge: the picked receipt (then its feedback below),
       or the question block (title if title + answers fit the port, else the question copy) */
    const gtop = (e) => e.getBoundingClientRect().top - gc.getBoundingClientRect().top + gc.scrollTop;
    const picked = gc.querySelector('#qline:not([hidden])') || gc.querySelector('#answers button.picked');
    if (!isPhone()) {
      if ($('feedback').textContent) { const fbB = $('feedback').getBoundingClientRect().bottom; anchor = picked && (fbB - picked.getBoundingClientRect().top <= portH - 6) ? picked : $('feedback'); }
      else if (zone && zone.active === 'question') anchor = $('answers');
    } else if ($('feedback').textContent) {
      const fbB = $('feedback').getBoundingClientRect().bottom;
      anchor = picked && (fbB - picked.getBoundingClientRect().top <= portH - 6) ? picked : $('feedback');
    }
    else if (zone && zone.active === 'question') {
      const h = $('step-title'), c = $('step-copy'), a = $('answers');
      const span = a.getBoundingClientRect().bottom - h.getBoundingClientRect().top;
      anchor = span <= portH ? h : (c || a);
    }
    void gtop;
  }
  if (anchor && gc.scrollHeight > portH + 2 && !matchMedia('(orientation: landscape) and (max-height: 450px)').matches) {
    const top = anchor.getBoundingClientRect().top - gc.getBoundingClientRect().top + gc.scrollTop;
    const below = gc.scrollHeight - top;
    sp.style.height = matchMedia('(max-width: 760px) and (orientation: portrait)').matches ? '0px' : `${Math.max(0, portH - below - (isPhone() ? 0 : 8))}px`;
    gc.scrollTop = Math.max(0, top - 8);
  } else {
    gc.scrollTop = 0;
  }
  // snap the port's bottom edge down into the largest inter-element gap that fits
  const gr = gc.getBoundingClientRect();
  const kids = [...gc.querySelectorAll('h1, p, button, summary, .zone-label, details, #feedback p')]
    .filter((e) => e.getBoundingClientRect().height > 0 && e.id !== 'guide-spacer')
    .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
  let snap = null;
  for (let i = 0; i < kids.length; i++) {
    const bottom = kids[i].getBoundingClientRect().bottom + 3;
    const nextTop = i + 1 < kids.length ? kids[i + 1].getBoundingClientRect().top : Infinity;
    if (bottom > nextTop - 1) continue; // no real gap here
    if (bottom <= gr.top + 60) continue; // keep a usable viewport
    if (bottom <= gr.bottom - 1.5) snap = bottom; else break;
  }
  if (snap !== null && gr.bottom - snap > 1.5 && isPhone()) {
    gc.style.maxHeight = `${Math.floor(gc.clientHeight - (gr.bottom - snap))}px`;
  }
  if (anchor && gc.scrollHeight > gc.clientHeight + 2 && !matchMedia('(orientation: landscape) and (max-height: 450px)').matches) {
    const t2 = anchor.getBoundingClientRect().top - gc.getBoundingClientRect().top + gc.scrollTop;
    gc.scrollTop = Math.max(0, t2 - 8); // re-pin after the snap resized the port, so the anchor is never cut at the top
  }
  { const pk = gc.querySelector('#answers button.picked'); if (pk && !matchMedia('(orientation: landscape) and (max-height: 450px)').matches) { const r = pk.getBoundingClientRect(), g = gc.getBoundingClientRect(); if (r.top < g.top - 1 && r.bottom > g.top + 1) gc.scrollTop += Math.ceil(r.bottom - g.top) + 1; } } // never leave a chip half cut at the top edge
  { const g = gc.getBoundingClientRect(); for (const e of gc.querySelectorAll('h1, h2, #step-title, p')) { const r = e.getBoundingClientRect(); if (r.height > 0 && r.top < g.top - 1 && r.bottom > g.top + 1) { gc.scrollTop += Math.ceil(r.bottom - g.top) + 2; } } } // never leave any text row half cut at the top edge
  { const pk2 = gc.querySelector('#answers button.picked'); if (pk2 && gc.scrollTop > 0) { const gap = pk2.getBoundingClientRect().top - gc.getBoundingClientRect().top; if (gap >= 0 && gap < 10) gc.scrollTop = Math.max(0, gc.scrollTop - (10 - gap)); } } // air above a receipt chip so the top fade never covers its border
  { const t = $('step-title'), g = gc.getBoundingClientRect(); if (t) { const r = t.getBoundingClientRect(); t.style.visibility = (r.height > 0 && r.top < g.top + 1 && r.bottom > g.top - 1) ? 'hidden' : ''; } } // a title the port cuts in half is hidden whole
  updateScrollCues();
}
function updateScrollCues() {
  const gc = $('guide-content');
  if (!gc) return;
  gc.classList.toggle('has-above', gc.scrollTop > 2);
  // fade only when REAL copy is hidden below the port: scrollHeight includes
  // bottom padding, so it exceeds clientHeight even when every line is visible
  // and the fade lay over the last copy line at all sizes (gate Nov 21)
  const gr = gc.getBoundingClientRect();
  const cs = getComputedStyle(gc);
  const insetB = (parseFloat(cs.paddingBottom) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
  const kids = [...gc.querySelectorAll('h1, p, button, summary, .zone-label, details, #feedback p')]
    .filter((e) => e.getBoundingClientRect().height > 0 && e.id !== 'guide-spacer' && e.id !== 'replay');
  const lastBottom = kids.length ? Math.max(...kids.map((e) => e.getBoundingClientRect().bottom)) : gr.top;
  gc.classList.toggle('has-below', lastBottom > gr.bottom - insetB + 2);
}
if (!$('guide-content').__cueWired) {
  $('guide-content').__cueWired = true;
  $('guide-content').addEventListener('scroll', () => updateScrollCues(), { passive: true });
}
function renderGuide() {
  const st = STEPS[journey.step];
  const zone = zoneState(st);
  const ws = $('workshop');
  ws.dataset.zone = zone.active;
  ws.classList.toggle('covering', st.id === 'cover');
  ws.dataset.last = String(journey.step === STEP_COUNT - 1);
  const cr = $('credit'); if (cr) cr.hidden = true;
  const hint = $('zone-hint');
  if (hint) hint.textContent = zone.nextEnabled ? '' : (zone.why || '');
  $('step-title').textContent = st.title;
  const isTransfer = !!st.transfer;
  $('step-copy').textContent = isTransfer
    ? (st.copy || '')
    : (zone.active === 'question' && matchMedia('(max-width: 760px) and (max-height: 650px)').matches
        ? (st.phoneCopy || st.copy).split(/(?<=[.!?])\s+/).filter((t) => !/^Tap /.test(t)).join(' ') /* the tap is already done in the scene zone */
        : st.copy);
  const box = $('answers');
  box.innerHTML = '';
  { const qq0 = isTransfer ? null : st.question ? questions[st.question] : null; const ql = $('qline');
    if (ql) { ql.textContent = (qq0 && qq0.title && (zone.active === 'question' || zone.active === 'done')) ? qq0.title : ''; ql.hidden = !ql.textContent; }
    if (qq0 && qq0.title && zone.active === 'question') $('step-copy').textContent = st.copy; }
  answerEls.length = 0;
  const q = isTransfer ? transfer : st.question ? questions[st.question] : null;
  box.classList.toggle('locked', zone.active === 'scene');
  if (q) {
    if (zone.active === 'scene') {
      const lab = document.createElement('p');
      lab.className = 'zone-label';
      lab.textContent = 'First: use the scene';
      box.appendChild(lab);
    }
    q.choices.forEach((c, i) => {
      const b = document.createElement('button');
      b.textContent = c;
      if (zone.active === 'scene') { b.classList.add('away'); b.inert = true; b.tabIndex = -1; }
      const chosen = isTransfer ? journey.transferChoice : journey.answers[st.question];
      if (chosen === i) { b.setAttribute('aria-pressed', 'true'); b.classList.add('picked'); }
      if ((isTransfer ? journey.transferFeedback : journey.feedbackFor === st.question) && i === q.answer) b.classList.add('correct');
      b.addEventListener('click', () => {
        journey = reduceJourney(journey, isTransfer ? { type: 'answerTransfer', choice: i } : { type: 'answer', question: st.question, choice: i });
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
    tb.textContent = (APP.teachLabel || 'Say it in your own words');
    tb.style.marginTop = '16px';
    tb.addEventListener('click', () => { journey = reduceJourney(journey, { type: 'teachback' }); renderGuide(); });
    box.appendChild(tb);
  }
  if (isTransfer && journey.taughtBack) fb += `\n\n${(teachback.prompt ? teachback.prompt + ' ' : '')}${teachback.reveal}`;
  {
    const fbEl = $('feedback');
    fbEl.innerHTML = '';
    if (fb) {
      const parts = fb.split(/\n\n+/).flatMap((part) => part.split(/(?<=[.!?])\s+(?=[A-Z"'(])/));
      for (const s of parts) {
        const p = document.createElement('p');
        p.textContent = s.trim();
        fbEl.appendChild(p);
      }
    }
  }
  const finaleOn = journey.step === STEP_COUNT - 1 && isTransfer && journey.taughtBack && !!APP.finale;
  ws.dataset.finale = String(finaleOn);
  { /* lock the art box: the answered state keeps the stage height the question state had */
    const st = $('model-stage');
    if (zone.active === 'question') {
      st.style.removeProperty('height'); st.style.removeProperty('flex'); st.style.removeProperty('min-height'); st.style.removeProperty('max-height');
      const key = journey.step; window.__qLock = { key, h: 0 };
      requestAnimationFrame(() => requestAnimationFrame(() => { if (window.__qLock && window.__qLock.key === key && ws.dataset.zone === 'question') window.__qLock.h = st.getBoundingClientRect().height; }));
    } else if (zone.active === 'done' && window.__qLock && window.__qLock.key === journey.step && window.__qLock.h > 0 && ws.dataset.finale !== 'true') {
      const h = window.__qLock.h + 'px';
      st.style.setProperty('height', h, 'important'); st.style.setProperty('min-height', h, 'important'); st.style.setProperty('max-height', h, 'important'); st.style.setProperty('flex', '0 0 ' + h, 'important');
    } else { st.style.removeProperty('height'); st.style.removeProperty('flex'); st.style.removeProperty('min-height'); st.style.removeProperty('max-height'); }
  }
  if (finaleOn) {
    const f = document.createElement('div'); f.id = 'finale';
    const h = document.createElement('h2'); h.textContent = APP.finale.title; f.appendChild(h);
    for (const l of APP.finale.lines) { const p = document.createElement('p'); p.textContent = l; f.appendChild(p); }
    const c = document.createElement('p'); c.className = 'finale-credit'; c.textContent = $('credit') ? $('credit').textContent : ''; f.appendChild(c);
    if (APP.finale.art) { const ar = document.createElement('div'); ar.className = 'finale-art'; ar.setAttribute('aria-hidden', 'true'); ar.innerHTML = APP.finale.art; f.insertBefore(ar, f.firstChild); }
    const wrap = document.createElement('div'); wrap.id = 'finale-wrap';
    for (let k = 0; k < 10; k++) { const sp = document.createElement('i'); sp.className = 'spark'; sp.setAttribute('aria-hidden', 'true'); sp.style.setProperty('--k', String(k)); wrap.appendChild(sp); }
    wrap.appendChild(f);
    const rp = document.createElement('button'); rp.id = 'replay'; rp.type = 'button'; rp.textContent = (APP.finale.replay || 'Play again'); rp.addEventListener('click', () => go('reset'));     const box = document.createElement('div'); box.id = 'finale-box'; box.appendChild(wrap); box.appendChild(rp);
    $('feedback').appendChild(box);
    setTimeout(() => { $('guide-content').scrollTop = 0; }, 120);
  }
  const prog = $('progress');
  prog.innerHTML = '';
  for (let i = 0; i < STEP_COUNT; i++) {
    const d = document.createElement('i');
    if (i === journey.step) d.className = 'active';
    prog.appendChild(d);
  }
  { const bk = $('back'); const gone = journey.step === 0; bk.classList.toggle('away', gone); bk.inert = gone; }
  const next = $('next');
  next.classList.toggle('away', !zone.nextEnabled);
  next.inert = !zone.nextEnabled;
  if (!zone.nextEnabled) next.textContent = 'Next';
  else if (journey.step === 0) next.innerHTML = 'Start learning <span aria-hidden="true">→</span>';
  else if (journey.step === STEP_COUNT - 1) next.innerHTML = (ws.dataset.finale === 'true' ? ((APP.finale && APP.finale.button) || 'All done') : 'Begin again' + ' <span aria-hidden="true">↺</span>');
  else next.textContent = 'Next';
  $('answers').classList.toggle('has-fb', !!fb);
  const shortLand = matchMedia('(orientation: landscape) and (max-height: 450px)').matches;
  if (fb && !shortLand) { $('feedback').scrollIntoView({ block: 'nearest' }); setTimeout(() => { const gc = $('guide-content'), pk = gc.querySelector('#answers button.picked'); if (pk && $('workshop').dataset.finale !== 'true') { const d = pk.getBoundingClientRect().top - gc.getBoundingClientRect().top; if (d < 8 && gc.scrollTop > 0) gc.scrollTop = Math.max(0, gc.scrollTop - (8 - d)); } }, 60); }
  if (fb) { const topFix = () => { const gc = $('guide-content'), ql = $('qline'); if (ql && !ql.hidden && $('workshop').dataset.finale !== 'true') { const need = $('feedback').getBoundingClientRect().bottom - ql.getBoundingClientRect().top; if (need <= gc.clientHeight - 2) gc.scrollTop = 0; } }; setTimeout(topFix, 90); setTimeout(topFix, 300); }
  else $('guide-content').scrollTop = 0; // a fresh step always starts at its top
  $('step-title').focus({ preventScroll: true });
  { const sr = sceneCanvas.parentElement.getBoundingClientRect(); if (Math.abs(sr.width - SW) > 1 || Math.abs(sr.height - SH) > 1) fit(); }
  buildDock();
  draw(); // re-measure with this step's dock so the caption stays clear of it
  positionCue(zone);

  scrollGuide(zone);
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
  if (journey.step === STEP_COUNT - 1) {
    if ($('workshop').dataset.finale === 'true') { if (APP.finale.href) location.href = APP.finale.href; else if (document.referrer) location.href = document.referrer; else go('reset'); }
    else go('reset');
  }
  else go(journey.step === 0 ? 'start' : 'next');
});
$('back').addEventListener('click', () => go('back'));
/* the Dark choice persists (user rule); storage can be denied: a failed read
   falls back to Light, a failed write still lets the palette apply in memory */
const THEME_KEY = APP.themeKey;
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
    scene: scene ? { ...scene } : null,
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
window.__app = window.__bho;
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



/* Arrow keys step the journey from anywhere except inside dialogs and text fields. */
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
  const t = e.target;
  if (t && t.closest && (t.closest('dialog') || /^(input|textarea|select)$/i.test(t.tagName))) return;
  if (document.querySelector('dialog[open]')) return;
  const b = $(e.key === 'ArrowRight' ? 'next' : 'back');
  if (b && !b.inert && !b.classList.contains('away') && b.getClientRects().length) { e.preventDefault(); b.click(); }
});