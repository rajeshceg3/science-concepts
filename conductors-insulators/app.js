// Conductors and Insulators: a battery, a bulb and a gap. Hand-inked scenes.
const C = { gold: '#d9a62b', copper: '#c46a3c', steel: '#8d98a3', rubber: '#d77a8a', plastic: '#5f9bc4', wood: '#a8764a', lit: '#ffd23f', card: '#d8c29a', salt: '#9fd3e6' };
const ITEMS = [
  { id: 'coin', name: 'copper coin', lit: true },
  { id: 'eraser', name: 'rubber eraser', lit: false },
  { id: 'clip', name: 'steel paperclip', lit: true },
  { id: 'comb', name: 'plastic comb', lit: false },
];
const WATER = [
  { name: 'open gap', lit: false, text: 'The gap is open. The bulb is dark.' },
  { name: 'empty cup', lit: false, text: 'The empty cup blocks it. The bulb is dark.' },
  { name: 'plain water', lit: false, text: 'Plain water blocks almost all of it. The bulb is dark.' },
  { name: 'salty water', lit: true, text: 'Salty water lets electricity through. The bulb is lit.' },
];

export const APP = {
  themeKey: 'cond-theme',
  steps: [
    { id: 'cover', title: 'Conductors and Insulators',
      copy: 'A bulb lights when electricity can travel a closed loop from the battery to the bulb and back. A conductor lets electricity pass. An insulator blocks it. Which is which?',
      scene: 'cover' },
    { id: 'key', title: 'Fill the gap', act: 'place', why: 'Put the key in first',
      copy: 'The loop has a gap, so the bulb is dark.',
      more: 'Electricity needs an unbroken path. Metals let it pass easily, so a metal key in the gap completes the path. Things that let electricity pass are called conductors.',
      question: 'key', scene: 'key' },
    { id: 'wood', title: 'Try the wooden spoon', act: 'place', why: 'Put the spoon in first',
      copy: 'Now try a wooden spoon in the same gap.',
      more: 'Wood blocks electricity. A thing that blocks electricity is called an insulator. Insulators are useful because they keep electricity where we want it.',
      question: 'wood', scene: 'wood' },
    { id: 'sort', title: 'Sort four things', act: 'slide', why: 'Slide through all four first', layout: 'mid',
      copy: 'Try a coin, an eraser, a paperclip and a comb, one at a time.',
      more: 'Metals such as copper, steel, aluminium and gold are conductors. Rubber, plastic, wood and glass are insulators. The material decides the result, not the size or the color.',
      question: 'sort', scene: 'sort' },
    { id: 'switch', title: 'A switch is a gap you can close', act: 'flip', why: 'Flip the switch first',
      copy: 'A light switch is a gap with a metal strip that swings in and out.',
      more: 'A switch does not make electricity. It opens or closes a gap in the loop. With the metal strip touching both sides the loop is closed. With the strip away, the loop is open.',
      question: 'switch', scene: 'switch' },
    { id: 'coat', title: 'Wires wear coats', act: 'send', why: 'Send electricity first',
      copy: 'A cable has strands of metal inside and a plastic coat outside.',
      more: 'Copper is a very good conductor and plastic is an excellent insulator, so cables use both. The copper carries electricity and the plastic coat keeps it in and keeps people safe.',
      question: 'coat', scene: 'coat' },
    { id: 'water', title: 'Water and safety', act: 'slide', why: 'Slide to salty water first', layout: 'mid',
      copy: 'Put an empty cup, then plain water, then salty water into the gap.',
      more: 'Plain, very clean water blocks electricity almost completely. Water with salt in it is a conductor. Skin is often a little salty and wet, so keep hands dry near plugs and sockets.',
      question: 'water', scene: 'water' },
    { id: 'transfer', title: 'A broken lantern', act: 'look', why: 'Open the lantern first', copy: 'A toy lantern will not light. Look inside to find out why.', scene: 'transferScene', transfer: true },
  ],

  makeScene(id) {
    if (id === 'cover') return {};
    if (id === 'sort') return { idx: 0, seen: [true, false, false, false, false] };
    if (id === 'water') return { idx: 0 };
    if (id === 'switch') return { on: false, flipped: false };
    if (id === 'coat') return { sent: false, phase: 0 };
    return { placed: false };
  },

  msg(s) {
    switch (s.id) {
      case 'key': return s.placed ? 'The key closes the loop. The bulb is lit.' : 'The loop has a gap. The bulb is dark.';
      case 'wood': return s.placed ? 'The wooden spoon is in the gap. The bulb stays dark.' : 'Same loop, same gap, same bulb.';
      case 'sort': { if (s.idx === 0) return 'The gap is open. The bulb is dark.'; const it = ITEMS[s.idx - 1]; return `${it.name[0].toUpperCase()}${it.name.slice(1)} in the gap: the bulb is ${it.lit ? 'lit' : 'dark'}.`; }
      case 'switch': return s.flipped ? (s.on ? 'The strip touches both sides. The loop is closed.' : 'The strip is swung away. The loop has a gap.') : 'A switch is a small gap in the loop.';
      case 'coat': return s.sent ? 'The electricity travels only in the metal.' : 'A cable has metal strands inside and a plastic coat outside.';
      case 'water': return WATER[s.idx].text;
      case 'transferScene': return s.done ? 'A square of cardboard sits in the gap. The lantern is dark.' : 'A toy lantern with a battery and a bulb.';
      default: return '';
    }
  },

  teachLabel: 'Show the facts',
  finale: {
    title: 'Conductor or insulator? Sorted.',
    lines: ['Conductors let electricity through: the key, the coin and the paperclip.', 'Insulators block it: the wooden spoon, the eraser and the plastic comb.'],
    button: 'All done', replay: 'Play again', art: '<svg viewBox="0 0 120 110"><circle cx="60" cy="48" r="46" fill="#ffd23f" opacity="0.28"/><circle cx="60" cy="48" r="28" fill="#ffd23f" stroke="#3b2d25" stroke-width="3"/><path d="M42 62 L51 36 L60 52 L69 36 L78 62" fill="none" stroke="#3b2d25" stroke-width="3" stroke-linejoin="round"/><rect x="48" y="76" width="24" height="14" fill="#98a1ab" stroke="#3b2d25" stroke-width="3"/><g stroke="#3b2d25" stroke-width="3" stroke-linecap="round"><path d="M60 2v10M18 14l7 7M102 14l-7 7M4 48h10M106 48h10"/></g></svg>',
  },

  dock(s, D) {
    const id = s.id;
    const lit = () => (id === 'key' ? s.placed : id === 'sort' ? (s.idx > 0 && ITEMS[s.idx - 1].lit) : id === 'switch' ? s.on : id === 'water' ? WATER[s.idx].lit : false);
    const sync = () => { s.playing = lit(); if (s.playing) { s.t = s.t || 0; D.start(); } };
    if (id === 'key') D.button(s.placed ? 'Take the key out' : 'Put the key in the gap', () => { s.placed = !s.placed; if (s.placed) s.done = true; sync(); });
    else if (id === 'wood') D.button(s.placed ? 'Take the spoon out' : 'Put the spoon in the gap', () => { s.placed = !s.placed; if (s.placed) s.done = true; });
    else if (id === 'sort') D.slider(0, 4, s.idx, 'Choose which thing is in the gap', (v) => { s.idx = v; s.seen[v] = true; if (s.seen.every(Boolean)) s.done = true; sync(); }, 'Pick an object');
    else if (id === 'switch') D.button(s.on ? 'Flip the switch off' : 'Flip the switch on', () => { s.on = !s.on; s.flipped = true; if (s.on) s.done = true; sync(); });
    else if (id === 'coat') D.button(s.sent ? 'Send it again' : 'Send electricity', () => { if (s.running) return; s.sent = true; s.running = true; s.phase = 0; s.t = 0; D.start(); });
    else if (id === 'water') D.slider(0, 3, s.idx, 'Choose what is in the gap', (v) => { s.idx = v; if (v === 3) s.done = true; sync(); }, 'Pick what goes in the gap');
    else if (id === 'transferScene') D.button('Open the lantern', () => { s.done = true; });
  },

  tick(s, dt) {
    if (s.id === 'coat') {
      s.phase += dt / 2.6;
      if (s.phase >= 1) { s.phase = 1; s.playing = false; s.running = false; s.done = true; }
    }
  },
  finish(s) { if (s.id === 'coat') { s.phase = 1; s.running = false; s.done = true; } },

  draw(s, box, H) {
    const ctx = H.ctx(), P = H.palette, dark = H.dark();
    const SW = H.SW();
    const ink = P.ink;
    const stroke = (w = 2) => { ctx.strokeStyle = ink; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; };
    const T0 = s.t || 0;
    const aw = SW - 24, ah = box.bandB - box.bandT - 8;

    function poly(pts, seed, w = 2.2) {
      ctx.save(); ctx.lineCap='round'; ctx.lineJoin='round'; ctx.beginPath(); ctx.moveTo(pts[0][0],pts[0][1]); for (let i=1;i<pts.length;i++) ctx.lineTo(pts[i][0],pts[i][1]);
      ctx.strokeStyle=ink; ctx.lineWidth=H.px?10:14; ctx.stroke(); ctx.strokeStyle=C.copper; ctx.lineWidth=H.px?6:9; ctx.stroke(); ctx.translate(-1.3,-1.6); ctx.strokeStyle='rgba(255,236,200,0.55)'; ctx.lineWidth=2; ctx.stroke(); ctx.translate(2.6,3.2); ctx.strokeStyle='rgba(60,20,0,0.28)'; ctx.lineWidth=2; ctx.stroke(); ctx.restore();
      stroke(w);
      for (let i = 0; i < pts.length - 1; i++) H.inkLine(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], seed + i * 3, 0.8);
    }
    function fillRect(x, y, w, h, col, seed) {
      ctx.save(); ctx.fillStyle = col; ctx.globalAlpha = 0.9; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1;
      stroke(1.8); H.inkLine(ctx, x, y, x + w, y, seed, 0.6); H.inkLine(ctx, x + w, y, x + w, y + h, seed + 1, 0.6);
      H.inkLine(ctx, x + w, y + h, x, y + h, seed + 2, 0.6); H.inkLine(ctx, x, y + h, x, y, seed + 3, 0.6); ctx.restore();
    }
    function bulb(x, y, r, lit) {
      ctx.save();
      if (lit) {
        const pu = 1 + 0.07 * Math.sin(T0 * 4); const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 2.4 * pu);
        g.addColorStop(0, 'rgba(255,210,63,0.55)'); g.addColorStop(1, 'rgba(255,210,63,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.4 * pu, 0, 7); ctx.fill();
        stroke(1.8);
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2; H.inkLine(ctx, x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.35, x + Math.cos(a) * r * 1.85, y + Math.sin(a) * r * 1.85, 200 + i, 0.4); }
      }
      { const gg = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); if (lit) { gg.addColorStop(0, '#fff3b0'); gg.addColorStop(1, C.lit); } else if (dark) { gg.addColorStop(0, '#4a4034'); gg.addColorStop(1, '#2c251d'); } else { gg.addColorStop(0, '#ffffff'); gg.addColorStop(1, '#e9e1d2'); } ctx.fillStyle = gg; }
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(x - r * 0.42, y - r * 0.4, r * 0.16, r * 0.3, 0.6, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(x + 2, y + r * 1.62 + 6, r * 0.9, 6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0)';
      stroke(2); H.inkCircle(ctx, x, y, r, 31, 0.9);
      // filament
      stroke(1.8); ctx.beginPath(); ctx.moveTo(x - r * 0.5, y + r * 0.5); ctx.lineTo(x - r * 0.25, y - r * 0.1); ctx.lineTo(x, y + r * 0.2); ctx.lineTo(x + r * 0.25, y - r * 0.1); ctx.lineTo(x + r * 0.5, y + r * 0.5); ctx.stroke();
      // base
      fillRect(x - r * 0.45, y + r * 0.95, r * 0.9, r * 0.55, C.steel, 40);
      ctx.restore();
    }
    function battery(x, y, h) {
      const w = h * 0.55;
      ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x + 4, y + h / 2 + 6, w * 0.75, 7, 0, 0, 7); ctx.fill(); ctx.restore();
      fillRect(x - w / 2, y - h / 2, w, h, C.copper, 50);
      ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(x - w / 2 + 5, y - h / 2 + 5, w * 0.16, h - 10); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(x + w / 2 - w * 0.22, y - h / 2 + 2, w * 0.2, h - 4); ctx.restore();
      fillRect(x - w * 0.22, y - h / 2 - h * 0.1, w * 0.44, h * 0.1, C.steel, 55);
      ctx.save(); stroke(2); ctx.beginPath();
      ctx.moveTo(x - w * 0.25, y - h * 0.25); ctx.lineTo(x + w * 0.25, y - h * 0.25); ctx.moveTo(x, y - h * 0.34); ctx.lineTo(x, y - h * 0.16);
      ctx.moveTo(x - w * 0.25, y + h * 0.25); ctx.lineTo(x + w * 0.25, y + h * 0.25); ctx.stroke(); ctx.restore();
    }
    // flow arrows along a polyline: small filled dots, evenly spaced
    function flow(pts, offset = 0) {
      let len = 0; const segs = [];
      for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); segs.push(l); len += l; }
      const step = 22; ctx.save(); ctx.fillStyle = C.lit; ctx.strokeStyle = ink; ctx.lineWidth = 1.2;
      for (let d = (offset % 1) * step; d < len; d += step) {
        let acc = 0, i = 0; while (i < segs.length - 1 && acc + segs[i] < d) { acc += segs[i]; i++; }
        const t = (d - acc) / segs[i];
        const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
        ctx.beginPath(); ctx.arc(x, y, 3.6, 0, 7); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }

    /* the loop: battery left, bulb right, gap at the bottom middle */
    function loop(o) {
      const w = Math.min(aw, ah * 1.4), h = Math.min(ah, w * (H.isPhone() && SW < 700 && ah > w ? 1.2 : 0.92));
      let bhh = Math.max(56, h * 0.4), brr = Math.max(16, Math.min(90, h * 0.2));
      { const k = Math.max(0.55, Math.min(1, (w - 48) / (3.5 * brr + bhh * 0.55))); bhh *= k; brr *= k; }
      const L = box.cx - w / 2 + bhh * 0.55 / 2 + 26, R = box.cx + w / 2 - brr * 2.5 - 4;
      const T = box.bandT + 8 + (ah - h) / 2 + h * 0.08, B = box.bandT + 8 + (ah - h) / 2 + h - h * 0.1;
      const gx = box.cx, gw = Math.max(46, w * 0.2);
      const br = brr;
      const bTop = (T + B) / 2 - bhh / 2 - bhh * 0.1;
      const bBot = (T + B) / 2 + bhh / 2;
      const bulbY = (T + B) / 2;
      { const bx0 = box.cx - w / 2 + 2, bx1 = box.cx + w / 2 - 2, by0 = Math.min(T, bTop) - 12, by1 = B + 20, ex = 9;
        ctx.save(); ctx.fillStyle = dark ? '#241d16' : '#c9b087'; ctx.fillRect(bx0, by0 + ex, bx1 - bx0, by1 - by0);
        ctx.fillStyle = dark ? '#33291f' : '#ead9b8'; ctx.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
        ctx.strokeStyle = dark ? 'rgba(255,255,255,0.05)' : 'rgba(120,80,30,0.13)'; ctx.lineWidth = 1.2; for (let gy = by0 + 14, k = 0; gy < by1 - 6; gy += 17, k++) { ctx.beginPath(); ctx.moveTo(bx0 + 6 + (k % 3) * 9, gy); ctx.bezierCurveTo(bx0 + (bx1 - bx0) * 0.3, gy - 3, bx0 + (bx1 - bx0) * 0.6, gy + 3, bx1 - 6 - (k % 2) * 14, gy); ctx.stroke(); }
        ctx.restore();
        stroke(2); H.inkLine(ctx, bx0, by0, bx1, by0, 400, 0.6); H.inkLine(ctx, bx1, by0, bx1, by1 + ex, 401, 0.6); H.inkLine(ctx, bx1, by1 + ex, bx0, by1 + ex, 402, 0.6); H.inkLine(ctx, bx0, by1 + ex, bx0, by0, 403, 0.6); H.inkLine(ctx, bx0, by1, bx1, by1, 404, 0.5); }
      battery(L, (T + B) / 2, bhh);
      const path1 = [[L, bTop], [L, T], [R, T], [R, bulbY - br * 0.92]];
      const path2 = [[R, bulbY + br * 1.42], [R, B], [gx + gw / 2, B]];
      const path3 = [[gx - gw / 2, B], [L, B], [L, bBot]];
      poly(path1, 60); poly(path2, 70); poly(path3, 80);
      bulb(R, bulbY, br, o.lit);
      // clips
      for (const sx of [-1, 1]) { fillRect(gx + sx * gw / 2 - 5, B - 9, 10, 18, C.steel, 90 + sx); }
      if (o.lit) {
        const full = [[L, bTop], [L, T], [R, T], [R, bulbY - br * 0.92], [R, bulbY + br * 1.42], [R, B], [gx + gw / 2, B], [gx - gw / 2, B], [L, B], [L, bBot]];
        const off0 = o.off || T0 * 0.5; flow([full[0], full[1], full[2], full[3]], off0);
        flow([full[4], full[5], full[6]], off0);
        flow([full[7], full[8], full[9]], off0);
      }
      H.noteRect('subject', L - 20, T - 6, R + br * 2, B + 14);
      (window.__gaps=window.__gaps||[]).push({w:Math.round(w),h:Math.round(h),gap:Math.round((R-br-(L+Math.max(56,h*0.4)*0.55/2))*10)/10,br:Math.round(br),bw:Math.round(Math.max(56,h*0.4)*0.55)});
      return { L, R, T, B, gx, gw, br, bw: bhh * 0.55, mid: (T + B) / 2 };
    }

    /* things that go in the gap, centered on (x, y) and spanning about gw */
    function drawThing(kind, x, y, gw) {
      ctx.save();
      const sw = gw + 6;
      if (kind === 'key') {
        fillRect(x - sw / 2, y - 6, sw, 12, C.gold, 110);
        ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(x + sw / 2 - 2, y - 14, 11, 0, 7); ctx.fill(); stroke(2); H.inkCircle(ctx, x + sw / 2 - 2, y - 14, 11, 111, 0.8);
        stroke(1.8); H.inkCircle(ctx, x + sw / 2 - 2, y - 14, 4, 112, 0.5);
        fillRect(x - sw / 2, y + 6, 8, 8, C.gold, 113);
      } else if (kind === 'spoon') {
        fillRect(x - sw / 2, y - 5, sw * 0.62, 10, C.wood, 120);
        ctx.fillStyle = C.wood; ctx.beginPath(); ctx.ellipse(x + sw * 0.28, y, sw * 0.22, 13, 0, 0, 7); ctx.fill();
        stroke(2); ctx.beginPath(); ctx.ellipse(x + sw * 0.28, y, sw * 0.22, 13, 0, 0, 7); ctx.stroke();
        stroke(1); H.inkLine(ctx, x - sw / 2 + 6, y - 1, x + sw * 0.1, y - 1, 121, 0.5);
      } else if (kind === 'coin') {
        ctx.fillStyle = C.copper; ctx.beginPath(); ctx.arc(x, y, gw * 0.3, 0, 7); ctx.fill(); stroke(2); H.inkCircle(ctx, x, y, gw * 0.3, 130, 0.8); H.inkCircle(ctx, x, y, gw * 0.2, 131, 0.5);
        fillRect(x - sw / 2, y - 3, sw / 2 - gw * 0.3, 6, C.copper, 132); fillRect(x + gw * 0.3, y - 3, sw / 2 - gw * 0.3, 6, C.copper, 133);
      } else if (kind === 'eraser') {
        fillRect(x - gw * 0.4, y - 13, gw * 0.8, 26, C.rubber, 140);
        fillRect(x - gw * 0.4, y - 13, gw * 0.22, 26, dark ? '#d8c6c0' : '#f4e2dc', 141);
      } else if (kind === 'clip') {
        stroke(3); ctx.beginPath(); const a = gw * 0.42;
        ctx.moveTo(x - a, y - 2); ctx.lineTo(x - a, y - 11); ctx.lineTo(x + a * 0.4, y - 11); ctx.lineTo(x + a * 0.4, y + 9); ctx.lineTo(x - a * 0.5, y + 9); ctx.lineTo(x - a * 0.5, y - 5);
        ctx.strokeStyle = C.steel; ctx.lineWidth = 4.2; ctx.stroke();
        fillRect(x - sw / 2, y - 2, 12, 5, C.steel, 150); fillRect(x + sw / 2 - 12, y - 2, 12, 5, C.steel, 151);
      } else if (kind === 'comb') {
        fillRect(x - gw * 0.42, y - 12, gw * 0.84, 10, C.plastic, 160);
        for (let i = 0; i < 7; i++) fillRect(x - gw * 0.4 + i * (gw * 0.8 / 6.5), y - 2, 4, 14, C.plastic, 165 + i);
      } else if (kind === 'cup') {
        stroke(2.4); ctx.beginPath(); ctx.moveTo(x - gw * 0.34, y - 20); ctx.lineTo(x - gw * 0.27, y + 16); ctx.lineTo(x + gw * 0.27, y + 16); ctx.lineTo(x + gw * 0.34, y - 20); ctx.stroke();
      } else if (kind === 'card') {
        fillRect(x - gw * 0.36, y - 16, gw * 0.72, 32, C.card, 180);
        stroke(1); H.inkLine(ctx, x - gw * 0.26, y - 4, x + gw * 0.26, y - 4, 181, 0.6); H.inkLine(ctx, x - gw * 0.26, y + 5, x + gw * 0.2, y + 5, 182, 0.6);
      }
      ctx.restore();
    }

    function drawCover() {
      const g = loop({ lit: false });
      H.noteRect('subject', g.L, g.T, g.R, g.B);
    }

    const id = s.id;
    { const tr = document.getElementById('tray'); if (tr && id !== 'sort') tr.hidden = true; }
    if (id === 'cover') { drawCover(); return; }

    if (id === 'key' || id === 'wood') {
      const lit = id === 'key' && s.placed;
      const g = loop({ lit });
      if (s.placed) drawThing(id === 'key' ? 'key' : 'spoon', g.gx, g.B, g.gw);
      return;
    }
    if (id === 'sort') {
      const it = s.idx > 0 ? ITEMS[s.idx - 1] : null;
      const g = loop({ lit: it ? it.lit : false });
      if (it) drawThing(it.id, g.gx, g.B, g.gw);
      { // results tray is HTML, outside the scene art
        let t = document.getElementById('tray');
        if (!t) { t = document.createElement('div'); t.id = 'tray'; t.setAttribute('aria-label', 'Results so far'); { const sc = document.getElementById('step-copy'); sc.parentNode.insertBefore(t, sc); } }
        const sig = ITEMS.map((m, i) => (s.seen[i + 1] ? (m.lit ? 'L' : 'D') : 'u')).join('');
        if (t.dataset.sig !== sig) { t.dataset.sig = sig; t.innerHTML = ''; ITEMS.forEach((m, i) => { const c = document.createElement('span'); const seen = s.seen[i + 1]; c.className = 'tray-chip ' + (seen ? (m.lit ? 'on' : 'off') : 'unseen'); c.textContent = m.name.split(' ')[1] + (seen ? (m.lit ? ' lit' : ' dark') : ''); t.appendChild(c); }); }
        t.hidden = false;
      }
      return;
    }
    if (id === 'switch') {
      // the gap is the switch: a hinge on the left clip and a strip that swings
      const g = loop({ lit: s.on });
      const x0 = g.gx - g.gw / 2, x1 = g.gx + g.gw / 2, y = g.B;
      ctx.save(); ctx.strokeStyle = C.gold; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x0, y);
      if (s.on) ctx.lineTo(x1, y); else ctx.lineTo(x0 + (x1 - x0) * 0.62, y - (x1 - x0) * 0.5);
      ctx.stroke();
      ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore();
      return;
    }
    if (id === 'water') {
      const w = WATER[s.idx];
      const g = loop({ lit: w.lit });
      if (s.idx > 0) drawThing('cup', g.gx, g.B, g.gw);
      if (s.idx > 1) {
        ctx.save(); ctx.fillStyle = s.idx === 3 ? C.salt : (dark ? '#4a5a60' : '#d7ecf3'); ctx.globalAlpha = 0.9;
        const wd = g.gw * 0.44;
        ctx.fillRect(g.gx - g.gw * 0.3, g.B - 6, g.gw * 0.6, 20); ctx.restore();
        if (s.idx === 3) { stroke(1.2); for (let i = 0; i < 4; i++) { const px = g.gx - 12 + i * 8, py = g.B + 2 + (i % 2) * 5; H.inkLine(ctx, px - 1.5, py, px + 1.5, py, 190 + i, 0.2); } }
      }
      return;
    }
    if (id === 'coat') {
      // a cable cut open: copper strands inside a plastic coat, drawn large
      const w = Math.min(aw, ah * 2.1), h = Math.min(ah * 0.7, w * 0.42);
      const x0 = box.cx - w / 2, y0 = box.bandT + 8 + (ah - h) / 2;
      const coat = dark ? '#7fb2d4' : C.plastic;
      ctx.save(); ctx.fillStyle = coat; ctx.globalAlpha = 0.85; ctx.fillRect(x0, y0, w, h); ctx.restore();
      stroke(2.2); H.inkLine(ctx, x0, y0, x0 + w, y0, 300, 0.8); H.inkLine(ctx, x0, y0 + h, x0 + w, y0 + h, 301, 0.8);
      H.inkLine(ctx, x0, y0, x0, y0 + h, 302, 0.8); H.inkLine(ctx, x0 + w, y0, x0 + w, y0 + h, 303, 0.8);
      const ch = h * 0.46, cy = y0 + h / 2;
      ctx.save(); ctx.fillStyle = C.copper; ctx.fillRect(x0 + 10, cy - ch / 2, w - 20, ch); ctx.restore();
      stroke(1.4);
      for (let i = 1; i < 4; i++) H.inkLine(ctx, x0 + 10, cy - ch / 2 + (ch * i) / 4, x0 + w - 10, cy - ch / 2 + (ch * i) / 4, 310 + i, 0.5);
      stroke(2); H.inkLine(ctx, x0 + 10, cy - ch / 2, x0 + w - 10, cy - ch / 2, 320, 0.6); H.inkLine(ctx, x0 + 10, cy + ch / 2, x0 + w - 10, cy + ch / 2, 321, 0.6);
      if (s.sent) {
        const ph = s.phase;
        ctx.save(); ctx.fillStyle = C.lit; ctx.strokeStyle = ink; ctx.lineWidth = 1.2;
        for (let i = 0; i < 7; i++) {
          const f = ((i / 7) + ph) % 1; const x = x0 + 18 + f * (w - 36);
          for (const yy of [cy - ch / 4, cy + ch / 4]) { ctx.beginPath(); ctx.arc(x, yy, 3.6, 0, 7); ctx.fill(); ctx.stroke(); }
        }
        ctx.restore();
      }
      H.noteRect('subject', x0, y0, x0 + w, y0 + h);
      return;
    }
    if (id === 'transferScene') {
      const g = loop({ lit: false });
      if (s.done) drawThing('card', g.gx, g.B, g.gw);
      return;
    }
  },
};
