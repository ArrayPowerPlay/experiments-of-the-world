/** Tests of the follow shot: it leads the faster body, keeps both while possible, and starts and ends softly. */
import { describe, expect, it } from 'vitest';
import { metresToUnits } from '../../layout';
import { DEFAULT_TUNING, EARTH, momentAt } from '../../physics';
import type { BodyState, Lane, ObjectId } from '../../types';
import { HOLD_S, RETURN_S, createShot, followShot } from './followShot';

/** A body released from 40 m at lab time `releasedAtS`. */
function drop(lane: Lane, objectId: ObjectId, releasedAtS: number | null = 0): BodyState {
  return { lane, objectId, tuning: DEFAULT_TUNING, mode: releasedAtS === null ? 'hanging' : 'released', heightM: 40, x: lane === 0 ? 1.4 : 2.6, releasedAtS };
}
/** Shot of two bodies at one lab time. */
const shotAt = (bodies: readonly [BodyState, BodyState], t: number) => followShot(bodies, EARTH, t, t, createShot());
/** Lab time at which a body lands. */
const landing = (body: BodyState) => momentAt(body, EARTH, 0).landsAtS ?? NaN;

describe('follow shot', () => {
  const quick = [drop(0, 'cannonball'), drop(1, 'musketBall')] as const;
  const uneven = [drop(0, 'cannonball'), drop(1, 'feather')] as const;

  it('has no weight while nothing falls, at the release, and long after the landing', () => {
    expect(shotAt([drop(0, 'apple', null), drop(1, 'apple', null)], 5).weight).toBe(0);
    expect(shotAt(quick, 0).weight).toBe(0);
    expect(shotAt(quick, landing(quick[0]) + HOLD_S + RETURN_S + 0.01).weight).toBe(0);
  });

  it('is fully on the bodies before and shortly after the impact', () => {
    const lands = landing(quick[0]);
    expect(shotAt(quick, lands - 1).weight).toBe(1);
    expect(shotAt(quick, lands + HOLD_S * 0.9).weight).toBe(1);
  });

  it('keeps both bodies in the frame while they are close together', () => {
    for (let t = 0.2; t < 2.6; t += 0.2) {
      const shot = shotAt(quick, t);
      for (const body of quick) {
        const y = metresToUnits(momentAt(body, EARTH, t).heightM);
        expect(y).toBeGreaterThan(shot.y - shot.height / 2);
        expect(y).toBeLessThan(shot.y + shot.height / 2);
        expect(Math.abs(body.x - shot.x)).toBeLessThan(shot.width / 2);
      }
    }
  });

  it('stays with the faster body when the other is left far behind', () => {
    for (let t = 1.5; t < landing(uneven[0]); t += 0.1) {
      const shot = shotAt(uneven, t);
      const y = metresToUnits(momentAt(uneven[0], EARTH, t).heightM);
      expect(y).toBeGreaterThan(shot.y - shot.height / 2);
      // Clearly closer than the start view, which shows about 17 units.
      expect(shot.height).toBeLessThan(11);
    }
  });

  it('is closest at the impact', () => {
    const lands = landing(quick[0]);
    expect(shotAt(quick, lands).height).toBeLessThan(shotAt(quick, 1).height);
  });

  it('never jumps', () => {
    for (const bodies of [quick, uneven, [drop(0, 'cannonball'), drop(1, 'apple', 1)] as const]) {
      let last = { ...shotAt(bodies, 0) };
      for (let t = 0.01; t < 12; t += 0.01) {
        const next = { ...shotAt(bodies, t) };
        expect(Math.abs(next.weight - last.weight)).toBeLessThan(0.05);
        if (next.leader === last.leader) expect(Math.abs(next.y - last.y)).toBeLessThan(0.2);
        last = next;
      }
    }
  });

  it('turns to a second, later drop after the first has landed', () => {
    const bodies = [drop(0, 'cannonball'), drop(1, 'apple', 2.4)] as const;
    expect(shotAt(bodies, 2.6).leader).toBe(0);
    expect(shotAt(bodies, landing(bodies[0]) + HOLD_S + 0.2).leader).toBe(1);
  });
});
