/* Engine: camera, choreography, touch, navigation. Content comes from stops.js, drawing from scene.js. */
(function () {
  var TOUR = window.TOUR, STOPS = TOUR.stops, G = Scene.geom;
  var $ = function (id) { return document.getElementById(id); };
  var svg = $("stage"), root = document.documentElement;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- motion tokens: every duration and curve lives here ---- */
  var TOKEN = {
    camMin: 700, camMax: 1250, camPerS: 380, settleMs: 170, settleAmp: 0.011,
    camEase: [0.65, 0, 0.35, 1], spotMs: 450, annotateMs: 380, copyMs: 260,
    explodeIn: 1900, explodeOut: 900, rho: 1.42, reduceMs: 300
  };
  function bezier(p) { /* cubic-bezier solver */
    var x1 = p[0], y1 = p[1], x2 = p[2], y2 = p[3];
    function cx(t) { return 3 * x1 * t * (1 - t) * (1 - t) + 3 * x2 * t * t * (1 - t) + t * t * t; }
    function cy(t) { return 3 * y1 * t * (1 - t) * (1 - t) + 3 * y2 * t * t * (1 - t) + t * t * t; }
    return function (x) { var lo = 0, hi = 1, t = x; for (var i = 0; i < 22; i++) { var v = cx(t); if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; } return cy(t); };
  }
  var camEase = bezier(TOKEN.camEase), expoOut = function (t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var smooth = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  var scene = new Scene(svg);
  var W = 0, H = 0, phone = false, land = false, limitR = 0, rect = { x: 0, y: 0, w: 0, h: 0 };

  /* ---- clock state ---- */
  var now0 = new Date(), sec0 = Math.floor(now0.getSeconds() / 2) * 2;
  var S = {
    p: 0, len: 0.994, lenT: 0.994, wound: 0.38, key: 0, eman: 0, hold: false, holdT: 0,
    M0: (now0.getMinutes() * 60 + sec0) / 10, H0: (now0.getHours() % 12) * 30 + now0.getMinutes() * 0.5, sec0: sec0,
    ex: 0, exAuto: null
  };
  var G9 = 9.81;
  function derived() {
    var n = Math.floor(S.p), fr = S.p - n, step = smooth((fr - 0.4) / 0.2);
    var A = 2.6 + 4.6 * S.wound, phi = -A * Math.cos(Math.PI * S.p);
    var Eacc = 6 * (n + step) + S.eman, M = S.M0 + Eacc / 60;
    return { phi: phi, anchor: phi * 1.25, M: M, min: M, hour: S.H0 + (M - S.M0) / 12, sec: S.sec0 * 6 + Eacc, key: S.key, Eacc: Eacc, n: n };
  }
  var LAYER_ORDER = ["pend", "barrel", "train", "esc", "caps", "dial", "hands"];
  var DIR = [0.82, -0.57], UNIT = 100;
  function applyExplode() {
    var ex = S.ex, maxp = 0;
    LAYER_ORDER.forEach(function (name, i) {
      var k = scene.explodeK[name], p = smooth((ex - i * 0.07) / 0.55), g = scene.L[name];
      maxp = Math.max(maxp, p);
      var dx = DIR[0] * UNIT * k * p, dy = DIR[1] * UNIT * k * p, sc = 1 + 0.018 * k * p;
      g.setAttribute("transform", ex <= 0 ? "" : "translate(" + dx.toFixed(1) + " " + dy.toFixed(1) + ") translate(" + G.C[0] + " " + G.C[1] + ") scale(" + sc.toFixed(4) + ") translate(" + (-G.C[0]) + " " + (-G.C[1]) + ")");
    });
    scene.axes.forEach(function (a) {
      var p = smooth((ex - 0.05) / 0.6);
      a.ln.setAttribute("x2", a.p[0] + DIR[0] * UNIT * 5.0 * p); a.ln.setAttribute("y2", a.p[1] + DIR[1] * UNIT * 5.0 * p);
      a.ln.style.opacity = ex > 0.02 ? 1 : 0;
    });
    shx = 6 + 12 * ex; shy = 9 + 16 * ex;
  }
  var shx = 6, shy = 9;

  /* ---- camera ---- */
  var cam = { x: TOUR.scene.home[0], y: TOUR.scene.home[1], z: 0.3 }, tween = null, settle = null, cur = -1, explore = false;
  var HOME = TOUR.scene.home;
  function targetFor(i) { return targetForRegion((phone && STOPS[i].regionPhone) || STOPS[i].region); }
  function dollyTarget(ex) { var r0 = { c: [1100, 850], e: [1180, 1180] }, r1 = STOPS[5].region, k = smooth(clamp(ex, 0, 1)); return targetForRegion({ c: [r0.c[0] + (r1.c[0] - r0.c[0]) * k, r0.c[1] + (r1.c[1] - r0.c[1]) * k], e: [r0.e[0] + (r1.e[0] - r0.e[0]) * k, r0.e[1] + (r1.e[1] - r0.e[1]) * k] }); }
  function targetForRegion(r) {
    var z = Math.min(rect.w * 0.9 / r.e[0], rect.h * 0.9 / r.e[1]);
    var cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2;
    return { x: r.c[0] - (cx - W / 2) / z, y: r.c[1] - (cy - H / 2) / z, z: z };
  }
  function vanWijk(a, b) {
    var w0 = W / a.z, w1 = W / b.z, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), rho = TOKEN.rho, r2 = rho * rho, r4 = r2 * r2;
    var S_, r0 = 0;
    if (d < 1) { S_ = Math.abs(Math.log(w1 / w0)) / rho; return { d: d, dx: dx, dy: dy, w0: w0, w1: w1, S: S_, zoomOnly: true, r0: 0, rho: rho }; }
    var b0 = (w1 * w1 - w0 * w0 + r4 * d * d) / (2 * w0 * r2 * d), b1 = (w1 * w1 - w0 * w0 - r4 * d * d) / (2 * w1 * r2 * d);
    r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0); var r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
    S_ = (r1 - r0) / rho;
    return { d: d, dx: dx, dy: dy, w0: w0, w1: w1, S: S_, r0: r0, rho: rho };
  }
  function vwAt(v, p) { /* p 0..1 along the path */
    if (v.zoomOnly) { var w = v.w0 * Math.pow(v.w1 / v.w0, p); return { u: 0, w: w }; }
    var s = p * v.S, rho = v.rho, r2 = rho * rho, w2 = v.w0 * Math.cosh(v.r0) / Math.cosh(rho * s + v.r0);
    var u = v.w0 / r2 * Math.cosh(v.r0) * Math.tanh(rho * s + v.r0) - v.w0 / r2 * Math.sinh(v.r0);
    return { u: u / v.d, w: w2 };
  }
  function startFly(target, paused) {
    var from = { x: cam.x, y: cam.y, z: cam.z };
    if (reduce) {
      tween = { reduce: true, from: from, to: target, t0: performance.now(), dur: TOKEN.reduceMs, v: null, manual: paused ? 0 : null };
      return TOKEN.reduceMs;
    }
    var v = vanWijk(from, target), dur = clamp(TOKEN.camMin + TOKEN.camPerS * v.S, TOKEN.camMin, TOKEN.camMax);
    tween = { from: from, to: target, v: v, t0: performance.now(), dur: dur, manual: paused ? 0 : null };
    settle = null;
    return dur;
  }
  function tweenState(p) {
    var tw = tween;
    if (tw.reduce) {
      var q = smooth(p); return { x: tw.from.x + (tw.to.x - tw.from.x) * q, y: tw.from.y + (tw.to.y - tw.from.y) * q, z: tw.from.z * Math.pow(tw.to.z / tw.from.z, q), fade: 1 - Math.sin(Math.PI * clamp(p, 0, 1)) * 0.85 };
    }
    var e = camEase(clamp(p, 0, 1)), r = vwAt(tw.v, e);
    return { x: tw.from.x + tw.v.dx * r.u, y: tw.from.y + tw.v.dy * r.u, z: W / r.w };
  }
  function tickCam(t) {
    var fade = 1;
    if (tween) {
      var p = tween.manual != null ? tween.manual : (t - tween.t0) / tween.dur;
      var st = tweenState(p); cam.x = st.x; cam.y = st.y; cam.z = st.z; fade = st.fade == null ? 1 : st.fade;
      if (tween.manual == null && p >= 1) { cam.x = tween.to.x; cam.y = tween.to.y; cam.z = tween.to.z; tween = null; if (!reduce) settle = { t0: t }; fade = 1; onArrive(); }
    }
    var zz = cam.z;
    if (settle) { var q = (t - settle.t0) / TOKEN.settleMs; if (q >= 1) settle = null; else zz = cam.z * (1 - TOKEN.settleAmp * Math.sin(2 * Math.PI * q) * (1 - q)); }
    drawCam(cam.x, cam.y, zz, fade);
  }
  var lastZ = -1, wallEl = scene.layers.wall, worldEl = scene.layers.world, nearEl = scene.layers.near;
  function drawCam(x, y, z, fade) {
    var zr = 0.3, zw = zr * Math.pow(z / zr, 0.88), cwx = HOME[0] + (x - HOME[0]) * 0.82, cwy = HOME[1] + (y - HOME[1]) * 0.82;
    var zn = z * 1.08, cnx = HOME[0] + (x - HOME[0]) * 1.12, cny = HOME[1] + (y - HOME[1]) * 1.12;
    worldEl.setAttribute("transform", "translate(" + (W / 2 - x * z).toFixed(2) + " " + (H / 2 - y * z).toFixed(2) + ") scale(" + z.toFixed(5) + ")");
    wallEl.setAttribute("transform", "translate(" + (W / 2 - cwx * zw).toFixed(2) + " " + (H / 2 - cwy * zw).toFixed(2) + ") scale(" + zw.toFixed(5) + ")");
    nearEl.setAttribute("transform", "translate(" + (W / 2 - cnx * zn).toFixed(2) + " " + (H / 2 - cny * zn).toFixed(2) + ") scale(" + zn.toFixed(5) + ")");
    worldEl.style.opacity = fade; 
    if (Math.abs(z - lastZ) > 0.0005) { lastZ = z; lodUpdate(z); markerSize(z); }
    projX = x; projY = y; projZ = z;
  }
  var projX = 0, projY = 0, projZ = 1;
  function lodUpdate(z) {
    scene.lod.forEach(function (l) { l.n.style.opacity = clamp((z - l.z0) / (l.z1 - l.z0), 0, 1).toFixed(2); });
  }
  function toScreen(p) { return [W / 2 + (p[0] - projX) * projZ, H / 2 + (p[1] - projY) * projZ]; }
  function toWorld(px, py) { return [(px - W / 2) / projZ + projX, (py - H / 2) / projZ + projY]; }

  /* ---- navigation chain: links along a path, screws at stops ---- */
  var links = [], markers = [], linkEnds = [];
  var SVGNS = "http://www.w3.org/2000/svg";
  function mk(tag, a, p) { var n = document.createElementNS(SVGNS, tag); for (var k in a) n.setAttribute(k, a[k]); if (p) p.appendChild(n); return n; }
  function buildNav() {
    var pts = STOPS.map(function (s) { return s.marker; }), d = "M" + pts[0][0] + " " + pts[0][1];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      var c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += "C" + c1[0].toFixed(1) + " " + c1[1].toFixed(1) + " " + c2[0].toFixed(1) + " " + c2[1].toFixed(1) + " " + p2[0] + " " + p2[1];
    }
    var path = mk("path", { d: d, fill: "none" }, scene.nav), total = path.getTotalLength(), pitch = 21, n = Math.floor(total / pitch);
    var cum = [0], seg = 0; /* arc length at each marker: approximate by nearest sample */
    var samples = []; for (var j = 0; j <= n; j++) samples.push(path.getPointAtLength(j * pitch));
    pts.forEach(function (p, i) {
      var best = 0, bd = 1e9; samples.forEach(function (s, k) { var dd = Math.hypot(s.x - p[0], s.y - p[1]); if (dd < bd) { bd = dd; best = k; } });
      linkEnds.push(best);
    });
    var g = mk("g", { class: "chain" }, scene.nav);
    for (var k = 0; k <= n; k++) {
      var a = path.getPointAtLength(k * pitch), b = path.getPointAtLength(k * pitch + 1), ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
      var l = mk("g", { transform: "translate(" + a.x.toFixed(1) + " " + a.y.toFixed(1) + ") rotate(" + ang.toFixed(1) + ")", class: "link" }, g);
      if (k % 2) mk("rect", { x: -9, y: -4.6, width: 18, height: 9.2, rx: 4.6, fill: "none", "stroke-width": 2.6 }, l);
      else mk("rect", { x: -6, y: -2, width: 12, height: 4, rx: 2 }, l);
      l.style.transitionDelay = (k * 7) + "ms"; links.push(l);
    }
    path.remove();
    STOPS.forEach(function (s, i) {
      var m = mk("g", { transform: "translate(" + s.marker[0] + " " + s.marker[1] + ")", class: "marker" }, scene.nav);
      mk("circle", { r: 20, class: "mshadow", cx: 3, cy: 4 }, m);
      mk("circle", { r: 19, class: "mhead" }, m); mk("circle", { r: 19, class: "medge", fill: "none" }, m);
      var sl = mk("path", { d: "M-12 0H12", class: "mslot" }, m);
      var hit = mk("circle", { r: 30, class: "hit mhit" }, m); hit.setAttribute("data-i", i);
      var wrap = mk("g", { "pointer-events": "none" }, m); wrap.appendChild(sl);
      m.slotEl = sl; m.hitEl = hit; markers.push(m);
    });
  }
  function markerSize(z) {
    var s = Math.max(1, 8.5 / (19 * z)), hr = 30 / (z * s);
    markers.forEach(function (m, i) { m.setAttribute("transform", "translate(" + STOPS[i].marker[0] + " " + STOPS[i].marker[1] + ") scale(" + s.toFixed(3) + ")"); m.hitEl.setAttribute("r", hr.toFixed(1)); });
  }
  var litUpTo = -1;
  function setProgress(i) {
    litUpTo = i;
    links.forEach(function (l, k) { l.classList.toggle("lit", k <= linkEnds[i]); });
    markers.forEach(function (m, k) { m.slotEl.style.transform = k <= i ? "rotate(90deg)" : "rotate(0deg)"; m.classList.toggle("here", k === i); m.classList.toggle("reached", k <= i); });
  }
  buildNav();

  /* ---- labels and leaders ---- */
  var labelsEl = $("labels"), leadEl = $("lead"), liveLabels = {};
  var turnsBase = { eacc: 0 };
  function setLabels(list, drawDelay) {
    if (W < 360) list = list.slice(0, 2); var keep = {}; list.forEach(function (l) { keep[l.id] = 1; });
    Object.keys(liveLabels).forEach(function (id) { if (!keep[id]) { var o = liveLabels[id]; o.el.classList.remove("on"); o.path.classList.remove("on"); (function (o) { setTimeout(function () { o.el.remove(); o.path.remove(); }, 260); })(o); delete liveLabels[id]; } });
    if (W < 360) list = list.slice(0, 2);
    list.forEach(function (l) {
      var o = liveLabels[l.id];
      if (!o) {
        var e = document.createElement("div"); e.className = "lab"; e.textContent = l.text; labelsEl.appendChild(e);
        var p = mk("path", { class: "leader", pathLength: 1 }, leadEl); o = { el: e, path: p, def: l }; liveLabels[l.id] = o;
      }
      o.def = l; o.el.firstChild.nodeValue = l.text; o.el.dataset.live = l.live || "";
      setTimeout(function () { o.el.classList.add("on"); o.path.classList.add("on"); }, drawDelay || 0);
    });
  }
  function livetext(o) {
    var l = o.def, d = derivedNow, e = (d.Eacc - turnsBase.eacc);
    if (l.live === "period") return "one swing  " + (2 * Math.PI * Math.sqrt(S.len / G9)).toFixed(2) + " s";
    if (l.live === "wound") return "mainspring  " + Math.round(S.wound * 100) + "% wound";
    if (l.live === "turns-mid") return "60t wheel  " + Math.abs(e / 60 / 360).toFixed(2) + " turns";
    if (l.live === "turns-third") return "80t wheel  " + Math.abs(e / 60 / 360 * 6).toFixed(2) + " turns";
    if (l.live === "turns-esc") return "escape wheel  " + Math.abs(e / 360).toFixed(1) + " turns";
    return l.text;
  }
  function placeLabels() {
    var placed = [], tb = $("topbar").getBoundingClientRect(); placed.push({ x: tb.left - 4, y: tb.top - 2, w: tb.width + 8, h: tb.height + 4 }); if (!phone) { var cb = sheet.getBoundingClientRect(); placed.push({ x: cb.left - 6, y: cb.top - 6, w: cb.width + 12, h: cb.height + 12 }); }
    for (var id in liveLabels) {
      var o = liveLabels[id], l = o.def, a = toScreen(l.at);
      if (l.live) { var t = livetext(o); if (o.el.textContent !== t) o.el.textContent = t; }
      var bw = o.el.offsetWidth, bh = o.el.offsetHeight, k = land ? 0.62 : phone ? 0.78 : 1;
      var lx = a[0] + l.off[0] * k, ly = a[1] + l.off[1] * k;
      if (lx + bw > limitR - 8 || lx < 8) { var lx2 = l.off[0] < 0 ? a[0] - l.off[0] * k : a[0] - l.off[0] * k - bw; if (lx2 >= 8 && lx2 + bw <= limitR - 8) lx = lx2; }
      lx = clamp(lx, 8, limitR - bw - 8); ly = clamp(ly, rect.y + 6, rect.y + rect.h - bh - 6);
      if (phone && l.noPhone) { o.el.style.display = "none"; o.path.style.display = "none"; continue; } else { o.el.style.display = ""; o.path.style.display = ""; }
      for (var pass = 0; pass < 6; pass++) { var hit = false; placed.forEach(function (q) { if (lx < q.x + q.w + 6 && lx + bw + 6 > q.x && ly < q.y + q.h + 4 && ly + bh + 4 > q.y) { ly = (q.y + q.h + 6 + bh > rect.y + rect.h - 6) ? q.y - bh - 6 : q.y + q.h + 6; hit = true; } }); if (!hit) break; }
      ly = clamp(ly, rect.y + 6, rect.y + rect.h - bh - 6); placed.push({ x: lx, y: ly, w: bw, h: bh });
      o.el.style.transform = "translate(" + lx.toFixed(1) + "px," + ly.toFixed(1) + "px)";
      var ex = lx + (a[0] > lx + bw / 2 ? bw : 0), ey = ly + bh;
      var bx = clamp(a[0], lx, lx + bw);
      o.path.setAttribute("d", "M" + lx.toFixed(1) + " " + ey.toFixed(1) + "H" + (lx + bw).toFixed(1) + "L" + a[0].toFixed(1) + " " + a[1].toFixed(1) + "m-4 -4l8 8m0 -8l-8 8");
    }
  }

  /* ---- sheet and tour flow ---- */
  var done = [], current = 0, live = false, hintTimer = null;
  var sheet = $("sheet"), nextBtn = $("next");
  function setCopy(i) {
    var s = STOPS[i]; $("q").textContent = s.q; $("a").textContent = (H < 700 && s.short) ? s.short : s.a; $("nextq").textContent = s.next;
    $("hint").textContent = s.hint; $("alt").textContent = s.alt;
    $("slidewrap").hidden = s.touch !== "explode"; $("hint").textContent = s.touch === "explode" ? "" : s.hint;
    $("nextlabel").textContent = i === STOPS.length - 1 ? "Explore it" : "Next";
    $("back").classList.toggle("gone", i === 0);
  }
  function showCopy(show) { sheet.classList.toggle("hide", !show); }
  function setLit() {
    var lit = !!done[current];
    nextBtn.classList.toggle("lit", lit); nextBtn.setAttribute("aria-disabled", lit ? "false" : "true"); sheet.classList.toggle("lit", lit);
  }
  var arriveCb = null, arriveTimers = [];
  function later(fn, ms) { arriveTimers.push(setTimeout(fn, ms)); }
  /* desktop card docks to the corner opposite the focus; rect is the clear area */
  function applyDock(i) {
    if (phone) return;
    var w = sheet.offsetWidth, m = parseFloat(getComputedStyle(sheet).left) || 24, r = STOPS && STOPS[i] && STOPS[i].dock === "r";
    var tx = r ? W - w - 2 * m : 0, L = m + tx, R = L + w;
    sheet.style.transform = "translateX(" + tx + "px)";
    rect = r ? { x: 0, y: 0, w: L + 10, h: H } : { x: R - 10, y: 0, w: W - (R - 10), h: H };
    var v = $("veil"); v.style.setProperty("--cx", (rect.x + rect.w / 2) + "px"); v.style.setProperty("--cy", (rect.y + rect.h / 2) + "px");
  }
  function goTo(i, opts) {
    opts = opts || {};
    i = clamp(i, 0, STOPS.length - 1); arriveTimers.forEach(clearTimeout); arriveTimers = [];
    var prev = current; current = i; live = false;
    explore = false; document.body.classList.remove("explore");
    $("leave").hidden = true; var s = STOPS[i], dur;
    var dim = i <= 3 ? "0.2" : "1"; scene.hMin.g.style.opacity = dim; scene.hHour.g.style.opacity = dim;
    showCopy(false); $("veil").classList.remove("on"); setProgress(Math.max(i, litUpTo > i ? i : i));
    $("slip").style.opacity = (i === 6 && !phone) ? 1 : 0;
    applyDock(i); dur = startFly(targetFor(i), opts.paused);
    if (i === 5) { startExplode(1); } else if (S.ex > 0) { startExplode(0); }
    turnsBase.eacc = derivedNow ? derivedNow.Eacc : 0; resetTouch(i);
    setLabels([], 0); 
    if (opts.paused) { pendingArrive = { i: i }; return; }
    schedule(i, dur);
  }
  var pendingArrive = null;
  function schedule(i, dur) {
    /* choreography: camera, spotlight, annotation, copy, touch */
    later(function () { if (STOPS[i].spot && !explore) $("veil").classList.add("on"); }, Math.max(0, dur * 0.8));
    later(function () { setLabels(STOPS[i].labels, 0); }, dur * 0.9);
    later(function () { setCopy(i); showCopy(true); setLit(); }, dur + 120);
    later(function () { if (i === 0 && !cuedMarkers) { cuedMarkers = true; markers.forEach(function (m, k) { setTimeout(function () { m.classList.add("pulse"); setTimeout(function () { m.classList.remove("pulse"); }, 2000); }, 500 + k * 120); }); } live = true; sheet.classList.add("live"); cueRing(false); armIdleCue(); if (i === STOPS.length - 1) replayTrail(); }, dur + 260);
  }
  function onArrive() { }
  function replayTrail() {
    links.forEach(function (l) { l.classList.remove("lit"); l.style.transition = "none"; });
    void svg.getBoundingClientRect();
    links.forEach(function (l, k) { l.style.transition = ""; l.style.transitionDelay = (k * 7) + "ms"; });
    later(function () { links.forEach(function (l) { l.classList.add("lit"); }); }, 60);
    later(function () { done[STOPS.length - 1] = true; setLit(); }, 60 + links.length * 7 + 400);
  }
  function next() {
    if (explore) return;
    if (!done[current]) { cueRing(true); nextBtn.classList.remove("nope"); void nextBtn.offsetWidth; nextBtn.classList.add("nope"); return; }
    ratchetClick();
    if (current === STOPS.length - 1) { enterExplore(); return; }
    goTo(current + 1);
  }
  function back() { if (explore) return leaveExplore(); if (current > 0) goTo(current - 1); }
  var tooth = 0;
  (function () { /* ratchet wheel: clean sawtooth gear with spokes, one tooth per press */
    var w = $("rwheel"), N = 12, d = "", st = 2 * Math.PI / N, R0 = 18, R1 = 24;
    function P(r, a) { return (r * Math.cos(a)).toFixed(2) + " " + (r * Math.sin(a)).toFixed(2); }
    for (var k = 0; k < N; k++) {
      var a0 = k * st - Math.PI / 2;
      d += (k ? "L" : "M") + P(R0, a0) + "L" + P(R1, a0 + st * 0.78) + "L" + P(R0, a0 + st * 0.84) + "L" + P(R0, a0 + st);
    }
    mk("path", { d: d + "Z", class: "rwheel-body" }, w);
    mk("circle", { r: 14, class: "rwheel-hub" }, w);
    for (var s = 0; s < 4; s++) mk("rect", { x: -1.8, y: -15, width: 3.6, height: 30, class: "rwheel-body", transform: "rotate(" + (s * 45) + ")" }, w);
    mk("circle", { r: 5, class: "rwheel-body" }, w);
    mk("circle", { r: 1.8, class: "rwheel-hub" }, w);
  })();
  function ratchetClick() { tooth += 30; $("rwheel").style.transform = "rotate(" + tooth + "deg)"; var p = $("pawl"); p.classList.remove("flick"); void p.getBoundingClientRect(); p.classList.add("flick"); }

  /* ---- cue ring + idle cue ---- */
  var cue = mk("circle", { r: 70, class: "cue" }, scene.L.nav);
  function cuePos(i) {
    var t = STOPS[i].touch;
    if (t === "bob") { return [G.PV[0], G.PV[1] + S.len * G.PEND_SCALE]; }
    if (t === "hold") return [G.AP[0], G.AP[1] + 200];
    if (t === "key") return G.B; if (t === "wheel" || t === "minute") return G.C;
    if (t === "explode") return [1100, 850]; return [1100, 850];
  }
  function cueRing(show) {
    if (STOPS[current].touch === "none" && !show) return;
    var p = cuePos(current); cue.setAttribute("cx", p[0]); cue.setAttribute("cy", p[1]);
    cue.style.setProperty("--r", (STOPS[current].touch === "bob" ? 150 : STOPS[current].touch === "minute" ? 420 : 180));
    cue.classList.remove("go"); void cue.getBoundingClientRect(); if (show || true) cue.classList.add("go");
  }
  function armIdleCue() { clearTimeout(hintTimer); hintTimer = setTimeout(function () { if (!done[current] && live && !explore) { cueRing(true); armIdleCue(); } }, 6500); }

  /* ---- touch ---- */
  var drag = null, touchStats = {};
  function resetTouch(i) { touchStats = { min: S.len, max: S.len, held: 0, key0: S.wound, rot: 0, ex0: S.ex, moved: 0 }; }
  function markDone(ok) { if (ok && !done[current]) { done[current] = true; setLit(); } }
  function angAround(c, e) { var w = toWorld(e.clientX, e.clientY); return Math.atan2(w[1] - c[1], w[0] - c[0]); }
  svg.addEventListener("pointerdown", function (e) {
    if (e.target.classList && e.target.classList.contains("mhit")) {
      var mi = +e.target.getAttribute("data-i"); clearTimeout(peekT); peekShown = false;
      peekT = setTimeout(function () { peekShown = true; showPeek(mi); }, 450);
      var up = function () { removeEventListener("pointerup", up); clearTimeout(peekT); hidePeek(); if (!peekShown && (mi !== current || explore)) goTo(mi); };
      addEventListener("pointerup", up); return;
    }
    if (explore) { drag = { kind: "pan", x: e.clientX, y: e.clientY, pts: {} }; ptrs[e.pointerId] = e; svg.setPointerCapture(e.pointerId); return; }
    if (!live) return;
    var t = STOPS[current].touch, ok = false, wp = toWorld(e.clientX, e.clientY);
    var nearKey = Math.hypot(wp[0] - G.B[0], wp[1] - G.B[1]) < 185 * 1, nearPend = Math.abs(wp[0] - G.PV[0]) < 160 && wp[1] > G.PV[1];
    if (t === "bob") { ok = e.target === scene.pend.hit || e.target === scene.pend.hold || nearPend; if (ok) drag = { kind: "bob" }; }
    else if (t === "hold") { ok = e.target === scene.pend.hit || e.target === scene.pend.hold || e.target === scene.anchorHit || nearPend || Math.hypot(wp[0] - G.AP[0], wp[1] - G.AP[1] - 70) < 120; if (ok) { drag = { kind: "hold" }; S.hold = true; sheet.classList.add("holding"); } }
    else if (t === "key") { ok = e.target === scene.key.hit || nearKey; if (ok) drag = { kind: "key", a: angAround(G.B, e) }; }
    else if (t === "wheel" || t === "minute") { ok = true; drag = { kind: "rot", a: angAround(G.C, e) }; }
    if (ok) { svg.setPointerCapture(e.pointerId); e.preventDefault(); cue.classList.remove("go"); } else if (t !== "none") cueRing(true);
  });
  var peekT = 0, peekShown = false, peekEl = $("peek");
  function showPeek(i) { var p = toScreen(STOPS[i].marker); peekEl.textContent = (i + 1) + ". " + STOPS[i].q; peekEl.style.transform = "translate(" + clamp(p[0] - 20, 8, W - 270) + "px," + clamp(p[1] - 54, 8, H - 60) + "px)"; peekEl.classList.add("on"); }
  function hidePeek() { peekEl.classList.remove("on"); }
  svg.addEventListener("pointerover", function (e) { if (e.pointerType === "mouse" && performance.now() - lastMoveT < 500 && e.target.classList && e.target.classList.contains("mhit")) showPeek(+e.target.getAttribute("data-i")); });
  svg.addEventListener("pointerout", function (e) { if (e.pointerType === "mouse") hidePeek(); });
  var ptrs = {}, pinch = null, cuedMarkers = false;
  var lastMoveT = 0;
  svg.addEventListener("pointermove", function (e) {
    if (e.pointerType === "mouse") lastMoveT = performance.now();
    if (!drag) return;
    if (drag.kind === "pan") {
      ptrs[e.pointerId] = e; var ids = Object.keys(ptrs);
      if (ids.length >= 2) { var a = ptrs[ids[0]], b = ptrs[ids[1]], dd = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) zoomAt((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2, dd / pinch); pinch = dd; return; }
      cam.x -= (e.clientX - drag.x) / cam.z; cam.y -= (e.clientY - drag.y) / cam.z; drag.x = e.clientX; drag.y = e.clientY; clampCam(); return;
    }
    if (drag.kind === "bob") { var w = toWorld(e.clientX, e.clientY); S.lenT = clamp((w[1] - G.PV[1] - 8) / G.PEND_SCALE, 0.6, 1.1); touchStats.min = Math.min(touchStats.min, S.lenT); touchStats.max = Math.max(touchStats.max, S.lenT); markDone(touchStats.max - touchStats.min > 0.16); }
    else if (drag.kind === "key") { var a2 = angAround(G.B, e), d = a2 - drag.a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; drag.a = a2; if (d > 0) { S.key += d * 180 / Math.PI; S.wound = clamp(S.wound + d / (4 * Math.PI) * 0.6, 0, 1); markDone(S.wound >= touchStats.key0 + 0.3 || S.wound > 0.85); } }
    else if (drag.kind === "rot") { var a3 = angAround(G.C, e), d3 = a3 - drag.a; while (d3 > Math.PI) d3 -= 2 * Math.PI; while (d3 < -Math.PI) d3 += 2 * Math.PI; drag.a = a3; var deg = d3 * 180 / Math.PI; S.eman += 60 * deg; touchStats.rot += Math.abs(deg); markDone(touchStats.rot >= (STOPS[current].touch === "minute" ? 330 : 150)); }
  });
  function endDrag(e) { delete ptrs[e.pointerId]; pinch = null; if (drag && drag.kind === "hold") { S.hold = false; sheet.classList.remove("holding"); } drag = null; }
  svg.addEventListener("pointerup", endDrag); svg.addEventListener("pointercancel", endDrag);
  svg.addEventListener("wheel", function (e) { if (!explore) return; e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
  function zoomAt(px, py, k) { var before = toWorld(px, py); cam.z = clamp(cam.z * k, zMin, 2.4); projZ = cam.z; var after = toWorld(px, py); cam.x += before[0] - after[0]; cam.y += before[1] - after[1]; clampCam(); }
  var zMin = 0.12;
  function clampCam() { cam.x = clamp(cam.x, 300, 2200); cam.y = clamp(cam.y, 250, 1650); }
  $("slide").addEventListener("input", function (e) {
    S.exAuto = null; S.ex = e.target.value / 1000; applyExplode(); touchStats.moved += 1;
    markDone(Math.abs(S.ex - touchStats.ex0) > 0.25 || S.ex > 0.9);
  });
  function startExplode(to) {
    var from = S.ex, t0 = performance.now(), dur = to ? TOKEN.explodeIn : TOKEN.explodeOut; if (reduce) dur = 1;
    S.exAuto = { from: from, to: to, t0: t0 + (to ? 700 : 0), dur: dur };
  }
  function enterExplore() { $("leave").hidden = false; $("slip").style.opacity = phone ? 0 : 1; explore = true; document.body.classList.add("explore"); $("veil").classList.remove("on"); setLabels([], 0); cam.z = cam.z; setCopy(current); showCopy(true); }
  function leaveExplore() { goTo(current); }
  $("leave").addEventListener("click", function () { goTo(STOPS.length - 1); });

  /* keyboard */
  addEventListener("keydown", function (e) {
    if (e.target && e.target.tagName === "INPUT" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) return;
    if (e.key === "ArrowRight" || e.key === " " || e.key === "ArrowDown") { e.preventDefault(); next(); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); back(); }
    else if (e.key === "Escape" && explore) leaveExplore();
  });
  nextBtn.addEventListener("click", next); $("back").addEventListener("click", back);
  $("reset").addEventListener("click", function () { done = []; litUpTo = -1; S.wound = 0.38; S.lenT = 0.994; goTo(0); });

  $("theme").addEventListener("click", function () { var d = root.dataset.theme === "dark"; root.dataset.theme = d ? "light" : "dark"; $("theme").setAttribute("aria-checked", !d); $("th-knob").style.transform = d ? "translateX(0)" : "translateX(24px)"; veilColor(); });
  function veilColor() { }

  /* ---- layout ---- */
  function measureSheet() {
    sheet.style.minHeight = ""; var mx = 0, was = current;
    var wasHide = sheet.classList.contains("hide"); sheet.classList.remove("hide");
    for (var i = 0; i < STOPS.length; i++) { setCopy(i); mx = Math.max(mx, sheet.getBoundingClientRect().height); }
    setCopy(was); if (wasHide) sheet.classList.add("hide"); if (!land) sheet.style.minHeight = Math.ceil(mx) + "px";
  }
  function layout() {
    W = innerWidth; H = innerHeight; phone = W < 760 || H < 480; land = H < 480 && W > H;
    svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("viewBox", "0 0 " + W + " " + H); leadEl.setAttribute("width", W); leadEl.setAttribute("height", H);
    document.body.classList.toggle("phone", phone); document.body.classList.toggle("land", land);
    if (STOPS) { sheet.style.minHeight = ""; measureSheet(); }
    var sr = sheet.getBoundingClientRect();
    limitR = land ? sr.left : W;
    if (phone && !land) rect = { x: 0, y: 54, w: W, h: Math.max(120, sr.top - 54) };
    else if (land) rect = { x: 0, y: 0, w: sr.left + 10, h: H };
    else applyDock(current);
    UNIT = land ? 70 : phone ? 100 : (W > 1100 ? 150 : 120);
    var v = $("veil"); v.style.setProperty("--cx", (rect.x + rect.w / 2) + "px"); v.style.setProperty("--cy", (rect.y + rect.h / 2) + "px");
    v.style.setProperty("--rx", (rect.w * 0.62) + "px"); v.style.setProperty("--ry", (rect.h * 0.62) + "px");
    zMin = Math.min(rect.w * 0.9 / 1700, rect.h * 0.9 / 1500) * 0.7;
    lastZ = -1;
    if (cur >= 0 && !tween && !explore) { var t = targetFor(current); cam.x = t.x; cam.y = t.y; cam.z = t.z; }
  }
  addEventListener("resize", layout);

  /* ---- main loop ---- */
  var derivedNow = derived(), last = performance.now(), running = true;
  function frame(t) {
    var dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (!S.hold) {
      S.len += (S.lenT - S.len) * Math.min(1, dt * 10);
      var tau = Math.PI * Math.sqrt(S.len / G9); S.p += dt / tau; S.wound = Math.max(0.05, S.wound - dt * 0.00002);
    } else if (STOPS[current].touch === "hold") { touchStats.held += dt; markDone(touchStats.held > 1.2); }
    if (S.exAuto) { var q = (t - S.exAuto.t0) / S.exAuto.dur; if (q >= 0) { S.ex = S.exAuto.from + (S.exAuto.to - S.exAuto.from) * (S.exAuto.to ? expoOut(clamp(q, 0, 1)) : smooth(q)); if (q >= 1) S.exAuto = null; $("slide").value = Math.round(S.ex * 1000); applyExplode(); } }
    derivedNow = derived();
    scene.setPendLen(S.len); scene.setWound(S.wound);
    (function () { var n = Math.floor(S.p), f = S.p - n, o = Math.max(0, 1 - f * 5), even = n % 2 === 0; scene.flashes[0].style.opacity = even ? o : 0; scene.flashes[1].style.opacity = even ? 0 : o; })();
    scene.update({ M: derivedNow.M, phi: derivedNow.phi, anchor: derivedNow.anchor, min: derivedNow.min, hour: derivedNow.hour, sec: derivedNow.sec, key: derivedNow.key, shx: shx, shy: shy });
    tickCam(t);
    if (current === 5 && live && !tween && !explore && !phone) { var dt2 = dollyTarget(S.ex), kk = Math.min(1, dt * 7); cam.x += (dt2.x - cam.x) * kk; cam.y += (dt2.y - cam.y) * kk; cam.z += (dt2.z - cam.z) * kk; }
    placeLabels();
    requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", function () { last = performance.now(); });

  /* ---- boot ---- */
  scene.escTune = 0; scene.setPendLen(S.len); scene.setWound(S.wound);
  layout();
  var t0 = targetFor(0); cam.x = TOUR.scene.home[0]; cam.y = TOUR.scene.home[1]; cam.z = Math.min(rect.w * 0.9 / 1700, rect.h * 0.9 / 1500);
  cur = 0; current = 0;
  requestAnimationFrame(frame);
  setCopy(0); showCopy(false); setProgress(0);
  /* opening: from the whole movement into the first stop */
  setTimeout(function () { goTo(0); }, 400);
  setTimeout(function () { if (!phone) { $("kbd").classList.add("show"); setTimeout(function () { $("kbd").classList.remove("show"); }, 5200); } }, 2600);

  /* test hooks (no network, no storage) */
  window.__tour = { rectNow: function () { return rect; }, scr: function (x, y) { return toScreen([x, y]); },
    goTo: goTo, state: S, cam: cam, done: done, STOPS: STOPS,
    markDone: function () { done[current] = true; setLit(); },
    seek: function (p) { if (tween) { tween.manual = p; } },
    finishPaused: function () { if (pendingArrive) { var i = pendingArrive.i; pendingArrive = null; tween = null; var t = targetFor(i); cam.x = t.x; cam.y = t.y; cam.z = t.z; schedule(i, 10); } },
    isLive: function () { return live; }, startFly: startFly, targetFor: targetFor, explore: function () { enterExplore(); },
    setEx: function (v) { S.exAuto = null; S.ex = v; applyExplode(); }
  };
})();
