/* Phrase to scene. No model calls: stems, synonyms, small-typo tolerance, phrase bonuses. */
(function (root) {
  'use strict';

  var LEX = {
    'ball-hill': {
      ball: 1, balls: 1, marble: 2, hill: 5, hills: 5, slope: 4, incline: 4, inclined: 4, mountain: 3, roll: 4, rolling: 4, rolls: 4, rolled: 4,
      down: 2, downhill: 5, tumble: 2, tumbling: 2, valley: 2, bowling: 1, bowl: 1, gravity: 1, steep: 2, rolly: 3
    },
    'drop-bounce': {
      drop: 5, dropped: 5, dropping: 5, bounce: 5, bouncy: 5, bouncing: 5, bounces: 5, bounced: 5, fall: 4, falling: 4, falls: 4, fell: 4,
      hop: 3, hopping: 3, spring: 2, springy: 3, rubber: 3, trampoline: 4, basketball: 3, tennis: 3, football: 1, floor: 1, gravity: 2, let: 1, go: 0.5, high: 1, up: 0.5
    },
    'friction': {
      slide: 4, sliding: 4, slides: 4, slid: 4, friction: 6, slippery: 5, ice: 4, icy: 4, skate: 3, skating: 3, grip: 4, grippy: 4, rough: 3,
      smooth: 2, rub: 4, rubbing: 4, stop: 3, stops: 3, stopping: 3, brake: 4, brakes: 4, sled: 3, carpet: 4, crate: 5, box: 3, skid: 4, skidding: 4, shove: 3, slip: 4, floor: 1
    },
    'pendulum': {
      pendulum: 8, swing: 5, swinging: 5, swings: 5, swung: 5, string: 4, rope: 3, hang: 3, hanging: 3, hangs: 3, clock: 2, tick: 2, grandfather: 3,
      wrecking: 3, conker: 3, bob: 3, back: 1, forth: 2, sway: 4, swaying: 4, hammock: 2, playground: 1
    },
    'push-cart': {
      push: 5, pushing: 5, pushes: 5, pushed: 5, cart: 6, carts: 6, wagon: 5, trolley: 5, pull: 3, pulling: 3, force: 4, wheel: 3, wheels: 3,
      heavy: 3, light: 2, mass: 3, shopping: 2, car: 2, toy: 1, stroller: 3, pram: 3, barrow: 3, wheelbarrow: 4, heavier: 3, lighter: 2, speed: 1
    },
    'ramp-launch': {
      ramp: 6, ramps: 6, launch: 6, launching: 6, launched: 6, fly: 5, flying: 5, flies: 5, flew: 5, jump: 4, jumping: 4, jumps: 4, leap: 4,
      throw: 3, thrown: 3, kick: 3, projectile: 6, cannon: 4, catapult: 4, stunt: 4, skateboard: 3, cliff: 3, edge: 3, table: 2, soar: 3, shoot: 3,
      trajectory: 5, airborne: 4, air: 2, lands: 2, landing: 2, land: 2
    },
    'sketch': {
      draw: 7, drawing: 7, drew: 7, drawn: 7, sketch: 7, sketching: 7, doodle: 6, scribble: 6, paint: 4, own: 3, mine: 2, my: 1, custom: 3, design: 3, make: 1,
      create: 2, build: 2, finger: 3, line: 2, trace: 3
    }
  };
  var PHRASES = [
    ['rolling down', 'ball-hill', 4], ['roll down', 'ball-hill', 4], ['down a hill', 'ball-hill', 4], ['down the hill', 'ball-hill', 4], ['down a slope', 'ball-hill', 3],
    ['down a ramp', 'ball-hill', 2], ['bounces', 'drop-bounce', 1], ['let go', 'drop-bounce', 2], ['dropped from', 'drop-bounce', 2], ['on a string', 'pendulum', 4],
    ['back and forth', 'pendulum', 3], ['own hill', 'sketch', 5], ['my own', 'sketch', 3], ['my hill', 'sketch', 4], ['draw a', 'sketch', 3], ['off a ramp', 'ramp-launch', 4], ['off the edge', 'ramp-launch', 4],
    ['off a cliff', 'ramp-launch', 3], ['jump off', 'ramp-launch', 3], ['slides across', 'friction', 3], ['slide across', 'friction', 3], ['push a cart', 'push-cart', 3], ['push the cart', 'push-cart', 3],
    ['heavy cart', 'push-cart', 3], ['slippery floor', 'friction', 3], ['stop sliding', 'friction', 2]
  ];
  var STOP = { a: 1, an: 1, the: 1, i: 1, want: 1, to: 1, see: 1, show: 1, me: 1, please: 1, can: 1, you: 1, of: 1, it: 1, is: 1, and: 1, with: 1, how: 1, what: 1, about: 1, like: 1, lets: 1, let: 0, some: 1, in: 1, on: 1, at: 1, that: 1, then: 1, my: 0, play: 1, make: 0 };

  function norm(s) {
    return (' ' + String(s || '').toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim() + ' ');
  }
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      var cur = [i], best = i;
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  function stem(w) {
    if (w.length > 5 && /ing$/.test(w)) return w.slice(0, -3);
    if (w.length > 4 && /ed$/.test(w)) return w.slice(0, -2);
    if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) return w.slice(0, -1);
    return w;
  }
  var KEYS = null, HITS = { ex: {}, nr: {} };
  function keys() {
    if (KEYS) return KEYS;
    KEYS = [];
    Object.keys(LEX).forEach(function (id) {
      Object.keys(LEX[id]).forEach(function (w) { KEYS.push({ id: id, w: w, s: stem(w), wt: LEX[id][w] }); });
    });
    return KEYS;
  }

  function score(text) {
    var t = norm(text), words = t.trim().split(' ').filter(Boolean), sc = {}, id; HITS = { ex: {}, nr: {} };
    Object.keys(LEX).forEach(function (k) { sc[k] = 0; HITS.ex[k] = 0; HITS.nr[k] = 0; });
    var K = keys();
    words.forEach(function (w) {
      if (STOP[w]) return;
      var sw = stem(w), best = {}, ex = {};
      K.forEach(function (k) {
        var m = 0;
        if (w === k.w || sw === k.s) m = 1;
        else if (w.length >= 5 && k.w.length >= 5 && lev(w, k.w, 1) <= 1) m = 0.75;
        else if (w.length >= 8 && k.w.length >= 8 && lev(w, k.w, 2) <= 2) m = 0.7;
        else if (w.length >= 4 && k.w.length >= 4 && (k.w.indexOf(w) === 0 || w.indexOf(k.w) === 0) && Math.abs(w.length - k.w.length) <= 3) m = 0.6;
        if (m) { var v = m * k.wt; if (!best[k.id] || v > best[k.id]) { best[k.id] = v; ex[k.id] = (m === 1); } }
      });
      Object.keys(best).forEach(function (k) { sc[k] += best[k]; if (ex[k]) HITS.ex[k]++; else HITS.nr[k]++; });
    });
    PHRASES.forEach(function (p) { if (t.indexOf(p[0]) >= 0) { sc[p[1]] += p[2]; HITS.ex[p[1]]++; } });
    return sc;
  }

  /* returns {id, confident, ranked:[ids]} */
  function match(text) {
    var sc = score(text);
    var ids = Object.keys(sc).sort(function (a, b) { return sc[b] - sc[a]; });
    var top = ids[0], second = ids[1];
    var confident = sc[top] >= 2.5 && sc[top] > sc[second] * 1.15 && (HITS.ex[top] >= 1 || HITS.nr[top] >= 2);
    return { id: sc[top] >= 2 ? top : null, confident: confident, scores: sc, ranked: ids.filter(function (i) { return sc[i] > 0; }) };
  }

  root.MIMMatch = { match: match, score: score };
})(typeof window !== 'undefined' ? window : globalThis);
