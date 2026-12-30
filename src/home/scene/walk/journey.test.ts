/** Tests of the walk along the row and of the flight into a diorama. */
import { describe, expect, it } from 'vitest';
import { FLIGHT_S, Journey, type JourneyWish } from './journey';

const FRAME_S = 1 / 60;
/** A wish without hand, flight or need for calm. */
const wish = (goal: number, change: Partial<JourneyWish> = {}): JourneyWish => ({ goal, entering: false, calm: false, ...change });

/** Steps for some seconds and returns every position on the way. */
function run(journey: Journey, wanted: JourneyWish, seconds: number, frameS = FRAME_S): number[] {
  return Array.from({ length: Math.round(seconds / frameS) }, () => {
    journey.step(frameS, wanted);
    return journey.position;
  });
}

describe('walking', () => {
  it('arrives exactly, without passing the goal and without turning back', () => {
    const journey = new Journey(0);
    const path = run(journey, wish(1), 5);
    path.forEach((x, i) => expect(x).toBeGreaterThanOrEqual(path[i - 1] ?? 0));
    expect(Math.max(...path)).toBeLessThanOrEqual(1);
    expect(journey.position).toBe(1);
    expect(journey.speed).toBe(0);
  });

  it('starts softly: it needs a moment to gather speed, and is nearly there after a good second', () => {
    const journey = new Journey(0);
    const path = run(journey, wish(1), 1.8);
    expect(path[2]).toBeLessThan(0.002);
    expect(path.at(-1)).toBeGreaterThan(0.95);
  });

  it('never jumps in speed, also when the goal changes half way', () => {
    const journey = new Journey(0);
    const speeds: number[] = [];
    for (let i = 0; i < 240; i++) {
      journey.step(FRAME_S, wish(i < 30 ? 3 : 1));
      speeds.push(journey.speed);
    }
    speeds.forEach((v, i) => expect(Math.abs(v - (speeds[i - 1] ?? 0))).toBeLessThan(0.35));
  });

  it('takes the same path at 10 and at 120 frames per second', () => {
    const slow = new Journey(0);
    const fast = new Journey(0);
    run(slow, wish(2), 0.8, 0.1);
    run(fast, wish(2), 0.8, 1 / 120);
    expect(slow.position).toBeCloseTo(fast.position, 2);
  });

  it('rises once on a long walk instead of bobbing at every stop, and is down again at the end', () => {
    const journey = new Journey(0);
    const heights: number[] = [];
    for (let i = 0; i < 480; i++) {
      journey.step(FRAME_S, wish(5));
      heights.push(journey.lift);
    }
    const top = heights.indexOf(Math.max(...heights));
    expect(heights[top]).toBeGreaterThan(0.7);
    heights.slice(1, top).forEach((h, i) => expect(h).toBeGreaterThanOrEqual(heights[i]! - 1e-9));
    heights.slice(top + 1).forEach((h, i) => expect(h).toBeLessThanOrEqual(heights[top + i]! + 1e-9));
    expect(heights.at(-1)).toBeLessThan(0.001);
  });
});

describe('the hand', () => {
  it('leads the row, and letting go does not make it leap', () => {
    const journey = new Journey(1);
    journey.hold(1);
    for (let i = 1; i <= 30; i++) {
      journey.hold(1 + i * 0.01);
      journey.step(FRAME_S, wish(1));
    }
    const { position, speed } = journey;
    expect(position).toBeGreaterThan(1.2);
    journey.letGo();
    journey.step(FRAME_S, wish(2));
    expect(Math.abs(journey.position - position - speed * FRAME_S)).toBeLessThan(0.01);
    run(journey, wish(2), 5);
    expect(journey.position).toBe(2);
  });
});

describe('the flight', () => {
  it('starts and ends at rest and takes its time', () => {
    const journey = new Journey(1);
    const shares: number[] = [];
    for (let i = 0; i < FLIGHT_S / FRAME_S + 2; i++) {
      journey.step(FRAME_S, wish(1, { entering: true }));
      shares.push(journey.flight);
    }
    expect(shares[1]).toBeLessThan(0.001);
    expect(shares.at(-1)).toBe(1);
    shares.forEach((share, i) => expect(share).toBeGreaterThanOrEqual(shares[i - 1] ?? 0));
    expect(shares.findIndex((share) => share === 1) * FRAME_S).toBeCloseTo(FLIGHT_S, 1);
  });

  it('is left out when the visitor asked for less motion', () => {
    const journey = new Journey(1);
    journey.step(FRAME_S, wish(1, { entering: true, calm: true }));
    expect(journey.flight).toBe(0);
    expect(journey.arrived).toBe(true);
  });

  it('flies smoothly back out from an experiment when started at the end of a flight', () => {
    const journey = new Journey(1, true);
    expect(journey.flight).toBe(1);
    const shares: number[] = [];
    for (let i = 0; i < FLIGHT_S / FRAME_S + 2; i++) {
      journey.step(FRAME_S, wish(1, { entering: false }));
      shares.push(journey.flight);
    }
    expect(shares[1]).toBeGreaterThan(0.999);
    expect(shares.at(-1)).toBe(0);
    shares.forEach((share, i) => expect(share).toBeLessThanOrEqual(shares[i - 1] ?? 1));
  });

  it('snaps back to the row at once when returning with less motion', () => {
    const journey = new Journey(1, true);
    journey.step(FRAME_S, wish(1, { entering: false, calm: true }));
    expect(journey.flight).toBe(0);
  });
});

describe('less motion', () => {
  it('changes the stop behind a short fade, never sliding', () => {
    const journey = new Journey(0);
    const seen = new Set<number>();
    let darkest = 1;
    for (let i = 0; i < 60; i++) {
      const before = journey.position;
      const veiled = journey.opacity;
      journey.step(FRAME_S, wish(2, { calm: true }));
      if (journey.position !== before) expect(veiled).toBeLessThan(0.15);
      seen.add(journey.position);
      darkest = Math.min(darkest, journey.opacity);
      expect(journey.lift).toBe(0);
    }
    expect([...seen]).toEqual([0, 2]);
    expect(darkest).toBeLessThan(0.05);
    expect(journey.opacity).toBe(1);
  });
});
