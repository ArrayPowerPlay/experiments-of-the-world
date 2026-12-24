/** Tests of the Galileo framing: chosen points stay in the free part of the screen, and the camera stays in legal places. */
import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { HEIGHT_MAX_M, LANE_X, ROPE_LENGTH, TOWER, metresToUnits } from '../../layout';
import { FOV_DEG, insetsFor, viewShift, type Insets, type Point, type ScreenSize } from '../../../../scene/camera/framing';
import { AIM_BOX, HOME, KEEP_IN_VIEW, TOOLS_PX, clearDistance, homeView, imaginedPoints, maxPolar } from './framing';
import { IMAGINED_BOX } from '../imagined/places';
import { LayoutGlide } from '../../../../scene/camera/layoutGlide';

const SIZES: readonly ScreenSize[] = [
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 1024, height: 768 },
  { width: 1024, height: 1366 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 360, height: 640 },
  { width: 844, height: 390 },
  { width: 700, height: 360 },
  { width: 932, height: 430 },
];

/** Gives the pixel position of scene points, using a real three.js camera set up the way CameraRig does it. */
function projector(size: ScreenSize, insets: Insets, imagined: number): (point: Point) => { x: number; y: number } {
  const pose = homeView(size, insets, imagined);
  const camera = new PerspectiveCamera(FOV_DEG, size.width / size.height, 0.1, 400);
  const shift = viewShift(insets);
  camera.setViewOffset(size.width, size.height, shift.x, shift.y, size.width, size.height);
  const flat = Math.cos(HOME.pitch) * pose.distance;
  camera.position.set(
    pose.x + Math.sin(HOME.yaw) * flat,
    pose.y + Math.sin(HOME.pitch) * pose.distance,
    pose.z + Math.cos(HOME.yaw) * flat,
  );
  camera.lookAt(pose.x, pose.y, pose.z);
  camera.updateMatrixWorld();
  return (point) => {
    const p = new Vector3(...point).project(camera);
    return { x: ((p.x + 1) / 2) * size.width, y: ((1 - p.y) / 2) * size.height };
  };
}

/** Expects a pixel to lie in the part of the screen that nothing covers. */
function expectFree({ x, y }: { x: number; y: number }, size: ScreenSize, insets: Insets): void {
  expect(x).toBeGreaterThanOrEqual(insets.left - 0.5);
  expect(x).toBeLessThanOrEqual(size.width - insets.right + 0.5);
  expect(y).toBeGreaterThanOrEqual(insets.top - 0.5);
  expect(y).toBeLessThanOrEqual(size.height - insets.bottom + 0.5);
}

const top = metresToUnits(HEIGHT_MAX_M) + 2 * 0.45;
/** What the lesson is about: ropes up to the highest beam, the objects, and the marble inlay they land on. */
const DROP: readonly Point[] = [
  [LANE_X[0], top + ROPE_LENGTH, 0],
  [LANE_X[1] + 0.45, top + ROPE_LENGTH, 0],
  ...Array.from({ length: 24 }, (_, i): Point => {
    const a = (i / 24) * Math.PI * 2;
    return [(Math.cos(a) > 0 ? LANE_X[1] : LANE_X[0]) + 1.4 * Math.cos(a), 0, 1.4 * Math.sin(a)];
  }),
];

const STATES = SIZES.flatMap((size) =>
  [true, false].flatMap((open) => [0, 1].map((imagined) => ({ size, open, imagined, name: `${size.width}x${size.height}` }))),
);

describe.each(STATES)('start view $name, story open: $open, imagined: $imagined', ({ size, open, imagined }) => {
  const insets = insetsFor(size, open, TOOLS_PX);
  const project = projector(size, insets, imagined);
  const points = imagined ? imaginedPoints(size, insets) : KEEP_IN_VIEW;

  it('keeps every chosen point, the ropes and the landing spots in the free area', () => {
    for (const point of [...points, ...DROP]) expectFree(project(point), size, insets);
  });

  it('is tight: the points touch the free area in one direction', () => {
    const places = points.map(project);
    const wide = Math.max(...places.map((p) => p.x)) - Math.min(...places.map((p) => p.x));
    const tall = Math.max(...places.map((p) => p.y)) - Math.min(...places.map((p) => p.y));
    const fill = Math.max(wide / (size.width - insets.left - insets.right), tall / (size.height - insets.top - insets.bottom));
    expect(fill).toBeCloseTo(1, 2);
  });

  it('looks at a point the visitor could choose too', () => {
    const { x, y, z } = homeView(size, insets, imagined);
    expect(AIM_BOX.min.x).toBeLessThan(x);
    expect(AIM_BOX.max.x).toBeGreaterThan(x);
    expect(AIM_BOX.min.y).toBeLessThan(y);
    expect(AIM_BOX.max.y).toBeGreaterThan(y);
    expect(Math.abs(z)).toBeLessThan(AIM_BOX.max.z);
  });
});

describe('folded story tab', () => {
  it.each([[1440, 900], [1280, 720], [1024, 768], [1024, 1366]])('never lies over the start view of %i x %i', (width, height) => {
    const size = { width, height };
    const insets = insetsFor(size, false, TOOLS_PX);
    for (const imagined of [0, 1]) {
      const project = projector(size, insets, imagined);
      for (const point of imagined ? imaginedPoints(size, insets) : KEEP_IN_VIEW) {
        const { x, y } = project(point);
        // Tab with its distance to the window edge: 256 px from the right, down to 120 px.
        expect(x < width - 256 || y > 120).toBe(true);
      }
    }
  });
});

describe('imagined world', () => {
  it.each(STATES.filter((state) => state.imagined === 1))('shows its frame up to the sign on top: $name, story open: $open', ({ size, open }) => {
    const insets = insetsFor(size, open, TOOLS_PX);
    const project = projector(size, insets, 1);
    const { min, max } = IMAGINED_BOX;
    for (const x of [min[0], max[0]]) for (const y of [min[1], max[1]]) expectFree(project([x, y, min[2]]), size, insets);
  });

  it('shows the whole tower on wide screens and cuts it at the left on tall narrow ones', () => {
    const leftmost = (size: ScreenSize, insets: Insets) => Math.min(...imaginedPoints(size, insets).map((p) => p[0]));
    const desktop = { width: 1440, height: 900 };
    expect(leftmost(desktop, insetsFor(desktop, true, TOOLS_PX))).toBeCloseTo(-4.6);
    const tall = { width: 300, height: 1000 };
    expect(leftmost(tall, insetsFor(tall, false, TOOLS_PX))).toBeGreaterThan(-2);
    expect(leftmost(tall, insetsFor(tall, false, TOOLS_PX))).toBeLessThan(1);
  });

  it('comes into view without a jump, even while the story folds', () => {
    const size = { width: 390, height: 844 };
    const glide = new LayoutGlide(insetsFor(size, true, TOOLS_PX), false);
    glide.aim(insetsFor(size, false, TOOLS_PX), true);
    let last = homeView(size, glide.insets, glide.extra);
    let lastStep = 0;
    for (let i = 0; i < 240; i += 1) {
      glide.step(1 / 60);
      const next = homeView(size, glide.insets, glide.extra);
      const step = next.distance - last.distance;
      expect(Math.abs(next.x - last.x)).toBeLessThan(0.1);
      expect(Math.abs(step - lastStep)).toBeLessThan(0.35);
      last = next;
      lastStep = step;
    }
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
