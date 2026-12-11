import { steps, intro, reveal } from './learning.js';
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const $ = (id) => document.getElementById(id);
const lab = $('lab'), title = $('title'), copy = $('copy'), answers = $('answers'), feedback = $('feedback');
const nextBtn = $('next'), replayBtn = $('replay');
const canvas = $('scene'), ctx = canvas.getContext('2d');
const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
const DUR = { key: 4000, wood: 4000, sort: 9000, switch: 4000, coat: 4500, water: 7500, lantern: 4500 };

const st = { idx: -1, screen: 'intro', misses: 0, prevSlot: -1, ran: false, running: false };
const S = { id: 'key', item: null, p: 0, sw: 0, flow: 0, glow: 0, water: 0, coat: false, lantern: false, door: 0, t: 0 };

/* ---------- sound: tiny synthesized cues, start after the first tap ---------- */
let actx = null, muted = localStorage.getItem('cond-mute') === '1';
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
function setMute(m) { muted = m; localStorage.setItem('cond-mute', m ? '1' : '0'); const b = $('mute'); b.setAttribute('aria-pressed', String(m)); b.setAttribute('aria-label', m ? 'Sound is off, tap to turn on' : 'Sound is on, tap to mute'); b.style.opacity = m ? 0.5 : 1; }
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
$('theme').addEventListener('click', () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('cond-theme', t); } catch (e) {} setTheme(t); });

/* ---------- progress trail ---------- */
const prog = $('progress');
steps.forEach(() => prog.appendChild(document.createElement('i')));
function paintProgress() {
  [...prog.children].forEach((el, k) => {
    el.className = (st.idx > k || (st.idx === k && st.screen === 'result')) ? 'done' : (st.idx === k ? 'now' : '');
  });
  const n = Math.max(0, st.idx + (st.screen === 'result' ? 1 : 0));
  prog.setAttribute('aria-label', n ? `Lesson progress, ${n} steps finished of ${steps.length}` : 'Lesson progress, just starting');
}

/* ---------- scene setup per step ---------- */
const BASE = { id: 'key', item: null, p: 0, sw: 0, flow: 0, glow: 0, water: 0, coat: false, lantern: false, door: 0, t: 0 };
function setupScene(i) {
  const id = i < 0 ? 'key' : steps[i].id;
  Object.assign(S, BASE, { id });
  if (id === 'switch') { S.item = 'switch'; S.p = 1; }
  if (id === 'coat') S.coat = true;
  if (id === 'lantern') S.lantern = true;
  draw(0);
}
const SORT = [['coin', true], ['eraser', false], ['clip', true], ['comb', false]];
const WATERS = [1, 2, 3];
function frame(id, u) {
  if (id === 'key') { S.item = 'key'; S.p = clamp(u * 2.5, 0, 1); S.flow = u > 0.45 ? 1 : 0; }
  else if (id === 'wood') { S.item = 'spoon'; S.p = clamp(u * 2.5, 0, 1); S.flow = 0; }
  else if (id === 'sort') { const ph = Math.min(3, Math.floor(u * 4)), lo = u * 4 - ph; S.item = SORT[ph][0]; S.p = clamp(lo * 2.5, 0, 1); S.flow = SORT[ph][1] && lo > 0.4 ? 1 : 0; }
  else if (id === 'switch') { S.item = 'switch'; S.p = 1; S.sw = clamp((u - 0.2) * 2, 0, 1); S.flow = S.sw > 0.9 ? 1 : 0; }
  else if (id === 'coat') { S.coat = true; S.flow = clamp(u * 2, 0, 1); }
  else if (id === 'water') { const ph = Math.min(2, Math.floor(u * 3)), lo = u * 3 - ph; S.item = 'cup'; S.water = WATERS[ph]; S.p = clamp(lo * 2.5, 0, 1); S.flow = ph === 2 && lo > 0.4 ? 1 : 0; }
  else if (id === 'lantern') { S.lantern = true; S.door = clamp((u - 0.15) * 1.7, 0, 1); S.item = 'card'; S.p = S.door; S.flow = 0; }
  S.glow = S.flow;
  S.t += S.flow * 0.02;
}
function runScene() {
  const id = steps[st.idx].id, dur = mq.matches ? 1 : DUR[id], t0 = performance.now();
  st.running = true; cue.go();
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
  ctx.font = `${weight} ${Math.max(14, size)}px ui-rounded, "Trebuchet MS", system-ui, sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y, MAXW);
}
const dot = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
function bit(x, y, r, sign) { if (HIDE && HIDE(x, y)) return; dot(x, y, r + 1, sign < 0 ? colors.minus : colors.plus); text(sign < 0 ? '\u2212' : '+', x, y + 0.5, 14, '#fff', 800); }
const C = { gold: '#d9a62b', copper: '#c46a3c', steel: '#8d98a3', rubber: '#e08a9a', plastic: '#4f8fc0', wood: '#a8764a', card: '#d8c29a' };
function bulbShape(x, y, r, glow) {
  ctx.fillStyle = 'rgba(20,30,60,0.13)'; ctx.beginPath(); ctx.ellipse(x, y + r * 1.25, r * 1.1, r * 0.3, 0, 0, 7); ctx.fill();
  if (glow > 0.03) { const g = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 2.8); g.addColorStop(0, `rgba(255,214,80,${0.85 * glow})`); g.addColorStop(1, 'rgba(255,214,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.8, 0, 7); ctx.fill(); }
  const on = glow > 0.05, g2 = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.1);
  g2.addColorStop(0, on ? '#fff' : '#f4f7fb'); g2.addColorStop(0.4, on ? 'rgba(255,214,80,1)' : '#dbe3ee'); g2.addColorStop(1, on ? 'rgba(255,190,50,0.85)' : '#a9b6c8');
  ctx.fillStyle = g2; ctx.strokeStyle = '#5d6a7a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = on ? '#b86a00' : '#7b8798'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.beginPath();
  ctx.moveTo(x - r * 0.45, y + r * 0.55); ctx.lineTo(x - r * 0.28, y - r * 0.15); ctx.lineTo(x, y + r * 0.3); ctx.lineTo(x + r * 0.28, y - r * 0.15); ctx.lineTo(x + r * 0.45, y + r * 0.55); ctx.stroke();
  ctx.fillStyle = '#98a1ab'; rr(x - r * 0.5, y + r * 0.9, r, r * 0.55, 3); ctx.fill(); ctx.strokeStyle = '#5d6a7a'; ctx.lineWidth = 2; rr(x - r * 0.5, y + r * 0.9, r, r * 0.55, 3); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, r * 0.75, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
}
function stroke(fill, line, lw = 2) { ctx.fillStyle = fill; ctx.strokeStyle = line; ctx.lineWidth = lw; ctx.fill(); ctx.stroke(); }
function itemShape(id, gw) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (id === 'key') { ctx.beginPath(); ctx.arc(-gw * 0.42, 0, gw * 0.17, 0, 7); stroke(C.gold, '#6b4a00'); ctx.fillStyle = colors.panel; ctx.beginPath(); ctx.arc(-gw * 0.42, 0, gw * 0.07, 0, 7); ctx.fill();
    rr(-gw * 0.27, -4, gw * 0.82, 8, 3); stroke(C.gold, '#6b4a00'); rr(gw * 0.34, 3, 7, 12, 2); stroke(C.gold, '#6b4a00'); rr(gw * 0.46, 3, 7, 9, 2); stroke(C.gold, '#6b4a00'); }
  else if (id === 'spoon') { rr(-gw * 0.62, -5, gw * 0.8, 10, 5); stroke(C.wood, '#5c3a1c'); ctx.beginPath(); ctx.ellipse(gw * 0.36, 0, gw * 0.24, gw * 0.16, 0, 0, 7); stroke('#b98657', '#5c3a1c'); ctx.strokeStyle = 'rgba(92,58,28,0.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-gw * 0.5, -1); ctx.lineTo(gw * 0.05, -1); ctx.stroke(); }
  else if (id === 'coin') { ctx.beginPath(); ctx.arc(0, 0, gw * 0.36, 0, 7); stroke(C.copper, '#6b3418', 2.5); ctx.strokeStyle = '#e9a37a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, gw * 0.26, 0, 7); ctx.stroke(); }
  else if (id === 'eraser') { rr(-gw * 0.52, -gw * 0.2, gw * 1.04, gw * 0.4, 7); stroke(C.rubber, '#8a3d4d'); ctx.fillStyle = '#4f7fb8'; ctx.fillRect(-gw * 0.52 + 2, -gw * 0.2 + 2, gw * 0.3, gw * 0.4 - 4); }
  else if (id === 'clip') { ctx.strokeStyle = '#5d6a7a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-gw * 0.5, 7); ctx.lineTo(-gw * 0.5, -9); ctx.arc(-gw * 0.38, -9, gw * 0.12, Math.PI, 0); ctx.lineTo(-gw * 0.26, 11); ctx.arc(-gw * 0.1, 11, gw * 0.16, Math.PI, 0); ctx.lineTo(gw * 0.06, -6); ctx.arc(gw * 0.2, -6, gw * 0.14, Math.PI, 0); ctx.lineTo(gw * 0.34, 7); ctx.stroke(); ctx.strokeStyle = C.steel; ctx.lineWidth = 3.5; ctx.stroke(); }
  else if (id === 'comb') { rr(-gw * 0.52, -gw * 0.16, gw * 1.04, gw * 0.2, 5); stroke(C.plastic, '#26506f'); for (let k = 0; k < 8; k++) { rr(-gw * 0.47 + k * gw * 0.13, gw * 0.04, 5, gw * 0.2, 2); stroke(C.plastic, '#26506f', 1.5); } }
  else if (id === 'card') { rr(-gw * 0.5, -gw * 0.3, gw, gw * 0.6, 3); stroke(C.card, '#7a6338'); ctx.strokeStyle = 'rgba(122,99,56,0.5)'; ctx.lineWidth = 1.5; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(-gw * 0.36, k * gw * 0.14); ctx.lineTo(gw * 0.36, k * gw * 0.14); ctx.stroke(); } }
  else if (id === 'cup') { const wl = S.water, top = -gw * 0.38, bot = gw * 0.34;
    if (wl > 0) { ctx.beginPath(); ctx.moveTo(-gw * 0.34, top + (wl > 1 ? gw * 0.14 : gw * 0.5)); ctx.lineTo(gw * 0.34, top + (wl > 1 ? gw * 0.14 : gw * 0.5)); ctx.lineTo(gw * 0.27, bot); ctx.lineTo(-gw * 0.27, bot); ctx.closePath(); ctx.fillStyle = wl === 3 ? 'rgba(120,200,235,0.85)' : (wl === 2 ? 'rgba(170,215,240,0.6)' : 'rgba(0,0,0,0)'); ctx.fill();
      if (wl === 3) { ctx.fillStyle = '#fff'; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(-gw * 0.2 + (k % 3) * gw * 0.2, -gw * 0.05 + Math.floor(k / 3) * gw * 0.2, 2, 0, 7); ctx.fill(); } } }
    ctx.beginPath(); ctx.moveTo(-gw * 0.38, top); ctx.lineTo(-gw * 0.27, bot); ctx.lineTo(gw * 0.27, bot); ctx.lineTo(gw * 0.38, top); ctx.strokeStyle = '#5d6a7a'; ctx.lineWidth = 3; ctx.stroke(); }
}
let HIDE = null;
function circuit(cx, cy, w, h, now) {
  const x0 = cx - w * 0.42, x1 = cx + w * 0.42, yT = cy - h * 0.36, yB = cy + h * 0.35, gw = w * 0.26, r = Math.max(14, w * 0.1);
  const showItem = S.item && S.p > 0.01, shut = S.lantern && S.door < 0.5;
  { const bm0 = (yT + yB) / 2;
    HIDE = (x, y) => (Math.abs(x - x0) < 26 && Math.abs(y - bm0) < 48) || (y < yT + 4 && Math.abs(x - cx) < r + 12) || (!S.coat && Math.abs(y - yB) < 22 && Math.abs(x - cx) < gw / 2 + 12 && (showItem || !S.flow || true)); }
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const P = [[x0, yB], [x0, yT], [x1, yT], [x1, yB], [x0, yB]];
  const gx0 = cx - gw / 2, gx1 = cx + gw / 2;
  const wire = (pts) => { for (const [c, wd] of [['#a85f14', 6], ['#f0a030', 3.5], ['rgba(255,255,255,0.22)', 1]]) { ctx.strokeStyle = c; ctx.lineWidth = wd; ctx.beginPath(); pts.forEach((q, k) => (k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); } };
  if (S.coat) wire([[x0, yB - 10], [x0, yT], [x1, yT], [x1, yB - 10]]);
  else { wire([[x0, yB], [x0, yT], [x1, yT], [x1, yB], [gx1, yB]]); wire([[gx0, yB], [x0, yB]]); }
  // terminals at the gap
  if (!S.coat) for (const tx of [gx0, gx1]) { ctx.fillStyle = '#98a1ab'; rr(tx - 5, yB - 12, 10, 24, 3); ctx.fill(); ctx.strokeStyle = '#5d6a7a'; ctx.lineWidth = 2; rr(tx - 5, yB - 12, 10, 24, 3); ctx.stroke(); }
  // battery on the left edge
  const bm = (yT + yB) / 2, bhh = Math.min(42, (yB - yT) * 0.36);
  { ctx.fillStyle = 'rgba(20,30,60,0.14)'; rr(x0 - 21 + 3, bm - bhh + 4, 42, bhh * 2, 8); ctx.fill();
    const g = ctx.createLinearGradient(x0 - 21, 0, x0 + 21, 0); g.addColorStop(0, '#2f4d78'); g.addColorStop(0.45, '#6fa0e0'); g.addColorStop(1, '#233b5e');
    ctx.fillStyle = g; rr(x0 - 21, bm - bhh, 42, bhh * 2, 8); ctx.fill(); ctx.strokeStyle = '#1c2c45'; ctx.lineWidth = 2; rr(x0 - 21, bm - bhh, 42, bhh * 2, 8); ctx.stroke();
    ctx.fillStyle = '#d9dee6'; rr(x0 - 10, bm - bhh - 7, 20, 8, 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(x0 - 21, bm - 4, 42, 8); }
  text('+', x0, bm - bhh + 13, 16, '#fff', 800); text('\u2212', x0, bm + bhh - 13, 16, '#fff', 800);
  // bulb on the top edge
  bulbShape(cx, yT - r * 0.2, r, S.glow);
  // item in the gap
  if (S.coat) {
    const cw = x1 - x0 - 24, ch = 40, cyc = yB;
    rr(x0 + 12, cyc - ch / 2, cw, ch, 10); stroke(C.plastic, '#26506f', 2.5);
    ctx.fillStyle = C.copper; ctx.fillRect(x0 + 20, cyc - 9, cw - 16, 18);
    ctx.strokeStyle = '#6b3418'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0 + 20, cyc); ctx.lineTo(x0 + cw + 4, cyc); ctx.stroke();
  } else if (S.item) {
    const slide = 1 - S.p, lift = S.item === 'switch' ? 0 : -slide * h * 0.3;
    ctx.save(); ctx.translate(cx, yB + lift); ctx.globalAlpha = S.item === 'switch' ? 1 : Math.min(1, S.p * 3 + 0.2);
    if (S.item === 'switch') {
      ctx.strokeStyle = '#5d6a7a'; ctx.lineWidth = 3; rr(-gw * 0.55, -14, gw * 1.1, 28, 8); ctx.fillStyle = colors.panel; ctx.fill(); ctx.stroke();
      const ang = lerp(-0.75, 0, S.sw); ctx.save(); ctx.translate(-gw / 2, 0); ctx.rotate(ang); rr(0, -4, gw + 4, 8, 3); stroke('#c9d1da', '#5d6a7a'); ctx.restore();
      for (const tx of [-gw / 2, gw / 2]) { ctx.beginPath(); ctx.arc(tx, 0, 5, 0, 7); stroke('#98a1ab', '#5d6a7a'); }
    } else itemShape(S.item, gw);
    ctx.restore();
  }
  // bits go round the loop; blocked or open they wait at the gap
  const len = [0, 1, 2, 3].map((k) => Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1])), tot = len.reduce((a, b) => a + b, 0);
  const along = (t) => { let u = t * tot; for (let k = 0; k < 4; k++) { if (u <= len[k]) return [P[k][0] + (P[k + 1][0] - P[k][0]) * u / len[k], P[k][1] + (P[k + 1][1] - P[k][1]) * u / len[k]]; u -= len[k]; } return P[4]; };
  const n = 12;
  if (S.flow > 0.03) { const sp = now / 2600 * (0.4 + S.flow); for (let k = 0; k < n; k++) { const q = along(((k / n) + sp) % 1); if (S.coat && q[1] > yB - 12 && q[0] < x1 && q[0] > x0 && Math.abs(q[1] - yB) < 1) { bit(q[0], yB - 10 + 10, 8, -1); continue; } bit(q[0], q[1], 8, -1); } }
  else { const tStop = (len[0] + len[1] + len[2] + (x1 - gx1)) / tot; for (let k = 0; k < 6; k++) { const q = along(Math.max(0, tStop - 0.035 * k - 0.02)); bit(q[0], q[1], 8, -1); } }
}
const lerp = (a, b, t) => a + (b - a) * t;
function bench(x, y, w, h, now) {
  MAXW = w - 8;
  ctx.fillStyle = colors.capbench; rr(x, y, w, h, 18); ctx.fill();
  const bg = ctx.createLinearGradient(0, y, 0, y + h); bg.addColorStop(0, 'rgba(255,255,255,0.12)'); bg.addColorStop(0.5, 'rgba(255,255,255,0)'); bg.addColorStop(1, 'rgba(0,0,0,0.05)'); ctx.fillStyle = bg; rr(x, y, w, h, 18); ctx.fill();
  const cx = x + w / 2, top = y + 14, areaH = h - 28, cy = top + areaH / 2;
  circuit(cx, cy, w, areaH, now);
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
  if (H > W * 1.1 && W < 700) { const pw = W - 20; MAXW = pw - 8; bench(10, 10, pw, H - 20, now); return; }
  const pad = 10, ww = W - pad * 2, bh = Math.min(H - pad * 2, ww * 3.6), y = (H - bh) / 2;
  const k = clamp(Math.min(ww / 300, bh / 230), 1, 2.4); ctx.save(); ctx.scale(k, k);
  bench(pad / k, y / k, ww / k, bh / k, now); ctx.restore();
}
new ResizeObserver(() => draw(performance.now())).observe(canvas);
function ambient(now) { if (!mq.matches && !st.running && canvas.offsetParent) draw(now); requestAnimationFrame(ambient); }

/* ---------- screens ---------- */
function show(screen) {
  st.screen = screen; lab.dataset.screen = screen; lab.dataset.fin = '';
  const step = steps[st.idx];
  answers.replaceChildren(); lab.dataset.q = ''; feedback.textContent = ''; feedback.className = ''; copy.textContent = '';
  nextBtn.style.visibility = ''; nextBtn.hidden = true; replayBtn.hidden = true; nextBtn.classList.remove('pulse'); nextBtn.classList.remove('quiet');
  if (screen === 'intro') {
    title.textContent = intro.title; copy.textContent = intro.copy; nextBtn.textContent = intro.start; nextBtn.hidden = false; nextBtn.classList.add('pulse');
    setupScene(-1);
  } else if (screen === 'ask') {
    title.textContent = step.say; st.misses = 0; st.solved = false; setupScene(st.idx); lab.dataset.fin = '1';
    nextBtn.textContent = step.act; nextBtn.dataset.mode = 'play'; nextBtn.hidden = false; nextBtn.classList.add('pulse');
  } else if (screen === 'done') {
    lab.dataset.fin = '1'; title.textContent = reveal; cue.good(); replayBtn.hidden = false; replayBtn.textContent = 'Start again';
  } else if (screen === 'result') {
    const last = st.idx === steps.length - 1;
    lab.dataset.fin = '1'; copy.innerHTML = '';
    const q = step.q;
    if (q && !st.solved) {
      title.textContent = q.title;
      const ord = [0, 1, 2].map((n) => (n + st.idx) % 3);
      for (const i of ord) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = q.choices[i];
        b.addEventListener('click', () => {
          cue.tap();
          if (i === 0) { st.solved = true; show('result'); }
          else { st.misses++; b.classList.add('miss'); const nx = [...answers.children].find((x) => !x.classList.contains('miss')); if (nx) nx.focus({ preventScroll: true }); feedback.textContent = q.why[i]; feedback.className = 'wrong'; cue.nope(); }
        });
        answers.appendChild(b);
      }
      lab.dataset.q = '1';
    } else {
      title.textContent = step.res; cue.good();
      nextBtn.textContent = last ? 'All sorted!' : 'Next step'; nextBtn.dataset.mode = last ? 'again' : ''; nextBtn.hidden = false; nextBtn.classList.add('pulse');
      replayBtn.hidden = !last; replayBtn.textContent = 'Start again';
    }
  }
  paintProgress(); title.classList.remove('pop'); void title.offsetWidth; title.classList.add('pop');
  title.focus({ preventScroll: true });
}
async function play() { if (st.running) return; nextBtn.style.visibility = 'hidden'; await runScene(); nextBtn.style.visibility = ''; show('result'); }
nextBtn.addEventListener('click', () => {
  cue.tap();
  if (st.screen === 'intro') { st.idx = 0; show('ask'); }
  else if (st.screen === 'ask' && nextBtn.dataset.mode === 'play') { nextBtn.dataset.mode = ''; play(); }
  else if (st.screen === 'result' && nextBtn.dataset.mode === 'again') { nextBtn.dataset.mode = ''; show('done'); }
  else if (st.screen === 'result') { st.idx++; show('ask'); }
});
replayBtn.addEventListener('click', () => { cue.tap(); nextBtn.dataset.mode = ''; st.idx = -1; st.prevSlot = -1; show('intro'); });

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
setTheme(localStorage.getItem('cond-theme') === 'dark' ? 'dark' : 'light');
show('intro');
/* r15: one coach height for every ask, question and result state, so the bench never changes size mid-step */
const phoneQ = window.matchMedia('(max-width: 899px) and (min-height: 501px)');
function reserveGuide() {
  lab.style.removeProperty('--guide-h');
  if (!phoneQ.matches) return;
  const guide = $('guide');
  const keep = {
    screen: lab.dataset.screen, fin: lab.dataset.fin, q: lab.dataset.q, title: title.textContent, copy: copy.textContent,
    answers: [...answers.childNodes], fb: feedback.textContent, fbCls: feedback.className,
    nt: nextBtn.textContent, nh: nextBtn.hidden, rt: replayBtn.textContent, rh: replayBtn.hidden,
  };
  let mx = 0;
  const meas = (o) => {
    lab.dataset.screen = o.screen; lab.dataset.fin = '1'; lab.dataset.q = o.q ? '1' : '';
    title.textContent = o.title; copy.textContent = '';
    answers.replaceChildren(...(o.choices || []).map((c) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = c; return b; }));
    feedback.textContent = o.fb || '';
    nextBtn.textContent = o.next || ''; nextBtn.hidden = !o.next;
    replayBtn.textContent = o.replay || ''; replayBtn.hidden = !o.replay;
    mx = Math.max(mx, guide.getBoundingClientRect().height);
  };
  steps.forEach((step, i) => {
    const last = i === steps.length - 1;
    meas({ screen: 'ask', title: step.say, next: step.act });
    if (step.q) {
      meas({ screen: 'result', q: true, title: step.q.title, choices: step.q.choices });
      for (let j = 1; j < step.q.choices.length; j++) meas({ screen: 'result', q: true, title: step.q.title, choices: step.q.choices, fb: step.q.why[j] });
    }
    meas({ screen: 'result', title: step.res, next: last ? 'All sorted!' : 'Next step', replay: last ? 'Start again' : '' });
  });
  meas({ screen: 'done', title: reveal, replay: 'Start again' });
  lab.dataset.screen = keep.screen; lab.dataset.fin = keep.fin; lab.dataset.q = keep.q;
  title.textContent = keep.title; copy.textContent = keep.copy; answers.replaceChildren(...keep.answers);
  feedback.textContent = keep.fb; feedback.className = keep.fbCls;
  nextBtn.textContent = keep.nt; nextBtn.hidden = keep.nh; replayBtn.textContent = keep.rt; replayBtn.hidden = keep.rh;
  lab.style.setProperty('--guide-h', Math.ceil(mx) + 'px');
}
let guideTimer = 0;
window.addEventListener('resize', () => { clearTimeout(guideTimer); guideTimer = setTimeout(reserveGuide, 120); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(reserveGuide);
reserveGuide();
requestAnimationFrame(ambient);

document.addEventListener('keydown', (e) => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowDown') return; const b = !nextBtn.hidden ? nextBtn : null; if (b) { e.preventDefault(); b.click(); } });
