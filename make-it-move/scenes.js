/* Make It Move: the scene palette. Every scene is built on the same physics core.
   Every number a lesson says is read from a recorded run of that core. */
(function (root) {
  'use strict';
  var P = root.MIMPhysics;
  var G = P.G;

  /* ---------- small helpers ---------- */
  function n(x, dp) {
    var v = (dp == null ? 1 : dp);
    var s = (Math.round(x * Math.pow(10, v)) / Math.pow(10, v)).toFixed(v);
    if (/^-0(\.0+)?$/.test(s)) s = s.slice(1);
    return s;
  }
  function softplus(z, k) { return k * Math.log(1 + Math.exp(z / k)); }
  function lineToSegs(line, props) {
    var out = [];
    for (var i = 0; i < line.length - 1; i++) {
      var s = { x1: line[i][0], y1: line[i][1], x2: line[i + 1][0], y2: line[i + 1][1] };
      if (props) for (var k in props) s[k] = props[k];
      out.push(s);
    }
    return out;
  }
  function yOnLine(line, x) {
    if (x <= line[0][0]) return line[0][1];
    for (var i = 0; i < line.length - 1; i++) {
      var a = line[i], b = line[i + 1];
      if (x >= a[0] && x <= b[0] && b[0] > a[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
    }
    return line[line.length - 1][1];
  }
  function bodyY(run, i, bi) { return run.frames[i].b[bi || 0][1]; }
  function bodyX(run, i, bi) { return run.frames[i].b[bi || 0][0]; }
  function idx(run, t) { var i = Math.round(t * run.fps); return Math.max(0, Math.min(run.frames.length - 1, i)); }
  function firstIndex(run, pred, from) {
    for (var i = from || 0; i < run.frames.length; i++) if (pred(run.frames[i], i)) return i;
    return -1;
  }
  function hits(run, minSpeed) { return run.events.filter(function (e) { return e.type === 'hit' && e.speed >= (minSpeed || 0.5); }); }
  function pathLen(run, t0, t1) {
    var s = 0, a = idx(run, t0), b = idx(run, t1);
    for (var i = a + 1; i <= b; i++) {
      var dx = bodyX(run, i) - bodyX(run, i - 1), dy = bodyY(run, i) - bodyY(run, i - 1);
      s += Math.sqrt(dx * dx + dy * dy);
    }
    return s;
  }
  var B_STD = { x0: -1.2, x1: 7.2, y0: -0.9, y1: 5.3 };

  var scenes = {};

  /* =====================================================================
     1. BALL ROLLING DOWN A HILL
     ===================================================================== */
  scenes['ball-hill'] = {
    id: 'ball-hill', title: 'Ball rolling down a hill', chip: 'Ball down a hill',
    blurb: 'A ball, a hill, and gravity.',
    params: { height: { label: 'Hill height', min: 1.0, max: 3.0, step: 0.1, def: 2.2, lo: 'Low', hi: 'High' } },
    build: function (p) {
      var H = p.height, run = 5.0, k = 0.22, line = [], x;
      for (x = 0; x <= 7.21; x += 0.1) line.push([x, softplus(H * (run - x) / run, k)]);
      var segs = lineToSegs(line, { drag: 0.08 });
      segs.forEach(function (s) { if (s.x1 >= 5.6) s.drag = 1.0; });
      segs.push({ x1: 0, y1: H + 4, x2: 0, y2: H, drag: 0 });
      segs.push({ x1: 7.0, y1: 0, x2: 7.0, y2: 2, e: 0.05, drag: 0 });
      var x0 = 0.4;
      return {
        segs: segs, line: line, duration: 6.5, bounds: { x0: -1.2, x1: 7.2, y0: -0.9, y1: 4.6 },
        deco: { sand: [5.6, 7.0], bumper: 7.0 },
        bodies: [{ id: 'ball', kind: 'ball', x: x0, y: softplus(H * (run - x0) / run, k) + 0.36 + 0.02, r: 0.36, m: 1, rolling: true, e: 0.2, mu: 0.6 }]
      };
    },
    measure: function (run) {
      var r = 0.36, y0 = bodyY(run, 0), ymin = 1e9, i;
      for (i = 0; i < run.frames.length; i++) ymin = Math.min(ymin, bodyY(run, i));
      var iB = firstIndex(run, function (f) { return f.b[0][1] <= ymin + 0.05 && f.b[0][0] > 3; });
      var tB = run.frames[iB].t, vB = P.speed(run.frames[iB]);
      var gap = [pathLen(run, 0, 0.5), pathLen(run, 0.5, 1.0), pathLen(run, 1.0, 1.5)];
      var s = 0.1, xs = bodyX(run, 0);
      var slope = (yOnLine(run.line, xs + s) - yOnLine(run.line, xs - s)) / (2 * s); // dy/dx, negative downhill
      var theta = Math.atan(-slope);
      return {
        h: y0 - ymin, tB: tB, vB: vB, gap: gap, v1: P.speedAt(run, 1.0),
        theta: theta, x0: xs, y0: y0, yFlat: ymin,
        a: (P.speedAt(run, 1.2) - P.speedAt(run, 0.3)) / 0.9
      };
    },
    facts: function (M) { return ['drop ' + n(M.h) + ' m', 'bottom ' + n(M.vB) + ' m/s', n(M.tB) + ' s down']; },
    readout: function (M) { return 'bottom speed ' + n(M.vB) + ' m/s'; },
    script: function (c) {
      var A = c.get({}), M = A.M;
      var gentle = c.get({ height: 1.0 }), steep = c.get({ height: 3.0 });
      var gm = 0.2;
      return [
        { type: 'watch', runs: function () { return [c.get(c.params())]; },
          say: function () {
            var m = c.get(c.params()).M;
            return 'Ready? Let go! At the top the ball is standing still. By the bottom it moves at ' + n(m.vB) + ' m/s. That means ' + n(m.vB) + ' meters every second.';
          } },
        { type: 'watch', runs: function () { return [c.get(c.params())]; },
          marks: function () { return [{ t: 'ghosts', every: 0.5, until: c.get(c.params()).M.tB }]; },
          say: function () {
            var g = c.get(c.params()).M.gap;
            return 'Why does it start slow and finish fast? Look at the stamps, one every half second. The gaps are ' + n(g[0]) + ' m, then ' + n(g[1]) + ' m, then ' + n(g[2]) + ' m. Same half second, bigger gap each time. It keeps getting faster.';
          } },
        { type: 'watch', frozen: 0, runs: function () { return [c.get(c.params())]; },
          marks: function () {
            var m = c.get(c.params()).M, th = m.theta;
            return [
              { t: 'arrow', x: m.x0, y: m.y0, dx: 0, dy: -G * gm, label: 'gravity', side: 'right' },
              { t: 'arrow', x: m.x0, y: m.y0, dx: G * Math.sin(th) * Math.cos(th) * gm, dy: -G * Math.sin(th) * Math.sin(th) * gm, label: 'down the slope', side: 'right', alt: true }
            ];
          },
          say: 'What makes it speed up? Gravity: a pull that tugs everything toward the ground. The hill is in the way, so only the part of the pull that points down the slope can make the ball go.' },
        { type: 'predict', runs: function () { return [steep, gentle]; },
          say: 'The hill is in the way, so its slope must matter. Two hills, one ball each. Coral ball: steep hill. Teal ball: gentle hill. Which ball speeds up faster?',
          opts: [{ id: 'gentle', label: 'Gentle hill' }, { id: 'steep', label: 'Steep hill' }],
          answer: steep.M.a > gentle.M.a ? 'steep' : 'gentle',
          reveal: 'After one second, the steep ball moves at ' + n(steep.M.v1) + ' m/s. The gentle ball moves at ' + n(gentle.M.v1) + ' m/s. On a steeper hill, more of gravity\u2019s pull points down the slope.' },
        { type: 'try', param: 'height', runs: function () { return [c.get(c.params())]; },
          say: 'The slope decides how fast it speeds up. What does the height decide? Drag the slider to make the hill taller or shorter. Watch the number.',
          readout: function (m) { return 'bottom speed ' + n(m.vB) + ' m/s'; } },
        { type: 'watch', runs: function () { return [steep, gentle]; },
          say: 'Start ' + n(gentle.M.h) + ' m above the bottom: the ball reaches ' + n(gentle.M.vB) + ' m/s. Start ' + n(steep.M.h) + ' m above: ' + n(steep.M.vB) + ' m/s. The higher it starts, the longer gravity pulls it on the way down, so the faster it finishes.' },
        { type: 'finale', runs: function () { return [c.get(c.params())]; },
          say: 'Gravity pulls, the slope steers, and the higher you start, the faster you finish. That is every slide, every sledge run, every bike ride down a hill.' }
      ];
    }
  };

  /* =====================================================================
     2. DROP AND BOUNCE
     ===================================================================== */
  scenes['drop-bounce'] = {
    id: 'drop-bounce', title: 'Drop and bounce', chip: 'Drop and bounce',
    blurb: 'Let go of a ball and watch it hop.',
    params: {
      height: { label: 'Drop height', min: 1.5, max: 4.0, step: 0.1, def: 3.0, lo: 'Low', hi: 'High' },
      bounce: { label: 'Springiness', min: 0.3, max: 0.9, step: 0.05, def: 0.7, lo: 'Dead', hi: 'Springy' }
    },
    build: function (p) {
      var line = [[-2, 0], [9, 0]];
      return {
        segs: lineToSegs(line, { drag: 0 }), line: line, duration: 14, bounds: { x0: 0.6, x1: 5.4, y0: -0.9, y1: 5.3 },
        bodies: [{ id: 'ball', kind: 'ball', x: 3.0, y: p.height + 0.36, r: 0.36, m: 1, rolling: false, e: p.bounce, mu: 0.5 }]
      };
    },
    measure: function (run) {
      var r = 0.36, H = bodyY(run, 0) - r;
      var ev = hits(run, 0.8);
      var tF = ev[0].t, vI = ev[0].speed;
      var v = [0.1, 0.2, 0.3, 0.4].map(function (t) { return P.speedAt(run, t); });
      var apex = [];
      for (var k = 0; k < ev.length; k++) {
        var a = idx(run, ev[k].t), b = k + 1 < ev.length ? idx(run, ev[k + 1].t) : run.frames.length - 1, mx = 0;
        for (var i = a; i <= b; i++) mx = Math.max(mx, bodyY(run, i) - r);
        apex.push(mx);
      }
      var tRest = ev[ev.length - 1].t;
      var tail = 0;
      for (var j = run.frames.length - 61; j < run.frames.length; j++) tail = Math.max(tail, bodyY(run, j) - r);
      return {
        H: H, tF: tF, vI: vI, v: v, gain: (v[3] - v[0]) / 3, apex: apex, h1: apex[0] || 0, tRest: tRest,
        bounces: ev.length - 1, resting: tail < 0.03, y0: bodyY(run, 0), x: bodyX(run, 0)
      };
    },
    facts: function (M) { return ['fell ' + n(M.H) + ' m', 'hit at ' + n(M.vI) + ' m/s', 'first hop ' + n(M.h1) + ' m']; },
    readout: function (M) { return 'first hop ' + n(M.h1) + ' m'; },
    script: function (c) {
      var A = function () { return c.get(c.params()); };
      return [
        { type: 'watch', runs: function () { return [A()]; }, window: function () { return [0, A().M.tF + 0.3]; },
          say: function () { var m = A().M; return 'The ball is ' + n(m.H) + ' m up. Let go! Something pulls it straight down: gravity. It reaches the floor after ' + n(m.tF, 2) + ' s.'; } },
        { type: 'predict', runs: function () { return [A()]; }, window: function () { return [0, A().M.tF]; },
          marks: function () { return [{ t: 'ghosts', every: 0.1, until: A().M.tF }]; },
          say: 'While it falls, does the ball keep the same speed, or does its speed change?',
          opts: [{ id: 'same', label: 'Same speed' }, { id: 'faster', label: 'Faster and faster' }],
          answerFn: function () { var v = A().M.v; return (v[1] > v[0] && v[2] > v[1] && v[3] > v[2]) ? 'faster' : 'same'; },
          revealFn: function () {
            var m = A().M;
            return 'Speed after 0.1 s: ' + n(m.v[0]) + ' m/s. After 0.2 s: ' + n(m.v[1]) + '. After 0.3 s: ' + n(m.v[2]) + '. After 0.4 s: ' + n(m.v[3]) + '. It gains about ' + n(m.gain) + ' m/s every tenth of a second, because gravity never stops pulling.';
          } },
        { type: 'watch', runs: function () { return [A()]; },
          marks: function () { var m = A().M; return [{ t: 'hline', y: m.y0, x0: m.x - 0.9, x1: m.x + 0.9, dashed: true }]; },
          say: function () {
            var m = A().M;
            return 'Gravity kept adding speed, so it hits the floor at ' + n(m.vI) + ' m/s. The ball squashes a little, like pressing a spring, then pushes back up. The first hop only reaches ' + n(m.h1) + ' m, lower than the ' + n(m.H) + ' m it fell from.';
          } },
        { type: 'try', param: 'bounce', runs: function () { return [A()]; },
          say: 'The squash stores the hit and pushes it back. What if the ball is springier? Change it, and watch how high the first hop goes.',
          readout: function (m) { return 'first hop ' + n(m.h1) + ' m'; } },
        { type: 'predict', runs: function () { return [A()]; },
          say: 'The first hop was lower than the drop. Will this ball keep bouncing forever?',
          opts: [{ id: 'forever', label: 'Forever' }, { id: 'stops', label: 'It will stop' }],
          answerFn: function () { return A().M.resting ? 'stops' : 'forever'; },
          revealFn: function () {
            var m = A().M, a = m.apex.slice(0, 3).map(function (v) { return n(v, 2) + ' m'; }).join(', then ');
            return 'Every hop is lower: ' + a + '. Each squash uses up a little of the ball\u2019s motion. ' + (m.resting ? 'By ' + n(m.tRest) + ' s it lies still.' : 'It is still hopping when the time runs out.');
          } },
        { type: 'finale', runs: function () { return [A()]; },
          say: 'Gravity pulls it down and adds speed, the floor pushes it back, and every squash takes a little away. That is why a dropped ball hops lower and lower.' }
      ];
    }
  };

  /* =====================================================================
     3. FRICTION SLIDE
     ===================================================================== */
  scenes['friction'] = {
    id: 'friction', title: 'Sliding and friction', chip: 'Slide and stop',
    blurb: 'Shove a crate across the floor.',
    params: { mu: { label: 'Floor', min: 0.08, max: 0.8, step: 0.02, def: 0.3, lo: 'Slippery', hi: 'Grippy' } },
    build: function (p) {
      var line = [[-2, 0], [12, 0]];
      return {
        segs: lineToSegs(line, { mu: p.mu, drag: 0 }), line: line, duration: 6, bounds: { x0: -0.9, x1: 5.0, y0: -1.6, y1: 1.9 }, ruler: true,
        deco: { grit: p.mu },
        bodies: [{ id: 'crate', kind: 'crate', x: 0.0, y: 0.36, vx: 2.5, r: 0.36, m: 1, rolling: false, e: 0, mu: p.mu }]
      };
    },
    measure: function (run) {
      var v0 = P.speed(run.frames[0]);
      var iS = firstIndex(run, function (f, i) { return i > 2 && P.speed(f) < 0.02; });
      if (iS < 0) iS = run.frames.length - 1;
      var T = run.frames[iS].t, dist = bodyX(run, iS) - bodyX(run, 0);
      var q = [0, 0.25, 0.5, 0.75].map(function (f) { return P.speedAt(run, T * f); });
      return { v0: v0, T: T, dist: dist, q: q, drop: (q[0] - q[3]) / 3, x0: bodyX(run, 0), xEnd: bodyX(run, iS) };
    },
    facts: function (M) { return ['shove ' + n(M.v0) + ' m/s', 'slid ' + n(M.dist) + ' m', 'stopped in ' + n(M.T) + ' s']; },
    readout: function (M) { return 'slides ' + n(M.dist) + ' m'; },
    script: function (c) {
      var A = function () { return c.get(c.params()); };
      var ice = c.get({ mu: 0.08 }), rough = c.get({ mu: 0.6 });
      return [
        { type: 'watch', runs: function () { return [A()]; },
          say: function () { var m = A().M; return 'A shove sends the crate off at ' + n(m.v0) + ' m/s. Nobody pushes it again, yet it stops after ' + n(m.dist) + ' m, ' + n(m.T) + ' s later.'; } },
        { type: 'watch', frozen: 0, runs: function () { return [A()]; },
          marks: function () { var m = A().M; return [{ t: 'arrow', x: m.x0 + 0.25, y: 1.0, dx: -(0.12 * G * c.params().mu * 1.8), dy: 0, label: 'friction', side: 'mid' }]; },
          say: 'What stopped it? The floor. When two surfaces rub, like your hands on a cold day, the rubbing pulls against the sliding. That pull is called friction.' },
        { type: 'predict', runs: function () { return [rough, ice]; },
          say: 'Friction pulls against the slide, so the floor must matter. Two floors, one crate each. Coral crate: grippy floor. Teal crate: slippery floor. Which crate stops in fewer meters?',
          opts: [{ id: 'slippery', label: 'Slippery floor' }, { id: 'grippy', label: 'Grippy floor' }],
          answer: rough.M.dist < ice.M.dist ? 'grippy' : 'slippery',
          reveal: 'Grippy floor: ' + n(rough.M.dist) + ' m. Slippery floor: ' + n(ice.M.dist) + ' m. More grip means more pull against the slide, so it stops sooner.' },
        { type: 'try', param: 'mu', runs: function () { return [A()]; },
          say: 'The grip sets how fast it stops. Change the floor, from slippery to grippy, and watch how far the crate slides.',
          readout: function (m) { return 'slides ' + n(m.dist) + ' m'; } },
        { type: 'watch', runs: function () { return [A()]; },
          marks: function () { return [{ t: 'ghosts', every: A().M.T / 4, until: A().M.T }]; },
          say: function () {
            var m = A().M;
            return 'Does it slow down slowly at first, then suddenly stop? I checked its speed four times, spaced evenly through the slide: ' + n(m.q[0]) + ', ' + n(m.q[1]) + ', ' + n(m.q[2]) + ', ' + n(m.q[3]) + ' m/s. It loses about ' + n(m.drop) + ' m/s each time. Friction pulls the same all the way, so the speed melts away evenly.';
          } },
        { type: 'finale', runs: function () { return [A()]; },
          say: 'Rubbing surfaces pull against sliding. Grippier floor, shorter slide. That is why brakes have rough pads and ice rinks are smooth.' }
      ];
    }
  };

  /* =====================================================================
     4. PENDULUM
     ===================================================================== */
  scenes['pendulum'] = {
    id: 'pendulum', title: 'Pendulum', chip: 'Swinging pendulum',
    blurb: 'A ball on a string.',
    params: { length: { label: 'String length', min: 1.0, max: 3.4, step: 0.1, def: 2.0, lo: 'Short', hi: 'Long' } },
    build: function (p) {
      var px = 3.0, py = 4.9, L = p.length, th = 0.6;
      return {
        segs: [], line: null, duration: 12, bounds: { x0: 0.2, x1: 5.8, y0: 0.7, y1: 5.3 }, deco: { beam: [px, py] },
        bodies: [{ id: 'bob', kind: 'bob', x: px - L * Math.sin(th), y: py - L * Math.cos(th), r: 0.36, m: 1, rolling: false, e: 0, mu: 0, airDrag: 0.02, pivot: { x: px, y: py, len: L } }]
      };
    },
    measure: function (run) {
      var pv = run.meta[0].pivot, up = [], i;
      for (i = 1; i < run.frames.length; i++) {
        var a = bodyX(run, i - 1) - pv.x, b = bodyX(run, i) - pv.x;
        if (a < 0 && b >= 0) up.push(run.frames[i].t);
      }
      var T = up.length >= 2 ? (up[up.length - 1] - up[0]) / (up.length - 1) : NaN;
      var vmax = 0, tv = 0, iE = firstIndex(run, function (f, k) { return k > 12 && f.b[0][3] <= 0; });
      var jEnd = idx(run, T);
      for (i = 0; i <= jEnd; i++) { var s = P.speed(run.frames[i]); if (s > vmax) { vmax = s; tv = i; } }
      var xAtMax = bodyX(run, tv) - pv.x;
      return { T: T, vmax: vmax, tvmax: run.frames[tv].t, xAtMax: xAtMax, vext: P.speed(run.frames[iE]), tExt: run.frames[iE].t, L: pv.len, px: pv.x, py: pv.y, x0: bodyX(run, 0), y0: bodyY(run, 0) };
    },
    facts: function (M) { return ['one swing ' + n(M.T) + ' s', 'fastest ' + n(M.vmax) + ' m/s', 'string ' + n(M.L) + ' m']; },
    readout: function (M) { return 'one swing ' + n(M.T) + ' s'; },
    script: function (c) {
      var A = function () { return c.get(c.params()); };
      var sh = c.get({ length: 1.0 }), lg = c.get({ length: 3.2 });
      return [
        { type: 'watch', runs: function () { return [A()]; }, window: function () { return [0, A().M.T * 2 + 0.2]; },
          say: function () { var m = A().M; return 'A ball on a string, let go from the side. It swings across and back. One full trip there and back takes ' + n(m.T) + ' s. That time has a name: the period.'; } },
        { type: 'watch', frozen: 0, runs: function () { return [A()]; },
          marks: function () {
            var m = A().M, th = Math.atan2(m.px - m.x0, m.py - m.y0), gm = 0.12;
            var ten = G * Math.cos(th) * gm, ux = (m.px - m.x0) / m.L, uy = (m.py - m.y0) / m.L;
            return [
              { t: 'arrow', x: m.x0, y: m.y0, dx: 0, dy: -G * gm, label: 'gravity', side: 'right' },
              { t: 'arrow', x: m.x0, y: m.y0, dx: ux * ten, dy: uy * ten, label: 'string', side: 'left', alt: true }
            ];
          },
          say: 'Why does it swing at all? Gravity pulls the ball down. The string will not stretch, so the ball cannot fall straight. It has to curve around. Think of a playground swing.' },
        { type: 'predict', runs: function () { return [A()]; }, window: function () { return [0, A().M.T * 1.5]; },
          say: 'The string bends the fall into a swing. Where is the ball moving fastest?',
          opts: [{ id: 'bottom', label: 'At the bottom' }, { id: 'ends', label: 'At the ends' }],
          answerFn: function () { var m = A().M; return Math.abs(m.xAtMax) < 0.25 * m.L ? 'bottom' : 'ends'; },
          revealFn: function () {
            var m = A().M;
            return 'At the bottom: ' + n(m.vmax) + ' m/s. At the far end of the swing it stops for a moment: ' + n(m.vext) + ' m/s. The ball has been falling the whole way down, so it has gathered the most speed there.';
          } },
        { type: 'predict', runs: function () { return [lg, sh]; }, window: function () { return [0, lg.M.T * 1.2]; },
          say: 'What sets how long a swing takes? Two strings. Coral ball: long string. Teal ball: short string. Which ball swings back and forth quicker?',
          opts: [{ id: 'short', label: 'Short string' }, { id: 'long', label: 'Long string' }],
          answer: sh.M.T < lg.M.T ? 'short' : 'long',
          reveal: 'Short string: ' + n(sh.M.T) + ' s per swing. Long string: ' + n(lg.M.T) + ' s. The ball on the long string has a bigger curve to travel, so each swing takes longer.' },
        { type: 'try', param: 'length', runs: function () { return [A()]; }, window: function () { return [0, A().M.T * 2]; },
          say: 'A longer string means a longer path to travel. Change the string length, and watch the time for one swing.',
          readout: function (m) { return 'one swing ' + n(m.T) + ' s'; } },
        { type: 'finale', runs: function () { return [A()]; },
          say: 'Gravity pulls, the string steers, and a longer string means a slower swing. That steady swing is why pendulum clocks can keep time.' }
      ];
    }
  };

  /* =====================================================================
     5. PUSH A CART
     ===================================================================== */
  var PUSH = 3, PUSH_T = 1.5;
  scenes['push-cart'] = {
    id: 'push-cart', title: 'Pushing a cart', chip: 'Push a cart',
    blurb: 'A steady push on a cart.',
    params: { mass: { label: 'Load', min: 1, max: 5, step: 0.5, def: 2, lo: 'Light', hi: 'Heavy' } },
    build: function (p) {
      var line = [[-40, 0], [120, 0]];
      return {
        segs: lineToSegs(line, { mu: 0.01, drag: 0 }), line: line, duration: 8, bounds: { x0: -0.8, x1: 5.0, y0: -1.6, y1: 2.2 }, ruler: true, follow: true,
        deco: { load: p.mass },
        bodies: [{ id: 'cart', kind: 'cart', x: 0.5, y: 0.3, r: 0.3, m: p.mass, rolling: false, e: 0, mu: 0.01,
          force: function (t) { return t < PUSH_T ? [PUSH, 0] : [0, 0]; } }]
      };
    },
    measure: function (run) {
      var x0 = bodyX(run, 0), vEnd = P.speedAt(run, PUSH_T);
      return {
        tp: PUSH_T, vEnd: vEnd, v05: P.speedAt(run, 0.5), v10: P.speedAt(run, 1.0), vc: P.speedAt(run, PUSH_T + 1.0),
        dPush: bodyX(run, idx(run, PUSH_T)) - x0, x0: x0
      };
    },
    facts: function (M) { return ['pushed ' + n(M.tp) + ' s', 'reached ' + n(M.vEnd) + ' m/s', 'rolled ' + n(M.dPush) + ' m']; },
    readout: function (M) { return 'speed after the push ' + n(M.vEnd) + ' m/s'; },
    script: function (c) {
      var A = function () { return c.get(c.params()); };
      var li = c.get({ mass: 1 }), hv = c.get({ mass: 5 });
      return [
        { type: 'watch', runs: function () { return [A()]; },
          marks: function () { return [{ t: 'push', until: PUSH_T }]; },
          say: function () { var m = A().M; return 'A steady push on the cart for ' + n(m.tp) + ' s, like pushing a shopping trolley. Then hands off. Its speed ends up at ' + n(m.vEnd) + ' m/s.'; } },
        { type: 'watch', runs: function () { return [A()]; }, window: function () { return [0, PUSH_T + 0.1]; },
          marks: function () { return [{ t: 'ghosts', every: 0.5, until: PUSH_T }, { t: 'push', until: PUSH_T }]; },
          say: function () {
            var m = A().M;
            return 'Half a second in, the cart moves at ' + n(m.v05) + ' m/s. After one second: ' + n(m.v10) + ' m/s. At the end of the push: ' + n(m.vEnd) + ' m/s. A push is a force, and a force that keeps pushing keeps adding speed.';
          } },
        { type: 'predict', runs: function () { return [A()]; }, marks: function () { return [{ t: 'push', until: PUSH_T }]; },
          say: 'A push adds speed while it lasts. At ' + n(PUSH_T) + ' s the push stops. What does the cart do?',
          opts: [{ id: 'stops', label: 'Stops right away' }, { id: 'rolls', label: 'Keeps rolling' }],
          answerFn: function () { var m = A().M; return m.vc > 0.5 * m.vEnd ? 'rolls' : 'stops'; },
          revealFn: function () {
            var m = A().M;
            return 'It keeps rolling. It moves at ' + n(m.vEnd) + ' m/s when the push stops, and still ' + n(m.vc) + ' m/s one second later. Only the wheels rubbing a tiny bit, which is friction, slows it down.';
          } },
        { type: 'predict', runs: function () { return [hv, li]; }, window: [0, PUSH_T + 0.1], marks: function () { return [{ t: 'push', until: PUSH_T }]; },
          say: 'With no push, nothing new is added. What does the load change? Same push on two carts. Coral cart: heavy load. Teal cart: light load. Which cart is moving faster when the push ends?',
          opts: [{ id: 'light', label: 'Light cart' }, { id: 'heavy', label: 'Heavy cart' }],
          answer: li.M.vEnd > hv.M.vEnd ? 'light' : 'heavy',
          reveal: 'Light cart: ' + n(li.M.vEnd) + ' m/s. Heavy cart: ' + n(hv.M.vEnd) + ' m/s. The more stuff a cart is made of, its mass, the harder it is to speed up.' },
        { type: 'try', param: 'mass', runs: function () { return [A()]; },
          marks: function () { return [{ t: 'push', until: PUSH_T }]; },
          say: 'A heavier load is harder to speed up. Change the load on the cart, and watch the speed after the push.',
          readout: function (m) { return 'speed after the push ' + n(m.vEnd) + ' m/s'; } },
        { type: 'finale', runs: function () { return [A()]; },
          say: 'A push adds speed for as long as it lasts, and a heavier thing needs more push for the same speed. That is why it is easy to start a skateboard and hard to start a bus.' }
      ];
    }
  };

  /* =====================================================================
     6. RAMP LAUNCH
     ===================================================================== */
  var TABLE = 2.0, EDGE = 4.0;
  scenes['ramp-launch'] = {
    id: 'ramp-launch', title: 'Ramp launch', chip: 'Ramp launch',
    blurb: 'Roll off the edge and fly.',
    params: { rise: { label: 'Start height', min: 0.8, max: 2.2, step: 0.1, def: 1.4, lo: 'Low', hi: 'High' } },
    build: function (p) {
      var line = [], x, rise = p.rise, k = 0.18;
      for (x = 0; x <= EDGE + 0.001; x += 0.1) line.push([x, TABLE + softplus(rise * (3.2 - x) / 3.2, k)]);
      line.push([EDGE, 0]);
      for (x = EDGE + 0.1; x <= 12; x += 0.5) line.push([x, 0]);
      var segs = lineToSegs(line, { drag: 0.05 });
      segs.push({ x1: 0, y1: TABLE + rise + 4, x2: 0, y2: TABLE + rise, drag: 0 });
      var x0 = 0.45;
      return {
        segs: segs, line: line, duration: 4.5, bounds: { x0: -0.8, x1: 8.0, y0: -0.9, y1: 5.3 }, deco: { edge: EDGE, table: TABLE },
        bodies: [{ id: 'ball', kind: 'ball', x: x0, y: TABLE + softplus(rise * (3.2 - x0) / 3.2, k) + 0.38, r: 0.36, m: 1, rolling: true, e: 0.25, mu: 0.6 }]
      };
    },
    measure: function (run) {
      var iL = firstIndex(run, function (f) { return f.b[0][0] >= EDGE; });
      var tL = run.frames[iL].t, vL = P.speed(run.frames[iL]);
      var ev = hits(run, 0.8).filter(function (e) { return e.t > tL && e.x > EDGE; })[0];
      var tHit = ev.t, tF = tHit - tL;
      var offs = [0.15, 0.3, 0.45].map(function (d) { var f = P.frameAt(run, tL + d); return { vx: f.b[0][3], vy: -f.b[0][4] }; });
      return {
        tL: tL, vL: vL, tF: tF, dist: ev.x - EDGE, x: offs, tHit: tHit, xHit: ev.x,
        y0: bodyY(run, 0), x0: bodyX(run, 0)
      };
    },
    facts: function (M) { return ['left at ' + n(M.vL) + ' m/s', 'flew ' + n(M.tF, 2) + ' s', 'landed ' + n(M.dist) + ' m out']; },
    readout: function (M) { return 'lands ' + n(M.dist) + ' m from the edge'; },
    script: function (c) {
      var A = function () { return c.get(c.params()); };
      var lo = c.get({ rise: 0.8 }), hi = c.get({ rise: 2.2 });
      return [
        { type: 'watch', runs: function () { return [A()]; },
          say: function () { var m = A().M; return 'Down the ramp, along the table, and off the edge! It leaves at ' + n(m.vL) + ' m/s, flies for ' + n(m.tF, 2) + ' s, and lands ' + n(m.dist) + ' m from the edge.'; } },
        { type: 'watch', runs: function () { return [A()]; }, window: function () { var m = A().M; return [Math.max(0, m.tL - 0.6), m.tHit + 0.3]; },
          marks: function () { var m = A().M; return [{ t: 'ghosts', every: 0.1, from: m.tL, until: m.tHit }]; },
          say: 'The moment it leaves the table, nothing holds it up. Gravity keeps pulling it down while the ball keeps travelling forward. Together, that bends its path into a curve, like a skateboarder jumping off a ledge.' },
        { type: 'predict', runs: function () { return [A()]; }, window: function () { var m = A().M; return [Math.max(0, m.tL - 0.4), m.tHit + 0.2]; },
          say: 'The path curves because of two things working together. While the ball is in the air, what happens to its forward speed?',
          opts: [{ id: 'faster', label: 'Faster' }, { id: 'same', label: 'Stays the same' }, { id: 'slower', label: 'Slower' }],
          answerFn: function () { var x = A().M.x; var a = x[0].vx, b = x[2].vx; return Math.abs(b - a) < 0.04 * Math.abs(a) ? 'same' : (b > a ? 'faster' : 'slower'); },
          revealFn: function () {
            var x = A().M.x;
            return 'Forward speed at three moments in the air: ' + n(x[0].vx) + ', ' + n(x[1].vx) + ', ' + n(x[2].vx) + ' m/s. Nothing pushes it forward or back, so it stays about the same. Its downward speed is what keeps growing: ' + n(x[0].vy) + ', ' + n(x[1].vy) + ', ' + n(x[2].vy) + ' m/s.';
          } },
        { type: 'predict', runs: function () { return [hi, lo]; },
          say: 'Gravity pulls the same on both balls. What changes with a higher start? Two ramps. Coral ball: starts high. Teal ball: starts low. Where does the high ball land: closer to the edge, or farther?',
          opts: [{ id: 'closer', label: 'Closer' }, { id: 'farther', label: 'Farther' }],
          answer: hi.M.dist > lo.M.dist ? 'farther' : 'closer',
          reveal: 'Low start: ' + n(lo.M.dist) + ' m from the edge. High start: ' + n(hi.M.dist) + ' m. Time in the air: ' + n(lo.M.tF, 2) + ' s and ' + n(hi.M.tF, 2) + ' s, nearly the same, because both fall the same height. More speed at the edge, same time to fly, so it goes farther.' },
        { type: 'try', param: 'rise', runs: function () { return [A()]; },
          say: 'More speed at the edge, same time in the air. Change where the ball starts on the ramp, and watch where it lands.',
          readout: function (m) { return 'lands ' + n(m.dist) + ' m from the edge'; } },
        { type: 'finale', runs: function () { return [A()]; },
          say: 'Forward speed carries it on, gravity pulls it down, and together they draw a curve. A kicked football and a leaping cat fly the same way.' }
      ];
    }
  };

  /* =====================================================================
     7. SKETCH: draw your own hill
     ===================================================================== */
  function sketchLine(points) {
    // points: [[x,y]...] in world meters, drawn left to right
    var pts = [points[0]], i;
    for (i = 1; i < points.length; i++) if (points[i][0] > pts[pts.length - 1][0] + 0.12) pts.push(points[i]);
    if (pts.length < 2) pts.push([pts[0][0] + 1, pts[0][1]]);
    for (var pass = 0; pass < 2; pass++) {
      var sm = [pts[0]];
      for (i = 1; i < pts.length - 1; i++) sm.push([pts[i][0], (pts[i - 1][1] + pts[i][1] * 2 + pts[i + 1][1]) / 4]);
      sm.push(pts[pts.length - 1]);
      pts = sm;
    }
    var line = [];
    var left = -1.2, right = 7.2;
    if (pts[0][0] > left) line.push([left, pts[0][1]]);
    pts.forEach(function (q) { line.push(q); });
    if (pts[pts.length - 1][0] < right) line.push([right, pts[pts.length - 1][1]]);
    return line;
  }
  scenes['sketch'] = {
    id: 'sketch', title: 'Draw your own hill', chip: 'Draw my own hill',
    blurb: 'Draw a hill and roll a ball down it.',
    draw: true,
    params: { points: { hidden: true, def: [[0.2, 3.6], [1.4, 3.0], [2.8, 1.4], [4.2, 0.4], [5.4, 0.5], [6.4, 0.9]] } },
    build: function (p) {
      var line = sketchLine(p.points), r = 0.36;
      var segs = lineToSegs(line, { drag: 0.08 });
      var first = line.filter(function (q) { return q[0] >= p.points[0][0] - 0.001; })[0] || line[0];
      var x0 = first[0] + 0.1, yTop = yOnLine(line, x0);
      segs.push({ x1: -1.2, y1: line[0][1] + 5, x2: -1.2, y2: line[0][1], drag: 0 });
      var lastY = line[line.length - 1][1];
      segs.push({ x1: 7.2, y1: lastY, x2: 7.2, y2: lastY + 3, e: 0.05, drag: 0 });
      return {
        segs: segs, line: line, duration: 9, bounds: { x0: -1.2, x1: 7.2, y0: -0.9, y1: 5.3 },
        bodies: [{ id: 'ball', kind: 'ball', x: x0, y: yTop + r + 0.03, r: r, m: 1, rolling: true, e: 0.2, mu: 0.6 }]
      };
    },
    measure: function (run) {
      var r = 0.36, i, lineMin = 1e9;
      run.line.forEach(function (q) { lineMin = Math.min(lineMin, q[1]); });
      var hs = bodyY(run, 0) - r - lineMin;
      var vmax = 0, im = 0, ymin = 1e9;
      for (i = 0; i < run.frames.length; i++) {
        var s = P.speed(run.frames[i]); if (s > vmax) { vmax = s; im = i; }
        ymin = Math.min(ymin, bodyY(run, i));
      }
      var hAt = bodyY(run, im) - r - lineMin;
      var yAt = bodyY(run, im), top = yAt, itop = im;
      var iStop = firstIndex(run, function (f, k) { return k > im && P.speed(f) < 0.05; });
      if (iStop < 0) iStop = run.frames.length - 1;
      for (i = im; i <= iStop; i++) if (bodyY(run, i) > top) { top = bodyY(run, i); itop = i; }
      var climb = top - yAt;
      return {
        hS: hs, vmax: vmax, tvmax: run.frames[im].t, hAt: hAt, drop: bodyY(run, 0) - ymin,
        climb: climb, hasClimb: climb >= 0.25, vtop: P.speed(run.frames[itop]), x0: bodyX(run, 0), y0: bodyY(run, 0), lineMin: lineMin
      };
    },
    facts: function (M) { return ['drop ' + n(M.drop) + ' m', 'top speed ' + n(M.vmax) + ' m/s', 'after ' + n(M.tvmax) + ' s']; },
    readout: function (M) { return 'top speed ' + n(M.vmax) + ' m/s'; },
    script: function (c) {
      // c.sk = {a: run, b: run|null}; steps read them lazily
      var A = function () { return c.sk.a; };
      var steps = [
        { type: 'watch', runs: function () { return [A()]; },
          say: function () { var m = A().M; return 'Your hill! The ball starts ' + n(m.hS) + ' m above the lowest part of your line. Its top speed is ' + n(m.vmax) + ' m/s.'; } },
        { type: 'predict', runs: function () { return [A()]; },
          say: 'Gravity pulls it down your hill. When do you think the ball was moving fastest: near the top of the hill, or low down?',
          opts: [{ id: 'top', label: 'Near the top' }, { id: 'low', label: 'Low down' }],
          answerFn: function () { var m = A().M; return m.hAt < 0.4 * m.hS ? 'low' : 'top'; },
          revealFn: function () {
            var m = A().M;
            return 'Top speed, ' + n(m.vmax) + ' m/s, came ' + n(m.tvmax) + ' s after letting go, when the ball was ' + n(m.hAt) + ' m above the lowest point. It started ' + n(m.hS) + ' m up. Gravity keeps adding speed on the way down, so low down is where it has gathered the most.';
          } }
      ];
      steps.push({ type: 'watch', when: function () { return A().M.hasClimb; }, runs: function () { return [A()]; },
        say: function () { var m = A().M; return 'And going back up? Gravity pulls against the ball now. It climbed ' + n(m.climb) + ' m and slowed from ' + n(m.vmax) + ' m/s to ' + n(m.vtop) + ' m/s.'; } });
      steps.push({ type: 'draw2',
        say: 'The more it falls, the more speed it gathers. Draw a different hill, taller or steeper. The ball rolls the moment you lift your finger.',
        runs: function () { return c.sk.b ? [c.sk.b] : [A()]; },
        readout: function (m) { return 'top speed ' + n(m.vmax) + ' m/s'; } });
      steps.push({ type: 'watch', runs: function () { return [c.sk.b, c.sk.a]; },
        say: function () {
          var a = c.sk.a.M, b = c.sk.b.M;
          var s = 'First hill (teal): it dropped ' + n(a.drop) + ' m, top speed ' + n(a.vmax) + ' m/s. Second hill (coral): it dropped ' + n(b.drop) + ' m, top speed ' + n(b.vmax) + ' m/s.';
          var same = (b.drop > a.drop) === (b.vmax > a.vmax);
          return s + (same ? ' The hill with the bigger drop gave the faster ball.' : ' The numbers did not line up with the drop this time, so look at where each ball had to climb.');
        } });
      steps.push({ type: 'finale', runs: function () { return [c.sk.b || A()]; },
        say: 'You drew it, gravity did the rest. The ball goes fastest where it has fallen the most, and slows when it has to climb.' });
      return steps;
    }
  };

  /* ---------- palette order ---------- */
  var ORDER = ['ball-hill', 'drop-bounce', 'friction', 'pendulum', 'push-cart', 'ramp-launch', 'sketch'];

  function defaults(scene) {
    var o = {};
    for (var k in scene.params) o[k] = scene.params[k].def;
    return o;
  }

  /* Memoised measured runs for a scene */
  function makeContext(scene, getParams) {
    var cache = {};
    var ctx = {
      params: getParams,
      sk: { a: null, b: null },
      get: function (over) {
        var p = Object.assign({}, defaults(scene), getParams());
        if (over) for (var k in over) p[k] = over[k];
        var key = JSON.stringify(p);
        if (!cache[key]) {
          var run = P.simulate(scene.build(p));
          run.M = scene.measure(run);
          run.p = p; run.line = run.line || null;
          cache[key] = run;
        }
        return cache[key];
      }
    };
    return ctx;
  }
  /* Patch simulate output with build line */
  var origSim = P.simulate;
  P.simulate = function (build) {
    var r = origSim(build);
    r.line = build.line || null;
    return r;
  };

  root.MIMScenes = { scenes: scenes, order: ORDER, defaults: defaults, makeContext: makeContext, fmt: n, sketchLine: sketchLine };
})(typeof window !== 'undefined' ? window : globalThis);
