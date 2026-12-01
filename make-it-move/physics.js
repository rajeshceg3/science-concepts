/* Make It Move: one shared 2D physics core.
   Units: meters, seconds, kilograms. y points up. Deterministic fixed step.
   Everything the lessons say is measured from runs of this core. */
(function (root) {
  'use strict';
  var G = 9.8;
  var FPS = 60;
  var SUB = 8;

  function Body(o) {
    this.id = o.id || 'ball';
    this.kind = o.kind || 'ball';
    this.x = o.x; this.y = o.y;
    this.vx = o.vx || 0; this.vy = o.vy || 0;
    this.r = o.r || 0.3;
    this.m = o.m || 1;
    this.rolling = !!o.rolling;
    this.I = this.rolling ? 0.5 * this.m * this.r * this.r : Infinity;
    this.ang = 0; this.w = 0;
    this.e = o.e == null ? 0.3 : o.e;
    this.mu = o.mu == null ? 0.5 : o.mu;
    this.pivot = o.pivot || null;      // {x,y,len}
    this.airDrag = o.airDrag || 0;
    this.force = o.force || null;      // function(t) -> [fx, fy] in newtons
    this.color = o.color || 0;
  }

  function World(segs, bodies) {
    this.t = 0;
    this.segs = segs;
    this.bodies = bodies.map(function (b) { return new Body(b); });
    this.events = [];
  }

  function collide(world, b, s, h) {
    var dx = s.x2 - s.x1, dy = s.y2 - s.y1;
    var l2 = dx * dx + dy * dy;
    var u = l2 > 0 ? ((b.x - s.x1) * dx + (b.y - s.y1) * dy) / l2 : 0;
    if (u < 0) u = 0; else if (u > 1) u = 1;
    var px = s.x1 + u * dx, py = s.y1 + u * dy;
    var rx = b.x - px, ry = b.y - py;
    var d = Math.sqrt(rx * rx + ry * ry);
    if (d >= b.r || d === 0) return;
    var nx = rx / d, ny = ry / d;
    var pen = b.r - d;
    b.x += nx * pen; b.y += ny * pen;
    var vn = b.vx * nx + b.vy * ny;
    var jn = 0;
    if (vn < 0) {
      var e = (-vn > 0.6) ? b.e : 0;
      if (s.e != null && -vn > 0.6) e = Math.min(e, s.e);
      jn = -(1 + e) * vn * b.m;
      b.vx += nx * jn / b.m; b.vy += ny * jn / b.m;
      if (-vn > 0.5) world.events.push({ t: world.t, type: 'hit', speed: -vn, x: b.x, y: b.y, id: b.id });
    }
    if (jn > 0) {
      var tx = -ny, ty = nx;
      var vt = b.vx * tx + b.vy * ty;
      var slip = b.rolling ? vt - b.w * b.r : vt;
      var denom = 1 / b.m + (b.rolling ? b.r * b.r / b.I : 0);
      var jt = -slip / denom;
      var mu = s.mu != null ? s.mu : b.mu;
      var maxj = mu * jn;
      if (jt > maxj) jt = maxj; else if (jt < -maxj) jt = -maxj;
      b.vx += tx * jt / b.m; b.vy += ty * jt / b.m;
      if (b.rolling) b.w -= jt * b.r / b.I;
    }
    if (s.drag) {
      var k = Math.exp(-s.drag * h);
      b.vx *= k; b.vy *= k; if (b.rolling) b.w *= k;
    }
  }

  World.prototype.step = function (h) {
    var i, j, b;
    for (i = 0; i < this.bodies.length; i++) {
      b = this.bodies[i];
      var ax = 0, ay = -G;
      if (b.force) { var f = b.force(this.t); ax += f[0] / b.m; ay += f[1] / b.m; }
      b.vx += ax * h; b.vy += ay * h;
      if (b.airDrag) { var k = 1 - b.airDrag * h; b.vx *= k; b.vy *= k; }
      b.x += b.vx * h; b.y += b.vy * h;
      b.ang += b.w * h;
      if (b.pivot) {
        var dx = b.x - b.pivot.x, dy = b.y - b.pivot.y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d > b.pivot.len) {
          var nx = dx / d, ny = dy / d;
          b.x = b.pivot.x + nx * b.pivot.len; b.y = b.pivot.y + ny * b.pivot.len;
          var vr = b.vx * nx + b.vy * ny;
          if (vr > 0) { b.vx -= vr * nx; b.vy -= vr * ny; }
        }
      }
      for (var pass = 0; pass < 2; pass++) {
        for (j = 0; j < this.segs.length; j++) collide(this, b, this.segs[j], h);
      }
    }
    this.t += h;
  };

  /* Run a built scene for `duration` seconds. Returns recorded frames at 60 fps. */
  function simulate(build) {
    var world = new World(build.segs, build.bodies);
    var n = Math.round(build.duration * FPS);
    var h = 1 / (FPS * SUB);
    var frames = [];
    function snap(i) {
      frames.push({
        t: i / FPS,
        b: world.bodies.map(function (b) { return [b.x, b.y, b.ang, b.vx, b.vy]; })
      });
    }
    snap(0);
    for (var i = 1; i <= n; i++) {
      for (var s = 0; s < SUB; s++) world.step(h);
      snap(i);
    }
    return {
      frames: frames, events: world.events, fps: FPS, duration: build.duration,
      segs: build.segs, meta: build.bodies.map(function (b) {
        return { id: b.id || 'ball', kind: b.kind || 'ball', r: b.r || 0.3, color: b.color || 0, pivot: b.pivot || null };
      }),
      bounds: build.bounds, ruler: !!build.ruler, follow: !!build.follow, deco: build.deco || null
    };
  }

  /* ---- measuring helpers (all read recorded frames) ---- */
  function speed(fr, bi) { var a = fr.b[bi || 0]; return Math.sqrt(a[3] * a[3] + a[4] * a[4]); }
  function frameAt(run, t) {
    var i = Math.round(t * run.fps);
    if (i < 0) i = 0; if (i >= run.frames.length) i = run.frames.length - 1;
    return run.frames[i];
  }
  function speedAt(run, t, bi) { return speed(frameAt(run, t), bi); }

  root.MIMPhysics = {
    G: G, FPS: FPS, simulate: simulate, speed: speed, frameAt: frameAt, speedAt: speedAt
  };
})(typeof window !== 'undefined' ? window : globalThis);
