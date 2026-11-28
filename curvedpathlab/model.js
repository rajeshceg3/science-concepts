// Exact light-bending model for the Curved-Path Lab.
// General relativity's deflection: a light ray passing a mass M at
// closest distance b bends by angle = 4GM/(c^2 b). We use real solar
// constants so every comparison a child makes is exactly right; the
// drawing exaggerates, the arithmetic never does.
export const G = 6.674e-11;          // m^3 kg^-1 s^-2
export const C = 299792458;          // m/s
export const M_SUN = 1.989e30;       // kg
export const R_SUN = 6.957e8;        // m
export const ARCSEC = 206265;        // arcseconds per radian

// Bending angle in radians for a ray passing mass M at distance b.
export function bendRadians(b, M = M_SUN) {
  return (4 * G * M) / (C * C * b);
}

export function bendArcsec(b, M = M_SUN) {
  return bendRadians(b, M) * ARCSEC;
}

// The bend grazing the Sun's edge: the famous 1.75 arcseconds.
export function grazingArcsec() {
  return bendArcsec(R_SUN);
}

// Where a star appears to shift: outward, away from the Sun, by the
// bending angle. Positive = away from the mass.
export function apparentShift(b, M = M_SUN) {
  return bendRadians(b, M);
}

// The drawing's exaggeration: the angle we draw vs the real one.
export function drawnBendDegrees(b) {
  // Toy display: grazing pass drawn as a bold 24 degrees so a child
  // can see it; everything else scales with the real 1/b law.
  return 24 * (R_SUN / b);
}

export function exaggeration(b) {
  const drawn = (drawnBendDegrees(b) * Math.PI) / 180;
  return drawn / bendRadians(b);
}

// The dime check NASA uses: how big a coin looks from far away.
export function angularArcsecOfSize(sizeMeters, distanceMeters) {
  return (sizeMeters / distanceMeters) * ARCSEC;
}
