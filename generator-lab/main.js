import { steps, intro, arrange } from './learning.js';
import { clamp } from './model.js';

const $ = (id) => document.getElementById(id);
const lab = $('lab'), title = $('title'), copy = $('copy'), answers = $('answers'), feedback = $('feedback');
const nextBtn = $('next'), replayBtn = $('replay'), actBtn = $('act'), caption = $('caption');
const canvas = $('scene'), ctx = canvas.getContext('2d');
const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
const DUR = { still: 3000, move: 4500, fast: 5500, loops: 5500, stop: 5000, spin: 5000, energy: 5000, contrast: 5500, bike: 5500 };

const st = { idx: -1, screen: 'intro', misses: 0, prevSlot: -1, ran: false, running: false };
const S = { v: 0, ang: 0, mx: 0.6, mang: 0, loops: 3, bl: 0, br: 0, arm: false, bat: false, id: 'still', left: 'Water wheel', right: 'Generator' };

/* ---------- sound: tiny synthesized cues, start after the first tap ---------- */
let actx = null, muted = localStorage.getItem('gen-mute') === '1';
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
function setMute(m) { muted = m; localStorage.setItem('gen-mute', m ? '1' : '0'); const b = $('mute'); b.setAttribute('aria-pressed', String(m)); b.setAttribute('aria-label', m ? 'Sound is off, tap to turn on' : 'Sound is on, tap to mute'); b.style.opacity = m ? 0.5 : 1; }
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
const BASE = { v: 0, ang: 0, mx: 0.6, mang: 0, loops: 3, bl: 0, br: 0, arm: false, bat: false, id: 'still', left: 'Water wheel', right: 'Generator' };
function setupScene(i) {
  const id = i < 0 ? 'move' : steps[i].id;
  Object.assign(S, BASE, { id });
  if (id === 'loops') S.loops = 2;
  if (id === 'contrast') { S.left = 'Battery'; S.bat = true; S.bl = 0.5; }
  if (id === 'bike') { S.left = 'Stream wheel'; S.right = 'Bike lamp'; }
  if (id === 'spin' || id === 'energy' || id === 'bike' || id === 'contrast') S.mx = 0;
  S.arm = id === 'energy' || id === 'bike';
  draw(0);
}
function frame(id, u) {
  const T = Math.PI * 2;
  if (id === 'still') { S.v = 0; S.mx = 0.6; S.br = 0; }
  else if (id === 'move') { const p = u * T * 2; S.mx = Math.sin(p) * 0.85; S.v = Math.abs(Math.cos(p)); S.br = 0.25 + 0.6 * S.v; }
  else if (id === 'fast') { const p = u < 0.5 ? u * T * 1.1 : T * 0.55 + (u - 0.5) * T * 5; S.mx = Math.sin(p) * 0.85; const k = u < 0.5 ? 0.3 : 1; S.v = k * Math.abs(Math.cos(p)); S.br = k * (0.2 + 0.7 * Math.abs(Math.cos(p))); }
  else if (id === 'loops') { S.loops = u < 0.5 ? 2 : 6; const p = u * T * 3; S.mx = Math.sin(p) * 0.85; const k = u < 0.5 ? 0.35 : 1; S.v = Math.abs(Math.cos(p)); S.br = k * (0.2 + 0.7 * S.v); }
  else if (id === 'stop') { const m = u < 0.5 ? 1 : Math.max(0, 1 - (u - 0.5) * 8); const p = Math.min(u, 0.5) * T * 4; S.mx = Math.sin(p) * 0.85; S.v = m; S.br = m * 0.85; if (u > 0.5) S.mx = Math.sin(0.5 * T * 4) * 0.85 + 0; }
  else if (id === 'spin' || id === 'energy' || id === 'bike') { S.v = 1; S.mang = u * T * 4; S.br = 0.7 + 0.2 * Math.sin(u * T * 8); }
  else if (id === 'contrast') { S.bl = 0.5 * (1 - 0.6 * u); S.v = 1; S.mang = u * T * 4; S.br = 0.8; }
  S.ang += S.v * 0.12;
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
function wheel(cx, cy, R, now) {
  // stream: wavy lines running to the wheel, moving only when v > 0
  ctx.strokeStyle = colors.water; ctx.lineWidth = 3; ctx.lineCap = 'round';
  const off = S.v > 0 ? (now / 40) % 12 : 0;
  for (let k = -1; k <= 1; k++) {
    ctx.setLineDash([8, 6]); ctx.lineDashOffset = -off;
    ctx.beginPath(); ctx.moveTo(cx - R * 1.45, cy + R * 0.4 + k * 9); ctx.lineTo(cx - R * 0.1, cy + R * 0.4 + k * 9); ctx.stroke();
  }
  ctx.setLineDash([]);
  if (S.v === 0) { ctx.strokeStyle = colors.glass; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - R * 1.45, cy + R * 1.1); ctx.lineTo(cx + R * 1.2, cy + R * 1.1); ctx.stroke(); }
  ctx.strokeStyle = colors.ink; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.9, 0, 7); ctx.stroke();
  for (let k = 0; k < 6; k++) {
    const a = S.ang + k * Math.PI / 3, px = cx + Math.cos(a) * R * 0.9, py = cy + Math.sin(a) * R * 0.9;
    ctx.strokeStyle = colors.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
    ctx.fillStyle = colors.water; ctx.beginPath(); ctx.arc(px, py, R * 0.16, 0, 7); ctx.fill();
  }
  ctx.fillStyle = colors.ink; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 7); ctx.fill();
}
function magnetBar(cx, cy, len, th, ang) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
  ctx.fillStyle = colors.plus; ctx.fillRect(-len / 2, -th / 2, len / 2, th);
  ctx.fillStyle = colors.minus; ctx.fillRect(0, -th / 2, len / 2, th);
  text('N', -len / 4, 0, 16, '#fff', 800); text('S', len / 4, 0, 16, '#fff', 800);
  ctx.restore();
}
function gen(cx, cy, w, h, now) {
  const cw = Math.min(w * 0.92, 320), ch = Math.min(h * 0.95, cw * 1.05), x0 = cx - cw / 2, spin = ['spin', 'energy', 'bike', 'contrast'].includes(S.id);
  const n = Math.round(S.loops);
  ctx.strokeStyle = colors.amber; ctx.lineWidth = 5;
  for (let k = 0; k < n; k++) {
    const lx = x0 + cw * 0.12 + (cw * 0.76) * (n === 1 ? 0.5 : k / (n - 1));
    ctx.beginPath(); ctx.ellipse(lx, cy, ch * 0.13, ch * 0.5, 0, 0, 7); ctx.stroke();
  }
  const mlen = cw * 0.62, th = Math.max(22, ch * 0.24);
  if (spin) magnetBar(cx, cy, Math.min(mlen, ch * 0.9), th, S.mang);
  else magnetBar(cx + S.mx * cw * 0.28, cy, mlen, th, 0);
  if (S.arm) { text('arm', x0 + cw + 2 > cx + w / 2 - 20 ? cx + w / 2 - 22 : x0 + cw + 2, cy - ch * 0.62, 13, colors.muted, 700, 'right'); }
}
function battery(cx, cy, w, h) {
  const bw = Math.min(w * 0.5, 90), bh = Math.min(h, bw * 1.5), x0 = cx - bw / 2, y0 = cy - bh / 2;
  ctx.fillStyle = colors.ink; rr(x0 + bw * 0.3, y0 - 6, bw * 0.4, 8, 3); ctx.fill();
  ctx.strokeStyle = colors.ink; ctx.lineWidth = 4; rr(x0, y0, bw, bh, 8); ctx.stroke();
  ctx.fillStyle = colors.water; const fh = (bh - 8) * S.bl * 2; rr(x0 + 4, y0 + bh - 4 - fh, bw - 8, Math.max(2, fh), 4); ctx.fill();
  text('+', cx, y0 + 14, 14, colors.muted, 800);
}
function bench(x, y, w, h, kind, now) {
  const left = kind === 'tank'; // left bench, right bench
  ctx.fillStyle = left ? colors.tankbench : colors.capbench; rr(x, y, w, h, 18); ctx.fill();
  const cx = x + w / 2, compact = h < 200;
  text(left ? S.left : S.right, cx, y + 20, 14);
  const r = compact ? 11 : Math.min(22, w * 0.09), by = y + h - r - (compact ? 10 : 34);
  const top = y + 38, areaH = Math.max(30, by - r * 2 - top), cy = top + areaH / 2;
  if (left && !S.bat) wheel(cx, cy, Math.min(w * 0.36, areaH * 0.45), now);
  else if (left) battery(cx, cy, w, areaH);
  else gen(cx, cy, w, areaH, now);
  // wires and bulb
  if (!left || S.bat) { ctx.strokeStyle = colors.amber; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy + areaH / 2); ctx.lineTo(cx, by - r); ctx.stroke(); bulb(cx, by, r, left ? S.bl : S.br); }
  if (!compact) text(left ? (S.bat ? 'saved push' : 'the water picture') : 'the real thing', cx, y + h - 14, 13, colors.muted, 600);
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
