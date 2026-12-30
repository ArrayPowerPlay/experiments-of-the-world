/**
 * Camera framing geometry for the Young double-slit diorama (no Three.js imports):
 * start viewing angle, bounding points kept inside the free viewport area, safe orbit
 * limits above the wooden table, and automatic start-view fitting across desktop and mobile.
 */
import { fitView, type Insets, type Point, type ScreenSize, type ToolSizes } from '../../../../scene/camera/framing';
import { BENCH, OPTIC_Y, SCREEN, SCREEN_X, SLIT_X, SOURCE_X, TABLE_Y } from '../../layout';

/**
 * Start view looks from the front (+z) and slightly left-above (-x, +y) so the visitor sees:
 * the brass lamp on the left, both slits and sliding shutters, the 3D circular interference
 * ripples across the dark slate bed, AND the bright/dark stripes on the -x parchment screen face.
 */
export const HOME = { yaw: -0.46, pitch: 0.42 } as const;

/** Key corners of the optical bench, lantern, slit plate, and viewing screen kept cleanly in frame. */
export const KEEP_IN_VIEW: readonly Point[] = [
  [BENCH.xMin - 0.3, TABLE_Y, BENCH.zMin],
  [BENCH.xMin - 0.3, TABLE_Y, BENCH.zMax],
  [BENCH.xMax + 0.3, TABLE_Y, BENCH.zMin],
  [BENCH.xMax + 0.3, TABLE_Y, BENCH.zMax],
  [SOURCE_X - 0.9, OPTIC_Y + 0.9, 0],
  [SLIT_X, 3.05, -1.85],
  [SLIT_X, 3.05, 1.85],
  [SCREEN_X + 0.25, SCREEN.topY + 0.2, -SCREEN.halfWidth],
  [SCREEN_X + 0.25, SCREEN.topY + 0.2, SCREEN.halfWidth],
  [SCREEN_X, SCREEN.bottomY, -SCREEN.halfWidth],
  [SCREEN_X, SCREEN.bottomY, SCREEN.halfWidth],
];

/** Height of the bottom tool bar in CSS pixels (narrow < 700, wide, low <= 500 px tall). */
export const TOOLS_PX: ToolSizes = { narrow: 196, wide: 108, low: 76 };

/** Orbit limits keeping the camera comfortably above the table with wide yaw to inspect the screen straight-on. */
export const YAW_RANGE = { min: -Math.PI * 0.72, max: Math.PI * 0.72 } as const;
export const MIN_POLAR = 0.22;
export const AIM_BOX = {
  min: { x: -4.2, y: 0.2, z: -2.0 },
  max: { x: 4.2, y: 3.2, z: 2.0 },
} as const;

/** Lowest camera height: stays safely above the wooden table top. */
const LOWEST_Y = TABLE_Y + 0.55;

/** Camera target and distance returned by `homeView`. */
export interface HomeView {
  x: number;
  y: number;
  z: number;
  distance: number;
}

/** Computes the closest start view that keeps the entire optical bench inside the free viewport area. */
export function homeView(size: ScreenSize, insets: Insets): HomeView {
  const fit = fitView(KEEP_IN_VIEW, HOME.yaw, HOME.pitch, size, insets);
  return {
    x: fit.target.x,
    y: fit.target.y,
    z: fit.target.z,
    distance: fit.distance,
  };
}

/** Largest polar angle that keeps the camera above the table top for a given target height and distance. */
export function maxPolar(targetY: number, distance: number): number {
  return Math.acos(Math.min(1, Math.max(-1, (LOWEST_Y - targetY) / distance)));
}
