/** Checks that the drawn sticks really cast the calculated shadow, that rays and wedge end where they must, and the triangle budget. */
import { describe, expect, it } from 'vitest';
import type { BufferGeometry } from 'three';
import { STICK, WELL, shadowTip, sunDirection } from '../../layout';
import { wellLitDepth } from '../../physics';
import { wellRayEnd } from './lightPath';
import { HALF_DEPTH, RIDGE_RULES_FROM_DEG, createPoint, createShaft } from './stickShape';
import { createArc, createBeyond, createFoot, createSpikes, createStand } from './sunShape';
import { createFanGeometry } from './wedge';

/** All corners of a shape. */
function cornersOf(geometry: BufferGeometry): [number, number, number][] {
  const at = geometry.getAttribute('position');
  return Array.from({ length: at.count }, (_, i) => [at.getX(i), at.getY(i), at.getZ(i)]);
}
/** Triangles of a shape. */
const triangles = (geometry: BufferGeometry): number => (geometry.index?.count ?? geometry.getAttribute('position').count) / 3;

const stick = [...cornersOf(createShaft()), ...cornersOf(createPoint())];
const LEVEL = { x: 0, y: 0, tiltRad: 0 };

describe('the drawn stick', () => {
  it('casts a shadow that ends exactly at shadowTip, towards both sides', () => {
    for (let deg = RIDGE_RULES_FROM_DEG; deg <= 45; deg += 0.1) {
      const slope = Math.tan((deg * Math.PI) / 180);
      expect(Math.max(...stick.map(([x, y]) => x + y * slope))).toBeCloseTo(-shadowTip(LEVEL, deg)[0], 6);
      expect(Math.min(...stick.map(([x, y]) => x - y * slope))).toBeCloseTo(-shadowTip(LEVEL, -deg)[0], 6);
    }
  });
  it('ends in a ridge at the full height and stays in the empty lane', () => {
    expect(Math.max(...stick.map(([, y]) => y))).toBeCloseTo(STICK.height, 6);
    expect(stick.filter(([, y]) => y > STICK.height - 1e-6).every(([x]) => Math.abs(x) < 1e-9)).toBe(true);
    expect(HALF_DEPTH).toBeLessThan(0.5);
  });
});

describe('the ray in the well', () => {
  it('goes through the middle of the mouth in the direction of the sun and never deeper than light can reach', () => {
    for (let sun = -30; sun <= 10; sun += 0.5) {
      const [x, y] = wellRayEnd(sun);
      const [dx, dy] = sunDirection(sun);
      expect((WELL.x - x) * dy - (0 - y) * dx).toBeCloseTo(0, 12);
      expect(Math.abs(x - WELL.x)).toBeLessThanOrEqual(WELL.width / 2 + 1e-12);
      expect(-y).toBeLessThanOrEqual(wellLitDepth(WELL.depth, WELL.width, sun) + 1e-12);
    }
  });
  it('falls straight onto the water at noon', () => {
    expect(wellRayEnd(0)).toEqual([WELL.x, -(WELL.depth - WELL.waterDepth)]);
  });
});

it('keeps all parts of the sun within 15,000 triangles', () => {
  const ball = 48 * 32 * 2;
  const wedges = 4 * (triangles(createFanGeometry(true)) + triangles(createFanGeometry(false)));
  const rest = [createArc(), createBeyond(), createFoot(), createSpikes(), createStand()].reduce((sum, shape) => sum + triangles(shape), 0);
  const sticks = 3 * (triangles(createShaft()) + triangles(createPoint()));
  expect(ball + wedges + rest + sticks).toBeLessThan(15_000);
});
