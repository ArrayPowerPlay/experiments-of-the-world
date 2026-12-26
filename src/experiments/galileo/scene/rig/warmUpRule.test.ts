/** Tests of the rule that lets background painting run or makes it wait. */
import { describe, expect, it } from 'vitest';
import { DEFAULT_TUNING, EARTH, momentAt } from '../../physics';
import type { BodyState, LabState, ObjectId } from '../../types';
import { isBusy } from './warmUpRule';

const hanging: BodyState = { lane: 1, objectId: 'musketBall', tuning: DEFAULT_TUNING, mode: 'hanging', heightM: 40, x: 2.6, releasedAtS: null };
/** Lane 0 dropped from 40 m at lab time 10. */
const dropped = (objectId: ObjectId): BodyState => ({ lane: 0, objectId, tuning: DEFAULT_TUNING, mode: 'released', heightM: 40, x: 1.4, releasedAtS: 10 });
/** A lab with `body` in lane 0 and something hanging in lane 1. */
const lab = (body: BodyState, more: Partial<LabState> = {}): LabState => ({
  world: EARTH, rigHeightM: 40, bodies: [body, hanging], speed: 1, paused: false, replays: 0, ...more,
});
/** Lab time of first contact. */
const landing = (body: BodyState): number => momentAt(body, EARTH, 10).landsAtS!;

describe('isBusy', () => {
  it('is free while both objects hang', () => {
    expect(isBusy(lab({ ...hanging, lane: 0 }), 5)).toBe(false);
  });
  it('waits while an object is held, even when paused', () => {
    const held: BodyState = { ...hanging, lane: 0, mode: 'held' };
    expect(isBusy(lab(held), 100)).toBe(true);
    expect(isBusy(lab(held, { paused: true }), 100)).toBe(true);
  });
  it('waits during an ordinary fall and just after the impact, then goes on although the object still lies there', () => {
    const ball = dropped('cannonball');
    expect(isBusy(lab(ball), 11)).toBe(true);
    expect(isBusy(lab(ball), landing(ball) - 0.01)).toBe(true);
    expect(isBusy(lab(ball), landing(ball) + 0.9)).toBe(true);
    expect(isBusy(lab(ball), landing(ball) + 1.1)).toBe(false);
    expect(isBusy(lab(ball), landing(ball) + 500)).toBe(false);
  });
  it('waits for either lane', () => {
    const ball = dropped('cannonball');
    expect(isBusy({ ...lab(ball), bodies: [hanging, ball] }, 11)).toBe(true);
  });
  it('goes on after a few seconds of a long fall, but still waits for its landing', () => {
    const feather = dropped('feather');
    expect(isBusy(lab(feather), 13)).toBe(true);
    expect(isBusy(lab(feather), 14.5)).toBe(false);
    expect(isBusy(lab(feather), landing(feather) + 0.5)).toBe(true);
    expect(isBusy(lab(feather), landing(feather) + 1.5)).toBe(false);
  });
  it('does not wait for the last little bounces of a basketball', () => {
    const ball = dropped('basketball');
    const nowS = landing(ball) + 1.5;
    expect(momentAt(ball, EARTH, nowS).speedMps).toBeGreaterThan(0);
    expect(isBusy(lab(ball), nowS)).toBe(false);
  });
  it('waits for the bounces after a short drop', () => {
    const ball: BodyState = { ...dropped('basketball'), heightM: 3 };
    const nowS = landing(ball) + 1.5;
    expect(nowS - 10).toBeLessThan(4);
    expect(isBusy(lab(ball), nowS)).toBe(true);
  });
  it('counts real seconds in slow motion', () => {
    const ball = dropped('cannonball');
    expect(isBusy(lab(ball, { speed: 0.1 }), 10.3)).toBe(true);
    expect(isBusy(lab(ball, { speed: 0.1 }), 10.5)).toBe(false);
  });
  it('is free while a fall is paused, because nothing moves', () => {
    expect(isBusy(lab(dropped('cannonball'), { paused: true }), 11)).toBe(false);
  });
});
