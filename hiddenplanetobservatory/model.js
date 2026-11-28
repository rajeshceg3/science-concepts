// Hidden-Planet Observatory model: exact two-body barycenter motion.
// The star and its hidden planet both circle their shared balance point
// (the barycenter). The star's little circle is the "wobble" we watch.
// Units are toy units; the geometry is exact, not faked.

export function makeSystem({ starMass = 100, planetMass = 10, orbitR = 30, period = 24 } = {}) {
  if (starMass <= 0 || planetMass <= 0 || orbitR <= 0 || period <= 0) throw new Error('bad system');
  const total = starMass + planetMass;
  // The barycenter sits between them; each partner's circle radius keeps
  // starMass * starR === planetMass * planetR and starR + planetR === orbitR.
  const starR = orbitR * planetMass / total;
  const planetR = orbitR * starMass / total;
  const omega = 2 * Math.PI / period;
  return { starMass, planetMass, orbitR, period, starR, planetR, omega };
}

// Star position at time t (planet starts at angle 0 on the far side).
export function starPos(sys, t) {
  const a = sys.omega * t;
  return { x: -sys.starR * Math.cos(a), y: -sys.starR * Math.sin(a) };
}

export function planetPos(sys, t) {
  const a = sys.omega * t;
  return { x: sys.planetR * Math.cos(a), y: sys.planetR * Math.sin(a) };
}

// The barycenter never moves: mass-weighted positions stay at the origin.
export function barycenter(sys, t) {
  const s = starPos(sys, t), p = planetPos(sys, t);
  return {
    x: (sys.starMass * s.x + sys.planetMass * p.x) / (sys.starMass + sys.planetMass),
    y: (sys.starMass * s.y + sys.planetMass * p.y) / (sys.starMass + sys.planetMass),
  };
}

// What the kid's telescope reports: the star's sideways offset from where
// a still star would sit, sampled once per tick for `ticks` ticks.
export function watch(sys, ticks) {
  const out = [];
  for (let t = 0; t < ticks; t++) out.push({ t, ...starPos(sys, t) });
  return out;
}

// Biggest sideways wobble in a full watch (== starR when the watch covers
// at least one full period).
export function wobbleSize(sys, ticks) {
  const w = watch(sys, ticks);
  return Math.max(...w.map((p) => Math.abs(p.x)));
}

export const CHECKS = [
  ['balance point stays put', (s) => Math.abs(barycenter(s, 7).x) < 1e-9 && Math.abs(barycenter(s, 7).y) < 1e-9],
  ['star wobble radius is starR', (s) => Math.abs(wobbleSize(s, s.period) - s.starR) < 1e-9],
  ['heavier hidden planet wobbles the star more', () => wobbleSize(makeSystem({ planetMass: 40 }), 24) > wobbleSize(makeSystem({ planetMass: 4 }), 24)],
  ['star and planet stay on opposite sides', (s) => { const a = starPos(s, 5), b = planetPos(s, 5); return Math.sign(a.x) !== Math.sign(b.x) || a.x === 0; }],
  ['one full period brings the star home', (s) => { const a = starPos(s, 0), b = starPos(s, s.period); return Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9; }],
  ['no hidden planet means no wobble', () => { const s = makeSystem({ planetMass: 1e-9 }); return wobbleSize(s, 24) < 1e-6; }],
  ['a farther planet of the same mass wobbles the star more', () => wobbleSize(makeSystem({ orbitR: 60 }), 24) > wobbleSize(makeSystem({ orbitR: 30 }), 24)],
  ['partners circle together: same period, opposite phase', (s) => { const a = starPos(s, 3), b = planetPos(s, 3); return Math.abs(Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x) - Math.PI) % (2 * Math.PI) < 1e-9; }],
];
