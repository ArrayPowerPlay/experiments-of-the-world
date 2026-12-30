/**
 * Tests for the pure Newton challenge detection functions.
 */
import { describe, expect, it } from 'vitest';
import { traceLight } from '../physics';
import type { NewtonState } from '../types';
import {
  detectChallenges,
  isLeastDeviationChallenge,
  isSingleColourChallenge,
  isWhiteAgainChallenge,
} from './challenges';

const BASE: NewtonState = {
  glass: 'flint',
  prismTurnDeg: 0,
  board: false,
  boardNm: 540,
  second: false,
  imagined: false,
};

describe('Newton challenges', () => {
  it('detects making the colours white again only in the real world', () => {
    const white = { ...BASE, board: false, second: true };
    expect(isWhiteAgainChallenge(white, traceLight(white))).toBe(true);
    expect(isWhiteAgainChallenge({ ...white, imagined: true }, traceLight({ ...white, imagined: true }))).toBe(false);
    expect(isWhiteAgainChallenge(BASE, traceLight(BASE))).toBe(false);
  });

  it('detects isolating one colour and sending it through the second prism', () => {
    const single = { ...BASE, board: true, second: true, boardNm: 650 };
    expect(isSingleColourChallenge(single, traceLight(single))).toBe(true);
    expect(isSingleColourChallenge({ ...single, imagined: true }, traceLight({ ...single, imagined: true }))).toBe(false);
    expect(isSingleColourChallenge({ ...single, second: false }, traceLight({ ...single, second: false }))).toBe(false);
  });

  it('detects least deviation only after turning away first', () => {
    expect(isLeastDeviationChallenge(BASE, traceLight(BASE), false)).toBe(false);
    expect(isLeastDeviationChallenge(BASE, traceLight(BASE), true)).toBe(true);
    expect(isLeastDeviationChallenge({ ...BASE, prismTurnDeg: 8 }, traceLight({ ...BASE, prismTurnDeg: 8 }), true)).toBe(false);
  });

  it('aggregates multiple active challenges', () => {
    const white = { ...BASE, board: false, second: true };
    expect(detectChallenges(white, traceLight(white), true)).toEqual(['white', 'minDev']);
  });
});
