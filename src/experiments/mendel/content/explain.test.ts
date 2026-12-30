/**
 * Tests the dynamic plain-language explanation builder in `explain.ts`, ensuring
 * visitor counts, parent genotypes, world mode, and guess replies appear accurately.
 */
import { describe, expect, it } from 'vitest';
import { runCross } from '../physics/genetics';
import type { MendelState } from '../types';
import { buildExplanation } from './explain';

function makeState(overrides: Partial<MendelState> = {}): MendelState {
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

describe('buildExplanation', () => {
  it('explains F1 yellow dominance with exact visitor counts', () => {
    const result = runCross('YY', 'yy', 16, 1865, false);
    const state = makeState({
      crossed: true,
      podOpen: true,
      counts: result.counts,
      seeds: result.seeds,
    });

    const expEn = buildExplanation(state, 'blend', 'en');
    const joinedEn = expEn.paragraphs.join(' ');
    expect(joinedEn).toContain('16 yellow');
    expect(joinedEn).toContain('0 green');
    expect(joinedEn).toContain('paint');
    expect(expEn.questions).toHaveLength(2);

    const expVi = buildExplanation(state, 'blend', 'vi');
    expect(expVi.paragraphs.join(' ')).toContain('16 hạt vàng');
    expect(expVi.paragraphs.join(' ')).toContain('0 hạt xanh');
  });

  it('explains F2 green reappearance with observed ratio', () => {
    const result = runCross('Yy', 'Yy', 64, 1865, false);
    const state = makeState({
      parentA: 'Yy',
      parentB: 'Yy',
      batchSize: 64,
      generation: 'F2',
      crossed: true,
      podOpen: true,
      counts: result.counts,
      seeds: result.seeds,
    });

    const expEn = buildExplanation(state, 'hide', 'en');
    const joinedEn = expEn.paragraphs.join(' ');
    expect(joinedEn).toContain(`${result.counts.yellow} yellow`);
    expect(joinedEn).toContain(`${result.counts.green} green`);
    expect(joinedEn).toContain('64 total');
  });

  it('reports blended counts in imagined paint mode', () => {
    const result = runCross('YY', 'yy', 16, 1865, true);
    const state = makeState({
      imagined: true,
      crossed: true,
      podOpen: true,
      counts: result.counts,
      seeds: result.seeds,
    });

    const expEn = buildExplanation(state, null, 'en');
    expect(expEn.paragraphs.join(' ')).toContain('16 blended');
    expect(expEn.paragraphs.join(' ')).toContain('imagined blending-paint world');
  });
});
