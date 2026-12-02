// Sky Clock Detective - toy trilateration model. Seeded, deterministic, no DOM.
// Map units: one "map kilometre" (km). Signal speed SIGNAL_KM_S is a pretend,
// kid-visible speed so travel times are readable; the about panel says the real
// one (300,000 km/s). All displayed solutions and feedback derive from this
// module only (brief requirement).

export const SIGNAL_KM_S = 20; // pretend signal speed on the toy map

// mulberry32: tiny seeded PRNG, deterministic across runs.
export function makeRng(seed) {
  if (!Number.isInteger(seed)) throw new RangeError('seed must be an integer');
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Generate a toy puzzle: satellites and one receiver on a SIZE x SIZE map.
// Geometry is rejected and re-rolled until the satellites are spread enough
// to give a well-conditioned fix (no degenerate clusters or near-collinearity
// at the receiver).
export const MAP_SIZE = 100;

export function genPuzzle(seed, { nSat = 3, clockErrorS = 0, minSep = 18 } = {}) {
  if (nSat < 2 || nSat > 6) throw new RangeError('nSat must be 2..6');
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 200; attempt++) {
    const pts = [];
    for (let i = 0; i < nSat + 1; i++) {
      pts.push({ x: 10 + rng() * 80, y: 10 + rng() * 80 });
    }
    const receiver = pts[nSat];
    const sats = pts.slice(0, nSat);
    if (wellConditioned(sats, receiver, minSep)) {
      const trueRanges = sats.map((s) => dist(s, receiver));
      return {
        seed, nSat, sats, receiver, trueRanges,
        clockErrorS,
        // what the receiver's wrong clock makes it believe each range is:
        measuredRanges: trueRanges.map((r) => r + SIGNAL_KM_S * clockErrorS),
      };
    }
  }
  throw new Error('could not generate well-conditioned puzzle');
}

export function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

// Conditioning: every satellite pair far enough apart, and the receiver not
// sitting on a line with any pair (angles at receiver between 25 and 155 deg).
function wellConditioned(sats, receiver, minSep = 18) {
  for (const s of sats) if (dist(s, receiver) < 12) return false;
  for (let i = 0; i < sats.length; i++) {
    for (let j = i + 1; j < sats.length; j++) {
      if (dist(sats[i], sats[j]) < minSep) return false;
      const v1 = { x: sats[i].x - receiver.x, y: sats[i].y - receiver.y };
      const v2 = { x: sats[j].x - receiver.x, y: sats[j].y - receiver.y };
      const cos = (v1.x * v2.x + v1.y * v2.y) / (dist(sats[i], receiver) * dist(sats[j], receiver));
      if (Math.abs(cos) > 0.9) return false; // near-collinear at receiver
    }
  }
  return true;
}

// Intersections of two rings (circle around a, radius ra; around b, radius rb).
// Returns 0, 1 (tangent) or 2 points, or null when the rings miss each other.
export function ringIntersections(a, ra, b, rb) {
  const d = dist(a, b);
  if (d < 1e-9) return null; // same centre: degenerate
  if (d > ra + rb + 1e-9) return null; // too far apart
  if (d < Math.abs(ra - rb) - 1e-9) return null; // one inside the other
  const t = (ra * ra - rb * rb + d * d) / (2 * d);
  const h2 = ra * ra - t * t;
  const h = Math.sqrt(Math.max(h2, 0));
  const mx = a.x + (t * (b.x - a.x)) / d, my = a.y + (t * (b.y - a.y)) / d;
  const ox = (-(b.y - a.y) * h) / d, oy = ((b.x - a.x) * h) / d;
  if (h < 1e-6) return [{ x: mx, y: my }];
  return [{ x: mx + ox, y: my + oy }, { x: mx - ox, y: my - oy }];
}

// Sum of squared range errors at point p given an assumed clock offset.
export function residualAt(sats, measuredRanges, p, assumedOffsetS = 0) {
  const shift = SIGNAL_KM_S * assumedOffsetS;
  return sats.reduce((sum, s, i) => {
    const err = dist(s, p) - (measuredRanges[i] - shift);
    return sum + err * err;
  }, 0);
}

// Constrained solver (labelled in the UI as a toy, not real GPS):
// grid-refine search over the map for the point + offset pair with the
// smallest residual. With clockKnown true the offset is fixed at 0.
export function solveFix(sats, measuredRanges, { clockKnown = true, allowOffset = false } = {}) {
  if (sats.length !== measuredRanges.length || sats.length < 2) {
    throw new RangeError('need matching satellites and ranges, at least 2');
  }
  const offsets = allowOffset ? null : [0];
  let best = { p: null, offsetS: 0, residual: Infinity };
  const tryOffset = (off) => {
    // coarse grid then refine around the best cell
    let lo = { x: 0, y: 0, size: MAP_SIZE };
    let bp = null, br = Infinity;
    for (let round = 0; round < 6; round++) {
      const n = 12, step = lo.size / n;
      for (let i = 0; i <= n; i++) {
        for (let j = 0; j <= n; j++) {
          const p = { x: lo.x + i * step, y: lo.y + j * step };
          const r = residualAt(sats, measuredRanges, p, off);
          if (r < br) { br = r; bp = p; }
        }
      }
      lo = { x: Math.max(bp.x - step, 0), y: Math.max(bp.y - step, 0), size: step * 2 };
    }
    if (br < best.residual) best = { p: bp, offsetS: off, residual: br };
  };
  if (offsets) offsets.forEach(tryOffset);
  else {
    for (let off = -1.5; off <= 1.5001; off += 0.1) tryOffset(off);
  }
  const noiseFloor = 0.05; // grid-solve floor: below this the fit is exact for a kid's map
  const status = best.residual < noiseFloor ? 'exact'
    : best.residual < 1 ? 'ok'
    : 'inconsistent'; // ranges disagree - no spot fits them all
  return { ...best, status };
}

// Travel time in seconds for a range at the pretend signal speed.
export const travelTimeS = (rangeKm) => rangeKm / SIGNAL_KM_S;
