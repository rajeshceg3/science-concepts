/* Space Ripple Detector - kid-level model, real first-order arithmetic.
   Numbers are the real LIGO ones; only the drawing exaggerates. */

export const C = 299792458;            // light speed, m/s
export const ARM_M = 4000;             // LIGO arm length, m
export const BOUNCES = 300;            // Fabry-Perot bounces
export const PROTON_M = 1e-15;         // proton width, m (order of magnitude)
export const STRAIN_TYPICAL = 1e-21;   // a strong detected ripple, ΔL/L

/* The stretch: how much longer an arm gets. */
export function stretchM(h, armM = ARM_M) { return h * armM; }

/* Strain: stretch as a fraction of arm length. */
export function strain(stretch, armM = ARM_M) { return stretch / armM; }

/* How many proton widths is this stretch? (Real answer: ~1/1000.) */
export function protonWidths(stretch) { return stretch / PROTON_M; }

/* The light path: bounces turn 4 km into ~1,200 km. */
export function lightPathKm(armM = ARM_M, bounces = BOUNCES) {
  return (armM * bounces) / 1000;
}

/* How long light takes for one arm trip (down AND back), ms. */
export function armTripMs(armM = ARM_M) {
  return (2 * armM / C) * 1000;
}

/* A ripple passing: one arm grows by h*L while the other shrinks by the
   same amount (drawn hugely bigger). The difference the detector feels. */
export function armGapM(h, armM = ARM_M) { return 2 * h * armM; }

/* Real event facts (LIGO detection announcement, Feb 11, 2016). */
export const EVENT = {
  date: 'September 14, 2015',
  blackHoleSuns: [29, 36],
  distanceYears: 1.3e9,
  detectorDelayMs: 7,   // Livingston felt it 7 ms before Hanford
};
