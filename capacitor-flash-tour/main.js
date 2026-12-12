import { steps, intro, arrange } from './learning.js';
import { fillAt, flowAt, drainAt, easeOut, clamp } from './model.js';

const $ = (id) => document.getElementById(id);
const lab = $('lab'), title = $('title'), copy = $('copy'), answers = $('answers'), feedback = $('feedback');
const nextBtn = $('next'), replayBtn = $('replay'), backBtn = $('back'), actBtn = $('act'), caption = $('caption');
const canvas = $('scene'), ctx = canvas.getContext('2d');
const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
const DUR = { need: 3500, slows: 4000, plates: 3500, crowd: 4500, size: 2200, release: 4200, contrast: 5000, car: 6000 };

const st = { idx: -1, screen: 'intro', misses: 0, prevSlot: -1, ran: false, running: false };
const S = { a: 0, b: 0, size: 1, lsize: 1, flow: 0, bl: 0, br: 0, car: 0, crowd: false, bar: false, id: 'need', left: 'Water tank' };

/* ---------- sound: tiny synthesized cues, start after the first tap ---------- */
let actx = null, muted = (() => { try { return localStorage.getItem('cm-mute') === '1'; } catch (e) { return false; } })();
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
function setMute(m) { muted = m; try { localStorage.setItem('cm-mute', m ? '1' : '0'); } catch (e) { /* optional */ } const b = $('mute'); b.setAttribute('aria-pressed', String(m)); b.setAttribute('aria-label', m ? 'Sound is off, tap to turn on' : 'Sound is on, tap to mute'); b.style.opacity = m ? 0.5 : 1; }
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
$('theme').addEventListener('click', () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('cm-theme', t); } catch (e) {} setTheme(t); });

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
  flyTo(i < 0 ? OVERVIEW : STOPS[id]); draw(performance.now());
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
let curSc = 1;
function text(s, x, y, size = 14, color = colors.ink, weight = 700, align = 'center') {
  ctx.font = `${weight} ${Math.min(26, Math.max(13, size, 13 / curSc))}px ui-rounded, "Trebuchet MS", system-ui, sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
/* ---------- one continuous hero world, a camera flies through it ---------- */
const WW = 1000, WH = 600;
// each stop is the world rectangle that must be fully visible: [centre x, centre y, width, height]
const STOPS = {
  need: [540, 310, 420, 520], slows: [540, 300, 420, 480], plates: [550, 360, 380, 340], crowd: [550, 360, 380, 340],
  size: [550, 350, 400, 380], release: [550, 360, 380, 340], contrast: [620, 330, 540, 520], car: [700, 395, 520, 490]
};
const OVERVIEW = [560, 330, 400, 560];
const cam = { fx: 560, fy: 330, fs: null, tx: 560, ty: 330, trect: OVERVIEW, t0: 0, dur: 1, cur: [560, 330, 1] };
const EASE = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const scaleFor = (r) => (box ? Math.min(box.W / (box.W < box.H * 0.8 ? Math.max(r[2], 430) : r[2]), (box.H - 44) / r[3]) : 1);
function flyTo(r, ms) {
  if (cam.trect === r && !ms) return;
  const now = performance.now();
  cam.fx = cam.cur[0]; cam.fy = cam.cur[1]; cam.fs = cam.fs == null ? null : cam.cur[2];
  cam.trect = r; cam.t0 = now;
  const d = Math.hypot(r[0] - cam.fx, r[1] - cam.fy) / 600 + Math.abs(Math.log(scaleFor(r) / (cam.fs || scaleFor(r)))) / 2;
  cam.dur = mq.matches ? 1 : (ms || clamp(650 + d * 500, 650, 1450));
}
function camNow(now) {
  const r = cam.trect, ts = scaleFor(r);
  if (cam.fs == null) cam.fs = ts;
  const u = clamp((now - cam.t0) / cam.dur, 0, 1), e = EASE(u);
  const dist = Math.hypot(r[0] - cam.fx, r[1] - cam.fy) / 500;
  const arc = Math.sin(Math.PI * u) * Math.min(0.5, dist * 0.45); // zoom-out arc on long hops
  cam.cur = [cam.fx + (r[0] - cam.fx) * e, cam.fy + (r[1] - cam.fy) * e, Math.exp(Math.log(cam.fs) + (Math.log(ts) - Math.log(cam.fs)) * e - arc)];
  return cam.cur;
}
let box = null;
const plateGeo = () => { const H = 180 * S.size, cy = 340; return { H, y0: cy - H / 2, y1: cy + H / 2, xl: 470, xr: 634, t: 16 }; };
const grain = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const d = g.createImageData(64, 64); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 14; } g.putImageData(d, 0, 0); return c; })();
function wire(pts, w, color, now, flow, rev) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = w + 3; ctx.beginPath(); pts.forEach((p, k) => (k ? ctx.lineTo(p[0] + 2, p[1] + 3) : ctx.moveTo(p[0] + 2, p[1] + 3))); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); pts.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = Math.max(1, w * 0.25); ctx.beginPath(); pts.forEach((p, k) => (k ? ctx.lineTo(p[0] - w * 0.2, p[1] - w * 0.2) : ctx.moveTo(p[0] - w * 0.2, p[1] - w * 0.2))); ctx.stroke();
  if (flow > 0.02) { // moving bits show the current
    let tot = 0; const seg = []; for (let k = 1; k < pts.length; k++) { const l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); seg.push(l); tot += l; }
    const n = Math.max(2, Math.round(tot / 46));
    for (let k = 0; k < n; k++) {
      let u = (((k / n) + (mq.matches ? 0 : now / 2600 * (0.3 + flow))) % 1); if (rev) u = 1 - u; let d = u * tot, j = 0; while (j < seg.length - 1 && d > seg[j]) { d -= seg[j]; j++; }
      const a = pts[j], b = pts[j + 1], x = a[0] + (b[0] - a[0]) * d / seg[j], y = a[1] + (b[1] - a[1]) * d / seg[j];
      ctx.fillStyle = colors.minus; ctx.beginPath(); ctx.arc(x, y, 3 + flow * 2.5, 0, 7); ctx.fill();
    }
  }
}
function lamp(x, y, r, level, now) {
  if (level > 0.02) { const g = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 3.4); g.addColorStop(0, `rgba(255,214,80,${0.9 * level})`); g.addColorStop(1, 'rgba(255,214,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 3.4, 0, 7); ctx.fill(); }
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.beginPath(); ctx.ellipse(x + 4, y + r + 26, r * 1.1, 6, 0, 0, 7); ctx.fill();
  ctx.fillStyle = colors.glass; rr(x - r * 0.5, y + r * 0.7, r, r * 0.9, 4); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; for (let k = 0; k < 3; k++) ctx.fillRect(x - r * 0.5, y + r * 0.95 + k * 7, r, 1.5);
  const g2 = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  if (level > 0.05) { g2.addColorStop(0, `rgba(255,250,215,1)`); g2.addColorStop(1, `rgba(255,${190 + 50 * level | 0},${70 + 80 * level | 0},1)`); } else { g2.addColorStop(0, colors.panel); g2.addColorStop(1, colors.line); }
  ctx.fillStyle = g2; ctx.strokeStyle = colors.glass; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = level > 0.05 ? '#fff' : colors.glass; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - r * 0.35, y + r * 0.6); ctx.lineTo(x - r * 0.15, y - r * 0.1); ctx.lineTo(x + r * 0.15, y + r * 0.1); ctx.lineTo(x + r * 0.35, y + r * 0.6); ctx.stroke();
}
function plate(x, y0, y1, t, z, now) {
  const dx = 34, dy = -22;
  ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.beginPath(); ctx.moveTo(x + 8, y1 + 4); ctx.lineTo(x + t + dx + 14, y1 + dy + 12); ctx.lineTo(x + t + dx + 14, y1 + dy + 22); ctx.lineTo(x + 8, y1 + 14); ctx.fill();
  const side = ctx.createLinearGradient(x + t, 0, x + t + dx, 0); side.addColorStop(0, '#c9d6e3'); side.addColorStop(1, '#8696a8');
  ctx.fillStyle = side; ctx.beginPath(); ctx.moveTo(x + t, y0); ctx.lineTo(x + t + dx, y0 + dy); ctx.lineTo(x + t + dx, y1 + dy); ctx.lineTo(x + t, y1); ctx.fill();
  ctx.fillStyle = '#f3f8fd'; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x + dx, y0 + dy); ctx.lineTo(x + t + dx, y0 + dy); ctx.lineTo(x + t, y0); ctx.fill();
  const g = ctx.createLinearGradient(x, 0, x + t, 0); g.addColorStop(0, '#9aa9b8'); g.addColorStop(0.45, '#eef4fa'); g.addColorStop(1, '#7c8c9c');
  ctx.fillStyle = g; rr(x, y0, t, y1 - y0, 3); ctx.fill();
  ctx.save(); rr(x, y0, t, y1 - y0, 3); ctx.clip(); ctx.strokeStyle = 'rgba(23,50,74,0.28)'; ctx.lineWidth = 1; for (let k = -(y1 - y0); k < t + 4; k += 7) { ctx.beginPath(); ctx.moveTo(x + k, y1); ctx.lineTo(x + k + (y1 - y0), y0); ctx.stroke(); } ctx.restore();
  ctx.strokeStyle = 'rgba(23,50,74,0.6)'; ctx.lineWidth = 1.5; rr(x, y0, t, y1 - y0, 3); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 1.5, y0 + 4); ctx.lineTo(x + 1.5, y1 - 4); ctx.stroke();
  if (z > 1.8) { ctx.fillStyle = 'rgba(23,50,74,0.55)'; for (let k = 1; k < 6; k++) { ctx.beginPath(); ctx.arc(x + t + dx * 0.5, y0 + (y1 - y0) * k / 6 + dy * 0.5, 2, 0, 7); ctx.fill(); } }
}
function drawWorld(now, z) {
  const P = plateGeo(), cx = (P.xl + P.xr + P.t) / 2, wireW = 3.5 + S.flow * 3;
  // bench
  ctx.fillStyle = ctx.createPattern(grain, 'repeat'); ctx.globalAlpha = 0.7; ctx.fillRect(-1500, -1500, 4000, 4000); ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(cam.cur[0] * 0.25, cam.cur[1] * 0.25);
  ctx.strokeStyle = colors.line; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.5; for (let gy = -600; gy <= 1200; gy += 70) { ctx.beginPath(); ctx.moveTo(-600, gy); ctx.lineTo(1600, gy); ctx.stroke(); } ctx.globalAlpha = 1;
  { const P0 = plateGeo(), gc = (P0.xl + P0.xr) / 2 + 8, gl = ctx.createRadialGradient(gc, 340, 20, gc, 340, 260); gl.addColorStop(0, `rgba(255,190,90,${0.35 * S.a})`); gl.addColorStop(1, 'rgba(255,190,90,0)'); ctx.fillStyle = gl; ctx.fillRect(gc - 300, 40, 600, 600); }
  { const lb = ctx.createLinearGradient(300, -100, 700, 500); lb.addColorStop(0, 'rgba(255,255,255,0.16)'); lb.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = lb; ctx.beginPath(); ctx.moveTo(250, -150); ctx.lineTo(420, -150); ctx.lineTo(900, 700); ctx.lineTo(600, 700); ctx.fill(); }
  // far layer: drafting dots that drift slowly
  ctx.fillStyle = colors.line; for (let gx = -600; gx <= 1600; gx += 50) for (let gy = -600; gy <= 1200; gy += 50) { ctx.fillRect(gx, gy, 2, 2); }
  ctx.restore();
  // gauge: the water-tank twin of the plates
  const gx = 370, gy0 = P.y0 - 6, gy1 = P.y1 + 6, gh = gy1 - gy0, lvl = S.a;
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; rr(gx, gy0, 26, gh, 10); ctx.fill();
  if (lvl > 0.005) { ctx.save(); rr(gx, gy0, 26, gh, 10); ctx.clip(); const wy = gy1 - gh * lvl; const gg = ctx.createLinearGradient(0, wy, 0, gy1); gg.addColorStop(0, colors.water2); gg.addColorStop(1, colors.water); ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(gx, gy1); for (let k = 0; k <= 8; k++) ctx.lineTo(gx + 26 * k / 8, wy + Math.sin(now / 420 + k) * 1.5); ctx.lineTo(gx + 26, gy1); ctx.fill(); ctx.restore(); }
  ctx.strokeStyle = colors.glass; ctx.lineWidth = 3; rr(gx, gy0, 26, gh, 10); ctx.stroke();
  if (z > 1.6) { ctx.fillStyle = colors.glass; for (let k = 1; k < 10; k++) ctx.fillRect(gx + 26, gy0 + gh * k / 10, 7, 1.5); }
  if (S.id !== 'contrast') text('tank', gx + 13, gy1 + 22, 14, colors.muted, 700);
  // battery (fades out cleanly when the framing crops it)
  const viewTop = cam.cur[1] - (box.H - 44) / 2 / curSc, bAlpha = clamp(1 - (viewTop - 60) / 30, 0, 1);
  ctx.save(); ctx.globalAlpha = bAlpha;
  const bx = 480, by = 80, bw = 160, bh = 56;
  ctx.fillStyle = 'rgba(0,0,0,0.15)'; rr(bx + 4, by + 7, bw, bh, 12); ctx.fill();
  const bgr = ctx.createLinearGradient(0, by, 0, by + bh); bgr.addColorStop(0, '#2b4b69'); bgr.addColorStop(0.5, '#17324a'); bgr.addColorStop(1, '#0e2133');
  ctx.fillStyle = bgr; rr(bx, by, bw, bh, 12); ctx.fill();
  ctx.fillStyle = colors.amber; rr(bx + 10, by + 8, 60, bh - 16, 8); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(bx + 4, by + 5, bw - 8, 5);
  text('+', bx + 14 - 0, by + bh / 2 + 1, 18, '#fff', 800, 'left'); text('\u2212', bx + bw - 18, by + bh / 2 + 1, 20, '#fff', 800);
  text('battery', bx + bw / 2 + 14, by - 14, 14, colors.muted, 700);
  ctx.restore();
  // wires: thin hose-like wires from battery to plates
  const col = '#c9731a';
  const lx = P.xl + P.t / 2, rx = P.xr + P.t / 2;
  wire([[bx + 4, by + bh / 2], [lx, by + bh / 2], [lx, P.y0]], wireW, col, now, S.flow, false);
  wire([[bx + bw - 4, by + bh / 2], [rx, by + bh / 2], [rx, P.y0]], wireW, col, now, S.flow, true);
  // lamp loop with a tap under the plates
  const ly = 515, lampLevel = S.br, lampX = cx;
  const open = lampLevel < 0.02;
  wire([[lx, P.y1], [lx, ly], [lampX - 60, ly]], 4, col, now, lampLevel, false);
  wire([[lampX + 60, ly], [rx, ly], [rx, P.y1]], 4, col, now, lampLevel, true);
  ctx.strokeStyle = colors.ink; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(lampX - 60, ly); ctx.lineTo(lampX - 34, ly - (lampLevel > 0.02 ? 0 : 16)); ctx.stroke();
  lamp(lampX + 8, ly - 4, 20, lampLevel, now);
  text('tap', lampX - 62, ly + 22, 13, colors.muted, 700);
  // plates and dielectric gap
  plate(P.xl, P.y0, P.y1, P.t, z, now); plate(P.xr, P.y0, P.y1, P.t, z, now);
  const gapL = P.xl + P.t, gapR = P.xr;
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(gapL, P.y0, gapR - gapL, P.y1 - P.y0);
  const n = Math.round(S.a * 8), step = (P.y1 - P.y0) / 9;
  if (n > 2 && z > 1.2) { ctx.strokeStyle = 'rgba(214,64,47,0.28)'; ctx.setLineDash([6, 8]); ctx.lineWidth = 1.5; for (let k = 0; k < n; k++) { const yy = P.y1 - step * (k + 1); ctx.beginPath(); ctx.moveTo(gapL + 12, yy); ctx.lineTo(gapR - 12, yy); ctx.stroke(); } ctx.setLineDash([]); }
  for (let k = 0; k < n; k++) {
    const yy = P.y1 - step * (k + 1), dr = Math.min(8, step * 0.42);
    ctx.fillStyle = colors.plus; ctx.beginPath(); ctx.arc(gapL + dr + 3, yy, dr, 0, 7); ctx.fill();
    ctx.fillStyle = colors.minus; ctx.beginPath(); ctx.arc(gapR - dr - 3, yy, dr, 0, 7); ctx.fill();
    if (dr > 6) { text('+', gapL + dr + 3, yy + 0.5, 13, '#fff', 800); text('\u2212', gapR - dr - 3, yy, 13, '#fff', 800); }
  }
  if (S.id === 'plates' || S.id === 'need') text('gap', cx, P.y0 + (P.y1 - P.y0) / 2, 15, colors.muted, 700);
  if (S.crowd && S.a > 0.01) for (let k = 0; k < 3; k++) { const yy = P.y0 + (P.y1 - P.y0) * (0.25 + 0.22 * k), a = 10 + S.a * 14; ctx.strokeStyle = colors.plus; ctx.fillStyle = colors.plus; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(P.xl - 6, yy); ctx.lineTo(P.xl - 6 - a, yy); ctx.stroke(); ctx.beginPath(); ctx.moveTo(P.xl - 10 - a, yy); ctx.lineTo(P.xl - 2 - a, yy - 5); ctx.lineTo(P.xl - 2 - a, yy + 5); ctx.fill(); }
  if (S.flow > 0 && (S.id === 'slows')) { const a = 8 + S.flow * 26; ctx.strokeStyle = colors.ink; ctx.fillStyle = colors.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(lx + 16, by + bh / 2 + 4); ctx.lineTo(lx + 16, by + bh / 2 + 4 + a); ctx.stroke(); ctx.beginPath(); ctx.moveTo(lx + 16, by + bh / 2 + 10 + a); ctx.lineTo(lx + 10, by + bh / 2 + a); ctx.lineTo(lx + 22, by + bh / 2 + a); ctx.fill(); }
  // second lamp wired to the battery alone (step contrast), and the toy car (step car)
  const show2 = S.id === 'contrast', showCar = S.id === 'car';
  if (show2) { wire([[bx + bw - 4, by + bh / 2 - 8], [800, by + bh / 2 - 8], [800, 130]], 3.5, col, now, S.bl * 1.5, false); lamp(800, 160, 18, S.bl, now); text('battery light', 800, 232, 14, colors.muted, 700); text('capacitor light', lampX + 8, ly - 52, 14, colors.muted, 700); }
  if (showCar) {
    const tx0 = 700, tx1 = 940, ty = 560; ctx.fillStyle = colors.glass; ctx.fillRect(tx0, ty + 14, tx1 - tx0, 4);
    const carx = tx0 + 30 + (tx1 - tx0 - 80) * S.car;
    ctx.save(); ctx.translate(carx, ty + 12); ctx.scale(1.7, 1.7); ctx.translate(-carx, -(ty + 12));
    ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.ellipse(carx + 4, ty + 20, 28, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = colors.plus; rr(carx - 26, ty - 12, 52, 22, 8); ctx.fill(); ctx.fillStyle = '#ffd5cf'; rr(carx - 12, ty - 24, 26, 14, 5); ctx.fill();
    ctx.fillStyle = colors.ink; ctx.beginPath(); ctx.arc(carx - 14, ty + 12, 7, 0, 7); ctx.arc(carx + 14, ty + 12, 7, 0, 7); ctx.fill();
    ctx.restore();
    text('toy car', (tx0 + tx1) / 2, ty - 56, 14, colors.muted, 700);
  }
}
function paintPath(W, H) {
  const px0 = 36, px1 = W - 36, py = H - 18;
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; rr(px0 - 16, py - 13, px1 - px0 + 32, 26, 13); ctx.fill();
  ctx.strokeStyle = colors.glass; ctx.lineWidth = 3; ctx.setLineDash([4, 7]); ctx.beginPath(); ctx.moveTo(px0, py); ctx.lineTo(px1, py); ctx.stroke(); ctx.setLineDash([]);
  steps.forEach((s, k) => {
    const x = px0 + (px1 - px0) * k / (steps.length - 1), done = st.idx > k || (st.idx === k && st.screen === 'result') || st.tourDone, cur = st.idx === k && !done;
    ctx.fillStyle = done ? colors.amber : (cur ? colors.panel : colors.line); ctx.strokeStyle = cur ? colors.amber : colors.glass; ctx.lineWidth = cur ? 4 : 2;
    ctx.beginPath(); ctx.arc(x, py, cur ? 8 : 6, 0, 7); ctx.fill(); ctx.stroke();
  });
}
function size() {
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = canvas.clientWidth, H = canvas.clientHeight;
  if (!W || !H) return false;
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); box = { W, H, dpr }; return true;
}
function draw(now) {
  if (!size()) return;
  const { W, H } = box; ctx.clearRect(0, 0, W, H); { const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, colors.capbench); bg.addColorStop(1, colors.tankbench); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); }
  const [cx, cy, sc0] = camNow(now), sc = sc0 * 0.96, z = sc / (Math.min(W / 680, H / 560)); curSc = sc;
  ctx.save(); ctx.translate(W / 2 - cx * sc, (H - 44) / 2 - cy * sc); ctx.scale(sc, sc);
  drawWorld(now, z);
  ctx.restore();
  paintPath(W, H);
  // spotlight: soften what is outside the focus, never black it out
  if (z > 1.3) { const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.28, W / 2, H / 2, Math.max(W, H) * 0.75); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, colors.capbench.replace(')', ')')); ctx.globalAlpha = 0.45; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
}
new ResizeObserver(() => draw(performance.now())).observe(canvas);

function ambient(now) { if (!st.running && canvas.offsetParent && (!mq.matches || now - cam.t0 < cam.dur + 50)) draw(now); requestAnimationFrame(ambient); }

/* ---------- screens ---------- */
function show(screen) {
  st.screen = screen; lab.dataset.screen = screen;
  const step = steps[st.idx];
  answers.replaceChildren(); feedback.textContent = ''; feedback.className = ''; copy.textContent = ''; caption.textContent = '';
  nextBtn.hidden = true; replayBtn.hidden = true; actBtn.hidden = true; nextBtn.classList.remove('pulse');
  replayBtn.textContent = 'Show it again'; backBtn.hidden = !['ask', 'watch', 'result'].includes(screen);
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
  } else if (screen === 'done') {
    lab.dataset.screen = 'result'; title.textContent = 'You did it!'; cue.good();
    copy.textContent = 'You traced the whole path. A saver that fills slowly and empties fast.';
    feedback.textContent = 'Fill slowly, flash fast. That is a capacitor.';
    nextBtn.textContent = 'You did it, the whole path is yours'; nextBtn.dataset.mode = 'done'; nextBtn.hidden = false; nextBtn.classList.add('pulse');
    replayBtn.textContent = 'Play again'; replayBtn.hidden = false;
  } else if (screen === 'result') {
    title.textContent = step.cheer; cue.good();
    const last = st.idx === steps.length - 1;
    copy.innerHTML = '';
    for (const [tag, t] of [['Analogy', step.analogy], ['Limit', step.limit]]) {
      const p = document.createElement('p'); p.style.margin = '0 0 8px';
      const s = document.createElement('strong'); s.textContent = tag + ': '; p.append(s, t); copy.appendChild(p);
    }
    feedback.textContent = step.bridge;
    nextBtn.textContent = last ? 'Retrace the path' : 'Next step'; nextBtn.dataset.mode = last ? 'again' : ''; nextBtn.hidden = false; nextBtn.classList.add('pulse');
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
  else if (st.screen === 'result' && nextBtn.dataset.mode === 'again') { nextBtn.dataset.mode = ''; retrace(); }
  else if (st.screen === 'done') { feedback.textContent = 'Nicely done. Tap Play again any time to take the tour again.'; nextBtn.classList.remove('pulse'); }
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
async function retrace() {
  nextBtn.hidden = true; replayBtn.hidden = true; actBtn.hidden = true; lab.dataset.screen = 'watch'; st.screen = 'tour'; st.tour = true;
  const wait = (ms) => new Promise((r) => setTimeout(r, mq.matches ? 150 : ms));
  for (let k = 0; k < steps.length; k++) {
    st.idx = k; setupScene(k); S.a = S.b = 0.9; paintProgress();
    caption.textContent = `Step ${k + 1}: ${steps[k].watchTitle}. ${steps[k].analogy}`;
    await wait(2800);
  }
  st.tourDone = true; flyTo(OVERVIEW); caption.textContent = 'You traced the whole path.'; await wait(1600);
  st.tour = false; show('done');
}
replayBtn.addEventListener('click', () => {
  cue.tap();
  if (st.screen === 'done') { st.tourDone = false; st.idx = -1; st.prevSlot = -1; show('intro'); } else show('watch');
});
backBtn.addEventListener('click', () => {
  if (st.running || st.tour) return; cue.tap();
  if (st.screen === 'ask') { if (st.idx > 0) { st.idx--; show('result'); } else show('intro'); }
  else if (st.screen === 'watch') show('ask');
  else if (st.screen === 'result') show('watch');
});
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || st.running || st.tour) return;
  if (e.key === 'ArrowRight') { const b = !nextBtn.hidden ? nextBtn : !actBtn.hidden ? actBtn : null; if (b) { e.preventDefault(); b.click(); } }
  else if (e.key === 'ArrowLeft' && !backBtn.hidden) { e.preventDefault(); backBtn.click(); }
});

export function journeyEvidence() { return { step: st.idx, screen: st.screen, misses: st.misses, ran: st.ran, running: st.running }; }
export function hooks() { return { st, S, steps }; }

setTheme(localStorage.getItem('cm-theme') === 'dark' ? 'dark' : 'light');
show('intro');
requestAnimationFrame(ambient);
