/** Tests of the closed fall formulas, including an independent numerical check. */
import { describe, expect, it } from 'vitest';
import type { DropObject, ObjectId, World } from '../types';
import { EARTH, OBJECTS, fallDistance, fallSpeed, fallTime, terminalSpeed } from './index';

const VACUUM: World = { ...EARTH, airDensity: 0 };
const ALL = Object.values(OBJECTS);

/** Relative difference between two numbers. */
function relativeError(actual: number, expected: number): number {
  return Math.abs(actual - expected) / Math.abs(expected);
}

/** Independent check: integrates dv/dt = g − k·v² with small Runge–Kutta steps. */
function integrate(object: DropObject, world: World, seconds: number): { distance: number; speed: number } {
  const k = (world.airDensity * object.dragCoefficient * object.areaM2) / (2 * object.massKg);
  const acceleration = (v: number) => world.gravity - k * v * v;
  const steps = 20000;
  const dt = seconds / steps;
  let distance = 0;
  let v = 0;
  for (let i = 0; i < steps; i += 1) {
    const a1 = acceleration(v);
    const v2 = v + (a1 * dt) / 2;
    const a2 = acceleration(v2);
    const v3 = v + (a2 * dt) / 2;
    const a3 = acceleration(v3);
    const v4 = v + a3 * dt;
    distance += (dt * (v + 2 * v2 + 2 * v3 + v4)) / 6;
    v += (dt * (a1 + 2 * a2 + 2 * a3 + acceleration(v4))) / 6;
  }
  return { distance, speed: v };
}

describe('vacuum', () => {
  it('follows h = ½gt² for every object', () => {
    for (const object of ALL) {
      expect(terminalSpeed(object, VACUUM)).toBe(Infinity);
      expect(fallDistance(object, VACUUM, 2)).toBeCloseTo(19.62, 10);
      expect(fallSpeed(object, VACUUM, 2)).toBeCloseTo(19.62, 10);
      expect(fallTime(object, VACUUM, 45)).toBeCloseTo(Math.sqrt(90 / 9.81), 12);
    }
  });

  it('is the limit of ever thinner air, without losing precision', () => {
    for (const airDensity of [1e-6, 1e-12, 1e-18, 1e-300]) {
      const thin = { ...EARTH, airDensity };
      for (const object of ALL) {
        const allowed = airDensity * 1e4 + 1e-12;
        expect(relativeError(fallTime(object, thin, 45), fallTime(object, VACUUM, 45))).toBeLessThan(allowed);
        expect(relativeError(fallDistance(object, thin, 3), fallDistance(object, VACUUM, 3))).toBeLessThan(allowed);
      }
    }
  });
});

describe('air', () => {
  it('uses vt² = 2mg / (ρ·Cd·A)', () => {
    const object: DropObject = { ...OBJECTS.apple, massKg: 1, areaM2: 0.02, dragCoefficient: 0.5 };
    expect(terminalSpeed(object, EARTH)).toBeCloseTo(Math.sqrt(19.62 / 0.01225), 10);
  });

  it('agrees with an independent numerical integration', () => {
    for (const object of ALL) {
      for (const seconds of [0.1, 1, 3]) {
        const reference = integrate(object, EARTH, seconds);
        expect(relativeError(fallDistance(object, EARTH, seconds), reference.distance)).toBeLessThan(1e-6);
        expect(relativeError(fallSpeed(object, EARTH, seconds), reference.speed)).toBeLessThan(1e-6);
      }
    }
  });

  it('is slower than vacuum and never beats terminal speed', () => {
    for (const object of ALL) {
      expect(fallTime(object, EARTH, 45)).toBeGreaterThan(fallTime(object, VACUUM, 45));
      expect(fallSpeed(object, EARTH, 1000)).toBeLessThanOrEqual(terminalSpeed(object, EARTH));
    }
  });

  it('keeps a very light object at terminal speed almost from the start', () => {
    const speck: DropObject = { ...OBJECTS.feather, massKg: 1e-9 };
    const vt = terminalSpeed(speck, EARTH);
    expect(relativeError(fallTime(speck, EARTH, 45), 45 / vt)).toBeLessThan(1e-3);
    expect(fallSpeed(speck, EARTH, 1)).toBeCloseTo(vt, 10);
  });
});

describe('extreme and edge values', () => {
  it('goes back and forth between height and time, from a hair to far beyond exp/cosh overflow', () => {
    for (const object of ALL) {
      for (const heightM of [1e-12, 1e-6, 0.001, 0.5, 2, 45, 1e4, 1e7]) {
        const seconds = fallTime(object, EARTH, heightM);
        expect(Number.isFinite(seconds)).toBe(true);
        expect(relativeError(fallDistance(object, EARTH, seconds), heightM)).toBeLessThan(1e-9);
      }
    }
  });

  it('matches the vacuum time for a very small height', () => {
    expect(relativeError(fallTime(OBJECTS.feather, EARTH, 1e-8), Math.sqrt(2e-8 / 9.81))).toBeLessThan(1e-6);
  });

  it('is at rest at the start and before it, and needs no time for no height', () => {
    for (const world of [EARTH, VACUUM]) {
      for (const t of [0, -1]) {
        expect(fallDistance(OBJECTS.apple, world, t)).toBe(0);
        expect(fallSpeed(OBJECTS.apple, world, t)).toBe(0);
        expect(fallTime(OBJECTS.apple, world, t)).toBe(0);
      }
    }
  });

  it('always moves down as time passes', () => {
    for (const object of ALL) {
      let previous = 0;
      for (let t = 0.01; t < 60; t += 0.01) {
        const distance = fallDistance(object, EARTH, t);
        expect(distance).toBeGreaterThan(previous);
        previous = distance;
      }
    }
  });
});

describe('what Galileo is about', () => {
  it('lands the heavier of two equal-size balls first in air, together in vacuum', () => {
    const light: DropObject = { ...OBJECTS.cannonball, massKg: 0.5 };
    const heavy: DropObject = { ...OBJECTS.cannonball, massKg: 5 };
    expect(fallTime(heavy, EARTH, 45)).toBeLessThan(fallTime(light, EARTH, 45));
    expect(fallTime(heavy, VACUUM, 45)).toBe(fallTime(light, VACUUM, 45));
  });

  it('orders the real objects as expected from 45 m', () => {
    const order: ObjectId[] = ['cannonball', 'musketBall', 'apple', 'basketball', 'pingPongBall', 'feather'];
    const times = order.map((id) => fallTime(OBJECTS[id], EARTH, 45));
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });
});
