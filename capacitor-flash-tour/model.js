// Toy model for the Capacitor Lab. Pure functions, easy to test.
// Charging through a thin hose: the push left is (1 minus how full it is).
export const K = 4;
export function fillAt(u) { return (1 - Math.exp(-K * u)) / (1 - Math.exp(-K)); }
export function flowAt(u) { return Math.exp(-K * u); }
export function drainAt(u, rate) { return Math.exp(-rate * u); }
export function easeOut(u) { return 1 - Math.pow(1 - u, 3); }
export function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
