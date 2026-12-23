/**
 * Small repeatable noise functions used to paint and dent the drop objects.
 * Everything is a pure function of its input, so an object looks the same on every visit.
 */

/** Repeatable pseudo-random number in 0..1 for whole-number coordinates. */
export function hash(x: number, y = 0, z = 0): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** Limits a value to 0..1. */
export function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

/** Smooth step from 0 (at `from`) to 1 (at `to`); `from` may be larger than `to` for a falling step. */
export function smooth(from: number, to: number, x: number): number {
  const t = clamp01((x - from) / (to - from));
  return t * t * (3 - 2 * t);
}

/** Straight blend from a to b. */
export function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Random numbers and a shuffled order, looked up instead of calculated: painting a texture asks for millions of them. */
const TABLE = 1024, MASK = TABLE - 1;
const RANDOM = Float32Array.from({ length: TABLE }, (_, i) => hash(i, 77));
const SHUFFLE = Uint16Array.from(Array.from({ length: TABLE }, (_, i) => i).sort((a, b) => hash(a, 3) - hash(b, 3)));

/** Random value 0..1 at a whole-number grid point (repeats only every 1024 steps). */
function lattice(x: number, y: number, z: number): number {
  const a = SHUFFLE[x & MASK] ?? 0;
  const b = SHUFFLE[(a + y) & MASK] ?? 0;
  return RANDOM[(b + z) & MASK] ?? 0;
}

/** Smooth 3D value noise in 0..1, one bump per unit of length. */
export function noise(x: number, y: number, z: number): number {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const near = mix(
    mix(lattice(ix, iy, iz), lattice(ix + 1, iy, iz), u),
    mix(lattice(ix, iy + 1, iz), lattice(ix + 1, iy + 1, iz), u), v);
  const far = mix(
    mix(lattice(ix, iy, iz + 1), lattice(ix + 1, iy, iz + 1), u),
    mix(lattice(ix, iy + 1, iz + 1), lattice(ix + 1, iy + 1, iz + 1), u), v);
  return mix(near, far, w);
}

/** Layered noise in about 0..1: `octaves` layers, each twice as fine and half as strong. */
export function fbm(x: number, y: number, z: number, octaves: number): number {
  let sum = 0, weight = 0.5, total = 0;
  for (let i = 0; i < octaves; i += 1) {
    sum += weight * noise(x, y, z);
    total += weight;
    weight *= 0.5;
    x = x * 2 + 17.3; y = y * 2 + 5.1; z = z * 2 + 9.7;
  }
  return sum / total;
}

/** Nearest scattered point, as found by `scatter`. */
export interface ScatterHit {
  /** Distance to the nearest point, in cells. */
  distance: number;
  /** Distance to the second nearest point, in cells. */
  second: number;
  /** Random number 0..1 that belongs to the nearest point. */
  id: number;
}

/**
 * Finds the nearest of many scattered points, about one per unit cube (used for pebbles, pits and freckles).
 * Looks only at the 8 closest cubes, which is fast and exact enough for texture. Writes into `out` to avoid garbage.
 */
export function scatter(x: number, y: number, z: number, out: ScatterHit): ScatterHit {
  const bx = Math.floor(x - 0.5), by = Math.floor(y - 0.5), bz = Math.floor(z - 0.5);
  let first = 9, second = 9, id = 0;
  for (let i = 0; i < 8; i += 1) {
    const cx = bx + (i & 1), cy = by + ((i >> 1) & 1), cz = bz + (i >> 2);
    const h = hash(cx, cy, cz);
    // Three independent offsets out of one hash keep this inner loop cheap.
    const dx = cx + 0.2 + 0.6 * h - x;
    const dy = cy + 0.2 + 0.6 * ((h * 57.31) % 1) - y;
    const dz = cz + 0.2 + 0.6 * ((h * 913.7) % 1) - z;
    const d = dx * dx + dy * dy + dz * dz;
    if (d < first) { second = first; first = d; id = (h * 7919.3) % 1; } else if (d < second) second = d;
  }
  out.distance = Math.sqrt(first);
  out.second = Math.sqrt(second);
  out.id = id;
  return out;
}
