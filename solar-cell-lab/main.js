import { steps, intro, arrange } from './learning.js';
import { clamp } from './model.js';

const $ = (id) => document.getElementById(id);
const lab = $('lab'), title = $('title'), copy = $('copy'), answers = $('answers'), feedback = $('feedback');
const nextBtn = $('next'), replayBtn = $('replay'), actBtn = $('act'), caption = $('caption');
const canvas = $('scene'), ctx = canvas.getContext('2d');
const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
const DUR = { light: 3500, slope: 4000, loop: 4500, bright: 5000, night: 5000, size: 5000, tilt: 5000, roof: 5000 };

const st = { idx: -1, screen: 'intro', misses: 0, prevSlot: -1, ran: false, running: false };
const S = { sun: 1, tilt: 0.6, psize: 1, flow: 0, loop: false, kick: 0, ang: 0, id: 'light', roof: false };

/* ---------- sound: tiny synthesized cues, start after the first tap ---------- */
let actx = null, muted = localStorage.getItem('solar-mute') === '1';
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
function setMute(m) { muted = m; localStorage.setItem('solar-mute', m ? '1' : '0'); const b = $('mute'); b.setAttribute('aria-pressed', String(m)); b.setAttribute('aria-label', m ? 'Sound is off, tap to turn on' : 'Sound is on, tap to mute'); b.style.opacity = m ? 0.5 : 1; }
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
const BASE = { sun: 1, tilt: 0.6, psize: 1, flow: 0, loop: false, kick: 0, ang: 0, id: 'light', roof: false };
function eff() { return clamp(S.sun * (S.psize / 1.5) * (1 - 0.45 * S.tilt), 0, 1); }
function setupScene(i) {
  const id = i < 0 ? 'light' : steps[i].id;
  Object.assign(S, BASE, { id });
  if (id === 'light' || id === 'slope') S.sun = 1;
  if (id === 'light') { S.sun = 0.6; }
  if (id === 'loop' || id === 'bright' || id === 'night' || id === 'size' || id === 'tilt' || id === 'roof') S.loop = true;
  if (id === 'roof') S.roof = true;
  draw(0);
}
function frame(id, u) {
  if (id === 'light') { S.sun = clamp(u * 1.5, 0, 1); S.kick = S.sun; S.flow = 0; }
  else if (id === 'slope') { S.sun = 1; S.kick = 1; S.flow = 0.6; }
  else if (id === 'loop') { S.sun = 1; S.flow = u; S.loop = true; }
  else if (id === 'bright') { S.sun = u < 0.5 ? 0.35 : 1; S.flow = S.sun; }
  else if (id === 'night') { S.sun = u < 0.3 ? 1 : Math.max(0, 1 - (u - 0.3) * 3); S.flow = S.sun; }
  else if (id === 'size') { S.psize = u < 0.4 ? 1 : 1 + 0.6 * Math.min(1, (u - 0.4) * 3); S.sun = 1; S.flow = eff(); }
  else if (id === 'tilt') { S.tilt = 0.8 * (1 - clamp(u * 1.4, 0, 1)); S.sun = 1; S.flow = eff() + 0.15; }
  else if (id === 'roof') { S.sun = 1; S.flow = 0.9; S.roof = true; }
  if (id !== 'light' && id !== 'slope') S.flow = clamp(S.flow, 0, 1);
  S.ang += S.flow * 0.3; S.kick = id === 'light' || id === 'slope' ? S.kick : S.sun;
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
function pins(cx, cy, w, h) {
  const n = 5, down = Math.round(eff() * n * (S.id === 'light' || S.id === 'slope' ? 1 : 1)) || (S.sun > 0.5 && S.id === 'light' ? 1 : 0);
  const pw = Math.min(w * 0.12, 22), ph = pw * 2.2, gap = w * 0.16, y0 = cy + h * 0.15;
  for (let k = 0; k < n; k++) {
    const x = cx + (k - (n - 1) / 2) * gap, fallen = k < Math.max(down, S.id === 'light' ? Math.round(S.sun * 3) : 0);
    ctx.save(); ctx.translate(x, y0 + ph); if (fallen) ctx.rotate(1.2); ctx.fillStyle = colors.ink; rr(-pw / 2, -ph, pw, ph, 6); ctx.fill(); ctx.restore();
  }
  const balls = Math.round(Math.max(0.2, S.sun) * 4);
  for (let k = 0; k < balls; k++) dot(cx - w * 0.3 + (k % 2) * pw * 1.6, cy - h * 0.3 + k * pw * 1.2, Math.max(7, pw * 0.4), colors.amber);
}
function solar(cx, cy, w, h, now) {
  const top = cy - h / 2, sx = cx - w * 0.3, sy = top + h * 0.1, R = Math.max(10, w * 0.07);
  const pw = Math.min(w * 0.46 * S.psize, w * 0.76), px = cx + w * 0.06, py = cy - h * 0.05;
  // sun
  if (S.sun > 0.02) { const g = ctx.createRadialGradient(sx, sy, R * 0.4, sx, sy, R * 3); g.addColorStop(0, `rgba(255,214,80,${0.8 * S.sun})`); g.addColorStop(1, 'rgba(255,214,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, R * 3, 0, 7); ctx.fill(); }
  dot(sx, sy, R, S.sun > 0.05 ? '#f5b82e' : colors.line);
  // rays
  if (S.sun > 0.05) { ctx.strokeStyle = '#f5b82e'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.lineDashOffset = -((now / 30) % 14); for (let k = -1; k <= 1; k++) { ctx.globalAlpha = Math.min(1, S.sun + 0.15); ctx.beginPath(); ctx.moveTo(sx + R * 0.8, sy + R * 0.8 + k * 6); ctx.lineTo(px - pw * 0.35 + (k + 1) * pw * 0.35, py - 4 + k * 3); ctx.stroke(); } ctx.globalAlpha = 1; ctx.setLineDash([]); }
  // panel
  ctx.save(); ctx.translate(px, py); ctx.rotate(-S.tilt * 0.5); ctx.fillStyle = '#2a4f9c'; rr(-pw / 2, -11, pw, 22, 5); ctx.fill(); ctx.strokeStyle = colors.glass; ctx.lineWidth = 1.5; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-pw / 2 + pw * k / 4, -11); ctx.lineTo(-pw / 2 + pw * k / 4, 11); ctx.stroke(); } 
  // bits on the panel, rolling one way
  const nb = 5; for (let k = 0; k < nb; k++) { const t = ((k / nb) + (S.flow > 0 || S.kick > 0.3 ? (now / 1800) * (0.3 + S.flow) : 0)) % 1; if (S.kick > 0.05 || S.flow > 0.05) bit(-pw / 2 + 8 + t * (pw - 16), 0, 5.5, -1); }
  ctx.restore();
  if (S.id === 'slope') text('slope', px, py + 30, 13, colors.muted, 700);
  // fan or lamp, and wires that leave the panel ends and go down
  const fy = cy + h * 0.3, fx = cx, fr = Math.min(w * 0.14, h * 0.12);
  const rx = Math.min(px + pw / 2, cx + w * 0.44), lx = Math.max(px - pw / 2, cx - w * 0.44);
  const pathR = [[rx, py + 16], [rx, fy], [fx + fr * 1.3, fy]], pathL = [[lx, py + 16], [lx, fy], [fx - fr * 1.3, fy]];
  if (S.loop) { ctx.strokeStyle = colors.amber; ctx.lineWidth = 3; ctx.lineJoin = 'round'; for (const p of [pathR, pathL]) { ctx.beginPath(); p.forEach((q, k) => (k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); } }
  const along = (p, t) => { const d = [0, 1, 2].slice(0, 2).map((k) => Math.hypot(p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1])); let u = t * (d[0] + d[1]); for (let k = 0; k < 2; k++) { if (u <= d[k]) return [p[k][0] + (p[k + 1][0] - p[k][0]) * u / d[k], p[k][1] + (p[k + 1][1] - p[k][1]) * u / d[k]]; u -= d[k]; } return p[2]; };
  if (S.loop && S.flow > 0.03) for (let k = 0; k < 4; k++) { const t = 0.1 + 0.85 * (((k / 4) + now / 2600) % 1); const q = along(pathR, t), q2 = along(pathL, 1.05 - t); bit(q[0], q[1], 6, -1); bit(q2[0], q2[1], 6, -1); }
  if (S.roof) {
    const hw = fr * 2.4; ctx.strokeStyle = colors.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fx - hw, fy + fr * 1.5); ctx.lineTo(fx - hw, fy - fr * 1.4); ctx.lineTo(fx, fy - fr * 2.3); ctx.lineTo(fx + hw, fy - fr * 1.4); ctx.lineTo(fx + hw, fy + fr * 1.5); ctx.closePath(); ctx.stroke();
    if (S.flow > 0.05) { const g = ctx.createRadialGradient(fx, fy, 2, fx, fy, fr * 2.4); g.addColorStop(0, `rgba(255,214,80,${0.8 * S.flow})`); g.addColorStop(1, 'rgba(255,214,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fx, fy, fr * 2.4, 0, 7); ctx.fill(); }
    dot(fx, fy, fr * 0.7, S.flow > 0.05 ? '#ffe27a' : colors.line); ctx.strokeStyle = colors.glass; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(fx, fy, fr * 0.7, 0, 7); ctx.stroke();
  } else {
    ctx.strokeStyle = colors.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(fx, fy, fr * 1.2, 0, 7); ctx.stroke();
    for (let k = 0; k < 3; k++) { const a = S.ang + k * 2.094; ctx.fillStyle = colors.amber; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.arc(fx, fy, fr * 1.1, a, a + 0.9); ctx.closePath(); ctx.fill(); }
    dot(fx, fy, 4, colors.ink);
  }
}
function bit(x, y, r, sign) { dot(x, y, r, sign < 0 ? colors.minus : colors.plus); text(sign < 0 ? '\u2212' : '+', x, y + 0.5, 13, '#fff', 800); }
function bench(x, y, w, h, kind, now) {
  const left = kind === 'tank'; MAXW = w - 8;
  ctx.fillStyle = left ? colors.tankbench : colors.capbench; rr(x, y, w, h, 18); ctx.fill();
  const cx = x + w / 2, top = y + 36, areaH = h - 58, cy = top + areaH / 2;
  text(left ? 'Ball and pins' : 'Real life', cx, y + 20, 14);
  if (left) pins(cx, cy, w, areaH); else solar(cx, cy, w, areaH, now);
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
