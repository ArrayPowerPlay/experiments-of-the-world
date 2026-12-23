/** Tests of the rope history kept beside the lab store. */
import { describe, expect, it } from 'vitest';
import { createLabStore } from '../../state/labStore';
import { createRopeTracker } from './ropeTracker';

/** A fresh lab at time 0.1 s with its tracker. */
function setup() {
  const store = createLabStore();
  const tracker = createRopeTracker(store, () => 777);
  store.advance(0.1);
  return { store, ropes: tracker.ropes, tracker };
}

describe('createRopeTracker', () => {
  it('remembers where, when and in which direction the blade cut', () => {
    const { store, ropes, tracker } = setup();
    tracker.aim(1, 0.3, -5);
    store.cutRopes([1]);
    expect(ropes[1]).toMatchObject({ state: 'cut', fraction: 0.3, side: -1, atS: store.now() });
    expect(ropes[0].state).toBe('whole');
  });
  it('never leaves a piece too short to see', () => {
    const { store, ropes, tracker } = setup();
    tracker.aim(0, 0, 1);
    tracker.aim(1, 1, 1);
    store.cutRopes([0, 1]);
    expect(ropes[0].fraction).toBeGreaterThan(0.1);
    expect(ropes[1].fraction).toBeLessThan(0.9);
  });
  it('tells unhooking from cutting, and is whole again after a reset', () => {
    const { store, ropes } = setup();
    store.grab(0);
    expect(ropes[0].state).toBe('unhooked');
    store.advance(0.1);
    store.letGo(0);
    expect(ropes[0]).toMatchObject({ state: 'unhooked', atS: 0.1 });
    store.reset();
    expect(ropes[0]).toMatchObject({ state: 'whole', rehungAtMs: 777 });
  });
  it('keeps the cut when a falling object is caught, and forgets an old aim', () => {
    const { store, ropes, tracker } = setup();
    tracker.aim(0, 0.2, 1);
    store.cutRopes([0]);
    store.grab(0);
    expect(ropes[0].state).toBe('cut');
    store.reset();
    store.cutRopes([0]);
    expect(ropes[0].fraction).toBe(0.45);
  });
});
