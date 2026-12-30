/**
 * What the camera of the Eratosthenes scene shows, without any Three.js: start view, points that must be visible, limits.
 * The lens and the fitting itself are shared: src/scene/camera/framing.ts. Angles as there; lengths are scene units.
 */
import { fitView, type Insets, type Point, type ScreenSize, type ToolSizes } from '../../../../scene/camera/framing';
import { BACK_STAGE, DISTANCE_RANGE, FLAT_STAGE, FLOOR, TABLE_Y, placeOnEarth } from '../../layout';
import { discShift, flatShift } from '../stage/stagePlace';

/** Direction of the start view: side-on, so that angles on the screen look like the angles they are. */
export const HOME = { yaw: 0.05, pitch: 0.16 } as const;

/**
 * Direction when the third city is shown: further left and higher so the tilted 36° floor and both shadows
 * (real 36.0° and flat-Earth sepia 32.3°) are clearly visible instead of edge-on.
 */
export const THIRD_HOME = { yaw: -0.46, pitch: 0.44 } as const;

/** Extra margin left of Alexandria's stone floor edge so the city never feels clipped. */
const ALEXANDRIA_LEFT_MARGIN = 0.25;
/** Minimum left bound: covers Alexandria's stone floor at the default 5,000 stadia so sliding nearer never drifts the camera. */
const BASE_LEFT_X = -6.65;
/** Right edge (Syene, well, and sun arc). */
const RIGHT_X = 7.3;
/** Top edge (sun ball at the top of the arc). */
const TOP_Y = 6.65;
/** Bottom edge (well bottom and slab cut). */
const BOTTOM_Y = -3.9;
/** Top of the flat-Earth sun (radius 0.26 + longest spike 0.16 + breathing room). */
const FLAT_SUN_TOP_Y = FLAT_STAGE.groundY + FLAT_STAGE.sunHeight + 0.62;
/** Top of the Earth disc including its two small sticks (+0.65) and a small margin. */
const DISC_TOP_Y = BACK_STAGE.discCenter.y + BACK_STAGE.discRadius + 0.75;
/** Top-left corner of the flat-Earth "Imagined" sign, relative to FLAT_STAGE.syeneX. */
const SIGN_LEFT_DX = -5.3;
const SIGN_TOP_Y = FLAT_STAGE.groundY + 3.4;

/** Both cities, the whole well and the whole arc of the sun at the default 5,000 stadia distance. */
export const KEEP_IN_VIEW: readonly Point[] = keepInView(DISTANCE_RANGE.start);

/** Below this width the third city is shown with Alexandria only. */
const NARROW_PX = 700;

/** Returns the bounding points that must remain visible for the given Alexandria-to-Syene distance. */
export function keepInView(distanceStadia: number): readonly Point[] {
  const alex = placeOnEarth(distanceStadia);
  const floorLeft = alex.x - Math.cos(alex.tiltRad) * FLOOR.north - ALEXANDRIA_LEFT_MARGIN;
  const leftX = Math.min(BASE_LEFT_X, floorLeft);
  return [
    [leftX, TOP_Y, 0],
    [RIGHT_X, TOP_Y, 0],
    [leftX, BOTTOM_Y, 2],
    [RIGHT_X, BOTTOM_Y, 2],
    [FLAT_STAGE.syeneX, FLAT_SUN_TOP_Y, BACK_STAGE.z],
    [BACK_STAGE.discCenter.x, DISC_TOP_Y, BACK_STAGE.z],
    [BACK_STAGE.discCenter.x + discShift(1, 0), DISC_TOP_Y, BACK_STAGE.z],
    [FLAT_STAGE.syeneX + SIGN_LEFT_DX, SIGN_TOP_Y, BACK_STAGE.z],
  ];
}

/** Points that must be visible with the third city: everything on wide windows, the block and Alexandria on narrow ones. */
export function thirdPoints({ width }: ScreenSize): readonly Point[] {
  const right = width < NARROW_PX ? -2.2 : RIGHT_X;
  const top = width < NARROW_PX ? 4 : TOP_Y;
  const shift = flatShift(1);
  return [
    [-14.3, top, 0],
    [right, top, 0],
    [-14.3, BOTTOM_Y, 2],
    [right, BOTTOM_Y, 2],
    [FLAT_STAGE.syeneX + shift, FLAT_SUN_TOP_Y, BACK_STAGE.z],
    [BACK_STAGE.discCenter.x + discShift(0, 1), DISC_TOP_Y, BACK_STAGE.z],
    [FLAT_STAGE.syeneX + shift + SIGN_LEFT_DX, SIGN_TOP_Y, BACK_STAGE.z],
  ];
}

/** Height of the tools with their tags, measured in the page (narrow < 700 px, wide, low <= 500 px tall). */
export const TOOLS_PX: ToolSizes = { narrow: 256, wide: 120, low: 74 };

/** How far the visitor may turn and move the view. */
export const YAW_RANGE = { min: -0.9, max: 0.9 } as const;
export const AIM_BOX = { min: { x: -13, y: -3.5, z: -2.5 }, max: { x: 7, y: 6.5, z: 2.5 } } as const;
/** Lowest camera height: above the table. */
const LOWEST_Y = TABLE_Y + 0.4;

/** Point looked at and distance of a view. */
export interface HomeView {
  x: number;
  y: number;
  z: number;
  distance: number;
}

/**
 * Computes the start view for the free screen area.
 * `third` (0..1) glides between the two-city view and the higher, further-left third-city view.
 * `distanceStadia` keeps Alexandria and its stone floor inside the free area as the city moves.
 */
export function homeView(
  size: ScreenSize,
  insets: Insets,
  third: number,
  distanceStadia: number = DISTANCE_RANGE.start,
): HomeView {
  const two = fitView(keepInView(distanceStadia), HOME.yaw, HOME.pitch, size, insets);
  const all = third > 0 ? fitView(thirdPoints(size), THIRD_HOME.yaw, THIRD_HOME.pitch, size, insets) : two;
  const mix = (a: number, b: number) => a + (b - a) * third;
  return {
    x: mix(two.target.x, all.target.x),
    y: mix(two.target.y, all.target.y),
    z: mix(two.target.z, all.target.z),
    distance: mix(two.distance, all.distance),
  };
}

/** Largest polar angle that keeps the camera above the table when it looks at height `targetY` from `distance`. */
export function maxPolar(targetY: number, distance: number): number {
  return Math.acos(Math.min(1, Math.max(-1, (LOWEST_Y - targetY) / distance)));
}
