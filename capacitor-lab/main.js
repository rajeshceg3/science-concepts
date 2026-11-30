import { steps, intro, arrange } from './learning.js';
import { fillAt, flowAt, drainAt, easeOut, clamp } from './model.js';

const $ = (id) => document.getElementById(id);
const lab = $('lab'), title = $('title'), copy = $('copy'), answers = $('answers'), feedback = $('feedback');
const nextBtn = $('next'), replayBtn = $('replay'), actBtn = $('act'), caption = $('caption');
const canvas = $('scene'), ctx = canvas.getContext('2d');
const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
const DUR = { need: 3500, slows: 4000, plates: 3500, crowd: 4500, size: 2200, release: 4200, contrast: 5000, car: 6000 };

const st = { idx: -1, screen: 'intro', misses: 0, prevSlot: -1, ran: false, running: false };
const S = { level: 0, size: 1, flow: 0, out: 0, bat: 1, sw: 0, lamp: 0, bl: 0, br: 0, car: 0, bits: false, id: 'need' };

/* ---------- sound: tiny synthesized cues, start after the first tap ---------- */
let actx = null, muted = localStorage.getItem('cap-mute') !== '0';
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
function setMute(m) { muted = m; localStorage.setItem('cap-mute', m ? '1' : '0'); const b = $('mute'); b.setAttribute('aria-pressed', String(m)); b.setAttribute('aria-label', m ? 'Sound is off, tap to turn on' : 'Sound is on, tap to mute'); b.style.opacity = m ? 0.5 : 1; }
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
$('theme').addEventListener('click', () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('cap-theme', t); } catch (e) {} setTheme(t); });

/* ---------- progress trail ---------- */
const prog = $('progress');
steps.forEach(() => prog.appendChild(document.createElement('i')));
function paintProgress() {
  [...prog.children].forEach((el, k) => {
    el.className = (st.idx > k || (st.idx === k && st.screen === 'result')) ? 'done' : (st.idx === k ? 'now' : '');
  });
  const n = Math.max(0, st.idx + (st.screen === 'result' ? 1 : 0));
  prog.dataset.count = st.idx >= 0 ? (Math.min(st.idx + 1, steps.length) + ' of ' + steps.length) : '';
  prog.setAttribute('aria-label', n ? `Journey progress, ${n} steps finished of ${steps.length}` : 'Journey progress, just starting');
}

/* ---------- scene setup per step ---------- */
function setupScene(i) {
  const id = i < 0 ? 'need' : steps[i].id;
  Object.assign(S, { level: 0, size: 1, flow: 0, out: 0, bat: 1, sw: 0, lamp: 0, bl: 0, br: 0, car: 0, bits: false, id });
  if (['plates', 'crowd', 'size', 'release', 'contrast', 'car'].includes(id)) S.bits = true;
  if (id === 'plates') S.level = 0.25;
  if (id === 'crowd') S.level = 0.6;
  if (id === 'size') S.level = 1;
  if (id === 'release') { S.level = 1; S.bat = 0; }
  if (id === 'contrast') { S.level = 1; S.bat = 0; S.sw = 1; S.bl = 0.55; S.br = 0; }
  draw(0);
}
function frame(id, u) {
  const lvl = fillAt(u);
  if (id === 'need' || id === 'slows' || id === 'plates') { S.level = lvl; S.flow = Math.max(0.05, flowAt(u)); }
  else if (id === 'crowd') { const l = 0.6 + 0.35 * ((1 - Math.exp(-3 * u)) / (1 - Math.exp(-3))); S.level = l; S.flow = clamp((1 - l) * 2.2, 0.08, 1); }
  else if (id === 'size') { S.size = 1 + 0.4 * easeOut(u); S.level = 1; }
  else if (id === 'release') { S.level = drainAt(u, 3.5); S.out = S.level; S.lamp = S.level; S.sw = 1; }
  else if (id === 'contrast') { S.level = 0.12 + 0.88 * drainAt(u, 5); S.out = S.level; S.br = drainAt(u, 5); S.bl = 0.55 - 0.05 * u; }
  else if (id === 'car') {
    if (u < 0.5) { const w = u / 0.5; S.level = fillAt(w); S.flow = Math.max(0.05, flowAt(w)); S.bat = 1; S.sw = 0; S.out = 0; S.car = 0; }
    else { const v = (u - 0.5) / 0.5; S.bat = 0; S.sw = 1; S.flow = 0; S.level = drainAt(v, 3.2); S.out = S.level; S.car = 1 - drainAt(v, 3.2); }
  }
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
  if (!/^[+\u2212NS]$/.test(s)) return;
  ctx.font = `${weight} ${Math.max(13, size)}px ui-rounded, "Trebuchet MS", system-ui, sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
function lampDraw(cx, cy, r, level) {
  if (level > 0.02) { const g = ctx.createRadialGradient(cx, cy, r * 0.3, cx, cy, r * 3); g.addColorStop(0, `rgba(255,214,80,${0.85 * level})`); g.addColorStop(1, 'rgba(255,214,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * 3, 0, 7); ctx.fill(); }
  const bg = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
  if (level > 0.05) { bg.addColorStop(0, '#fffbe0'); bg.addColorStop(1, `rgb(255,${190 + 50 * level | 0},${70 + 80 * level | 0})`); } else { bg.addColorStop(0, '#f2f6fb'); bg.addColorStop(1, '#b9c6d6'); }
  ctx.fillStyle = bg; ctx.strokeStyle = '#6f7f94'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = level > 0.05 ? '#c97a10' : '#8a97a8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - r * 0.4, cy + r * 0.7); ctx.lineTo(cx - r * 0.3, cy); ctx.lineTo(cx - r * 0.1, cy + r * 0.3); ctx.lineTo(cx + r * 0.1, cy - r * 0.1); ctx.lineTo(cx + r * 0.3, cy); ctx.lineTo(cx + r * 0.4, cy + r * 0.7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy, r * 0.78, Math.PI * 1.15, Math.PI * 1.45); ctx.stroke();
  const bw = r * 0.95, bt = cy + r * 0.85, bh = r * 0.8, mg = ctx.createLinearGradient(cx - bw / 2, 0, cx + bw / 2, 0); mg.addColorStop(0, '#8b97a6'); mg.addColorStop(0.4, '#dfe6ee'); mg.addColorStop(1, '#6f7c8c');
  ctx.fillStyle = mg; rr(cx - bw / 2, bt, bw, bh, 3); ctx.fill();
}
function bitDot(x, y, r) { ctx.fillStyle = colors.minus; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(x - r * 0.5, y - 1, r, 2); }
function pathPt(P, t) { const L = []; let tot = 0; for (let k = 0; k < P.length - 1; k++) { const d = Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]); L.push(d); tot += d; } let u = ((t % 1) + 1) % 1 * tot; for (let k = 0; k < L.length; k++) { if (u <= L[k]) return [P[k][0] + (P[k + 1][0] - P[k][0]) * u / L[k], P[k][1] + (P[k + 1][1] - P[k][1]) * u / L[k]]; u -= L[k]; } return P[P.length - 1]; }
function wire(P, lw, col) { const tr = () => { ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let k = 1; k < P.length; k++) ctx.lineTo(P[k][0], P[k][1]); ctx.stroke(); }; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; if (!col) { ctx.save(); ctx.translate(0, 2); ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = lw; tr(); ctx.restore(); } ctx.strokeStyle = col || colors.amber; ctx.lineWidth = lw; tr(); if (!col) { ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = Math.max(1, lw * 0.28); tr(); } }
function circ(x, y, w, h, kind, now) {
  ctx.fillStyle = colors.capbench; rr(x, y, w, h, 18); ctx.fill();
  if (h > w * 1.5) { y += (h - w * 1.5) / 2; h = w * 1.5; }
  const compact = h < 130, sc = compact ? 1 : clamp(Math.min(w, h * 0.78) / 200, 1, 2), isCap = kind === 'cap', hasBar = isCap, hasTrack = S.id === 'car' && !compact;
  const L = x + w * 0.14, R = x + w * 0.86, cx = x + w / 2;
  const yTop = y + h * (compact ? 0.13 : 0.1), yBot = y + h * (hasTrack ? 0.78 : compact ? 0.87 : 0.9);
  const cy = (yTop + yBot) / 2 - (hasBar ? 6 : 0), g = clamp(h * 0.06, 7, 15) * sc, pt = clamp(h * 0.045, 6, 11) * sc;
  const bwTmp = Math.min((yBot - yTop) * (compact ? 0.92 : 0.5), 64 * sc) * 0.55, lrTmp = clamp(h * 0.075, compact ? 12 : 9, 17) * sc, pw = Math.min(w * 0.3, w * 0.2 * (isCap ? S.size : 1), (R - L) / 2 - Math.max(bwTmp / 2, lrTmp) - 10), ax = cx - pw + 9;
  const cyb = (yTop + yBot) / 2, bh = Math.min((yBot - yTop) * (compact ? 0.92 : 0.5), 64 * sc), bw = bh * 0.55;
  const ly = yTop + (yBot - yTop) * 0.36, sy = yTop + (yBot - yTop) * 0.7, lr = clamp(h * 0.075, compact ? 12 : 9, 17) * sc;
  const showBat = true, plugged = kind === 'bat' || S.bat > 0.5, gx = (L + ax) / 2;
  const topPlateTop = cy - g - pt, botPlateBot = cy + g + pt;
  const lw = 5.5 * sc;
  // wires
  if (isCap) {
    wire([[ax, yTop], [R, yTop], [R, ly - lr]], lw); wire([[R, ly + lr], [R, sy - 8]], lw); wire([[R, sy + 8], [R, yBot], [ax, yBot]], lw);
    wire([[ax, yTop], [ax, topPlateTop]], lw); wire([[ax, yBot], [ax, botPlateBot]], lw);
    if (plugged) { wire([[L, cyb - bh / 2], [L, yTop], [ax, yTop]], lw); wire([[L, cyb + bh / 2], [L, yBot], [ax, yBot]], lw); }
    else { wire([[L, cyb - bh / 2], [L, yTop], [gx - 7, yTop]], lw); wire([[gx + 7, yTop], [ax, yTop]], lw); wire([[L, cyb + bh / 2], [L, yBot], [gx - 7, yBot]], lw); wire([[gx + 7, yBot], [ax, yBot]], lw); }
  } else {
    wire([[L, cyb - bh / 2], [L, yTop], [R, yTop], [R, ly - lr]], lw); wire([[R, ly + lr], [R, sy - 8]], lw); wire([[R, sy + 8], [R, yBot], [L, yBot], [L, cyb + bh / 2]], lw);
  }
  if (isCap && S.bat > 0.5 && S.flow > 0.03 && !S.bits) wire([[L, cyb + bh / 2], [L, yBot], [ax, yBot], [ax, botPlateBot]], lw + 3 * S.flow);
  // capacitor plates
  if (isCap) {
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
    for (const py of [topPlateTop, cy + g]) { const gr = ctx.createLinearGradient(0, py, 0, py + pt); gr.addColorStop(0, '#c4d0de'); gr.addColorStop(1, '#6f8097'); ctx.fillStyle = gr; rr(cx - pw, py, pw * 2, pt, pt / 2); ctx.fill(); ctx.strokeStyle = '#46566b'; ctx.lineWidth = 1.5; rr(cx - pw, py, pw * 2, pt, pt / 2); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5; for (const py of [topPlateTop, cy + g]) { ctx.beginPath(); ctx.moveTo(cx - pw + 6, py + 2); ctx.lineTo(cx + pw - 6, py + 2); ctx.stroke(); }
    if (S.bits) { const n = Math.round(S.level * 8), r = clamp(h * 0.03, 5, 6.5) * sc, yy = cy + g - r - 2; for (let k = 0; k < n; k++) { const xx = n === 1 ? cx : cx - pw + 14 + (2 * pw - 28) * k / 7 * (8 / Math.max(n, 8)) * 1; bitDot(n < 2 ? cx : cx - pw + 14 + (2 * pw - 28) * k / (Math.max(n, 8) - 1), yy, r); } }
    if (hasBar) { const bx = ax + 16, bw2 = cx + pw - bx, byy = botPlateBot + (compact ? 10 : 14 * sc), f = clamp(S.level * S.size / 1.4, 0, 1); ctx.fillStyle = colors.line; rr(bx, byy - 5 * sc, bw2, 10 * sc, 5 * sc); ctx.fill(); if (f > 0.01) { const gr = ctx.createLinearGradient(bx, 0, bx + bw2, 0); gr.addColorStop(0, '#f6b84a'); gr.addColorStop(1, colors.amber); ctx.fillStyle = gr; rr(bx, byy - 5 * sc, Math.max(10, bw2 * f), 10 * sc, 5 * sc); ctx.fill(); } }
  }
  // battery
  if (showBat) {
    const bx = L - bw / 2, by0 = cyb - bh / 2;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
    const gr = ctx.createLinearGradient(bx, 0, bx + bw, 0); gr.addColorStop(0, '#2f4d78'); gr.addColorStop(0.45, '#6fa0e0'); gr.addColorStop(1, '#233b5e'); ctx.fillStyle = gr; rr(bx, by0, bw, bh, 7); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#c9d3e0'; rr(L - bw * 0.22, by0 - 4 * sc, bw * 0.44, 5 * sc, 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(bx, cyb - 2, bw, 4); ctx.strokeStyle = '#1c2c45'; ctx.lineWidth = 2.5; rr(bx, by0, bw, bh, 7); ctx.stroke();
    text('+', L - bw / 2 - 12, by0 + 8, 16, colors.ink, 800); text('\u2212', L - bw / 2 - 12, by0 + bh - 8, 16, colors.ink, 800);
  }
  // switch
  { const open = 1 - S.sw; ctx.fillStyle = colors.ink; for (const yy of [sy - 8, sy + 8]) { ctx.beginPath(); ctx.arc(R, yy, 3, 0, 7); ctx.fill(); } wire([[R, sy + 8], [R + 15 * open, sy - 8 + 4 * open]], 4, colors.ink); }
  // lamp or motor
  const lampLevel = kind === 'bat' ? S.bl : (isCap && S.id === 'contrast' ? S.br : S.lamp);
  if (S.id === 'car' && isCap && !compact) {
    ctx.fillStyle = '#9aa8ba'; ctx.strokeStyle = '#5d6a7a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(R, ly, lr, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#eef2f7'; ctx.lineWidth = 3; const a0 = S.car * 24; for (let k = 0; k < 3; k++) { const a = a0 + k * 2.094; ctx.beginPath(); ctx.moveTo(R, ly); ctx.lineTo(R + Math.cos(a) * lr * 0.8, ly + Math.sin(a) * lr * 0.8); ctx.stroke(); }
  } else lampDraw(R, ly, lr, lampLevel);
  // bits on the wire
  if (S.bits) {
    const r = clamp(h * 0.03, 5, 6.5) * sc, hide = (p) => Math.hypot(p[0] - R, p[1] - ly) < lr + r + 3 || (Math.abs(p[0] - R) < 14 && Math.abs(p[1] - sy) < 14);
    if (isCap && S.bat > 0.5 && S.flow > 0.03) { const P = [[L, cyb + bh / 2], [L, yBot], [ax, yBot], [ax, botPlateBot]]; for (let k = 0; k < 6; k++) { const q = pathPt(P, k / 6 + now / 2600 * (0.4 + S.flow)); if (!hide(q)) bitDot(q[0], q[1], r); } }
    if (isCap && S.out > 0.03 && S.sw > 0.5) { const P = [[ax, botPlateBot], [ax, yBot], [R, yBot], [R, yTop], [ax, yTop], [ax, topPlateTop]]; for (let k = 0; k < 8; k++) { const q = pathPt(P, k / 8 + now / 2200 * (0.4 + S.out)); if (!hide(q)) bitDot(q[0], q[1], r); } }
    if (kind === 'bat') { const P = [[L, cyb + bh / 2], [L, yBot], [R, yBot], [R, yTop], [L, yTop], [L, cyb - bh / 2]]; for (let k = 0; k < 9; k++) { const q = pathPt(P, k / 9 + now / 6000); if (!hide(q)) bitDot(q[0], q[1], r); } }
  }
  if (hasTrack) {
    const ty = y + h - 14, tw = w - 28, carx = x + 14 + (tw - 40) * S.car;
    ctx.strokeStyle = colors.glass; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 14, ty + 8); ctx.lineTo(x + w - 14, ty + 8); ctx.stroke();
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
    const gr = ctx.createLinearGradient(0, ty - 12, 0, ty + 4); gr.addColorStop(0, '#ff8a6a'); gr.addColorStop(1, '#c43c20'); ctx.fillStyle = gr; rr(carx, ty - 4, 40, 12, 5); ctx.fill(); rr(carx + 10, ty - 13, 20, 11, 4); ctx.fill(); ctx.restore();
    ctx.fillStyle = colors.ink; ctx.beginPath(); ctx.arc(carx + 10, ty + 8, 5, 0, 7); ctx.arc(carx + 30, ty + 8, 5, 0, 7); ctx.fill();
  }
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
  if (S.id === 'contrast') { const ph = (H - 18) / 2; circ(8, 6, W - 16, ph, 'bat', now); circ(8, 12 + ph, W - 16, ph, 'cap', now); return; }
  circ(10, 10, W - 20, H - 20, 'cap', now);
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
    lab.dataset.fin = '1'; title.textContent = 'You did it. A capacitor saves bits slowly from a battery, then gives them back in one big rush.'; cue.good(); replayBtn.hidden = false; replayBtn.textContent = 'Start again'; replayBtn.dataset.again = '1';
  } else if (screen === 'result') {
    title.textContent = step.res; cue.good();
    const last = st.idx === steps.length - 1;
    lab.dataset.fin = '1'; copy.innerHTML = '';
    // limit lines removed (analogy/contrast framing)
    feedback.textContent = '';
    nextBtn.textContent = last ? 'Charged up!' : 'Next step'; nextBtn.dataset.mode = last ? 'again' : ''; nextBtn.hidden = false; nextBtn.classList.add('pulse');
    replayBtn.hidden = !last; replayBtn.textContent = last ? 'Start again' : 'Show it again'; replayBtn.dataset.again = last ? '1' : '';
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

setTheme(localStorage.getItem('cap-theme') === 'dark' ? 'dark' : 'light');
show('intro');
requestAnimationFrame(ambient);

document.addEventListener('keydown', (e) => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowDown') return; const b = !nextBtn.hidden ? nextBtn : (!actBtn.hidden ? actBtn : null); if (b) { e.preventDefault(); b.click(); } });
