// Moving-Clock Lab model: the classic light clock, exact special
// relativity at toy scale. A flash bounces between two mirrors distance
// h apart. Still clock: tick = 2h/c. Moving clock: the mirrors slide
// sideways at speed v, so the flash traces a zigzag; with c the same for
// everyone, the tick stretches by gamma. Units: c = 1 (h in light-ticks).

export const C = 1;

export function gamma(v) {
  if (v < 0 || v >= C) throw new Error('v must be in [0, c)');
  return 1 / Math.sqrt(1 - (v * v) / (C * C));
}

export function makeClock({ h = 10, v = 0 } = {}) {
  if (h <= 0) throw new Error('bad clock');
  const g = gamma(v);
  return { h, v, g, tickTime: 2 * h * g / C };
}

// Position of the flash at time t for a given clock, in side-view
// coordinates: the cart slides at speed v, the flash bounces between y=0
// and y=h. Returns { x, y, ticks } where ticks is the completed count.
export function flashAt(clock, t) {
  const leg = clock.h * clock.g;         // one slanted leg, in time units
  const k = Math.floor(t / leg);
  const frac = (t - k * leg) / leg;      // 0..1 within this leg
  const y = k % 2 === 0 ? frac * clock.h : (1 - frac) * clock.h;
  const x = clock.v * t;
  return { x, y, ticks: Math.floor(t / clock.tickTime) };
}

// Zigzag path length the flash travels in one tick of the moving clock,
// versus the still clock's straight up-and-down 2h.
export function pathPerTick(clock) {
  return 2 * Math.hypot(clock.h, clock.v * clock.tickTime / 2);
}

// After the still clock has counted stillTicks, how many ticks has the
// moving clock counted? (the comparison the kid actually watches)
export function compareTicks(clock, stillTicks) {
  const t = stillTicks * (2 * clock.h / C);
  return Math.floor(t / clock.tickTime + 1e-12);
}

export const CHECKS = [
  ['a still clock ticks plainly', () => { const c = makeClock({ v: 0 }); return Math.abs(c.tickTime - 2 * c.h) < 1e-9; }],
  ['gamma is 1 at rest', () => Math.abs(gamma(0) - 1) < 1e-12],
  ['faster cart, slower ticks', () => makeClock({ v: 0.9 }).tickTime > makeClock({ v: 0.5 }).tickTime],
  ['the zigzag is longer than the straight path', () => pathPerTick(makeClock({ v: 0.8 })) > 2 * makeClock({ v: 0.8 }).h],
  ['light speed rule: path per tick equals c times tick time', () => { const c = makeClock({ v: 0.8 }); return Math.abs(pathPerTick(c) - C * c.tickTime) < 1e-9; }],
  ['the moving clock falls behind exactly by gamma', () => { const c = makeClock({ v: 0.6 }); return compareTicks(c, 20) === Math.floor(20 / c.g + 1e-12); }],
  ['after one tick the flash is back at the bottom', () => { const c = makeClock({ v: 0.7 }); return Math.abs(flashAt(c, c.tickTime).y) < 1e-9; }],
  ['a stopped cart keeps up tick for tick', () => compareTicks(makeClock({ v: 0 }), 17) === 17],
  ['no reaching light speed', () => { try { gamma(1); return false; } catch { return true; } }],
];
