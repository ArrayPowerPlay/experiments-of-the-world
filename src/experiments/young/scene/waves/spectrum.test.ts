/**
 * Unit tests for the Young double-slit spectral colour helpers.
 * Covers core visible wavelengths, clamping, smooth transitions, zero-allocation `out` reuse,
 * and linear-to-hex formatting.
 */
import { describe, expect, it } from 'vitest';
import { WAVELENGTH_RANGE_NM } from '../../layout';
import { rgbToHex, WARM_WHITE_RGB, wavelengthToRgb, type Rgb } from './spectrum';

describe('wavelengthToRgb', () => {
  it('maps violet, green, and red across 400..700 nm to distinct spectral colours', () => {
    const violet = wavelengthToRgb(400);
    const blue = wavelengthToRgb(460);
    const green = wavelengthToRgb(550);
    const yellow = wavelengthToRgb(585);
    const red = wavelengthToRgb(660);

    // Violet should be blue-dominant with a noticeable red tail
    expect(violet[2]).toBeGreaterThan(0.5);
    expect(violet[0]).toBeGreaterThan(0.15);
    expect(violet[2]).toBeGreaterThan(violet[1] * 2);

    // Blue should be strongly blue-dominant
    expect(blue[2]).toBeGreaterThan(0.75);
    expect(blue[2]).toBeGreaterThan(blue[0] * 2);

    // Green (default 550 nm) should be strongly green-dominant
    expect(green[1]).toBeGreaterThan(0.75);
    expect(green[1]).toBeGreaterThan(green[2] * 2);

    // Yellow should have strong red and green, very little blue
    expect(yellow[0]).toBeGreaterThan(0.7);
    expect(yellow[1]).toBeGreaterThan(0.45);
    expect(yellow[2]).toBeLessThan(0.15);

    // Red should be strongly red-dominant
    expect(red[0]).toBeGreaterThan(0.8);
    expect(red[0]).toBeGreaterThan(red[1] * 2);
    expect(red[0]).toBeGreaterThan(red[2] * 3);
  });

  it('stays within valid [0, 1] linear RGB bounds and handles out-of-range wavelengths', () => {
    for (let nm = 350; nm <= 750; nm += 10) {
      const [r, g, b] = wavelengthToRgb(nm);
      expect(r).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThanOrEqual(1);
      expect(g).toBeGreaterThanOrEqual(0);
      expect(g).toBeLessThanOrEqual(1);
      expect(b).toBeGreaterThanOrEqual(0);
      expect(b).toBeLessThanOrEqual(1);
    }
  });

  it('transitions smoothly across the full lesson range without jumps', () => {
    let prev = wavelengthToRgb(WAVELENGTH_RANGE_NM.min);
    for (let nm = WAVELENGTH_RANGE_NM.min + 2; nm <= WAVELENGTH_RANGE_NM.max; nm += 2) {
      const curr = wavelengthToRgb(nm);
      const jump = Math.max(
        Math.abs(curr[0] - prev[0]),
        Math.abs(curr[1] - prev[1]),
        Math.abs(curr[2] - prev[2]),
      );
      expect(jump).toBeLessThan(0.1);
      prev = curr;
    }
  });

  it('writes directly into the provided out tuple without allocating a new array', () => {
    const out: Rgb = [0, 0, 0];
    const ret = wavelengthToRgb(550, out);
    expect(ret).toBe(out);
    expect(out[1]).toBeGreaterThan(0.75);
  });

  it('exposes a warm white reference colour and converts linear RGB to sRGB hex', () => {
    expect(WARM_WHITE_RGB[0]).toBeGreaterThan(WARM_WHITE_RGB[2]);
    expect(rgbToHex([0, 0, 0])).toBe('#000000');
    expect(rgbToHex([1, 1, 1])).toBe('#ffffff');
    expect(rgbToHex([1, 0, 0])).toBe('#ff0000');
    expect(rgbToHex(WARM_WHITE_RGB)).toMatch(/^#[0-9a-f]{6}$/);
  });
});
