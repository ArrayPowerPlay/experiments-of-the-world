/** Checks the sepia copies: same start as the real objects, true imagined heights, and sense while hanging, held and released. */
import { describe, expect, it } from 'vitest';
import { LANE_X, metresToUnits } from '../../layout';
import { DEFAULT_TUNING, EARTH, fallTime, OBJECTS } from '../../physics';
import type { BodyState, Lane, ObjectId } from '../../types';
import { objectParts } from '../objects/library';
import { copyPose, createCopyPose, MARK_CAPACITY, markHeights, waitingFor, type Pair } from './copyMotion';
import { COPY_X, PEG_Y } from './places';

/** A body in its lane; released at 1 s when `released`. */
function body(lane: Lane, objectId: ObjectId, heightM = 40, mode: BodyState['mode'] = 'released'): BodyState {
  return { lane, objectId, tuning: DEFAULT_TUNING, mode, heightM, x: LANE_X[lane], releasedAtS: mode === 'released' ? 1 : null };
}
/** Lowest point of a ball copy, scene units. */
function low(lane: Lane, bodies: Pair, nowS: number): number {
  return copyPose(lane, bodies, EARTH, nowS, createCopyPose()).y - OBJECTS[bodies[lane].objectId].displayRadius;
}

const PAIR: Pair = [body(0, 'cannonball'), body(1, 'musketBall')];
const LANDS = 1 + fallTime(OBJECTS.cannonball, EARTH, 40);

describe('sepia copies', () => {
  it('hang at the height of the real objects, in their own lanes, on a thread that reaches them', () => {
    const bodies: Pair = [body(0, 'cannonball', 25, 'hanging'), body(1, 'musketBall', 25, 'hanging')];
    for (const lane of [0, 1] as const) {
      const pose = copyPose(lane, bodies, EARTH, 0, createCopyPose());
      expect(low(lane, bodies, 0)).toBeCloseTo(metresToUnits(25));
      expect(Math.abs(pose.x - COPY_X[lane])).toBeLessThan(0.05);
      expect(pose.threadY).toBeCloseTo(pose.y + OBJECTS[bodies[lane].objectId].displayRadius, 2);
      expect(pose.threadY).toBeLessThan(PEG_Y);
    }
  });

  it('stay in their lane while the real object is carried sideways', () => {
    const carried: BodyState = { ...body(1, 'musketBall', 12, 'held'), x: 4.4 };
    const pose = copyPose(1, [PAIR[0], carried], EARTH, 0, createCopyPose());
    expect(pose.x).toBeCloseTo(COPY_X[1]);
    expect(pose.y).toBeCloseTo(metresToUnits(12) + OBJECTS.musketBall.displayRadius);
  });

  it('show the heavy one on the ground when the light one has hardly left', () => {
    expect(low(0, PAIR, LANDS + 0.001)).toBeCloseTo(0);
    expect(low(1, PAIR, LANDS)).toBeCloseTo(metresToUnits(40 - (40 * 0.03175) / 2.722), 3);
  });

  it('leave the end of the thread where it was cut', () => {
    const before = copyPose(0, PAIR, EARTH, 1, createCopyPose()).threadY;
    expect(copyPose(0, PAIR, EARTH, 3, createCopyPose()).threadY).toBe(before);
  });

  it('tie the thread to the feather itself, not to the air above it', () => {
    const bodies: Pair = [body(0, 'apple', 25, 'hanging'), body(1, 'feather', 25, 'hanging')];
    const pose = copyPose(1, bodies, EARTH, 0, createCopyPose());
    // The model is curved, so its upper side in the middle is found on the shape itself.
    let top = -Infinity;
    for (const { geometry } of objectParts('feather').ghost) {
      const place = geometry.getAttribute('position');
      for (let i = 0; i < place.count; i += 1) if (Math.abs(place.getX(i)) < 0.02) top = Math.max(top, place.getY(i));
    }
    expect(Math.abs(pose.threadY - pose.y - top)).toBeLessThan(0.03);
  });

});

describe('time marks', () => {
  it('stand at equal distances, because the imagined speed is steady', () => {
    const marks = markHeights(0, PAIR, EARTH);
    expect(marks[0]).toBeCloseTo(metresToUnits(40));
    const gaps = marks.slice(1).map((y, i) => marks[i]! - y);
    for (const gap of gaps) expect(gap).toBeCloseTo(gaps[0]!);
    expect(marks.length).toBe(Math.ceil((LANDS - 1) / 0.25));
    expect(marks.at(-1)).toBeGreaterThan(0);
  });

  it('are left out for a copy that hardly moves, and never exceed the space reserved', () => {
    expect(markHeights(1, PAIR, EARTH)).toEqual([]);
    for (const a of Object.keys(OBJECTS) as ObjectId[]) {
      for (const b of Object.keys(OBJECTS) as ObjectId[]) {
        expect(markHeights(1, [body(0, a, 45), body(1, b, 45)], EARTH).length).toBeLessThan(MARK_CAPACITY);
      }
    }
  });
});

describe('waiting copy', () => {
  it('counts from the landing of the real object, only while the copy is in the air', () => {
    const musketLands = 1 + fallTime(OBJECTS.musketBall, EARTH, 40);
    expect(waitingFor(1, PAIR, EARTH, musketLands - 0.1)).toBe(-1);
    expect(waitingFor(1, PAIR, EARTH, musketLands + 0.5)).toBeCloseTo(0.5);
    expect(waitingFor(0, PAIR, EARTH, LANDS + 0.5)).toBe(-1);
  });
});
