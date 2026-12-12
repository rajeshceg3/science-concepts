import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#c'), stage = $('#stage');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- theme (light is the default) ---------- */
const THEMES = {
  light: { paper: 0xe9e6f4, far: [0.55, 0.53, 0.74], near: [0.09, 0.07, 0.32], glow: 0.0, tint: [1.0, 0.25, 0.3] },
  dark:  { paper: 0x0e0c22, far: [0.2, 0.2, 0.42], near: [0.55, 0.95, 1.0], glow: 1.0, tint: [1.0, 0.45, 0.6] },
};
let theme = 'light';
try { const t = localStorage.getItem('fm-theme'); if (t === 'dark') theme = 'dark'; } catch (e) {}

/* ---------- renderer ---------- */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let pr = Math.min(devicePixelRatio || 1, 2);
renderer.setPixelRatio(pr);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;
const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 80);
const TILT = THREE.MathUtils.degToRad(63);

const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(-4, 9, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 24 });
sun.shadow.radius = 5; sun.shadow.bias = -0.0006;
scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8f88c8, 0.35));

const table = new THREE.Mesh(new THREE.CircleGeometry(40, 48),
  new THREE.MeshStandardMaterial({ color: THEMES[theme].paper, roughness: 0.95, metalness: 0 }));
table.rotation.x = -Math.PI / 2; table.receiveShadow = true; scene.add(table);

/* ---------- iron filings: instanced needles, field computed on the GPU ---------- */
const SPACING = 0.12, HALF = 7.8;
const grid = Math.ceil((HALF * 2) / SPACING);
const COUNT = grid * grid;
const base = new THREE.BoxGeometry(0.21, 0.034, 0.034);
const geo = new THREE.InstancedBufferGeometry();
geo.index = base.index;
geo.setAttribute('position', base.getAttribute('position'));
geo.setAttribute('normal', base.getAttribute('normal'));
const off = new Float32Array(COUNT * 3);
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
for (let i = 0; i < grid; i++) for (let j = 0; j < grid; j++) {
  const k = (i * grid + j) * 3;
  off[k] = -HALF + (i + rnd()) * SPACING;
  off[k + 1] = -HALF + (j + rnd()) * SPACING;
  off[k + 2] = rnd();
}
geo.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 3));
geo.instanceCount = COUNT;
const uniforms = {
  uSrc: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
  uTime: { value: 0 }, uCalm: { value: reduce ? 1 : 0 },
  uRip: { value: -10 }, uFar: { value: new THREE.Color() }, uNear: { value: new THREE.Color() },
  uPaper: { value: new THREE.Color() }, uGlow: { value: 0 }, uTint: { value: new THREE.Color() },
};
const filings = new THREE.Mesh(geo, new THREE.ShaderMaterial({
  uniforms,
  vertexShader: /* glsl */`
    attribute vec3 aOff;
    uniform vec4 uSrc[3]; uniform float uTime, uCalm, uRip;
    varying float vS; varying float vShade; varying float vSide; varying float vRip;
    vec2 fieldAt(vec2 p){
      vec2 B = vec2(0.0);
      for(int i=0;i<3;i++){
        vec2 m = uSrc[i].zw; if(dot(m,m) < 1e-6) continue;
        vec2 r = p - uSrc[i].xy;
        float d2 = dot(r,r) + 0.3;
        B += (3.0*r*dot(r,m)/d2 - m) / (d2*sqrt(d2));
      }
      return B;
    }
    void main(){
      vec2 p = aOff.xy; float sd = aOff.z;
      vec2 B = fieldAt(p);
      float mag = length(B);
      float w = smoothstep(0.003, 0.05, mag);
      float fa = atan(B.y, B.x);
      float ra = sd * 6.2831853;
      vec2 dir = normalize(mix(vec2(cos(ra), sin(ra)), vec2(cos(fa), sin(fa)) + 1e-5, w) + 1e-5);
      float lift = smoothstep(0.35, 3.2, mag);
      float rd = length(p) - uRip;
      float ring = exp(-rd*rd*1.6) * step(0.0, uRip);
      float shimmer = (1.0 - uCalm) * 0.05 * sin(uTime*3.0 + sd*40.0) * w;
      float t = lift*1.15 + ring*0.9 + shimmer;
      vec3 q = position * (1.0 + ring*0.6 + lift*0.15);
      float ct = cos(t), st = sin(t);
      vec3 pq = vec3(q.x*ct - q.y*st, q.x*st + q.y*ct, q.z);
      vec3 nq = vec3(normal.x*ct - normal.y*st, normal.x*st + normal.y*ct, normal.z);
      float phi = -atan(dir.y, dir.x);
      float cp = cos(phi), sp = sin(phi);
      vec3 wp = vec3(pq.x*cp + pq.z*sp, pq.y, -pq.x*sp + pq.z*cp);
      vec3 wn = vec3(nq.x*cp + nq.z*sp, nq.y, -nq.x*sp + nq.z*cp);
      wp.y += 0.024 + abs(sin(t))*0.1;
      wp.xz += p;
      vS = clamp(w*0.38 + smoothstep(0.03, 1.6, mag)*0.75 + ring, 0.0, 1.0);
      vShade = 0.5 + 0.5*dot(normalize(wn), normalize(vec3(-0.4, 1.0, 0.5)));
      vSide = clamp(dot(normalize(B+1e-6), vec2(1.0,0.0)) , -1.0, 1.0) * w;
      vRip = ring;
      gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
    }`,
  fragmentShader: /* glsl */`
    uniform vec3 uFar, uNear, uPaper, uTint; uniform float uGlow;
    varying float vS; varying float vShade; varying float vSide; varying float vRip;
    void main(){
      vec3 c = mix(uFar, uNear, vS);
      c *= mix(0.62, 1.12, vShade);
      c = mix(c, uTint, vRip*0.8);
      c = mix(uPaper, c, 0.16 + 0.84*smoothstep(0.0,0.55,vS));
      c += uGlow * vS * vS * 0.25;
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`,
}));
filings.frustumCulled = false;
scene.add(filings);

/* ---------- magnet, compass, coil, lamp, power button ---------- */
const mat = (c, o = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.35, metalness: 0.1, clearcoat: 0.6, clearcoatRoughness: 0.2 }, o));
function makeBar(len, h, nCol, sCol) {
  const g = new THREE.Group();
  const a = new THREE.Mesh(new RoundedBoxGeometry(len / 2, h, h, 3, 0.09), mat(nCol));
  const b = new THREE.Mesh(new RoundedBoxGeometry(len / 2, h, h, 3, 0.09), mat(sCol));
  a.position.x = len / 4; b.position.x = -len / 4;
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.05, h * 1.02, h * 1.02), mat(0xffffff, { roughness: 0.5 }));
  g.add(a, b, band);
  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return { g, a, b };
}
const magnet = makeBar(2.4, 0.62, 0xe8231b, 0x1c43ec);
scene.add(magnet.g);

const rail = new THREE.Mesh(new RoundedBoxGeometry(16, 0.05, 0.16, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0x9d98c9, roughness: 0.6 }));
rail.position.y = 0.025; rail.visible = false; rail.receiveShadow = true; scene.add(rail);

// compass
const compass = new THREE.Group();
const cbase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.16, 48), mat(0xfaf8ff, { roughness: 0.4 }));
cbase.position.y = 0.08;
const cring = new THREE.Mesh(new THREE.TorusGeometry(0.93, 0.055, 12, 48), mat(0xd9a441, { metalness: 0.9, roughness: 0.25 }));
cring.rotation.x = Math.PI / 2; cring.position.y = 0.17;
const needle = new THREE.Group();
const tipM = mat(0xff3b30), tailM = mat(0xf4f4ff);
const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.78, 20), tipM); tip.rotation.z = -Math.PI / 2; tip.position.set(0.39, 0, 0);
const tail = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.78, 20), tailM); tail.rotation.z = Math.PI / 2; tail.position.set(-0.39, 0, 0);
const pin = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), mat(0xd9a441, { metalness: 0.9 }));
needle.add(tip, tail, pin); needle.position.y = 0.3;
[cbase, cring, tip, tail].forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
compass.add(cbase, cring, needle);
compass.visible = false; scene.add(compass);

// coil + lamp
const coil = new THREE.Group();
const copper = mat(0xe07a3c, { metalness: 0.85, roughness: 0.28 });
for (let i = 0; i < 6; i++) {
  const t = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.075, 12, 48), copper);
  t.rotation.y = Math.PI / 2; t.position.x = (i - 2.5) * 0.19; t.castShadow = true; coil.add(t);
}
const lampG = new THREE.Group();
const lbase = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.28, 24), mat(0x39366b)); lbase.position.y = 0.14; lbase.castShadow = true;
const bulbMat = new THREE.MeshPhysicalMaterial({ color: 0xfff4cf, emissive: 0xffb400, emissiveIntensity: 0, roughness: 0.1, transmission: 0, clearcoat: 1 });
const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 24), bulbMat); bulb.position.y = 0.72; bulb.castShadow = true;
lampG.add(lbase, bulb);
function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,210,90,1)'); r.addColorStop(0.35, 'rgba(255,170,40,.45)'); r.addColorStop(1, 'rgba(255,170,40,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}
const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
glow.position.y = 0.72; lampG.add(glow);
const lampLight = new THREE.PointLight(0xffb400, 0, 7, 1.6); lampLight.position.y = 1.0; lampG.add(lampLight);
const wire = new THREE.Mesh(new THREE.BufferGeometry(), copper);
coil.visible = lampG.visible = wire.visible = false;
scene.add(coil, lampG, wire);

// motor: two electromagnets + power button
function makeEM() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.7, 0.7, 3, 0.08), mat(0x9a96c4, { metalness: 0.8, roughness: 0.3 }));
  const n = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.78, 0.78, 3, 0.07), mat(0xff4a3f));
  const s = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.78, 0.78, 3, 0.07), mat(0x2f5bff));
  n.position.x = 0.72; s.position.x = -0.72;
  g.add(core, n, s);
  for (let i = 0; i < 5; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.07, 10, 28), copper);
    t.rotation.y = Math.PI / 2; t.position.x = (i - 2) * 0.17; g.add(t);
  }
  g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  g.userData = { n, s };
  g.position.y = 0.36; g.visible = false; scene.add(g); return g;
}
const em1 = makeEM(), em2 = makeEM();
const btn = new THREE.Group();
const bBase = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.2, 40), mat(0x39366b));
const bCap = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.26, 40), mat(0x20c997, { emissive: 0x0a7a5a, emissiveIntensity: 0.3 }));
bBase.position.y = 0.1; bCap.position.y = 0.3; bBase.castShadow = bCap.castShadow = true;
btn.add(bBase, bCap); btn.visible = false; scene.add(btn);

// cue ring
const cue = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 64), new THREE.MeshBasicMaterial({ color: 0xffb400, transparent: true, opacity: 0, depthWrite: false }));
cue.rotation.x = -Math.PI / 2; cue.position.y = 0.04; scene.add(cue);

/* ---------- field math (CPU twin of the shader, for compass + coil) ---------- */
function dipole(sx, sz, mx, mz, px, pz, h) {
  const rx = px - sx, rz = pz - sz, ry = h;
  const d2 = rx * rx + rz * rz + ry * ry + 0.3 - ry * ry * 0; // same softening as shader (plus height)
  const dm = rx * mx + rz * mz;
  const k = 1 / (d2 * Math.sqrt(d2));
  return [(3 * rx * dm / d2 - mx) * k, (3 * rz * dm / d2 - mz) * k, (3 * ry * dm / d2) * k];
}

/* ---------- state ---------- */
const S = {
  step: 0, done: false, t: 0, stepT: 0, touched: false, path: 0, doneAt: 0,
  mx: -2.2, mz: 0, tx: -2.2, tz: 0, mth: 0, my: 0.31,       // magnet (smoothed pos / target)
  cx: 3.0, cz: 2.0, ctx: 3.0, ctz: 2.0, cAng: 0.6, cVel: 0,  // compass
  lamp: 0, flux: 0, lampPeak: 0, coilX: 3.0,
  th: 0.35, om: 0, on: false, cur: 0, rev: 0, thUnwrapped: 0, // motor
  rip: -10, rippling: false, finale: false,
};
const bounds = { hx: 3, hz: 4 };

const STEPS = [
  { q: 'How can a magnet push and pull things without touching them?',
    a: 'Something <b>invisible</b> turns every needle: the magnet\'s <b>magnetic field</b>. <em>Like a smell filling a room, but it has a direction.</em>' },
  { q: 'Which way does the invisible field point?',
    a: 'The compass needle is a tiny magnet too. Its red tip follows the needles, from the magnet\'s <b>red end</b> round to its <b>blue end</b>. <em>A weather vane feels wind; a compass feels the field.</em>' },
  { q: 'Can a moving magnet make electricity?',
    a: 'The lamp glows only while the magnet moves through the wire coil. A <b>changing field pushes electricity</b> along the wire. Stop, and it goes dark. <em>That is a generator.</em>' },
  { q: 'Can electricity make a magnet move?',
    a: 'Electricity in a coil makes a magnet. It pushes and pulls the spinning one. The switch flips every half-turn so it keeps pushing. <b>That is an electric motor.</b>' },
];
const FINAL = { q: 'You made the invisible field visible!',
  a: 'You saw the field, followed it with a compass, <b>made electricity</b> and <b>spun a motor</b>.' };

const qEl = $('#q'), aEl = $('#a'), nextB = $('#next'), backB = $('#back'), againB = $('#again');
const dots = [...document.querySelectorAll('#dots i')];
let cueDelay = 1.5;

function applyTheme() {
  const T = THEMES[theme];
  root.dataset.theme = theme === 'dark' ? 'dark' : '';
  if (theme !== 'dark') root.removeAttribute('data-theme');
  table.material.color.setHex(T.paper);
  uniforms.uFar.value.setRGB(...T.far, THREE.SRGBColorSpace);
  uniforms.uNear.value.setRGB(...T.near, THREE.SRGBColorSpace);
  uniforms.uTint.value.setRGB(...T.tint, THREE.SRGBColorSpace);
  uniforms.uPaper.value.setHex(T.paper, THREE.SRGBColorSpace);
  uniforms.uGlow.value = T.glow;
  scene.background = new THREE.Color(T.paper);
  renderer.toneMappingExposure = theme === 'dark' ? 0.85 : 1.0;
  $('#theme').textContent = theme === 'dark' ? '☀' : '☾';
  stage.style.background = getComputedStyle(root).getPropertyValue('--paper');
}
$('#theme').addEventListener('click', () => {
  theme = theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('fm-theme', theme); } catch (e) {}
  applyTheme();
});

function enter(i, revisit = false) {
  S.step = i; S.done = false; S.touched = false; S.path = 0; S.stepT = 0; S.doneAt = 0;
  S.lampPeak = 0; S.finale = i >= 4; $('#ctl').classList.toggle('fin', i >= 4);
  dots.forEach((d, k) => { d.className = k === Math.min(i, 3) ? 'on' : (k < i ? 'past' : ''); });
  const st = STEPS[i] || FINAL;
  qEl.textContent = st.q; qEl.className = '';
  aEl.innerHTML = st.a; aEl.classList.remove('show');
  nextB.classList.remove('on'); againB.classList.remove('on');
  backB.classList.toggle('on', i > 0 && i < 4);
  nextB.textContent = i === 3 ? 'Next' : 'Next';
  const m = magnet.g, isMotor = i === 3 || i === 4;
  // poses
  S.on = false;
  const hx = bounds.hx;
  if (i === 0) { S.tx = -1.6; S.tz = 0.4; }
  if (i === 1) { S.tx = 0; S.tz = 0; S.ctx = Math.min(3.0, hx + 0.4); S.ctz = 2.2; S.cx = S.ctx + 2; S.cz = S.ctz; }
  if (i === 2) {
    S.coilX = Math.min(3.0, hx - 0.2); S.tx = -Math.min(2.6, hx); S.tz = 0;
    coil.position.set(S.coilX, 0.58, 0); lampG.position.set(S.coilX, 0, -2.4);
    const p = [new THREE.Vector3(S.coilX, 0.58, 0.82), new THREE.Vector3(S.coilX - 0.7, 0.07, 1.3),
      new THREE.Vector3(S.coilX - 1.6, 0.07, -1.8), new THREE.Vector3(S.coilX, 0.05, -2.4)];
    wire.geometry.dispose();
    wire.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 40, 0.06, 8);
  }
  if (isMotor) { S.tx = 0; S.tz = 0; S.th = i === 3 ? 0.35 : S.th; S.om = i === 3 ? 0 : S.om; S.on = i === 4; }
  const showCompass = i === 1, showCoil = i === 2;
  compass.visible = showCompass; coil.visible = lampG.visible = wire.visible = rail.visible = showCoil;
  em1.visible = em2.visible = btn.visible = isMotor;
  if (isMotor) { em1.position.set(-3.1, 0.36, 0); em2.position.set(3.1, 0.36, 0); btn.position.set(0, 0, Math.min(bounds.hz - 0.6, 3.4)); }
  m.position.y = S.my = i === 2 ? 0.58 : 0.31;
  if (i === 3 && S.rev) { S.thUnwrapped = 0; }
  S.rev = 0;
  if (i === 4) { S.on = true; S.rippling = false; againB.classList.add('on'); backB.classList.remove('on');
    nextB.textContent = 'Field mastered!'; aEl.classList.add('show'); qEl.className = 'small'; qEl.className = ''; nextB.classList.add('on'); }
  cueDelay = reduce ? 0.6 : 1.5;
}
function complete() {
  if (S.done) return;
  S.done = true;
  qEl.classList.add('small');
  aEl.classList.add('show');
  setTimeout(() => { if (S.step < 4) nextB.classList.add('on'); }, reduce ? 50 : 700);
}
function go(d) {
  const n = clamp(S.step + d, 0, 4);
  if (n === S.step) return;
  if (d > 0 && !S.done && S.step < 4) return;
  enter(n);
}
nextB.addEventListener('click', () => {
  if (S.step === 4) { S.rip = -1; S.rippling = true; nextB.textContent = 'Field mastered ✓'; return; }
  go(1);
});
backB.addEventListener('click', () => go(-1));
againB.addEventListener('click', () => { S.rippling = false; S.rip = -10; nextB.textContent = 'Next'; enter(0); });
addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') { if (S.step < 4) go(1); }
  else if (e.key === 'ArrowLeft') { if (S.step < 4) go(-1); }
  else if (e.key === 'Enter' && S.step === 4 && document.activeElement === document.body) nextB.click();
});

/* ---------- pointer ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
let dragging = false;
function toTable(e) {
  plane.constant = -(S.step === 2 ? 0.58 : S.step === 1 ? 0.2 : S.step === 0 ? 0.31 : 0);
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
  ray.setFromCamera(ndc, camera);
  return ray.ray.intersectPlane(plane, hit) ? hit : null;
}
function dragTo(p) {
  const hx = bounds.hx, hz = bounds.hz;
  if (S.step === 0) { S.tx = clamp(p.x, -hx, hx); S.tz = clamp(p.z, -hz, hz); }
  else if (S.step === 2) { S.tx = clamp(p.x, -hx, hx); S.tz = 0; }
  else if (S.step === 1) { S.ctx = clamp(p.x, -hx - 0.6, hx + 0.6); S.ctz = clamp(p.z, -hz, hz); }
}
canvas.addEventListener('pointerdown', (e) => {
  const p = toTable(e); if (!p) return;
  if (S.step === 3) {
    if (Math.hypot(p.x - btn.position.x, p.z - btn.position.z) < 1.5) {
      S.on = !S.on; S.touched = true; btn.userData.press = 1;
    }
    return;
  }
  if (S.step >= 4) return;
  dragging = true; canvas.setPointerCapture(e.pointerId); canvas.classList.add('drag');
  S.touched = true; dragTo(p);
});
canvas.addEventListener('pointermove', (e) => { if (!dragging) return; const p = toTable(e); if (p) dragTo(p); });
const up = () => { dragging = false; canvas.classList.remove('drag'); };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

/* ---------- resize ---------- */
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const target = w / h < 1 ? 9.4 : 8.4;                   // units that must fit across the short side
  const dist = target / (2 * tanH * Math.min(1, camera.aspect));
  camera.position.set(0, Math.sin(TILT) * dist, Math.cos(TILT) * dist);
  camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
  const vh = 2 * tanH * dist, vw = vh * camera.aspect;
  bounds.hx = clamp(vw / 2 - 1.9, 1.4, 4.2);
  bounds.hz = clamp(vh * 0.8 / 2 - 1.1, 1.8, 4.6);
}
new ResizeObserver(resize).observe(stage);

/* ---------- loop ---------- */
let lastT = performance.now();
let fpsAcc = 0, fpsN = 0, fps = 60, slow = 0;
const [S0, S1, S2] = uniforms.uSrc.value;
function frame() {
  const nowT = performance.now(); const dt = Math.min((nowT - lastT) / 1000, 0.05); lastT = nowT;
  S.t += dt; S.stepT += dt; uniforms.uTime.value = S.t;
  fpsAcc += dt; fpsN++; if (fpsAcc > 1) { fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0;
    if (fps < 28 && pr > 1) { pr = Math.max(1, pr - 0.25); renderer.setPixelRatio(pr); resize(); } }

  const step = S.step, k = reduce ? 40 : 16;
  const ox = S.mx, oz = S.mz;
  S.mx = damp(S.mx, S.tx, k, dt); S.mz = damp(S.mz, S.tz, k, dt);
  if (dragging || S.touched) S.path += Math.hypot(S.mx - ox, S.mz - oz);
  S.cx = damp(S.cx, S.ctx, k, dt); S.cz = damp(S.cz, S.ctz, k, dt);

  // motor physics
  if (step >= 3) {
    const alpha = Math.sin(S.th) > 0 ? Math.PI : 0;
    const tgt = S.on ? Math.cos(alpha) : 0;
    S.cur = damp(S.cur, tgt, 26, dt);
    const torque = S.on ? 20 * Math.sin(alpha - S.th) : 0;
    S.om += (torque - 2.1 * S.om) * dt; S.th += S.om * dt; S.thUnwrapped += S.om * dt;
    S.rev = S.thUnwrapped / (2 * Math.PI);
  } else { S.th = damp(S.th, 0, 10, dt); S.cur = damp(S.cur, 0, 10, dt); S.om = 0; S.thUnwrapped = 0; }

  // magnet transforms
  const m = magnet.g;
  m.position.set(S.mx, S.my, S.mz);
  m.rotation.y = -S.th;
  const mm = [Math.cos(S.th) * 1.0, Math.sin(S.th) * 1.0];
  S0.set(S.mx, S.mz, mm[0], mm[1]);
  const emStr = 2.6;
  if (step >= 3) {
    S1.set(-3.1, 0, S.cur * emStr, 0); S2.set(3.1, 0, S.cur * emStr, 0);
    for (const e of [em1, em2]) {
      const sgn = S.cur >= 0 ? 1 : -1; e.scale.x = Math.abs(S.cur) < 0.05 ? 1 : sgn;
    }
    const glowA = Math.abs(S.cur);
    for (const e of [em1, em2]) for (const p of [e.userData.n, e.userData.s]) p.material.emissive.setHex(0x331100), p.material.emissiveIntensity = glowA * 0.5;
    btn.children[1].material.emissiveIntensity = S.on ? 1.2 : 0.2;
    btn.children[1].material.color.setHex(S.on ? 0x2fe6a8 : 0x20c997);
    const press = btn.userData.press || 0; btn.userData.press = damp(press, 0, 9, dt);
    btn.children[1].position.y = 0.3 - press * 0.1;
  } else { S1.set(0, 0, 0, 0); S2.set(0, 0, 0, 0); }

  // compass
  if (step === 1) {
    compass.position.set(S.cx, 0, S.cz);
    const B = dipole(S.mx, S.mz, mm[0], mm[1], S.cx, S.cz, 0.3);
    const mag = Math.hypot(B[0], B[1]);
    const target = Math.atan2(B[1], B[0]);
    const kk = clamp(mag * 22, 0.4, 1) * (reduce ? 18 : 70), cc = reduce ? 8.5 : 3.2;
    S.cVel += (Math.sin(target - S.cAng) * kk - cc * S.cVel) * dt; S.cAng += S.cVel * dt;
    needle.rotation.y = -S.cAng;
  }
  // coil + lamp
  if (step === 2) {
    const B = dipole(S.mx, S.mz, mm[0], mm[1], S.coilX, 0, 0.0);
    const flux = Math.tanh(B[0] * 0.5);
    const emf = Math.abs(flux - S.flux) / Math.max(dt, 1e-3);
    S.flux = flux;
    const target = clamp(emf * 0.55, 0, 1);
    S.lamp = damp(S.lamp, target, target > S.lamp ? 14 : 2.6, dt);
    S.lampPeak = Math.max(S.lampPeak, S.lamp);
    bulbMat.emissiveIntensity = S.lamp * 2.4; glow.material.opacity = S.lamp * 0.95;
    glow.scale.setScalar(1.2 + S.lamp * 3.2); lampLight.intensity = S.lamp * 6;
    bulbMat.color.setHex(S.lamp > 0.1 ? 0xffe9a8 : 0xe9e6ff);
  } else { S.lamp = 0; }

  // cue
  const showCue = !S.touched && S.stepT > cueDelay && step < 4 && !S.done;
  let cx = 0, cz = 0, cs = 1.9;
  if (step === 0 || step === 2) { cx = S.mx; cz = S.mz; cs = 1.75; }
  if (step === 1) { cx = S.cx; cz = S.cz; cs = 1.15; }
  if (step === 3) { cx = btn.position.x; cz = btn.position.z; cs = 1.15; }
  const pulse = reduce ? 1.1 : 1 + 0.18 * Math.sin(S.t * 4.2);
  cue.position.x = cx; cue.position.z = cz; cue.scale.set(cs * pulse, cs * pulse, 1);
  cue.material.opacity = damp(cue.material.opacity, showCue ? (reduce ? 0.9 : 0.55 + 0.4 * Math.sin(S.t * 4.2)) : 0, 10, dt);
  if (step === 2) { cue.scale.set(cs * pulse * 1.0, cs * pulse * 0.6, 1); }

  // completion
  if (!S.done && step < 4) {
    if (step === 0 && S.path > 3.5) S.doneAt ||= S.t;
    if (step === 1 && S.touched && S.path === 0) {}
    if (step === 1) { S.cPath = (S.cPath || 0) + (Math.hypot(S.cx - (S.pcx ?? S.cx), S.cz - (S.pcz ?? S.cz))); S.pcx = S.cx; S.pcz = S.cz; if (S.cPath > 4) S.doneAt ||= S.t; }
    if (step === 2 && S.lampPeak > 0.55) S.doneAt ||= S.t;
    if (step === 3 && S.rev > 2) S.doneAt ||= S.t;
    if (S.doneAt && S.t - S.doneAt > (step === 2 ? 0.9 : 0.8)) complete();
  }
  if (step !== 1) { S.cPath = 0; S.pcx = undefined; }

  // finale ripple
  if (S.rippling) { S.rip += dt * 7; if (S.rip > 14) { S.rippling = false; S.rip = -10; } }
  uniforms.uRip.value = S.rip;

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

window.__fm = { pt(n){ const o = n==='btn'?btn:n==='compass'?compass:magnet.g; const v=o.position.clone().project(camera); const r=canvas.getBoundingClientRect(); return [r.left+(v.x+1)/2*r.width, r.top+(1-v.y)/2*r.height]; }, get s() { return { step: S.step, done: S.done, lamp: S.lamp, lampPeak: S.lampPeak, rev: S.rev, cAng: S.cAng, fps, bounds, theme, reduce, count: COUNT, nextOn: nextB.classList.contains('on') }; } };

applyTheme(); resize(); enter(0); requestAnimationFrame(frame);
