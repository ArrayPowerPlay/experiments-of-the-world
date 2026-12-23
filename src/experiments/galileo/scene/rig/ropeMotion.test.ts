/** Tests of the rope shapes: length kept, motion without jumps, calm at the end, never below the ground. */
import { describe, expect, it } from 'vitest';
import { lowerRope, ROPE_POINTS, upperRope } from './ropeMotion';

/** Largest distance between matching points of two shapes. */
function gap(a: Float32Array, b: Float32Array): number {
  let max = 0;
  for (let i = 0; i < ROPE_POINTS; i++) max = Math.max(max, Math.hypot(a[i * 3]! - b[i * 3]!, a[i * 3 + 1]! - b[i * 3 + 1]!, a[i * 3 + 2]! - b[i * 3 + 2]!));
  return max;
}
/** Total length of a shape. */
function lengthOf(p: Float32Array): number {
  let sum = 0;
  for (let i = 1; i < ROPE_POINTS; i++) sum += Math.hypot(p[i * 3]! - p[i * 3 - 3]!, p[i * 3 + 1]! - p[i * 3 - 2]!, p[i * 3 + 2]! - p[i * 3 - 1]!);
  return sum;
}
const upper = (t: number) => upperRope(new Float32Array(ROPE_POINTS * 3), { x: 1.4, y: 11, length: 0.45, sinceCutS: t, side: 1, kick: 1 });
const lower = (t: number, y = 5 - Math.min(t, 2), sinceLandingS = t - 2) =>
  lowerRope(new Float32Array(ROPE_POINTS * 3), { x: 1.4, y, z: 0, tilt: 0, length: 0.5, radius: 0.36, sinceCutS: t, sinceLandingS, side: 1 });

describe.each([['upper', upper], ['lower', lower]] as const)('%s end after a cut', (name, shape) => {
  it('starts as the straight, tight rope', () => {
    const p = shape(0);
    for (let i = 0; i < ROPE_POINTS; i++) expect(p[i * 3]).toBeCloseTo(1.4, 4);
    expect(Math.abs(p[ROPE_POINTS * 3 - 2]! - p[1]!)).toBeCloseTo(name === 'upper' ? 0.45 : 0.5, 4);
  });
  it('moves without a jump at any moment', () => {
    for (let t = 0; t < 6; t += 0.002) expect(gap(shape(t), shape(t + 0.002))).toBeLessThan(0.045);
  });
  it('keeps its length', () => {
    const start = lengthOf(shape(0));
    for (let t = 0; t < 6; t += 0.05) expect(Math.abs(lengthOf(shape(t)) - start)).toBeLessThan(0.02);
  });
});

describe('rope ends', () => {
  it('the upper end whips up, then hangs almost still', () => {
    let highest = -Infinity;
    for (let t = 0; t < 1; t += 0.01) highest = Math.max(highest, upper(t)[ROPE_POINTS * 3 - 2]!);
    expect(highest).toBeGreaterThan(11 - 0.45 + 0.12);
    const rest = upper(12);
    expect(Math.abs(rest[ROPE_POINTS * 3 - 3]! - 1.4)).toBeLessThan(0.03);
    expect(rest[ROPE_POINTS * 3 - 2]).toBeCloseTo(11 - 0.45, 1);
  });
  it('the lower end never sinks into the ground', () => {
    for (let t = 0; t < 5; t += 0.02) {
      const p = lower(t, 0.72, t);
      for (let i = 0; i < ROPE_POINTS; i++) expect(p[i * 3 + 1]).toBeGreaterThan(0.02);
    }
  });
});
