// The Rocket That Pushes Back - toy model.
// 1-D world, no air, no gravity (left out on purpose so the push-pair shows).
// The rocket is a body of mass R plus a tank of `pellets` countable gas lumps,
// each mass 1. One puff throws one pellet backward at exhaust speed `ve`
// relative to the rocket. Momentum is kept exactly, so the push-pair is never
// a claim - it is arithmetic the tests can audit.

export const VACUUM = true; // the model has no medium term at all, by design

export function createRocket({ R = 8, pellets = 12, ve = 4 } = {}) {
  return {
    R,          // rocket body mass (stays fixed; fuel is tracked as pellets)
    n: pellets, // pellets left in the tank
    ve,         // exhaust speed (relative to the rocket)
    x: 0,       // world position
    v: 0,       // world velocity
    thrown: [], // pellets already thrown: { x, v } in the world frame
  };
}

// One puff: throw one pellet backward. Exact momentum conservation:
// (R+n)v = (R+n-1)(v+dv) + 1*((v+dv)-ve)  =>  dv = ve/(R+n).
export function puff(st) {
  if (st.n <= 0) return st; // empty tank: no push, no change - coasting
  const dv = st.ve / (st.R + st.n);
  const v2 = st.v + dv;
  return {
    ...st,
    n: st.n - 1,
    v: v2,
    thrown: [...st.thrown, { x: st.x, v: v2 - st.ve }],
  };
}

// One world tick: everything keeps its velocity (space has no brakes).
export function tick(st) {
  return {
    ...st,
    x: st.x + st.v,
    thrown: st.thrown.map((p) => ({ ...p, x: p.x + p.v })),
  };
}

// Total momentum of the whole story: rocket+tank plus every thrown pellet.
export function totalMomentum(st) {
  const tankMass = st.R + st.n;
  return tankMass * st.v + st.thrown.reduce((s, p) => s + p.v, 0);
}

// Puff until the tank is empty; returns the final state.
export function runToEmpty(cfg) {
  let st = createRocket(cfg);
  while (st.n > 0) st = puff(st);
  return st;
}

export const CHECKS = {
  noPushNoGo() {
    const st = createRocket();
    return st.v === 0 && tick(st).x === 0;
  },
  momentumConserved() {
    let st = createRocket();
    for (let i = 0; i < 12; i++) {
      st = tick(puff(st));
      if (Math.abs(totalMomentum(st)) > 1e-9) return false;
    }
    return true;
  },
  gasGoesBackward() {
    // with the toy's numbers every thrown pellet moves backward in the world
    const st = runToEmpty();
    return st.thrown.length === 12 && st.thrown.every((p) => p.v < 0) && st.v > 0;
  },
  fasterExhaustFasterRocket() {
    return runToEmpty({ ve: 6 }).v > runToEmpty({ ve: 3 }).v;
  },
  heavierRocketGainsLess() {
    return runToEmpty({ R: 16 }).v < runToEmpty({ R: 8 }).v;
  },
  morePelletsMoreSpeed() {
    return runToEmpty({ pellets: 20 }).v > runToEmpty({ pellets: 6 }).v;
  },
  emptyTankCoasts() {
    let st = runToEmpty();
    const v1 = st.v;
    st = tick(tick(puff(st))); // puff attempts on an empty tank change nothing
    return st.v === v1 && st.n === 0 && v1 > 0;
  },
  noMediumTerm() {
    // the push-pair needs nothing outside: no air, no ground, no wall
    return VACUUM === true && puff.length === 1 && tick.length === 1;
  },
};
