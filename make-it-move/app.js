/* Make It Move: interface, playback, drawing, voice, sound. */
(function () {
  'use strict';
  var S = window.MIMScenes, P = window.MIMPhysics, M = window.MIMMatch;
  var n = S.fmt;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem('mim.' + k); localStorage.setItem('mim.' + k, v); } catch (e) { return null; } }

  var st = {
    screen: 'home', scene: null, ctx: null, params: {}, steps: [], i: 0, picked: null, mode: 'run', runs: [], marks: [], win: [0, 1],
    t: 0, running: false, finished: false, frozen: false, drawPts: [], refLine: null, dirty: true, lastTs: 0, lastT: 0, phase: null, touched: false
  };
  var canvas = $('stage'), g = canvas.getContext('2d'), wrap = $('stagewrap');
  var W = 300, H = 300, dpr = 1, C = {};

  /* ============ theme + sound ============ */
  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    ['ink', 'muted', 'line', 'accent', 'teal', 'earth', 'earthline', 'ball', 'force', 'halo', 'paper', 'bg'].forEach(function (k) { C[k] = cs.getPropertyValue('--' + k).trim(); });
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', C.bg);
    st.dirty = true;
  }
  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    store('theme', t);
    $('theme').setAttribute('aria-label', t === 'dark' ? 'Switch to light colors' : 'Switch to dark colors');
    $('themeIcon').setAttribute('d', t === 'dark'
      ? 'M12 7.5a4.5 4.5 0 100 9 4.5 4.5 0 000-9zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1'
      : 'M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z');
    var ic = $('themeIcon');
    if (t === 'dark') { ic.setAttribute('fill', 'none'); ic.setAttribute('stroke', 'currentColor'); ic.setAttribute('stroke-width', '2.2'); ic.setAttribute('stroke-linecap', 'round'); }
    else { ic.setAttribute('fill', 'currentColor'); ic.removeAttribute('stroke'); }
    readColors();
  }
  var audio = null, soundOn = false;
  function setSound(on) {
    soundOn = on; store('sound', on ? 'on' : 'off');
    var b = $('snd'); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', on ? 'Sound is on. Tap to turn off.' : 'Sound is off. Tap to turn on.');
    if (on) {
      try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); } catch (e) { audio = null; }
      sfx.tap();
    }
  }
  function tone(f0, f1, dur, type, vol, delay) {
    if (!soundOn || !audio) return;
    var t = audio.currentTime + (delay || 0), o = audio.createOscillator(), gn = audio.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn); gn.connect(audio.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  var sfx = {
    tap: function () { tone(520, 640, 0.07, 'triangle', 0.08); },
    thump: function (v) { tone(170, 60, 0.14, 'sine', Math.min(0.22, 0.03 + v * 0.02)); },
    good: function () { tone(660, 0, 0.12, 'triangle', 0.09); tone(880, 0, 0.18, 'triangle', 0.09, 0.1); },
    nope: function () { tone(240, 180, 0.2, 'sine', 0.08); },
    fin: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0, 0.35, 'triangle', 0.07, i * 0.11); }); }
  };

  /* ============ canvas ============ */
  function fit() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = wrap.clientWidth; H = wrap.clientHeight;
    if (!W || !H) return;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    st.dirty = true;
  }
  function view(run, leadX) {
    var b = run.bounds, bw = b.x1 - b.x0, bh = b.y1 - b.y0;
    var s = Math.min(W / bw, H / bh);
    var cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
    if (leadX != null) cx = Math.max(cx, leadX + 1.0);
    return { s: s, cx: cx, cy: cy,
      X: function (x) { return W / 2 + (x - cx) * s; },
      Y: function (y) { return H / 2 - (y - cy) * s; },
      wx: function (px) { return cx + (px - W / 2) / s; },
      wy: function (py) { return cy - (py - H / 2) / s; } };
  }
  function geomSig(r) { var l = r.line; if (!l) return 'none:' + JSON.stringify(r.meta[0].pivot); return l.length + ':' + l[0] + ':' + l[l.length >> 1] + ':' + l[l.length - 1] + ':' + (r.deco ? JSON.stringify(r.deco) : ''); }

  function halo(text, x, y, align, size) {
    g.font = '800 ' + (size || 13) + 'px ui-rounded, system-ui, sans-serif'; g.textAlign = align || 'center'; g.textBaseline = 'middle';
    g.lineWidth = 5; g.strokeStyle = C.paper; g.lineJoin = 'round'; g.strokeText(text, x, y);
    g.fillStyle = C.ink; g.fillText(text, x, y);
  }

  function drawGround(run, v, primary, color) {
    var l = run.line; if (!l) return;
    var pts = l.map(function (p) { return [v.X(p[0]), v.Y(p[1])]; });
    var b = run.bounds;
    if (!primary) {
      g.save(); g.setLineDash([7, 7]); g.lineWidth = 3; g.strokeStyle = color; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); pts.forEach(function (p, i) { i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); });
      g.stroke(); g.restore(); return;
    }
    var y0 = v.Y(0);
    // floor slab
    g.fillStyle = C.earth; g.fillRect(0, y0, W, H - y0 + 2);
    // line fill
    g.beginPath();
    var cliffL = l[0][0] > b.x0 + 0.05 && l[0][1] > 0.05;
    g.moveTo(cliffL ? pts[0][0] : -10, H + 4);
    if (cliffL) g.lineTo(pts[0][0], pts[0][1]); else g.lineTo(-10, pts[0][1]);
    pts.forEach(function (p) { g.lineTo(p[0], p[1]); });
    var last = pts[pts.length - 1];
    if (last[0] < W + 10) g.lineTo(W + 10, last[1]);
    g.lineTo(W + 10, H + 4); g.closePath(); g.fillStyle = C.earth; g.fill();
    // sand
    var d = run.deco || {};
    if (d.sand) {
      g.save(); g.beginPath();
      var started = false;
      l.forEach(function (p) { if (p[0] >= d.sand[0] && p[0] <= d.sand[1]) { var x = v.X(p[0]), y = v.Y(p[1]); started ? g.lineTo(x, y) : g.moveTo(x, y); started = true; } });
      g.lineWidth = Math.max(8, v.s * 0.2); g.strokeStyle = '#E8C06A'; g.lineCap = 'round'; g.stroke(); g.restore();
    }
    // ink line
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = 4.5;
    var ice = d.grit != null ? Math.max(0, Math.min(1, (d.grit - 0.08) / 0.5)) : null;
    g.strokeStyle = ice == null ? C.earthline : mixColor('#7FB9DC', C.earthline, ice);
    g.beginPath();
    if (cliffL) { g.moveTo(pts[0][0], y0); g.lineTo(pts[0][0], pts[0][1]); g.moveTo(-10, y0); g.lineTo(pts[0][0], y0); g.moveTo(pts[0][0], pts[0][1]); }
    else g.moveTo(-10, pts[0][1]);
    pts.forEach(function (p) { g.lineTo(p[0], p[1]); });
    if (last[0] < W + 10) g.lineTo(W + 10, last[1]);
    g.stroke();
    if (d.bumper != null) {
      g.lineWidth = Math.max(8, v.s * 0.22); g.strokeStyle = C.accent; g.beginPath(); g.moveTo(v.X(d.bumper) + 3, v.Y(0)); g.lineTo(v.X(d.bumper) + 3, v.Y(1.2)); g.stroke();
    }
    g.restore();
    // grit dots
    if (d.grit != null) {
      var cnt = Math.round(14 + d.grit * 70); g.fillStyle = C.earthline; g.globalAlpha = 0.45;
      for (var i = 0; i < cnt; i++) {
        var gx = ((i * 0.6180339) % 1) * W, gy = y0 + 36 + (((i * 0.7548776) % 1) * Math.max(4, Math.min(40, H - y0 - 42)));
        g.beginPath(); g.arc(gx, gy, 1.4 + d.grit * 1.6, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
    }
    if (run.ruler) {
      g.fillStyle = C.muted; g.strokeStyle = C.earthline; g.lineWidth = 1.5; g.globalAlpha = 0.9;
      var xa = Math.floor(v.wx(0)), xb = Math.ceil(v.wx(W));
      for (var m = Math.max(0, xa); m <= xb; m++) {
        var px = v.X(m); g.beginPath(); g.moveTo(px, y0 + 3); g.lineTo(px, y0 + 10); g.stroke();
        g.font = '700 11px ui-rounded, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
        if ((v.s > 26 || m % 2 === 0) && px + g.measureText(m + ' m').width / 2 <= W - 4 && px - g.measureText(m + ' m').width / 2 >= 4) g.fillText(m + ' m', px, y0 + 14);
      }
      g.globalAlpha = 1;
    }
  }
  function mixColor(a, b, t) {
    function p(c) { c = c.replace('#', ''); if (c.length === 3) c = c.replace(/(.)/g, '$1$1'); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; }
    var A = p(a), B = p(b.indexOf('#') === 0 ? b : '#6B5844');
    return 'rgb(' + A.map(function (v, i) { return Math.round(v + (B[i] - v) * t); }).join(',') + ')';
  }

  function drawBody(meta, fb, v, color, alpha, ghost, run) {
    var x = v.X(fb[0]), y = v.Y(fb[1]), r = meta.r * v.s;
    g.save(); g.globalAlpha = alpha;
    g.lineWidth = Math.max(2, v.s * 0.05); g.strokeStyle = C.ink; g.lineJoin = 'round';
    if (meta.kind === 'crate') {
      var h = r; g.fillStyle = ghost ? 'transparent' : '#D9A45E';
      rr(x - h, y - h, 2 * h, 2 * h, 5); if (!ghost) g.fill(); g.stroke();
      if (!ghost) { g.beginPath(); g.moveTo(x - h, y - h * 0.33); g.lineTo(x + h, y - h * 0.33); g.moveTo(x - h, y + h * 0.33); g.lineTo(x + h, y + h * 0.33); g.lineWidth = 1.6; g.globalAlpha = alpha * 0.6; g.stroke(); }
      if (color === C.teal) { g.globalAlpha = alpha; g.lineWidth = 3; g.strokeStyle = C.teal; rr(x - h, y - h, 2 * h, 2 * h, 5); g.stroke(); }
    } else if (meta.kind === 'cart') {
      var s = v.s, base = y + r, wr = 0.15 * s;
      g.fillStyle = color; if (ghost) g.fillStyle = 'transparent';
      rr(x - 0.62 * s, base - 0.42 * s, 1.24 * s, 0.2 * s, 4); if (!ghost) g.fill(); g.stroke();
      g.beginPath(); g.moveTo(x - 0.62 * s, base - 0.32 * s); g.lineTo(x - 0.86 * s, base - 0.72 * s); g.stroke();
      var nb = Math.round(run && run.deco ? run.deco.load : 1);
      if (!ghost) { for (var k = 0; k < nb; k++) { var col = k % 3, row = Math.floor(k / 3), bs = 0.26 * s; g.fillStyle = '#D9A45E'; rr(x - 0.55 * s + col * (bs + 2), base - 0.42 * s - bs - row * (bs + 1), bs, bs, 3); g.fill(); g.lineWidth = 1.6; g.stroke(); } }
      g.lineWidth = Math.max(2, s * 0.05);
      [-0.38, 0.38].forEach(function (dx) { g.beginPath(); g.arc(x + dx * s, base - wr, wr, 0, 7); g.fillStyle = ghost ? 'transparent' : C.ink; if (!ghost) g.fill(); g.stroke(); });
    } else {
      if (meta.kind === 'bob' && meta.pivot && !ghost) {
        g.beginPath(); g.moveTo(v.X(meta.pivot.x), v.Y(meta.pivot.y)); g.lineTo(x, y); g.lineWidth = 2.4; g.strokeStyle = C.ink; g.stroke(); g.lineWidth = Math.max(2, v.s * 0.05);
      }
      var sq = 0;
      if (!ghost && run) for (var ei = 0; ei < run.events.length; ei++) { var ev = run.events[ei]; if (ev.id === meta.id && ev.speed > 1.5 && Math.abs(st.t - ev.t) < 0.07) { sq = 0.2 * (1 - Math.abs(st.t - ev.t) / 0.07) * Math.min(1, ev.speed / 5); break; } }
      if (sq) { g.translate(x, y + r); g.scale(1 + sq, 1 - sq); g.translate(-x, -(y + r)); }
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = ghost ? 'transparent' : color; if (!ghost) g.fill(); g.strokeStyle = ghost ? color : C.ink; g.stroke();
      if (!ghost) {
        g.save(); g.translate(x, y); g.rotate(-fb[2]);
        g.strokeStyle = C.halo; g.lineWidth = Math.max(2, r * 0.22); g.lineCap = 'round';
        g.beginPath(); g.moveTo(-r * 0.62, 0); g.lineTo(r * 0.62, 0); g.stroke();
        g.fillStyle = C.halo; g.beginPath(); g.arc(r * 0.45, -r * 0.35, r * 0.13, 0, 7); g.fill();
        g.restore();
      }
    }
    g.restore();
  }
  function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  function arrow(v, a, color) {
    var x1 = v.X(a.x), y1 = v.Y(a.y), x2 = v.X(a.x + a.dx), y2 = v.Y(a.y + a.dy);
    var ang = Math.atan2(y2 - y1, x2 - x1), hd = 11;
    g.save(); g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2 - Math.cos(ang) * 6, y2 - Math.sin(ang) * 6); g.stroke();
    g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - hd * Math.cos(ang - 0.5), y2 - hd * Math.sin(ang - 0.5)); g.lineTo(x2 - hd * Math.cos(ang + 0.5), y2 - hd * Math.sin(ang + 0.5)); g.closePath(); g.fill();
    g.restore();
    if (a.label) {
      var side = a.side || 'right', lx = x2, ly = y2, al = 'left';
      if (side === 'right') { lx = x2 + 10; ly = y2 + 2; al = 'left'; }
      if (side === 'left') { lx = x2 - 10; ly = y2; al = 'right'; }
      if (side === 'mid') { lx = (x1 + x2) / 2; ly = y1 - 18; al = 'center'; }
      if (side === 'above') { lx = x2; ly = y2 - 16; al = 'center'; }
      halo(a.label, lx, ly, al, 13);
    }
  }

  function render() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H); g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
    if (!st.scene) return;
    if (st.mode === 'draw') return renderDraw();
    var runs = st.runs; if (!runs.length) return;
    var t = st.t, lead = null, run0 = runs[0];
    if (run0.follow && runs.length === 1) lead = P.frameAt(run0, t).b[0][0];
    var v = view(run0, lead);
    // grounds: primary first, others dashed
    drawGround(run0, v, true);
    var sig0 = geomSig(run0);
    for (var k = 1; k < runs.length; k++) if (geomSig(runs[k]) !== sig0) drawGround(runs[k], v, false, C.teal);
    // beam for pendulum
    var d0 = run0.deco || {};
    if (d0.beam) { g.fillStyle = C.earthline; rr(v.X(d0.beam[0]) - 1.4 * v.s, v.Y(d0.beam[1]) - 5 - 0.1 * v.s, 2.8 * v.s, 10 + 0.2 * v.s, 6); g.fill(); g.fillStyle = C.paper; g.beginPath(); g.arc(v.X(d0.beam[0]), v.Y(d0.beam[1]), 4, 0, 7); g.fill(); }
    var marks = st.marks || [];
    // ghosts first
    marks.forEach(function (m) {
      if (m.t !== 'ghosts') return;
      var from = m.from || 0, tt;
      for (tt = from; tt <= m.until + 1e-6 && tt <= t + 1e-6; tt += m.every) {
        runs.forEach(function (run, ri) { var fr = P.frameAt(run, tt); run.meta.forEach(function (mm, bi) { drawBody(mm, fr.b[bi], v, ri ? C.teal : C.ball, 0.4, true, run); }); });
      }
    });
    marks.forEach(function (m) {
      if (m.t === 'hline') {
        g.save(); g.setLineDash(m.dashed ? [6, 6] : []); g.strokeStyle = C.muted; g.lineWidth = 2.5; g.beginPath(); g.moveTo(v.X(m.x0), v.Y(m.y)); g.lineTo(v.X(m.x1), v.Y(m.y)); g.stroke(); g.restore();
      } else if (m.t === 'arrow') arrow(v, m, m.alt ? C.accent : C.force);
      else if (m.t === 'push' && t < m.until) {
        var bx = P.frameAt(run0, t).b[0][0], by = P.frameAt(run0, t).b[0][1];
        arrow(v, { x: bx - 1.55, y: by + 0.12, dx: 0.85, dy: 0, label: 'push', side: 'above' }, C.accent);
      }
    });
    // bodies (secondary first so primary is on top)
    for (var ri = runs.length - 1; ri >= 0; ri--) {
      var run = runs[ri], fr = P.frameAt(run, t);
      run.meta.forEach(function (mm, bi) { drawBody(mm, fr.b[bi], v, ri ? C.teal : C.ball, 1, false, run); });
    }
  }

  function renderDraw() {
    var run = { bounds: { x0: -1.2, x1: 7.2, y0: -0.9, y1: 5.3 } };
    var v = view(run);
    g.fillStyle = C.earth; g.fillRect(0, v.Y(0), W, H);
    g.strokeStyle = C.earthline; g.globalAlpha = 0.5; g.lineWidth = 3; g.setLineDash([2, 8]); g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, v.Y(0)); g.lineTo(W, v.Y(0)); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    if (st.refLine && !st.drawPts.length) {
      g.save(); g.setLineDash([7, 7]); g.lineWidth = 3; g.strokeStyle = C.teal; g.globalAlpha = 0.8; g.beginPath();
      st.refLine.forEach(function (p, i) { i ? g.lineTo(v.X(p[0]), v.Y(p[1])) : g.moveTo(v.X(p[0]), v.Y(p[1])); }); g.stroke(); g.restore();
    }
    if (!st.drawPts.length) {
      var t = (performance.now() / 900) % 1;
      g.strokeStyle = C.accent; g.lineWidth = 3; g.globalAlpha = 1 - t; g.beginPath(); g.arc(v.X(0.4), v.Y(3.7), 10 + t * 16, 0, 7); g.stroke(); g.globalAlpha = 1;
      g.fillStyle = C.accent; g.beginPath(); g.arc(v.X(0.4), v.Y(3.7), 7, 0, 7); g.fill();
      st.dirty = true;
    } else {
      var dp = st.drawPts;
      g.fillStyle = C.earth; g.beginPath(); g.moveTo(v.X(dp[0][0]), H + 4);
      dp.forEach(function (p) { g.lineTo(v.X(p[0]), v.Y(p[1])); });
      g.lineTo(v.X(dp[dp.length - 1][0]), H + 4); g.closePath(); g.fill();
      g.strokeStyle = C.earthline; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
      dp.forEach(function (p, i) { i ? g.lineTo(v.X(p[0]), v.Y(p[1])) : g.moveTo(v.X(p[0]), v.Y(p[1])); }); g.stroke();
    }
  }

  /* ============ playback loop ============ */
  function frame(ts) {
    var dt = Math.min(0.05, (ts - (st.lastTs || ts)) / 1000); st.lastTs = ts;
    if (st.screen === 'lab' && st.running) {
      st.lastT = st.t; st.t += dt;
      var end = st.win[1];
      if (st.t >= end) {
        st.t = end; st.running = false; st.finished = true;
        var cs = st.steps[st.i];
        if (cs && cs.type === 'finale') { var tok = st.i; setTimeout(function () { if (st.screen === 'lab' && st.steps[st.i] && st.steps[st.i].type === 'finale' && st.i === tok && !st.running) play(); }, 1500); }
        else $('replay').hidden = false;
      }
      st.runs.length && st.runs[0].events.forEach(function (e) { if (e.t > st.lastT && e.t <= st.t && e.speed > 0.8) sfx.thump(e.speed); });
      st.dirty = true; updateReadout();
    }
    if (st.dirty && st.screen === 'lab') { st.dirty = false; render(); }
    requestAnimationFrame(frame);
  }
  function play(from) {
    st.t = from != null ? from : st.win[0]; st.lastT = st.t; st.running = true; st.finished = false; st.frozen = false; $('replay').hidden = true; st.dirty = true;
  }
  function freeze() { st.t = st.win[0]; st.running = false; st.finished = false; st.frozen = true; $('replay').hidden = true; st.dirty = true; updateReadout(); }

  function updateReadout() {
    var r = $('readout'), run = st.runs[0];
    if (st.mode === 'draw' || !run) { r.textContent = ''; return; }
    var fr = P.frameAt(run, st.t), sp = Math.sqrt(fr.b[0][3] * fr.b[0][3] + fr.b[0][4] * fr.b[0][4]);
    var step = st.steps[st.i], html;
    if (step && step.type === 'finale' && st.scene.facts) { var fh = st.scene.facts(run.M).map(function (f) { return '<span class="fact">' + f + '</span>'; }).join(''); if (r.getAttribute('data-f') !== fh) { r.setAttribute('data-f', fh); r.innerHTML = fh; } return; }
    if (step && (step.type === 'try' || step.type === 'draw2')) html = '<span class="res solo">' + (st.scene.readout ? st.scene.readout(run.M) : '') + '</span>';
    else html = 'time <b>' + n(st.t) + ' s</b>' + '<span>speed <b>' + n(sp) + ' m/s</b></span>';
    r.innerHTML = html;
  }

  /* ============ screens ============ */
  function showHome(note) {
    st.screen = 'home'; st.running = false; st.scene = null;
    $('home').hidden = false; $('lab').hidden = true; $('back').hidden = true; $('title').textContent = '';
    $('homeNote').textContent = note || 'Say it, type it, or tap a picture.';
    $('go').hidden = !$('q').value.trim();
  }
  function buildChips() {
    var box = $('chips'); box.textContent = '';
    S.order.forEach(function (id, i) {
      var sc = S.scenes[id], b = el('button', 'chip' + (sc.draw ? ' draw' : ''), sc.chip);
      b.type = 'button'; b.dataset.id = id; b.style.animationDelay = (0.05 * i) + 's';
      b.addEventListener('click', function () { sfx.tap(); startScene(id); });
      box.appendChild(b);
    });
  }
  function submitPhrase(text) {
    text = (text || '').trim(); if (!text) return;
    var m = M.match(text), mb = $('maybe'); mb.textContent = ''; mb.hidden = true;
    if (m.id && !m.confident && m.ranked.length >= 1) {
      $('homeNote').textContent = 'Did you mean one of these?';
      m.ranked.slice(0, 2).forEach(function (id) { var b = el('button', 'chip', S.scenes[id].chip); b.type = 'button'; b.addEventListener('click', function () { sfx.tap(); startScene(id); }); mb.appendChild(b); });
      mb.hidden = false; return;
    }
    if (!m.id && m.ranked.length) {
      $('homeNote').textContent = 'Hmm, did you mean one of these?';
      m.ranked.slice(0, 2).forEach(function (id) { var b = el('button', 'chip', S.scenes[id].chip); b.type = 'button'; b.addEventListener('click', function () { sfx.tap(); startScene(id); }); mb.appendChild(b); });
      mb.hidden = false; return;
    }
    if (!m.id) {
      $('homeNote').textContent = 'Hmm, I don\u2019t know that one yet. Try one of these.';
      var chips = $('chips').children; Array.prototype.forEach.call(chips, function (c) { c.classList.add('pop'); setTimeout(function () { c.classList.remove('pop'); }, 1600); });
      sfx.nope(); return;
    }
    sfx.tap(); startScene(m.id);
  }

  function startScene(id, opts) {
    var sc = S.scenes[id];
    st.scene = sc; st.params = S.defaults(sc); st.ctx = S.makeContext(sc, function () { return st.params; });
    st.screen = 'lab'; $('home').hidden = true; $('lab').hidden = false; $('back').hidden = false; $('title').textContent = sc.title;
    st.i = 0; st.steps = [];
    fit(); readColors();
    if (sc.draw) { enterDraw1(); }
    else { st.steps = sc.script(st.ctx).filter(function (s) { return !s.when || s.when(); }); goStep(0); }
    $('q').blur();
  }

  function setSay(text, cls) {
    var s = $('text'); s.textContent = text; s.className = 'say' + (cls ? ' ' + cls : '');
    s.style.animation = 'none'; void s.offsetWidth; s.style.animation = '';
  }
  function clearDock() { $('dock').textContent = ''; $('ctl').hidden = true; $('confetti').textContent = ''; }
  function setProgress() { $('progbar').style.width = (st.steps.length ? Math.round(100 * (st.i + 1) / st.steps.length) : 6) + '%'; }
  function nextBtn(label) {
    var b = el('button', 'big', label || 'Next'); b.type = 'button'; b.addEventListener('click', function () { sfx.tap(); next(); });
    setTimeout(function () { if (b.isConnected) b.classList.add('nudge'); }, 3800); return b;
  }
  function val(x) { return typeof x === 'function' ? x() : x; }

  function refreshStep() {
    var step = st.steps[st.i]; if (!step) return;
    st.runs = step.runs(); st.marks = step.marks ? step.marks() : [];
    var w = step.window ? val(step.window) : [0, st.runs[0].duration];
    st.win = w;
  }

  function goStep(i) {
    st.i = i; var step = st.steps[i]; st.picked = null; st.touched = false; st.mode = 'run'; canvas.className = '';
    $('replay').hidden = true;
    clearDock(); setProgress();
    wrap.classList.remove('dim'); wrap.classList.remove('enter'); void wrap.offsetWidth; wrap.classList.add('enter');
    if (step.type === 'draw2') return enterDraw2(step);
    refreshStep();
    var dock = $('dock');
    if (step.type === 'predict') {
      setSay(val(step.say));
      step.opts.forEach(function (o) {
        var b = el('button', 'big alt', o.label); b.type = 'button'; b.addEventListener('click', function () { pick(o); }); dock.appendChild(b);
      });
      freeze(); wrap.classList.add('dim');
    } else if (step.type === 'try') {
      setSay(val(step.say));
      var sp = st.scene.params[step.param], sl = $('slider');
      sl.min = sp.min; sl.max = sp.max; sl.step = sp.step; sl.value = st.params[step.param]; $('lo').textContent = sp.lo; $('hi').textContent = sp.hi;
      $('ctl').hidden = false; sl.setAttribute('aria-label', sp.label);
      play();
    } else if (step.type === 'finale') {
      setSay(val(step.say), 'fin'); $('progbar').style.width = '100%';
      var row = el('div', 'fin-row'); var b = el('button', 'big', 'Try another'); b.type = 'button';
      b.addEventListener('click', function () { sfx.tap(); showHome(); });
      var again = el('button', 'link', 'Play it again'); again.type = 'button'; again.addEventListener('click', function () { sfx.tap(); goStep(0); });
      row.appendChild(b); row.appendChild(again); dock.appendChild(row);
      play(); celebrate(); sfx.fin();
    } else {
      setSay(val(step.say)); dock.appendChild(nextBtn());
      if (step.frozen != null) freeze(); else play();
    }
    updateReadout();
  }
  function pick(o) {
    var step = st.steps[st.i], ans = step.answerFn ? step.answerFn() : step.answer, ok = o.id === ans;
    st.picked = o.id; wrap.classList.remove('dim'); var dock = $('dock'); dock.textContent = '';
    setSay((ok ? 'Yes! ' : 'Not this time. ') + (step.revealFn ? step.revealFn() : step.reveal));
    ok ? sfx.good() : sfx.nope();
    dock.appendChild(nextBtn()); play();
  }
  function next() { if (st.i < st.steps.length - 1) goStep(st.i + 1); }
  function back() {
    if (st.screen !== 'lab') return;
    if (st.phase === 'draw1' || st.i === 0) return showHome();
    goStep(st.i - 1);
  }
  function celebrate() {
    var box = $('confetti'); box.textContent = '';
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var cols = [C.ball, C.teal, '#E8B93E', C.force];
    for (var i = 0; i < 22; i++) {
      var d = el('i'); d.style.left = (4 + Math.random() * 92) + '%'; d.style.background = cols[i % cols.length];
      d.style.animationDelay = (Math.random() * 0.7) + 's'; d.style.setProperty('--dx', ((Math.random() - 0.5) * 60) + 'px'); d.style.width = d.style.height = (8 + Math.random() * 8) + 'px';
      box.appendChild(d);
    }
  }

  /* try-step slider */
  $('slider').addEventListener('input', function (e) {
    var step = st.steps[st.i]; if (!step || step.type !== 'try') return;
    st.params[step.param] = parseFloat(e.target.value);
    refreshStep(); play();
    if (!st.touched) { st.touched = true; $('dock').appendChild(nextBtn()); }
    updateReadout();
  });
  $('replay').addEventListener('click', function () { play(); });
  canvas.addEventListener('click', function () { if (st.mode === 'run' && !st.frozen && st.finished) play(); });

  /* ============ sketch (draw your own hill) ============ */
  function enterDraw1() {
    st.phase = 'draw1'; st.mode = 'draw'; st.drawPts = []; st.refLine = null; st.running = false; canvas.className = 'drawing';
    clearDock(); $('progbar').style.width = '6%';
    setSay('Draw a hill with your finger. Start on the left, and drag to the right.');
    st.runs = []; $('readout').textContent = ''; st.dirty = true;
  }
  function enterDraw2(step) {
    st.phase = 'draw2'; st.drawPts = []; var sk = st.ctx.sk;
    st.refLine = sk.a.line; setSay(step.say);
    if (sk.b) { st.mode = 'run'; canvas.className = ''; st.runs = [sk.b]; st.marks = []; st.win = [0, sk.b.duration]; $('dock').appendChild(nextBtn()); play(); updateReadout(); }
    else { st.mode = 'draw'; canvas.className = 'drawing'; st.runs = []; $('readout').textContent = ''; st.dirty = true; }
  }
  function strokeToPts() {
    var p = st.drawPts.slice();
    if (p.length > 1 && p[p.length - 1][0] < p[0][0]) p.reverse();
    return p;
  }
  var drawing = false;
  function ptr(e) {
    var rc = canvas.getBoundingClientRect(), v = view({ bounds: { x0: -1.2, x1: 7.2, y0: -0.9, y1: 5.3 } });
    var x = v.wx(e.clientX - rc.left), y = v.wy(e.clientY - rc.top);
    return [Math.max(-0.9, Math.min(7.0, x)), Math.max(0.05, Math.min(4.9, y))];
  }
  canvas.addEventListener('pointerdown', function (e) {
    if (st.mode !== 'draw') return;
    drawing = true; canvas.setPointerCapture(e.pointerId); st.drawPts = [ptr(e)]; st.dirty = true;
    if (st.phase === 'draw1') { $('dock').textContent = ''; }
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!drawing) return;
    var p = ptr(e), l = st.drawPts[st.drawPts.length - 1];
    if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 0.06) { st.drawPts.push(p); st.dirty = true; }
  });
  function endStroke() {
    if (!drawing) return; drawing = false;
    var pts = strokeToPts(), span = pts.length > 1 ? Math.abs(pts[pts.length - 1][0] - pts[0][0]) : 0;
    if (pts.length < 4 || span < 1.2) { st.drawPts = []; setSay(st.phase === 'draw1' ? 'A little longer, please. Draw from the left to the right.' : 'A little longer, please. Draw from the left to the right.'); st.dirty = true; return; }
    if (st.phase === 'draw1') {
      st.drawPts = pts; setSay('Nice hill! Ready to roll a ball down it?');
      var b = el('button', 'big', 'Roll the ball!'); b.type = 'button';
      b.addEventListener('click', function () {
        sfx.tap(); st.params.points = pts; st.ctx.sk.a = st.ctx.get({});
        st.steps = st.scene.script(st.ctx).filter(function (s) { return !s.when || s.when(); }); st.phase = null; goStep(0);
      });
      $('dock').textContent = ''; $('dock').appendChild(b);
    } else if (st.phase === 'draw2') {
      st.params.points = pts; st.ctx.sk.b = st.ctx.get({});
      st.mode = 'run'; canvas.className = ''; st.runs = [st.ctx.sk.b]; st.marks = []; st.win = [0, st.ctx.sk.b.duration]; st.drawPts = [];
      var dk = $('dock'); if (!dk.children.length) dk.appendChild(nextBtn());
      play(); updateReadout();
    }
  }
  canvas.addEventListener('pointerup', endStroke);
  canvas.addEventListener('pointercancel', endStroke);

  /* ============ voice ============ */
  var Rec = window.SpeechRecognition || window.webkitSpeechRecognition, rec = null, listening = false;
  function setupMic() {
    if (!Rec) return;
    $('mic').hidden = false;
    $('mic').addEventListener('click', function () {
      if (listening) { try { rec.stop(); } catch (e) { } return; }
      try {
        rec = new Rec(); rec.lang = navigator.language || 'en-US'; rec.interimResults = true; rec.maxAlternatives = 1; rec.continuous = false;
        var got = '';
        rec.onstart = function () { listening = true; $('mic').classList.add('on'); $('q').placeholder = 'Listening\u2026'; $('homeNote').textContent = 'Say what you want to see move.'; };
        rec.onresult = function (ev) {
          got = ''; for (var i = 0; i < ev.results.length; i++) got += ev.results[i][0].transcript;
          $('q').value = got; $('go').hidden = !got.trim();
        };
        rec.onerror = function (ev) {
          if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed' || ev.error === 'audio-capture' || ev.error === 'language-not-supported') {
            $('mic').hidden = true; $('homeNote').textContent = 'Typing works great too.'; $('q').focus();
          } else if (ev.error === 'no-speech') { $('homeNote').textContent = 'I didn\u2019t hear anything. Tap the mic and try again, or type it.'; }
        };
        rec.onend = function () {
          listening = false; $('mic').classList.remove('on'); $('q').placeholder = 'ball rolling down a hill';
          if (got.trim()) setTimeout(function () { submitPhrase($('q').value); }, 200);
        };
        rec.start();
      } catch (e) { $('mic').hidden = true; }
    });
  }

  /* ============ wiring ============ */
  $('ask').addEventListener('submit', function (e) { e.preventDefault(); submitPhrase($('q').value); });
  $('q').addEventListener('input', function () { $('maybe').hidden = true; $('maybe').textContent = ''; $('go').hidden = !$('q').value.trim(); $('homeNote').textContent = 'Say it, type it, or tap a picture.'; });
  $('back').addEventListener('click', function () { sfx.tap(); back(); });
  $('theme').addEventListener('click', function () { setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); });
  $('snd').addEventListener('click', function () { setSound(!soundOn); });
  window.addEventListener('keydown', function (e) {
    if (st.screen !== 'lab' || /INPUT|TEXTAREA/.test((e.target.tagName || '')) && e.target.type !== 'range') return;
    if (e.key === 'ArrowRight') { var nb = $('dock').querySelector('.big'); if (nb && $('dock').children.length === 1 && nb.textContent === 'Next') { nb.click(); e.preventDefault(); } }
    else if (e.key === 'ArrowLeft') { back(); e.preventDefault(); }
  });
  if (window.ResizeObserver) new ResizeObserver(function () { fit(); }).observe(wrap); else window.addEventListener('resize', fit);

  /* ============ boot ============ */
  var savedTheme = store('theme') === 'dark' ? 'dark' : 'light';
  setTheme(savedTheme);
  if (store('sound') === 'on') { soundOn = true; $('snd').setAttribute('aria-pressed', 'true'); $('snd').setAttribute('aria-label', 'Sound is on. Tap to turn off.'); /* audio starts on first tap */ document.addEventListener('pointerdown', function once() { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); } catch (e) { } document.removeEventListener('pointerdown', once); }); }
  buildChips(); setupMic(); showHome();
  requestAnimationFrame(frame);

  // Deep link used for sharing and checks: #scene=pendulum&step=2
  function deep() {
    var h = {}; location.hash.replace(/^#/, '').split('&').forEach(function (p) { var kv = p.split('='); if (kv[0]) h[kv[0]] = kv[1]; });
    if (h.theme) setTheme(h.theme);
    if (h.scene && S.scenes[h.scene]) {
      startScene(h.scene);
      if (S.scenes[h.scene].draw && h.step != null) { st.ctx.sk.a = st.ctx.get({}); st.steps = st.scene.script(st.ctx).filter(function (s) { return !s.when || s.when(); }); st.phase = null; }
      if (h.step != null && st.steps.length) {
        var i = Math.min(parseInt(h.step, 10) || 0, st.steps.length - 1); goStep(i);
        if (h.pick && st.steps[i].type === 'predict') { var s = st.steps[i], ans = s.answerFn ? s.answerFn() : s.answer; pick(s.opts.filter(function (o) { return h.pick === 'right' ? o.id === ans : o.id !== ans; })[0]); }
        if (h.t != null) { st.running = false; st.t = parseFloat(h.t); st.finished = true; st.dirty = true; updateReadout(); }
      }
    }
  }
  if (location.hash.length > 1) deep();
  window.addEventListener('hashchange', function () { if (location.hash.length > 1) deep(); });
  window.__mim = { st: st, goStep: goStep, startScene: startScene, submitPhrase: submitPhrase, match: M.match };
})();
