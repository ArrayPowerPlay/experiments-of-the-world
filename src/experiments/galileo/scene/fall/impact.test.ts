/** Tests of the landing effects: strength by impact energy, and dust that starts and ends at nothing. */
import { describe, expect, it } from 'vitest';
import { EARTH, WORLDS, objectOf } from '../../physics';
import type { ObjectId } from '../../types';
import {
  DUST_LIFE_S,
  RING_LIFE_S,
  dustAlpha,
  grainAt,
  impactStrength,
  landingStyleFor,
  makeGrains,
  makePuffs,
  puffAt,
  ringAt,
} from './impact';

/** Strength of an untuned object dropped from 40 m on Earth. */
const strength = (id: ObjectId) => impactStrength(objectOf({ objectId: id, tuning: { mass: 1, size: 1 } }), 40, EARTH);

describe('impact strength', () => {
  it('ranks the objects by the energy they bring down', () => {
    const order: ObjectId[] = ['cannonball', 'basketball', 'apple', 'musketBall', 'pingPongBall', 'feather'];
    const values = order.map(strength);
    values.slice(1).forEach((value, i) => expect(value).toBeLessThan(values[i] ?? 0));
  });

  it('makes a thump, almost nothing, and only a breath', () => {
    expect(strength('cannonball')).toBeGreaterThan(0.9);
    expect(strength('cannonball')).toBeLessThanOrEqual(1);
    expect(strength('pingPongBall')).toBeLessThan(0.1);
    expect(strength('feather')).toBeLessThan(0.02);
  });

  it('grows with the drop height', () => {
    const ball = objectOf({ objectId: 'cannonball', tuning: { mass: 1, size: 1 } });
    expect(impactStrength(ball, 5, EARTH)).toBeLessThan(strength('cannonball'));
  });

  it('reflects tuned mass and size through objectOf', () => {
    const light = objectOf({ objectId: 'cannonball', tuning: { mass: 0.25, size: 1 } });
    const heavy = objectOf({ objectId: 'cannonball', tuning: { mass: 4, size: 1 } });
    expect(impactStrength(heavy, 20, WORLDS.moon)).toBeGreaterThan(impactStrength(light, 20, WORLDS.moon));
    const small = objectOf({ objectId: 'feather', tuning: { mass: 1, size: 0.5 } });
    const big = objectOf({ objectId: 'feather', tuning: { mass: 1, size: 2 } });
    expect(impactStrength(small, 20, EARTH)).toBeGreaterThan(impactStrength(big, 20, EARTH));
  });
});

describe('landingStyleFor', () => {
  it('disables floating puffs and air rings when there is no air', () => {
    expect(landingStyleFor(WORLDS.earth).hasPuffs).toBe(true);
    expect(landingStyleFor(WORLDS.mars).hasPuffs).toBe(true);
    expect(landingStyleFor(WORLDS.vacuum).hasPuffs).toBe(false);
    expect(landingStyleFor(WORLDS.moon).hasPuffs).toBe(false);
  });

  it('keeps grains almost absent in the vacuum chamber and larger/slower on the Moon', () => {
    const earth = landingStyleFor(WORLDS.earth);
    const vacuum = landingStyleFor(WORLDS.vacuum);
    const moon = landingStyleFor(WORLDS.moon);
    const mars = landingStyleFor(WORLDS.mars);
    expect(vacuum.grainAmount).toBeLessThan(0.2);
    expect(moon.grainSizeScale).toBeGreaterThan(earth.grainSizeScale);
    expect(moon.grainSpeedScale).toBeLessThan(earth.grainSpeedScale);
    expect(mars.grainColours[0]).not.toBe(moon.grainColours[0]);
    expect(mars.grainColours[0]).not.toBe(earth.grainColours[0]);
  });
});

describe('dust', () => {
  it('starts and ends at zero, is never negative, and is visible in between', () => {
    expect(dustAlpha(-0.1, 1)).toBe(0);
    expect(dustAlpha(0, 1)).toBe(0);
    expect(dustAlpha(1, 1)).toBe(0);
    expect(dustAlpha(5, 1)).toBe(0);
    let peak = 0;
    for (let t = 0; t <= 1; t += 0.01) {
      expect(dustAlpha(t, 1)).toBeGreaterThanOrEqual(0);
      peak = Math.max(peak, dustAlpha(t, 1));
    }
    expect(peak).toBeGreaterThan(0.8);
  });

  it('is a pure function of the time since landing', () => {
    const [puff] = makePuffs(3, 7);
    if (!puff) throw new Error('no puff');
    const direct = puffAt(puff, 0.5, 1, { x: 0, y: 0, z: 0, size: 0, alpha: 0 });
    const out = { x: 0, y: 0, z: 0, size: 0, alpha: 0 };
    for (let t = 0; t < 0.5; t += 0.1) puffAt(puff, t, 1, out);
    expect(puffAt(puff, 0.5, 1, out)).toEqual(direct);
  });

  it('has vanished completely at the end of its life', () => {
    for (const puff of makePuffs(30, 1)) {
      expect(puffAt(puff, DUST_LIFE_S, 1, { x: 0, y: 0, z: 0, size: 0, alpha: 0 }).alpha).toBe(0);
    }
  });

  it('lets the ring start and end invisible', () => {
    expect(ringAt(0, 1).alpha).toBe(0);
    expect(ringAt(RING_LIFE_S, 1).alpha).toBe(0);
    expect(ringAt(RING_LIFE_S * 0.3, 1).alpha).toBeGreaterThan(0.1);
    expect(ringAt(0.6, 1).radius).toBeGreaterThan(ringAt(0.2, 1).radius);
  });
});

describe('grains', () => {
  it('start at the impact, never sink into the ground, and come to rest', () => {
    for (const grain of makeGrains(24, 3)) {
      const out = { x: 0, y: 0, z: 0, turn: 0 };
      const start = { ...grainAt(grain, 0, 1, EARTH.gravity, out) };
      expect(Math.hypot(start.x, start.z)).toBeLessThan(0.5);
      for (let t = 0; t < 4; t += 0.02) expect(grainAt(grain, t, 1, EARTH.gravity, out).y).toBeGreaterThanOrEqual(0);
      const late = { ...grainAt(grain, 4, 1, EARTH.gravity, out) };
      expect(grainAt(grain, 9, 1, EARTH.gravity, out)).toEqual(late);
      expect(late.y).toBe(0);
    }
  });

  it('move without a jump, also when they hop', () => {
    for (const grain of makeGrains(24, 5)) {
      const out = { x: 0, y: 0, z: 0, turn: 0 };
      let last = { ...grainAt(grain, 0, 1, EARTH.gravity, out) };
      for (let t = 0.005; t < 3; t += 0.005) {
        const next = { ...grainAt(grain, t, 1, EARTH.gravity, out) };
        expect(Math.hypot(next.x - last.x, next.y - last.y, next.z - last.z)).toBeLessThan(0.03);
        last = next;
      }
    }
  });
});
