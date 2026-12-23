/** Tests of the scene layout helpers. */
import { describe, expect, it } from 'vitest';
import { BASE_RADIUS, BEAM_END_X, CARRY_X_MAX, CARRY_X_MIN, LANE_X, groundHeight, metresToUnits } from './layout';

describe('layout', () => {
  it('draws 4 metres as 1 unit', () => {
    expect(metresToUnits(4)).toBe(1);
  });

  it('is flat where objects land and only gently bumpy towards the rim', () => {
    for (let angle = 0; angle < 6.3; angle += 0.1) {
      for (let r = 0; r <= BASE_RADIUS; r += 0.25) {
        const y = groundHeight(r * Math.cos(angle), r * Math.sin(angle));
        if (r < 7) expect(y).toBe(0);
        expect(y).toBeGreaterThanOrEqual(-0.02);
        expect(y).toBeLessThan(0.3);
      }
    }
  });

  it('keeps both lanes under the beam and inside the carry range', () => {
    for (const x of LANE_X) {
      expect(x).toBeGreaterThan(CARRY_X_MIN);
      expect(x).toBeLessThan(Math.min(BEAM_END_X, CARRY_X_MAX));
    }
  });
});
