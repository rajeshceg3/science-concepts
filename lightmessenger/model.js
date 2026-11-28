// The Light Messenger - toy model.
// One rule, two clocks:
//   real clock: light travels 300,000 km every second (NASA-sourced).
//   toy clock:  light travels 100 canvas-units per tick (same toy universe
//               as W03's escape-speed ladder). The app labels what one tick
//               means in each scene: 1 s at the Moon, 1 min at the Sun,
//               1 year at the star.

export const LIGHT_SPEED_KMS = 300_000;          // km per second (real)
export const LIGHT_SPEED = 100;                  // toy units per tick

// Real bodies, distances rounded to what the NASA kid pages state.
export const BODIES = {
  room:    { name: 'lamp across a room', distKm: 0.001,        realTime: 'a few billionths of a second' },
  moon:    { name: 'the Moon',           distKm: 384_000,      realTime: 'about 1.3 seconds' },
  sun:     { name: 'the Sun',            distKm: 149_000_000,  realTime: 'about 8.3 minutes (8 min 20 s)' },
  proxima: { name: 'the nearest star',   distLY: 4.3,          realTime: 'about 4.3 years' },
};

// Travel time in seconds for a real distance in km. Always finite and
// positive for a positive distance: fast, never instant.
export function travelTimeSeconds(distKm) {
  if (!(distKm > 0)) throw new RangeError('distance must be positive');
  return distKm / LIGHT_SPEED_KMS;
}

// Toy scene generator: place a sender and a receiver distU units apart,
// return how many ticks the messenger needs. Seeded and exact, no fuzz.
export function genTrip(distU, speed = LIGHT_SPEED) {
  if (!(distU > 0)) throw new RangeError('distance must be positive');
  if (!(speed > 0)) throw new RangeError('speed must be positive');
  return { distU, speed, ticks: distU / speed };
}

// What you see right now is the thing as it was `ticks` ago.
// seenAge == travel time, by construction; this function exists so the
// lesson text and the question feedback always agree with the animation.
export function seenAge(trip) {
  return trip.ticks;
}

// A flash sent at senderClock, seen when the messenger arrives.
export function seenAt(senderClock, trip) {
  return senderClock + trip.ticks;
}

// Transfer step: astronomers see a flash at seenClock from distU away.
// When did the lamp actually flash?
export function flashedAt(seenClock, trip) {
  return seenClock - trip.ticks;
}

// A star stops shining today, from distance trip.ticks away: watchers keep
// seeing it shine for exactly the travel time. The "old news" invariant.
export function visibleAfterShutdown(trip) {
  return trip.ticks;
}

// Named real-world checks the lesson leans on (rounded as the sources state).
export const CHECKS = {
  room:  travelTimeSeconds(BODIES.room.distKm),   // ~3.3e-9 s: a few billionths
  moon:  travelTimeSeconds(BODIES.moon.distKm),   // ~1.28 s -> "about 1.3"
  sun:   travelTimeSeconds(BODIES.sun.distKm),    // ~496.7 s -> ~8.3 min
};

export function approx(a, b, tol = 0.01) {
  return Math.abs(a - b) <= tol;
}
