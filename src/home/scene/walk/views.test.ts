/** Tests of the camera on the home page: calm between stops, and exactly at the start view of the experiment after the flight. */
import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import * as era from '../../../experiments/eratosthenes/scene/camera/framing';
import * as galileo from '../../../experiments/galileo/scene/camera/framing';
import * as newton from '../../../experiments/newton/scene/camera/framing';
import * as young from '../../../experiments/young/scene/camera/framing';
import * as mendel from '../../../experiments/mendel/scene/camera/framing';
import * as rutherford from '../../../experiments/rutherford/scene/camera/framing';
import { TABLE_Y as ERA_TABLE_Y } from '../../../experiments/eratosthenes/layout';
import { TABLE_Y as GALILEO_TABLE_Y } from '../../../experiments/galileo/layout';
import { TABLE_Y as NEWTON_TABLE_Y } from '../../../experiments/newton/layout';
import { TABLE_Y as YOUNG_TABLE_Y } from '../../../experiments/young/layout';
import { TABLE_Y as MENDEL_TABLE_Y } from '../../../experiments/mendel/layout';
import { TABLE_Y as RUTH_TABLE_Y } from '../../../experiments/rutherford/layout';
import { FOV_DEG, insetsFor, viewShift, type ScreenSize } from '../../../scene/camera/framing';
import { STOPS } from '../../catalogue';
import { stopX } from '../../layout';
import { HOME_INSETS } from '../../hud/insets';
import { applyView, experimentView, flyView, rowView, walkView } from './views';

const SIZES: readonly ScreenSize[] = [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 844, height: 390 }];
const EXPERIMENTS = [
  { id: 'galileo', own: galileo, tableY: GALILEO_TABLE_Y },
  { id: 'eratosthenes', own: era, tableY: ERA_TABLE_Y },
  { id: 'newton', own: newton, tableY: NEWTON_TABLE_Y },
  { id: 'young', own: young, tableY: YOUNG_TABLE_Y },
  { id: 'mendel', own: mendel, tableY: MENDEL_TABLE_Y },
  { id: 'rutherford', own: rutherford, tableY: RUTH_TABLE_Y },
] as const;

/** Where a point of the page is seen, pixels. */
function onScreen(camera: PerspectiveCamera, size: ScreenSize, x: number, y: number, z: number): { x: number; y: number } {
  camera.updateMatrixWorld();
  const p = new Vector3(x, y, z).project(camera);
  return { x: ((p.x + 1) / 2) * size.width, y: ((1 - p.y) / 2) * size.height };
}

describe.each(EXPERIMENTS)('flight into $id', ({ id, own, tableY }) => {
  it.each(SIZES)('ends exactly at its start view at $width x $height', (size) => {
    // What the experiment's own CameraRig does in its first frame, with the story open as at a first visit.
    const insets = insetsFor(size, true, own.TOOLS_PX);
    const home = own.homeView(size, insets, 0);
    const { min, max } = own.AIM_BOX;
    const aim = new Vector3(home.x, home.y, home.z).clamp(new Vector3().copy(min), new Vector3().copy(max));
    const expected = new PerspectiveCamera();
    expected.position.setFromSphericalCoords(home.distance, Math.PI / 2 - own.HOME.pitch, own.HOME.yaw).add(aim);
    expected.lookAt(aim);
    const shift = viewShift(insets);

    const index = STOPS.findIndex((stop) => stop.opens === id);
    const camera = new PerspectiveCamera();
    applyView(camera, flyView(walkView(index, size, 0), experimentView(id, size), 1), size);

    expect(camera.position.x - stopX(index)).toBeCloseTo(expected.position.x, 9);
    expect(camera.position.y + tableY).toBeCloseTo(expected.position.y, 9);
    expect(camera.position.z).toBeCloseTo(expected.position.z, 9);
    const [direction, wanted] = [camera.getWorldDirection(new Vector3()), expected.getWorldDirection(new Vector3())];
    expect(direction.distanceTo(wanted)).toBeLessThan(1e-9);
    expect(camera.fov).toBe(FOV_DEG);
    expect(camera.aspect).toBeCloseTo(size.width / size.height, 12);
    expect(camera.view).toMatchObject({
      enabled: true, fullWidth: size.width, fullHeight: size.height, width: size.width, height: size.height, offsetX: shift.x, offsetY: shift.y,
    });
  });

  it('comes closer all the time and begins where the walk is', () => {
    const size = SIZES[0]!;
    const from = walkView(1, size, 0);
    const to = experimentView(id, size);
    expect(flyView(from, to, 0)).toEqual(from);
    const distances = Array.from({ length: 21 }, (_, i) => flyView(from, to, i / 20).distance);
    distances.slice(1).forEach((distance, i) => expect(distance).toBeLessThan(distances[i]!));
  });
});

describe('the view along the row', () => {
  it.each(SIZES)('keeps the middle diorama clear of the tools at $width x $height', (size) => {
    const insets = HOME_INSETS(size);
    const camera = new PerspectiveCamera();
    // The top of Galileo's rig and the tower: the tallest things in the row.
    const index = STOPS.findIndex((stop) => stop.id === 'galileo');
    applyView(camera, rowView(index, size), size);
    const top = onScreen(camera, size, stopX(index) - 2.5, 15.6, 0);
    const front = onScreen(camera, size, stopX(index), 0, 8);
    expect(top.y).toBeGreaterThanOrEqual(insets.top - 1);
    expect(front.y).toBeLessThanOrEqual(size.height - insets.bottom + 1);
  });

  it('lets both neighbours peek in on a wide window', () => {
    const size = SIZES[0]!;
    const camera = new PerspectiveCamera();
    applyView(camera, rowView(2, size), size);
    expect(onScreen(camera, size, stopX(1) + 9, 4, 0).x).toBeGreaterThan(20);
    expect(onScreen(camera, size, stopX(3) - 7, 4, 0).x).toBeLessThan(size.width - 20);
  });

  it.each(SIZES)('has no step or kink at the stops at $width x $height', (size) => {
    const step = 0.001;
    for (let i = 1; i < STOPS.length - 1; i++) {
      const [a, b, c] = [walkView(i - step, size, 0), walkView(i, size, 0), walkView(i + step, size, 0)];
      for (const key of ['y', 'z', 'distance'] as const) {
        expect(Math.abs(c[key] - 2 * b[key] + a[key])).toBeLessThan(1e-3);
      }
    }
  });

  it('is a little farther and higher while walking fast', () => {
    const size = SIZES[0]!;
    const [still, fast] = [walkView(1.5, size, 0), walkView(1.5, size, 1)];
    expect(fast.distance).toBeGreaterThan(still.distance);
    expect(fast.pitch).toBeGreaterThan(still.pitch);
  });
});
