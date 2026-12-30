/**
 * Unit tests for the Mendel discovery challenge detectors (`disappear`, `reappear`, `ratio`).
 */
import { describe, expect, it } from 'vitest';
import { runCross } from '../physics/genetics';
import type { MendelState } from '../types';
import { detectChallenges } from './challenges';

function baseState(overrides: Partial<MendelState> = {}): MendelState {
  return {
    parentA: 'YY',
    parentB: 'yy',
    batchSize: 16,
    seed: 1865,
    generation: 'F1',
    imagined: false,
    crossed: false,
    podOpen: false,
    counts: { yellow: 0, green: 0, blended: 0, total: 0 },
    seeds: [],
    history: [],
    crossCount: 0,
    pollinateAt: null,
    podOpenAt: null,
    ...overrides,
  };
}

describe('mendel challenges', () => {
  it('completes disappear when YY × yy is opened in real mode with 0 green seeds', () => {
    const res = runCross('YY', 'yy', 16, 1865, false);
    const state = baseState({
      crossed: true,
      podOpen: true,
      counts: res.counts,
      seeds: res.seeds,
    });
    expect(detectChallenges(state)).toEqual(['disappear']);
  });

  it('does not complete disappear in imagined blending-paint mode', () => {
    const res = runCross('YY', 'yy', 16, 1865, true);
    const state = baseState({
      imagined: true,
      crossed: true,
      podOpen: true,
      counts: res.counts,
      seeds: res.seeds,
    });
    expect(detectChallenges(state)).toEqual([]);
  });

  it('completes reappear and ratio for Yy × Yy with 64 seeds in real mode', () => {
    const res = runCross('Yy', 'Yy', 64, 1865, false);
    expect(res.counts.green).toBeGreaterThan(0);
    const state = baseState({
      parentA: 'Yy',
      parentB: 'Yy',
      batchSize: 64,
      generation: 'F2',
      crossed: true,
      podOpen: true,
      counts: res.counts,
      seeds: res.seeds,
    });
    expect(detectChallenges(state)).toContain('reappear');
    expect(detectChallenges(state)).toContain('ratio');
  });

  it('keeps disappear completed via history after moving to F2', () => {
    const f2 = runCross('Yy', 'Yy', 16, 1865, false);
    const state = baseState({
      parentA: 'Yy',
      parentB: 'Yy',
      generation: 'F2',
      crossed: true,
      podOpen: true,
      counts: f2.counts,
      seeds: f2.seeds,
      history: [
        {
          generation: 'F1',
          parentA: 'YY',
          parentB: 'yy',
          yellow: 16,
          green: 0,
          blended: 0,
          total: 16,
        },
      ],
    });
    expect(detectChallenges(state)).toEqual(['disappear', 'reappear']);
  });
});
