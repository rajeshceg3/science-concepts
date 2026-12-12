/* The hero: one skeleton clock movement, built as procedural SVG in one coordinate space. */
(function () {
  var NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  var D2R = Math.PI / 180;
  function f(n) { return Math.round(n * 100) / 100; }
  function seeded(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  /* ---- geometry ---- */
  var C = [1100, 850], T = [1190, 753], E = [1360, 707], B = [934, 956], AP = [1360, 495], PV = [1360, 495];
  var PEND_SCALE = 1300; /* scene units per metre of rod */
  var M_ = 4; /* module: pitch radius = teeth * 2 */

  function angTo(a, b) { return Math.atan2(b[1] - a[1], b[0] - a[0]); }

  function toothPath(N, R, hole) {
    var P = 2 * Math.PI / N, tip = R + 0.62 * M_, root = R - 0.78 * M_, d = "";
    for (var k = 0; k < N; k++) {
      var c = k * P, pts = [[root, -0.30 * P], [tip, -0.12 * P], [tip, 0.12 * P], [root, 0.30 * P]];
      for (var i = 0; i < 4; i++) {
        var a = c + pts[i][1], x = pts[i][0] * Math.cos(a), y = pts[i][0] * Math.sin(a);
        d += (k === 0 && i === 0 ? "M" : (i === 0 ? "A" + f(root) + " " + f(root) + " 0 0 1 " : "L")) + f(x) + " " + f(y);
      }
    }
    return d + "A" + f(root) + " " + f(root) + " 0 0 1 " + f(root * Math.cos(-0.30 * P)) + " " + f(root * Math.sin(-0.30 * P)) + "Z";
  }
  function sector(r0, r1, a0, a1) {
    var x0 = r1 * Math.cos(a0), y0 = r1 * Math.sin(a0), x1 = r1 * Math.cos(a1), y1 = r1 * Math.sin(a1);
    var x2 = r0 * Math.cos(a1), y2 = r0 * Math.sin(a1), x3 = r0 * Math.cos(a0), y3 = r0 * Math.sin(a0);
    return "M" + f(x0) + " " + f(y0) + "A" + f(r1) + " " + f(r1) + " 0 0 1 " + f(x1) + " " + f(y1) + "L" + f(x2) + " " + f(y2) +
      "A" + f(r0) + " " + f(r0) + " 0 0 0 " + f(x3) + " " + f(y3) + "Z";
  }
  /* spoked wheel body: teeth outline + windows between crossings (even-odd) */
  function wheelPath(N, R, spokes, hubR, rimW, spokeA) {
    var d = toothPath(N, R), rimIn = R - 0.78 * M_ - rimW;
    if (spokes > 0) {
      var step = 2 * Math.PI / spokes, hw = (spokeA || 0.07);
      for (var i = 0; i < spokes; i++) {
        var a0 = i * step + hw + 0.0, a1 = (i + 1) * step - hw;
        d += sector(hubR + 4, rimIn, a0, a1);
      }
    }
    return d;
  }

  function Scene(svg) {
    var self = this;
    self.lod = [];
    self.layers = {};
    var defs = el("defs", {}, svg);
    /* pegboard hole pattern */
    var pat = el("pattern", { id: "pegs", width: 96, height: 96, patternUnits: "userSpaceOnUse" }, defs);
    el("circle", { cx: 48, cy: 48, r: 7, class: "peghole" }, pat);
    el("circle", { cx: 48, cy: 52, r: 7, class: "pegshade", opacity: 0.35 }, pat);
    var rg = el("radialGradient", { id: "sh", cx: 0.5, cy: 0.5, r: 0.5 }, defs);
    el("stop", { offset: "0.0", class: "shstop0" }, rg); el("stop", { offset: "0.7", class: "shstop1" }, rg); el("stop", { offset: "1", class: "shstop2" }, rg);

    var wall = el("g", { id: "wall" }, svg);
    var world = el("g", { id: "world" }, svg);
    var near = el("g", { id: "near" }, svg);
    self.layers.wall = wall; self.layers.world = world; self.layers.near = near;

    /* ---------- far layer: toolboard ---------- */
    el("rect", { x: -3400, y: -2600, width: 12000, height: 8000, class: "board" }, wall);
    el("rect", { x: -3400, y: -2600, width: 12000, height: 8000, fill: "url(#pegs)" }, wall);
    var rnd = seeded(77), g = el("g", { class: "grain" }, wall);
    for (var i = 0; i < 70; i++) {
      var gx = -3300 + rnd() * 11800, gy = -2500 + rnd() * 7800, gl = 160 + rnd() * 520;
      el("path", { d: "M" + f(gx) + " " + f(gy) + "q" + f(gl / 2) + " " + f((rnd() - .5) * 14) + " " + f(gl) + " " + f((rnd() - .5) * 10), fill: "none", "stroke-width": 3 }, g);
    }
    /* board seams */
    [-300, 1700, 3700].forEach(function (y) { el("rect", { x: -3400, y: y, width: 12000, height: 5, class: "seam" }, wall); });
    /* soft shadow of the clock on the board */
    el("ellipse", { cx: 1170, cy: 960, rx: 800, ry: 920, fill: "url(#sh)" }, wall);

    function tool(x, y, rot, parts) {
      var t = el("g", { transform: "translate(" + x + " " + y + ") rotate(" + rot + ")" }, wall);
      parts(t);
      return t;
    }
    /* painted outlines + tools above the clock */
    var tx = [160, 330, 500];
    tx.forEach(function (x, i) {
      var len = 220 + i * 50;
      var t = tool(x + 400, -380, 0, function (t) {
        el("rect", { x: -17, y: -8, width: 34, height: len + 40, rx: 14, class: "paint" }, t);
        el("rect", { x: -3 - i * .5, y: 40, width: 6 + i, height: len - 30, class: "steelfill" }, t);
        el("path", { d: "M" + (-9 - i) + " 10h" + (18 + 2 * i) + "v50h" + (-(18 + 2 * i)) + "z", class: "handle" }, t);
        el("path", { d: "M" + (-9 - i) + " 20h" + (18 + 2 * i) + "M" + (-9 - i) + " 32h" + (18 + 2 * i) + "M" + (-9 - i) + " 44h" + (18 + 2 * i), class: "handleline" }, t);
      });
    });
    tool(1500, -420, 20, function (t) { /* tweezers */
      el("path", { d: "M-34 -20 L-6 300 M34 -20 L6 300", class: "paint", fill: "none", "stroke-width": 28, "stroke-linecap": "round" }, t);
      el("path", { d: "M-8 0 L-2 300 M8 0 L2 300", class: "steelline", fill: "none", "stroke-width": 7, "stroke-linecap": "round" }, t);
      el("path", { d: "M-10 -4 L10 -4", class: "steelline", "stroke-width": 9 }, t);
    });
    tool(1800, -400, -8, function (t) { /* oiler */
      el("rect", { x: -26, y: -12, width: 52, height: 220, rx: 22, class: "paint" }, t);
      el("rect", { x: -14, y: 20, width: 28, height: 150, rx: 12, class: "glass" }, t);
      el("rect", { x: -14, y: 100, width: 28, height: 70, rx: 10, class: "oilfill" }, t);
      el("path", { d: "M-4 -10h8v32h-8z", class: "steelfill" }, t);
    });
    tool(-80, -300, 0, function (t) { /* loupe */
      el("circle", { cx: 0, cy: 0, r: 100, class: "paint" }, t);
      el("circle", { cx: 0, cy: 0, r: 66, class: "glass" }, t);
      el("circle", { cx: 0, cy: 0, r: 70, fill: "none", class: "steelline", "stroke-width": 12 }, t);
      el("path", { d: "M-24 -28 a42 42 0 0 1 28 -20", class: "glint", fill: "none", "stroke-width": 7, "stroke-linecap": "round" }, t);
      el("rect", { x: -9, y: 70, width: 18, height: 110, rx: 8, class: "handle" }, t);
    });
    /* below the clock */
    tool(300, 2020, 90, function (t) { /* brush */
      el("rect", { x: -20, y: -10, width: 40, height: 270, rx: 16, class: "paint" }, t);
      el("rect", { x: -9, y: 70, width: 18, height: 170, rx: 8, class: "handle" }, t);
      el("path", { d: "M-9 70h18v-60 l-6 -14 l-6 14z", class: "bristle" }, t);
    });
    tool(1200, 2090, 0, function (t) { /* small hammer */
      el("rect", { x: -74, y: -8, width: 150, height: 74, rx: 12, class: "paint" }, t);
      el("rect", { x: -8, y: 60, width: 16, height: 250, rx: 7, class: "paint" }, t);
      el("rect", { x: -58, y: 8, width: 108, height: 34, rx: 8, class: "steelfill" }, t);
      el("rect", { x: -6, y: 42, width: 12, height: 240, rx: 5, class: "handle" }, t);
    });
    /* pinned paper slip with a pencilled train count */
    var slip = tool(1930, 1560, -3, function (t) {
      el("rect", { x: -190, y: -120, width: 380, height: 240, rx: 4, class: "slip" }, t);
      el("circle", { cx: 0, cy: -104, r: 10, class: "pin" }, t);
      var s = el("text", { x: -160, y: -56, class: "pencil", "font-size": 40 }, t); s.textContent = "96 : 8  →  12 h";
      s = el("text", { x: -160, y: 2, class: "pencil", "font-size": 40 }, t); s.textContent = "60 : 10  ×  80 : 8";
      s = el("text", { x: -160, y: 62, class: "pencil", "font-size": 44 }, t); s.textContent = "= 60 ticks, 1 turn";
      el("path", { d: "M-160 76 q80 10 190 -4", fill: "none", class: "pencilline" }, t);
    });
    slip.setAttribute("id", "slip");
    /* ---------- mid layer: the movement ---------- */
    var L = {};
    ["pend", "plate", "barrel", "train", "esc", "caps", "dial", "hands", "axes", "nav"].forEach(function (n) {
      L[n] = el("g", { id: "L-" + n }, world);
    });
    /* world draw order: plate, pend between? pendulum sits behind everything but above plate */
    world.insertBefore(L.plate, L.pend);
    self.L = L;
    self.explodeK = { plate: 0, pend: 0.15, barrel: 0.8, train: 1.65, esc: 2.5, caps: 3.2, dial: 4.0, hands: 4.8 };

    function shadowOf(layer, build, cls) { var s = el("g", { class: cls || "shadow" }, layer); build(s); return s; }
    function addLod(n, z0, z1) { n.style.opacity = 0; self.lod.push({ n: n, z0: z0, z1: z1 }); }

    /* ---------- plate: ring frame, bars, screws ---------- */
    var plate = L.plate;
    el("circle", { cx: C[0] + 18, cy: C[1] + 26, r: 656, class: "shadow" }, plate);
    var ring = "M" + (C[0] + 656) + " " + C[1] + "A656 656 0 1 1 " + (C[0] - 656) + " " + C[1] + "A656 656 0 1 1 " + (C[0] + 656) + " " + C[1] + "ZM" +
      (C[0] + 596) + " " + C[1] + "A596 596 0 1 0 " + (C[0] - 596) + " " + C[1] + "A596 596 0 1 0 " + (C[0] + 596) + " " + C[1] + "Z";
    el("path", { d: ring, "fill-rule": "evenodd", class: "frame" }, plate);
    el("circle", { cx: C[0], cy: C[1], r: 646, class: "edgeline", fill: "none" }, plate);
    el("circle", { cx: C[0], cy: C[1], r: 604, class: "edgeline", fill: "none" }, plate);
    /* bars from hubs to the ring */
    function bar(from, ang, w) {
      var x2 = C[0] + 610 * Math.cos(ang * D2R), y2 = C[1] + 610 * Math.sin(ang * D2R);
      el("line", { x1: from[0] + 6, y1: from[1] + 9, x2: x2 + 6, y2: y2 + 9, class: "shadow", "stroke-width": w, "stroke-linecap": "round" }, plate);
      el("line", { x1: from[0], y1: from[1], x2: x2, y2: y2, class: "bar", "stroke-width": w, "stroke-linecap": "round" }, plate);
      el("line", { x1: from[0], y1: from[1], x2: x2, y2: y2, class: "barhi", "stroke-width": w * 0.28, "stroke-linecap": "round", transform: "translate(-1.5 -2)" }, plate);
    }
    bar(C, 90, 34); bar(C, 205, 34); bar(C, 330, 30);
    bar(B, 160, 24); bar(T, -48, 22); bar(E, -22, 24); bar(AP, -66, 24);
    /* plate hubs */
    [C, B, T, E, AP].forEach(function (p, i) {
      el("circle", { cx: p[0] + 5, cy: p[1] + 8, r: i === 0 ? 62 : 48, class: "shadow" }, plate);
      el("circle", { cx: p[0], cy: p[1], r: i === 0 ? 58 : 44, class: "bar" }, plate);
      el("circle", { cx: p[0], cy: p[1], r: i === 0 ? 40 : 28, class: "edgeline", fill: "none" }, plate);
    });
    /* ring screws, slots at odd angles (fine detail) */
    var screws = el("g", {}, plate), rr = seeded(5);
    for (var s = 0; s < 12; s++) {
      var a = (s * 30 + 15) * D2R, sx = C[0] + 625 * Math.cos(a), sy = C[1] + 625 * Math.sin(a);
      el("circle", { cx: sx + 3, cy: sy + 4, r: 17, class: "shadow" }, screws);
      el("circle", { cx: sx, cy: sy, r: 16, class: "screwhead" }, screws);
      var slot = el("path", { d: "M-11 0h22", class: "slot", transform: "translate(" + f(sx) + " " + f(sy) + ") rotate(" + f(rr() * 180) + ")" }, screws);
      addLod(slot, 0.34, 0.55);
    }
    /* engraved caliber text on the frame, curved */
    var arcId = "engr";
    el("path", { id: arcId, d: "M" + (C[0] - 628) + " " + C[1] + "A628 628 0 0 0 " + (C[0] + 628) + " " + C[1], fill: "none" }, defs);
    var tp = el("text", { class: "engrave", "font-size": 30, "text-anchor": "middle" }, plate);
    var tpp = el("textPath", { href: "#" + arcId, startOffset: "50%" }, tp);
    tpp.textContent = "BEAT & COIL  ·  CALIBRE 1  ·  EIGHT DAY  ·  No. 1860";
    addLod(tp, 0.34, 0.5);

    /* ---------- wheels ---------- */
    function Arbor(layer, center, shadowDx) {
      this.layer = layer; this.c = center; this.parts = [];
    }
    var spin = [];
    function wheel(layer, center, N, spokes, hubR, rimW, cls, phaseRad, opts) {
      opts = opts || {};
      var R = N * M_ / 2, d = wheelPath(N, R, spokes, hubR, rimW, opts.spokeA);
      var sh = el("g", { class: "shadow", transform: "translate(" + (center[0] + 6) + " " + (center[1] + 9) + ")" }, layer);
      el("path", { d: d, "fill-rule": "evenodd" }, sh);
      var body = el("g", { transform: "translate(" + center[0] + " " + center[1] + ")" }, layer);
      var inner = el("g", {}, body);
      el("path", { d: d, "fill-rule": "evenodd", class: cls }, inner);
      /* engraved rim line and polished hub */
      if (R > 60) {
        var ln = el("circle", { r: R - 0.78 * M_ - rimW * 0.5, fill: "none", class: "edgeline" }, inner);
        addLod(ln, 0.3, 0.5);
        el("circle", { r: hubR + 4, class: "hubring" }, inner);
        el("circle", { r: hubR - 8, class: "hubface" }, inner);
        var txt = el("text", { y: R - 0.78 * M_ - rimW * 0.5 + 4, "text-anchor": "middle", class: "engrave small", "font-size": 15 }, inner);
        txt.textContent = opts.label || N; addLod(txt, 0.55, 0.85);
        var txt2 = el("text", { y: -(R - 0.78 * M_ - rimW * 0.5) + 10, "text-anchor": "middle", class: "engrave small", "font-size": 15, transform: "rotate(180 0 " + (-(R - 0.78 * M_ - rimW * 0.5) + 4) + ")" }, inner);
        txt2.textContent = N + "t"; addLod(txt2, 0.55, 0.85);
      }
      return { sh: sh, body: body, inner: inner, phase: phaseRad / D2R, c: center };
    }
    function pinion(layer, center, N, phaseRad) {
      var R = N * M_ / 2;
      var sh = el("g", { class: "shadow", transform: "translate(" + (center[0] + 4) + " " + (center[1] + 6) + ")" }, layer);
      el("path", { d: toothPath(N, R) }, sh);
      var body = el("g", { transform: "translate(" + center[0] + " " + center[1] + ")" }, layer);
      var inner = el("g", {}, body);
      el("path", { d: toothPath(N, R), class: "steel" }, inner);
      el("circle", { r: R * 0.52, class: "steelhi" }, inner);
      return { sh: sh, body: body, inner: inner, phase: phaseRad / D2R, c: center };
    }
    var aBC = angTo(B, C), aCB = angTo(C, B), aCT = angTo(C, T), aTC = angTo(T, C), aTE = angTo(T, E), aET = angTo(E, T);
    var Pn = function (n) { return 2 * Math.PI / n; };

    /* barrel layer */
    var spring = {};
    spring.wheel = wheel(L.barrel, B, 96, 0, 40, 0, "brassdrum", aBC, { label: "96" });
    /* drum cover with window and spiral */
    (function () {
      var ins = spring.wheel.inner;
      el("circle", { r: 170, class: "drumcover" }, ins);
      el("circle", { r: 170, fill: "none", class: "edgeline" }, ins);
      el("circle", { r: 126, class: "drumwell" }, ins);
      spring.spiral = el("path", { class: "spiral", fill: "none", "stroke-linejoin": "round" }, ins);
      el("circle", { r: 134, fill: "none", class: "edgeline", "stroke-width": 5 }, ins);
      [0, 60, 120, 180, 240, 300].forEach(function (a) {
        var sc = el("g", { transform: "rotate(" + a + ") translate(150 0)" }, ins);
        el("circle", { r: 7, class: "screwhead" }, sc);
        var sl = el("path", { d: "M-5 0h10", class: "slot" }, sc); addLod(sl, 0.4, 0.65);
      });
      var oil = el("circle", { cx: 64, cy: -40, r: 6, class: "oil" }, ins); addLod(oil, 0.7, 1.0);
    })();
    var pinCtr = pinion(L.barrel, C, 8, aCB + Math.PI - Pn(8) / 2); /* C pinion meshes B */
    /* train layer */
    var wC = wheel(L.train, C, 60, 5, 34, 7, "brass", aCT, { label: "60" });
    var wT = wheel(L.train, T, 80, 6, 30, 7, "brass", aTE, { label: "80" });
    var pT = pinion(L.train, T, 10, aTC + Math.PI - Pn(10) / 2);
    /* escapement layer */
    var pE = pinion(L.train, E, 8, aET + Math.PI - Pn(8) / 2);
    var wE = wheel(L.esc, E, 30, 0, 18, 0, "brasshi", 9 * D2R, { label: "30" });
    (function () { /* escape wheel: sawtooth teeth, own size (pitch radius 92) so pallets can reach it */
      var N = 30, P = 2 * Math.PI / N, rr = 80, rt = 102, d = "";
      for (var k = 0; k < N; k++) {
        var a0 = k * P - 0.46 * P, at = k * P + 0.12 * P, a1 = k * P + 0.16 * P;
        d += (k ? "L" : "M") + f(rr * Math.cos(a0)) + " " + f(rr * Math.sin(a0)) + "L" + f(rt * Math.cos(at)) + " " + f(rt * Math.sin(at)) + "L" + f(rr * Math.cos(a1)) + " " + f(rr * Math.sin(a1)) + "A" + f(rr) + " " + f(rr) + " 0 0 1 " + f(rr * Math.cos(a0 + P)) + " " + f(rr * Math.sin(a0 + P));
      }
      d += "Z";
      for (var i = 0; i < 5; i++) d += sector(26, 68, i * 2 * Math.PI / 5 + 0.2, (i + 1) * 2 * Math.PI / 5 - 0.2);
      wE.sh.firstChild.setAttribute("d", d); wE.inner.firstChild.setAttribute("d", d);
      el("circle", { r: 30, class: "hubring" }, wE.inner); el("circle", { r: 20, class: "hubface" }, wE.inner);
    })();
    wE.phase = 7.56;
    /* escape wheel: sharp teeth look is approximated by the same profile; extra arbor cap on top */
    self.parts = { C: wC, T: wT, E: wE, B: spring.wheel, pC: pinCtr, pT: pT, pE: pE };

    /* spiral */
    self.setWound = function (w) {
      var turns = 2.2 + 8.5 * w, n = 140, d = "", r0 = 30, r1 = 118;
      for (var i = 0; i <= n; i++) {
        var t = i / n, a = t * turns * 2 * Math.PI, r = r0 + (r1 - r0) * Math.pow(t, 0.9);
        d += (i ? "L" : "M") + f(r * Math.cos(a)) + " " + f(r * Math.sin(a));
      }
      spring.spiral.setAttribute("d", d);
      spring.spiral.setAttribute("stroke-width", f(5.2 - 3.4 * w)); spring.spiral.style.opacity = f(0.55 + 0.45 * w);
    };

    /* arbor hubs on top of wheels: steel cap + ruby jewel */
    function jewel(layer, c, r, withLod) {
      var g = el("g", { transform: "translate(" + c[0] + " " + c[1] + ")" }, layer);
      el("circle", { cx: 3, cy: 4, r: r + 6, class: "shadow" }, g);
      el("circle", { r: r + 6, class: "cap" }, g);
      el("circle", { r: r + 6, class: "edgeline", fill: "none" }, g);
      el("circle", { r: r, class: "ruby" }, g);
      var gl = el("path", { d: "M" + (-r * .5) + " " + (-r * .15) + "a" + (r * .55) + " " + (r * .55) + " 0 0 1 " + (r * .5) + " " + (-r * .45), fill: "none", class: "glint", "stroke-width": Math.max(2, r * .16), "stroke-linecap": "round" }, g);
      el("circle", { r: r * .26, class: "steelhi" }, g);
      var sc1 = el("g", { transform: "rotate(" + (Math.random() * 360 | 0) + ") translate(" + (r + 24) + " 0)" }, g);
      el("circle", { r: 8, class: "screwhead" }, sc1);
      var sl = el("path", { d: "M-5.5 0h11", class: "slot" }, sc1); addLod(sl, 0.4, 0.65);
      return g;
    }
    jewel(L.caps, B, 12); jewel(L.caps, T, 11); jewel(L.caps, C, 14); jewel(L.caps, E, 10);
    /* steel hub for C visible in the dial layer is the hands cap later */

    /* ---------- anchor ---------- */
    var anchor = el("g", { transform: "translate(" + AP[0] + " " + AP[1] + ")" }, L.esc);
    var ash = el("g", { class: "shadow", transform: "translate(6 9)" }, anchor);
    var anchorBody = el("g", {}, anchor);
    var aPath = "M-8 -10 L-60 118 L-44 126 L0 36 L44 126 L60 118 L8 -10Z";
    el("path", { d: aPath, class: "shadow", transform: "translate(6 9)" }, anchorBody);
    el("path", { d: aPath, class: "steelarm" }, anchorBody);
    el("path", { d: "M-6 -6 L-52 114 M6 -6 L52 114", fill: "none", class: "steelhi", "stroke-width": 3, "stroke-linecap": "round" }, anchorBody);
    /* ruby pallets at tips */
    [[-51, 133, -22], [51, 133, 22]].forEach(function (p) {
      var pg = el("g", { transform: "translate(" + p[0] + " " + p[1] + ") rotate(" + p[2] + ")" }, anchorBody);
      el("rect", { x: -9, y: -17, width: 18, height: 30, rx: 3, class: "ruby" }, pg);
      el("path", { d: "M-6 -13 h12", class: "glint", "stroke-width": 3, "stroke-linecap": "round" }, pg);
    });
    el("circle", { r: 20, class: "steelhi" }, anchorBody);
    el("circle", { r: 9, class: "ruby" }, anchorBody);
    self.anchorHit = el("circle", { cx: 0, cy: 70, r: 110, class: "hit" }, anchor); self.anchor = anchor; ash.remove();
    jewel(L.caps, AP, 13).setAttribute("opacity", 1);

    /* ---------- pendulum ---------- */
    var pend = el("g", { transform: "translate(" + PV[0] + " " + PV[1] + ")" }, L.pend);
    var rodShadow = el("line", { x1: 8, y1: 20, x2: 8, y2: 1000, class: "shadow", "stroke-width": 10, "stroke-linecap": "round" }, pend);
    var rod = el("line", { x1: 0, y1: 0, x2: 0, y2: 1000, class: "rod", "stroke-width": 8, "stroke-linecap": "round" }, pend);
    el("line", { x1: -1.5, y1: 20, x2: -1.5, y2: 1000, class: "steelhi", "stroke-width": 2 }, pend);
    el("rect", { x: -16, y: 50, width: 32, height: 90, rx: 6, class: "cap" }, pend); /* suspension block */
    el("path", { d: "M-14 52h28 M-14 64h28", class: "edgeline" }, pend);
    var bob = el("g", {}, pend);
    var bobShadow = el("ellipse", { cx: 10, cy: 14, rx: 82, ry: 82, class: "shadow" }, bob);
    el("circle", { r: 82, class: "brass" }, bob);
    el("circle", { r: 82, class: "edgeline", fill: "none" }, bob);
    el("circle", { r: 70, class: "brasshi", opacity: .55 }, bob);
    el("circle", { r: 70, class: "edgeline", fill: "none" }, bob);
    var br = el("g", {}, bob);
    for (var q = 1; q < 6; q++) el("circle", { r: 12 * q, class: "edgeline", fill: "none", opacity: .6 }, br);
    addLod(br, 0.45, 0.8);
    el("circle", { r: 10, class: "steelhi" }, bob);
    var nut = el("path", { d: "M-22 86 h44 l8 16 l-8 16 h-44 l-8 -16z", class: "steel" }, bob);
    el("path", { d: "M-16 94 h32 M-16 110 h32", class: "edgeline" }, bob);
    var bobHit = el("circle", { r: 150, class: "hit", cy: 20 }, bob);
    var holdHit = el("rect", { x: -40, y: 30, width: 80, height: 900, class: "hit" }, pend);
    var arc = el("path", { class: "swingarc", fill: "none" }, L.pend);
    var flashes = [el("circle", { r: 12, class: "flash" }, L.pend), el("circle", { r: 12, class: "flash" }, L.pend)];
    self.arc = arc; self.flashes = flashes;
    self.pend = { g: pend, rod: rod, rodShadow: rodShadow, bob: bob, hit: bobHit, hold: holdHit };

    self.setPendLen = function (m) {
      var y = m * PEND_SCALE - 0;
      rod.setAttribute("y2", y); rodShadow.setAttribute("y2", y);
      bob.setAttribute("transform", "translate(0 " + f(y) + ")");
      holdHit.setAttribute("height", f(y));
      var a = 9.5 * D2R, r = y + 0, x1 = PV[0] - r * Math.sin(a), y1 = PV[1] + r * Math.cos(a), x2 = PV[0] + r * Math.sin(a);
      arc.setAttribute("d", "M" + f(x1) + " " + f(y1) + "A" + f(r) + " " + f(r) + " 0 0 0 " + f(x2) + " " + f(y1));
      flashes[0].setAttribute("cx", f(PV[0] + r * Math.sin(a * 0.7))); flashes[0].setAttribute("cy", f(PV[1] + r * Math.cos(a * 0.7)));
      flashes[1].setAttribute("cx", f(PV[0] - r * Math.sin(a * 0.7))); flashes[1].setAttribute("cy", f(PV[1] + r * Math.cos(a * 0.7)));
    };

    /* ---------- spring key (front of the barrel) ---------- */
    var key = el("g", { transform: "translate(" + B[0] + " " + B[1] + ")" }, L.caps);
    var keyBody = el("g", {}, key);
    el("rect", { x: -16, y: -16, width: 32, height: 32, class: "steelhi", transform: "translate(5 7)", opacity: .3 }, keyBody);
    el("rect", { x: -104, y: -8, width: 208, height: 16, rx: 8, class: "shadow", transform: "translate(5 9)" }, keyBody);
    el("rect", { x: -104, y: -8, width: 208, height: 16, rx: 8, class: "steel" }, keyBody);
    el("circle", { cx: -104, cy: 0, r: 24, class: "steel" }, keyBody);
    el("circle", { cx: 104, cy: 0, r: 24, class: "steel" }, keyBody);
    el("circle", { cx: -104, cy: 0, r: 11, class: "keyhole" }, keyBody);
    el("circle", { cx: 104, cy: 0, r: 11, class: "keyhole" }, keyBody);
    el("rect", { x: -104, y: -3, width: 208, height: 4, rx: 2, class: "steelhi", opacity: .7 }, keyBody);
    el("circle", { r: 22, class: "steelhi" }, keyBody);
    el("circle", { r: 8, class: "keyhole" }, keyBody);
    var keyHit = el("circle", { r: 185, class: "hit" }, key);
    self.key = { g: key, body: keyBody, hit: keyHit };

    /* ---------- hit areas on wheels/hands ---------- */
    var wheelHit = el("circle", { cx: C[0], cy: C[1], r: 150, class: "hit" }, L.train);
    self.wheelHit = wheelHit;

    /* ---------- dial layer ---------- */
    var dial = L.dial;
    var dpath = function (r1, r0) { return "M" + (C[0] + r1) + " " + C[1] + "A" + r1 + " " + r1 + " 0 1 1 " + (C[0] - r1) + " " + C[1] + "A" + r1 + " " + r1 + " 0 1 1 " + (C[0] + r1) + " " + C[1] + "ZM" + (C[0] + r0) + " " + C[1] + "A" + r0 + " " + r0 + " 0 1 0 " + (C[0] - r0) + " " + C[1] + "A" + r0 + " " + r0 + " 0 1 0 " + (C[0] + r0) + " " + C[1] + "Z"; };
    el("path", { d: dpath(626, 506), "fill-rule": "evenodd", class: "shadow", transform: "translate(10 16)" }, dial);
    el("path", { d: dpath(626, 506), "fill-rule": "evenodd", class: "dialface" }, dial);
    el("circle", { cx: C[0], cy: C[1], r: 508, fill: "none", class: "inkline", "stroke-width": 3 }, dial);
    el("circle", { cx: C[0], cy: C[1], r: 622, fill: "none", class: "inkline", "stroke-width": 3 }, dial);
    var roman = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
    for (var h = 0; h < 12; h++) {
      var an = h * 30 * D2R, nx = C[0] + 570 * Math.sin(an), ny = C[1] - 570 * Math.cos(an);
      var tx2 = el("text", { x: f(nx), y: f(ny + 15), "text-anchor": "middle", class: "numeral", "font-size": 46 }, dial);
      tx2.textContent = roman[h];
    }
    var ticks = el("g", {}, dial);
    for (var m = 0; m < 60; m++) {
      var am = m * 6, big = m % 5 === 0;
      el("line", { x1: C[0], y1: C[1] - 616, x2: C[0], y2: C[1] - (big ? 604 : 609), class: "inkline", "stroke-width": big ? 4 : 2, transform: "rotate(" + am + " " + C[0] + " " + C[1] + ")" }, ticks);
    }
    el("line", { x1: C[0], y1: C[1] - 516, x2: C[0], y2: C[1] - 520, class: "inkline" }, ticks);

    /* ---------- hands ---------- */
    function handShape(layer, len, w, tail, kind) {
      var g = el("g", { transform: "translate(" + C[0] + " " + C[1] + ")" }, layer), b = el("g", {}, g);
      var d;
      if (kind === "min") d = "M-5 " + tail + " L-6 0 L-4 " + (-len * .35) + " L-3 " + (-len * .8) + " L-9 " + (-len * .8) + " Q-14 " + (-len * .87) + " -8 " + (-len * .92) + " Q0 " + (-len * .87) + " 0 " + (-len) + " Q0 " + (-len * .87) + " 8 " + (-len * .92) + " Q14 " + (-len * .87) + " 9 " + (-len * .8) + " L3 " + (-len * .8) + " L4 " + (-len * .35) + " L6 0 L5 " + tail + "Z";
      else d = "M-5 " + tail + " L-9 -20 L-5 " + (-len * .45) + " Q-16 " + (-len * .6) + " 0 " + (-len) + " Q16 " + (-len * .6) + " 5 " + (-len * .45) + " L9 -20 L5 " + tail + "Z";
      el("path", { d: d, class: "shadow", transform: "translate(6 10)" }, b);
      el("path", { d: d, class: "hand" }, b);
      el("path", { d: "M0 " + (tail - 10) + " L0 " + (-len * (kind === "min" ? .75 : .4)), class: "handhi", "stroke-width": 2, fill: "none", "stroke-linecap": "round" }, b);
      if (kind === "min") el("circle", { cx: 0, cy: -len * .86, r: 6, class: "dialhole" }, b), el("circle", { cx: 0, cy: -len * .86, r: 6, fill: "none", class: "handhi", "stroke-width": 1.5 }, b);
      if (kind !== "min") el("circle", { cx: 0, cy: -len * .62, r: 8, class: "dialhole" }, b);
      return { g: g, body: b };
    }
    self.hMin = handShape(L.hands, 462, 12, 70, "min");
    self.hHour = handShape(L.hands, 300, 18, 60, "hour");
    var cap = el("g", { transform: "translate(" + C[0] + " " + C[1] + ")" }, L.hands);
    el("circle", { cx: 3, cy: 5, r: 26, class: "shadow" }, cap);
    el("circle", { r: 24, class: "hand" }, cap); el("circle", { r: 24, fill: "none", class: "handhi", "stroke-width": 2 }, cap);
    el("circle", { r: 9, class: "steelhi" }, cap);
    /* seconds hand on the escape wheel arbor */
    var secg = el("g", { transform: "translate(" + E[0] + " " + E[1] + ")" }, L.hands), secb = el("g", {}, secg);
    el("line", { x1: 4, y1: 6, x2: 4, y2: -118, class: "shadow", "stroke-width": 3 }, secb);
    el("line", { x1: 0, y1: 26, x2: 0, y2: -118, class: "seccol", "stroke-width": 2.6, "stroke-linecap": "round" }, secb);
    el("circle", { cy: 30, r: 6, class: "seccol" }, secb);
    el("circle", { r: 7, class: "seccol" }, secg);
    self.hSec = { g: secg, body: secb };
    var minHit = el("circle", { cx: C[0], cy: C[1], r: 10, class: "hit" }, L.hands);
    self.minHit = minHit;

    /* ---------- explode axis lines ---------- */
    var axes = [];
    [C, T, E, B, AP].forEach(function (p) {
      var ln = el("line", { x1: p[0], y1: p[1], x2: p[0], y2: p[1], class: "axis" }, L.axes);
      axes.push({ ln: ln, p: p });
    });
    self.axes = axes;

    /* ---------- navigation chain ---------- */
    self.nav = L.nav;

    /* ---------- near layer: dust ---------- */
    var rm = seeded(9), motes = el("g", { class: "motes" }, near);
    for (var d3 = 0; d3 < 22; d3++) {
      var mt = el("circle", { cx: f(-200 + rm() * 2900), cy: f(-300 + rm() * 2400), r: f(2 + rm() * 4), class: "mote" }, motes);
      mt.style.setProperty("--dly", f(rm() * -20) + "s"); mt.style.setProperty("--dur", f(14 + rm() * 14) + "s");
    }
    self.motes = motes;
  }

  /* ---- state -> transforms ---- */
  Scene.prototype.update = function (s) {
    var P = this.parts, M = s.M;
    function rot(part, extra) {
      var a = f(part.phase + extra);
      part.inner.setAttribute("transform", "rotate(" + a + ")");
      if (part.sh) { part.sh.setAttribute("transform", "translate(" + (part.c[0] + part.sx) + " " + (part.c[1] + part.sy) + ") rotate(" + a + ")"); }
    }
    P.C.sx = P.T.sx = P.B.sx = P.E.sx = P.pC.sx = P.pT.sx = P.pE.sx = s.shx; 
    P.C.sy = P.T.sy = P.B.sy = P.E.sy = P.pC.sy = P.pT.sy = P.pE.sy = s.shy;
    rot(P.C, M); rot(P.pC, M);
    rot(P.T, -6 * M); rot(P.pT, -6 * M);
    rot(P.B, -M / 12);
    rot(P.E, 60 * M + this.escTune); rot(P.pE, 60 * M);
    this.anchor.setAttribute("transform", "translate(" + AP[0] + " " + AP[1] + ") rotate(" + f(s.anchor) + ")");
    this.pend.g.setAttribute("transform", "translate(" + PV[0] + " " + PV[1] + ") rotate(" + f(s.phi) + ")");
    this.hMin.body.setAttribute("transform", "rotate(" + f(s.min) + ")");
    this.hHour.body.setAttribute("transform", "rotate(" + f(s.hour) + ")");
    this.hSec.body.setAttribute("transform", "rotate(" + f(s.sec) + ")");
    this.key.body.setAttribute("transform", "rotate(" + f(s.key) + ")");
  };
  Scene.prototype.escTune = 0;
  Scene.geom = { C: C, T: T, E: E, B: B, AP: AP, PV: PV, PEND_SCALE: PEND_SCALE };
  window.Scene = Scene;
})();
