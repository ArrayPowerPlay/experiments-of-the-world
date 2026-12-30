/**
 * Unit tests for the three auto-detected Rutherford discovery challenges.
 */
import { describe, expect, it } from 'vitest';
import type { RutherfordState } from '../types';
import {
  detectChallenges,
  isBounceChallenge,
  isCompareChallenge,
  isCountChallenge,
} from './challenges';

function baseState(overrides: Partial<RutherfordState> = {}): RutherfordState {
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

describe('Rutherford challenges', () => {
  it('returns none for the untouched initial apparatus state', () => {
    expect(detectChallenges(baseState())).toEqual([]);
  });

  it('detects bounce when backscatterCount > 0 or |lastAngleDeg| > 90', () => {
    expect(isBounceChallenge(baseState({ backscatterCount: 1 }))).toBe(true);
    expect(isBounceChallenge(baseState({ lastAngleDeg: -110 }))).toBe(true);
    expect(isBounceChallenge(baseState({ lastAngleDeg: 90 }))).toBe(false);
  });

  it('detects compare only after firing in both models', () => {
    expect(isCompareChallenge(baseState({ totalShots: 10, triedNuclear: true, triedPlum: false }))).toBe(false);
    expect(isCompareChallenge(baseState({ totalShots: 0, triedNuclear: true, triedPlum: true }))).toBe(false);
    expect(isCompareChallenge(baseState({ totalShots: 2, triedNuclear: true, triedPlum: true }))).toBe(true);
  });

  it('detects count at 100 or more total fired particles', () => {
    expect(isCountChallenge(baseState({ totalShots: 99 }))).toBe(false);
    expect(isCountChallenge(baseState({ totalShots: 100 }))).toBe(true);
  });

  it('returns all three challenges when all conditions are met', () => {
    const state = baseState({
      totalShots: 120,
      backscatterCount: 3,
      triedNuclear: true,
      triedPlum: true,
    });
    expect(detectChallenges(state)).toEqual(['bounce', 'compare', 'count']);
  });
});
