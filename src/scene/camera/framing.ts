/**
 * Camera geometry every experiment shares, without any Three.js: the lens, the part of the screen that nothing covers, and
 * the closest view that shows a list of points. Which points and which start angle belongs to the experiment.
 * Angles: `yaw` 0 looks from +z, positive towards +x; `pitch` is the height of the camera above the horizontal.
 * Lengths are scene units.
 */
import { STORY_SHEET_SHARE, STORY_STRIP_PX, STORY_WIDTH_PX, storyLayout } from '../../story/metrics';

/** Vertical field of view. A long lens flattens the view a little and gives the feeling of a miniature. */
export const FOV_DEG = 32;
const HALF_FOV_TAN = Math.tan((FOV_DEG * Math.PI) / 360);

/** A place in the scene. */
export type Point = readonly [number, number, number];

/** Size of the canvas, pixels. */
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

/** Below this width the controls stack in two rows (the same limit as in the CSS of the page and its tools). */
const NARROW_PX = 700;
/** Up to this height a wide window (a phone held sideways) gets one low row of tools (the same limit as in the CSS of the tools). */
const LOW_PX = 500;
/** Air above the tools. */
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

/** Height of an experiment's tools, measured in its page: below 700 px wide, wide, and wide but at most 500 px tall. */
export interface ToolSizes {
  narrow: number;
  wide: number;
  low: number;
}

/** The room to leave free for the header, the tools and the story, which is a panel at the right or a sheet from below. */
export function insetsFor(size: ScreenSize, storyOpen: boolean, toolSizes: ToolSizes): Insets {
  const kind = size.width < NARROW_PX ? 'narrow' : 'wide';
  const side = SIDE_PX[kind];
  const top = HEADER_PX[kind];
  const isLow = kind === 'wide' && size.height <= LOW_PX;
  const tools = toolSizes[isLow ? 'low' : kind] + AIR_PX;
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
export function freeHalfSize(size: ScreenSize, insets: Insets): { x: number; y: number } {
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

/** Closest view in the given direction that keeps all points in the free area; the target lies at the depth of the origin. */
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
  // Walk forward until level with the origin, so that orbiting turns around the middle of the scene.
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
