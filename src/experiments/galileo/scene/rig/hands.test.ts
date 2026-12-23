/** Tests of carrying objects and moving the beam through the real lab store. */
import { describe, expect, it } from 'vitest';
import { LANE_X } from '../../layout';
import { createLabStore } from '../../state/labStore';
import { createHands } from './hands';

/** A fresh lab with hands; `run` plays real time in 60 Hz frames. */
function setup() {
  const store = createLabStore();
  const hands = createHands(store);
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += 1 / 60) hands.step(1 / 60);
  };
  return { store, hands, run };
}

describe('carrying', () => {
  it('starts without a jump, follows, and falls from exactly the shown place', () => {
    const { store, hands, run } = setup();
    hands.grab(0, LANE_X[0]);
    expect(store.getState().bodies[0]).toMatchObject({ mode: 'held', heightM: 40, x: LANE_X[0] });
    hands.moveTo(0, 20, 3.2);
    run(0.3);
    const shown = store.getState().bodies[0];
    expect(shown.heightM).toBeLessThan(40);
    hands.letGo(0);
    expect(store.getState().bodies[0]).toMatchObject({ mode: 'released', heightM: shown.heightM, x: shown.x, releasedAtS: store.now() });
  });
  it('the cannonball lags behind the feather', () => {
    const { store, hands, run } = setup();
    store.setObject(1, 'feather');
    hands.grab(0, 2);
    hands.grab(1, 2);
    hands.moveTo(0, 30, 3);
    hands.moveTo(1, 30, 3);
    run(0.1);
    const [ball, feather] = store.getState().bodies;
    expect(ball.heightM).toBeGreaterThan(feather.heightM + 2);
  });
  it('never goes below the ground, even with a hard push and a long frame', () => {
    const { store, hands } = setup();
    hands.grab(0, 2);
    hands.moveTo(0, -500, 99);
    for (let i = 0; i < 20; i++) {
      hands.step(0.4);
      expect(store.getState().bodies[0].heightM).toBeGreaterThanOrEqual(0);
    }
    expect(store.getState().bodies[0]).toMatchObject({ x: 4.5 });
  });
  it('lets go of its spring when the lab is reset meanwhile', () => {
    const { store, hands, run } = setup();
    hands.grab(0, 2);
    hands.moveTo(0, 10, 4);
    store.reset();
    run(0.5);
    expect(store.getState().bodies[0]).toMatchObject({ mode: 'hanging', heightM: 40, x: LANE_X[0] });
  });
});

describe('the beam', () => {
  it('moves with inertia and arrives exactly', () => {
    const { store, hands, run } = setup();
    hands.moveBeamTo(10);
    run(0.05);
    expect(store.getState().rigHeightM).toBeGreaterThan(30);
    run(4);
    expect(store.getState().rigHeightM).toBe(10);
    expect(hands.beamTarget()).toBeNull();
  });
  it('gives way when the height is set from elsewhere', () => {
    const { store, hands, run } = setup();
    hands.moveBeamTo(10);
    run(0.1);
    store.setRigHeight(33);
    run(2);
    expect(store.getState().rigHeightM).toBe(33);
  });
});

describe('a cut while the beam is moving', () => {
  /** Modes of both bodies. */
  const modes = (store: ReturnType<typeof createLabStore>) => store.getState().bodies.map((body) => body.mode);

  it.each([
    ['in mid-glide', 12, 10 / 60],
    ['when the beam only looks still', 2, 40 / 60],
    ['before the first frame of the glide', 12, 0],
  ])('%s: both fall from the height at the cut, and the beam stops there', (_, target, seconds) => {
    const { store, hands, run } = setup();
    hands.moveBeamTo(target);
    run(seconds);
    expect(hands.beamTarget()).toBe(target);
    const heightM = store.getState().rigHeightM;
    store.cutRopes([0, 1]);
    const releasedAtS = store.now();
    expect(hands.beamTarget()).toBeNull();
    store.advance(0.1);
    run(3);
    for (const body of store.getState().bodies) expect(body).toMatchObject({ mode: 'released', heightM, releasedAtS });
    expect(store.getState().rigHeightM).toBe(heightM);
  });

  it('one rope: that body falls, the other keeps hanging level with the stopped beam', () => {
    const { store, hands, run } = setup();
    hands.moveBeamTo(12);
    run(0.15);
    const heightM = store.getState().rigHeightM;
    store.cutRopes([1]);
    run(3);
    expect(modes(store)).toEqual(['hanging', 'released']);
    expect(store.getState().bodies.map((body) => body.heightM)).toEqual([heightM, heightM]);
    expect(store.getState().rigHeightM).toBe(heightM);
  });

  it('an object let go from the hand is not hung up again', () => {
    const { store, hands, run } = setup();
    hands.grab(0, LANE_X[0]);
    hands.moveBeamTo(12);
    run(0.15);
    hands.letGo(0);
    run(3);
    expect(modes(store)).toEqual(['released', 'hanging']);
  });

  it('a glide started after a drop hangs the bodies up once; the next cut counts again', () => {
    const { store, hands, run } = setup();
    store.cutRopes([0, 1]);
    hands.moveBeamTo(20);
    expect(modes(store)).toEqual(['hanging', 'hanging']);
    run(0.1);
    store.cutRopes([0, 1]);
    run(3);
    expect(modes(store)).toEqual(['released', 'released']);
  });

  it.each([['still moving', 0.1], ['already at rest', 5]])('later moves of the same drag change nothing (beam %s); a new drag hangs up', (_, seconds) => {
    const { store, hands, run } = setup();
    const drag = {};
    hands.moveBeamTo(30, drag);
    run(seconds);
    const heightM = store.getState().rigHeightM;
    store.cutRopes([0, 1]);
    hands.moveBeamTo(25, drag);
    run(0.2);
    hands.moveBeamTo(20, drag);
    run(3);
    expect(modes(store)).toEqual(['released', 'released']);
    expect(store.getState().rigHeightM).toBe(heightM);
    hands.moveBeamTo(20, {});
    run(5);
    expect(modes(store)).toEqual(['hanging', 'hanging']);
    expect(store.getState().rigHeightM).toBe(20);
  });
});
