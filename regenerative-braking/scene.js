/* Scene: the hero drawing for the regenerative-braking tour.
   One side-cutaway electric powertrain: body, two wheels, floor battery, inverter, motor at the rear axle.
   Layers: wall (backdrop), world (the car), near (foreground road edge). Detail fades in with zoom (lod).
   Scene space: 2600 x 1500. Car faces right. Road surface at y=1180. */
(function () {
  var SVGNS = "http://www.w3.org/2000/svg";
  function el(tag, attrs, parent) { var n = document.createElementNS(SVGNS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
  function seeded(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

  /* geometry anchors other modules use */
  var GEOM = {
    C: [800, 1050],          /* rear axle / motor centre */
    RW: [800, 1050],         /* rear wheel centre */
    FW: [2000, 1050],        /* front wheel centre */
    DISC: [2000, 1050],      /* front brake disc */
    INV: [1100, 760],        /* inverter centre */
    BATT: [1400, 1015],      /* battery pack centre */
    PEDAL: [1660, 880],      /* brake pedal in cabin */
    WHEEL_R: 172, MOTOR_R: 108, DISC_R: 96
  };

  function Scene(svg) {
    var self = this;
    self.geom = GEOM;

    /* ---- defs: gradients, patterns, filters ---- */
    var defs = el("defs", {}, svg);
    var wallG = el("linearGradient", { id: "paper", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el("stop", { offset: 0, "stop-color": "var(--paper-hi)" }, wallG);
    el("stop", { offset: 1, "stop-color": "var(--paper)" }, wallG);
    var skyG = el("linearGradient", { id: "skyg", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el("stop", { offset: 0, "stop-color": "var(--sky-hi)" }, skyG);
    el("stop", { offset: 1, "stop-color": "var(--sky)" }, skyG);
    var steelG = el("linearGradient", { id: "steelg", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el("stop", { offset: 0, "stop-color": "var(--steel-hi)" }, steelG);
    el("stop", { offset: 0.5, "stop-color": "var(--steel)" }, steelG);
    el("stop", { offset: 1, "stop-color": "var(--steel-lo)" }, steelG);
    var battG = el("linearGradient", { id: "battg", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el("stop", { offset: 0, "stop-color": "var(--batt-hi)" }, battG);
    el("stop", { offset: 1, "stop-color": "var(--batt-lo)" }, battG);
    var heatG = el("radialGradient", { id: "heatg", cx: 0.5, cy: 0.5, r: 0.5 }, defs);
    el("stop", { offset: 0, "stop-color": "var(--heat-hi)" }, heatG);
    el("stop", { offset: 1, "stop-color": "var(--heat-hi)", "stop-opacity": 0 }, heatG);
    var shadowF = el("filter", { id: "soft", x: "-40%", y: "-40%", width: "180%", height: "180%" }, defs);
    el("feGaussianBlur", { stdDeviation: 10 }, shadowF);
    var peg = el("pattern", { id: "gridp", width: 90, height: 90, patternUnits: "userSpaceOnUse" }, defs);
    el("circle", { cx: 45, cy: 45, r: 2.2, class: "grid-dot" }, peg);

    /* ---- layers ---- */
    var wall = el("g", { id: "wall" }, svg);
    var world = el("g", { id: "world" }, svg);
    var near = el("g", { id: "near" }, svg);
    self.layers = { wall: wall, world: world, near: near };

    /* backdrop: workshop paper with a horizon where the road runs */
    el("rect", { x: -3400, y: -2600, width: 12000, height: 8000, fill: "url(#paper)" }, wall);
    el("rect", { x: -3400, y: -2600, width: 12000, height: 8000, fill: "url(#gridp)", class: "gridfill" }, wall);
    el("rect", { x: -3400, y: 1180, width: 12000, height: 3400, class: "roadside" }, wall);
    el("rect", { x: -3400, y: 1166, width: 12000, height: 14, class: "kerb" }, wall);
    /* soft sky band above horizon */
    el("rect", { x: -3400, y: -2600, width: 12000, height: 3766, fill: "url(#skyg)", class: "skyband" }, wall);
    /* far hills, soft clouds, and road lanes so wide shots read as a place */
    el("path", { d: "M -3400 1166 L -3400 900 Q -2800 760 -2200 880 T -1000 840 T 300 900 T 1500 800 T 2700 880 T 3900 780 T 5200 880 T 6500 820 T 9000 900 L 9000 1166 Z", class: "hill hill-far" }, wall);
    el("path", { d: "M -3400 1166 L -3400 1010 Q -2600 930 -1800 1010 T -300 980 T 1100 1030 T 2500 960 T 3900 1030 T 5400 970 T 9000 1020 L 9000 1166 Z", class: "hill hill-near" }, wall);
    [[300, 120, 210], [1500, 60, 150], [2500, 190, 240], [3600, 100, 180], [-700, 150, 200]].forEach(function (c) {
      el("ellipse", { cx: c[0], cy: c[1] + 250, rx: c[2], ry: 34, class: "cloud", filter: "url(#soft)" }, wall);
      el("ellipse", { cx: c[0] + 70, cy: c[1] + 225, rx: c[2] * 0.6, ry: 30, class: "cloud", filter: "url(#soft)" }, wall);
    });
    el("rect", { x: -3400, y: 1166, width: 12000, height: 120, fill: "url(#soft)", class: "kerb-shade", opacity: 0 }, wall);
    /* wall doodles: faint dyno chart + plug sketch, upper right (human-scale detail) */
    (function () {
      var d = el("g", { class: "walldoodle", transform: "translate(1900 300)" }, wall);
      el("rect", { x: -130, y: -110, width: 380, height: 250, rx: 6, class: "doodle-card" }, d);
      el("path", { d: "M-100 90 L-40 90 Q0 90 30 40 T120 -20 T210 -60", class: "doodle-line", fill: "none" }, d);
      el("path", { d: "M-100 60 H-96 M-100 20 H-96 M-100 -20 H-96 M-100 -60 H-96", class: "doodle-tick" }, d);
      var cap = el("text", { x: -100, y: 122, class: "doodle-cap" }, d); cap.textContent = "power out / power back";
    })();
    (function () {
      var d2 = el("g", { class: "walldoodle", transform: "translate(700 330) rotate(-2)" }, wall);
      el("rect", { x: -120, y: -90, width: 300, height: 210, rx: 6, class: "doodle-card" }, d2);
      el("path", { d: "M-80 -40 h60 v24 h-60 z M-20 -28 h18 M-20 -16 h18", class: "doodle-line", fill: "none" }, d2);
      el("path", { d: "M40 -28 q60 0 70 40 q6 30 -20 44", class: "doodle-line", fill: "none", "stroke-dasharray": "7 8" }, d2);
      var cap2 = el("text", { x: -84, y: 96, class: "doodle-cap" }, d2); cap2.textContent = "plug in, or brake in?";
    })();

    /* ground shadow under the car */
    el("ellipse", { cx: 1380, cy: 1206, rx: 1060, ry: 46, class: "car-shadow", filter: "url(#soft)" }, world);

    /* ================= THE CAR ================= */
    var car = el("g", { id: "car" }, world);

    /* ---- body: light ghost outline so the floor hardware is the hero ---- */
    var body = el("g", { class: "bodyline" }, car);
    el("path", { d: "M 468 1052 Q 460 930 540 872 Q 640 790 800 762 L 950 560 Q 985 512 1060 505 L 1620 492 Q 1710 492 1780 540 L 1960 668 Q 2140 700 2230 760 Q 2290 810 2296 900 L 2298 1000 Q 2298 1052 2240 1056 L 2150 1058 M 1010 1058 L 950 1058",
      class: "body-sketch", fill: "none" }, body);
    /* glasshouse hint */
    el("path", { d: "M 990 566 L 1064 522 L 1600 510 Q 1680 510 1736 552 L 1860 650 L 1040 662 Q 990 640 990 566 Z", class: "glass", fill: "none" }, body);
    /* door cut + handle */
    el("path", { d: "M 1150 680 L 1150 1000 M 1180 730 h 70", class: "body-cut", fill: "none" }, body);
    el("path", { d: "M 1600 690 L 1600 1000", class: "body-cut", fill: "none" }, body);

    /* ---- battery pack: the skateboard slab ---- */
    var batt = el("g", { class: "battery" }, car);
    el("rect", { x: 950, y: 950, width: 900, height: 130, rx: 26, class: "batt-case" }, batt);
    el("rect", { x: 964, y: 964, width: 872, height: 102, rx: 18, fill: "url(#battg)", class: "batt-core" }, batt);
    var cells = el("g", { class: "cells" }, batt);
    for (var cx = 0; cx < 12; cx++) for (var cy = 0; cy < 2; cy++)
      el("rect", { x: 982 + cx * 71, y: 976 + cy * 46, width: 58, height: 34, rx: 7, class: "cell", "data-c": cx * 2 + cy }, cells);
    var battFill = el("rect", { x: 964, y: 964, width: 0, height: 102, rx: 18, class: "batt-charge" }, batt);
    var battGlow = el("rect", { x: 950, y: 950, width: 900, height: 130, rx: 26, class: "batt-glow" }, batt);
    self.batt = { fill: battFill, glow: battGlow, x: 964, w: 872 };

    /* ---- inverter: the switch box ---- */
    var inv = el("g", { class: "inverter" }, car);
    el("rect", { x: 1020, y: 690, width: 160, height: 140, rx: 14, class: "inv-case" }, inv);
    el("rect", { x: 1034, y: 704, width: 132, height: 112, rx: 9, class: "inv-face" }, inv);
    var invSwitch = el("g", { class: "inv-switch" }, inv);
    el("path", { d: "M1044 776 q21 -44 42 0 q21 44 42 0", class: "inv-wave", fill: "none" }, invSwitch);
    el("path", { d: "M1052 736 h64", class: "inv-dc", fill: "none" }, invSwitch);
    el("path", { d: "M1128 736 h16 M1128 776 h16", class: "inv-dc2", fill: "none" }, invSwitch);
    var tAC = el("text", { x: 1046, y: 822, class: "inv-t" }, inv); tAC.textContent = "AC";
    var tDC = el("text", { x: 1118, y: 750, class: "inv-t" }, inv); tDC.textContent = "DC";
    var invLed = el("circle", { cx: 1152, cy: 716, r: 7, class: "inv-led" }, inv);
    self.inv = { led: invLed, wave: invSwitch };

    /* ---- HV cable: battery -> inverter -> motor (the tour path rides this) ---- */
    var cablePath = "M 800 1050 L 800 900 Q 800 830 900 800 L 1020 770 M 1180 770 L 1300 790 Q 1400 810 1400 900 L 1400 950";
    self.cable = el("path", { d: cablePath, class: "hv-cable", fill: "none" }, car);
    self.cableHi = el("path", { d: cablePath, class: "hv-cable-hi", fill: "none" }, car);
    /* flow dashes: animated in update() via stroke-dashoffset; direction flips with flow */
    self.flow = el("path", { d: cablePath, class: "hv-flow", fill: "none" }, car);
    self.flow2 = el("path", { d: "M 2000 1050 L 2000 1180", class: "hv-none", fill: "none" }, car); /* unused stub */

    /* ---- rear wheel + motor (the machine at the heart of it) ---- */
    var rw = el("g", { class: "wheel rear", transform: "translate(800 1050)" }, car);
    var rwSpin = el("g", { class: "spin" }, rw);
    el("circle", { r: 172, class: "tyre" }, rwSpin);
    el("circle", { r: 128, class: "rim" }, rwSpin);
    for (var s = 0; s < 5; s++) el("rect", { x: -13, y: -126, width: 26, height: 96, rx: 12, class: "spoke", transform: "rotate(" + (s * 72) + ")" }, rwSpin);
    el("circle", { r: 118, class: "rim-edge", fill: "none" }, rwSpin);
    /* motor inside: stator ring + copper teeth + rotor */
    var motor = el("g", { class: "motor" }, rw);
    el("circle", { r: 108, class: "stator" }, motor);
    var teeth = el("g", { class: "teeth" }, motor);
    for (var t = 0; t < 12; t++) el("rect", { x: -9, y: -106, width: 18, height: 30, rx: 5, class: "tooth", transform: "rotate(" + (t * 30) + ")" }, teeth);
    var rotor = el("g", { class: "rotor" }, motor);
    el("circle", { r: 66, class: "rotor-core" }, rotor);
    for (var m = 0; m < 4; m++) el("rect", { x: -11, y: -60, width: 22, height: 42, rx: 8, class: "magnet", transform: "rotate(" + (m * 90 + 45) + ")" }, rotor);
    el("circle", { r: 16, class: "axle" }, motor);
    var pull = el("g", { class: "pull" }, motor);
    for (var pa = 0; pa < 5; pa++) el("path", { d: "M-75 -168 H38 M20 -192 L78 -168 L20 -144 Z", class: "pull-a", transform: "rotate(" + (pa * 72 + 20) + ")" }, pull);
    self.pull = pull;
    self.rw = { g: rw, spin: rwSpin, rotor: rotor, teeth: teeth };
    /* drag aura: shown when regen drag bites */
    self.dragAura = el("circle", { r: 128, class: "drag-aura" }, motor);

    /* ---- front wheel + brake disc ---- */
    var fw = el("g", { class: "wheel front", transform: "translate(2000 1050)" }, car);
    var fwSpin = el("g", { class: "spin" }, fw);
    el("circle", { r: 172, class: "tyre" }, fwSpin);
    el("circle", { r: 128, class: "rim thin" }, fwSpin);
    for (var s2 = 0; s2 < 5; s2++) el("rect", { x: -11, y: -124, width: 22, height: 92, rx: 10, class: "spoke thin", transform: "rotate(" + (s2 * 72 + 36) + ")" }, fwSpin);
    /* disc behind the spokes + caliper (not spinning) */
    var disc = el("g", { class: "discgrp" }, fw);
    el("circle", { r: 96, class: "disc" }, disc);
    el("circle", { r: 96, class: "disc-ring", fill: "none" }, disc);
    for (var d2r = 0; d2r < 8; d2r++) el("circle", { cx: 0, cy: -64, r: 7, class: "disc-hole", transform: "rotate(" + (d2r * 45) + ")" }, disc);
    var discHeat = el("circle", { r: 110, fill: "url(#heatg)", class: "disc-heat" }, disc);
    var caliper = el("path", { d: "M 96 -66 Q 128 -30 124 30 Q 120 66 92 84 L 66 64 Q 92 40 92 -6 Q 92 -40 70 -58 Z", class: "caliper" }, fw);
    self.fw = { g: fw, spin: fwSpin, discHeat: discHeat, caliper: caliper };

    /* ---- brake pedal in the cabin ---- */
    var ped = el("g", { class: "pedal", transform: "translate(1660 880)" }, car);
    el("path", { d: "M 0 -80 L 0 0", class: "pedal-arm", fill: "none" }, ped);
    var pedPad = el("g", { class: "pedal-pad" }, ped);
    el("rect", { x: -34, y: 0, width: 68, height: 44, rx: 9, class: "pad" }, pedPad);
    el("path", { d: "M-24 12 H24 M-24 22 H24 M-24 32 H24", class: "pad-ribs" }, pedPad);
    self.pedal = { g: ped, pad: pedPad, hit: el("circle", { r: 90, class: "hit", fill: "rgba(0,0,0,0)" }, ped) };

    /* ---- nav layer (tour path + markers live here) ---- */
    self.nav = el("g", { class: "nav" }, world);

    /* ---- near: foreground road blur strip ---- */
    el("rect", { x: -3400, y: 1330, width: 12000, height: 900, class: "near-road" }, near);
    el("rect", { x: -3400, y: 1960, width: 12000, height: 900, class: "road-fg" }, near);
    el("path", { d: "M -3400 1560 H 9000", class: "lane", "stroke-dasharray": "150 130" }, near);
    el("path", { d: "M -3400 1890 H 9000", class: "lane lane2", "stroke-dasharray": "230 170" }, near);

    /* ---- level of detail: fine parts earn their appearance by zoom ---- */
    self.lod = [
      { n: cells, z0: 0.30, z1: 0.55 },
      { n: teeth, z0: 0.34, z1: 0.62 },
      { n: rotor, z0: 0.30, z1: 0.58 }
    ];

    /* ---- animation ---- */
    var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
    var flowOff = 0;
    self.flashes = [];
    self.update = function (st) {
      /* wheels + rotor follow road speed; hand spinning adds on the dynamo stop */
      var wdeg = (st.wheel + st.handSpin * 40) % 360;
      rwSpin.setAttribute("transform", "rotate(" + wdeg.toFixed(2) + ")");
      fwSpin.setAttribute("transform", "rotate(" + (st.wheel % 360).toFixed(2) + ")");
      rotor.setAttribute("transform", "rotate(" + (-wdeg * 1.0).toFixed(2) + ")");
      /* energy flow along the HV cable: direction + colour + speed */
      var f = st.flow;
      flowOff += f * st.dt * 260;
      self.flow.style.strokeDashoffset = flowOff.toFixed(1);
      self.flow.style.opacity = clamp(Math.abs(f) * 1.4, 0, 0.95).toFixed(2);
      self.flow.classList.toggle("charging", f < 0);
      /* disc heat */
      discHeat.style.opacity = clamp((st.discT - 24) / 300, 0, 0.92).toFixed(2);
      caliper.style.fill = st.discT > 120 ? "var(--heat-hi)" : "var(--heat-lo)";
      /* regen drag aura around the motor */
      self.inv.wave.classList.toggle("flowing", st.regenNow > 0.03);
      var pq = clamp((st.pullAmt != null ? st.pullAmt : st.regenNow) * 1.6 + st.handSpin * 0.5, 0, 1); self.pull.style.opacity = clamp(pq * 1.4, 0, 0.95).toFixed(2); self.pull.setAttribute("transform", "scale(" + (0.75 + 0.35 * pq).toFixed(3) + ")");
      self.dragAura.style.opacity = clamp(st.regenNow * 1.6, 0, 0.9).toFixed(2);
      self.dragAura.setAttribute("transform", "rotate(" + (wdeg * 0.4).toFixed(2) + ")");
      /* battery charge bar + glow while charging */
      self.batt.fill.setAttribute("width", (st.batt * self.batt.w).toFixed(1));
      self.batt.glow.style.opacity = st.regenNow > 0.05 ? clamp(st.regenNow * 1.4, 0, 0.8).toFixed(2) : 0;
      /* inverter LED breathes with the flow */
      self.inv.led.style.opacity = (0.4 + 0.6 * clamp(Math.abs(f), 0, 1)).toFixed(2);
      /* pedal presses with demand */
      self.pedal.pad.setAttribute("transform", "rotate(" + (st.pedal * 16).toFixed(2) + " 0 -80)");
    };
  }
  Scene.geom = GEOM;
  window.Scene = Scene;
})();
