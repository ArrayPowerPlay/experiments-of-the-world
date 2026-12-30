/**
 * Camera framing geometry for the Newton diorama, without Three.js: start direction,
 * points kept in view, orbit limits that never go behind the room walls, and start-view fitting.
 */
import { fitView, type Insets, type Point, type ScreenSize, type ToolSizes } from '../../../../scene/camera/framing';
import { BOARD, PRISM, ROOM, SECOND_X, TABLE_Y, WALL_X } from '../../layout';

/**
 * Start view looks from the front and a little to the left so the inner chalk-white face
 * of the right wall (WALL_X = 6) and the upright spectrum band are clearly seen, while the
 * cut-open left wall (z = 0.7) leaves the shutter hole and first prism unobstructed.
 */
export const HOME = { yaw: -0.34, pitch: 0.14 } as const;

/**
 * Shutter, full room top edge, both prism places, the board area, plinth front, and right wall.
 * Includes modest breathing room above yTop so the shutter hole and top edge stay clear of the header.
 */
export const KEEP_IN_VIEW: readonly Point[] = [
  [ROOM.xMin - 0.8, TABLE_Y - 0.15, 0],
  [ROOM.xMin - 0.8, ROOM.yTop + 0.95, 0],
  [ROOM.xMin, ROOM.yTop + 0.95, ROOM.zBack],
  [PRISM.x, PRISM.y, 0],
  [SECOND_X.alone, 4.2, 0],
  [BOARD.x, 4.6, 0],
  [SECOND_X.behindBoard, 5.2, 0],
  [WALL_X + 0.8, TABLE_Y - 0.15, -0.5],
  [WALL_X + 0.8, ROOM.yTop + 0.95, 0.2],
  [ROOM.xMin, ROOM.yFloor, ROOM.zFront * 0.6],
  [WALL_X, ROOM.yFloor, ROOM.zFront * 0.6],
];

/** Height of the bottom tool bar, in CSS pixels (narrow < 700, wide, low <= 500 px tall). */
export const TOOLS_PX: ToolSizes = { narrow: 204, wide: 108, low: 76 };

/** Orbit limits keeping the camera in front of the room, never behind the back, left, or right walls. */
export const YAW_RANGE = { min: -0.68, max: 0.62 } as const;
export const MIN_POLAR = 0.34;
export const AIM_BOX = {
  min: { x: -4.2, y: 1.2, z: -1.8 },
  max: { x: 4.5, y: 7.4, z: 1.8 },
} as const;

/** Lowest camera height: comfortably above the wooden table top. */
const LOWEST_Y = TABLE_Y + 0.6;

/** Camera target and distance for a start view. */
export interface HomeView {
  x: number;
  y: number;
  z: number;
  distance: number;
}

/** Computes the closest start view that keeps the whole Newton diorama inside the free screen area. */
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
