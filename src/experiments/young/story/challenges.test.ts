/**
 * Unit tests for automatic challenge detection on the Young double-slit bench.
 */
import { describe, expect, it } from 'vitest';
import type { YoungState } from '../types';
import {
  detectChallenges,
  isDoubleChallenge,
  isVanishChallenge,
  isWidestChallenge,
} from './challenges';

const START: YoungState = {
  wavelengthNm: 550,
  slitSeparationUm: 200,
  leftOpen: true,
  rightOpen: true,
  imagined: false,
};

describe('Young challenge detectors', () => {
  it('completes none at the starting state', () => {
    expect(detectChallenges(START)).toEqual([]);
  });

  it('detects vanish when exactly one slit is open in real mode', () => {
    expect(isVanishChallenge({ ...START, leftOpen: false })).toBe(true);
    expect(isVanishChallenge({ ...START, rightOpen: false })).toBe(true);
    expect(isVanishChallenge({ ...START, leftOpen: false, rightOpen: false })).toBe(false);
    expect(isVanishChallenge({ ...START, leftOpen: false, imagined: true })).toBe(false);
  });

  it('detects double when fringe spacing is at least twice the starting 2.75 mm', () => {
    expect(isDoubleChallenge({ ...START, slitSeparationUm: 100 })).toBe(true);
    expect(isDoubleChallenge({ ...START, wavelengthNm: 680, slitSeparationUm: 120 })).toBe(true);
    expect(isDoubleChallenge({ ...START, slitSeparationUm: 180 })).toBe(false);
    expect(isDoubleChallenge({ ...START, slitSeparationUm: 100, imagined: true })).toBe(false);
  });

  it('detects widest when red light (>= 630 nm) shines through both slits in real mode', () => {
    expect(isWidestChallenge({ ...START, wavelengthNm: 630 })).toBe(true);
    expect(isWidestChallenge({ ...START, wavelengthNm: 680 })).toBe(true);
    expect(isWidestChallenge({ ...START, wavelengthNm: 620 })).toBe(false);
    expect(isWidestChallenge({ ...START, wavelengthNm: 680, leftOpen: false })).toBe(false);
  });
});
