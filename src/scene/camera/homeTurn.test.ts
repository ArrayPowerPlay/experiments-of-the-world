/** Tests of the turn back to the start angle: shortest way, soft start and end, gives way to the visitor. */
import { describe, expect, it } from 'vitest';
import { HomeTurn } from './homeTurn';

const FRAME = 1 / 60;
const HOME = { yaw: 0.2, pitch: 0.13 };
const HOME_POLAR = Math.PI / 2 - HOME.pitch;

describe('turn to the start angle', () => {
  it('does nothing until it is asked for', () => {
    expect(new HomeTurn(HOME).step(FRAME)).toBeNull();
  });

  it('arrives softly, exactly at the start angle, and then lets go', () => {
    const turn = new HomeTurn(HOME);
    turn.start(1.8, 0.6);
    let last = 1.8;
    let lastStep = 0;
    let end = { yaw: 0, polar: 0 };
    for (let i = 0; i < 600; i += 1) {
      const angle = turn.step(FRAME);
      if (!angle) break;
      const step = angle.yaw - last;
      expect(Math.abs(step - lastStep)).toBeLessThan(0.01);
      last = angle.yaw;
      lastStep = step;
      end = { ...angle };
    }
    expect(end.yaw).toBeCloseTo(HOME.yaw, 6);
    expect(end.polar).toBeCloseTo(HOME_POLAR, 6);
    expect(turn.step(FRAME)).toBeNull();
  });

  it('takes the short way after several full turns', () => {
    const turn = new HomeTurn(HOME);
    turn.start(HOME.yaw + 4 * Math.PI - 0.5, HOME_POLAR);
    turn.finish();
    expect(turn.step(FRAME)?.yaw).toBeCloseTo(HOME.yaw + 4 * Math.PI, 6);
  });

  it('stops at once for the visitor', () => {
    const turn = new HomeTurn(HOME);
    turn.start(2, 1);
    turn.step(FRAME);
    turn.cancel();
    expect(turn.step(FRAME)).toBeNull();
  });
});
