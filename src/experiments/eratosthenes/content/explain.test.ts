/**
 * Tests of explainMeasurement across 5,000, 3,000, and 4,000 stadia,
 * every guess option (including null), and both languages.
 */
import { describe, expect, it } from 'vitest';
import type { Language } from '../../../i18n';
import { numbersIn } from '../../../story/testing';
import { THIRD_STADIA } from '../layout';
import { readingsOf } from '../state/readings';
import { ERA_TEXTS } from '../texts';
import { explainMeasurement } from './explain';
import type { Guess } from './types';

const DISTANCES = [5000, 3000, 4000] as const;
const GUESSES: (Guess | null)[] = [null, 'whole', 'half', 'piece'];
const LANGUAGES: Language[] = ['en', 'vi'];

/** Flattens an Explanation into a single text string for assertions. */
const textOf = (distanceStadia: number, guess: Guess | null, language: Language) => {
  const result = explainMeasurement(distanceStadia, guess, language);
  return [...result.paragraphs, result.question, result.answer].join('\n');
};

describe('explainMeasurement', () => {
  it('returns readable prose without formulas or broken tokens in every case', () => {
    for (const distance of DISTANCES) {
      for (const guess of GUESSES) {
        for (const language of LANGUAGES) {
          const result = explainMeasurement(distance, guess, language);
          const full = [...result.paragraphs, result.question, result.answer].join('\n');
          expect(result.paragraphs.length).toBe(3);
          expect(result.question.trim().length).toBeGreaterThan(0);
          expect(result.answer.trim().length).toBeGreaterThan(0);
          expect(full, full).not.toMatch(/undefined|NaN|Infinity|null|\{|\}|=|×| {2}|\.\.| ,| \./);
        }
      }
    }
  });

  it('contains the exact same numbers in English and Vietnamese', () => {
    for (const distance of DISTANCES) {
      for (const guess of GUESSES) {
        const en = textOf(distance, guess, 'en');
        const vi = textOf(distance, guess, 'vi');
        expect(numbersIn(vi, 'vi'), `distance=${distance} guess=${String(guess)}`).toEqual(numbersIn(en, 'en'));
      }
    }
  });

  it('answers each guess differently and never blames the visitor', () => {
    for (const distance of DISTANCES) {
      const texts = GUESSES.map((guess) => textOf(distance, guess, 'en'));
      expect(new Set(texts).size).toBe(4);
      for (const guess of GUESSES) {
        expect(textOf(distance, guess, 'en')).not.toMatch(/\bwrong\b|mistake|incorrect/i);
        expect(textOf(distance, guess, 'vi')).not.toMatch(/đoán sai|bạn sai|nhầm/i);
      }
    }
  });

  it('uses "about"/"khoảng" before 250,000 only when the slice count is rounded', () => {
    const exact5000En = textOf(5000, null, 'en');
    const exact5000Vi = textOf(5000, null, 'vi');
    expect(exact5000En).toContain('gives 250,000 stadia.');
    expect(exact5000Vi).toContain('ra 250.000 stadion.');

    const exact4000En = textOf(4000, null, 'en');
    const exact4000Vi = textOf(4000, null, 'vi');
    expect(exact4000En).toContain('62.5');
    expect(exact4000En).toContain('gives 250,000 stadia.');
    expect(exact4000Vi).toContain('62,5');
    expect(exact4000Vi).toContain('ra 250.000 stadion.');

    const rounded3000En = textOf(3000, null, 'en');
    const rounded3000Vi = textOf(3000, null, 'vi');
    expect(rounded3000En).toContain('83.3');
    expect(rounded3000En).toContain('gives about 250,000 stadia.');
    expect(rounded3000Vi).toContain('83,3');
    expect(rounded3000Vi).toContain('ra khoảng 250.000 stadion.');
  });

  it('matches the physics readings and button names for 5,000, 3,000, and 4,000 stadia', () => {
    for (const distance of DISTANCES) {
      const readings = readingsOf({ sunAngleDeg: 0, distanceStadia: distance });
      const en = textOf(distance, 'piece', 'en');
      const vi = textOf(distance, 'piece', 'vi');

      const angleEn = Math.abs(readings.alexandriaDeg).toLocaleString('en', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
      const flatEn = Math.abs(readings.flatThirdDeg).toLocaleString('en', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
      const realEn = Math.abs(readings.thirdDeg).toLocaleString('en', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

      expect(en).toContain(distance.toLocaleString('en'));
      expect(en).toContain(`${angleEn}°`);
      expect(en).toContain(THIRD_STADIA.toLocaleString('en'));
      expect(en).toContain(`${flatEn}°`);
      expect(en).toContain(`${realEn}°`);
      expect(en).toContain(ERA_TEXTS.flatEarth.en);
      expect(en).toContain(ERA_TEXTS.addThird.en);

      expect(vi).toContain(distance.toLocaleString('vi'));
      expect(vi).toContain(THIRD_STADIA.toLocaleString('vi'));
      expect(vi).toContain(ERA_TEXTS.flatEarth.vi);
      expect(vi).toContain(ERA_TEXTS.addThird.vi);
    }
  });

  it('explains why the sticks lean on the round Earth using the toothpicks-in-an-orange image', () => {
    const en = explainMeasurement(5000, null, 'en').answer;
    const vi = explainMeasurement(5000, null, 'vi').answer;
    expect(en.toLowerCase()).toContain('toothpicks');
    expect(en.toLowerCase()).toContain('orange');
    expect(vi.toLowerCase()).toContain('tăm');
    expect(vi.toLowerCase()).toContain('cam');
  });
});
