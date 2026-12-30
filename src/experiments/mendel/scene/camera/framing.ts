/**
 * Camera framing geometry for the Mendel and the Peas monastery garden diorama (no Three.js imports):
 * start viewing angle, bounding points kept inside the free viewport area, safe orbit limits
 * above the wooden table, and automatic start-view fitting across desktop and mobile.
 */
import { fitView, type Insets, type Point, type ScreenSize, type ToolSizes } from '../../../../scene/camera/framing';
import { BED, FLOWER_A_POS, FLOWER_B_POS, PARENT_A_POS, PARENT_B_POS, TABLE_Y, TRAY, TRAY_POS } from '../../layout';

/**
 * Start view looks from the front (+z) slightly elevated so both parent pea plants,
 * the suspended pea pod, and the walnut sorting tray read clearly inside the garden bed.
 */
export const HOME = { yaw: 0.14, pitch: 0.44 } as const;

/** Key corners of the raised bed, parent plants, flowers, and front sorting tray kept in frame. */
export const KEEP_IN_VIEW: readonly Point[] = [
  [BED.xMin, TABLE_Y, BED.zMin],
  [BED.xMax, TABLE_Y, BED.zMin],
  [BED.xMin, TABLE_Y, BED.zMax],
  [BED.xMax, TABLE_Y, BED.zMax],
  [PARENT_A_POS[0] - 0.8, 2.7, PARENT_A_POS[2]],
  [PARENT_B_POS[0] + 0.8, 2.7, PARENT_B_POS[2]],
  [FLOWER_A_POS[0], FLOWER_A_POS[1] + 0.3, FLOWER_A_POS[2]],
  [FLOWER_B_POS[0], FLOWER_B_POS[1] + 0.3, FLOWER_B_POS[2]],
  [TRAY_POS[0] - TRAY.width * 0.5, 0.35, TRAY_POS[2] + TRAY.depth * 0.5],
  [TRAY_POS[0] + TRAY.width * 0.5, 0.35, TRAY_POS[2] + TRAY.depth * 0.5],
];

/** Height of the bottom tool bar in CSS pixels (narrow < 700, wide, low <= 500 px tall). */
export const TOOLS_PX: ToolSizes = { narrow: 196, wide: 108, low: 76 };

/** Orbit limits keeping the camera comfortably above the table with wide yaw around the garden. */
export const YAW_RANGE = { min: -Math.PI * 0.65, max: Math.PI * 0.65 } as const;
export const MIN_POLAR = 0.22;
export const AIM_BOX = {
  min: { x: -4.4, y: 0.0, z: -2.4 },
  max: { x: 4.4, y: 2.8, z: 2.4 },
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

/** Computes the closest start view that keeps the entire garden diorama inside the free viewport area. */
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
