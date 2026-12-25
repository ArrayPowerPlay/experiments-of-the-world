/** Tests of the order in which the dioramas are built. */
import { expect, it } from 'vitest';
import { STOPS } from '../../catalogue';
import { nextToBuild } from './buildOrder';

it('builds the neighbours first, then the rest, each once', () => {
  const built = new Set([2]);
  const order: number[] = [];
  for (let next = nextToBuild(built, 2); next >= 0; next = nextToBuild(built, 2)) {
    built.add(next);
    order.push(next);
  }
  expect(order).toEqual([1, 3, 0, 4, 5]);
  expect(built.size).toBe(STOPS.length);
});
