/**
 * Scene units and layout geometry for the Eratosthenes diorama.
 * All angles are exact: two cities 7 units apart on a circle of radius ~55.70 units
 * differ by exactly 7.2°, so the real shadows in the scene match the physics numbers.
 * North is left (-x), y is up, and the camera looks from +z toward the slab.
 */
import { DISTANCE_STADIA, flatSunHeight, shadowLength } from './physics';

const DEG_TO_RAD = Math.PI / 180;

/** Model Earth circumference in stadia (Eratosthenes' figure as told by later authors; sources: physics/constants.ts). */
export const EARTH_STADIA = 250_000;

/** Meridian distance of the third city north of Syene, in stadia (36° on the model Earth). */
export const THIRD_STADIA = 25_000;

/** Allowed range and starting value of the midday sun angle (degrees, positive = north). */
export const SUN_RANGE = {
  min: -30,
  max: 10,
  start: -22,
  minWithThird: -4,
} as const;

/** Allowed range, step, and starting value of the Alexandria-to-Syene distance (stadia). */
export const DISTANCE_RANGE = {
  min: 3000,
  max: 7000,
  step: 100,
  start: 5000,
} as const;

/** Ground point of Syene, whose local straight-up direction is exactly +y. */
export const SYENE = { x: 3.5, y: 0, z: 0 } as const;

/** Radius of the model Earth circle in scene units: 7 units = 7.2° of arc. */
export const EARTH_RADIUS = (7 * 360) / (7.2 * 2 * Math.PI);

/** Y coordinate of the model Earth's centre, directly below Syene. */
export const EARTH_CENTER_Y = -EARTH_RADIUS;

/** Y coordinate of the table top supporting the slab. */
export const TABLE_Y = -4.2;

/** Outer bounds of the curved ground slab (scene units). */
export const SLAB = {
  xMin: -9.6,
  xMax: 7.4,
  zMin: -3.2,
  zMax: 2.0,
  tableY: TABLE_Y,
} as const;

/** Dimensions and plane of the measuring sticks (gnomons). */
export const STICK = {
  height: 3.2,
  diameter: 0.09,
  radius: 0.045,
  z: 0,
} as const;

/**
 * The levelled stone floor around every stick, measured from the stick's foot along the floor. It is flat, not curved with the
 * ground, and long enough for every shadow the two sliders can make: towards the north 2.7 at most, towards the south 0.6.
 * Its surface goes through the stick's foot; the edges lie up to 0.08 above the curved ground, so `thickness` reaches into it.
 */
export const FLOOR = { north: 2.9, south: 0.8, halfDepth: 0.95, thickness: 0.3 } as const;

/** The separate block of the third city: its floor, measured like FLOOR, and how far to the left it waits while it is away. */
export const THIRD_BLOCK = { north: 3.3, south: 0.8, zMin: SLAB.zMin, zMax: SLAB.zMax, awayX: -14 } as const;

/** Dimensions and position of Syene's cutaway well on the front face of the slab. */
export const WELL = {
  x: 3.5,
  z: 2.0,
  width: 0.7,
  depth: 3.3,
  waterDepth: 0.35,
} as const;

/** Radius of the sun ball and the brass arc it rides on around Syene's ground point. */
export const SUN = {
  radius: 0.5,
  arcRadius: 6.4,
  z: 0,
} as const;

/** Back stage behind the slab for the Earth disc and the flat-Earth board. */
export const BACK_STAGE = {
  z: -4.3,
  discCenter: { x: -0.4, y: 3.3 },
  discRadius: 2.6,
  flatStadiaPerUnit: 6600,
} as const;

/** Height of the imagined flat-Earth sun, fixed once from 5,000 stadia and 7.2°: 39,579 stadia. */
export const FLAT_SUN_HEIGHT_STADIA = flatSunHeight(DISTANCE_STADIA, 7.2) ?? 0;

/**
 * The flat world in the place of the disc, in the same scale up and sideways: Syene's stick, the ground line, and the height of the
 * sun above it. The third city's stick then stands 3.8 units to the left of Syene's.
 */
export const FLAT_STAGE = { syeneX: 1.4, groundY: 0.75, sunHeight: FLAT_SUN_HEIGHT_STADIA / BACK_STAGE.flatStadiaPerUnit } as const;

/** Where the painted glow of the sky is brightest. It stands still while the sun on the arc moves. */
export const SKY_GLOW: readonly [number, number, number] = [9, 12, 8];

/** Z band reserved exclusively for the sticks so no scenery blocks a shadow. */
export const SHADOW_LANE_Z = {
  min: -0.5,
  max: 0.5,
} as const;

/** A standing position on the ground with its local vertical tilt around +z. */
export interface GroundPlace {
  x: number;
  y: number;
  /** `rotation.z` in radians of anything standing upright at this place (positive leans left / north). */
  tiltRad: number;
}

/**
 * Returns the ground position and upright tilt for a city located `distanceStadia`
 * north of Syene on the model Earth circle.
 */
export function placeOnEarth(distanceStadia: number): GroundPlace {
  const angleRad = ((360 * distanceStadia) / EARTH_STADIA) * DEG_TO_RAD;
  return {
    x: SYENE.x - EARTH_RADIUS * Math.sin(angleRad),
    y: EARTH_RADIUS * Math.cos(angleRad) - EARTH_RADIUS,
    tiltRad: angleRad === 0 ? 0 : angleRad,
  };
}

/** The reverse of `placeOnEarth`: the distance north of Syene, in stadia, of the ground point below the scene point (x, y). */
export function distanceAt(x: number, y: number): number {
  const angleRad = Math.atan2(SYENE.x - x, y - EARTH_CENTER_Y);
  return (angleRad / DEG_TO_RAD / 360) * EARTH_STADIA;
}

/** Separate block for the third city (25,000 stadia, moved nearer with its true 36° tilt). */
export const THIRD_PLACE: GroundPlace = {
  x: -11.0,
  y: -0.6,
  tiltRad: (36 * Math.PI) / 180,
};

/** Where the third city stands while it slides in: `arrived` 0 = away at the left, 1 = in its place. It always leans by 36 degrees. */
export function thirdPlaceAt(arrived: number): GroundPlace {
  return { ...THIRD_PLACE, x: THIRD_PLACE.x + (1 - arrived) * THIRD_BLOCK.awayX };
}

/**
 * Unit vector pointing toward the sun for `sunAngleDeg` (degrees north of straight above Syene).
 * The light, sun ball, rays, shadows, and derived readings all share this single vector.
 */
export function sunDirection(sunAngleDeg: number): readonly [number, number, number] {
  const rad = sunAngleDeg * DEG_TO_RAD;
  const x = -Math.sin(rad);
  const y = Math.cos(rad);
  return [x === 0 ? 0 : x, y === 0 ? 0 : y, 0];
}

/** Centre of the sun ball on its arc around Syene's ground point. */
export function sunPlace(sunAngleDeg: number): readonly [number, number, number] {
  const [x, y] = sunDirection(sunAngleDeg);
  return [SYENE.x + x * SUN.arcRadius, SYENE.y + y * SUN.arcRadius, SUN.z];
}

/** Lowest height above Syene used by `sunAngleAt`, so that a pointer below the ground cannot throw the sun to the other end. */
const MIN_POINTER_HEIGHT = 0.5;

/** The sun angle, in degrees, whose ray to Syene passes through the scene point (x, y). Not limited to the arc. */
export function sunAngleAt(x: number, y: number): number {
  const angle = Math.atan2(SYENE.x - x, Math.max(MIN_POINTER_HEIGHT, y - SYENE.y)) / DEG_TO_RAD;
  return angle === 0 ? 0 : angle;
}

/** Top of a stick that stands upright at `place`. */
export function stickTop(place: GroundPlace): readonly [number, number, number] {
  return [place.x - Math.sin(place.tiltRad) * STICK.height, place.y + Math.cos(place.tiltRad) * STICK.height, STICK.z];
}

/**
 * Scene coordinates where the shadow of a stick's top falls on its own levelled floor.
 * Positive `shadowAngleDeg` casts the shadow north along the local floor tangent.
 */
export function shadowTip(place: GroundPlace, shadowAngleDeg: number): readonly [number, number, number] {
  const length = shadowLength(STICK.height, shadowAngleDeg);
  const northX = -Math.cos(place.tiltRad);
  const northY = -Math.sin(place.tiltRad);
  return [place.x + northX * length, place.y + northY * length, STICK.z];
}
