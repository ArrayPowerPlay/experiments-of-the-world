/**
 * Tests for Eratosthenes scene layout and geometry helpers.
 * Verifies that scene coordinates match the physics shadow angles and sun direction.
 */
import { describe, expect, it } from 'vitest';
import {
  BACK_STAGE,
  DISTANCE_RANGE,
  EARTH_CENTER_Y,
  EARTH_RADIUS,
  EARTH_STADIA,
  FLAT_SUN_HEIGHT_STADIA,
  FLOOR,
  SHADOW_LANE_Z,
  SLAB,
  STICK,
  FLAT_STAGE,
  SUN,
  SUN_RANGE,
  SYENE,
  TABLE_Y,
  THIRD_BLOCK,
  THIRD_PLACE,
  THIRD_STADIA,
  WELL,
  distanceAt,
  placeOnEarth,
  shadowTip,
  stickTop,
  sunAngleAt,
  sunDirection,
  sunPlace,
  thirdPlaceAt,
} from './layout';
import { shadowAngleRound, shadowLength } from './physics';

/** Angle in degrees at the stick top from `-up` toward `(tip - top)` along local north. */
function angleFromVertical(
  tiltRad: number,
  top: readonly [number, number, number],
  tip: readonly [number, number, number],
): number {
  const downX = Math.sin(tiltRad);
  const downY = -Math.cos(tiltRad);
  const northX = -Math.cos(tiltRad);
  const northY = -Math.sin(tiltRad);
  const dx = tip[0] - top[0];
  const dy = tip[1] - top[1];
  const alongNorth = dx * northX + dy * northY;
  const alongDown = dx * downX + dy * downY;
  return (Math.atan2(alongNorth, alongDown) * 180) / Math.PI;
}

describe('layout constants', () => {
  it('matches the plan table values', () => {
    expect(EARTH_STADIA).toBe(250_000);
    expect(THIRD_STADIA).toBe(25_000);
    expect(SUN_RANGE).toEqual({ min: -30, max: 10, start: -22, minWithThird: -4 });
    expect(DISTANCE_RANGE).toEqual({ min: 3000, max: 7000, step: 100, start: 5000 });
    expect(SYENE).toEqual({ x: 3.5, y: 0, z: 0 });
    expect(EARTH_RADIUS).toBeCloseTo(55.70423008216337, 10);
    expect(EARTH_CENTER_Y).toBeCloseTo(-EARTH_RADIUS, 12);
    expect(TABLE_Y).toBe(-4.2);
    expect(SLAB).toEqual({ xMin: -9.6, xMax: 7.4, zMin: -3.2, zMax: 2.0, tableY: -4.2 });
    expect(STICK.height).toBe(3.2);
    expect(STICK.diameter).toBe(0.09);
    expect(STICK.z).toBe(0);
    expect(WELL).toEqual({ x: 3.5, z: 2.0, width: 0.7, depth: 3.3, waterDepth: 0.35 });
    expect(SUN).toEqual({ radius: 0.5, arcRadius: 6.4, z: 0 });
    expect(THIRD_PLACE.x).toBe(-11.0);
    expect(THIRD_PLACE.y).toBe(-0.6);
    expect(THIRD_PLACE.tiltRad).toBeCloseTo((36 * Math.PI) / 180, 12);
    expect(BACK_STAGE.z).toBe(-4.3);
    expect(BACK_STAGE.discCenter).toEqual({ x: -0.4, y: 3.3 });
    expect(BACK_STAGE.discRadius).toBe(2.6);
    expect(SHADOW_LANE_Z).toEqual({ min: -0.5, max: 0.5 });
  });
});

describe('placeOnEarth', () => {
  it('places Syene at (3.5, 0) with zero tilt', () => {
    const syene = placeOnEarth(0);
    expect(syene.x).toBeCloseTo(3.5, 10);
    expect(syene.y).toBeCloseTo(0, 10);
    expect(syene.tiltRad).toBe(0);
  });

  it('places Alexandria (5,000 stadia) near (-3.48, -0.44) tilted by 7.2 degrees', () => {
    const alex = placeOnEarth(5000);
    expect(alex.x).toBeCloseTo(-3.4816, 3);
    expect(alex.y).toBeCloseTo(-0.4392, 3);
    expect(alex.tiltRad).toBeCloseTo((7.2 * Math.PI) / 180, 12);
  });

  it('covers the adjustable range from 3,000 to 7,000 stadia', () => {
    expect(placeOnEarth(3000).x).toBeCloseTo(-0.696, 2);
    expect(placeOnEarth(7000).x).toBeCloseTo(-6.25, 2);
  });

  it('keeps every placed point on the Earth circle of radius R around (3.5, -R)', () => {
    for (const d of [0, 3000, 5000, 7000, 25_000]) {
      const p = placeOnEarth(d);
      const dx = p.x - SYENE.x;
      const dy = p.y - EARTH_CENTER_Y;
      expect(Math.hypot(dx, dy)).toBeCloseTo(EARTH_RADIUS, 9);
    }
  });
});

describe('sunDirection', () => {
  it('returns (-sin s, cos s, 0) as a unit vector', () => {
    for (const s of [-30, -22, -4, 0, 7.2, 10]) {
      const [x, y, z] = sunDirection(s);
      const rad = (s * Math.PI) / 180;
      expect(x).toBeCloseTo(-Math.sin(rad), 12);
      expect(y).toBeCloseTo(Math.cos(rad), 12);
      expect(z).toBe(0);
      expect(Math.hypot(x, y, z)).toBeCloseTo(1, 12);
    }
  });
});

describe('shadowTip matches physics readings', () => {
  it('gives an angle equal to shadowAngleRound within 1e-9 and aligns with sunDirection', () => {
    const suns = [-30, -22, -12, -4, 0, 4.32, 7.2, 10];
    const distances = [0, 3000, 4200, 5000, 6100, 7000, THIRD_STADIA];

    for (const sun of suns) {
      const dir = sunDirection(sun);
      for (const dist of distances) {
        const place = dist === THIRD_STADIA ? THIRD_PLACE : placeOnEarth(dist);
        const angle = shadowAngleRound(dist, EARTH_STADIA, sun);
        const tip = shadowTip(place, angle);
        const top: readonly [number, number, number] = [
          place.x - Math.sin(place.tiltRad) * STICK.height,
          place.y + Math.cos(place.tiltRad) * STICK.height,
          STICK.z,
        ];

        // 1. Angle at the stick top equals physics angle within 1e-9 degrees.
        expect(angleFromVertical(place.tiltRad, top, tip)).toBeCloseTo(angle, 9);

        // 2. Ray from tip through top points along sunDirection within 1e-9.
        const rx = top[0] - tip[0];
        const ry = top[1] - tip[1];
        const rLen = Math.hypot(rx, ry);
        expect(rx / rLen).toBeCloseTo(dir[0], 9);
        expect(ry / rLen).toBeCloseTo(dir[1], 9);
        expect(tip[2]).toBe(0);
      }
    }
  });

  it('gives shadow lengths matching the plan for third city at noon', () => {
    const roundTip = shadowTip(THIRD_PLACE, 36);
    const flatTip = shadowTip(THIRD_PLACE, 32.28);
    expect(Math.hypot(roundTip[0] - THIRD_PLACE.x, roundTip[1] - THIRD_PLACE.y)).toBeCloseTo(
      shadowLength(STICK.height, 36),
      9,
    );
    expect(Math.hypot(roundTip[0] - THIRD_PLACE.x, roundTip[1] - THIRD_PLACE.y)).toBeCloseTo(2.32, 2);
    expect(Math.hypot(flatTip[0] - THIRD_PLACE.x, flatTip[1] - THIRD_PLACE.y)).toBeCloseTo(2.02, 2);
  });
});

describe('places under the pointer', () => {
  it('finds the distance of any point above or below a place on the ground', () => {
    for (const distance of [0, 3000, 5230, 7000]) {
      const { x, y, tiltRad } = placeOnEarth(distance);
      for (const height of [-1, 0, 2]) {
        expect(distanceAt(x - Math.sin(tiltRad) * height, y + Math.cos(tiltRad) * height)).toBeCloseTo(distance, 6);
      }
    }
  });

  it('finds the angle of the sun ball and of every point on the same ray', () => {
    for (const angle of [-30, -22, 0, 7.2, 10]) {
      const [x, y] = sunPlace(angle);
      expect(Math.hypot(x - SYENE.x, y)).toBeCloseTo(SUN.arcRadius, 12);
      expect(sunAngleAt(x, y)).toBeCloseTo(angle, 9);
      expect(sunAngleAt((x + SYENE.x) / 2, y / 2)).toBeCloseTo(angle, 9);
    }
  });

  it('stays on the side of the pointer when it goes below the ground', () => {
    expect(sunAngleAt(SYENE.x + 4, -3)).toBeLessThan(-45);
    expect(sunAngleAt(SYENE.x - 4, -3)).toBeGreaterThan(45);
    expect(sunAngleAt(SYENE.x, -3)).toBe(0);
  });
});

describe('stone floors', () => {
  it('hold every shadow the visitor can make', () => {
    for (const distance of [0, DISTANCE_RANGE.min, DISTANCE_RANGE.max]) {
      expect(shadowLength(STICK.height, shadowAngleRound(distance, EARTH_STADIA, SUN_RANGE.min))).toBeLessThan(FLOOR.north - 0.15);
      expect(-shadowLength(STICK.height, shadowAngleRound(distance, EARTH_STADIA, SUN_RANGE.max))).toBeLessThan(FLOOR.south - 0.15);
    }
    expect(shadowLength(STICK.height, shadowAngleRound(THIRD_STADIA, EARTH_STADIA, SUN_RANGE.minWithThird))).toBeLessThan(THIRD_BLOCK.north - 0.3);
  });

  it('of the two cities never touch each other, the edge of the slab or the well', () => {
    expect(placeOnEarth(DISTANCE_RANGE.min).x + FLOOR.south).toBeLessThan(SYENE.x - FLOOR.north);
    expect(placeOnEarth(DISTANCE_RANGE.max).x - FLOOR.north).toBeGreaterThan(SLAB.xMin);
    expect(FLOOR.halfDepth).toBeLessThan(WELL.z - WELL.width / 2);
  });

  it('puts the top of a stick at its height above the foot, along the local "up"', () => {
    const [x, y, z] = stickTop(placeOnEarth(0));
    expect([x, y, z]).toEqual([SYENE.x, STICK.height, 0]);
    expect(stickTop(THIRD_PLACE)[0]).toBeCloseTo(THIRD_PLACE.x - STICK.height * Math.sin((36 * Math.PI) / 180), 12);
  });
});

describe('things that come and go', () => {
  it('slides the third city to its place without turning it', () => {
    expect(thirdPlaceAt(1)).toEqual(THIRD_PLACE);
    expect(thirdPlaceAt(0)).toEqual({ ...THIRD_PLACE, x: THIRD_PLACE.x + THIRD_BLOCK.awayX });
  });

  it('puts the sun of the flat world at the height the readings use', () => {
    expect(FLAT_STAGE.sunHeight).toBeCloseTo(FLAT_SUN_HEIGHT_STADIA / BACK_STAGE.flatStadiaPerUnit, 12);
  });
});
