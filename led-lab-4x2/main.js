import { steps, intro, arrange } from './learning.js';
import { clamp } from './model.js';

const $ = (id) => document.getElementById(id);
const lab = $('lab'), title = $('title'), copy = $('copy'), answers = $('answers'), feedback = $('feedback');
const nextBtn = $('next'), replayBtn = $('replay'), actBtn = $('act'), caption = $('caption');
const canvas = $('scene'), ctx = canvas.getContext('2d');
const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
const DUR = { glow: 4000, door: 5000, legs: 4000, gate: 5000, dim: 5000, colour: 4500, torch: 5000 };

const st = { idx: -1, screen: 'intro', misses: 0, prevSlot: -1, ran: false, running: false };
const S = { flow: 0, glow: 0, flip: false, gate: 1, res: false, two: false, legs: false, t: 0, id: 'glow' };

/* ---------- sound: tiny synthesized cues, start after the first tap ---------- */
let actx = null, muted = localStorage.getItem('led-mute') === '1';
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
function setMute(m) { muted = m; localStorage.setItem('led-mute', m ? '1' : '0'); const b = $('mute'); b.setAttribute('aria-pressed', String(m)); b.setAttribute('aria-label', m ? 'Sound is off, tap to turn on' : 'Sound is on, tap to mute'); b.style.opacity = m ? 0.5 : 1; }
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
const BASE = { flow: 0, glow: 0, flip: false, gate: 1, res: false, two: false, legs: false, t: 0, id: 'glow' };
function setupScene(i) {
  const id = i < 0 ? 'glow' : steps[i].id;
  Object.assign(S, BASE, { id });
  if (['gate', 'dim', 'torch'].includes(id)) S.res = true;
  if (id === 'legs') S.legs = true;
  if (id === 'colour') S.two = true;
  if (id === 'gate') S.gate = 1;
  draw(0);
}
function frame(id, u) {
  if (id === 'glow') { S.flow = clamp(u * 2, 0, 1); S.glow = S.flow; }
  else if (id === 'door') { S.flip = u > 0.45; S.flow = u > 0.45 ? 0 : 1; S.glow = S.flow; }
  else if (id === 'legs') { S.flow = clamp(u * 2, 0, 1); S.glow = S.flow; S.legs = true; }
  else if (id === 'gate') { S.res = u > 0.4; S.gate = 1; S.flow = u > 0.4 ? 0.45 : 1; S.glow = S.flow; }
  else if (id === 'dim') { S.res = true; S.gate = 1 - 0.7 * clamp(u * 1.3, 0, 1); S.flow = 0.9 * S.gate + 0.1; S.glow = S.flow; }
  else if (id === 'colour') { S.two = true; S.flow = clamp(u * 2, 0, 1); S.glow = S.flow; }
  else if (id === 'torch') { S.res = true; S.flow = clamp(u * 2, 0, 0.7); S.glow = S.flow; }
  S.t += S.flow * 0.02;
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
let MAXW = 1e4;
function text(s, x, y, size = 14, color = colors.ink, weight = 700, align = 'center') {
  ctx.font = `${weight} ${Math.max(13, size)}px ui-rounded, "Trebuchet MS", system-ui, sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y, MAXW);
}
const dot = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
function bit(x, y, r, sign) { if (HIDE && HIDE(x, y)) return; dot(x, y, r, sign < 0 ? colors.minus : colors.plus); text(sign < 0 ? '\u2212' : '+', x, y + 0.5, 13, '#fff', 800); }
function door(cx, cy, w, h, now) {
  const wx = cx + w * 0.02, top = cy - h * 0.3, bot = cy + h * 0.3, gapY = cy + h * 0.05, gapH = h * 0.14;
  ctx.fillStyle = colors.ink; ctx.fillRect(wx - 4, top, 8, gapY - top); ctx.fillRect(wx - 4, gapY + gapH, 8, bot - gapY - gapH);
  const blocked = S.flip, open = S.flow > 0.05 && !blocked;
  ctx.strokeStyle = blocked ? colors.plus : colors.amber; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(wx, gapY); ctx.lineTo(wx + (blocked ? -2 : (open ? 20 : 6)), gapY + (blocked ? gapH : gapH * 0.2)); ctx.stroke();
  const r = Math.max(7, w * 0.05);
  for (let k = 0; k < 5; k++) {
    if (blocked) { dot(wx - 16 - (k % 2) * r * 2, gapY + gapH / 2 - r * 3 + k * r * 1.6, r, colors.amber); continue; }
    if (S.id === 'glow' && S.flow < 0.05) { dot(wx - 16 - (k % 2) * r * 2, gapY + gapH / 2 - r * 3 + k * r * 1.6, r, colors.amber); continue; }
    const t = ((k / 5) + (S.flow > 0.03 ? now / 2200 : 0)) % 1;
    dot(wx - w * 0.38 + t * w * 0.76, gapY + gapH / 2 + (k % 2 ? 6 : -6), r, colors.amber);
  }
  text('one way door', cx, bot + 22, 13, colors.muted, 700);
}
function ledShape(x, y, r, glow, col, legs) {
  if (glow > 0.03) { const g = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 2.5); g.addColorStop(0, col.replace('1)', `${0.85 * glow})`)); g.addColorStop(1, col.replace('1)', '0)')); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.5, 0, 7); ctx.fill(); }
  ctx.fillStyle = glow > 0.05 ? col : colors.line; ctx.strokeStyle = colors.glass; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r, Math.PI, 0); ctx.lineTo(x + r, y + r * 0.7); ctx.lineTo(x - r, y + r * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
}
let HIDE = null;
function circuit(cx, cy, w, h, now) {
  const x0 = cx - w * 0.38, x1 = cx + w * 0.38, yT = cy - h * 0.22, yB = cy + h * 0.2;
  { const bm0 = (yT + yB) / 2, rr = Math.max(10, w * 0.07), lx = S.two ? [cx - w * 0.22, cx + w * 0.22] : [cx], rw0 = w * 0.3 * (0.5 + 0.5 * S.gate);
    HIDE = (x, y) => (Math.abs(x - x0) < 18 && Math.abs(y - bm0) < 30) || (y < yT + 4 && lx.some((q) => Math.abs(x - q) < rr + 10)) || (S.res && Math.abs(y - yB) < 14 && Math.abs(x - cx) < rw0 / 2 + 10); }
  ctx.strokeStyle = colors.amber; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  const P = [[x0, yB], [x0, yT], [x1, yT], [x1, yB], [x0, yB]];
  ctx.beginPath(); P.forEach((q, k) => (k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke();
  // battery on the left edge (flip swaps plus and minus)
  const bm = (yT + yB) / 2; ctx.fillStyle = colors.panel; ctx.fillRect(x0 - 16, bm - 22, 32, 44);
  ctx.strokeStyle = colors.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0 - 14, bm - 6); ctx.lineTo(x0 + 14, bm - 6); ctx.stroke();
  ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x0 - 8, bm + 6); ctx.lineTo(x0 + 8, bm + 6); ctx.stroke();
  text(S.flip ? '\u2212' : '+', x0 - 24, bm - 6, 15, colors.ink, 800); text(S.flip ? '+' : '\u2212', x0 - 24, bm + 8, 15, colors.ink, 800);
  // resistor on the bottom edge
  if (S.res) { const rw = w * 0.3 * (0.5 + 0.5 * S.gate); ctx.fillStyle = colors.panel; ctx.fillRect(cx - rw / 2 - 2, yB - 9, rw + 4, 18); ctx.strokeStyle = colors.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - rw / 2, yB); for (let k = 0; k < 6; k++) ctx.lineTo(cx - rw / 2 + rw * (k + 0.5) / 6, yB + (k % 2 ? 8 : -8)); ctx.lineTo(cx + rw / 2, yB); ctx.stroke(); text('gate', cx, yB + 24, 13, colors.muted, 700); }
  // LED(s) on the top edge
  const r = Math.max(10, w * 0.07);
  if (S.two) { ledShape(cx - w * 0.22, yT - r * 0.2, r, S.glow, 'rgba(255,70,70,1)'); ledShape(cx + w * 0.22, yT - r * 0.2, r, S.glow, 'rgba(90,150,255,1)'); text('red', cx - w * 0.22, yT + r * 1.6, 13, colors.muted, 700); text('blue', cx + w * 0.22, yT + r * 1.6, 13, colors.muted, 700); }
  else { ledShape(cx, yT - r * 0.2, r, S.glow, 'rgba(255,214,80,1)'); }
  if (S.legs) { ctx.strokeStyle = colors.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - r * 0.5, yT + r * 0.5); ctx.lineTo(cx - r * 0.5, yT + r * 2.2); ctx.moveTo(cx + r * 0.5, yT + r * 0.5); ctx.lineTo(cx + r * 0.5, yT + r * 1.3); ctx.stroke(); text('long', cx - r * 1.3, yT + r * 2.4, 13, colors.muted, 700); text('short', cx + r * 1.5, yT + r * 1.7, 13, colors.muted, 700); }
  // bits go round the loop; when flipped they stop at the LED
  const len = [0, 1, 2, 3].map((k) => Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1])), tot = len.reduce((a, b) => a + b, 0);
  const along = (t) => { let u = t * tot; for (let k = 0; k < 4; k++) { if (u <= len[k]) return [P[k][0] + (P[k + 1][0] - P[k][0]) * u / len[k], P[k][1] + (P[k + 1][1] - P[k][1]) * u / len[k]]; u -= len[k]; } return P[4]; };
  const n = S.res ? 4 : 7;
  if (S.flip) for (let k = 0; k < 4; k++) { const q = along(0.5 - 0.06 * k - 0.05); bit(q[0], q[1], 6, -1); }
  else if (S.flow > 0.03) for (let k = 0; k < n; k++) { const q = along(((k / n) + now / 2600 * (0.4 + S.flow)) % 1); bit(q[0], q[1], 6, -1); }
}
function bench(x, y, w, h, kind, now) {
  const left = kind === 'tank'; MAXW = w - 8;
  ctx.fillStyle = left ? colors.tankbench : colors.capbench; rr(x, y, w, h, 18); ctx.fill();
  const cx = x + w / 2, top = y + 36, areaH = h - 58, cy = top + areaH / 2;
  text(left ? 'Slide and door' : 'Real life', cx, y + 20, 14);
  if (left) door(cx, cy, w, areaH, now); else circuit(cx, cy, w, areaH, now);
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
