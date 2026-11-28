import { steps, intro, arrange } from './learning.js';
import { fillAt, flowAt, drainAt, easeOut, clamp } from './model.js';

const $ = (id) => document.getElementById(id);
const lab = $('lab'), title = $('title'), copy = $('copy'), answers = $('answers'), feedback = $('feedback');
const nextBtn = $('next'), replayBtn = $('replay'), actBtn = $('act'), caption = $('caption');
const canvas = $('scene'), ctx = canvas.getContext('2d');
const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
const DUR = { need: 3500, slows: 4000, plates: 3500, crowd: 4500, size: 2200, release: 4200, contrast: 5000, car: 6000 };

const st = { idx: -1, screen: 'intro', misses: 0, prevSlot: -1, ran: false, running: false };
const S = { a: 0, b: 0, size: 1, lsize: 1, flow: 0, bl: 0, br: 0, car: 0, crowd: false, bar: false, id: 'need', left: 'Water tank' };

/* ---------- sound: tiny synthesized cues, start after the first tap ---------- */
let actx = null, muted = localStorage.getItem('cap-mute') === '1';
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
function setupScene(i) {
  const id = i < 0 ? 'need' : steps[i].id;
  Object.assign(S, { a: 0, b: 0, size: 1, lsize: 1, flow: 0, bl: 0, br: 0, car: 0, crowd: false, bar: false, id, left: 'Water tank' });
  if (['need', 'slows', 'plates'].includes(id)) S.flow = 1;
  if (id === 'crowd') { S.a = S.b = 0.6; S.crowd = true; S.flow = 0.88; }
  if (id === 'size') { S.a = S.b = 1; S.bar = true; }
  if (id === 'release') { S.a = S.b = 1; }
  if (id === 'contrast') { S.a = S.b = 1; S.lsize = 1.3; S.left = 'Battery tank'; S.bl = 0.5; S.br = 0; }
  draw(0);
}
function frame(id, u) {
  const lvl = fillAt(u);
  if (id === 'need' || id === 'slows' || id === 'plates') { S.a = S.b = lvl; S.flow = Math.max(0.05, flowAt(u)); }
  else if (id === 'crowd') { const l = 0.6 + 0.35 * ((1 - Math.exp(-3 * u)) / (1 - Math.exp(-3))); S.a = S.b = l; S.flow = clamp((1 - l) * 2.2, 0.08, 1); }
  else if (id === 'size') { S.size = 1 + 0.6 * easeOut(u); S.a = S.b = 1; }
  else if (id === 'release') { S.a = S.b = drainAt(u, 3.5); S.bl = S.br = S.a; }
  else if (id === 'contrast') { S.a = 1 - 0.25 * u; S.bl = 0.5 * S.a; S.b = drainAt(u, 5); S.br = S.b; }
  else if (id === 'car') {
    if (u < 0.5) { const w = u / 0.5; S.a = S.b = fillAt(w); S.flow = Math.max(0.05, flowAt(w)); S.bl = S.br = 0; S.car = 0; }
    else { const v = (u - 0.5) / 0.5; S.a = S.b = drainAt(v, 3.2); S.flow = 0; S.bl = S.a; S.car = 1 - drainAt(v, 3.2); }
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
  ctx.font = `${weight} ${Math.max(13, size)}px ui-rounded, "Trebuchet MS", system-ui, sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
function bulb(cx, cy, r, level) {
  if (level > 0.02) {
    const g = ctx.createRadialGradient(cx, cy, r * 0.3, cx, cy, r * 3.2);
    g.addColorStop(0, `rgba(255,214,80,${0.85 * level})`); g.addColorStop(1, 'rgba(255,214,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * 3.2, 0, 7); ctx.fill();
  }
  ctx.fillStyle = level > 0.05 ? `rgba(255,${200 + 50 * level | 0},${90 + 80 * level | 0},1)` : colors.line;
  ctx.strokeStyle = colors.glass; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = colors.glass; ctx.fillRect(cx - r * 0.5, cy + r - 1, r, r * 0.5);
}
function arrow(x, y, len, dir, color) {
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + dir * len); ctx.stroke();
  const tip = y + dir * len;
  ctx.beginPath(); ctx.moveTo(x, tip + dir * 5); ctx.lineTo(x - 5, tip - dir * 2); ctx.lineTo(x + 5, tip - dir * 2); ctx.closePath(); ctx.fill();
}
function bench(x, y, w, h, kind, now) {
  const isTank = kind === 'tank';
  ctx.fillStyle = isTank ? colors.tankbench : colors.capbench; rr(x, y, w, h, 18); ctx.fill();
  const cx = x + w / 2, lvl = isTank ? S.a : S.b, sz = isTank ? S.lsize * (S.id === 'size' ? S.size : 1) : S.size;
  text(isTank ? S.left : 'Capacitor', cx, y + 20, 14);
  // battery and thin hose or wire
  const compact = h < 200, by = y + (compact ? 40 : 46);
  ctx.fillStyle = colors.ink; rr(x + 8, by - 8, 26, 16, 4); ctx.fill(); ctx.fillRect(x + 34, by - 3, 3, 6);
  text('+', x + 21, by, 14, colors.panel, 800);
  const r = compact ? 11 : Math.min(22, w * 0.09), ly = compact ? y + h - r - 8 - (S.bar ? 18 : 0) : y + h - (S.bar ? 56 : 32) - r, vy = compact ? y + 56 : y + h * 0.34, vh = Math.max(20, Math.min(compact ? 400 : h * 0.32, w * 1.0, ly - (compact ? 20 : r + 14) - vy)), vw = Math.min(w * 0.46 * sz, w * 0.8);
  const lw = 3 + S.flow * 4;
  ctx.strokeStyle = isTank ? colors.water : colors.amber; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const px = isTank ? cx : cx - vw / 2 + 4;
  ctx.beginPath(); ctx.moveTo(x + 37, by); ctx.lineTo(px, by); ctx.lineTo(px, vy - 2); ctx.stroke();
  if (S.flow > 0 && (S.id === 'slows' || S.id === 'crowd')) arrow(px + 12 + lw, by + 4, 6 + S.flow * 16, 1, colors.ink);
  const x0 = cx - vw / 2;
  if (isTank) {
    ctx.strokeStyle = colors.glass; ctx.lineWidth = 4;
    const wh = vh * lvl, wy = vy + vh - wh;
    if (lvl > 0.005) {
      ctx.save(); rr(x0, vy, vw, vh, 6); ctx.clip();
      const g = ctx.createLinearGradient(0, wy, 0, vy + vh); g.addColorStop(0, colors.water2); g.addColorStop(1, colors.water);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0, vy + vh);
      for (let k = 0; k <= 20; k++) { const xx = x0 + (vw * k) / 20; ctx.lineTo(xx, wy + Math.sin(now / 420 + k * 0.7) * 1.8); }
      ctx.lineTo(x0 + vw, vy + vh); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    rr(x0, vy, vw, vh, 6); ctx.stroke();
    ctx.strokeStyle = colors.water; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx, vy + vh); ctx.lineTo(cx, compact ? ly : ly - r); if (compact && !S.bar) ctx.lineTo(x + w - 2 * r - 10, ly); ctx.stroke();
  } else {
    const pw = 8, n = Math.round(lvl * 8);
    ctx.fillStyle = colors.ink; ctx.fillRect(x0, vy, pw, vh); ctx.fillRect(x0 + vw - pw, vy, pw, vh);
    const step = vh / 9;
    for (let k = 0; k < n; k++) {
      const yy = vy + vh - step * (k + 1);
      const dr = Math.min(5.5, step * 0.46); ctx.fillStyle = colors.plus; ctx.beginPath(); ctx.arc(x0 + pw + 7, yy, dr, 0, 7); ctx.fill();
      ctx.fillStyle = colors.minus; ctx.beginPath(); ctx.arc(x0 + vw - pw - 7, yy, dr, 0, 7); ctx.fill();
      if (dr > 5) { text('+', x0 + pw + 7, yy + 0.5, 13, '#fff', 800); text('\u2212', x0 + vw - pw - 7, yy, 13, '#fff', 800); }
    }
    if (S.id === 'plates') text('gap', cx, vy + vh / 2, 13, colors.muted, 700);
    if (S.crowd && lvl > 0.01) for (let k = 0; k < 3; k++) arrow(x0 - 9, vy + vh * 0.8 - k * (vh * 0.22), 8 + lvl * 12, -1, colors.plus);
    ctx.strokeStyle = colors.amber; ctx.lineWidth = 4; ctx.beginPath();
    ctx.moveTo(x0 + pw / 2, vy + vh); ctx.lineTo(cx, compact ? ly : ly - r); if (compact && !S.bar) ctx.lineTo(x + w - 2 * r - 10, ly); ctx.moveTo(cx, compact ? ly : ly - r); ctx.lineTo(x0 + vw - pw / 2, vy + vh); ctx.stroke();
  }
  if (S.bar) {
    const bw = compact ? w - 64 : w * 0.7, bx = compact ? x + 52 : cx - bw / 2, byy = compact ? y + h - 14 : y + h - 16;
    if (compact) text('holds', x + 8, byy, 13, colors.muted, 700, 'left'); else text('holds', bx + 18, byy - 18, 13, colors.muted, 700);
    ctx.fillStyle = colors.line; rr(bx, byy - 6, bw, 12, 6); ctx.fill();
    ctx.fillStyle = isTank ? colors.water : colors.amber; rr(bx, byy - 6, Math.max(8, bw * (sz * lvl / 1.6)), 12, 6); ctx.fill();
  }
  
  if (S.id === 'car' && !isTank) {
    const track = w * 0.5, carx = cx - track / 2 + track * S.car;
    ctx.fillStyle = colors.glass; ctx.fillRect(x + 10, ly + 16, w - 20, 3);
    ctx.fillStyle = colors.plus; rr(carx - 16, ly - 6, 32, 14, 5); ctx.fill(); rr(carx - 8, ly - 14, 16, 10, 4); ctx.fill();
    ctx.fillStyle = colors.ink; ctx.beginPath(); ctx.arc(carx - 9, ly + 10, 5, 0, 7); ctx.arc(carx + 9, ly + 10, 5, 0, 7); ctx.fill();
  } else if (!(compact && S.bar)) bulb(compact ? x + w - r - 10 : cx, ly, r, isTank ? S.bl : S.br);
  if (!S.bar && !compact) text(isTank ? S.left.toLowerCase() : 'real thing', cx, y + h - 14, 13, colors.muted, 600);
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
  const pad = 10, gap = 10, bw = (W - pad * 2 - gap) / 2, bh = Math.min(H - pad * 2, bw * 3.1), y = (H - bh) / 2;
  const k = clamp(Math.min(bw / 190, bh / 250), 1, 1.6); ctx.save(); ctx.scale(k, k);
  bench(pad / k, y / k, bw / k, bh / k, 'tank', now); bench((pad + bw + gap) / k, y / k, bw / k, bh / k, 'cap', now); ctx.restore();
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
