/**
 * Tests for the always-visible explanation generator: exact numbers, zero formulas, and guess feedback.
 */
import { describe, expect, it } from 'vitest';
import type { YoungState } from '../types';
import { buildExplanation, setupKindFor } from './explain';
import { computeFirstMinMm, computeFringeSpacingMm } from './format';

const START: YoungState = {
  wavelengthNm: 550,
  slitSeparationUm: 200,
  leftOpen: true,
  rightOpen: true,
  imagined: false,
};

describe('Young explanation builder', () => {
  it('computes exact fringe spacing and first minimum', () => {
    expect(computeFringeSpacingMm(550, 200)).toBeCloseTo(2.75, 5);
    expect(computeFirstMinMm(550)).toBeCloseTo(13.75, 5);
  });

  it('classifies all four visible states', () => {
    expect(setupKindFor(START)).toBe('fringes');
    expect(setupKindFor({ ...START, leftOpen: false })).toBe('single');
    expect(setupKindFor({ ...START, leftOpen: false, rightOpen: false })).toBe('dark');
    expect(setupKindFor({ ...START, imagined: true })).toBe('stripes');
  });

  it('quotes exact current numbers and includes no formulas in two-slit mode', () => {
    const en = buildExplanation(START, 'two', 'en');
    const allEn = en.paragraphs.join(' ');
    expect(allEn).toContain('550 nm');
    expect(allEn).toContain('200 µm');
    expect(allEn).toContain('2.75 mm');
    expect(allEn).not.toContain('cos²');
    expect(allEn).not.toContain('Δy');
    expect(en.questions.some((q) => q.question.toLowerCase().includes('darkness'))).toBe(true);

    const vi = buildExplanation(START, 'fringes', 'vi');
    expect(vi.paragraphs.join(' ')).toContain('2,75 mm');
    expect(vi.paragraphs.join(' ')).toContain('550 nm');
    expect(vi.paragraphs.join(' ')).toContain('200 µm');
  });

  it('quotes the first single-slit minimum when only one slit is open', () => {
    const en = buildExplanation({ ...START, rightOpen: false }, null, 'en');
    expect(en.paragraphs.join(' ')).toContain('13.75 mm');
    expect(en.paragraphs.join(' ')).toContain('left slit');
  });
});
