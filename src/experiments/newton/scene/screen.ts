/**
 * Between scene and screen for the Newton lesson: projects world points onto the canvas and
 * intersects canvas pointer rays with the light plane z = 0.
 */
import { Vector3, type Camera } from 'three';

/** A place on the canvas, CSS pixels from its top left corner. */
export interface ScreenPoint {
  x: number;
  y: number;
}

/** Camera and canvas size: everything needed to go between scene and screen. */
export interface Viewport {
  camera: Camera;
  width: number;
  height: number;
}

/** A line of sight flatter than this against the plane z = 0 finds no reliable intersection. */
const MIN_SLOPE = 0.12;

const point = new Vector3();
const direction = new Vector3();

/** Projects a scene point into canvas CSS pixels. */
export function toScreen(view: Viewport, [x, y, z]: readonly [number, number, number]): ScreenPoint {
  point.set(x, y, z).project(view.camera);
  return { x: ((point.x + 1) / 2) * view.width, y: ((1 - point.y) / 2) * view.height };
}

/** Pixels per scene unit at a scene point along the camera's unforeshortened up axis. */
export function pixelsPerUnit(view: Viewport, at: readonly [number, number, number]): number {
  const middle = toScreen(view, at);
  const up = direction.setFromMatrixColumn(view.camera.matrixWorld, 1);
  const other = toScreen(view, [at[0] + up.x, at[1] + up.y, at[2] + up.z]);
  return Math.hypot(other.x - middle.x, other.y - middle.y);
}

/** Intersects a canvas pixel ray with the plane z = 0; returns null when nearly parallel to it. */
export function toLightPlane(view: Viewport, at: ScreenPoint): { x: number; y: number } | null {
  const origin = view.camera.position;
  point.set((at.x / view.width) * 2 - 1, 1 - (at.y / view.height) * 2, 0.5).unproject(view.camera);
  direction.copy(point).sub(origin).normalize();
  if (Math.abs(direction.z) < MIN_SLOPE) return null;
  const distance = -origin.z / direction.z;
  return distance > 0 ? { x: origin.x + direction.x * distance, y: origin.y + direction.y * distance } : null;
}
