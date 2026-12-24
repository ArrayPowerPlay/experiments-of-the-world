/** Tests for the shared wind: it must be bounded, continuous, seamless, travelling downwind, and identical in TypeScript and GLSL. */
import { describe, expect, it } from 'vitest';
import { GUST_WAVES, WIND_DIRECTION, createWindPhases, windGlsl, windPhasesAt, windStrength } from './wind';

/** Wind strength at a place and time, using fresh phases. */
function strengthAt(x: number, z: number, t: number): number {
  return windStrength(x, z, windPhasesAt(t, createWindPhases()));
}

describe('wind', () => {
  it('stays between 0 and 1 everywhere, for hours', () => {
    for (let i = 0; i < 20_000; i++) {
      const s = strengthAt(((i * 7.31) % 24) - 12, ((i * 3.77) % 24) - 12, i * 1.7);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(1);
    }
  });

  it('really varies: there are lulls and gusts', () => {
    const samples = Array.from({ length: 2000 }, (_, i) => strengthAt(3, -4, i * 0.1));
    expect(Math.min(...samples)).toBeLessThan(0.25);
    expect(Math.max(...samples)).toBeGreaterThan(0.7);
  });

  it('has no jump in time, also where the wrapped phases start again', () => {
    for (let t = 0; t < 600; t += 1 / 60) {
      expect(Math.abs(strengthAt(5, 5, t + 1 / 60) - strengthAt(5, 5, t))).toBeLessThan(0.04);
    }
  });

  it('has no jump in space', () => {
    for (let x = -12; x < 12; x += 0.01) {
      expect(Math.abs(strengthAt(x + 0.01, 2, 33) - strengthAt(x, 2, 33))).toBeLessThan(0.02);
    }
  });

  it('keeps the phases small so that the shader never loses precision', () => {
    const phases = windPhasesAt(1e6, createWindPhases());
    for (const p of [...phases.gust, ...phases.flutter]) {
      expect(p).toBeGreaterThanOrEqual(0);
      expect(p).toBeLessThan(Math.PI * 2);
    }
  });

  it('carries gusts downwind', () => {
    const [dx, dz] = WIND_DIRECTION;
    /** Correlation of the wind here now with the wind some distance away a second later. */
    const correlation = (distance: number): number => {
      let sum = 0;
      for (let i = 0; i < 4000; i++) {
        const t = i * 0.37;
        sum += (strengthAt(0, 0, t) - 0.45) * (strengthAt(dx * distance, dz * distance, t + 1) - 0.45);
      }
      return sum;
    };
    expect(correlation(2)).toBeGreaterThan(correlation(-2));
  });

  it('writes the same wave numbers into the shader', () => {
    for (const wave of GUST_WAVES) expect(windGlsl).toContain(wave.weight.toFixed(5));
    expect(windGlsl).toContain('float windStrength(vec2 p)');
  });
});
