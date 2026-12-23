/** Checks that work cut into small steps gives the same result as work done in one go. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { advance, finish, type Steps } from './steps';
import { paintBall, type Painter } from './surface';

/** Counts to `end`, one per step, and returns the sum. */
function* sum(end: number): Steps<number> {
  let total = 0;
  for (let i = 1; i <= end; i += 1) { total += i; yield; }
  return total;
}
const painter: Painter = (x, y, z, out) => { out.r = Math.abs(x); out.g = Math.abs(y); out.b = Math.abs(z); out.roughness = 0.5; out.height = x * y; };

afterEach(() => vi.restoreAllMocks());

describe('steps', () => {
  it('stops when the time is used up and carries on from the same place', () => {
    let clock = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => (clock += 1));
    const work = sum(100);
    expect(advance(work, 5).done).toBe(false);
    let calls = 1, step = advance(work, 5);
    for (; !step.done; step = advance(work, 5)) calls += 1;
    expect(calls).toBeGreaterThan(5);
    expect(step.value).toBe(5050);
  });
  it('can be finished at once after a slow start', () => {
    const work = sum(100);
    advance(work, 0);
    expect(finish(work)).toBe(5050);
  });
  it('paints exactly the same picture in small steps', () => {
    const whole = finish(paintBall(32, painter));
    const work = paintBall(32, painter);
    let step = advance(work, 0);
    while (!step.done) step = advance(work, 0);
    for (const name of ['map', 'normalMap', 'roughnessMap'] as const) expect(step.value[name].image.data).toEqual(whole[name].image.data);
  });
});

describe('prepareObject', () => {
  it('builds an object bit by bit, and objectParts takes over half-way', async () => {
    vi.resetModules();
    const { objectParts, prepareObject } = await import('./library');
    expect(prepareObject('musketBall', 0)).toBe(false);
    const parts = objectParts('musketBall');
    expect(parts.solid).toHaveLength(1);
    expect(prepareObject('musketBall', 0)).toBe(true);
    expect(objectParts('musketBall')).toBe(parts);
    let calls = 0;
    while (!prepareObject('feather', 0)) calls += 1;
    expect(calls).toBeGreaterThan(100);
  });
});
