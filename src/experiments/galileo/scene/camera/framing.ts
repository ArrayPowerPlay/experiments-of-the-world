/**
 * What the camera of the Galileo scene shows, without any Three.js: the start view, and the places the camera may not go.
 * The lens and the fitting itself are shared: src/scene/camera/framing.ts.
 * Angles: `yaw` 0 looks from +z, positive towards +x; `pitch` is the height of the camera above the horizontal;
 * `polar` is measured from straight up (0) down to the horizon (PI / 2). Lengths are scene units.
 */
import { fitView, freeHalfSize, type Insets, type Point, type ScreenSize, type ToolSizes } from '../../../../scene/camera/framing';
import { MAST, TOWER } from '../../layout';

/** Direction of the start view. */
export const HOME = { yaw: 0.2, pitch: 0.13 } as const;

/** Points that must be visible in the start view: tower, rig and the drop zone with some paving around it. */
export const KEEP_IN_VIEW: readonly Point[] = [
  [-3.5, 14.7, 0],
  [0.5, 14.7, 0],
  [-4.6, 0, 1],
  [-3.4, 0, 2.6],
  [4.4, 0, 1.8],
  [4.4, 11, 0],
];

/**
 * Points that must be visible while the imagined world hangs to the right of the rig: the whole scroll with its frame,
 * and the paving in front of both landing spots. The tower is added by `homeView` as far as it fits.
 */
export const IMAGINED_IN_VIEW: readonly Point[] = [
  [0.6, 13.9, 0],
  [6.6, 13.9, 0],
  [0.6, 0, 1.8],
  [6.6, 0, 1.8],
];
/** Left edge of the picture in that view: the whole tower where the screen is wide enough, at least the mast. */
const TOWER_LEFT_X = -4.6;
const MAST_LEFT_X = MAST.x - 0.3;
/** Height of the tower's top with a little air. */
const TOWER_TOP_Y = 14.7;

/** The visitor may move the point looked at inside this box; it reaches the far edge of the imagined world's scroll. */
export const AIM_BOX = { min: { x: -3, y: 0.5, z: -2.5 }, max: { x: 6.3, y: 13.5, z: 2.5 } } as const;

/** Lowest camera height: above the paving, never under the table. */
const FLOOR_Y = 0.5;
/** Room between the camera and the tower wall (covers the lean too), and width of the soft edge of that room. */
const TOWER_MARGIN = 0.75;
const TOWER_SOFT_EDGE = 2.8;

/** Height of the tools with their tags. Measured in the page: 232 narrow, 126 wide, 83 low. */
export const TOOLS_PX: ToolSizes = { narrow: 233, wide: 127, low: 84 };

/** Limits a number to a range. */
function clamp(x: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, x));
}

/** Point looked at and distance of a view. */
export interface HomeView {
  x: number;
  y: number;
  z: number;
  distance: number;
}

/** The points to show beside the imagined world; a narrow free area cuts the tower at the left instead of shrinking all. */
export function imaginedPoints(size: ScreenSize, insets: Insets): readonly Point[] {
  const half = freeHalfSize(size, insets);
  const right = Math.max(...IMAGINED_IN_VIEW.map((p) => p[0]));
  const left = clamp(right - (TOWER_TOP_Y * half.x) / half.y, TOWER_LEFT_X, MAST_LEFT_X);
  return [...IMAGINED_IN_VIEW, [left, 0, 1], [Math.max(left, -3.5), TOWER_TOP_Y, 0]];
}

/**
 * The start view for the free area. `imagined` (0..1) glides from the real scene alone to the scene with the scroll;
 * every step between is a mix of the two views, so nothing jumps when the visitor changes their mind half way.
 */
export function homeView(size: ScreenSize, insets: Insets, imagined: number): HomeView {
  const real = fitView(KEEP_IN_VIEW, HOME.yaw, HOME.pitch, size, insets);
  const both = imagined > 0 ? fitView(imaginedPoints(size, insets), HOME.yaw, HOME.pitch, size, insets) : real;
  const mix = (a: number, b: number) => a + (b - a) * imagined;
  return {
    x: mix(real.target.x, both.target.x),
    y: mix(real.target.y, both.target.y),
    z: mix(real.target.z, both.target.z),
    distance: mix(real.distance, both.distance),
  };
}

/** Largest polar angle that keeps the camera above the paving when it looks at height `targetY` from `distance`. */
export function maxPolar(targetY: number, distance: number): number {
  return Math.min(1.9, Math.acos(clamp((FLOOR_Y - targetY) / distance, -1, 1)));
}

/**
 * Smallest allowed distance from a target in a given direction: `minimum`, or more where the tower is in the way.
 * It grows gradually while the camera swings towards the tower, so orbiting past it glides instead of jumping.
 */
export function clearDistance(targetX: number, targetY: number, targetZ: number, yaw: number, polar: number, minimum: number): number {
  const flat = Math.max(0.2, Math.sin(polar));
  const axisX = TOWER.x + Math.tan(TOWER.leanRad) * (targetY + 4 * Math.cos(polar)) - targetX;
  const axisZ = TOWER.z - targetZ;
  const ahead = axisX * Math.sin(yaw) + axisZ * Math.cos(yaw);
  const beside = Math.abs(axisX * Math.cos(yaw) - axisZ * Math.sin(yaw));
  const radius = TOWER.radius + TOWER_MARGIN;
  const t = clamp((beside - radius) / TOWER_SOFT_EDGE, 0, 1);
  const inTheWay = 1 - t * t * (3 - 2 * t);
  return Math.max(minimum, ((ahead + radius) * inTheWay) / flat);
}
