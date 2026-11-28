/* The Black-Hole Observatory — toy gravity model.
 *
 * Toy units (declared per conventions; displayed numbers stay kid-sized):
 *   mass     in "lumps" (M)
 *   distance in "grid-units" (u)
 *   speed    in "u per tick"
 *   gravity  pull(M, r) = M / r²        (gravitational parameter folded into M)
 *   light    LIGHT_SPEED u/tick, constant below
 *
 * Honest labels:
 *   - exterior gravity and orbits: Newtonian, real structure.
 *   - the light boundary: where the Newtonian escape-speed estimate reaches
 *     LIGHT_SPEED. Numerically matches the full theory's Schwarzschild radius
 *     (a lucky coincidence); the app's diagram is schematic, not GR.
 *   - nothing inside the boundary is modelled or drawn as physics.
 */

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const LIGHT_SPEED = 100; // toy u/tick

/* The only gravity formula the app shows. */
export const pullAt = (M, r) => M / (r * r);

/* Kepler: period from orbit radius and central mass.
 * Same mass in the middle — star or black hole — same period. */
export const orbitPeriod = (M, r) => 2 * Math.PI * Math.sqrt((r * r * r) / M);

/* How fast you must go to escape from distance r (Newtonian estimate). */
export const escapeSpeed = (M, r) => Math.sqrt((2 * M) / r);

/* The light boundary: escape speed reaches light speed. */
export const horizonRadius = (M) => (2 * M) / (LIGHT_SPEED * LIGHT_SPEED);

/* Weighing the invisible: a visible companion loops at radius r with period T;
 * the central mass the loop requires (Kepler rearranged). */
export const impliedMass = (r, T) => (4 * Math.PI * Math.PI * r * r * r) / (T * T);

/* A star's ball is huge for its mass; a black hole's ball is the boundary. */
export const starRadius = (M) => 8 * Math.cbrt(M / 5000); // toy: 8u at M=5000

export function makeBody(M, kind) {
  const R = kind === 'star' ? starRadius(M) : horizonRadius(M);
  return {
    mass: M,
    kind, // 'star' | 'blackhole'
    bodyRadius: R,
    /* how close a visitor may approach all of its mass */
    closestVisit: R,
    pull: (r) => pullAt(M, r),
    period: (r) => orbitPeriod(M, r),
    escape: (r) => escapeSpeed(M, r),
  };
}

/* One seeded observatory scene: a central mass, a visitor orbit well outside
 * the star's ball, and numbers the app can display and test. */
export function genSystem(seed, opts = {}) {
  const rng = mulberry32(seed);
  const M = opts.mass ?? Math.round(4000 + rng() * 4000); // 4000–8000 lumps
  const star = makeBody(M, 'star');
  const hole = makeBody(M, 'blackhole');
  const orbitR = opts.orbitR ?? Math.round((star.bodyRadius * 6 + rng() * 30) * 10) / 10;
  const sys = {
    seed,
    mass: M,
    star,
    hole,
    orbitR,
    orbitTicks: star.period(orbitR),
  };
  const errs = conditionSystem(sys);
  if (errs.length) throw new Error(`bad system seed=${seed}: ${errs.join('; ')}`);
  return sys;
}

export function conditionSystem(sys) {
  const errs = [];
  const { star, hole, orbitR } = sys;
  if (!(orbitR > star.bodyRadius * 3)) errs.push('orbit must be well outside the star');
  if (!(orbitR > hole.bodyRadius * 20)) errs.push('orbit must be far outside the light boundary');
  if (!(star.bodyRadius > hole.bodyRadius * 5)) errs.push('the squeeze must be dramatic');
  if (!(hole.escape(hole.bodyRadius) >= LIGHT_SPEED)) errs.push('escape at boundary must reach light');
  if (!(star.escape(star.bodyRadius) < LIGHT_SPEED * 0.5)) errs.push('star surface escape must stay well under light');
  return errs;
}

/* The evidence beat: watch a companion loop, weigh what it loops around. */
export function genEvidence(seed, opts = {}) {
  const rng = mulberry32(seed ^ 0x9e37);
  const M = opts.mass ?? Math.round(3000 + rng() * 5000);
  const r = Math.round((60 + rng() * 50) * 10) / 10;
  const T = orbitPeriod(M, r);
  return { seed, hiddenMass: M, companionOrbitR: r, companionPeriod: T, implied: impliedMass(r, T) };
}
