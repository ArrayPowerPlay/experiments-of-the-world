/** Tests of the rule that makes the picture less sharp on slow devices. */
import { describe, expect, it } from 'vitest';
import { createSharpness } from './sharpness';

/** Feeds `seconds` of frames of this length and returns the last sharpness asked for, or null. */
function run(sharpness: ReturnType<typeof createSharpness>, frameS: number, seconds: number): number | null {
  let last: number | null = null;
  for (let t = 0; t < seconds; t += frameS) last = sharpness.frame(frameS) ?? last;
  return last;
}

describe('createSharpness', () => {
  it('leaves a fast device alone', () => {
    expect(run(createSharpness(1.75), 1 / 60, 60)).toBeNull();
    expect(run(createSharpness(1.75), 1 / 45, 60)).toBeNull();
  });

  it('goes down in steps on a slow device and stops at 1', () => {
    const sharpness = createSharpness(1.75);
    const steps: number[] = [];
    for (let t = 0; t < 60; t += 0.05) {
      const next = sharpness.frame(0.05);
      if (next !== null) steps.push(next);
    }
    expect(steps.length).toBeGreaterThan(1);
    expect(steps).toEqual([...steps].sort((a, b) => b - a));
    expect(steps.at(-1)).toBe(1);
  });

  it('has nothing to give on a screen that is already at 1', () => {
    expect(run(createSharpness(1), 0.05, 60)).toBeNull();
  });

  it('does not judge the first seconds, in which the scene is being built', () => {
    const sharpness = createSharpness(1.75);
    expect(run(sharpness, 0.05, 3)).toBeNull();
    expect(run(sharpness, 1 / 60, 60)).toBeNull();
  });

  it('does not mind one short hitch or a tab that was hidden', () => {
    const sharpness = createSharpness(1.75);
    run(sharpness, 1 / 60, 10);
    run(sharpness, 0.05, 0.5);
    expect(sharpness.frame(30)).toBeNull();
    expect(run(sharpness, 1 / 60, 20)).toBeNull();
  });
});
