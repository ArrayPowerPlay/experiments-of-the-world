/**
 * Pure layout and terrain math for the Moon diorama: where the lander, folded rover, craters,
 * boot prints and boulders sit, and the exact regolith height at any (x, z).
 * No Three.js imports so this module can be unit-tested directly.
 */
import { createRandom } from '../../../../../scene/random';
import { SOIL_RADIUS, smoothstep } from '../../ground/groundPlan';

/** Position and footprint of the small landing stage (descent stage + legs + antennas). */
export const LANDER = {
  x: -3.15,
  z: -0.65,
  /** Outer radius enclosing the four splayed footpads. */
  footRadius: 1.85,
  /** Turn around y so the ladder faces towards the rover and drop zone. */
  yaw: 0.42,
} as const;

/** Position and turn of the folded lunar rover parked near the lander. */
export const ROVER = {
  x: -0.85,
  z: 3.15,
  yaw: 0.62,
} as const;

/** A single impact crater on the regolith surface. */
export interface MoonCrater {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly depth: number;
  readonly rim: number;
}

/** A single astronaut boot print stamped into the grey dust. */
export interface BootPrint {
  readonly x: number;
  readonly z: number;
  /** Direction the boot points, radians in the xz plane. */
  readonly angle: number;
  /** -1 for left foot, +1 for right foot. */
  readonly side: -1 | 1;
}

/** A scattered lunar boulder or rock fragment. */
export interface MoonBoulder {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly squash: number;
  readonly yaw: number;
  readonly tilt: number;
  readonly seed: number;
}

/** Hand-placed craters framed around the lander and drop zone, well inside the rim. */
export const MOON_CRATERS: readonly MoonCrater[] = [
  { x: 6.1, z: -4.2, radius: 1.9, depth: 0.36, rim: 0.12 },
  { x: -6.8, z: 2.1, radius: 1.75, depth: 0.3, rim: 0.1 },
  { x: 5.7, z: 4.8, radius: 1.25, depth: 0.21, rim: 0.08 },
  { x: -1.4, z: -4.9, radius: 1.35, depth: 0.23, rim: 0.08 },
  { x: 2.7, z: 6.3, radius: 0.95, depth: 0.15, rim: 0.06 },
  { x: -4.3, z: 5.9, radius: 1.05, depth: 0.17, rim: 0.06 },
  { x: 7.4, z: 0.5, radius: 0.9, depth: 0.14, rim: 0.05 },
  { x: -6.4, z: -4.5, radius: 1.4, depth: 0.24, rim: 0.08 },
  { x: 2.4, z: -7.0, radius: 1.15, depth: 0.18, rim: 0.06 },
  { x: -7.8, z: -1.3, radius: 0.72, depth: 0.11, rim: 0.04 },
  { x: 4.2, z: 3.1, radius: 0.58, depth: 0.09, rim: 0.035 },
  { x: -0.9, z: -2.4, radius: 0.52, depth: 0.08, rim: 0.03 },
];

/** True when (x, z) lies inside the protected mast and object landing/carry lane. */
export function isInDropLane(x: number, z: number): boolean {
  return x >= 0.0 && x <= 5.2 && Math.abs(z) <= 1.9;
}

/** Smooth 0..1 mask that is 0 inside the flat landing lane and rises gently to 1 outside it. */
function laneFade(x: number, z: number): number {
  const dx = Math.max(0, 0.0 - x, x - 5.2);
  const dz = Math.max(0, Math.abs(z) - 1.9);
  return smoothstep(0.0, 1.35, Math.hypot(dx, dz));
}

/** Smooth 0..1 mask that flattens the immediate pads under the lander and rover so footpads sit flush. */
function propPadFade(x: number, z: number): number {
  const toLander = Math.hypot(x - LANDER.x, z - LANDER.z);
  const toRover = Math.hypot(x - ROVER.x, z - ROVER.z);
  const landerFade = smoothstep(LANDER.footRadius + 0.15, LANDER.footRadius + 1.1, toLander);
  const roverFade = smoothstep(1.05, 1.9, toRover);
  return landerFade * roverFade;
}

/** Signed height contribution of a single bowl crater with a raised ejecta rim. */
function craterProfile(dist: number, c: MoonCrater): number {
  const r = dist / c.radius;
  if (r >= 1.75) return 0;
  // Smooth parabolic bowl inside r < 1.
  const bowl = r < 1 ? -c.depth * Math.pow(1 - r * r, 1.35) : 0;
  // Gentle raised lip peaking at r = 1.0, fading out smoothly by r = 1.75.
  const rimT = (r - 1.0) / 0.34;
  const lip = c.rim * Math.exp(-rimT * rimT);
  const outerCut = 1 - smoothstep(1.45, 1.75, r);
  return (bowl + lip) * outerCut;
}

/**
 * Low rolling hills around the outer back edge of the diorama.
 * Tallest behind the lander and rig (-z) to frame the scene softly, tapering low toward the front (+z).
 */
function rollingHills(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const edge = smoothstep(5.4, 9.8, r);
  if (edge === 0) return 0;
  // Higher in the back (-z), lower in the front (+z) so the camera view stays open.
  const backBias = 0.28 + 0.72 * smoothstep(5.5, -7.5, z);
  const wave =
    0.52
    + 0.28 * Math.sin(x * 0.42 + 0.7) * Math.cos(z * 0.35 - 0.5)
    + 0.18 * Math.sin(x * 0.85 - z * 0.65 + 1.4)
    + 0.1 * Math.cos(z * 1.15 + x * 0.3);
  return edge * backBias * wave * 1.05;
}

/**
 * Surface height of the lunar regolith at (x, z), in scene units.
 * Strictly 0 inside the drop lane and flat pads under the lander and rover.
 */
export function moonHeight(x: number, z: number): number {
  const laneMask = laneFade(x, z);
  if (laneMask === 0) return 0;
  const padMask = propPadFade(x, z);
  let h = rollingHills(x, z);
  for (const c of MOON_CRATERS) {
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < c.radius * 1.75) {
      h += craterProfile(d, c);
    }
  }
  // Very subtle micro-undulation outside the flat lane so the surface reads as hand-sculpted dust.
  const r = Math.hypot(x, z);
  const undulation = 0.035 * Math.sin(x * 0.9 + 0.4) * Math.cos(z * 0.8 - 1.1) * smoothstep(3.2, 6.2, r);
  return (h + undulation) * laneMask * padMask;
}

/**
 * A curved trail of astronaut boot prints leading from the lander's ladder leg
 * past the folded rover toward the drop lane.
 */
export function moonBootPrints(): readonly BootPrint[] {
  // Control points along a gentle walk path from the front of the lander to the left drop lane.
  const points: readonly (readonly [number, number])[] = [
    [-2.05, 0.75],
    [-1.65, 1.08],
    [-1.22, 1.38],
    [-0.75, 1.62],
    [-0.25, 1.72],
    [0.24, 1.72],
    [0.72, 1.66],
    [1.18, 1.52],
    [1.56, 1.24],
  ];
  const prints: BootPrint[] = [];
  for (let i = 0; i < points.length; i++) {
    const cur = points[i]!;
    const prev = points[Math.max(0, i - 1)]!;
    const next = points[Math.min(points.length - 1, i + 1)]!;
    const dx = next[0] - prev[0];
    const dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;
    const side: -1 | 1 = i % 2 === 0 ? -1 : 1;
    const strideOffset = 0.095 * side;
    prints.push({
      x: cur[0] + nx * strideOffset,
      z: cur[1] + nz * strideOffset,
      angle: Math.atan2(dx, dz),
      side,
    });
  }
  // A couple of extra prints branching toward the parked rover.
  const roverTrail: readonly (readonly [number, number])[] = [
    [-1.55, 1.55],
    [-1.38, 1.98],
    [-1.22, 2.38],
  ];
  for (let i = 0; i < roverTrail.length; i++) {
    const cur = roverTrail[i]!;
    const side: -1 | 1 = i % 2 === 0 ? 1 : -1;
    prints.push({
      x: cur[0] + side * 0.09,
      z: cur[1],
      angle: 0.38,
      side,
    });
  }
  return prints;
}

/** Deterministic scatter of lunar boulders and cobbles, keeping the drop lane, lander and rover clear. */
export function moonBoulders(compact: boolean): readonly MoonBoulder[] {
  const rng = createRandom(19690720);
  const targetCount = compact ? 18 : 38;
  const result: MoonBoulder[] = [];
  let tries = 0;

  while (result.length < targetCount && tries < 600) {
    tries++;
    const angle = rng() * Math.PI * 2;
    const dist = 2.6 + Math.pow(rng(), 0.72) * (SOIL_RADIUS - 3.25);
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const isLarge = rng() > 0.76;
    const radius = isLarge ? 0.19 + rng() * 0.24 : 0.065 + rng() * 0.11;

    if (Math.hypot(x, z) + radius >= SOIL_RADIUS - 0.3) continue;
    if (isInDropLane(x, z)) continue;
    // Keep a buffer outside the drop lane too so edges don't intrude.
    if (x > -0.35 && x < 5.55 && Math.abs(z) < 2.25) continue;
    if (Math.hypot(x - LANDER.x, z - LANDER.z) < LANDER.footRadius + radius + 0.15) continue;
    if (Math.hypot(x - ROVER.x, z - ROVER.z) < 1.0 + radius + 0.15) continue;

    // Avoid overlapping existing boulders.
    let overlaps = false;
    for (const other of result) {
      if (Math.hypot(x - other.x, z - other.z) < radius + other.radius + 0.22) {
        overlaps = true;
        break;
      }
    }
    if (overlaps) continue;

    result.push({
      x,
      z,
      radius,
      squash: 0.48 + rng() * 0.28,
      yaw: rng() * Math.PI * 2,
      tilt: (rng() - 0.5) * 0.28,
      seed: Math.floor(rng() * 10000),
    });
  }
  return result;
}
