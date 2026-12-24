/** Tests of the critically damped spring: same path at any frame rate, no overshoot, smooth start. */
import { describe, expect, it } from 'vitest';
import { coast, createSpring, followLag, stepSpring } from './spring';

/** Value after `seconds` when stepping at `fps` towards `goal`. */
function run(fps: number, seconds: number, goal: number): number {
  const spring = createSpring(0);
  for (let i = 0; i < Math.round(fps * seconds); i += 1) stepSpring(spring, goal, 0.4, 1 / fps);
  return spring.value;
}

describe('spring', () => {
  it('does not depend on the frame rate', () => {
    for (const seconds of [0.1, 0.5, 1]) {
      expect(run(20, seconds, 10)).toBeCloseTo(run(120, seconds, 10), 6);
    }
  });

  it('approaches without overshoot and arrives', () => {
    const spring = createSpring(0);
    for (let i = 0; i < 300; i += 1) expect(stepSpring(spring, 1, 0.4, 1 / 60)).toBeLessThanOrEqual(1 + 1e-9);
    expect(spring.value).toBeCloseTo(1, 4);
  });

  it('starts gently: the first frame moves far less than a steady pace would', () => {
    const spring = createSpring(0);
    expect(stepSpring(spring, 1, 0.4, 1 / 60)).toBeLessThan(0.01);
  });

  it('trails a steadily moving goal by the announced lag', () => {
    const spring = createSpring(0);
    let time = 0;
    for (let i = 0; i < 6000; i += 1) {
      time += 1 / 600;
      stepSpring(spring, 5 * time, 0.4, 1 / 600);
    }
    expect(time - spring.value / 5).toBeCloseTo(followLag(0.4), 2);
  });

  it('coasts to a stop in the direction it was moving', () => {
    const spring = createSpring(0);
    for (let i = 0; i < 20; i += 1) stepSpring(spring, 10, 0.4, 1 / 60);
    const goal = coast(spring, 0.4);
    let last = spring.value;
    for (let i = 0; i < 200; i += 1) {
      const next = stepSpring(spring, goal, 0.4, 1 / 60);
      expect(next).toBeGreaterThanOrEqual(last - 1e-9);
      last = next;
    }
    expect(last).toBeCloseTo(goal, 4);
  });
});
