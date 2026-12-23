/**
 * Camera geometry without any Three.js: the lens, the start view, and the places the camera may not go.
 * Angles: `yaw` 0 looks from +z, positive towards +x; `pitch` is the height of the camera above the horizontal;
 * `polar` is measured from straight up (0) down to the horizon (PI / 2). Lengths are scene units.
 */
import { TOWER } from '../../layout';

/** Vertical field of view. A long lens flattens the view a little and gives the feeling of a miniature. */
export const FOV_DEG = 32;
const HALF_FOV_TAN = Math.tan((FOV_DEG * Math.PI) / 360);

/** Direction of the start view. */
export const HOME = { yaw: 0.2, pitch: 0.13 } as const;

/** Points that must be visible in the start view: tower, rig and the drop zone with some paving around it. */
export const KEEP_IN_VIEW: readonly (readonly [number, number, number])[] = [
  [-3.5, 14.7, 0],
  [0.5, 14.7, 0],
  [-4.6, 0, 1],
  [-3.4, 0, 2.6],
  [4.4, 0, 1.8],
  [4.4, 11, 0],
];

/** Lowest camera height: above the paving, never under the table. */
const FLOOR_Y = 0.5;
/** Room between the camera and the tower wall (covers the lean too), and width of the soft edge of that room. */
const TOWER_MARGIN = 0.75;
const TOWER_SOFT_EDGE = 2.8;

export interface ScreenSize {
  width: number;
  height: number;
}

/** Screen edges covered by controls, pixels. */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Limits a number to a range. */
function clamp(x: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, x));
}

/** Below this width the controls stack in two rows (the same limit as in hud/Hud.module.css). */
const NARROW_PX = 700;

/**
 * The room to leave free for the title and hint above and the controls below, measured in the real page:
 * at 1440 x 900 the hint ends at y = 45 and the controls start 127 px from the bottom; at 390 x 844 it is 117 and 233.
 */
export function insetsFor(size: ScreenSize): Insets {
  return size.width < NARROW_PX
    ? { top: 124, right: 10, bottom: 243, left: 10 }
    : { top: 54, right: 24, bottom: 138, left: 24 };
}

/** Pixel shift for `camera.setViewOffset` that moves the picture centre to the middle of the free area. */
export function viewShift(insets: Insets): { x: number; y: number } {
  return { x: (insets.right - insets.left) / 2, y: (insets.bottom - insets.top) / 2 };
}

/** Half width and half height of the free area at distance 1 from the camera. */
function freeHalfSize(size: ScreenSize, insets: Insets): { x: number; y: number } {
  const perPixel = (2 * HALF_FOV_TAN) / size.height;
  return {
    x: (Math.max(40, size.width - insets.left - insets.right) * perPixel) / 2,
    y: (Math.max(40, size.height - insets.top - insets.bottom) * perPixel) / 2,
  };
}

/** Distance from which a flat area of the given size, facing the camera, just fills the free part of the screen. */
export function distanceFor(width: number, height: number, size: ScreenSize, insets: Insets): number {
  const half = freeHalfSize(size, insets);
  return Math.max(width / 2 / half.x, height / 2 / half.y);
}

/** Closest view in the given direction that keeps all points in the free area; the target lies above the drop zone. */
export function fitView(
  points: readonly (readonly [number, number, number])[],
  yaw: number,
  pitch: number,
  size: ScreenSize,
  insets: Insets,
): { target: { x: number; y: number; z: number }; distance: number } {
  const half = freeHalfSize(size, insets);
  const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
  // Camera axes: r = right, u = up, f = forward (into the picture).
  const r = [cy, 0, -sy] as const;
  const u = [-sp * sy, cp, -sp * cy] as const;
  const f = [-cp * sy, -sp, -cp * cy] as const;
  const along = (p: readonly [number, number, number], a: readonly [number, number, number]) => p[0] * a[0] + p[1] * a[1] + p[2] * a[2];
  let [right, left, top, bottom] = [-Infinity, -Infinity, -Infinity, -Infinity];
  for (const p of points) {
    const depth = along(p, f);
    right = Math.max(right, along(p, r) - depth * half.x);
    left = Math.max(left, -along(p, r) - depth * half.x);
    top = Math.max(top, along(p, u) - depth * half.y);
    bottom = Math.max(bottom, -along(p, u) - depth * half.y);
  }
  // Camera position in its own axes. Depth: the stricter of the two directions; sideways: centred between the planes.
  const x = (right - left) / 2;
  const y = (top - bottom) / 2;
  const z = Math.min(-(right + left) / (2 * half.x), -(top + bottom) / (2 * half.y));
  // Walk forward until level with the lanes, so that orbiting turns around the drop.
  const distance = -z;
  const depth = z + distance;
  return {
    target: {
      x: r[0] * x + u[0] * y + f[0] * depth,
      y: r[1] * x + u[1] * y + f[1] * depth,
      z: r[2] * x + u[2] * y + f[2] * depth,
    },
    distance,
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
