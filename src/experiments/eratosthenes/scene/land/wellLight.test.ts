/**
 * Tests for the TypeScript twin of the well direct-sunlight test.
 * Compares point-by-point `isLit` sampling against `wellLitDepth` and `wellBottomLitShare`.
 */
import { describe, expect, it } from 'vitest';
import { WELL } from '../../layout';
import { wellBottomLitShare, wellLitDepth } from '../../physics';
import { FLASH_S, WELL_LIGHT_GLSL, flashAt, isLit, litAmount } from './wellLight';

describe('isLit', () => {
  it('lights the entire mouth, wall and bottom when the sun is straight overhead', () => {
    const r = WELL.width / 2;
    expect(isLit([0, 0, 0], 0)).toBe(true);
    expect(isLit([0, -WELL.depth, 0], 0)).toBe(true);
    expect(isLit([r * 0.99, -WELL.depth, 0], 0)).toBe(true);
    expect(isLit([-r * 0.99, -WELL.depth, 0], 0)).toBe(true);
  });

  it('matches wellLitDepth along the sunlit wall', () => {
    const r = WELL.width / 2;
    for (const sun of [-30, -22, -15, -12, -7.2, 7.2, 12, 22]) {
      const litDepth = wellLitDepth(WELL.depth, WELL.width, sun);
      // Sun at negative angle sits to the right (+x), so it lights the left wall (-x).
      const wallX = sun < 0 ? -r : r;
      if (litDepth < WELL.depth - 0.05) {
        expect(isLit([wallX, -(litDepth - 0.05), 0], sun)).toBe(true);
        expect(isLit([wallX, -(litDepth + 0.05), 0], sun)).toBe(false);
      } else {
        expect(isLit([wallX, -(WELL.depth - 0.01), 0], sun)).toBe(true);
      }
    }
  });

  it('matches wellBottomLitShare by sampling a grid across the circular bottom', () => {
    const r = WELL.width / 2;
    const steps = 160;
    for (const sun of [-22, -12, -7.2, -4, 0, 5, 10]) {
      let inside = 0;
      let lit = 0;
      for (let ix = 0; ix < steps; ix++) {
        const x = -r + ((ix + 0.5) / steps) * (2 * r);
        for (let iz = 0; iz < steps; iz++) {
          const z = -r + ((iz + 0.5) / steps) * (2 * r);
          if (x * x + z * z <= r * r) {
            inside++;
            if (isLit([x, -WELL.depth, z], sun)) lit++;
          }
        }
      }
      const sampledShare = lit / inside;
      const formulaShare = wellBottomLitShare(WELL.depth, WELL.width, sun);
      expect(Math.abs(sampledShare - formulaShare)).toBeLessThan(0.01);
    }
  });

  it('returns false when the sun is at or below the horizon', () => {
    expect(isLit([0, -0.1, 0], 90)).toBe(false);
    expect(isLit([0, -0.1, 0], -90)).toBe(false);
    expect(isLit([0, -0.1, 0], 120)).toBe(false);
  });
});

describe('litAmount, the soft edge that is drawn', () => {
  it('is more than a half exactly where isLit says yes, on walls, water and bottom', () => {
    for (const sun of [-30, -22, -12, -7.2, -5, -1, 0, 3, 7.2, 10]) {
      for (let i = 0; i < 2000; i++) {
        const angle = i * 2.39996;
        const radius = (WELL.width / 2) * Math.sqrt(((i * 7) % 2000) / 2000) * 0.9999;
        const point = [radius * Math.cos(angle), -WELL.depth * (i / 2000), radius * Math.sin(angle)] as const;
        const amount = litAmount(point, sun);
        expect(amount).toBeGreaterThanOrEqual(0);
        expect(amount).toBeLessThanOrEqual(1);
        if (Math.abs(amount - 0.5) > 1e-6) expect(amount > 0.5).toBe(isLit(point, sun));
      }
    }
  });

  it('prints the size of the well into the shader', () => {
    expect(WELL_LIGHT_GLSL).toContain((WELL.width / 2).toFixed(5));
    expect(WELL_LIGHT_GLSL).toContain(WELL.depth.toFixed(5));
  });
});

describe('flashAt', () => {
  it('is dark before and after its life and continuous in between', () => {
    expect(flashAt(-1).strength).toBe(0);
    expect(flashAt(0).strength).toBe(0);
    expect(flashAt(FLASH_S).strength).toBe(0);
    expect(flashAt(Number.NaN).strength).toBe(0);
    expect(flashAt(FLASH_S - 1e-6).strength).toBeLessThan(1e-3);
    expect(flashAt(FLASH_S / 4).strength).toBeCloseTo(1, 9);
  });

  it('climbs the wall without ever going back', () => {
    let before = 0;
    for (let t = 0; t < 1.2; t += 0.01) {
      const { climb } = flashAt(t);
      expect(climb).toBeGreaterThanOrEqual(before);
      before = climb;
    }
    expect(before).toBe(1);
  });
});
