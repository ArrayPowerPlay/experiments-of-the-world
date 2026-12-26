/** Tests of the story's one sentence with real numbers: the sum it shows must read well for every distance, in both languages. */
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useI18n } from '../../../i18n';
import { EARTH_STADIA, THIRD_STADIA } from '../layout';
import { hands } from '../scene/hands/hands';
import { eraStore } from '../state/labStore';
import { promptKindOf, usePrompt } from './usePrompt';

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
  act(() => {
    eraStore.reset();
    hands.step(1 / 60);
  });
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

describe('promptKindOf ordering', () => {
  it('prefers the flat Earth comparison when flat Earth is on', () => {
    expect(promptKindOf({ flat: true, third: true, counted: true, atNoon: true })).toBe('flatThree');
    expect(promptKindOf({ flat: true, third: false, counted: true, atNoon: true })).toBe('flatTwo');
  });

  it('keeps leading a visitor who has the result to the sum even if the third city is present', () => {
    expect(promptKindOf({ flat: false, third: true, counted: true, atNoon: true })).toBe('result');
    expect(promptKindOf({ flat: false, third: false, counted: true, atNoon: true })).toBe('result');
  });

  it('explains why the third city leans when on the round Earth before counting finishes', () => {
    expect(promptKindOf({ flat: false, third: true, counted: false, atNoon: false })).toBe('thirdRound');
    expect(promptKindOf({ flat: false, third: true, counted: false, atNoon: true })).toBe('thirdRound');
  });
});

describe('third city explanations', () => {
  it('shows the leaning angle derived from THIRD_STADIA / EARTH_STADIA on round Earth', () => {
    const angle = Math.round((THIRD_STADIA / EARTH_STADIA) * 360);
    setLanguage('en');
    act(() => {
      eraStore.setFlat(false);
      eraStore.setThird(true);
    });
    expect(renderHook(usePrompt).result.current).toEqual({
      kind: 'thirdRound',
      text: `It leans by ${angle}° because it is 1/10 of the way round the Earth from Syene.`,
    });

    setLanguage('vi');
    expect(renderHook(usePrompt).result.current).toEqual({
      kind: 'thirdRound',
      text: `Nó nghiêng ${angle}° vì cách Syene 1/10 vòng Trái Đất.`,
    });
  });

  it('adds why the shadows differ on flat Earth with the third city', () => {
    setLanguage('en');
    act(() => {
      hands.put('sun', 0);
      eraStore.setFlat(true);
      eraStore.setThird(true);
      hands.step(1 / 60);
    });
    expect(renderHook(usePrompt).result.current.text).toBe(
      'Flat Earth says 32.3°. The real shadow is 36.0°, because the ground curves.',
    );

    setLanguage('vi');
    expect(renderHook(usePrompt).result.current.text).toBe(
      'Trái Đất phẳng đoán 32,3°. Bóng thật là 36,0°, vì mặt đất cong.',
    );
  });
});
