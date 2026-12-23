/** Works out the tightest shadow camera for a round scene, so that no shadow-map pixel is wasted. */
import { Vector3 } from 'three';

/** Limits of an orthographic shadow camera that looks from `position` at `target`. */
export interface ShadowFrustum {
  left: number;
  right: number;
  top: number;
  bottom: number;
  near: number;
  far: number;
}

/** An upright cylinder around the y axis that holds everything that casts or receives a shadow. */
export interface SceneCylinder {
  radius: number;
  bottom: number;
  top: number;
}

/**
 * Fits an orthographic frustum around a cylinder, seen from the sun towards the origin (camera up = +y, as three.js does it).
 * `margin` is added on every side. The sun must stand outside the cylinder and not exactly overhead.
 */
export function fitShadowFrustum(
  sun: readonly [number, number, number], scene: SceneCylinder, margin = 0.3,
): ShadowFrustum {
  const back = new Vector3(...sun);
  const distance = back.length();
  back.normalize();
  const right = new Vector3(0, 1, 0).cross(back).normalize();
  const up = new Vector3().crossVectors(back, right);

  /** Lowest and highest value of (point · axis) over the cylinder. */
  const extent = (axis: Vector3): [number, number] => {
    const reach = scene.radius * Math.hypot(axis.x, axis.z);
    const heights = [axis.y * scene.bottom, axis.y * scene.top];
    return [Math.min(...heights) - reach, Math.max(...heights) + reach];
  };

  const [left, rightMost] = extent(right);
  const [bottom, top] = extent(up);
  const [farthest, nearest] = extent(back);
  return {
    left: left - margin,
    right: rightMost + margin,
    bottom: bottom - margin,
    top: top + margin,
    near: distance - nearest - margin,
    far: distance - farthest + margin,
  };
}
