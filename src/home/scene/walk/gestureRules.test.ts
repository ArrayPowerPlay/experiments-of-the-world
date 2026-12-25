/** Tests of the rules that turn wheel and drag into stops. */
import { describe, expect, it } from 'vitest';
import { WheelGate, handPlace, stopAfterDrag } from './gestureRules';

/** Feeds wheel events every 16 ms (or `everyMs`) and returns the sum of the steps. */
function feed(gate: WheelGate, sizes: readonly number[], startMs = 0, everyMs = 16): number {
  return sizes.reduce((steps, size, i) => steps + gate.push(size, startMs + i * everyMs), 0);
}
/** A trackpad swipe: quick rise, then a long tail of inertia. */
const SWIPE = [2, 8, 20, 38, 50, 46, ...Array.from({ length: 70 }, (_, i) => 44 * 0.94 ** i)];

describe('wheel', () => {
  it('goes one stop for one notch of a mouse wheel', () => {
    expect(feed(new WheelGate(), [100])).toBe(1);
    expect(feed(new WheelGate(), [-100])).toBe(-1);
  });

  it('goes one stop for a trackpad swipe with its whole tail', () => {
    expect(feed(new WheelGate(), SWIPE)).toBe(1);
    expect(feed(new WheelGate(), SWIPE.map((size) => -size))).toBe(-1);
  });

  it('goes on for a second swipe inside the tail of the first', () => {
    const gate = new WheelGate();
    expect(feed(gate, SWIPE.slice(0, 45))).toBe(1);
    expect(feed(gate, SWIPE, 45 * 16)).toBe(1);
  });

  it('turns back at once when the direction changes', () => {
    const gate = new WheelGate();
    expect(feed(gate, SWIPE.slice(0, 20))).toBe(1);
    expect(feed(gate, SWIPE.map((size) => -size), 20 * 16)).toBe(-1);
  });

  it('keeps walking, stop by stop, while a wheel is turned steadily', () => {
    const steps = feed(new WheelGate(), Array<number>(30).fill(100), 0, 80);
    expect(steps).toBeGreaterThanOrEqual(3);
    expect(steps).toBeLessThanOrEqual(5);
  });

  it('ignores a trembling finger', () => {
    expect(feed(new WheelGate(), [1, -1, 2, 1, -2, 1])).toBe(0);
  });
});

describe('letting go after a drag', () => {
  /** A drag that began while the row stood still at `goal`. */
  const fromRest = (goal: number, to: number, speed: number) => stopAfterDrag({ goal, from: goal, to, speed }, 5);

  it('stays after a small move and goes on after a clear one', () => {
    expect(fromRest(2, 2.08, 0)).toBe(2);
    expect(fromRest(2, 2.24, 0)).toBe(3);
    expect(fromRest(2, 1.76, 0)).toBe(1);
  });
  it('takes a short quick swipe as one stop', () => {
    expect(fromRest(2, 2.05, 1.2)).toBe(3);
    expect(fromRest(2, 1.95, -1.2)).toBe(1);
  });
  it('takes one swipe across a whole phone as one stop, however quick', () => {
    expect(fromRest(2, 2.85, 12)).toBe(3);
    expect(fromRest(2, 1.15, -12)).toBe(1);
  });
  it('stays when the hand turned back at the end', () => {
    expect(fromRest(2, 2.3, -1.2)).toBe(2);
  });
  it('follows a long drag over several stops, and stays in the row', () => {
    expect(fromRest(0, 2.4, 0)).toBe(2);
    expect(fromRest(5, 5.2, 2)).toBe(5);
    expect(fromRest(0, -0.2, -2)).toBe(0);
  });
  it('adds a second swipe to a walk that has only begun', () => {
    expect(stopAfterDrag({ goal: 1, from: 0.1, to: 0.5, speed: 0 }, 5)).toBe(2);
    expect(stopAfterDrag({ goal: 1, from: 0.6, to: 1, speed: 2 }, 5)).toBe(2);
    expect(stopAfterDrag({ goal: 3, from: 3.9, to: 3.5, speed: -2 }, 5)).toBe(2);
  });
  it('turns a walk round when the hand pulls the other way, and lets it go on after a mere touch', () => {
    expect(stopAfterDrag({ goal: 1, from: 0.6, to: 0.3, speed: -2 }, 5)).toBe(0);
    expect(stopAfterDrag({ goal: 1, from: 0.2, to: 0.25, speed: 0 }, 5)).toBe(1);
  });
});

describe('the end of the row', () => {
  it('gives way less and less, without a kink', () => {
    expect(handPlace(3.3, 5)).toBe(3.3);
    expect(handPlace(5.0001, 5)).toBeCloseTo(5.0001, 5);
    expect(handPlace(9, 5)).toBeLessThan(5.25);
    expect(handPlace(-4, 5)).toBeGreaterThan(-0.25);
  });
});
