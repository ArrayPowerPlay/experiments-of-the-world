/**
 * A small caravan on the road between the two cities: three loaded camels and their driver, on the way to Syene. It fills the open sand
 * and says "a long way". Decoration only: it measures nothing. It stands in the middle of the gap and moves aside when Alexandria is dragged.
 *
 * Quiet idle life: each camel's head/neck nods slowly, its tail swishes and its load sways gently on unrelated sine rhythms, driven by
 * real time. The legs and feet stay in the static body mesh, so the animals never walk or lift off the ground.
 */
import { Color, Vector3, type BufferGeometry } from 'three';
import { PlantBuilder } from '../../../../scene/life/plantBuilder';
import { PALETTE } from '../../../../scene/look';
import { FLOOR, SYENE, placeOnEarth } from '../../layout';

/** Distance from the middle of the caravan to its first and last foot, scene units. */
export const CARAVAN_HALF = 0.72;

/** Size of the figures against the measures below: a camel is a little taller than the doors of the houses. */
const SCALE = 0.95;

/** Share of the idle movement when the visitor prefers reduced motion. */
const CALM_SHARE = 0.25;

/** One camel's pivot points in camel-local coordinates (before `size` and `SCALE`). */
const PIVOT = {
  head: { y: 0.25, z: 0.12 },
  tail: { y: 0.25, z: -0.16 },
  load: { y: 0.264, z: -0.01 },
} as const;

/** A 3D point tuple `[x, y, z]`. */
export type Vec3 = readonly [number, number, number];

/** Idle angles (radians) for one camel in a single frame. */
export interface CamelMotion {
  /** Up/down nod of the neck and head (rotation around Z in caravan space). */
  headPitch: number;
  /** Left/right turn of the neck and head (rotation around Y). */
  headYaw: number;
  /** Side-to-side swing of the tail (rotation around X). */
  tailSway: number;
  /** Side-to-side roll of the cloth and sacks (rotation around X). */
  loadRoll: number;
}

/** Preallocated idle pose for all three camels; written in place every frame. */
export interface CaravanMotion {
  camels: [CamelMotion, CamelMotion, CamelMotion];
}

/** Geometries and local pivot coordinates for one animated camel. */
export interface CamelParts {
  head: BufferGeometry;
  headPivot: Vec3;
  tail: BufferGeometry;
  tailPivot: Vec3;
  load: BufferGeometry;
  loadPivot: Vec3;
}

/** Static body (bodies, humps, legs, driver, ropes) plus the moving parts of each camel. */
export interface CaravanParts {
  body: BufferGeometry;
  camels: [CamelParts, CamelParts, CamelParts];
}

/** Unrelated sine pairs (f1, f2 in rad/s; p1, p2 in rad) per camel so rhythms never line up. */
const RHYTHMS = [
  { hp: [0.61, 1.03, 0.0, 1.3], hy: [0.37, 0.67, 0.7, 2.1], ts: [1.17, 1.87, 0.4, 2.7], lr: [0.71, 1.27, 1.1, 0.3] },
  { hp: [0.73, 1.19, 2.1, 0.5], hy: [0.43, 0.79, 1.9, 0.8], ts: [1.29, 2.03, 2.2, 1.5], lr: [0.79, 1.39, 2.9, 1.7] },
  { hp: [0.53, 0.91, 4.0, 3.2], hy: [0.31, 0.59, 3.6, 4.2], ts: [1.07, 1.73, 4.5, 0.9], lr: [0.61, 1.09, 4.4, 2.6] },
] as const;

/** Sum of two incommensurate sines bounded in [-1, 1]. */
function wave(t: number, [f1, f2, p1, p2]: readonly [number, number, number, number]): number {
  return 0.65 * Math.sin(t * f1 + p1) + 0.35 * Math.sin(t * f2 + p2);
}

/** Allocates a reusable motion state object for zero-allocation frame updates. */
export function createCaravanMotion(): CaravanMotion {
  return {
    camels: [
      { headPitch: 0, headYaw: 0, tailSway: 0, loadRoll: 0 },
      { headPitch: 0, headYaw: 0, tailSway: 0, loadRoll: 0 },
      { headPitch: 0, headYaw: 0, tailSway: 0, loadRoll: 0 },
    ],
  };
}

/**
 * Pure function computing the caravan's idle angles from real time `timeS`.
 * Writes directly into `out` without allocating; scales movement to a quarter when `calm` is true.
 */
export function caravanMotionAt(timeS: number, calm: boolean, out: CaravanMotion): CaravanMotion {
  const amp = calm ? CALM_SHARE : 1;
  for (let i = 0; i < RHYTHMS.length; i++) {
    const r = RHYTHMS[i]!;
    const c = out.camels[i]!;
    c.headPitch = 0.13 * amp * wave(timeS, r.hp);
    c.headYaw = 0.08 * amp * wave(timeS, r.hy);
    c.tailSway = 0.34 * amp * wave(timeS, r.ts);
    c.loadRoll = 0.055 * amp * wave(timeS, r.lr);
  }
  return out;
}

/** Middle of the open sand between the two stone floors, as x of the scene. */
export function caravanX(distanceStadia: number): number {
  return (placeOnEarth(distanceStadia).x + FLOOR.south + SYENE.x - FLOOR.north) / 2;
}

/** How one camel differs from the next. */
interface CamelLook {
  /** Place of its middle along the road. */
  at: number;
  size: number;
  fur: Color;
  cloth: Color;
  /** Where in its step it stopped, radians. */
  step: number;
  /** How high it carries its head, 0..1. */
  head: number;
}

/** Optional separate builders for animated camel sub-parts. */
interface CamelTargets {
  body: PlantBuilder;
  head: PlantBuilder;
  tail: PlantBuilder;
  load: PlantBuilder;
}

const point = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z);

/** Converts a built PlantBuilder geometry into caravan coordinates (facing +x), optionally relative to a pivot. */
function finalize(builder: PlantBuilder, offsetY = 0, offsetZ = 0): BufferGeometry {
  const geometry = builder.build();
  geometry.deleteAttribute('aSway');
  if (offsetY !== 0 || offsetZ !== 0) geometry.translate(0, -offsetY, -offsetZ);
  // Branches are wound inside out, for plants drawn from both sides: the mirror turns every face outwards.
  geometry.scale(-SCALE, SCALE, SCALE);
  geometry.rotateY(Math.PI / 2);
  return geometry;
}

/** Converts a camel-local pivot (0, py, pz) into final caravan coordinates. */
function pivotOf(at: number, size: number, pivot: { y: number; z: number }): Vec3 {
  return [SCALE * (at + size * pivot.z), SCALE * (size * pivot.y), 0];
}

/** One camel, looking along +z: body, hump, neck, legs, striped cloth and two bags. */
function addCamel(targets: CamelTargets, { at, size, fur, cloth, step, head }: CamelLook): void {
  /** A tapered tube in the camel's own measures, placed into the given builder. */
  const tube = (
    target: PlantBuilder,
    points: readonly Vector3[],
    radii: readonly number[],
    sides: number,
    tint: (v: number, a: number) => Color,
  ): void => target.branch(points.map((p) => p.clone().multiplyScalar(size).add(point(0, 0, at))), radii.map((r) => r * size), sides, tint);
  const [dark, pale] = [fur.clone().multiplyScalar(0.62), fur.clone().lerp(new Color(PALETTE.sandLight), 0.25)];
  const body = (): Color => fur;
  const [linen, sack] = [new Color(PALETTE.linen), new Color(PALETTE.rope)];

  // Static torso, hump, and legs (feet stay firmly at y = 0).
  tube(targets.body, [-0.17, -0.155, -0.1, 0, 0.09, 0.145, 0.165].map((z) => point(0, 0.25 - z * 0.06, z)), [0, 0.035, 0.062, 0.07, 0.062, 0.04, 0], 9, body);
  tube(targets.body, [point(0, 0.27, -0.01), point(0, 0.33, -0.012), point(0, 0.368, -0.016), point(0, 0.385, -0.02)], [0.085, 0.062, 0.032, 0], 10, () => pale);
  // Neck, head, and ears.
  const top = 0.36 + 0.06 * head;
  tube(targets.head, [point(0, 0.25, 0.12), point(0, 0.225, 0.19), point(0, 0.27, 0.245), point(0, top, 0.262)], [0.045, 0.033, 0.024, 0.02], 8, (v) => dark.clone().lerp(fur, v));
  tube(targets.head, [point(0, top + 0.012, 0.236), point(0, top + 0.014, 0.262), point(0, top + 0.004, 0.3), point(0, top - 0.014, 0.335), point(0, top - 0.018, 0.342)], [0, 0.026, 0.022, 0.015, 0], 8, body);
  for (const side of [-1, 1]) {
    tube(targets.head, [point(side * 0.016, top + 0.026, 0.252), point(side * 0.024, top + 0.05, 0.244)], [0.008, 0.001], 5, () => dark);
    for (const [z, phase] of [[-0.11, 0], [0.1, 1.3]] as const) {
      const swing = 0.035 * Math.sin(step + phase + (side > 0 ? Math.PI : 0));
      tube(targets.body, [point(side * 0.034, 0.23, z), point(side * 0.036, 0.12, z + swing * 0.3 + 0.006), point(side * 0.036, 0.02, z + swing), point(side * 0.036, -0.006, z + swing + 0.004)], [0.032, 0.015, 0.011, 0.018], 5, (v) => fur.clone().lerp(dark, v * 0.7));
    }
    // A long woven sack on both sides, with a dyed band.
    tube(targets.load, [-0.105, -0.1, -0.05, 0, 0.05, 0.09, 0.095].map((z) => point(side * 0.082, 0.232 - 0.12 * z, z)), [0, 0.026, 0.035, 0.036, 0.035, 0.026, 0], 8, (v) => (Math.abs(v - 0.5) < 0.1 ? cloth : sack));
  }
  // The cloth lies over back and hump: a wide flat band with stripes.
  tube(targets.load, [-0.09, -0.089, 0.074, 0.075].map((z) => point(0, 0.264, z)), [0.066, 0.079, 0.079, 0.066], 12, (_, a) => (Math.round(a * 12) % 3 === 0 ? linen : cloth));
  tube(targets.tail, [point(0, 0.25, -0.16), point(0, 0.19, -0.182), point(0, 0.15, -0.18)], [0.008, 0.005, 0.009], 5, () => dark);
}

/** The driver: a long robe, a turban and a staff. Looks along +z. */
function addDriver(builder: PlantBuilder, at: number): void {
  const [robe, skin, turban] = [new Color(PALETTE.dyeBlue), new Color(PALETTE.woodDark), new Color(PALETTE.linen)];
  builder.branch([0, 0.03, 0.12, 0.17, 0.19, 0.196].map((y) => point(0, y, at)), [0.044, 0.04, 0.029, 0.031, 0.016, 0], 10, (v) => robe.clone().multiplyScalar(0.75 + 0.35 * v));
  builder.branch([0.186, 0.2, 0.216, 0.228].map((y) => point(0, y, at + 0.004)), [0.008, 0.017, 0.018, 0.012], 8, () => skin);
  builder.branch([0.217, 0.222, 0.238, 0.246].map((y) => point(0, y, at)), [0.012, 0.024, 0.021, 0], 10, () => turban);
  builder.branch([point(0.03, 0.155, at), point(0.045, 0.13, at + 0.03), point(0.046, 0.14, at + 0.055)], [0.012, 0.011, 0.008], 6, () => robe);
  builder.branch([point(0.046, -0.01, at + 0.07), point(0.046, 0.25, at + 0.05)], [0.005, 0.004], 5, () => new Color(PALETTE.woodLight));
}

/** Ropes from each camel to the one in front, hanging in an arc. */
function addRopes(builder: PlantBuilder): void {
  const rope = new Color(PALETTE.ropeDark);
  for (const [from, to, end] of [[-0.21, -0.18, 0.24], [0.27, 0.3, 0.24], [0.72, 0.68, 0.14]] as const) {
    const points = [0, 0.25, 0.5, 0.75, 1].map((t) => point(0.01, 0.35 + (end - 0.35) * t - 0.1 * t * (1 - t), from + (to - from) * t));
    builder.branch(points, points.map(() => 0.004), 4, () => rope);
  }
}

/** The three camels' looks along the road. */
function camelLooks(): readonly CamelLook[] {
  const fur = new Color(PALETTE.mudBrickDark).lerp(new Color(PALETTE.mudBrick), 0.35);
  return [
    { at: -0.5, size: 0.92, fur: fur.clone().multiplyScalar(0.86), cloth: new Color(PALETTE.dyeRed), step: 0.6, head: 0.2 },
    { at: -0.03, size: 1.02, fur: fur.clone().lerp(new Color(PALETTE.sandDark), 0.5), cloth: new Color(PALETTE.dyeBlue), step: 2.4, head: 0.9 },
    { at: 0.42, size: 0.97, fur, cloth: new Color(PALETTE.dyeRed), step: 4.4, head: 0.6 },
  ];
}

/** The whole caravan as one resting mesh, centred at 0, facing +x with its feet at y = 0. Used for budget and bounds tests. */
export function buildCaravan(): BufferGeometry {
  const builder = new PlantBuilder();
  const same: CamelTargets = { body: builder, head: builder, tail: builder, load: builder };
  for (const camel of camelLooks()) addCamel(same, camel);
  addDriver(builder, 0.66);
  addRopes(builder);
  return finalize(builder);
}

/** The caravan split into a static grounded body and three sets of pivoted head/tail/load meshes. */
export function buildCaravanParts(): CaravanParts {
  const body = new PlantBuilder();
  const built: CamelParts[] = [];
  for (const camel of camelLooks()) {
    const head = new PlantBuilder();
    const tail = new PlantBuilder();
    const load = new PlantBuilder();
    addCamel({ body, head, tail, load }, camel);
    built.push({
      head: finalize(head, camel.size * PIVOT.head.y, camel.at + camel.size * PIVOT.head.z),
      headPivot: pivotOf(camel.at, camel.size, PIVOT.head),
      tail: finalize(tail, camel.size * PIVOT.tail.y, camel.at + camel.size * PIVOT.tail.z),
      tailPivot: pivotOf(camel.at, camel.size, PIVOT.tail),
      load: finalize(load, camel.size * PIVOT.load.y, camel.at + camel.size * PIVOT.load.z),
      loadPivot: pivotOf(camel.at, camel.size, PIVOT.load),
    });
  }
  addDriver(body, 0.66);
  addRopes(body);
  return { body: finalize(body), camels: built as [CamelParts, CamelParts, CamelParts] };
}
