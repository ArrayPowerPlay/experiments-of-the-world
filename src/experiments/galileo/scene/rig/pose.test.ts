/** Tests of the object pose: the lowest point always equals the physical height. */
import { describe, expect, it } from 'vitest';
import { LANE_X, metresToUnits } from '../../layout';
import { DEFAULT_TUNING, EARTH, momentAt, OBJECTS } from '../../physics';
import type { BodyState, ObjectId } from '../../types';
import { objectParts } from '../objects/library';
import { bodyPose, featherHalfHeight } from './pose';

const released = (objectId: ObjectId): BodyState => ({ lane: 0, objectId, tuning: DEFAULT_TUNING, mode: 'released', heightM: 20, x: LANE_X[0], releasedAtS: 1 });

describe('bodyPose', () => {
  it('puts the lowest point of every object exactly at the height of momentAt', () => {
    for (const id of Object.keys(OBJECTS) as ObjectId[]) {
      for (let t = 0; t < 30; t += 0.07) {
        const body = released(id);
        const moment = momentAt(body, EARTH, t);
        const pose = bodyPose(body, moment, t);
        const half = id === 'feather' ? featherHalfHeight(pose.roll) : OBJECTS[id].displayRadius;
        expect(pose.y - half).toBeCloseTo(metresToUnits(moment.heightM), 6);
      }
    }
  });
  it('knows the true lowest point of the feather model at every turn', () => {
    for (const roll of [-0.45, -0.2, 0, 0.13, 0.4]) {
      let lowest = Infinity;
      for (const { geometry } of objectParts('feather').solid) {
        const place = geometry.getAttribute('position');
        for (let i = 0; i < place.count; i++) lowest = Math.min(lowest, place.getX(i) * Math.sin(roll) + place.getY(i) * Math.cos(roll));
      }
      expect(featherHalfHeight(roll)).toBeCloseTo(-lowest, 2);
    }
  });
  it('turns and drifts without a jump, also at release and landing', () => {
    for (const id of Object.keys(OBJECTS) as ObjectId[]) {
      const body = released(id);
      let last = bodyPose(body, momentAt(body, EARTH, 0.9), 0.9);
      for (let t = 0.905; t < 25; t += 0.005) {
        const next = bodyPose(body, momentAt(body, EARTH, t), t);
        expect(Math.abs(next.roll - last.roll)).toBeLessThan(0.05);
        expect(Math.abs(next.x - last.x)).toBeLessThan(0.012);
        last = next;
      }
    }
  });
  it('hangs level on its rope and lies level in its lane at the end', () => {
    const hanging: BodyState = { ...released('feather'), mode: 'hanging', releasedAtS: null };
    const start = bodyPose(hanging, momentAt(hanging, EARTH, 5), 5);
    expect(Math.abs(start.x - LANE_X[0])).toBeLessThan(0.03);
    expect(Math.abs(start.roll)).toBeLessThan(0.02);
    const landed = released('feather');
    const end = bodyPose(landed, momentAt(landed, EARTH, 60), 60);
    expect(end.x).toBeCloseTo(LANE_X[0], 6);
    expect(end.roll).toBeCloseTo(0, 6);
  });
});
