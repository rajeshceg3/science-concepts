/* The Stored-Energy Lab (Batteries) - kid-level model, honest arithmetic.
   Only the drawing exaggerates; the numbers are the real orders of magnitude. */

/* One AA alkaline cell. Energizer's AA alkaline datasheet rates about
   2,500-3,000 mAh at gentle drains; at 1.5 V that is roughly 4 watt-hours,
   or about 14,000 joules. We draw a store of 10,000 J - the right size. */
export const AA_MAH = 2800;           // typical AA alkaline, gentle drain
export const AA_VOLTS = 1.5;          // one cell
export const AA_JOULES = Math.round(AA_MAH / 1000 * AA_VOLTS * 3600);  // ~15,000 J
export const STORE_J = 10000;         // drawn store size (right order)

/* How long one AA can run a small 1-watt torch bulb: joules / watts = seconds. */
export function bulbHours(joules = AA_JOULES, watts = 1) {
  return joules / watts / 3600;
}

/* Drift: each charge in a working copper wire creeps at a fraction of a
   millimetre per second (HyperPhysics worked example: ~0.28 mm/s at 3 A in
   1 mm wire). A garden snail manages about 1 mm/s. The NEWS (the electric
   field) races along the wire at a good fraction of light speed. */
export const DRIFT_MM_S = 0.3;        // slow creep of each charge
export const SNAIL_MM_S = 1;          // a snail beats the charge
export const SIGNAL_FRACTION_C = 2 / 3; // signal in a wire, order of light speed

/* How many times faster the news is than the drifting charge, per metre:
   signal ~2e8 m/s vs drift ~3e-4 m/s -> about a billion. */
export function newsVsDrift() {
  return (SIGNAL_FRACTION_C * 299792458) / (DRIFT_MM_S / 1000);
}

/* The first battery: Volta's 1800 pile - alternating zinc and copper discs
   with brine-soaked cloth between (National MagLab). The volt is his name. */
export const VOLTA = {
  year: 1800,
  metals: ['zinc', 'copper'],
  brine: true,
};
