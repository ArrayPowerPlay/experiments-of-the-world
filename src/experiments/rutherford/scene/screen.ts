/**
 * Between scene and screen for the Rutherford gold-foil lesson: projects 3D lab coordinates
 * onto canvas CSS pixels for test handles and touch-friendly picking.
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

/** Projects a 3D world point into canvas CSS pixels. */
export function toScreen(view: Viewport, [x, y, z]: readonly [number, number, number]): ScreenPoint {
  point.set(x, y, z).project(view.camera);
  return {
    x: ((point.x + 1) / 2) * view.width,
    y: ((1 - point.y) / 2) * view.height,
  };
}
