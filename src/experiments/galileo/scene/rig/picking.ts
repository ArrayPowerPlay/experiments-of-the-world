/**
 * Finds what lies under the pointer, in screen pixels. Working on the screen instead of on the 3D shapes gives every
 * thing a hit area that is comfortable for a finger, however small it is drawn.
 */
import { Vector3, type Camera } from 'three';
import { BEAM_END_X, LANE_X, MAST, metresToUnits, TOWER } from '../../layout';
import { objectOf } from '../../physics';
import { labStore } from '../../state/labStore';
import type { Lane } from '../../types';
import { LANES, rigView, ropeTopY, type RigTarget } from './rigCore';
import type { ScreenPoint } from './swipe';

/** Smallest radius of a hit area: 44 px across. */
const TOUCH_RADIUS_PX = 22;
/** Radius of the feather's hit area, scene units: a little more than half its length. */
const FEATHER_REACH = 0.72;
/** The beam's hit area reaches this far up and down from its middle; less downwards, to leave the ropes free for the blade. */
const BEAM_UP_PX = 30;
const BEAM_DOWN_PX = 14;
/** The blade zone reaches this far beyond the ropes: scene units, but at least so many pixels. */
const BLADE_MARGIN = { units: 1.5, minPx: 64 };

/** Camera and canvas size, everything needed to go between scene and screen. */
export interface Viewport {
  camera: Camera;
  width: number;
  height: number;
}

/** What a press at some place starts. */
export type Pick = { kind: 'object'; lane: Lane } | { kind: 'beam' } | { kind: 'blade' } | null;

const point = new Vector3();
const direction = new Vector3();

/** Screen position (CSS pixels from the top left of the canvas) of a scene point. */
export function toScreen(view: Viewport, x: number, y: number, z: number): ScreenPoint {
  point.set(x, y, z).project(view.camera);
  return { x: ((point.x + 1) / 2) * view.width, y: ((1 - point.y) / 2) * view.height };
}

/** Pixels per scene unit at a scene point. */
function pixelsPerUnit(view: Viewport, x: number, y: number, z: number): number {
  const middle = toScreen(view, x, y, z);
  // Measure along the camera's own "up", which is never foreshortened.
  const up = direction.setFromMatrixColumn(view.camera.matrixWorld, 1);
  const other = toScreen(view, x + up.x, y + up.y, z + up.z);
  return Math.hypot(other.x - middle.x, other.y - middle.y);
}

/** Point of the plane z = 0 under a screen place, or null when the camera looks along that plane. */
export function toDropPlane(view: Viewport, at: ScreenPoint): { x: number; y: number } | null {
  const origin = view.camera.position;
  point.set((at.x / view.width) * 2 - 1, 1 - (at.y / view.height) * 2, 0.5).unproject(view.camera);
  direction.copy(point).sub(origin).normalize();
  if (Math.abs(direction.z) < 0.12) return null;
  const distance = -origin.z / direction.z;
  return distance > 0 ? { x: origin.x + direction.x * distance, y: origin.y + direction.y * distance } : null;
}

/** True when the tower stands between the camera and a scene point, so that the visitor cannot see it. */
function isBehindTower(view: Viewport, x: number, y: number, z: number): boolean {
  const eye = view.camera.position;
  for (let i = 1; i < 40; i++) {
    const t = i / 40;
    const py = eye.y + (y - eye.y) * t;
    if (py > TOWER.height || py < 0) continue;
    const axisX = TOWER.x + Math.tan(TOWER.leanRad) * py;
    if (Math.hypot(eye.x + (x - eye.x) * t - axisX, eye.z + (z - eye.z) * t - TOWER.z) < TOWER.radius * 0.85) return true;
  }
  return false;
}

/** Ends of the rope of a lane on the screen, or null when it no longer holds anything or cannot be seen. */
export function ropeOnScreen(view: Viewport, lane: Lane): { top: ScreenPoint; bottom: ScreenPoint } | null {
  const { bodies, rigHeightM } = labStore.getState();
  if (bodies[lane].mode !== 'hanging') return null;
  const x = LANE_X[lane];
  const topY = ropeTopY(lane);
  if (isBehindTower(view, x, topY, 0)) return null;
  const bottomY = metresToUnits(rigHeightM) + 2 * objectOf(bodies[lane]).displayRadius;
  return { top: toScreen(view, x, topY, 0), bottom: toScreen(view, x, bottomY, 0) };
}

/** Middle of an object on the screen and the radius of its hit area; null when hidden behind the tower. */
export function objectOnScreen(view: Viewport, lane: Lane): (ScreenPoint & { radius: number }) | null {
  const body = rigView.bodies[lane];
  if (isBehindTower(view, body.x, body.y, body.z)) return null;
  const labBody = labStore.getState().bodies[lane];
  const { objectId } = labBody;
  const { displayRadius } = objectOf(labBody);
  const unit = pixelsPerUnit(view, body.x, body.y, body.z);
  if (objectId === 'feather') {
    // Long and thin, and it lies at the bottom of its model: a wide circle around the feather itself.
    const x = body.x + Math.sin(body.roll) * displayRadius * 0.85;
    const y = body.y - Math.cos(body.roll) * displayRadius * 0.85;
    return { ...toScreen(view, x, y, body.z), radius: Math.max(TOUCH_RADIUS_PX, FEATHER_REACH * labBody.tuning.size * unit) };
  }
  return { ...toScreen(view, body.x, body.y, body.z), radius: Math.max(TOUCH_RADIUS_PX, displayRadius * 1.15 * unit) };
}

/** True when the place is on the beam or its carriage. */
function isOnBeam(view: Viewport, at: ScreenPoint): boolean {
  const { beamY } = rigView;
  if (isBehindTower(view, MAST.x, beamY, 0) && isBehindTower(view, BEAM_END_X, beamY, 0)) return false;
  const unit = pixelsPerUnit(view, MAST.x, beamY, 0);
  const a = toScreen(view, MAST.x - 0.2, beamY, 0);
  const b = toScreen(view, BEAM_END_X, beamY, 0);
  const lengthSquared = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1;
  const t = Math.min(1, Math.max(0, ((at.x - a.x) * (b.x - a.x) + (at.y - a.y) * (b.y - a.y)) / lengthSquared));
  const dx = at.x - (a.x + t * (b.x - a.x));
  const dy = at.y - (a.y + t * (b.y - a.y));
  if (Math.abs(dx) > 18) return false;
  if (dy <= 0 ? -dy <= Math.max(BEAM_UP_PX, 0.2 * unit) : dy <= Math.max(BEAM_DOWN_PX, 0.14 * unit)) return true;
  // The carriage at the mast is taller than the beam; no extra room below it, so that a swipe may start beside the rope.
  return Math.abs(at.x - a.x) < Math.max(TOUCH_RADIUS_PX, 0.42 * unit) && Math.abs(dy) < 0.36 * unit;
}

/** True inside the band around the ropes that still hold something: here a drag is a blade, elsewhere it turns the camera. */
function isInBladeZone(view: Viewport, at: ScreenPoint): boolean {
  let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const lane of LANES) {
    const rope = ropeOnScreen(view, lane);
    if (!rope) continue;
    left = Math.min(left, rope.top.x, rope.bottom.x);
    right = Math.max(right, rope.top.x, rope.bottom.x);
    top = Math.min(top, rope.top.y, rope.bottom.y);
    bottom = Math.max(bottom, rope.top.y, rope.bottom.y);
  }
  if (left > right) return false;
  const margin = Math.max(BLADE_MARGIN.minPx, BLADE_MARGIN.units * pixelsPerUnit(view, LANE_X[0], rigView.beamY, 0));
  return at.x > left - margin && at.x < right + margin && at.y > top - margin * 0.7 && at.y < bottom + margin * 0.9;
}

/** Decides what a press at `at` handles. Null = nothing of the rig: the press belongs to the camera. */
export function pick(view: Viewport, at: ScreenPoint): Pick {
  let best: { lane: Lane; share: number } | null = null;
  for (const lane of LANES) {
    const object = objectOnScreen(view, lane);
    if (!object) continue;
    const share = Math.hypot(at.x - object.x, at.y - object.y) / object.radius;
    if (share <= 1 && (!best || share < best.share)) best = { lane, share };
  }
  if (best) return { kind: 'object', lane: best.lane };
  if (isOnBeam(view, at)) return { kind: 'beam' };
  return isInBladeZone(view, at) ? { kind: 'blade' } : null;
}

/** The rig target that lights up while the pointer rests at `at`. */
export function hoverTarget(view: Viewport, at: ScreenPoint): RigTarget | null {
  const found = pick(view, at);
  if (found?.kind === 'object') return found.lane === 0 ? 'object0' : 'object1';
  return found?.kind === 'beam' ? 'beam' : null;
}
