/**
 * Finds what lies under the pointer, in screen pixels: the sun ball first, then Alexandria's stone floor. Working on the screen
 * gives both a hit area that is comfortable for a finger, however small they are drawn.
 */
import { FLOOR, SUN, placeOnEarth, sunPlace } from '../../layout';
import { pixelsPerUnit, toScreen, type ScreenPoint, type Viewport } from '../screen';
import { view, type HandTarget } from './hands';

/** Smallest radius of the sun's hit area: 50 px across. */
const SUN_RADIUS_PX = 25;
/** The hit area reaches a little beyond the ball. */
const SUN_REACH = 1.2;
/** Smallest half height of the floor's hit area: 44 px. */
const FLOOR_REACH_PX = 22;

/** Middle of the sun ball on the canvas and the radius of its hit area. */
export function sunOnScreen(viewport: Viewport): ScreenPoint & { radius: number } {
  const at = sunPlace(view.sunAngleDeg);
  return { ...toScreen(viewport, at), radius: Math.max(SUN_RADIUS_PX, SUN.radius * SUN_REACH * pixelsPerUnit(viewport, at)) };
}

/** A point of Alexandria's floor, measured from the foot of its stick towards the north, on the canvas. */
function onFloor(viewport: Viewport, north: number): ScreenPoint {
  const { x, y, tiltRad } = placeOnEarth(view.distanceStadia);
  return toScreen(viewport, [x - Math.cos(tiltRad) * north, y - Math.sin(tiltRad) * north, 0]);
}

/** The middle of Alexandria's floor on the canvas. */
export function cityHandle(viewport: Viewport): ScreenPoint {
  return onFloor(viewport, (FLOOR.north - FLOOR.south) / 2);
}

/** True when the place is on or close to the line along Alexandria's floor. */
function isOnFloor(viewport: Viewport, at: ScreenPoint): boolean {
  const a = onFloor(viewport, FLOOR.north);
  const b = onFloor(viewport, -FLOOR.south);
  const lengthSquared = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1;
  const t = Math.min(1, Math.max(0, ((at.x - a.x) * (b.x - a.x) + (at.y - a.y) * (b.y - a.y)) / lengthSquared));
  const away = Math.hypot(at.x - (a.x + t * (b.x - a.x)), at.y - (a.y + t * (b.y - a.y)));
  return away <= Math.max(FLOOR_REACH_PX, FLOOR.thickness * pixelsPerUnit(viewport, [placeOnEarth(view.distanceStadia).x, 0, 0]));
}

/** What a press at `at` takes in the hand. Null = nothing: the press belongs to the camera. */
export function pick(viewport: Viewport, at: ScreenPoint): HandTarget | null {
  const sun = sunOnScreen(viewport);
  if (Math.hypot(at.x - sun.x, at.y - sun.y) <= sun.radius) return 'sun';
  return isOnFloor(viewport, at) ? 'city' : null;
}
