/**
 * Between scene and screen for the Mendel and the Peas lesson: projects 3D garden coordinates
 * onto canvas CSS pixels and computes local screen pixel density for touch-friendly picking.
 */
import { Vector3, type Camera } from 'three';

/** A place on the canvas, CSS pixels from its top-left corner. */
export interface ScreenPoint {
  x: number;
  y: number;
}

/** Camera and canvas dimensions needed to project between world space and CSS pixels. */
export interface Viewport {
  camera: Camera;
  width: number;
  height: number;
}

const point = new Vector3();
const upAxis = new Vector3();

/** Projects a 3D world point into canvas CSS pixels. */
export function toScreen(view: Viewport, [x, y, z]: readonly [number, number, number]): ScreenPoint {
  point.set(x, y, z).project(view.camera);
  return {
    x: ((point.x + 1) / 2) * view.width,
    y: ((1 - point.y) / 2) * view.height,
  };
}

/** Returns pixels per scene unit at `at` along the camera's unforeshortened up axis. */
export function pixelsPerUnit(view: Viewport, at: readonly [number, number, number]): number {
  const middle = toScreen(view, at);
  upAxis.setFromMatrixColumn(view.camera.matrixWorld, 1);
  const other = toScreen(view, [at[0] + upAxis.x, at[1] + upAxis.y, at[2] + upAxis.z]);
  return Math.hypot(other.x - middle.x, other.y - middle.y);
}
