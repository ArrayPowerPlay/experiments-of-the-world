/**
 * Pure layout, heightfield, rock placements, rover animation, and dust-devil path for the Mars diorama.
 * No Three.js imports: all positions are in scene units (1 unit = 4 m, y up, camera from +z).
 */
import { createRandom } from '../../../../../scene/random';
import { LANE_X, MAST } from '../../../layout';
import { SOIL_RADIUS, smoothstep } from '../../ground/groundPlan';

/** Bottom of the visible cut rock edge; below it sits the walnut rim. */
export const MARS_EDGE_BOTTOM = -0.42;

/** Axis-aligned box around the rig mast, drop spots, and carry zone that must stay flat and unobstructed. */
export const DROP_LANE = {
  minX: 0.1,
  maxX: 4.9,
  minZ: -1.8,
  maxZ: 1.8,
} as const;

/** Placement of the miniature Mars rover on the left side, angled toward the drop zone. */
export const ROVER_PLACEMENT = {
  x: -3.45,
  z: 1.55,
  yaw: 0.62,
} as const;

/** Far-away circular arc along which the thin dust devil slowly wanders (open gap on back-right). */
export const DUST_DEVIL_PATH = {
  radius: 8.4,
  baseAngle: -1.16,
  sweep: 0.24,
  speed: 0.085,
  height: 5.4,
} as const;

/** One stratified Martian rock, outcrop, or rear mesa. */
export interface RockSpec {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly height: number;
  readonly layers: number;
  readonly seed: number;
  readonly rotation: number;
  readonly squashZ: number;
  readonly kind: 'mesa' | 'outcrop' | 'boulder' | 'pebble';
}

/** Position of the dust devil on the ground at time `t` seconds. */
export interface DustDevilSpot {
  readonly x: number;
  readonly z: number;
  readonly y: number;
  readonly leanX: number;
  readonly leanZ: number;
}

/** Orientation of the rover camera head at time `t` seconds. */
export interface RoverMastPose {
  readonly yaw: number;
  readonly pitch: number;
  readonly blink: number;
}

/** Signed distance from `(x, z)` to the flat drop and carry corridor (<= 0 inside). */
function dropLaneDistance(x: number, z: number): number {
  const dx = Math.max(DROP_LANE.minX - x, 0, x - DROP_LANE.maxX);
  const dz = Math.max(DROP_LANE.minZ - z, 0, z - DROP_LANE.maxZ);
  return Math.hypot(dx, dz);
}

/** Returns true if a circle at `(x, z)` with `radius` stays clear of the drop lane and mast foot. */
export function isDropLaneClear(x: number, z: number, radius = 0): boolean {
  if (dropLaneDistance(x, z) < radius) return false;
  if (Math.hypot(x - MAST.x, z - MAST.z) < radius + 0.55) return false;
  if (Math.hypot(x - LANE_X[0], z) < radius + 0.7) return false;
  if (Math.hypot(x - LANE_X[1], z) < radius + 0.7) return false;
  return true;
}

/**
 * Ground height of Mars in scene units.
 * Strictly 0 inside the landing/carry corridor and near the mast so every drop lands at y = 0.
 * Outside that flat plain: wind-carved dunes, shallow crater bowl at back-left, and raised ridges toward the rim.
 */
export function marsHeight(x: number, z: number): number {
  const laneClear = smoothstep(0.0, 2.2, dropLaneDistance(x, z));
  const centreR = Math.hypot(x, z);
  const innerClear = smoothstep(4.4, 7.2, centreR);
  const blend = laneClear * Math.max(innerClear, smoothstep(0.6, 2.6, dropLaneDistance(x, z)) * smoothstep(2.8, 5.2, centreR));
  if (blend <= 0) return 0;

  // Wind-swept dune ridges aligned diagonally across the miniature.
  const ridge = Math.sin(x * 0.52 + z * 0.28 + 0.7) * 0.14 + Math.cos(z * 0.72 - x * 0.19) * 0.09;
  const ripple = Math.sin(x * 1.9 - z * 0.65) * 0.025;

  // Gentle rise towards the back edge (-z) to frame the scene like a miniature canyon rim.
  const backRise = smoothstep(3.0, 9.8, -z) * 0.68 * (0.65 + 0.35 * Math.sin(x * 0.38 + 1.1));

  // A subtle shallow impact crater on the right-back plain.
  const craterDist = Math.hypot(x - 6.6, z + 3.2);
  const rim = Math.exp(-Math.pow((craterDist - 1.55) / 0.42, 2)) * 0.22;
  const bowl = Math.max(0, 1 - craterDist / 1.45) ** 2 * 0.2;

  // Slight outer edge drop-off is handled by buildMarsSurface; clamp gently here.
  const h = (ridge + ripple + backRise + rim - bowl) * blend;
  return Math.max(-0.22, Math.min(1.45, h));
}

/** Deterministic list of layered Martian mesas, stepped outcrops, boulders, and pebbles. */
export function rockPlacements(detailed: boolean): RockSpec[] {
  const random = createRandom(3082);
  const rocks: RockSpec[] = [];

  // Hand-placed hero rim mesas framing the back edge (behind the rover and behind the rig).
  const heroMesas: readonly Omit<RockSpec, 'seed'>[] = [
    { x: -6.9, z: -5.2, radius: 1.9, height: 1.5, layers: 5, rotation: 0.4, squashZ: 0.72, kind: 'mesa' },
    { x: -3.2, z: -7.5, radius: 2.25, height: 1.85, layers: 6, rotation: -0.25, squashZ: 0.64, kind: 'mesa' },
    { x: 0.8, z: -8.3, radius: 1.85, height: 1.25, layers: 5, rotation: 0.15, squashZ: 0.58, kind: 'mesa' },
    { x: 6.4, z: -6.5, radius: 1.75, height: 1.1, layers: 4, rotation: -0.5, squashZ: 0.68, kind: 'mesa' },
  ];
  heroMesas.forEach((m, i) => rocks.push({ ...m, seed: 100 + i * 37 }));

  // Hand-placed layered outcrops on the left side balancing where the Tower stands on Earth.
  const heroOutcrops: readonly Omit<RockSpec, 'seed'>[] = [
    { x: -5.6, z: 0.6, radius: 1.15, height: 0.78, layers: 4, rotation: 0.35, squashZ: 0.78, kind: 'outcrop' },
    { x: -4.9, z: -2.2, radius: 1.25, height: 0.92, layers: 4, rotation: -0.4, squashZ: 0.72, kind: 'outcrop' },
    { x: -2.2, z: -4.1, radius: 0.95, height: 0.55, layers: 3, rotation: 0.8, squashZ: 0.75, kind: 'outcrop' },
    { x: -6.6, z: 3.4, radius: 0.88, height: 0.48, layers: 3, rotation: 1.1, squashZ: 0.82, kind: 'outcrop' },
    { x: 6.8, z: 1.9, radius: 0.92, height: 0.52, layers: 3, rotation: -0.6, squashZ: 0.8, kind: 'outcrop' },
    { x: 5.5, z: -2.8, radius: 0.82, height: 0.44, layers: 3, rotation: 0.5, squashZ: 0.78, kind: 'outcrop' },
  ];
  heroOutcrops.forEach((o, i) => rocks.push({ ...o, seed: 300 + i * 41 }));

  // Scattered plain angular or rounded boulders around the outer ring, avoiding rover, dust devil foot, and drop lane.
  const boulderTarget = detailed ? 24 : 12;
  const devilSpot = dustDevilPosition(2);
  let bouldersPlaced = 0;
  for (let i = 0; i < boulderTarget * 5 && bouldersPlaced < boulderTarget; i++) {
    const angle = random() * Math.PI * 2;
    const dist = 3.2 + Math.sqrt(random()) * (SOIL_RADIUS - 4.0);
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const radius = 0.20 + random() * 0.30;
    if (!isDropLaneClear(x, z, radius + 0.45)) continue;
    if (Math.hypot(x - ROVER_PLACEMENT.x, z - ROVER_PLACEMENT.z) < 1.5 + radius) continue;
    if (Math.hypot(x - 6.6, z + 3.2) < 1.2) continue; // keep crater bowl clean
    if (Math.hypot(x - devilSpot.x, z - devilSpot.z) < 1.35) continue; // keep dust devil foot clean
    rocks.push({
      x,
      z,
      radius,
      height: radius * (0.44 + random() * 0.44),
      layers: 1,
      seed: 600 + i * 19,
      rotation: random() * Math.PI * 2,
      squashZ: 0.68 + random() * 0.34,
      kind: 'boulder',
    });
    bouldersPlaced++;
  }

  // Rubble fragments clustered naturally around the foot of each mesa and outcrop.
  const rubblePerRock = detailed ? 5 : 2;
  const majors = [...rocks.filter((r) => r.kind === 'mesa' || r.kind === 'outcrop')];
  let rubbleIdx = 0;
  for (const host of majors) {
    for (let k = 0; k < rubblePerRock; k++) {
      const a = (k / rubblePerRock) * Math.PI * 2 + random() * 0.9;
      const d = host.radius * (0.94 + random() * 0.52);
      const x = host.x + Math.cos(a) * d;
      const z = host.z + Math.sin(a) * d * host.squashZ;
      const radius = 0.08 + random() * 0.14;
      if (!isDropLaneClear(x, z, radius + 0.35)) continue;
      if (Math.hypot(x, z) + radius * 0.8 >= SOIL_RADIUS - 0.15) continue;
      if (Math.hypot(x - ROVER_PLACEMENT.x, z - ROVER_PLACEMENT.z) < 1.15) continue;
      if (Math.hypot(x - devilSpot.x, z - devilSpot.z) < 1.2) continue;
      rocks.push({
        x,
        z,
        radius,
        height: radius * (0.38 + random() * 0.45),
        layers: 1,
        seed: 950 + rubbleIdx * 17,
        rotation: random() * Math.PI * 2,
        squashZ: 0.65 + random() * 0.35,
        kind: k % 2 === 0 ? 'boulder' : 'pebble',
      });
      rubbleIdx++;
    }
  }

  // Small surface pebbles for miniature scale.
  const pebbleTarget = detailed ? 52 : 22;
  let pebblesPlaced = 0;
  for (let i = 0; i < pebbleTarget * 5 && pebblesPlaced < pebbleTarget; i++) {
    const angle = random() * Math.PI * 2;
    const dist = 2.0 + Math.sqrt(random()) * (SOIL_RADIUS - 2.6);
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const radius = 0.055 + random() * 0.095;
    if (!isDropLaneClear(x, z, radius + 0.35)) continue;
    if (Math.hypot(x - ROVER_PLACEMENT.x, z - ROVER_PLACEMENT.z) < 1.15) continue;
    if (Math.hypot(x - devilSpot.x, z - devilSpot.z) < 1.0) continue;
    rocks.push({
      x,
      z,
      radius,
      height: radius * (0.38 + random() * 0.42),
      layers: 1,
      seed: 1200 + i * 13,
      rotation: random() * Math.PI * 2,
      squashZ: 0.68 + random() * 0.32,
      kind: 'pebble',
    });
    pebblesPlaced++;
  }

  return rocks;
}

/** Where the distant thin dust devil stands at time `t` seconds (pure function of time). */
export function dustDevilPosition(t: number): DustDevilSpot {
  const angle = DUST_DEVIL_PATH.baseAngle + Math.sin(t * DUST_DEVIL_PATH.speed) * DUST_DEVIL_PATH.sweep;
  const radius = DUST_DEVIL_PATH.radius + Math.sin(t * 0.19 + 1.2) * 0.45;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  return {
    x,
    z,
    y: marsHeight(x, z) - 0.04,
    leanX: Math.sin(t * 0.43) * 0.06 + 0.05,
    leanZ: Math.cos(t * 0.37) * 0.04,
  };
}

/**
 * Rover camera-mast pose at time `t` seconds: unrelated sine periods so it never looks like a stiff loop.
 * Gently glances toward the drop zone, pauses, scans the horizon, and blinks its small status lamp.
 */
export function roverMastPose(t: number): RoverMastPose {
  const yaw = 0.15 + 0.48 * Math.sin(t * 0.41 + 0.3) + 0.18 * Math.sin(t * 0.17 + 2.1);
  const pitch = -0.06 + 0.1 * Math.sin(t * 0.29 + 1.0) + 0.04 * Math.cos(t * 0.53);
  const cycle = (t * 0.85) % 1;
  const blink = cycle < 0.14 ? 1 : 0;
  return { yaw, pitch, blink };
}
