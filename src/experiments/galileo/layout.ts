/**
 * Where things stand in the Galileo diorama.
 * Scene units unless a name ends in `_M` (metres). 1 unit = 4 m, y is up, the camera looks from +z.
 */

/** Scene units per real metre. */
export const UNITS_PER_METRE = 0.25;

/** Round diorama base, centred at the origin. */
export const BASE_RADIUS = 11;
export const BASE_THICKNESS = 0.9;
/** Top of the wooden table the diorama stands on. */
export const TABLE_Y = -0.9;

/** Leaning tower: centre of its foot, size, and lean towards +x (4 degrees). */
export const TOWER = { x: -2.5, z: 0, height: 14, radius: 1.94, leanRad: (4 * Math.PI) / 180 } as const;

/** Vertical timber mast that carries the sliding beam. */
export const MAST = { x: 0.75, z: 0, top: 13.6 } as const;

/** Free end of the horizontal beam. */
export const BEAM_END_X = 3.0;

/** Scene x of each rope, indexed by lane. */
export const LANE_X: readonly [number, number] = [1.4, 2.6];

/** Rope between the beam and the top of the (larger) object. */
export const ROPE_LENGTH = 0.9;

/** Range and start value of the rig height (lowest point of the objects), metres. */
export const HEIGHT_MIN_M = 2;
export const HEIGHT_MAX_M = 45;
export const HEIGHT_START_M = 40;

/** Position of the sun light, shining towards the origin. */
export const SUN_POSITION: readonly [number, number, number] = [9, 12, 8];

/** Everything that casts a shadow lies in this upright cylinder; the extra radius leaves room for the soft edge. */
export const SHADOW_SCENE = { radius: BASE_RADIUS + 0.2, bottom: TABLE_Y, top: TOWER.height + 1.6 } as const;

/** How far sideways a held object may be carried. */
export const CARRY_X_MIN = 1.1;
export const CARRY_X_MAX = 4.5;

/** The ground is exactly flat inside this radius, so every drop lands at y = 0. */
const FLAT_RADIUS = 7;

/** Converts metres to scene units. */
export function metresToUnits(m: number): number {
  return m * UNITS_PER_METRE;
}

/** Ground height in scene units: 0 inside the drop area, gentle smooth bumps (at most about 0.25) towards the rim. */
export function groundHeight(x: number, z: number): number {
  const edge = Math.min(1, Math.max(0, (Math.hypot(x, z) - FLAT_RADIUS) / 2.5));
  if (edge === 0) return 0;
  const blend = edge * edge * (3 - 2 * edge);
  const bumps = 0.12 + 0.08 * Math.sin(x * 0.9 + 1.3) + 0.05 * Math.sin(z * 1.1 - x * 0.4);
  return blend * bumps;
}
