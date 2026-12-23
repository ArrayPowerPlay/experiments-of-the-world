/** Tests of the framing: chosen points stay in the free part of the screen, and the camera stays in legal places. */
import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { HEIGHT_MAX_M, LANE_X, TOWER, metresToUnits } from '../../layout';
import { FOV_DEG, HOME, KEEP_IN_VIEW, clearDistance, fitView, insetsFor, maxPolar, viewShift, type ScreenSize } from './framing';

const DESKTOP: ScreenSize = { width: 1440, height: 900 };
const PHONE: ScreenSize = { width: 390, height: 844 };

/** Pixel position of a scene point, using a real three.js camera set up the way CameraRig does it. */
function project(point: readonly [number, number, number], size: ScreenSize): { x: number; y: number } {
  const insets = insetsFor(size);
  const pose = fitView(KEEP_IN_VIEW, HOME.yaw, HOME.pitch, size, insets);
  const camera = new PerspectiveCamera(FOV_DEG, size.width / size.height, 0.1, 200);
  const shift = viewShift(insets);
  camera.setViewOffset(size.width, size.height, shift.x, shift.y, size.width, size.height);
  const flat = Math.cos(HOME.pitch) * pose.distance;
  camera.position.set(
    pose.target.x + Math.sin(HOME.yaw) * flat,
    pose.target.y + Math.sin(HOME.pitch) * pose.distance,
    pose.target.z + Math.cos(HOME.yaw) * flat,
  );
  camera.lookAt(pose.target.x, pose.target.y, pose.target.z);
  camera.updateMatrixWorld();
  const p = new Vector3(...point).project(camera);
  return { x: ((p.x + 1) / 2) * size.width, y: ((1 - p.y) / 2) * size.height };
}

describe.each([
  ['desktop', DESKTOP],
  ['phone', PHONE],
])('start frame on %s', (_, size) => {
  it('keeps every chosen point in the free area above the controls', () => {
    const insets = insetsFor(size);
    for (const point of KEEP_IN_VIEW) {
      const { x, y } = project(point, size);
      expect(x).toBeGreaterThanOrEqual(insets.left - 0.5);
      expect(x).toBeLessThanOrEqual(size.width - insets.right + 0.5);
      expect(y).toBeGreaterThanOrEqual(insets.top - 0.5);
      expect(y).toBeLessThanOrEqual(size.height - insets.bottom + 0.5);
    }
  });

  it('shows the whole marble inlay and both objects, also on the highest rig', () => {
    const insets = insetsFor(size);
    const inlay = Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2;
      return [(Math.cos(a) > 0 ? LANE_X[1] : LANE_X[0]) + 1.4 * Math.cos(a), 0, 1.4 * Math.sin(a)] as const;
    });
    const top = metresToUnits(HEIGHT_MAX_M) + 2 * 0.45;
    for (const point of [...inlay, [LANE_X[0], top, 0] as const, [LANE_X[1] + 0.45, top, 0] as const]) {
      const { x, y } = project(point, size);
      expect(x).toBeGreaterThan(insets.left);
      expect(x).toBeLessThan(size.width - insets.right);
      expect(y).toBeGreaterThan(insets.top);
      expect(y).toBeLessThan(size.height - insets.bottom);
    }
  });

  it('is tight: the points touch the free area in one direction', () => {
    const insets = insetsFor(size);
    const points = KEEP_IN_VIEW.map((point) => project(point, size));
    const wide = Math.max(...points.map((p) => p.x)) - Math.min(...points.map((p) => p.x));
    const tall = Math.max(...points.map((p) => p.y)) - Math.min(...points.map((p) => p.y));
    const fill = Math.max(wide / (size.width - insets.left - insets.right), tall / (size.height - insets.top - insets.bottom));
    expect(fill).toBeCloseTo(1, 2);
  });
});

describe('camera limits', () => {
  it('keeps the camera above the ground at every distance', () => {
    for (const targetY of [0.9, 3, 6.5, 12]) {
      for (const distance of [4, 9, 20, 34]) {
        expect(targetY + distance * Math.cos(maxPolar(targetY, distance))).toBeGreaterThanOrEqual(0.4);
      }
    }
  });

  it('never leaves the camera inside the tower, whatever the angle', () => {
    for (const [x, y] of [[0.5, 6.5], [2, 1.2], [-1, 9], [3, 12]] as const) {
      for (let yaw = -Math.PI; yaw < Math.PI; yaw += 0.05) {
        const d = clearDistance(x, y, 0, yaw, 1.5, 4);
        const flat = d * Math.sin(1.5);
        const px = x + Math.sin(yaw) * flat;
        const py = y + d * Math.cos(1.5);
        const pz = Math.cos(yaw) * flat;
        const axisX = TOWER.x + Math.tan(TOWER.leanRad) * py;
        expect(Math.hypot(px - axisX, pz - TOWER.z)).toBeGreaterThan(TOWER.radius);
      }
    }
  });

  it('changes the smallest distance smoothly while orbiting', () => {
    let last = clearDistance(1, 3, 0, -Math.PI, 1.4, 4);
    for (let yaw = -Math.PI; yaw < Math.PI; yaw += 0.01) {
      const next = clearDistance(1, 3, 0, yaw, 1.4, 4);
      expect(Math.abs(next - last)).toBeLessThan(0.12);
      last = next;
    }
  });
});
