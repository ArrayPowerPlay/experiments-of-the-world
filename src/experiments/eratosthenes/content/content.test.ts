/**
 * Tests of the Eratosthenes fixed lesson texts: both languages complete with identical numbers,
 * sources verified against docs/sources.md and all used, and dig-deeper examples matching the physics.
 */
import { describe, expect, it } from 'vitest';
import notes from '../../../../docs/sources.md?raw';
import type { Localized } from '../../../i18n';
import { countWords, numbersIn } from '../../../story/testing';
import { EARTH_STADIA, FLAT_SUN_HEIGHT_STADIA } from '../layout';
import { flatSunHeight } from '../physics';
import { readingsOf } from '../state/readings';
import { deepDiveFor } from './deepDive';
import { SOURCES } from './sources';
import { CHANGED_WORLD, TRUE_STORY } from './story';

const DISTANCES = [5000, 3000, 4000] as const;
const STORY_PARAGRAPHS = [...TRUE_STORY, ...CHANGED_WORLD];

/** Collects all localized strings inside a deep dive for a given distance. */
function textsOfDeepDive(distanceStadia: number): Localized[] {
  const dive = deepDiveFor(distanceStadia);
  return [
    ...dive.example.map((paragraph) => paragraph.text),
    ...dive.simplifications.map((paragraph) => paragraph.text),
    ...dive.formulas.flatMap((formula) => [
      formula.title,
      formula.text,
      ...formula.symbols.map((symbol) => symbol.meaning),
    ]),
  ];
}

/** Total English word count across a list of paragraphs. */
const wordsOf = (paragraphs: readonly { text: Localized }[]) =>
  paragraphs.reduce((sum, paragraph) => sum + countWords(paragraph.text.en), 0);

describe('Eratosthenes story texts', () => {
  it('exist in both languages with the same numbers', () => {
    const texts: Localized[] = [
      ...STORY_PARAGRAPHS.map((paragraph) => paragraph.text),
      ...DISTANCES.flatMap((distance) => textsOfDeepDive(distance)),
    ];
    for (const text of texts) {
      expect(text.en.trim().length).toBeGreaterThan(0);
      expect(text.vi.trim().length).toBeGreaterThan(0);
      expect(numbersIn(text.vi, 'vi'), text.vi).toEqual(numbersIn(text.en, 'en'));
    }
  });

  it('are long enough to inform and short enough to read comfortably', () => {
    expect(wordsOf(TRUE_STORY)).toBeGreaterThanOrEqual(120);
    expect(wordsOf(TRUE_STORY)).toBeLessThanOrEqual(240);
    expect(wordsOf(CHANGED_WORLD)).toBeGreaterThanOrEqual(60);
    expect(wordsOf(CHANGED_WORLD)).toBeLessThanOrEqual(150);
  });
});

describe('Eratosthenes sources', () => {
  it('have unique ids, both labels, and https links listed in docs/sources.md', () => {
    expect(SOURCES.length).toBeGreaterThan(0);
    expect(new Set(SOURCES.map((source) => source.id)).size).toBe(SOURCES.length);
    for (const source of SOURCES) {
      expect(source.label.en.trim().length).toBeGreaterThan(0);
      expect(source.label.vi.trim().length).toBeGreaterThan(0);
      expect(source.url).toMatch(/^https:\/\//);
      expect(notes, source.id).toContain(source.url);
    }
  });

  it('are named by every paragraph of story.ts, exist, and are all used', () => {
    for (const paragraph of STORY_PARAGRAPHS) {
      expect(paragraph.sources?.length).toBeGreaterThan(0);
    }
    const used = new Set(STORY_PARAGRAPHS.flatMap((paragraph) => paragraph.sources ?? []));
    expect([...used].sort()).toEqual(SOURCES.map((source) => source.id).sort());
  });
});

describe('deepDiveFor', () => {
  it('has the three formulas with the required symbols', () => {
    const dive = deepDiveFor(5000);
    expect(dive.formulas.map((formula) => formula.id)).toEqual(['circumference', 'shadow', 'flatSun']);

    const byId = Object.fromEntries(dive.formulas.map((formula) => [formula.id, formula]));
    expect(byId.circumference?.symbols.map((symbol) => symbol.symbol)).toEqual(['C', 'D', 'α']);
    expect(byId.shadow?.symbols.map((symbol) => symbol.symbol)).toEqual(['s', 'L', 'α']);
    expect(byId.flatSun?.symbols.map((symbol) => symbol.symbol)).toEqual(['H', 'D', 'α']);

    const allSymbols = new Set(dive.formulas.flatMap((formula) => formula.symbols.map((symbol) => symbol.symbol)));
    expect([...allSymbols].sort()).toEqual(['C', 'D', 'H', 'L', 's', 'α'].sort());
  });

  it('explains why the two angles are equal and includes the simplifications', () => {
    const dive = deepDiveFor(5000);
    const shadowTextEn = dive.formulas.find((formula) => formula.id === 'shadow')?.text.en ?? '';
    const shadowTextVi = dive.formulas.find((formula) => formula.id === 'shadow')?.text.vi ?? '';
    expect(shadowTextEn.toLowerCase()).toContain('alternate');
    expect(shadowTextVi.toLowerCase()).toContain('so le trong');

    const simpEn = dive.simplifications.map((paragraph) => paragraph.text.en).join(' ');
    expect(simpEn).toContain('250,000');
    expect(simpEn.toLowerCase()).toContain('too small');
    expect(simpEn.toLowerCase()).toContain('well');
    expect(simpEn.toLowerCase()).toContain('noon');
    expect(simpEn.toLowerCase()).toContain('little north');
    expect(simpEn).toContain('3°');
    expect(simpEn).not.toContain('1° north');
  });

  it('gives sums that a reader with a calculator gets too', () => {
    for (const distanceStadia of [3000, 3700, 4000, 5000, 7000]) {
      const [sum] = deepDiveFor(distanceStadia).example;
      const [, d, alpha, c] = /C = ([\d,]+) × 360° \/ ([\d.]+)° = ([\d,]+) stadia/.exec(sum!.text.en) ?? [];
      const read = (text = '') => Number(text.replaceAll(',', ''));
      expect((read(d) * 360) / read(alpha), sum!.text.en).toBeCloseTo(read(c), 6);
    }
  });

  it('puts the exact physics numbers into the example for 5,000, 3,000 and 4,000 stadia', () => {
    for (const distanceStadia of DISTANCES) {
      const readings = readingsOf({ sunAngleDeg: 0, distanceStadia });
      const dive = deepDiveFor(distanceStadia);
      const exampleEn = dive.example.map((paragraph) => paragraph.text.en).join(' ');
      const exampleVi = dive.example.map((paragraph) => paragraph.text.vi).join(' ');

      const distanceEn = distanceStadia.toLocaleString('en');
      const angleEn = Math.abs(readings.alexandriaDeg).toLocaleString('en', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 3,
      });
      const sharePct = Math.round(readings.alexandriaShadowShare * 100);
      const heightStadia = Math.round(flatSunHeight(distanceStadia, Math.abs(readings.alexandriaDeg)) ?? 0);
      const heightEn = heightStadia.toLocaleString('en');

      expect(exampleEn).toContain(distanceEn);
      expect(exampleEn).toContain(`${angleEn}°`);
      expect(exampleEn).toContain(`${sharePct}%`);
      expect(exampleEn).toContain(EARTH_STADIA.toLocaleString('en'));
      expect(exampleEn).toContain(heightEn);

      // Check kilometre conversion figures (157.5 m and 185 m, polar circumference 40,008 km).
      expect(exampleEn).toContain('39,375 km');
      expect(exampleEn).toContain('46,250 km');
      expect(exampleEn).toContain('40,008 km');

      expect(numbersIn(exampleVi, 'vi')).toEqual(numbersIn(exampleEn, 'en'));
    }

    // For 5,000 stadia, the computed flat-Earth sun height matches FLAT_SUN_HEIGHT_STADIA.
    const defaultHeight = Math.round(flatSunHeight(5000, 7.2) ?? 0);
    expect(defaultHeight).toBe(Math.round(FLAT_SUN_HEIGHT_STADIA));
  });
});
