import { steps, intro } from './learning.js';
import { clamp } from './model.js';
import * as THREE from './vendor/three.module.js';

const $ = (id) => document.getElementById(id);
const lab = $('lab'), title = $('title'), copy = $('copy'), answers = $('answers'), feedback = $('feedback');
const nextBtn = $('next'), replayBtn = $('replay'), actBtn = $('act'), caption = $('caption');
const canvas = $('scene');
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
  prog.dataset.count = st.idx >= 0 ? (Math.min(st.idx + 1, steps.length) + ' of ' + steps.length) : '';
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

/* ---------- Miniature 3D scene: a circuit board diorama with a battery, an LED, a resistor and a loop of bits ---------- */
let renderer = null; const R3 = {};
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }
function mat(color, rough, metal, env) { return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal || 0, envMapIntensity: env === undefined ? 0.5 : env }); }
function signTex(sign, fill) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.fillStyle = fill; x.beginPath(); x.arc(32, 32, 29, 0, 7); x.fill(); x.strokeStyle = '#ffffff'; x.lineWidth = 4; x.stroke(); x.fillStyle = '#ffffff'; x.fillRect(16, 28, 32, 8); if (sign > 0) x.fillRect(28, 16, 8, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function glowTex(rgb) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, `rgba(${rgb},0.95)`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
function envTex() {
  const c = document.createElement('canvas'); c.width = 8; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#dff0ff'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#8fa8a0'); x.fillStyle = g; x.fillRect(0, 0, 8, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const X0 = -1.5, X1 = 1.5, ZF = -0.85, ZN = 0.85;
const PATH = [[X0, ZN], [X0, ZF], [X1, ZF], [X1, ZN], [X0, ZN]];
const SEG = [0, 1, 2, 3].map((k) => Math.hypot(PATH[k + 1][0] - PATH[k][0], PATH[k + 1][1] - PATH[k][1])), TOT = SEG.reduce((a, b) => a + b, 0);
function along(t, out) { let u = (((t % 1) + 1) % 1) * TOT; for (let k = 0; k < 4; k++) { if (u <= SEG[k]) { const f = u / SEG[k]; return out.set(PATH[k][0] + (PATH[k + 1][0] - PATH[k][0]) * f, 0.2, PATH[k][1] + (PATH[k + 1][1] - PATH[k][1]) * f); } u -= SEG[k]; } return out.set(PATH[4][0], 0.2, PATH[4][1]); }
function makeLed(rgb, hex) {
  const g = new THREE.Group(); R3.scene.add(g);
  const baseM = mat(0xdde6ee, 0.5, 0, 0.4), base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.1, 24), baseM); base.position.y = 0.05; base.castShadow = true; g.add(base);
  const domeM = new THREE.MeshStandardMaterial({ color: 0xdfe8f2, roughness: 0.18, metalness: 0, envMapIntensity: 1.1, emissive: hex, emissiveIntensity: 0, transparent: true, opacity: 0.92 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), domeM); dome.position.y = 0.1; dome.castShadow = true; g.add(dome);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 24, 1, true), domeM); body.position.y = 0.0 + 0.0; body.position.y = 0.0; g.add(body); body.visible = false;
  const legM = mat(0xb9c4d0, 0.3, 0.8, 0.8), lL = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6), legM), lS = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 6), legM);
  lL.position.set(-0.14, -0.25, 0); lS.position.set(0.14, -0.14, 0); lL.castShadow = lS.castShadow = true; g.add(lL, lS);
  const sm = new THREE.SpriteMaterial({ map: glowTex(rgb), transparent: true, depthWrite: false }), halo = new THREE.Sprite(sm); halo.position.y = 0.3; g.add(halo);
  return { g, domeM, sm, halo, legs: [lL, lS], base };
}
function build3D() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 0.1, 60); R3.scene = scene; R3.cam = cam;
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), new THREE.MeshBasicMaterial({ map: envTex(), side: THREE.BackSide })));
  scene.environment = pm.fromScene(es, 0.04).texture; pm.dispose();
  R3.hemi = new THREE.HemisphereLight(0xeaf6ff, 0x5d7f78, 0.9); scene.add(R3.hemi);
  const key = new THREE.DirectionalLight(0xfff0dc, 2.0); key.position.set(-2.4, 4.2, 2.6); key.castShadow = true; Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 14 });
  key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.012; scene.add(key, key.target); key.target.position.set(0, 0.2, 0); R3.key = key;
  const fill = new THREE.DirectionalLight(0xb9d4ff, 0.45); fill.position.set(3, 2.5, 3); scene.add(fill); R3.fill = fill;
  const add = (m, cast, recv) => { m.castShadow = !!cast; m.receiveShadow = recv !== false; scene.add(m); return m; };
  R3.slabM = mat(0x146b52, 0.95, 0, 0.2); R3.topM = mat(0x2faa7a, 0.85, 0, 0.25);
  add(new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.5, 2.8), R3.slabM), false, true).position.y = -0.25;
  add(new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.1, 2.8), R3.topM), false, true).position.y = 0.05;
  const pads = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 12), mat(0xe8c15a, 0.35, 0.8, 0.8), 14), m4 = new THREE.Matrix4();
  for (let i = 0; i < 14; i++) { const a = i / 14; m4.makeTranslation(i < 7 ? -1.8 + i * 0.6 : -1.8 + (i - 7) * 0.6, 0.11, i < 7 ? 1.28 : -1.28); pads.setMatrixAt(i, m4); } scene.add(pads);
  // wire loop
  const pts = []; const r = 0.16, P = PATH;
  for (let k = 0; k < 4; k++) { const a = P[k], b = P[k + 1], d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(d[0], d[1]), u = [d[0] / L, d[1] / L]; pts.push(new THREE.Vector3(a[0] + u[0] * r, 0.12, a[1] + u[1] * r), new THREE.Vector3(b[0] - u[0] * r, 0.12, b[1] - u[1] * r)); }
  const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.05);
  const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 0.045, 8, true), mat(0xe08a2e, 0.35, 0.7, 0.9)); add(wire, true, true);
  // battery on the left edge, lying along z
  R3.bat = new THREE.Group(); R3.bat.position.set(X0, 0.3, 0); scene.add(R3.bat);
  const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.95, 24), mat(0x3b6fd0, 0.4, 0.35, 0.8)); bb.rotation.x = Math.PI / 2; bb.castShadow = true; R3.bat.add(bb);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.14, 24), mat(0xf4f6fa, 0.5, 0, 0.3)); band.rotation.x = Math.PI / 2; R3.bat.add(band);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 14), mat(0xdfe5ee, 0.25, 0.9, 1)); cap.rotation.x = Math.PI / 2; cap.position.z = -0.52; cap.castShadow = true; R3.bat.add(cap);
  R3.sPlus = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTex(1, '#e0453a') })); R3.sMinus = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTex(-1, '#2f6fe0') })); [R3.sPlus, R3.sMinus].forEach((s) => { s.scale.set(0.3, 0.3, 1); R3.bat.add(s); });
  // resistor on the near edge
  R3.res = new THREE.Group(); R3.res.position.set(0, 0.3, ZN); scene.add(R3.res);
  const rb = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.9, 6, 16), mat(0xd9b97a, 0.7, 0, 0.3)); rb.rotation.z = Math.PI / 2; rb.castShadow = true; R3.res.add(rb);
  [[-0.22, 0xc0392b], [0.0, 0x2c3e50], [0.22, 0xd4a017]].forEach((b) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.09, 16), mat(b[1], 0.6, 0, 0.3)); m.rotation.z = Math.PI / 2; m.position.x = b[0]; R3.res.add(m); });
  // leds
  R3.ledA = makeLed('255,214,80', 0xffc83a); R3.ledB = makeLed('90,150,255', 0x4a8cff); R3.ledA.g.position.set(0, 0.1, ZF);
  // bits: sprite pool
  R3.bitM = new THREE.SpriteMaterial({ map: signTex(-1, '#2f6fe0'), transparent: true }); R3.bits = [];
  for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(R3.bitM); s.scale.set(0.24, 0.24, 1); s.visible = false; scene.add(s); R3.bits.push(s); }
  R3.ready = true;
}
const _v = new THREE.Vector3(), _c = new THREE.Color();
function applyMode(dark) {
  R3.dark = dark; R3.topM.color.set(dark ? 0x1d7a59 : 0x2faa7a); R3.slabM.color.set(dark ? 0x0d4535 : 0x146b52);
  R3.hemi.color.set(dark ? 0x8fb0e0 : 0xeaf6ff); R3.hemi.groundColor.set(dark ? 0x2c4f48 : 0x5d7f78); R3.key.color.set(dark ? 0xd9e4ff : 0xfff0dc); R3.fill.color.set(dark ? 0x7f9ee8 : 0xb9d4ff); renderer.toneMappingExposure = dark ? 1.0 : 1.1;
}
function fit(W, H) {
  R3.cam.aspect = W / H; const el = R3.cam.aspect < 0.9 ? 0.75 : 0.62, az = -0.3, t = Math.tan(20 * Math.PI / 180);
  const dist = Math.max(2.45 / (t * R3.cam.aspect), 1.9 / t);
  const tgt = new THREE.Vector3(0, 0.25, 0.1);
  R3.cam.position.set(tgt.x + Math.sin(az) * Math.cos(el) * dist, tgt.y + Math.sin(el) * dist, tgt.z + Math.cos(az) * Math.cos(el) * dist);
  R3.cam.lookAt(tgt); R3.cam.updateProjectionMatrix();
}
const FB = '<svg viewBox="0 0 320 240" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="M40 160 L160 122 L290 160 L170 204 Z" fill="#2faa7a"/><path d="M40 160 L170 204 L170 222 L40 176 Z" fill="#146b52"/><path d="M170 204 L290 160 L290 178 L170 222 Z" fill="#0d4535"/><path d="M80 158 L130 132 L250 140 L210 176 Z" fill="none" stroke="#e08a2e" stroke-width="5" stroke-linejoin="round"/><rect x="66" y="140" width="28" height="30" rx="8" fill="#3b6fd0"/><circle cx="180" cy="124" r="20" fill="#ffd45a"/><circle cx="180" cy="124" r="32" fill="#ffd45a" opacity=".25"/></svg>';
let fbEl = null;
function setFallback(on) {
  if (on && !fbEl) { fbEl = document.createElement('div'); fbEl.id = 'fallback'; fbEl.innerHTML = FB; canvas.parentNode.insertBefore(fbEl, canvas.nextSibling); }
  if (fbEl) fbEl.hidden = !on; canvas.classList.toggle('nogl', on);
}
const aboutSheet = $('sheetAbout'), aboutClose = $('aboutClose'); let aboutPrior = null;
function closeAbout() { aboutSheet.hidden = true; if (aboutPrior) aboutPrior.focus(); }
$('info').addEventListener('click', () => { aboutPrior = document.activeElement; aboutSheet.hidden = false; aboutClose.focus(); });
aboutClose.addEventListener('click', closeAbout);
aboutSheet.addEventListener('click', (e) => { if (e.target === aboutSheet) closeAbout(); });
aboutSheet.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeAbout(); return; }
  if (e.key === 'Tab') { const l = [...aboutSheet.querySelectorAll('a,button')], i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus(); }
});
if (!renderer) setFallback(true);
else {
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); R3.lost = true; setFallback(true); });
  canvas.addEventListener('webglcontextrestored', () => { R3.lost = false; R3.ready = false; R3.w = null; R3.sig = null; setFallback(false); });
}
function ledPose(L, glow, legs, tintOff, tintOn) {
  const on = glow > 0.05; L.domeM.emissiveIntensity = on ? 0.25 + 0.9 * glow : 0; L.domeM.opacity = on ? 1 : 0.92; L.domeM.color.set(tintOff).lerp(_c.set(tintOn), clamp(glow, 0, 1));
  L.sm.opacity = 0.65 * glow; L.halo.visible = glow > 0.03; L.halo.scale.setScalar(0.8 + 1.0 * glow); L.legs.forEach((l) => { l.visible = legs; }); L.g.position.y = legs ? 0.52 : 0.1;
}
function draw(now) {
  if (!renderer || R3.lost || R3.failed) return;
  if (!R3.ready) { try { build3D(); } catch (e) { R3.failed = true; setFallback(true); return; } }
  const W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !H) return;
  if (R3.w !== W || R3.h !== H) { renderer.setSize(W, H, false); R3.w = W; R3.h = H; fit(W, H); }
  const dark = document.documentElement.dataset.theme === 'dark'; if (R3.dark !== dark) applyMode(dark);
  const two = S.two;
  R3.ledB.g.visible = two; R3.ledA.g.position.x = two ? -0.75 : 0; R3.ledB.g.position.set(0.75, 0.1, ZF);
  // two LEDs: A red, B blue
  R3.ledA.domeM.emissive.set(two ? 0xff4646 : 0xffc83a);
  ledPose(R3.ledA, S.glow, S.legs, two ? 0xf3b6b6 : 0xdfe8f2, two ? 0xff5a5a : 0xffc22e); if (two) ledPose(R3.ledB, S.glow, false, 0xb6cdf5, 0x5a9aff);
  R3.res.visible = S.res; R3.res.scale.set(0.5 + 0.5 * S.gate, 1, 1);
  // battery signs: flip swaps plus and minus
  R3.sPlus.position.set(0, 0.5, S.flip ? 0.52 : -0.52); R3.sMinus.position.set(0, 0.5, S.flip ? -0.52 : 0.52);
  // bits
  let n = 0, a = 1;
  if (S.flip) { n = 6; R3.bits.forEach((s, k) => { if (k < 6) { along(0.5 - 0.05 * k - 0.04, _v); s.position.copy(_v); } }); }
  else if (S.flow <= 0.03) { if (S.id === 'glow') { n = 10; a = 0.55; R3.bits.forEach((s, k) => { if (k < 10) { along((k + 0.5) / 10, _v); s.position.copy(_v); } }); } }
  else { n = S.res ? 8 : 12; R3.bits.forEach((s, k) => { if (k < n) { along((k / n) + now / 2600 * (0.4 + S.flow), _v); s.position.copy(_v); } }); }
  R3.bitM.opacity = a; R3.bits.forEach((s, k) => { s.visible = k < n; });
  renderer.render(R3.scene, R3.cam);
}
new ResizeObserver(() => draw(performance.now())).observe(canvas);
let lastAmb = 0;
function ambient(now) {
  requestAnimationFrame(ambient);
  if (document.hidden || mq.matches || st.running || !canvas.offsetParent || now - lastAmb < 33) return;
  const dark = document.documentElement.dataset.theme === 'dark';
  const sig = [S.id, S.flow, S.glow, S.flip, S.gate, S.res, S.two, S.legs, dark].join('|');
  const moving = S.flow > 0.03 && !S.flip;
  if (!moving && sig === R3.sig) return;
  R3.sig = sig; lastAmb = now; draw(now);
}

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
    feedback.className = ''; feedback.textContent = step.limit || '';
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
  if (st.screen !== 'watch') return;
  if (st.ran) { show('result'); return; }
  if (st.running) return;
  await runScene();
  actBtn.textContent = (steps[st.idx] && steps[st.idx].seen) || 'See it'; actBtn.hidden = false; actBtn.classList.add('pop');
  caption.textContent = '';
});
replayBtn.addEventListener('click', () => { cue.tap(); if (st.screen !== 'result' && st.screen !== 'done') return; if (replayBtn.dataset.again) { nextBtn.dataset.mode = ''; st.idx = -1; st.prevSlot = -1; show('intro'); } else show('watch'); });

export function journeyEvidence() { return { step: st.idx, screen: st.screen, misses: st.misses, ran: st.ran, running: st.running }; }
export function hooks() { return { st, S, steps, stats: () => (renderer ? { ...renderer.info.render } : null) }; }

setTheme(localStorage.getItem('led-theme') === 'dark' ? 'dark' : 'light');
show('intro');
requestAnimationFrame(ambient);

document.addEventListener('keydown', (e) => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowDown') return; const b = !nextBtn.hidden ? nextBtn : (!actBtn.hidden ? actBtn : null); if (b) { e.preventDefault(); b.click(); } });
