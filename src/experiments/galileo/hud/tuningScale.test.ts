/** Tests for logarithmic mass and size slider conversion with soft snapping to 1x. */
import { describe, expect, it } from 'vitest';
import { MASS_MAX, MASS_MIN, SIZE_MAX, SIZE_MIN, factorToSlider, sliderToFactor } from './tuningScale';

describe('tuningScale', () => {
  it('maps real (1x) to the exact middle of the slider', () => {
    expect(factorToSlider(1, MASS_MIN, MASS_MAX)).toBeCloseTo(0, 6);
    expect(factorToSlider(1, SIZE_MIN, SIZE_MAX)).toBeCloseTo(0, 6);
    expect(sliderToFactor(0, MASS_MIN, MASS_MAX)).toBe(1);
    expect(sliderToFactor(0, SIZE_MIN, SIZE_MAX)).toBe(1);
  });

  it('maps endpoints logarithmically to min and max', () => {
    expect(factorToSlider(MASS_MIN, MASS_MIN, MASS_MAX)).toBeCloseTo(-1, 6);
    expect(factorToSlider(MASS_MAX, MASS_MIN, MASS_MAX)).toBeCloseTo(1, 6);
    expect(sliderToFactor(-1, MASS_MIN, MASS_MAX)).toBeCloseTo(MASS_MIN, 6);
    expect(sliderToFactor(1, MASS_MIN, MASS_MAX)).toBeCloseTo(MASS_MAX, 6);

    expect(factorToSlider(SIZE_MIN, SIZE_MIN, SIZE_MAX)).toBeCloseTo(-1, 6);
    expect(factorToSlider(SIZE_MAX, SIZE_MIN, SIZE_MAX)).toBeCloseTo(1, 6);
    expect(sliderToFactor(-1, SIZE_MIN, SIZE_MAX)).toBeCloseTo(SIZE_MIN, 6);
    expect(sliderToFactor(1, SIZE_MIN, SIZE_MAX)).toBeCloseTo(SIZE_MAX, 6);
  });

  it('snaps softly to 1x near the centre', () => {
    expect(sliderToFactor(0.03, MASS_MIN, MASS_MAX)).toBe(1);
    expect(sliderToFactor(-0.04, MASS_MIN, MASS_MAX)).toBe(1);
    expect(sliderToFactor(0.02, SIZE_MIN, SIZE_MAX)).toBe(1);
    expect(sliderToFactor(-0.03, SIZE_MIN, SIZE_MAX)).toBe(1);
  });

  it('round-trips non-snapped values cleanly', () => {
    for (const value of [0.2, 0.5, 2, 5]) {
      const slider = factorToSlider(value, MASS_MIN, MASS_MAX);
      expect(sliderToFactor(slider, MASS_MIN, MASS_MAX)).toBeCloseTo(value, 3);
    }
    for (const value of [0.6, 0.8, 1.3, 1.8]) {
      const slider = factorToSlider(value, SIZE_MIN, SIZE_MAX);
      expect(sliderToFactor(slider, SIZE_MIN, SIZE_MAX)).toBeCloseTo(value, 3);
    }
  });
});
