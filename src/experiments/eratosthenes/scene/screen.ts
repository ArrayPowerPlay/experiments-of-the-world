/**
 * Between scene and screen: where a scene point lies on the canvas, and which point of the plane of the sticks lies under a
 * finger. `screen` holds the camera of the last frame, for the labels over the canvas (written by ScreenBridge.tsx).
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

/** A line of sight flatter than this against the plane z = 0 finds no useful point on it. */
const MIN_SLOPE = 0.12;

const point = new Vector3();
const direction = new Vector3();

/** Canvas place of a scene point. */
export function toScreen(view: Viewport, [x, y, z]: readonly [number, number, number]): ScreenPoint {
  point.set(x, y, z).project(view.camera);
  return { x: ((point.x + 1) / 2) * view.width, y: ((1 - point.y) / 2) * view.height };
}

/** Pixels per scene unit at a scene point, measured along the camera's own "up", which is never foreshortened. */
export function pixelsPerUnit(view: Viewport, at: readonly [number, number, number]): number {
  const middle = toScreen(view, at);
  const up = direction.setFromMatrixColumn(view.camera.matrixWorld, 1);
  const other = toScreen(view, [at[0] + up.x, at[1] + up.y, at[2] + up.z]);
  return Math.hypot(other.x - middle.x, other.y - middle.y);
}

/** Point of the plane z = 0, in which sun and sticks stand, under a canvas place; null when the camera looks along it. */
export function toStickPlane(view: Viewport, at: ScreenPoint): { x: number; y: number } | null {
  const origin = view.camera.position;
  point.set((at.x / view.width) * 2 - 1, 1 - (at.y / view.height) * 2, 0.5).unproject(view.camera);
  direction.copy(point).sub(origin).normalize();
  if (Math.abs(direction.z) < MIN_SLOPE) return null;
  const distance = -origin.z / direction.z;
  return distance > 0 ? { x: origin.x + direction.x * distance, y: origin.y + direction.y * distance } : null;
}

const listeners = new Set<(view: Viewport) => void>();

/** Tells labels over the canvas about every frame, after the camera has moved. */
export const screenFrames = {
  /** Calls `listener` in every frame; returns the function that stops it. The viewport is reused: do not keep it. */
  subscribe: (listener: (view: Viewport) => void): (() => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** Passes one frame on. Only ScreenBridge calls it. */
  tell: (view: Viewport): void => listeners.forEach((listener) => listener(view)),
};
