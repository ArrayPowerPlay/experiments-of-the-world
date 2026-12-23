/** Checks that the fitted shadow camera really sees every point of the scene, without a lot of waste. */
import { OrthographicCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { fitShadowFrustum } from './shadowFit';

describe('fitShadowFrustum', () => {
  it('holds the whole cylinder and touches it on every side', () => {
    const sun = [9, 12, 8] as const;
    const scene = { radius: 11, bottom: -0.9, top: 15 };
    const f = fitShadowFrustum(sun, scene, 0);
    const camera = new OrthographicCamera(f.left, f.right, f.top, f.bottom, f.near, f.far);
    camera.position.set(...sun);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    const min = new Vector3(Infinity, Infinity, Infinity);
    const max = min.clone().negate();
    for (const y of [scene.bottom, scene.top]) {
      for (let a = 0; a < 360; a++) {
        const angle = (a * Math.PI) / 180;
        const p = new Vector3(scene.radius * Math.cos(angle), y, scene.radius * Math.sin(angle)).project(camera);
        min.min(p);
        max.max(p);
      }
    }
    for (const axis of ['x', 'y', 'z'] as const) {
      expect(min[axis]).toBeCloseTo(-1, 2);
      expect(max[axis]).toBeCloseTo(1, 2);
    }
  });
});
