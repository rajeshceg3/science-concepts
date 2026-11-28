import { steps, intro, arrange } from './learning.js';
import { clamp } from './model.js';

const $ = (id) => document.getElementById(id);
const lab = $('lab'), title = $('title'), copy = $('copy'), answers = $('answers'), feedback = $('feedback');
const nextBtn = $('next'), replayBtn = $('replay'), actBtn = $('act'), caption = $('caption');
const canvas = $('scene'), ctx = canvas.getContext('2d');
const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
const DUR = { rub: 3500, more: 4500, hair: 4000, push: 4000, wall: 4000, stay: 3500, spark: 5000, lightning: 5500, hat: 5000 };

const st = { idx: -1, screen: 'intro', misses: 0, prevSlot: -1, ran: false, running: false };
const S = { n: 0, lean: 0, dist: 1, shift: 0, flash: 0, hat: 0, cloud: 0, bolt: 0, id: 'rub' };

/* ---------- sound: tiny synthesized cues, start after the first tap ---------- */
let actx = null, muted = localStorage.getItem('spark-mute') === '1';
function tone(f, d = 0.12, type = 'sine', g = 0.06, when = 0) {
  if (muted) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), v = actx.createGain(), t = actx.currentTime + when;
    o.type = type; o.frequency.value = f; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(v); v.connect(actx.destination); o.start(t); o.stop(t + d);
  } catch (e) { /* sound is optional */ }
}
const cue = { tap: () => tone(520, 0.08), good: () => { tone(660, 0.12); tone(880, 0.16, 'sine', 0.06, 0.1); }, nope: () => tone(220, 0.18, 'triangle'), go: () => tone(330, 0.3, 'sine', 0.05) };
function setMute(m) { muted = m; localStorage.setItem('spark-mute', m ? '1' : '0'); const b = $('mute'); b.setAttribute('aria-pressed', String(m)); b.setAttribute('aria-label', m ? 'Sound is off, tap to turn on' : 'Sound is on, tap to mute'); b.style.opacity = m ? 0.5 : 1; }
$('mute').addEventListener('click', () => { setMute(!muted); cue.tap(); });
setMute(muted);

/* ---------- theme ---------- */
let colors = {};
function readColors() {
  const cs = getComputedStyle(document.documentElement);
  for (const k of ['ink', 'muted', 'tankbench', 'capbench', 'water', 'water2', 'amber', 'plus', 'minus', 'glass', 'panel', 'line']) colors[k] = cs.getPropertyValue('--' + k).trim();
}
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  const b = $('theme'); b.setAttribute('aria-pressed', String(t === 'dark')); b.setAttribute('aria-label', t === 'dark' ? 'Switch to light' : 'Switch to dark'); b.title = b.getAttribute('aria-label'); b.innerHTML = t === 'dark' ? '&#9728;' : '&#9790;';
  readColors(); draw(0);
}
$('theme').addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));

/* ---------- progress trail ---------- */
const prog = $('progress');
steps.forEach(() => prog.appendChild(document.createElement('i')));
function paintProgress() {
  [...prog.children].forEach((el, k) => {
    el.className = (st.idx > k || (st.idx === k && st.screen === 'result')) ? 'done' : (st.idx === k ? 'now' : '');
  });
  const n = Math.max(0, st.idx + (st.screen === 'result' ? 1 : 0));
  prog.setAttribute('aria-label', n ? `Journey progress, ${n} steps finished of ${steps.length}` : 'Journey progress, just starting');
}

/* ---------- scene setup per step ---------- */
const BASE = { n: 0, lean: 0, dist: 1, shift: 0, flash: 0, hat: 0, cloud: 0, bolt: 0, id: 'rub' };
function setupScene(i) {
  const id = i < 0 ? 'rub' : steps[i].id;
  Object.assign(S, BASE, { id });
  if (['more', 'hair', 'push', 'wall', 'stay', 'spark', 'lightning', 'hat'].includes(id)) S.n = 7;
  if (id === 'hair') S.dist = 1;
  if (id === 'push') S.lean = 0;
  if (id === 'wall') S.dist = 1;
  draw(0);
}
function frame(id, u) {
  const e = clamp(u * 1.15, 0, 1);
  if (id === 'rub') S.n = Math.round(6 * e);
  else if (id === 'more') S.n = 2 + Math.round(6 * e);
  else if (id === 'hair') { S.dist = 1 - 0.8 * e; S.lean = e; }
  else if (id === 'push') S.lean = e;
  else if (id === 'wall') { S.dist = 1 - e; S.shift = e; }
  else if (id === 'stay') { S.shift = 1; S.dist = 0.6 + 0.02 * Math.sin(u * 20); }
  else if (id === 'spark') { S.dist = 1 - 0.7 * clamp(u / 0.6, 0, 1); S.flash = u > 0.6 && u < 0.8 ? 1 : 0; S.n = u > 0.7 ? 1 : 7; }
  else if (id === 'lightning') { S.cloud = clamp(u / 0.6, 0, 1); S.bolt = u > 0.7 && u < 0.9 ? 1 : 0; }
  else if (id === 'hat') { S.hat = clamp(u / 0.5, 0, 1); S.flash = u > 0.5 && (Math.floor(u * 14) % 2 === 0) ? 1 : 0; }
}
function runScene() {
  const id = steps[st.idx].id, dur = mq.matches ? 1 : DUR[id], t0 = performance.now();
  st.running = true; actBtn.hidden = true; cue.go();
  setupScene(st.idx);
  return new Promise((res) => {
    const tick = (now) => {
      const u = clamp((now - t0) / dur, 0, 1);
      frame(id, u); draw(now);
      if (u < 1) requestAnimationFrame(tick); else { st.running = false; st.ran = true; res(); }
    };
    requestAnimationFrame(tick);
  });
}

/* ---------- drawing ---------- */
const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
function text(s, x, y, size = 14, color = colors.ink, weight = 700, align = 'center') {
  ctx.font = `${weight} ${Math.max(13, size)}px ui-rounded, "Trebuchet MS", system-ui, sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y, MAXW);
}
let MAXW = 1e4;
const dot = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
function bit(x, y, r, sign) { dot(x, y, r, sign < 0 ? colors.minus : colors.plus); text(sign < 0 ? '\u2212' : '+', x, y + 0.5, 13, '#fff', 800); }
function bowl(cx, cy, w, count, label) {
  ctx.strokeStyle = colors.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy - w * 0.1, w / 2, 0.05 * Math.PI, 0.95 * Math.PI); ctx.stroke();
  const r = Math.max(6, w * 0.085), base = cy + w * 0.4 - r * 1.3;
  for (let k = 0; k < count; k++) { const row = Math.floor(k / 3), col = k % 3, inrow = Math.min(3, count - row * 3); dot(cx + (col - (inrow - 1) / 2) * r * 2.1, base - row * r * 1.9, r, colors.amber); }
  text(label, cx, cy + w * 0.55, 13, colors.muted, 700);
}
function marbles(cx, cy, w, h) {
  const bw = Math.min(w * 0.8, h * 0.3), total = 8, nR = S.id === 'lightning' ? 0 : S.n;
  bowl(cx, cy - h * 0.22, bw, total - nR, 'hair');
  bowl(cx, cy + h * 0.2, bw, nR, 'balloon');
}
function hairHead(cx, cy, R, lean, tx) {
  dot(cx, cy + R * 0.5, R * 0.7, colors.glass);
  ctx.strokeStyle = colors.ink; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let k = -3; k <= 3; k++) {
    const a = -Math.PI / 2 + k * 0.28 + lean * 0.55 * (tx > cx ? 1 : -1) * (1 - Math.abs(k) * 0.05);
    ctx.beginPath(); ctx.moveTo(cx + k * R * 0.18, cy + R * 0.1); ctx.lineTo(cx + k * R * 0.18 + Math.cos(a) * R * 0.9, cy + R * 0.1 + Math.sin(a) * R * 0.9); ctx.stroke();
  }
}
function balloon(cx, cy, r, n, sign = -1) {
  dot(cx, cy, r, colors.plus); ctx.strokeStyle = colors.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, cy + r); ctx.lineTo(cx, cy + r * 1.6); ctx.stroke();
  const pts = [[-0.5, -0.4], [0.4, -0.5], [0, 0], [-0.5, 0.35], [0.5, 0.3], [0, -0.7], [0, 0.6], [-0.2, -0.15]];
  for (let k = 0; k < Math.min(n, 8); k++) { const p = pts[k]; if (n > 0) bit(cx + p[0] * r, cy + p[1] * r, Math.max(7, r * 0.2), sign); }
}
function zig(x1, y1, x2, y2, lw = 4) {
  ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1);
  const n = 6; for (let k = 1; k < n; k++) { const t = k / n; ctx.lineTo(x1 + (x2 - x1) * t + (k % 2 ? 9 : -9), y1 + (y2 - y1) * t); }
  ctx.lineTo(x2, y2); ctx.stroke();
}
function room(cx, cy, w, h, now) {
  const R = Math.min(w * 0.3, h * 0.2), id = S.id, top = cy - h / 2, bot = cy + h / 2;
  if (id === 'rub' || id === 'more') {
    hairHead(cx - w * 0.2, cy + h * 0.1, R, 0, cx + 1); balloon(cx + w * 0.17 - S.n * 0, cy + h * 0.02, R * 1.05, S.n);
    for (let k = 0; k < Math.max(0, 7 - S.n) && k < 3; k++) bit(cx - w * 0.2 - R * 0.5 + k * R * 0.5, cy + h * 0.1 + R * 0.7, 8, 1);
  } else if (id === 'hair') {
    balloon(cx + (S.dist - 0.2) * w * 0.15, top + R * 1.4, R, 7); hairHead(cx, bot - R * 1.6, R, S.lean, cx + 1);
  } else if (id === 'push') {
    const sp = S.lean * w * 0.17;
    for (const sg of [-1, 1]) { const bx = cx + sg * (w * 0.1 + sp); ctx.strokeStyle = colors.glass; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, top + 8); ctx.lineTo(bx, cy); ctx.stroke(); balloon(bx, cy + R * 0.8, R * 0.8, 6); }
  } else if (id === 'wall' || id === 'stay') {
    const wx = cx + w * 0.12, ww = w * 0.3; ctx.fillStyle = colors.line; ctx.fillRect(wx, top + 6, ww, h - 12);
    for (let k = 0; k < 5; k++) { const yy = top + h * 0.2 + k * h * 0.15; bit(wx + ww * (0.3 + 0.5 * S.shift), yy, 8, -1); bit(wx + ww * 0.15, yy, 8, 1); if (S.shift > 0.5) { /* far side holds the pushed bits */ } }
    balloon(wx - R * 1.1 - (S.dist - 0.6) * w * 0.3, cy, R, 7);
    text(id === 'wall' ? 'wall' : 'rubber', wx + ww / 2, bot - 10, 13, colors.muted, 700);
  } else if (id === 'spark') {
    const bx = cx - w * 0.2, kx = cx + w * 0.18 + 0, gap = (S.dist) * w * 0.14;
    balloon(bx, cy, R, S.n); ctx.fillStyle = colors.ink; rr(kx + gap, cy - R * 0.5, w * 0.16, R, 8); ctx.fill(); text('knob', cx + w * 0.3, cy - R * 0.9, 13, colors.muted, 700);
    if (S.flash) zig(bx + R, cy, kx + gap, cy);
  } else if (id === 'lightning') {
    ctx.fillStyle = colors.glass; for (const [dx, dy, rr2] of [[-0.18, 0, 0.12], [0, -0.03, 0.15], [0.2, 0.02, 0.11]]) { ctx.beginPath(); ctx.arc(cx + dx * w * 1.2, top + h * 0.2 + dy * h, rr2 * w * 1.2, 0, 7); ctx.fill(); }
    for (let k = 0; k < Math.round(S.cloud * 6); k++) bit(cx - w * 0.2 + k * w * 0.08, top + h * 0.22, 8, -1);
    ctx.fillStyle = colors.line; ctx.fillRect(cx - w * 0.45, bot - 14, w * 0.9, 10);
    if (S.bolt) zig(cx, top + h * 0.35, cx + 6, bot - 14, 6);
  } else if (id === 'hat') {
    hairHead(cx, cy + h * 0.15, R * 1.1, S.hat * 0.8, cx + 1);
    const hy = cy - R * 0.2 - S.hat * h * 0.3; ctx.fillStyle = colors.amber; rr(cx - R * 0.8, hy, R * 1.6, R * 0.8, 10); ctx.fill();
    if (S.flash) for (const [dx, dy] of [[-0.9, 0.2], [0.8, 0.1], [0, -0.1]]) zig(cx + dx * R, hy + R * 0.9 + dy * R, cx + dx * R * 0.7, hy + R * 1.9, 3);
  }
}
function bench(x, y, w, h, kind, now) {
  const left = kind === 'tank'; MAXW = w - 8;
  ctx.fillStyle = left ? colors.tankbench : colors.capbench; rr(x, y, w, h, 18); ctx.fill();
  const cx = x + w / 2, top = y + 36, areaH = h - 58, cy = top + areaH / 2;
  text(left ? 'Marble bowls' : 'Real life', cx, y + 20, 14);
  if (left) marbles(cx, cy, w, areaH); else room(cx, cy, w, areaH, now);
  if (h >= 200) text(left ? 'the picture' : 'the real thing', cx, y + h - 14, 13, colors.muted, 600);
}

let box = null;
function size() {
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = canvas.clientWidth, H = canvas.clientHeight;
  if (!W || !H) return false;
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); box = { W, H }; return true;
}
function draw(now) {
  if (!size()) return;
  const { W, H } = box; ctx.clearRect(0, 0, W, H);
  const pad = 10, gap = 10, tot = W - pad * 2 - gap, lw = tot * 0.37, rw = tot - lw, bh = Math.min(H - pad * 2, rw * 2.4), y = (H - bh) / 2;
  const k = clamp(Math.min(lw / 120, bh / 250), 1, 1.6); ctx.save(); ctx.scale(k, k);
  bench(pad / k, y / k, lw / k, bh / k, 'tank', now); bench((pad + lw + gap) / k, y / k, rw / k, bh / k, 'cap', now); ctx.restore();
}
new ResizeObserver(() => draw(performance.now())).observe(canvas);
function ambient(now) { if (!mq.matches && !st.running && canvas.offsetParent) draw(now); requestAnimationFrame(ambient); }

/* ---------- screens ---------- */
function show(screen) {
  st.screen = screen; lab.dataset.screen = screen;
  const step = steps[st.idx];
  answers.replaceChildren(); feedback.textContent = ''; feedback.className = ''; copy.textContent = ''; caption.textContent = '';
  nextBtn.hidden = true; replayBtn.hidden = true; actBtn.hidden = true; nextBtn.classList.remove('pulse');
  if (screen === 'intro') {
    title.textContent = intro.title; copy.textContent = intro.copy; nextBtn.textContent = intro.start; nextBtn.hidden = false; nextBtn.classList.add('pulse');
    setupScene(-1);
  } else if (screen === 'ask') {
    title.textContent = step.q; st.misses = 0; setupScene(st.idx);
    const { items, sane } = arrange(step, st.prevSlot); st.cur = items; st.sane = sane;
    items.forEach((it, k) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = it.c; b.dataset.k = k; b.addEventListener('click', () => pick(k, b)); answers.appendChild(b);
    });
    st.prevSlot = items.findIndex((x) => x.ok);
  } else if (screen === 'watch') {
    title.textContent = step.watchTitle; caption.textContent = step.note; copy.textContent = step.note; st.ran = false;
    actBtn.textContent = step.act; actBtn.hidden = false; setupScene(st.idx);
  } else if (screen === 'result') {
    title.textContent = step.cheer; cue.good();
    const last = st.idx === steps.length - 1;
    copy.innerHTML = '';
    for (const [tag, t] of [['Analogy', step.analogy], ['Limit', step.limit]]) {
      const p = document.createElement('p'); p.style.margin = '0 0 8px';
      const s = document.createElement('strong'); s.textContent = tag + ': '; p.append(s, t); copy.appendChild(p);
    }
    feedback.textContent = step.bridge;
    nextBtn.textContent = last ? 'Begin again' : 'Next step'; nextBtn.dataset.mode = last ? 'again' : ''; nextBtn.hidden = false; nextBtn.classList.add('pulse');
    replayBtn.hidden = false;
  }
  paintProgress(); title.classList.remove('pop'); void title.offsetWidth; title.classList.add('pop');
  if (screen !== 'watch') title.focus({ preventScroll: true });
}
function revealRight(why) {
  feedback.className = 'right'; feedback.textContent = why; cue.good();
  [...answers.children].forEach((b) => { if (!b.classList.contains('hit')) b.hidden = true; b.style.pointerEvents = 'none'; });
  nextBtn.textContent = 'Watch it happen'; nextBtn.hidden = false; nextBtn.dataset.mode = 'watch'; nextBtn.classList.add('pulse');
}
function pick(k, btn) {
  const it = st.cur[k]; cue.tap();
  if (it.ok) {
    btn.classList.add('hit'); revealRight(steps[st.idx].yes);
  } else {
    btn.classList.add('miss'); btn.hidden = true; st.misses++; cue.nope();
    feedback.textContent = it.w;
    if (st.misses >= 2) {
      const ok = st.cur.find((x) => x.ok); const rb = [...answers.children].find((b) => st.cur[b.dataset.k] === ok);
      if (rb) rb.classList.add('hit');
      revealRight(ok.w);
    }
  }
}
nextBtn.addEventListener('click', () => {
  cue.tap();
  if (st.screen === 'intro') { st.idx = 0; show('ask'); }
  else if (st.screen === 'ask' && nextBtn.dataset.mode === 'watch') { nextBtn.dataset.mode = ''; show('watch'); }
  else if (st.screen === 'result' && nextBtn.dataset.mode === 'again') { nextBtn.dataset.mode = ''; st.idx = -1; st.prevSlot = -1; show('intro'); }
  else if (st.screen === 'result') { st.idx++; show('ask'); }
});
actBtn.addEventListener('click', async () => {
  cue.tap();
  if (st.ran) { show('result'); return; }
  if (st.running) return;
  await runScene();
  actBtn.textContent = 'What did we see?'; actBtn.hidden = false; actBtn.classList.add('pop');
  caption.textContent = 'Look at both sides. Tap when you are ready.';
});
replayBtn.addEventListener('click', () => { cue.tap(); show('watch'); });

export function journeyEvidence() { return { step: st.idx, screen: st.screen, misses: st.misses, ran: st.ran, running: st.running }; }
export function hooks() { return { st, S, steps }; }

setTheme(matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
show('intro');
requestAnimationFrame(ambient);
