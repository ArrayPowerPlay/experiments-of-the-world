/** Tests for the per-place lighting table and smooth light blending. */
import { describe, expect, it } from 'vitest';
import { LIGHT } from './look';
import { PLACE_LIGHTS, lerpLight } from './placeLights';

describe('placeLights', () => {
  it('keeps earth and vacuum identical to the approved LIGHT values', () => {
    expect(PLACE_LIGHTS.earth.sunColor).toBe(LIGHT.sunColor);
    expect(PLACE_LIGHTS.earth.sunIntensity).toBe(LIGHT.sunIntensity);
    expect(PLACE_LIGHTS.earth.skyColor).toBe(LIGHT.skyColor);
    expect(PLACE_LIGHTS.earth.bounceColor).toBe(LIGHT.bounceColor);
    expect(PLACE_LIGHTS.earth.skyIntensity).toBe(LIGHT.skyIntensity);
    expect(PLACE_LIGHTS.earth.environmentIntensity).toBe(LIGHT.environmentIntensity);
    expect(PLACE_LIGHTS.vacuum).toEqual(PLACE_LIGHTS.earth);
  });

  it('gives distinct light moods to the moon (cool white sun) and mars (warm dusty)', () => {
    expect(PLACE_LIGHTS.moon.sunColor).not.toBe(PLACE_LIGHTS.earth.sunColor);
    expect(PLACE_LIGHTS.moon.environmentIntensity).toBeLessThan(PLACE_LIGHTS.earth.environmentIntensity);
    expect(PLACE_LIGHTS.mars.bounceColor).not.toBe(PLACE_LIGHTS.earth.bounceColor);
    expect(PLACE_LIGHTS.mars.skyIntensity).toBeGreaterThan(PLACE_LIGHTS.earth.skyIntensity);
  });

  it('blends light settings smoothly without modifying inputs', () => {
    const out = {
      sunColor: '',
      sunIntensity: 0,
      skyColor: '',
      bounceColor: '',
      skyIntensity: 0,
      environmentIntensity: 0,
    };
    lerpLight(PLACE_LIGHTS.earth, PLACE_LIGHTS.moon, 0, out);
    expect(out.sunIntensity).toBeCloseTo(PLACE_LIGHTS.earth.sunIntensity, 5);
    expect(out.sunColor.toLowerCase()).toBe(PLACE_LIGHTS.earth.sunColor.toLowerCase());

    lerpLight(PLACE_LIGHTS.earth, PLACE_LIGHTS.moon, 1, out);
    expect(out.sunIntensity).toBeCloseTo(PLACE_LIGHTS.moon.sunIntensity, 5);
    expect(out.sunColor.toLowerCase()).toBe(PLACE_LIGHTS.moon.sunColor.toLowerCase());

    lerpLight(PLACE_LIGHTS.earth, PLACE_LIGHTS.moon, 0.5, out);
    expect(out.sunIntensity).toBeCloseTo((PLACE_LIGHTS.earth.sunIntensity + PLACE_LIGHTS.moon.sunIntensity) / 2, 5);
  });
});
