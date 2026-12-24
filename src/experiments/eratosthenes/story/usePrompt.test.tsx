/** Tests of the story's one sentence with real numbers: the sum it shows must read well for every distance, in both languages. */
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useI18n } from '../../../i18n';
import { hands } from '../scene/hands/hands';
import { eraStore } from '../state/labStore';
import { usePrompt } from './usePrompt';

/** Changes the language of the page. */
function setLanguage(language: 'en' | 'vi'): void {
  const { result } = renderHook(useI18n);
  act(() => result.current.setLanguage(language));
}

/** The sentence after the count around the Earth has ended with Alexandria at this distance. */
function resultAt(distance: number, language: 'en' | 'vi'): string {
  setLanguage(language);
  act(() => {
    hands.put('city', distance);
    hands.put('sun', 0);
    for (let i = 0; i < 70; i++) eraStore.advance(0.1);
    hands.step(1 / 60);
  });
  return renderHook(usePrompt).result.current.text;
}

afterEach(() => {
  setLanguage('en');
  act(() => eraStore.reset());
});

describe('the result', () => {
  it.each([
    [5000, '5,000 × 50 = 250,000 stadia around the Earth', '5.000 × 50 = 250.000 stadion quanh Trái Đất'],
    [3000, '3,000 × 83.3 ≈ 250,000 stadia around the Earth', '3.000 × 83,3 ≈ 250.000 stadion quanh Trái Đất'],
    // One decimal is the whole quotient here: nothing is rounded.
    [4000, '4,000 × 62.5 = 250,000 stadia around the Earth', '4.000 × 62,5 = 250.000 stadion quanh Trái Đất'],
  ])('from %d stadia says "about" only for a rounded number of slices', (distance, en, vi) => {
    expect(resultAt(distance, 'en')).toBe(en);
    expect(resultAt(distance, 'vi')).toBe(vi);
  });
});
