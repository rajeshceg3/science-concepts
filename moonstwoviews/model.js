// The Moon's Two Views - toy model.
// Earth fixed at center; Moon orbits once per TICKS_PER_TRIP ticks.
// spin: 'locked' (real Moon: one spin per trip) or 'still' (what-if: no spin).
// Angles in turns (0..1), not radians: easier to test and kid-countable.
// Sun is far away in direction 0 (to the right); light travels from turn 0.

export const TICKS_PER_TRIP = 28;          // real orbit: 27.3 days; 1 tick ~ 1 day
export const REAL_ORBIT_DAYS = 27.3;
export const DAYS_PER_TICK = REAL_ORBIT_DAYS / TICKS_PER_TRIP;
export const PHASE_MONTH_DAYS = 29.5;       // new moon to new moon: the phase cycle is NOT the 27.3-day orbit

const norm = (t) => ((t % 1) + 1) % 1;

// Moon's orbit position after `tick` ticks, in turns (0 = toward the Sun).
export function orbitTurn(tick) {
  return norm(tick / TICKS_PER_TRIP);
}

// Moon's own spin after `tick` ticks, in turns.
export function spinTurn(mode, tick) {
  if (mode === 'locked') return orbitTurn(tick);   // one spin per trip
  if (mode === 'still') return 0;                  // never spins
  throw new Error('unknown spin mode: ' + mode);
}

// Where a painted crater (body longitude 0 = facing Earth at tick 0)
// appears relative to the Earth-facing direction, in turns.
// 0 = dead center of the near face; 0.5 = middle of the far side.
export function apparentTurn(mode, tick, craterTurn = 0) {
  return norm(craterTurn + spinTurn(mode, tick) - orbitTurn(tick));
}

// Which quarter of the Moon's surface the crater sits on, as seen from Earth.
export function faceSeen(appTurn) {
  const a = norm(appTurn);
  if (a < 0.125 || a >= 0.875) return 'front';
  if (a < 0.375) return 'right edge';
  if (a < 0.625) return 'far side';
  return 'left edge';
}

// How much of the Earth-facing disc is sunlit (0 new .. 1 full).
// Sun is far away from direction turn 0. Moon at orbit turn 0 sits between
// Earth and Sun (new moon: lit half faces away). At turn 0.5 the Moon is
// opposite the Sun (full moon: lit half faces Earth).
export function litFraction(tick) {
  const theta = orbitTurn(tick) * 2 * Math.PI;
  return (1 - Math.cos(theta)) / 2;
}

// Is a surface point at body longitude `bodyTurn` sunlit at `tick`?
// Lit hemisphere is centered on the Sun-facing direction.
export function isSunlit(mode, tick, bodyTurn) {
  const spin = spinTurn(mode, tick);
  // Body longitude 0 faces Earth at tick 0 (Earth-ward = orbit + 0.5), so a
  // surface point's absolute direction is body + spin + 0.5.
  const dir = norm(bodyTurn + spin + 0.5);
  // The Sun is effectively at infinity from direction turn 0: parallel rays.
  const sunward = 0;
  let d = Math.abs(norm(dir - sunward));
  d = Math.min(d, 1 - d);
  return d < 0.25;
}

// One frame of the trip for the scene to draw.
export function frameAt(mode, tick, craterTurn = 0) {
  const app = apparentTurn(mode, tick, craterTurn);
  return {
    tick,
    day: tick * DAYS_PER_TICK,
    orbitTurn: orbitTurn(tick),
    spinTurn: spinTurn(mode, tick),
    craterApparentTurn: app,
    craterFace: faceSeen(app),
    litFraction: litFraction(tick),
  };
}

// The expert question as a testable claim: "if the Moon never spun, we would
// still see the same face". Returns the set of quarters a marked crater
// visits during one full trip, for each mode.
export function quartersVisited(mode, craterTurn = 0) {
  const seen = new Set();
  for (let t = 0; t < TICKS_PER_TRIP; t++) {
    seen.add(faceSeen(apparentTurn(mode, t, craterTurn)));
  }
  return seen;
}

export const CHECKS = {
  lockedKeepsSameFace() {
    for (let t = 0; t <= TICKS_PER_TRIP; t++) {
      if (faceSeen(apparentTurn('locked', t, 0)) !== 'front') return false;
    }
    return true;
  },
  stillMoonShowsAllSides() {
    const q = quartersVisited('still', 0);
    return q.has('front') && q.has('far side') && q.has('left edge') && q.has('right edge');
  },
  lockedHidesFarSide() {
    // the far-side crater (body longitude 0.5) never becomes visible from Earth
    for (let t = 0; t <= TICKS_PER_TRIP; t++) {
      if (faceSeen(apparentTurn('locked', t, 0.5)) === 'front') return false;
    }
    return true;
  },
  phasesRunNewToFull() {
    const atNew = litFraction(0);
    const atFull = litFraction(TICKS_PER_TRIP / 2);
    return atNew < 0.02 && atFull > 0.98;
  },
  farSideGetsHalfTheSun() {
    // average sunlit-time of the far-side point over many trips is one half
    let lit = 0, n = 0;
    for (let t = 0; t < TICKS_PER_TRIP * 4; t++) {
      if (isSunlit('locked', t, 0.5)) lit++;
      n++;
    }
    const f = lit / n;
    return f > 0.4 && f < 0.6;
  },
  nearSideAlsoGetsHalfTheSun() {
    let lit = 0, n = 0;
    for (let t = 0; t < TICKS_PER_TRIP * 4; t++) {
      if (isSunlit('locked', t, 0)) lit++;
      n++;
    }
    const f = lit / n;
    return f > 0.4 && f < 0.6;
  },
};
