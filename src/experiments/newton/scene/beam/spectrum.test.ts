/**
 * Tests for wavelength-to-RGB spectral conversion used by the Newton beam visuals.
 */
import { describe, expect, it } from 'vitest';
import { LIGHT_NM } from '../../layout';
import { blendRgb, wavelengthToRgb } from './spectrum';

describe('wavelengthToRgb', () => {
  it('maps red, green middle, and violet to distinct true-looking spectral colours', () => {
    const red = wavelengthToRgb(LIGHT_NM.red);
    const green = wavelengthToRgb(LIGHT_NM.middle);
    const violet = wavelengthToRgb(LIGHT_NM.violet);

    // Red should be strongly red-dominant
    expect(red[0]).toBeGreaterThan(0.8);
    expect(red[0]).toBeGreaterThan(red[1] * 2);
    expect(red[0]).toBeGreaterThan(red[2] * 3);

    // Green middle (540 nm) should be strongly green-dominant
    expect(green[1]).toBeGreaterThan(0.75);
    expect(green[1]).toBeGreaterThan(green[0]);
    expect(green[1]).toBeGreaterThan(green[2] * 2);

    // Violet (410 nm) should be clearly blue-violet, not cyan or grey
    expect(violet[2]).toBeGreaterThan(0.6);
    expect(violet[0]).toBeGreaterThan(0.15);
    expect(violet[2]).toBeGreaterThan(violet[1] * 2);
  });

  it('stays within valid [0, 1] linear colour bounds across the visible range', () => {
    for (let nm = 380; nm <= 720; nm += 10) {
      const [r, g, b] = wavelengthToRgb(nm);
      expect(r).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThanOrEqual(1);
      expect(g).toBeGreaterThanOrEqual(0);
      expect(g).toBeLessThanOrEqual(1);
      expect(b).toBeGreaterThanOrEqual(0);
      expect(b).toBeLessThanOrEqual(1);
    }
  });

  it('changes smoothly without abrupt jumps between adjacent wavelengths', () => {
    let prev = wavelengthToRgb(LIGHT_NM.violet);
    for (let nm = LIGHT_NM.violet + 2; nm <= LIGHT_NM.red; nm += 2) {
      const curr = wavelengthToRgb(nm);
      const jump = Math.max(
        Math.abs(curr[0] - prev[0]),
        Math.abs(curr[1] - prev[1]),
        Math.abs(curr[2] - prev[2]),
      );
      expect(jump).toBeLessThan(0.12);
      prev = curr;
    }
  });

  it('blends RGB tuples linearly', () => {
    const out: [number, number, number] = [0, 0, 0];
    blendRgb([1, 0, 0], [0, 0, 1], 0.25, out);
    expect(out[0]).toBeCloseTo(0.75, 5);
    expect(out[1]).toBeCloseTo(0, 5);
    expect(out[2]).toBeCloseTo(0.25, 5);
  });
});
