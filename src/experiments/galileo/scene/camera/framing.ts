/**
 * Camera geometry without any Three.js: the lens, the start view, and the places the camera may not go.
 * Angles: `yaw` 0 looks from +z, positive towards +x; `pitch` is the height of the camera above the horizontal;
 * `polar` is measured from straight up (0) down to the horizon (PI / 2). Lengths are scene units.
 */
import { STORY_SHEET_SHARE, STORY_STRIP_PX, STORY_WIDTH_PX, storyLayout } from '../../../../story/metrics';
import { MAST, TOWER } from '../../layout';

/** Vertical field of view. A long lens flattens the view a little and gives the feeling of a miniature. */
export const FOV_DEG = 32;
const HALF_FOV_TAN = Math.tan((FOV_DEG * Math.PI) / 360);

/** Direction of the start view. */
export const HOME = { yaw: 0.2, pitch: 0.13 } as const;

type Point = readonly [number, number, number];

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
/** Height of the tools with their tags, and the air above them. Measured in the page: 232 narrow, 126 wide. */
const TOOLS_PX = { narrow: 233, wide: 127 } as const;
const AIR_PX = 10;
/** Lower end of the header, with the world switch in it. Measured in the page: 110 narrow, 58 wide. */
const HEADER_PX = { narrow: 114, wide: 62 } as const;
/** Free edge at the sides; the panel and the tab it folds into keep a distance from the window edge. */
const SIDE_PX = { narrow: 10, wide: 24 } as const;
const PANEL_GAP_PX = 32;
const TAB_PX = 60;
/** Space the folded tab takes at the top right corner, with air around it. Measured: 240 x 52, at 16 from the right, top 68. */
const TAB_CORNER_PX = { width: 268, bottom: 130 } as const;
/** Width of the widest start view as a share of its height: windows with less room than this beside the tab start below it. */
const WIDEST_VIEW = 0.95;

/** The room to leave free for the header, the tools and the story, which is a panel at the right or a sheet from below. */
export function insetsFor(size: ScreenSize, storyOpen: boolean): Insets {
  const kind = size.width < NARROW_PX ? 'narrow' : 'wide';
  const side = SIDE_PX[kind];
  const top = HEADER_PX[kind];
  const tools = TOOLS_PX[kind] + AIR_PX;
  if (storyLayout(size) === 'panel') {
    if (storyOpen) return { top, right: STORY_WIDTH_PX + PANEL_GAP_PX, bottom: tools, left: side };
    // The tab covers only a corner. The picture passes beside it on ordinary windows; on upright ones it begins below it.
    const middle = side + (size.width - side - TAB_PX) / 2;
    const reach = middle + ((size.height - top - tools) * WIDEST_VIEW) / 2;
    const besideTab = reach <= size.width - TAB_CORNER_PX.width;
    return { top: besideTab ? top : TAB_CORNER_PX.bottom, right: TAB_PX, bottom: tools, left: side };
  }
  // The open sheet covers the tools; folded, its strip lies below them.
  const bottom = storyOpen ? size.height * STORY_SHEET_SHARE + AIR_PX : STORY_STRIP_PX + tools;
  return { top, right: side, bottom, left: side };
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
  points: readonly Point[],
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
  const along = (p: Point, a: Point) => p[0] * a[0] + p[1] * a[1] + p[2] * a[2];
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
