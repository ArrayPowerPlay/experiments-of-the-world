/**
 * Tests for Eratosthenes camera framing: start view, distance-dependent bounds,
 * third-city camera angle glide, and keeping the scene clear of header, tools, and story.
 */
import { describe, expect, it } from 'vitest';
import { fitView, insetsFor, type Point, type ScreenSize } from '../../../../scene/camera/framing';
import { BACK_STAGE, DISTANCE_RANGE, FLAT_STAGE, FLOOR, THIRD_PLACE, placeOnEarth, stickTop } from '../../layout';
import { FLAT_SIGN, FLAT_SUN_RADIUS } from '../stage/flatShape';
import { discShift, flatShift } from '../stage/stagePlace';
import {
  HOME,
  THIRD_HOME,
  TOOLS_PX,
  homeView,
  keepInView,
  thirdPoints,
} from './framing';

/** Checks whether a 3D point projects inside the free screen area (insets) with a small tolerance. */
function isVisibleInFreeArea(
  point: Point,
  view: { x: number; y: number; z: number; distance: number },
  angles: { yaw: number; pitch: number },
  size: ScreenSize,
  insets: { top: number; right: number; bottom: number; left: number },
  tolerancePx = 2,
): boolean {
  const halfFovTan = Math.tan((32 * Math.PI) / 360);
  const perPixel = (2 * halfFovTan) / size.height;
  const [sy, cy, sp, cp] = [Math.sin(angles.yaw), Math.cos(angles.yaw), Math.sin(angles.pitch), Math.cos(angles.pitch)];
  const r = [cy, 0, -sy] as const;
  const u = [-sp * sy, cp, -sp * cy] as const;
  const f = [-cp * sy, -sp, -cp * cy] as const;
  const camX = view.x - f[0] * view.distance;
  const camY = view.y - f[1] * view.distance;
  const camZ = view.z - f[2] * view.distance;
  const dx = point[0] - camX;
  const dy = point[1] - camY;
  const dz = point[2] - camZ;
  const depth = dx * f[0] + dy * f[1] + dz * f[2];
  if (depth <= 0) return false;
  const px = (dx * r[0] + dy * r[1] + dz * r[2]) / (depth * perPixel);
  const py = (dx * u[0] + dy * u[1] + dz * u[2]) / (depth * perPixel);
  const freeW = size.width - insets.left - insets.right;
  const freeH = size.height - insets.top - insets.bottom;
  return (
    Math.abs(px) <= freeW / 2 + tolerancePx
    && Math.abs(py) <= freeH / 2 + tolerancePx
  );
}

describe('TOOLS_PX', () => {
  it('keeps the low tool bar height at most 83 px', () => {
    expect(TOOLS_PX.low).toBeLessThanOrEqual(83);
  });
});

describe('keepInView', () => {
  it('expands leftward to include Alexandria and its stone floor as distance grows', () => {
    const near = keepInView(DISTANCE_RANGE.min);
    const mid = keepInView(DISTANCE_RANGE.start);
    const far = keepInView(DISTANCE_RANGE.max);
    const leftMost = (points: readonly Point[]) => Math.min(...points.map((p) => p[0]));

    const alex5k = placeOnEarth(5000);
    const alex5kFloorLeft = alex5k.x - Math.cos(alex5k.tiltRad) * FLOOR.north;
    expect(leftMost(mid)).toBeLessThanOrEqual(alex5kFloorLeft);

    const alex7k = placeOnEarth(7000);
    const alex7kFloorLeft = alex7k.x - Math.cos(alex7k.tiltRad) * FLOOR.north;
    expect(leftMost(far)).toBeLessThanOrEqual(alex7kFloorLeft);
    expect(leftMost(far)).toBeLessThan(leftMost(mid));
    expect(leftMost(mid)).toBeLessThanOrEqual(leftMost(near));
  });

  it('keeps all points visible in the free area at 1440x900, 390x844, 844x390, and 360x640', () => {
    const cases: Array<{ size: ScreenSize; storyOpen: boolean; distance: number }> = [
      { size: { width: 1440, height: 900 }, storyOpen: false, distance: 3000 },
      { size: { width: 1440, height: 900 }, storyOpen: true, distance: 5000 },
      { size: { width: 1440, height: 900 }, storyOpen: true, distance: 6000 },
      { size: { width: 1440, height: 900 }, storyOpen: true, distance: 7000 },
      { size: { width: 390, height: 844 }, storyOpen: false, distance: 5000 },
      { size: { width: 390, height: 844 }, storyOpen: false, distance: 6000 },
      { size: { width: 390, height: 844 }, storyOpen: false, distance: 7000 },
      { size: { width: 844, height: 390 }, storyOpen: false, distance: 5000 },
      { size: { width: 844, height: 390 }, storyOpen: false, distance: 7000 },
      { size: { width: 360, height: 640 }, storyOpen: false, distance: 5000 },
    ];
    for (const { size, storyOpen, distance } of cases) {
      const insets = insetsFor(size, storyOpen, TOOLS_PX);
      const view = homeView(size, insets, 0, distance);
      const angles = HOME;
      for (const point of keepInView(distance)) {
        expect(
          isVisibleInFreeArea(point, view, angles, size, insets),
          `${size.width}x${size.height} open=${storyOpen} d=${distance} point=${point.join(',')}`,
        ).toBe(true);
      }
    }
  });
});

describe('third city view', () => {
  it('moves the camera further left and higher than the start view', () => {
    expect(THIRD_HOME.yaw).toBeLessThan(HOME.yaw);
    expect(THIRD_HOME.pitch).toBeGreaterThan(HOME.pitch);
  });

  it('frames the third city stick and block inside the free area', () => {
    const size = { width: 1440, height: 900 };
    const insets = insetsFor(size, false, TOOLS_PX);
    const view = homeView(size, insets, 1, DISTANCE_RANGE.start);
    const angles = THIRD_HOME;
    const expected = fitView(thirdPoints(size), angles.yaw, angles.pitch, size, insets);
    expect(view.distance).toBeCloseTo(expected.distance, 6);
    expect(isVisibleInFreeArea(stickTop(THIRD_PLACE), view, angles, size, insets)).toBe(true);
    for (const point of thirdPoints(size)) {
      expect(isVisibleInFreeArea(point, view, angles, size, insets)).toBe(true);
    }
  });
});

describe('back stage stays clear of the header', () => {
  const flatSunTop = (third: 0 | 1): Point => [
    FLAT_STAGE.syeneX + flatShift(third),
    FLAT_STAGE.groundY + FLAT_STAGE.sunHeight + FLAT_SUN_RADIUS + 0.16,
    BACK_STAGE.z,
  ];
  const signTopLeft = (third: 0 | 1): Point => [
    FLAT_STAGE.syeneX + flatShift(third) + FLAT_SIGN.x - FLAT_SIGN.width / 2,
    FLAT_STAGE.groundY + FLAT_SIGN.y + FLAT_SIGN.height / 2,
    BACK_STAGE.z,
  ];
  const discTop = (side: 0 | 1, third: 0 | 1): Point => [
    BACK_STAGE.discCenter.x + discShift(side, third),
    BACK_STAGE.discCenter.y + BACK_STAGE.discRadius + 0.65,
    BACK_STAGE.z,
  ];

  const cases: Array<{ size: ScreenSize; storyOpen: boolean; third: 0 | 1; distance: number }> = [
    { size: { width: 1440, height: 900 }, storyOpen: false, third: 0, distance: 5000 },
    { size: { width: 1440, height: 900 }, storyOpen: true, third: 0, distance: 5000 },
    { size: { width: 1440, height: 900 }, storyOpen: false, third: 0, distance: 3000 },
    { size: { width: 1440, height: 900 }, storyOpen: false, third: 1, distance: 5000 },
    { size: { width: 1440, height: 900 }, storyOpen: true, third: 1, distance: 5000 },
    { size: { width: 390, height: 844 }, storyOpen: false, third: 0, distance: 5000 },
    { size: { width: 390, height: 844 }, storyOpen: false, third: 1, distance: 5000 },
    { size: { width: 844, height: 390 }, storyOpen: false, third: 0, distance: 5000 },
    { size: { width: 844, height: 390 }, storyOpen: false, third: 1, distance: 5000 },
  ];

  for (const { size, storyOpen, third, distance } of cases) {
    it(`keeps disc, flat sun and sign in view at ${size.width}x${size.height} open=${storyOpen} third=${third} d=${distance}`, () => {
      const insets = insetsFor(size, storyOpen, TOOLS_PX);
      const view = homeView(size, insets, third, distance);
      const angles = third ? THIRD_HOME : HOME;
      const side = distance < 3750 ? 1 : 0;
      const points: Array<[string, Point]> = [
        ['disc top', discTop(side, third)],
        ['flat sun top', flatSunTop(third)],
        ['imagined sign top-left', signTopLeft(third)],
      ];
      for (const [name, point] of points) {
        expect(
          isVisibleInFreeArea(point, view, angles, size, insets),
          `${name} at ${size.width}x${size.height} open=${storyOpen} third=${third} d=${distance}`,
        ).toBe(true);
      }
    });
  }
});
