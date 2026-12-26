/** Tests of how copies and dust stay clear of the live object: same picture but farther away, and round obstacles for dust. */
import { PerspectiveCamera, Vector3, Vector4 } from 'three';
import { describe, expect, it } from 'vitest';
import { metresToUnits } from '../../layout';
import { DEFAULT_TUNING, EARTH, OBJECTS } from '../../physics';
import type { BodyState, ObjectId } from '../../types';
import { STEP_S, copyStride, planTicks } from './afterImages';
import { pushBehind, roundObstacles } from './copyPlace';

/** A body released at lab time 0. */
const released = (objectId: ObjectId, heightM = 40): BodyState => ({ lane: 0, objectId, tuning: DEFAULT_TUNING, mode: 'released', heightM, x: 1.4, releasedAtS: 0 });

describe('pushBehind', () => {
  it('keeps the place and size on the screen, but lies farther away by the given depth', () => {
    const camera = new PerspectiveCamera(32, 1.6, 0.5, 200);
    camera.position.set(4, 3, 9);
    camera.lookAt(2, 1, 0);
    camera.updateMatrixWorld();
    const real = new Vector3(1.4, 2, 0);
    const moved = real.clone();
    const scale = pushBehind(moved, camera.position, 0.8);
    expect(moved.distanceTo(camera.position) - real.distanceTo(camera.position)).toBeCloseTo(0.8);
    expect(scale / moved.distanceTo(camera.position)).toBeCloseTo(1 / real.distanceTo(camera.position));
    const [a, b] = [real.clone().project(camera), moved.clone().project(camera)];
    expect(b.x).toBeCloseTo(a.x);
    expect(b.y).toBeCloseTo(a.y);
  });
});

describe('copies near the ground', () => {
  it('never stand where the landed object lies, but keep their mark', () => {
    let marksWithoutCopy = 0;
    for (const id of ['cannonball', 'musketBall', 'apple', 'basketball', 'pingPongBall', 'feather'] as const) {
      const room = 2 * OBJECTS[id].displayRadius;
      for (let height = 2; height <= 45; height += 0.5) {
        const ticks = planTicks(released(id, height), EARTH);
        ticks.forEach((tick, i) => expect(tick.sinceReleaseS).toBeCloseTo(i * STEP_S));
        for (const tick of ticks.slice(1)) {
          if (tick.hasCopy) expect(metresToUnits(tick.heightM)).toBeGreaterThanOrEqual(room);
          else if (copyStride({ objectId: id, tuning: DEFAULT_TUNING }, EARTH) === 1) marksWithoutCopy += 1;
        }
      }
    }
    expect(marksWithoutCopy).toBeGreaterThan(0);
  });
});

describe('roundObstacles', () => {
  it('gives the drawn middle and radius of balls, and nothing for a feather', () => {
    const out = [new Vector4(), new Vector4()];
    roundObstacles([released('cannonball'), { ...released('feather'), lane: 1 }], EARTH, 60, out);
    expect(out[0]?.w).toBe(OBJECTS.cannonball.displayRadius);
    expect(out[0]?.y).toBeCloseTo(OBJECTS.cannonball.displayRadius);
    expect(out[1]?.w).toBe(0);
  });
});
