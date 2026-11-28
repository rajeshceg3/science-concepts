// Exact clock-correction model for the Satellite-Clock Lab.
// First-order relativity with the satellites' real numbers, so the
// child's 45 - 7 = 38 is exactly what the arithmetic says.
export const C = 299792458;          // m/s
export const GM_EARTH = 3.986e14;    // m^3 s^-2
export const R_EARTH = 6.371e6;      // m
export const ALT_GPS = 2.0e7;        // m, about 20,000 km up
export const V_GPS = 14000 / 3.6;    // m/s, about 14,000 km/h
export const DAY = 86400;            // s

// Special relativity: a moving clock falls behind by v^2 / 2c^2.
export function motionSlowPerDay(v = V_GPS) {
  return (v * v) / (2 * C * C) * DAY;   // seconds per day
}

// General relativity: a higher clock runs faster by delta-potential / c^2.
export function heightFastPerDay(alt = ALT_GPS) {
  const dPhi = GM_EARTH * (1 / R_EARTH - 1 / (R_EARTH + alt));
  return (dPhi / (C * C)) * DAY;        // seconds per day
}

// The net: faster each day, in seconds and in microseconds.
export function netFastPerDay() {
  return heightFastPerDay() - motionSlowPerDay();
}
export const MICRO = 1e6;

// Light travels c, so a clock error of dt fakes a distance of c * dt.
export function mapErrorKm(days = 1) {
  return (C * netFastPerDay() * days) / 1000;
}

// The engineers' pre-launch fix: tick slow on purpose by the net
// fraction, so on orbit the clock ticks right on time.
export function factoryRate() {
  const frac = netFastPerDay() / DAY;
  return 1 / (1 + frac);
}
// After launch: factory-slowed clock plus the orbital net = on time.
export function correctedNetPerDay() {
  const frac = netFastPerDay() / DAY;
  return (factoryRate() * (1 + frac) - 1) * DAY;
}

// Kepler: how long one orbit takes at GPS altitude (about 12 hours).
export function orbitalPeriodHours() {
  const a = R_EARTH + ALT_GPS;
  return (2 * Math.PI * Math.sqrt((a ** 3) / GM_EARTH)) / 3600;
}
