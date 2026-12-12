/* Engine: camera, choreography, touch, navigation. Content comes from stops.js, drawing from scene.js. */
(function () {
  var TOUR = window.TOUR, STOPS = TOUR.stops, G = Scene.geom;
  var $ = function (id) { return document.getElementById(id); };
  var svg = $("stage"), root = document.documentElement;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- motion tokens: every duration and curve lives here ---- */
  var TOKEN = {
    camMin: 700, camMax: 1350, camPerS: 380, settleMs: 260, settleAmp: 0.010,
    camEase: [0.65, 0, 0.35, 1], spotMs: 450, annotateMs: 380, copyMs: 260,
    rho: 1.42, reduceMs: 300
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

  /* ---- car state: one rolling simulation ----
     speed in scene km/h (0..120). pedal 0..1. regen 0..1 (driver demand).
     The physics: driving drains the battery and spins the wheels; braking with the
     motor (regen) pushes charge back, with torque that fades as speed falls. */
  var S = {
    speed: 62, pedal: 0, regen: 0.55, wheel: 0, rotorA: 0,
    flow: 0.35,          /* signed flow along the cable: + drive (out of battery), - charge (into battery) */
    discT: 24,           /* disc temperature, deg C */
    batt: 0.62,          /* battery state of charge 0..1 */
    blendR: 0,           /* regen share of braking right now 0..1 */
    holdT: 0,            /* pedal hold accumulator for stop completion */
    handSpin: 0          /* hand-driven wheel angle for the dynamo stop */
  };
  function derived() {
    var rpmK = clamp(S.speed / 100, 0, 1.2);              /* back-EMF scales with wheel speed */
    var regenCap = rpmK * (S.batt > 0.985 || S.batt < 0.02 ? 0.15 : 1); /* full/empty battery refuses */
    var regenNow = S.pedal * S.regen * regenCap;          /* actual motor braking 0..1 */
    var friction = Math.max(0, S.pedal - regenNow);       /* discs cover the rest */
    var kw = regenNow * 92;                               /* display power back to battery */
    return {
      regenNow: regenNow, friction: friction, kw: kw,
      blendR: S.pedal > 0.02 ? regenNow / Math.max(S.pedal, 0.001) : 1,
      ampsOut: S.handSpin * 14, flow: -regenNow * 2 + (S.pedal > 0.02 ? 0 : 0.35)
    };
  }

  /* ---- camera ---- */
  var cam = { x: TOUR.scene.home[0], y: TOUR.scene.home[1], z: 0.3 }, tween = null, settle = null, cur = -1;
  var HOME = TOUR.scene.home;
  function targetFor(i) { var s = STOPS[i]; return targetForRegion((land && s.regionLand) || (phone && s.regionPhone) || s.region); }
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

  /* ---- navigation chain: the high-voltage cable, terminal posts at stops ---- */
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
    var path = mk("path", { d: d, fill: "none" }, scene.nav), total = path.getTotalLength(), pitch = 26, n = Math.floor(total / pitch);
    var cum = [0], seg = 0;
    var samples = []; for (var j = 0; j <= n; j++) samples.push(path.getPointAtLength(j * pitch));
    pts.forEach(function (p, i) {
      var best = 0, bd = 1e9; samples.forEach(function (s, k) { var dd = Math.hypot(s.x - p[0], s.y - p[1]); if (dd < bd) { bd = dd; best = k; } });
      linkEnds.push(best);
    });
    var g = mk("g", { class: "chain" }, scene.nav);
    for (var k = 0; k <= n; k++) {
      var a = path.getPointAtLength(k * pitch), b = path.getPointAtLength(k * pitch + 1), ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
      var l = mk("g", { transform: "translate(" + a.x.toFixed(1) + " " + a.y.toFixed(1) + ") rotate(" + ang.toFixed(1) + ")", class: "link" }, g);
      /* cable segment: rounded dash of orange conduit */
      mk("rect", { x: -13, y: -3.4, width: 26, height: 6.8, rx: 3.4, class: "cable-seg" }, l);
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
  var flowBase = { batt: 0.62 };
  function setLabels(list, drawDelay) {
    if (W < 360) list = list.slice(0, 2); var keep = {}; list.forEach(function (l) { keep[l.id] = 1; });
    Object.keys(liveLabels).forEach(function (id) { if (!keep[id]) { var o = liveLabels[id]; o.el.classList.remove("on"); o.path.classList.remove("on"); (function (o) { setTimeout(function () { o.el.remove(); o.path.remove(); }, 260); })(o); delete liveLabels[id]; } });
    list.forEach(function (l) {
      var o = liveLabels[l.id];
      if (!o) {
        var e = document.createElement("div"); e.className = "lab"; e.textContent = l.text; labelsEl.appendChild(e);
        var p = mk("path", { class: "leader", pathLength: 1 }, leadEl); o = { el: e, path: p, def: l }; liveLabels[l.id] = o;
      }
      o.def = l; o.el.firstChild.nodeValue = (W <= 340 && l.textSmall) ? l.textSmall : l.text; o.el.dataset.live = l.live || "";
      setTimeout(function () { o.el.classList.add("on"); o.path.classList.add("on"); }, drawDelay || 0);
    });
  }
  function livetext(o) {
    var l = o.def, d = derivedNow;
    if (l.live === "disc-temp") return "disc  " + Math.round(S.discT) + "\u00B0C";
    if (l.live === "amps-out") return "current out  " + d.ampsOut.toFixed(0) + " amps";
    if (l.live === "regen-kw") return ((W <= 340 || (land && W <= 700)) ? "" : "drawing  ") + (S.regen * 92).toFixed(0) + " kW" + ((W <= 340 || (land && W <= 700)) ? "" : " power");
    if (l.live === "flow-dir") { var nowT = performance.now(); if (d.regenNow > 0.03) flowLatch = 1; var pre = W <= 340 ? "" : "flow  "; return (d.regenNow > 0.03 || flowLatch) ? pre + "wheel \u2192 battery" : pre + "battery \u2192 wheel"; }
    if (l.live === "blend-bar") return "regen " + Math.round(d.blendR * 100) + "% / discs " + Math.round((1 - d.blendR) * 100) + "%";
    if (l.live === "inv-flow") { return l.text; }
    if (l.live === "speed-km") return "speed  " + Math.round(S.speed) + " km/h";
    if (l.live === "batt-pct") return "battery  " + Math.round(S.batt * 100) + "%";
    return l.text;
  }
  function placeLabels() {
    var segs = [], placed = [], tb = $("topbar").getBoundingClientRect(); placed.push({ x: tb.left - 10, y: tb.top - 6, w: tb.width + 20, h: tb.height + 12 }); var hp = $("holdpad").getBoundingClientRect(); if (hp.width > 0) placed.push({ x: hp.left - 8, y: hp.top - 8, w: hp.width + 16, h: hp.height + 16 }); var gg = $("gauge").getBoundingClientRect(); if (gg.width > 0) placed.push({ x: gg.left - 8, y: gg.top - 8, w: gg.width + 16, h: gg.height + 16 }); var dy = $("dyn").getBoundingClientRect(); if (dy.width > 0) placed.push({ x: dy.left - 8, y: dy.top - 8, w: dy.width + 16, h: dy.height + 16 }); var mkr = $("mkey").getBoundingClientRect(); if (mkr.width > 0) placed.push({ x: mkr.left - 8, y: mkr.top - 8, w: mkr.width + 16, h: mkr.height + 16 }); [].forEach.call(document.querySelectorAll("#topbar button, #topbar [role=switch], #tl button"), function (b) { var br = b.getBoundingClientRect(); if (br.width) placed.push({ x: br.left - 8, y: br.top - 8, w: br.width + 16, h: br.height + 16 }); }); var tl = $("tl"); if (tl) { var tr = tl.getBoundingClientRect(); placed.push({ x: tr.left - 4, y: tr.top - 2, w: tr.width + 8, h: tr.height + 4 }); } if (!phone) { var cb = sheet.getBoundingClientRect(); placed.push({ x: cb.left - 6, y: cb.top - 6, w: cb.width + 12, h: cb.height + 12 }); }
    for (var id in liveLabels) {
      var o = liveLabels[id], l = o.def;
      var lat = (land && l.atLand) || (phone && !land && l.atPhone) || l.at;
      var loff = (land && l.offLand) || (phone && !land && l.offPhone) || l.off;
      var a = toScreen(lat);
      if (l.live) { var t = livetext(o); if (o.el.textContent !== t) o.el.textContent = t; }
      var bw = o.el.offsetWidth, bh = o.el.offsetHeight, k = land ? 0.62 : phone ? 0.78 : 1;
      var lx = a[0] + loff[0] * k, ly = a[1] + loff[1] * k;
      if (lx + bw > limitR - 8 || lx < 8) { var lx2 = loff[0] < 0 ? a[0] - loff[0] * k : a[0] - loff[0] * k - bw; if (lx2 >= 8 && lx2 + bw <= limitR - 8) lx = lx2; }
      lx = clamp(lx, 8, limitR - bw - 8); ly = clamp(ly, rect.y + 6, rect.y + rect.h - bh - 6);
      if ((phone && l.noPhone) || (W <= 340 && !land && l.noSmall)) { o.el.style.display = "none"; o.path.style.display = "none"; continue; } else { o.el.style.display = ""; o.path.style.display = ""; }
      var mk2 = STOPS.map(function (s2) { var p2 = toScreen(s2.marker); return { x: p2[0] - 30, y: p2[1] - 30, w: 60, h: 60 }; });
      var kz = (STOPS[current].keep || []).map(function (kp) { var s2 = toScreen(kp.c); return { x: s2[0], y: s2[1], r: kp.r * projZ }; });
      function segX(p, q, r, s) { function o(a1, b1, c1) { return (b1[0] - a1[0]) * (c1[1] - a1[1]) - (b1[1] - a1[1]) * (c1[0] - a1[0]); } return o(p, q, r) * o(p, q, s) < 0 && o(r, s, p) * o(r, s, q) < 0; }
      function clash(cx, cy) {
        var bad = 0; placed.concat(mk2).forEach(function (q) { if (cx < q.x + q.w + 8 && cx + bw + 8 > q.x && cy < q.y + q.h + 8 && cy + bh + 8 > q.y) bad++; });
        kz.forEach(function (z) { var nx = clamp(z.x, cx, cx + bw), ny = clamp(z.y, cy, cy + bh); if (Math.hypot(nx - z.x, ny - z.y) < z.r + 6) bad += 3; });
        var p0 = [clamp(a[0], cx, cx + bw), cy + bh];
        segs.forEach(function (sg) { if (segX(p0, a, sg[0], sg[1])) bad += 0.5; });
        placed.forEach(function (q) { if (q.seg) return; var cs4 = [[q.x, q.y], [q.x + q.w, q.y], [q.x + q.w, q.y + q.h], [q.x, q.y + q.h]]; for (var e = 0; e < 4; e++) if (segX(p0, a, cs4[e], cs4[(e + 1) % 4])) { bad += 0.5; break; } });
        return bad;
      }
      var best = null, bestBad = 99, cs = [[lx, ly]];
      [44, 76, 110, 150, 200, 260].forEach(function (r) { for (var an = 0; an < 12; an++) { var ag = an * Math.PI / 6; cs.push([lx + r * Math.cos(ag), ly + r * Math.sin(ag)]); } });
      for (var ci = 0; ci < cs.length; ci++) {
        var cx2 = clamp(cs[ci][0], 8, limitR - bw - 8), cy2 = clamp(cs[ci][1], rect.y + 6, rect.y + rect.h - bh - 6), b2 = clash(cx2, cy2);
        if (Math.hypot(cx2 - a[0], cy2 - a[1]) > 520) continue;
        if (b2 < bestBad) { bestBad = b2; best = [cx2, cy2]; if (!b2) break; }
      }
      if (bestBad > 0) { var bd = 1e9, bb = bestBad; for (var gx = 8; gx <= limitR - bw - 8; gx += 12) for (var gy = rect.y + 6; gy <= rect.y + rect.h - bh - 6; gy += 10) { var cb2 = clash(gx, gy); var dd = Math.hypot(gx - lx, gy - ly); if (cb2 < bb || (cb2 === bb && cb2 < bestBad && dd < bd)) { bb = cb2; bd = dd; best = [gx, gy]; } } bestBad = bb; }
      if (best) { lx = best[0]; ly = best[1]; }
      ly = clamp(ly, rect.y + 6, rect.y + rect.h - bh - 6); placed.push({ x: lx, y: ly, w: bw, h: bh }); segs.push([[clamp(a[0], lx, lx + bw), ly + bh], a]);
      o.el.style.transform = "translate(" + lx.toFixed(1) + "px," + ly.toFixed(1) + "px)";
      var ex = lx + (a[0] > lx + bw / 2 ? bw : 0), ey = ly + bh;
      o.path.setAttribute("d", "M" + lx.toFixed(1) + " " + ey.toFixed(1) + "H" + (lx + bw).toFixed(1) + "L" + a[0].toFixed(1) + " " + a[1].toFixed(1) + "m-4 -4l8 8m0 -8l-8 8");
    }
  }

  /* ---- sheet and tour flow ---- */
  var done = [], current = 0, live = false, hintTimer = null;
  var flowLatch = 0; var sheet = $("sheet"), nextBtn = $("next");
  var ans = [], beat = { pedal: 0, spin: 0 };
  function answerBeat(i, right) {
    var id = STOPS[i].id, k = right ? 1 : 1.7; cueRing(true);
    var stg = $("stage"); stg.classList.remove("brk"); void stg.getBoundingClientRect(); if (!right) stg.classList.add("brk");
    if (id === "dynamo") beat.spin = 1.4 * k; else if (id === "say") { replayTrail(); }
    else { if (!right && id === "drag") { S.regen = 1; setTimeout(function () { S.regen = $("slide").value / 1000; }, 2200); } beat.pedal = 1.1 * k; }
    sheet.classList.remove("pulse"); void sheet.offsetWidth; sheet.classList.add("pulse");
  }
  function renderAsk(i) {
    var s = STOPS[i], box = $("chips"), k = ans[i];
    box.textContent = "";
    if (k != null) { $("a").setAttribute("data-ok", k === s.ok ? "1" : "0"); $("a").textContent = s.opts[k].r; $("a").hidden = false; box.hidden = true; return; }
    $("a").hidden = true; box.hidden = false;
    s.opts.forEach(function (o, n) {
      var b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = o.t;
      b.addEventListener("click", function () { ans[i] = n; $("sheet").classList.add("answered"); renderAsk(i); var ae = $("a"); ae.classList.remove("in"); void ae.offsetWidth; ae.classList.add("in"); ae.setAttribute("data-ok", n === s.ok ? "1" : "0"); answerBeat(i, n === s.ok); setLit(); armIdleCue(); });
      box.appendChild(b);
    });
  }
  function setCopy(i) {
    flowLatch = 0;
    var s = STOPS[i]; $("sheet").classList.remove("answered"); document.body.setAttribute("data-stop", s.id); document.body.setAttribute("data-touch", s.touch); $("q").textContent = s.q; var su = $("setup"); su.textContent = s.setup || ""; su.hidden = !s.setup; renderAsk(i);
    $("hint").textContent = s.hint; $("alt").textContent = s.alt;
    $("slidewrap").hidden = s.touch !== "regen"; $("hint").textContent = s.touch === "regen" ? "" : s.hint;
    $("nextlabel").textContent = "Next"; document.body.classList.toggle("last", i === STOPS.length - 1);
    $("back").classList.toggle("gone", i === 0);
  }
  function showCopy(show) { sheet.classList.toggle("hide", !show); }
  function setLit() {
    var lit = !!done[current] && ans[current] != null;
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
    var s = STOPS[i], dur;
    showCopy(false); $("veil").classList.remove("on"); setProgress(Math.max(i, litUpTo > i ? i : i));
    applyDock(i); dur = startFly(targetFor(i), opts.paused);
    if (STOPS[i].touch === "stop") S.speed = Math.max(S.speed, 55); if (STOPS[i].touch === "hill") S.speed = Math.max(S.speed, 30);
    /* carried-over state must never starve a step: speed, regen share and battery headroom */
    var sid = STOPS[i].id, st = STOPS[i].touch;
    if (st === "pedal" || st === "stop" || st === "hill") {
      S.speed = Math.max(S.speed, st === "stop" ? 55 : 40); S.pedal = 0;
      S.regen = Math.max(S.regen, 0.6); $("slide").value = Math.round(S.regen * 1000);
      S.batt = clamp(S.batt, 0.2, sid === "payoff" ? 0.62 : 0.85);
    }
    flowBase.batt = S.batt; resetTouch(i);
    setLabels([], 0);
    if (opts.paused) { pendingArrive = { i: i }; return; }
    schedule(i, dur);
  }
  var pendingArrive = null;
  function schedule(i, dur) {
    /* choreography: camera, spotlight, annotation, copy, touch */
    later(function () { if (STOPS[i].spot) $("veil").classList.add("on"); }, Math.max(0, dur * 0.8));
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
    if (!(done[current] && ans[current] != null)) { if (ans[current] != null) cueRing(true); return; }
    pedalPress();
    if (current === STOPS.length - 1) return;
    goTo(current + 1);
  }
  function back() { if (current > 0) goTo(current - 1); }

  /* Next is the car's own brake pedal: it presses when you advance */
  var pedalDeg = 0;
  function pedalPress() { var p = $("npedal"); if (!p) return; p.classList.remove("flick"); void p.getBoundingClientRect(); p.classList.add("flick"); }

  /* ---- cue ring + idle cue ---- */
  var cue = mk("circle", { r: 70, class: "cue" }, scene.nav);
  function cuePos(i) {
    var t = STOPS[i].touch;
    if (t === "pedal" || t === "stop" || t === "hill") return G.PEDAL;
    if (t === "spin" || t === "regen") return G.RW;
    return [1300, 800];
  }
  function cueRing(show) {
    if (STOPS[current].touch === "none" && !show) return;
    var p = cuePos(current); cue.setAttribute("cx", p[0]); cue.setAttribute("cy", p[1]);
    cue.style.setProperty("--r", (STOPS[current].touch === "spin" ? 200 : 150));
    cue.classList.remove("go"); void cue.getBoundingClientRect(); cue.classList.add("go");
  }
  function armIdleCue() { clearTimeout(hintTimer); hintTimer = setTimeout(function () { if (!done[current] && live) { cueRing(true); armIdleCue(); } }, 6500); }

  /* ---- touch ---- */
  var drag = null, touchStats = {};
  function resetTouch(i) { touchStats = { moved: 0, spun: 0, pedalT: 0, slid: 0, stopped: false, hill: 0, hillT: 0 }; }
  function markDone(ok) { if (ok && !done[current]) { done[current] = true; setLit(); } }
  function angAround(c, e) { var w = toWorld(e.clientX, e.clientY); return Math.atan2(w[1] - c[1], w[0] - c[0]); }
  svg.addEventListener("pointerdown", function (e) {
    if (e.target.classList && e.target.classList.contains("mhit")) {
      var mi = +e.target.getAttribute("data-i"); clearTimeout(peekT); peekShown = false;
      peekT = setTimeout(function () { peekShown = true; showPeek(mi); }, 450);
      var up = function () { removeEventListener("pointerup", up); clearTimeout(peekT); hidePeek(); if (!peekShown && (mi !== current)) goTo(mi); };
      addEventListener("pointerup", up); return;
    }
    if (!live) return;
    var t = STOPS[current].touch, ok = false, wp = toWorld(e.clientX, e.clientY);
    var nearPedal = Math.hypot(wp[0] - G.PEDAL[0], wp[1] - G.PEDAL[1]) < 200, nearWheel = Math.hypot(wp[0] - G.RW[0], wp[1] - G.RW[1]) < 260;
    if (t === "stop" && S.speed < 25) S.speed = 55; if (t === "hill" && S.speed < 10) S.speed = 30;
    if (t === "pedal" || t === "stop" || t === "hill") { ok = true; drag = { kind: "pedal" }; S.pedal = Math.max(S.pedal, 0.01); sheet.classList.add("holding"); }
    else if (t === "spin") { ok = nearWheel; if (ok) drag = { kind: "spin", a: angAround(G.RW, e) }; }
    else if (t === "regen") { ok = nearWheel || true; if (ok) { drag = { kind: "regen-prox" }; } }
    if (ok) { svg.setPointerCapture(e.pointerId); e.preventDefault(); cue.classList.remove("go"); } else if (t !== "none") cueRing(true);
  });
  var peekT = 0, peekShown = false, peekEl = $("peek");
  function showPeek(i) { var p = toScreen(STOPS[i].marker); peekEl.textContent = (i + 1) + ". " + STOPS[i].q; peekEl.style.transform = "translate(" + clamp(p[0] - 20, 8, W - 270) + "px," + clamp(p[1] - 54, 60, H - 60) + "px)"; peekEl.classList.add("on"); }
  function hidePeek() { peekEl.classList.remove("on"); }
  svg.addEventListener("pointerover", function (e) { if (e.pointerType === "mouse" && performance.now() - lastMoveT < 500 && e.target.classList && e.target.classList.contains("mhit")) showPeek(+e.target.getAttribute("data-i")); });
  svg.addEventListener("pointerout", function (e) { if (e.pointerType === "mouse") hidePeek(); });
  var ptrs = {}, pinch = null, cuedMarkers = false, lastMoveT = 0;
  svg.addEventListener("pointermove", function (e) {
    if (e.pointerType === "mouse") lastMoveT = performance.now();
    if (!drag) return;
    if (drag.kind === "pan") {
      ptrs[e.pointerId] = e; var ids = Object.keys(ptrs);
      if (ids.length >= 2) { var a = ptrs[ids[0]], b = ptrs[ids[1]], dd = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) zoomAt((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2, dd / pinch); pinch = dd; return; }
      cam.x -= (e.clientX - drag.x) / cam.z; cam.y -= (e.clientY - drag.y) / cam.z; drag.x = e.clientX; drag.y = e.clientY; clampCam(); return;
    }
    if (drag.kind === "pedal") { touchStats.moved += 1; }
    else if (drag.kind === "spin") { var a2 = angAround(G.RW, e), d = a2 - drag.a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; drag.a = a2; var deg = d * 180 / Math.PI; S.handSpin = clamp(S.handSpin + Math.abs(deg) / 90, 0, 1); S.wheel += deg; touchStats.spun += Math.abs(deg); markDone(touchStats.spun >= 160); }
  });
  function endDrag(e) { delete ptrs[e.pointerId]; pinch = null; if (drag && drag.kind === "pedal") { sheet.classList.remove("holding"); } drag = null; }
  svg.addEventListener("pointerup", endDrag); svg.addEventListener("pointercancel", endDrag);
  function zoomAt(px, py, k) { var before = toWorld(px, py); cam.z = clamp(cam.z * k, zMin, 2.4); projZ = cam.z; var after = toWorld(px, py); cam.x += before[0] - after[0]; cam.y += before[1] - after[1]; clampCam(); }
  var zMin = 0.12;
  function clampCam() { cam.x = clamp(cam.x, 200, 2400); cam.y = clamp(cam.y, 200, 1300); }
  $("slide").addEventListener("input", function (e) {
    S.regen = e.target.value / 1000; touchStats.slid += 1;
    markDone(touchStats.slid > 3);
  });

  /* keyboard */
  addEventListener("keydown", function (e) {
    if (e.target && e.target.tagName === "INPUT" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) return;
    if (e.key === "ArrowRight" || e.key === " " || e.key === "ArrowDown") { e.preventDefault(); next(); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); back(); }
  });
  nextBtn.addEventListener("click", next); $("back").addEventListener("click", back);
  $("reset").addEventListener("click", function () { done = []; ans = []; litUpTo = -1; S.speed = 62; S.batt = 0.62; S.discT = 24; goTo(0); });
  $("theme").addEventListener("click", function () { var d = root.dataset.theme === "dark"; root.dataset.theme = d ? "light" : "dark"; $("theme").setAttribute("aria-checked", !d); $("th-knob").style.transform = d ? "translateX(0)" : "translateX(24px)"; });

  /* ---- layout ---- */
  function measureSheet() {
    sheet.style.minHeight = ""; var mx = 0, was = current;
    var wasHide = sheet.classList.contains("hide"); sheet.classList.remove("hide");
    for (var i = 0; i < STOPS.length; i++) { var sv = ans[i]; ans[i] = null; setCopy(i); mx = Math.max(mx, sheet.getBoundingClientRect().height); for (var o = 0; o < STOPS[i].opts.length; o++) { ans[i] = o; setCopy(i); mx = Math.max(mx, sheet.getBoundingClientRect().height); } ans[i] = sv; setCopy(i); }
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
    var v = $("veil"); v.style.setProperty("--cx", (rect.x + rect.w / 2) + "px"); v.style.setProperty("--cy", (rect.y + rect.h / 2) + "px");
    v.style.setProperty("--rx", (rect.w * 0.62) + "px"); v.style.setProperty("--ry", (rect.h * 0.62) + "px");
    zMin = Math.min(rect.w * 0.9 / 2400, rect.h * 0.9 / 1300) * 0.7;
    lastZ = -1;
    if (cur >= 0 && !tween) { var t = targetFor(current); cam.x = t.x; cam.y = t.y; cam.z = t.z; }
  }
  addEventListener("resize", layout);

  /* ---- main loop ---- */
  var derivedNow = derived(), last = performance.now(), running = true;
  function frame(t) {
    var dt = Math.min(0.05, (t - last) / 1000); last = t;
    derivedNow = derived();
    /* pedal decays unless held */
    if (drag && drag.kind === "pedal") S.pedal = clamp(S.pedal + dt * 1.1, 0, 1); else if (beat.pedal > 0) { beat.pedal -= dt; S.pedal = clamp(S.pedal + dt * 1.8, 0, 0.7); } else S.pedal = Math.max(0, S.pedal - dt * 2.2);
    var d = derivedNow;
    /* speed dynamics: regen + friction slow the car; idle creep forward otherwise */
    var onHill = STOPS[current].touch === "hill";
    var hillPull = onHill ? 14 : 0;
    var decel = d.regenNow * (onHill ? 80 : 26) + (onHill ? 0 : d.friction) * 34;
    S.speed = clamp(S.speed - decel * dt + (S.pedal < 0.02 ? (2.2 + hillPull) * dt : hillPull * dt), 0, 120);
    /* wheels and rotor */
    S.wheel += S.speed * dt * 1.6; S.rotorA += (S.speed * 1.6 + S.handSpin * 240 * 0) * dt;
    /* disc temperature follows friction work */
    S.discT = Math.max(24, S.discT + d.friction * S.speed * dt * 2.2 - dt * (S.discT - 24) * 0.12);
    /* battery: regen charges, cruise drains slowly */
    var battGain = STOPS[current].touch === "hill" ? d.regenNow * dt * 0.02 : d.regenNow * S.speed * dt * 0.00016;
    S.batt = clamp(S.batt + battGain - dt * 0.00012, 0.02, 1);
    /* completion rules per stop */
    if (live) {
      var tc = STOPS[current].touch;
      if (tc === "pedal" && drag && drag.kind === "pedal") { touchStats.pedalT += dt; markDone(touchStats.pedalT > 1.1); }
      if (tc === "stop" && drag && drag.kind === "pedal") { if (S.pedal > 0.4 && S.speed > 2) touchStats.stopping = true; markDone(touchStats.stopping && S.speed <= 2); }
      if (tc === "hill") { if (drag && drag.kind === "pedal") { touchStats.hill += S.batt - flowBase.batt; if (S.speed > 5) touchStats.hillT += dt; markDone(S.batt > flowBase.batt + 0.012 || touchStats.hillT > 2.5); } }
    }
    /* hand spin decays */
    if (beat.spin > 0) { beat.spin -= dt; S.handSpin = 1; S.wheel += dt * 420; } else S.handSpin = Math.max(0, S.handSpin - dt * 0.35);
    scene.update({
      dt: dt, t: t, speed: S.speed, pedal: S.pedal, regen: S.regen, wheel: S.wheel,
      flow: d.flow, regenNow: d.regenNow, friction: d.friction, discT: S.discT,
      batt: S.batt, blendR: d.blendR, handSpin: S.handSpin, pullAmt: (STOPS[current].id === "drag" ? Math.max(d.regenNow, S.regen) : d.regenNow)
    });
    tickCam(t);
    (function () {
      var g = Math.min(1, S.handSpin + (S.speed < 1 ? 0 : 0) );
      var dy = $("dyn"); if (dy) dy.style.setProperty("--glow", (0.12 + 0.88 * Math.min(1, S.handSpin)).toFixed(2));
      var gs = $("g-sp"), gb = $("g-bt");
      if (gs) { gs.style.width = Math.max(0, Math.min(100, S.speed / 0.9)).toFixed(0) + "%"; $("g-spv").textContent = Math.round(S.speed) + " km/h"; gb.style.width = Math.round(S.batt * 100) + "%"; $("g-btv").textContent = Math.round(S.batt * 100) + "%"; }
    })();
    placeLabels();
    requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", function () { last = performance.now(); });

  /* ---- boot ---- */
  layout();
  var t0 = targetFor(0); cam.x = TOUR.scene.home[0]; cam.y = TOUR.scene.home[1]; cam.z = Math.min(rect.w * 0.9 / 2400, rect.h * 0.9 / 1300);
  cur = 0; current = 0;
  requestAnimationFrame(frame);
  setCopy(0); showCopy(false); setProgress(0);
  setTimeout(function () { goTo(0); }, 400);
  setTimeout(function () { if (!phone) { $("kbd").classList.add("show"); setTimeout(function () { $("kbd").classList.remove("show"); }, 5200); } }, 2600);

  /* test hooks (no network, no storage) */
  window.__tour = { rectNow: function () { return rect; }, scr: function (x, y) { return toScreen([x, y]); },
    goTo: goTo, state: S, cam: cam, done: done, STOPS: STOPS,
    markDone: function () { done[current] = true; setLit(); },
    seek: function (p) { if (tween) { tween.manual = p; } },
    finishPaused: function () { if (pendingArrive) { var i = pendingArrive.i; pendingArrive = null; tween = null; var t = targetFor(i); cam.x = t.x; cam.y = t.y; cam.z = t.z; schedule(i, 10); } },
    isLive: function () { return live; }, startFly: startFly, targetFor: targetFor
  };
})();
