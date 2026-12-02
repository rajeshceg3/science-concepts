// v2 harness: node scripts/harness2.mjs WxH [outdir]
import puppeteer from 'puppeteer-core';
const URL = process.env.URL || 'file:///downloads/sunspot-collision/index.html';
const size = process.argv[2] || '568x320';
const OUT = process.argv[3] || '/downloads/sunspot-collision/frames';
const [W, H] = size.split('x').map(Number);
const errors = [], notes = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--force-device-scale-factor=1', '--hide-scrollbars'] });
const innerWidthOf = W - 20;
const E = (m) => { errors.push(`${size} ${m}`); };

async function newPage(opts = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H });
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: opts.dark ? 'dark' : 'light' }, { name: 'prefers-reduced-motion', value: opts.rm ? 'reduce' : 'no-preference' }]);
  page.on('console', (m) => { if (m.type() === 'error') E('console: ' + m.text()); });
  page.on('pageerror', (e) => E('PAGEERROR: ' + e.message));
  await page.goto(URL, { waitUntil: 'load' });
  await sleep(350);
  return page;
}
const shot = (page, n) => page.screenshot({ path: `${OUT}/${size}-${n}.png` });
const idx = (page) => page.evaluate(() => state.i);

// geometry helpers evaluated in page
const GEO = () => {
  const R = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
  const ell = (id) => { const u = document.querySelector(`#${id} .penumbra`).getBoundingClientRect(); return { l: u.left, t: u.top, r: u.right, b: u.bottom, cx: (u.left + u.right) / 2, cy: (u.top + u.bottom) / 2 }; };
  return { cap: R(document.getElementById('cap')), dock: R(document.getElementById('dock')), A: ell('spotA'), B: ell('spotB') };
};
const ov = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 0 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0;

async function checkCardVsPair(page, tag) {
  const g = await page.evaluate(GEO);
  if (ov(g.cap, g.A) || ov(g.cap, g.B)) E(`CARD-OVER-SPOTS ${tag} cap=${JSON.stringify(g.cap)} A=${JSON.stringify(g.A)}`);
  // also the field loops
  const f = await page.evaluate(() => { const b = document.getElementById('fieldG').getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; });
  const c = g.cap; const o = Math.min(c.b, f.b) - Math.max(c.t, f.t);
  if (ov(c, f) && o > 0) E(`CARD-OVER-LOOPS ${tag} by ${Math.round(o)}px`);
  if (c.l < 16) E(`CARD left margin ${Math.round(c.l)}px ${tag}`);
  const bb = await page.evaluate(() => { const e = document.getElementById('bubble'); if (!document.getElementById('flareG').classList.contains('on')) return null; const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; });
  if (bb && (bb.l < 20 || bb.r > innerWidthOf || bb.t < 8)) E(`BUBBLE clipped/margin ${tag} ${JSON.stringify(bb)}`);
}

async function textAudit(page, tag) {
  const bad = await page.evaluate(() => {
    const out = [];
    const vis = (e) => { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity <= 0.02) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    document.querySelectorAll('svg text').forEach((t) => {
      if (!vis(t)) return;
      let p = t.parentNode; while (p) { if (p.classList && p.classList.contains('lbl') && !p.classList.contains('in')) return; if (p.id === 'meterG' && !p.classList.contains('on')) return; p = p.parentNode; }
      const fs = parseFloat(getComputedStyle(t).fontSize), c = t.getScreenCTM(), px = fs * (c ? Math.abs(c.a) : 1);
      if (px < 13.9) out.push(`SVG "${t.textContent.trim().slice(0, 20)}" ${px.toFixed(1)}px`);
    });
    ['cap', 'dock', 'sheet'].forEach((id) => { const e = document.getElementById(id); if (!e || !vis(e)) return; e.querySelectorAll('h1,h2,p,button,li,a,span').forEach((n) => { if (!vis(n)) return; const fs = parseFloat(getComputedStyle(n).fontSize); if (fs < 13.9) out.push(`${id} "${n.textContent.trim().slice(0, 18)}" ${fs}px`); }); });
    return out;
  });
  if (bad.length) E(`TEXT ${tag}: ${bad.join(' | ')}`);
}

async function btnBounds(page, tag) {
  const bad = await page.evaluate(() => { const o = []; document.querySelectorAll('.btn').forEach((b) => { const r = b.getBoundingClientRect(); if (!r.width) return; if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight || r.width < 44 || r.height < 44) o.push(`${b.textContent}:${Math.round(r.width)}x${Math.round(r.height)}`); }); return o; });
  if (bad.length) E(`BTN ${tag}: ${bad.join(' | ')}`);
}

async function auditSnap(page, tag) {
  const r = await page.evaluate(() => {
    const out = [], info = {};
    const W = innerWidth, H = innerHeight;
    const R = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
    const cap = R(document.getElementById('cap')), dock = R(document.getElementById('dock'));
    const pills = [...document.querySelectorAll('.lbl.in')].map((g) => ({ id: g.id, g, p: R(g.querySelector('.plate2')), ln: g.querySelector('line'), dot: g.querySelector('.ldot') }));
    if (pills.length !== 3) out.push('labels shown: ' + pills.length);
    const c = svg.getScreenCTM();
    const S2C = (x, y) => [x * c.a + c.e, y * c.d + c.f];
    const segs = pills.map((q) => { const a = S2C(+q.ln.getAttribute('x1'), +q.ln.getAttribute('y1')), b = S2C(+q.ln.getAttribute('x2'), +q.ln.getAttribute('y2')); return { id: q.id, a, b }; });
    const ovl = (a, b, d) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > -d && Math.min(a.b, b.b) - Math.max(a.t, b.t) > -d;
    const so = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    const cross = (a, b, c2, d) => ((so(a, b, c2) > 0) !== (so(a, b, d) > 0)) && ((so(c2, d, a) > 0) !== (so(c2, d, b) > 0));
    const segRect = (a, b, r) => { const k = [[r.l, r.t], [r.r, r.t], [r.r, r.b], [r.l, r.b]]; for (let i = 0; i < 4; i++) if (cross(a, b, k[i], k[(i + 1) % 4])) return true; const inn = (p) => p[0] > r.l && p[0] < r.r && p[1] > r.t && p[1] < r.b; return inn(a) || inn(b); };
    pills.forEach((q) => {
      const p = q.p;
      if (p.l < 16 || p.r > W - 16 || p.t < 16 || p.b > H - 16) out.push(`${q.id} inside-16px-margin? l=${Math.round(p.l)} r=${Math.round(W - p.r)} t=${Math.round(p.t)} b=${Math.round(H - p.b)}`);
      if (ovl(p, cap, 8)) out.push(`${q.id} within 8px of card`);
      if (ovl(p, dock, 12)) out.push(`${q.id} within 12px of dock`);
      const fs = parseFloat(getComputedStyle(q.g.querySelector('text')).fontSize) * Math.abs(c.a);
      if (fs < 13.9) out.push(`${q.id} type ${fs.toFixed(1)}px`);
      const tb = R(q.g.querySelector('text')); if (tb.l < p.l || tb.r > p.r) out.push(`${q.id} text exceeds pill`);
    });
    for (let i = 0; i < pills.length; i++) for (let j = i + 1; j < pills.length; j++) {
      if (ovl(pills[i].p, pills[j].p, 12)) out.push(`${pills[i].id}/${pills[j].id} pills <12px apart`);
      if (cross(segs[i].a, segs[i].b, segs[j].a, segs[j].b)) out.push(`leader crossing ${pills[i].id}/${pills[j].id}`);
    }
    segs.forEach((s, i) => {
      const L = Math.hypot(s.a[0] - s.b[0], s.a[1] - s.b[1]);
      if (L < 28) out.push(`${s.id} stray tick len=${L.toFixed(0)}`);
      pills.forEach((q, j) => { if (i !== j && segRect(s.a, s.b, q.p)) out.push(`${s.id} leader through pill ${q.id}`); });
      if (segRect(s.a, s.b, cap) || segRect(s.a, s.b, dock)) out.push(`${s.id} leader through card/dock`);
      // leader start sits on its own pill edge
      const p = pills[i].p, d = Math.max(p.l - s.a[0], 0, s.a[0] - p.r) + Math.max(p.t - s.a[1], 0, s.a[1] - p.b);
      if (d > 1.5) out.push(`${s.id} leader detached from pill (${d.toFixed(1)}px)`);
    });
    // leaders point at their subject
    const fl = document.getElementById('flareFlash'), fb = R(fl), fcx = (fb.l + fb.r) / 2, fcy = (fb.t + fb.b) / 2, fr = (fb.r - fb.l) / 2;
    const bu = document.getElementById('bubble'), bb = R(bu), bcx = (bb.l + bb.r) / 2, bcy = (bb.t + bb.b) / 2, br = (bb.r - bb.l) / 2;
    const end = (id) => segs.find((s) => s.id === id).b;
    const d2 = (p, x, y) => Math.hypot(p[0] - x, p[1] - y);
    { const dd = d2(end('lb2'), fcx, fcy); if (dd < fr - 2 || dd > fr + 22) out.push('lb2 dot not on flare burst'); }
    if (Math.abs(d2(end('lb3'), bcx, bcy) - br) > 3) out.push('lb3 dot not on bubble edge');
    const loopHit = [...document.querySelectorAll('#fieldG path')].some((pa) => { const len = pa.getTotalLength(); for (let k = 0; k <= 60; k++) { const pt = pa.getPointAtLength(len * k / 60), q = S2C(pt.x, pt.y); if (d2(end('lb1'), q[0], q[1]) < 2.5) return true; } return false; });
    if (!loopHit) out.push('lb1 does not reach the loops');
    // flare + bubble visible
    const vis = (b) => b.l >= 20 && b.t >= 8 && b.r <= W - 20 && b.b <= H - 8;
    if (!vis(fb)) out.push('flare not fully on screen');
    if (!vis(bb)) out.push('bubble not fully on screen');
    if (ovl(fb, cap, -2) || ovl(bb, cap, -2)) out.push('flare/bubble under card');
    if (ovl(fb, dock, -2)) out.push('flare under dock');
    pills.forEach((q) => { if (ovl(q.p, fb, 4) || ovl(q.p, bb, 4)) out.push(`${q.id} pill on flare/bubble`); });
    info.flare = [Math.round(fcx), Math.round(fcy), Math.round(fr)];
    info.bubble = [Math.round(bcx), Math.round(bcy), Math.round(br)];
    // actual pixel visibility: flare flash topmost at its centre
    const top = document.elementFromPoint(fcx, fcy); info.topAtFlare = top && (top.id || top.tagName);
    return { out, info };
  });
  r.out.forEach((o) => E(`SNAP ${tag}: ${o}`));
  notes.push(`snap ${tag} ${JSON.stringify(r.info)}`);
}

async function hitZones(page, tag) {
  const r = await page.evaluate(() => {
    const out = [];
    const a = document.querySelector('#spotA .umbra').getBoundingClientRect(), cx = (a.left + a.right) / 2, cy = (a.top + a.bottom) / 2;
    const pts = [[0, 0], [22, 0], [-22, 0], [0, 22], [0, -22], [22, 22], [-22, -22], [22, -22], [-22, 22]];
    pts.forEach(([dx, dy]) => {
      const e = document.elementFromPoint(cx + dx, cy + dy);
      if (!e || e.id !== 'dragHit') out.push(`(${dx},${dy}) -> ${e ? (e.id || e.tagName) : 'null'}`);
    });
    // also around the other spot
    const b = document.querySelector('#spotB .umbra').getBoundingClientRect(), bx = (b.left + b.right) / 2, by = (b.top + b.bottom) / 2;
    [[0, 0], [22, 0], [-22, 0], [0, 22], [0, -22]].forEach(([dx, dy]) => { const e = document.elementFromPoint(bx + dx, by + dy); if (!e || e.id !== 'dragHit') out.push(`B(${dx},${dy}) -> ${e ? (e.id || e.tagName) : 'null'}`); });
    return out;
  });
  if (r.length) E(`HITZONE ${tag}: ${r.join(' | ')}`);
}

async function dragA(page, fromFrac, toFrac, steps = 14, delay = 25) {
  // press ON the spot centre, drag along the track
  const pos = await page.evaluate(() => { const a = document.querySelector('#spotA .umbra').getBoundingClientRect(); const m = M(), c = svg.getScreenCTM(); return { cx: (a.left + a.right) / 2, cy: (a.top + a.bottom) / 2, x0: m.x0 * c.a + c.e, x1: m.x1 * c.a + c.e, a: c.a }; });
  return pos;
}
async function passes(page, n, frac) {
  const pos = await page.evaluate(() => { const a = document.querySelector('#spotA .umbra').getBoundingClientRect(); const m = M(), c = svg.getScreenCTM(); return { cx: (a.left + a.right) / 2, cy: (a.top + a.bottom) / 2, x0: m.x0 * c.a + c.e, x1: m.x1 * c.a + c.e }; });
  await page.mouse.move(pos.cx, pos.cy); await page.mouse.down();
  const span = (pos.x1 - pos.x0) * frac, left = pos.x1 - span, right = pos.x1;
  let cur = pos.cx, done = 0, wmax = 0;
  for (let p = 0; p < n; p++) {
    const to = (p % 2 === 0) ? left : right;
    for (let i = 1; i <= 12; i++) { await page.mouse.move(cur + (to - cur) * i / 12, pos.cy); await sleep(28); }
    cur = to; done++;
    const w = await page.evaluate(() => wound); wmax = w;
    if (await page.evaluate(() => confirmed)) break;
  }
  await page.mouse.up();
  return { done, w: wmax };
}

// ---------------- main flow ----------------
{
  const page = await newPage();
  await sleep(600); await shot(page, '0-title'); await textAudit(page, 'b0'); await checkCardVsPair(page, 'b0 title'); await btnBounds(page, 'b0');
  // keys: modifiers ignored, arrows
  await page.keyboard.press('ArrowLeft'); await sleep(120); if (await idx(page) !== 0) E('ArrowLeft at beat0 moved');
  for (const mod of ['Control', 'Alt', 'Shift', 'Meta']) { await page.keyboard.down(mod); await page.keyboard.press('ArrowRight'); await page.keyboard.up(mod); await sleep(100); if (await idx(page) !== 0) E(`ArrowRight with ${mod} advanced`); }
  await page.keyboard.press('ArrowRight'); await sleep(300); if (await idx(page) !== 1) E('ArrowRight beat0->1 failed');
  await page.keyboard.press('ArrowLeft'); await sleep(300); if (await idx(page) !== 0) E('ArrowLeft beat1->0 failed');
  await page.click('#bNext'); await sleep(1900);
  await shot(page, '1-loops'); await textAudit(page, 'b1'); await checkCardVsPair(page, 'b1'); await btnBounds(page, 'b1');
  await page.click('#bNext'); await sleep(500);
  await shot(page, '2-ready'); await textAudit(page, 'b2'); await checkCardVsPair(page, 'b2 shear'); await hitZones(page, 'b2');
  // Space scoped: focused Back button + Space must press Back (not run the shear)
  await page.focus('#bBack'); await page.keyboard.press('Space'); await sleep(350);
  if (await idx(page) !== 1) E('Space on focused Back did not press Back'); 
  await sleep(1700); await page.click('#bNext'); await sleep(500);
  // real drag: press on spot centre
  { const pos = await page.evaluate(() => { const a = document.querySelector('#spotA .umbra').getBoundingClientRect(); const m = M(), c = svg.getScreenCTM(); return { cx: (a.left + a.right) / 2, cy: (a.top + a.bottom) / 2, x1: m.x1 * c.a + c.e }; });
    const x0 = await page.evaluate(() => spotAX());
    await page.mouse.move(pos.cx, pos.cy); await page.mouse.down();
    await page.mouse.move(pos.cx + 4, pos.cy); await sleep(40);
    const d = await page.evaluate((x0) => Math.abs(spotAX() - x0) * SC(), x0);
    if (d > 8) E(`DRAG jump on press: spot moved ${d.toFixed(1)}px before drag`);
    for (let i = 1; i <= 14; i++) { await page.mouse.move(pos.cx + (pos.x1 - pos.cx) * i / 14, pos.cy); await sleep(30); }
    await page.mouse.up(); await sleep(1900);
    const cp = await page.evaluate(() => cap.textContent); if (!/rubber band/.test(cp)) E('SHEAR drag from spot centre did not complete: ' + cp.slice(0, 40)); }
  await shot(page, '2-found');
  // Space completion on a fresh load
  await page.close();
}
{ // Space completion beats 2 & 3 from page focus
  const page = await newPage();
  await page.click('#bNext'); await sleep(300); await page.click('#bNext'); await sleep(1800); await page.click('#bNext'); await sleep(400);
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.keyboard.press('Space'); await sleep(4200);
  if (!/rubber band/.test(await page.evaluate(() => cap.textContent))) E('SPACE beat2 did not complete');
  else notes.push('space beat2 ok');
  await sleep(500); await page.click('#bNext'); await sleep(500);
  await shot(page, '3-ready'); await checkCardVsPair(page, 'b3'); await hitZones(page, 'b3'); await textAudit(page, 'b3');
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.keyboard.press('Space'); await sleep(2200);
  await shot(page, '3-midwind');
  const mid = await page.evaluate(() => ({ w: wound, pct: document.getElementById('meterPct').textContent, on: document.getElementById('meterG').classList.contains('on') }));
  notes.push('mid-wind ' + JSON.stringify(mid));
  await sleep(4500);
  const w3 = await page.evaluate(() => cap.textContent + '|' + document.getElementById('ropeG').classList.contains('on'));
  if (!/Fully wound/.test(w3)) E('SPACE beat3 did not complete'); else notes.push('space beat3 ok');
  await shot(page, '3-wound'); await sleep(900);
  await page.click('#bNext'); await sleep(2300);
  await shot(page, '4-snap'); await checkCardVsPair(page, 'b4'); await auditSnap(page, 'b4'); await textAudit(page, 'b4'); await btnBounds(page, 'b4');
  // resize stability: re-layout still passes after a tiny viewport nudge
  await page.setViewport({ width: W + 7, height: H }); await sleep(500); await page.setViewport({ width: W, height: H }); await sleep(500);
  await auditSnap(page, 'b4-after-resize');
  await page.click('#bNext'); await sleep(1500);
  await shot(page, '5-finale'); await checkCardVsPair(page, 'b5'); await textAudit(page, 'b5'); await btnBounds(page, 'b5');
  // last beat ArrowRight no-op
  const before = await idx(page);
  await page.keyboard.press('ArrowRight'); await sleep(300);
  const so = await page.evaluate(() => sheetOpen()); const after = await idx(page);
  if (so || after !== before || before !== 5) E(`LASTBEAT ArrowRight not a no-op (sheet=${so} beat ${before}->${after})`);
  // open sheet by button, keys inert, close, arrows work
  await page.click('#bSrc'); await sleep(400); await shot(page, '6-sources');
  await page.keyboard.press('ArrowLeft'); await sleep(200);
  if (await idx(page) !== 5) E('arrow leaked behind sheet');
  await page.keyboard.press('Escape'); await sleep(300);
  if (await page.evaluate(() => sheetOpen())) E('Escape did not close sheet');
  await page.keyboard.press('ArrowLeft'); await sleep(350);
  if (await idx(page) !== 4) E('ArrowLeft after sheet close did not work');
  await sleep(1800); await page.keyboard.press('ArrowRight'); await sleep(350);
  if (await idx(page) !== 5) E('ArrowRight after sheet close did not work');
  // close via button then arrows
  await page.click('#bSrc'); await sleep(300); await page.click('#sheetClose'); await sleep(300);
  await page.keyboard.press('ArrowLeft'); await sleep(350);
  if (await idx(page) !== 4) E('ArrowLeft after Close button did not work');
  await page.close();
}
{ // wind by real drag: count partial passes (70% of range)
  const page = await newPage();
  await page.click('#bNext'); await sleep(300); await page.click('#bNext'); await sleep(1800); await page.click('#bNext'); await sleep(400);
  await page.keyboard.press('Space'); await sleep(4200); await page.click('#bNext'); await sleep(600);
  const r = await passes(page, 10, 0.7);
  notes.push(`wind by drag (70% passes): ${r.done} passes, final wound ${r.w.toFixed(2)}`);
  if (r.done > 3) E(`WIND needs ${r.done} passes at 70% range (want <=3)`);
  await sleep(1500); await shot(page, '3-dragwound');
  await page.close();
}
if (size === '390x844' || size === '568x320') { // OS dark first paint + toggle + RM
  const page = await browser.newPage(); await page.setViewport({ width: W, height: H });
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
  await page.evaluateOnNewDocument(() => { try { if (!localStorage.getItem('fp-seeded')) { localStorage.clear(); localStorage.setItem('fp-seeded', '1'); } } catch (e) {} });
  await page.goto(URL, { waitUntil: 'load' }); await sleep(300);
  const first = await page.evaluate(() => ({ dark: document.documentElement.classList.contains('dark'), bg: getComputedStyle(document.body).backgroundColor }));
  await shot(page, 'FP-osdark-first-paint');
  if (first.dark || first.bg !== 'rgb(242, 236, 220)') E('OS-dark first paint not light ' + JSON.stringify(first)); else notes.push('osdark first paint light ' + first.bg);
  await page.click('#themeBtn'); await sleep(300);
  if (!(await page.evaluate(() => document.documentElement.classList.contains('dark')))) E('toggle failed');
  await page.reload({ waitUntil: 'load' }); await sleep(300);
  if (!(await page.evaluate(() => document.documentElement.classList.contains('dark')))) E('dark not persisted');
  await shot(page, 'FP-dark-persisted'); await page.close();
  const p2 = await newPage({ rm: true });
  await p2.click('#bNext'); await sleep(300); await p2.click('#bNext'); await sleep(300);
  if (!(await p2.$('#bSweep'))) E('RM no sweep button'); else { await p2.click('#bSweep'); await sleep(2800); if (!/rubber band/.test(await p2.evaluate(() => cap.textContent))) E('RM sweep did not complete'); }
  await p2.close();
}
await browser.close();
console.log(`== ${size} ==`); notes.forEach((n) => console.log('note:', n));
console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'ERRORS: none');
process.exit(errors.length ? 1 : 0);
