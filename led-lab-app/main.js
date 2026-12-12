import { steps, intro } from './learning.js';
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
$('theme').addEventListener('click', () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('led-theme', t); } catch (e) {} setTheme(t); });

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
  if (['dim', 'torch'].includes(id)) S.res = true;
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
  if (!/^[+\u2212NS]$/.test(s)) return;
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
  ctx.fillStyle = 'rgba(20,30,60,0.13)'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.85, r * 1.15, r * 0.32, 0, 0, 7); ctx.fill();
  if (glow > 0.03) { const g = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 2.8); g.addColorStop(0, col.replace('1)', `${0.85 * glow})`)); g.addColorStop(1, col.replace('1)', '0)')); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.8, 0, 7); ctx.fill(); }
  const on = glow > 0.05, g2 = ctx.createRadialGradient(x - r * 0.35, y - r * 0.5, r * 0.1, x, y, r * 1.1);
  g2.addColorStop(0, on ? '#fff' : '#f4f7fb'); const tint = col.startsWith('rgba(255,70') ? ['#f3b6b6', '#c98585'] : (col.startsWith('rgba(90') ? ['#b6cdf5', '#8599c9'] : ['#cbd6e3', '#8d9db1']);
  g2.addColorStop(0.35, on ? col : tint[0]); g2.addColorStop(1, on ? col.replace('1)', '0.75)') : tint[1]);
  ctx.fillStyle = g2; ctx.strokeStyle = '#5d6a7a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r, Math.PI, 0); ctx.lineTo(x + r, y + r * 0.7); ctx.lineTo(x - r, y + r * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = on ? 'rgba(0,0,0,0.12)' : 'rgba(0,0,0,0.1)'; ctx.fillRect(x - r - 3, y + r * 0.55, r * 2 + 6, r * 0.28);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, r * 0.72, Math.PI * 1.15, Math.PI * 1.5); ctx.stroke();
}
let HIDE = null;
function circuit(cx, cy, w, h, now) {
  const x0 = cx - w * 0.42, x1 = cx + w * 0.42, yT = cy - h * 0.36, yB = cy + h * 0.35;
  { const bm0 = (yT + yB) / 2, rr = Math.max(14, w * 0.1), lx = S.two ? [cx - w * 0.24, cx + w * 0.24] : [cx], rw0 = w * 0.34 * (0.5 + 0.5 * S.gate);
    HIDE = (x, y) => (Math.abs(x - x0) < 26 && Math.abs(y - bm0) < 48) || (y < yT + 4 && lx.some((q) => Math.abs(x - q) < rr + 10)) || (S.res && Math.abs(y - yB) < 17 && Math.abs(x - cx) < rw0 / 2 + 10); }
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const P = [[x0, yB], [x0, yT], [x1, yT], [x1, yB], [x0, yB]];
  for (const [c, wd] of [['#a85f14', 6], ['#f0a030', 3.5], ['rgba(255,255,255,0.22)', 1]]) { ctx.strokeStyle = c; ctx.lineWidth = wd; ctx.beginPath(); P.forEach((q, k) => (k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); }
  // battery on the left edge (flip swaps plus and minus)
  const bm = (yT + yB) / 2, bhh = Math.min(42, (yB - yT) * 0.36);
  { ctx.fillStyle = 'rgba(20,30,60,0.14)'; rr(x0 - 21 + 3, bm - bhh + 4, 42, bhh * 2, 8); ctx.fill();
    const g = ctx.createLinearGradient(x0 - 21, 0, x0 + 21, 0); g.addColorStop(0, '#2f4d78'); g.addColorStop(0.45, '#6fa0e0'); g.addColorStop(1, '#233b5e');
    ctx.fillStyle = g; rr(x0 - 21, bm - bhh, 42, bhh * 2, 8); ctx.fill(); ctx.strokeStyle = '#1c2c45'; ctx.lineWidth = 2; rr(x0 - 21, bm - bhh, 42, bhh * 2, 8); ctx.stroke();
    ctx.fillStyle = '#d9dee6'; rr(x0 - 10, bm - bhh - 7, 20, 8, 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(x0 - 21, bm - 4, 42, 8); }
  text(S.flip ? '\u2212' : '+', x0, bm - bhh + 13, 16, '#fff', 800); text(S.flip ? '+' : '\u2212', x0, bm + bhh - 13, 16, '#fff', 800);
  // resistor on the bottom edge
  if (S.res) { const rw = w * 0.34 * (0.5 + 0.5 * S.gate), rh = 26;
    ctx.fillStyle = colors.panel; ctx.fillRect(cx - rw / 2 - 2, yB - 15, rw + 4, 30);
    ctx.fillStyle = 'rgba(20,30,60,0.14)'; rr(cx - rw / 2 + 2, yB - rh / 2 + 4, rw, rh, 8); ctx.fill();
    const g = ctx.createLinearGradient(0, yB - rh / 2, 0, yB + rh / 2); g.addColorStop(0, '#f1dcb3'); g.addColorStop(1, '#c9a96e');
    ctx.fillStyle = g; rr(cx - rw / 2, yB - rh / 2, rw, rh, 8); ctx.fill(); ctx.strokeStyle = '#8a6a35'; ctx.lineWidth = 2; rr(cx - rw / 2, yB - rh / 2, rw, rh, 8); ctx.stroke();
    ['#c0392b', '#2c3e50', '#d4a017'].forEach((c, k) => { ctx.fillStyle = c; ctx.fillRect(cx - rw * 0.22 + k * rw * 0.18, yB - rh / 2 + 1, Math.max(4, rw * 0.07), rh - 2); }); }
  // LED(s) on the top edge
  const r = Math.max(14, w * 0.1);
  if (S.two) { ledShape(cx - w * 0.24, yT - r * 0.2, r, S.glow, 'rgba(255,70,70,1)'); ledShape(cx + w * 0.24, yT - r * 0.2, r, S.glow, 'rgba(90,150,255,1)'); text('red', cx - w * 0.22, yT + r * 1.6, 13, colors.muted, 700); text('blue', cx + w * 0.22, yT + r * 1.6, 13, colors.muted, 700); }
  else { ledShape(cx, yT - r * 0.2, r, S.glow, 'rgba(255,214,80,1)'); }
  if (S.legs) { ctx.strokeStyle = colors.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - r * 0.5, yT + r * 0.5); ctx.lineTo(cx - r * 0.5, yT + r * 2.2); ctx.moveTo(cx + r * 0.5, yT + r * 0.5); ctx.lineTo(cx + r * 0.5, yT + r * 1.3); ctx.stroke(); text('long', cx - r * 1.3 - 14, yT + r * 2.4, 13, colors.muted, 700); text('short', cx + r * 1.5 + 18, yT + r * 1.7, 13, colors.muted, 700); }
  // bits go round the loop; when flipped they stop at the LED
  const len = [0, 1, 2, 3].map((k) => Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1])), tot = len.reduce((a, b) => a + b, 0);
  const along = (t) => { let u = t * tot; for (let k = 0; k < 4; k++) { if (u <= len[k]) return [P[k][0] + (P[k + 1][0] - P[k][0]) * u / len[k], P[k][1] + (P[k + 1][1] - P[k][1]) * u / len[k]]; u -= len[k]; } return P[4]; };
  const n = S.res ? 8 : 12;
  if (S.flip) for (let k = 0; k < 6; k++) { const q = along(0.5 - 0.05 * k - 0.04); bit(q[0], q[1], 8, -1); }
  else if (S.flow <= 0.03) { if (S.id !== 'glow') return; ctx.save(); ctx.globalAlpha = 0.55; for (let k = 0; k < 10; k++) { const q = along((k + 0.5) / 10); bit(q[0], q[1], 8, -1); } ctx.restore(); }
  else if (S.flow > 0.03) for (let k = 0; k < n; k++) { const q = along(((k / n) + now / 2600 * (0.4 + S.flow)) % 1); bit(q[0], q[1], 8, -1); }
}
function bench(x, y, w, h, kind, now) {
  const left = kind === 'tank'; MAXW = w - 8;
  ctx.fillStyle = left ? colors.tankbench : colors.capbench; rr(x, y, w, h, 18); ctx.fill();
  const bg = ctx.createLinearGradient(0, y, 0, y + h); bg.addColorStop(0, 'rgba(255,255,255,0.12)'); bg.addColorStop(0.5, 'rgba(255,255,255,0)'); bg.addColorStop(1, 'rgba(0,0,0,0.05)'); ctx.fillStyle = bg; rr(x, y, w, h, 18); ctx.fill();
  const cx = x + w / 2, top = y + 14, areaH = h - 28, cy = top + areaH / 2;
  if (left) door(cx, cy, w, areaH, now); else circuit(cx, cy, w, areaH, now);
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
  if (H > W * 1.1 && W < 700) { const pw = W - 20; MAXW = pw - 8; bench(10, 10, pw, H - 20, 'cap', now); return; }
  const pad = 10, ww = W - pad * 2, bh = Math.min(H - pad * 2, ww * 3.6), y = (H - bh) / 2;
  const k = clamp(Math.min(ww / 300, bh / 230), 1, 2.4); ctx.save(); ctx.scale(k, k);
  bench(pad / k, y / k, ww / k, bh / k, 'cap', now); ctx.restore();
}
new ResizeObserver(() => draw(performance.now())).observe(canvas);
function ambient(now) { if (!mq.matches && !st.running && canvas.offsetParent) draw(now); requestAnimationFrame(ambient); }

/* ---------- screens ---------- */
function show(screen) {
  st.screen = screen; lab.dataset.screen = screen; lab.dataset.fin = '';
  const step = steps[st.idx];
  answers.replaceChildren(); feedback.textContent = ''; feedback.className = ''; copy.textContent = ''; caption.textContent = '';
  nextBtn.style.visibility = ''; nextBtn.hidden = true; replayBtn.hidden = true; actBtn.hidden = true; nextBtn.classList.remove('pulse'); nextBtn.classList.remove('quiet');
  if (screen === 'intro') {
    title.textContent = intro.title; copy.textContent = intro.copy; nextBtn.textContent = intro.start; nextBtn.hidden = false; nextBtn.classList.add('pulse');
    setupScene(-1);
  } else if (screen === 'ask') {
    title.textContent = step.say; st.misses = 0; setupScene(st.idx); lab.dataset.fin = '1';
    nextBtn.textContent = step.act; nextBtn.dataset.mode = 'play'; nextBtn.hidden = false; nextBtn.classList.add('pulse');
  } else if (screen === 'watch') {
    title.textContent = step.watchTitle; caption.textContent = ''; copy.textContent = ''; st.ran = false;
    actBtn.textContent = step.act; actBtn.hidden = false; setupScene(st.idx);
  } else if (screen === 'done') {
    lab.dataset.fin = '1'; title.textContent = 'You did it. Bits pass through an LED one way, the resistor keeps them few, and the LED glows.'; cue.good(); replayBtn.hidden = false; replayBtn.textContent = 'Start again'; replayBtn.dataset.again = '1';
  } else if (screen === 'result') {
    title.textContent = step.res; cue.good();
    const last = st.idx === steps.length - 1;
    lab.dataset.fin = '1'; copy.innerHTML = '';
    nextBtn.textContent = last ? 'Lights on!' : 'Next step'; nextBtn.dataset.mode = last ? 'again' : ''; nextBtn.hidden = false; nextBtn.classList.add('pulse');
    replayBtn.hidden = !last; replayBtn.textContent = last ? 'Start again' : 'Show it again'; replayBtn.dataset.again = last ? '1' : '';
  }
  paintProgress(); title.classList.remove('pop'); void title.offsetWidth; title.classList.add('pop');
  if (screen !== 'watch') title.focus({ preventScroll: true });
}
async function play() { if (st.running) return; nextBtn.style.visibility = 'hidden'; await runScene(); nextBtn.style.visibility = ''; show('result'); }
nextBtn.addEventListener('click', () => {
  cue.tap();
  if (st.screen === 'intro') { st.idx = 0; show('ask'); }
  else if (st.screen === 'ask' && nextBtn.dataset.mode === 'play') { nextBtn.dataset.mode = ''; play(); }
  else if (st.screen === 'result' && nextBtn.dataset.mode === 'again') { nextBtn.dataset.mode = ''; show('done'); }
  else if (st.screen === 'result') { st.idx++; show('ask'); }
});
actBtn.addEventListener('click', async () => {
  cue.tap();
  if (st.ran) { show('result'); return; }
  if (st.running) return;
  await runScene();
  actBtn.textContent = (steps[st.idx] && steps[st.idx].seen) || 'See it'; actBtn.hidden = false; actBtn.classList.add('pop');
  caption.textContent = '';
});
replayBtn.addEventListener('click', () => { cue.tap(); if (replayBtn.dataset.again) { nextBtn.dataset.mode = ''; st.idx = -1; st.prevSlot = -1; show('intro'); } else show('watch'); });

export function journeyEvidence() { return { step: st.idx, screen: st.screen, misses: st.misses, ran: st.ran, running: st.running }; }
export function hooks() { return { st, S, steps }; }

const aboutSheet = $('sheetAbout'), aboutClose = $('aboutClose'); let aboutPrior = null;
function closeAbout() { aboutSheet.hidden = true; if (aboutPrior) aboutPrior.focus(); }
$('info').addEventListener('click', () => { aboutPrior = document.activeElement; aboutSheet.hidden = false; aboutClose.focus(); });
aboutClose.addEventListener('click', closeAbout);
aboutSheet.addEventListener('click', (e) => { if (e.target === aboutSheet) closeAbout(); });
aboutSheet.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeAbout(); return; }
  if (e.key === 'Tab') { const l = [...aboutSheet.querySelectorAll('a,button')], i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus(); }
});
setTheme(localStorage.getItem('led-theme') === 'dark' ? 'dark' : 'light');
show('intro');
requestAnimationFrame(ambient);

document.addEventListener('keydown', (e) => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowDown') return; const b = !nextBtn.hidden ? nextBtn : (!actBtn.hidden ? actBtn : null); if (b) { e.preventDefault(); b.click(); } });
