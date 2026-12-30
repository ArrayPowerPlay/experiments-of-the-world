/**
 * Camera framing geometry for the Rutherford gold-foil diorama (zero Three.js imports):
 * start viewing angle, bounding points kept inside the free viewport area, safe orbit
 * limits above the wooden table, and automatic start-view fitting across desktop and mobile.
 */
import { fitView, type Insets, type Point, type ScreenSize, type ToolSizes } from '../../../../scene/camera/framing';
import { AXIS_Y, PLATE, SCREEN_HEIGHT, SCREEN_RADIUS, SOURCE_POS, TABLE_Y } from '../../layout';

/**
 * Start view looks from the front (+z), slightly elevated and slightly left so the visitor sees:
 * the lead alpha source box on the left, the collimator slit, gleaming gold foil in the centre,
 * the curved ZnS phosphor detector ring with degree markings, and the brass eyepiece arm.
 */
export const HOME = { yaw: -0.22, pitch: 0.48 } as const;

/** Key corners of the circular slate base plate, source, and detector ring kept cleanly in frame. */
export const KEEP_IN_VIEW: readonly Point[] = [
  [-PLATE.radius, TABLE_Y, -PLATE.radius * 0.72],
  [PLATE.radius, TABLE_Y, -PLATE.radius * 0.72],
  [-PLATE.radius, TABLE_Y, PLATE.radius * 0.72],
  [PLATE.radius, TABLE_Y, PLATE.radius * 0.72],
  [0, TABLE_Y, PLATE.radius],
  [0, TABLE_Y, -PLATE.radius],
  [SOURCE_POS[0] - 0.5, AXIS_Y + 0.55, 0],
  [0, AXIS_Y + SCREEN_HEIGHT / 2 + 0.25, -SCREEN_RADIUS],
  [0, AXIS_Y + SCREEN_HEIGHT / 2 + 0.25, SCREEN_RADIUS],
  [SCREEN_RADIUS, AXIS_Y + SCREEN_HEIGHT / 2 + 0.25, 0],
];

/** Height of the bottom tool bar in CSS pixels (narrow < 700, wide, low <= 500 px tall). */
export const TOOLS_PX: ToolSizes = { narrow: 204, wide: 112, low: 78 };

/** Wide orbit limits letting visitors inspect forward and backscattered sides of the ring screen. */
export const YAW_RANGE = { min: -Math.PI, max: Math.PI } as const;
export const MIN_POLAR = 0.22;
export const AIM_BOX = {
  min: { x: -4.2, y: 0.2, z: -3.2 },
  max: { x: 4.2, y: 2.8, z: 3.2 },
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

/** Computes the closest start view that keeps the entire apparatus inside the free viewport area. */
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
