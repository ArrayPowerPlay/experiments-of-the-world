/**
 * Tests for the plain-language explanation builder in `explain.ts`.
 */
import { describe, expect, it } from 'vitest';
import type { RutherfordState } from '../types';
import { buildExplanation } from './explain';

function makeState(overrides: Partial<RutherfordState> = {}): RutherfordState {
  return {
    model: 'nuclear',
    impactParam: 0.35,
    energyMev: 5.5,
    burstSize: 20,
    zoomAtomic: false,
    seed: 1909,
    shotSeq: 0,
    totalShots: 0,
    straightCount: 0,
    deflectedCount: 0,
    backscatterCount: 0,
    lastAngleDeg: null,
    lastShotAt: null,
    triedNuclear: false,
    triedPlum: false,
    flashes: [],
    tracks: [],
    ...overrides,
  };
}

describe('buildExplanation', () => {
  it('guides the visitor when zero shots have been fired (EN and VI)', () => {
    const en = buildExplanation(makeState(), null, 'en');
    const vi = buildExplanation(makeState(), null, 'vi');
    expect(en.paragraphs.join(' ')).toContain('not fired');
    expect(vi.paragraphs.join(' ')).toContain('chưa bắn');
    expect(en.questions.length).toBe(2);
    expect(vi.questions.length).toBe(2);
  });

  it('uses exact live counts and avoids formulas in prose', () => {
    const state = makeState({
      totalShots: 120,
      straightCount: 100,
      deflectedCount: 15,
      backscatterCount: 5,
      lastAngleDeg: 142.3,
      triedNuclear: true,
    });
    const en = buildExplanation(state, 'bounce', 'en');
    const combined = en.paragraphs.join(' ');
    expect(combined).toContain('120');
    expect(combined).toContain('100');
    expect(combined).toContain('15');
    expect(combined).toContain('5');
    expect(combined).toContain('142°');
    expect(combined).not.toContain('tan(');
    expect(combined).not.toContain('sin⁴');
  });

  it('explains the imagined plum-pudding world clearly', () => {
    const state = makeState({
      model: 'plum',
      totalShots: 20,
      straightCount: 20,
      lastAngleDeg: 0.3,
      triedPlum: true,
    });
    const en = buildExplanation(state, 'all', 'en');
    const vi = buildExplanation(state, 'bounce', 'vi');
    expect(en.paragraphs.join(' ').toLowerCase()).toContain('plum-pudding');
    expect(vi.paragraphs.join(' ').toLowerCase()).toContain('pudding mận');
  });
});
