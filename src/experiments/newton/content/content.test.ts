/**
 * Tests for Newton fixed story texts, sources, and "Dig deeper" content.
 * Verifies both languages have matching numbers, all sources are cited, and physics values match.
 */
import { describe, expect, it } from 'vitest';
import type { Localized } from '../../../i18n';
import { countWords, numbersIn } from '../../../story/testing';
import { FAN } from '../layout';
import { deepDiveFor } from './deepDive';
import { SOURCES } from './sources';
import { CHANGED_WORLD, TRUE_STORY } from './story';

const STORY_PARAGRAPHS = [...TRUE_STORY, ...CHANGED_WORLD];

/** Collects all localized strings inside a deep dive for a given glass. */
function textsOfDeepDive(glass: 'crown' | 'flint'): Localized[] {
  const dive = deepDiveFor(glass);
  return [
    ...dive.example.map((p) => p.text),
    ...dive.simplifications.map((p) => p.text),
    ...dive.formulas.flatMap((f) => [f.title, f.text, ...f.symbols.map((s) => s.meaning)]),
  ];
}

const wordsOf = (paragraphs: readonly { text: Localized }[]) =>
  paragraphs.reduce((sum, p) => sum + countWords(p.text.en), 0);

describe('Newton story texts', () => {
  it('exist in both languages with the same numbers', () => {
    const texts: Localized[] = [
      ...STORY_PARAGRAPHS.map((p) => p.text),
      ...textsOfDeepDive('crown'),
      ...textsOfDeepDive('flint'),
    ];
    for (const text of texts) {
      expect(text.en.trim().length).toBeGreaterThan(0);
      expect(text.vi.trim().length).toBeGreaterThan(0);
      // Vietnamese writes months with digits ("tháng 3"); strip month labels before comparing factual numbers.
      const viWithoutMonths = text.vi.replace(/tháng\s+(?:1[0-2]|[1-9])\b/gi, 'tháng');
      expect(numbersIn(viWithoutMonths, 'vi'), text.vi).toEqual(numbersIn(text.en, 'en'));
    }
  });

  it('are informative and concise', () => {
    expect(wordsOf(TRUE_STORY)).toBeGreaterThanOrEqual(120);
    expect(wordsOf(TRUE_STORY)).toBeLessThanOrEqual(320);
    expect(wordsOf(CHANGED_WORLD)).toBeGreaterThanOrEqual(60);
    expect(wordsOf(CHANGED_WORLD)).toBeLessThanOrEqual(200);
  });

  it('mark disputed details clearly', () => {
    const allEn = TRUE_STORY.map((p) => p.text.en).join(' ').toLowerCase();
    expect(allEn).toContain('disputed');
    expect(allEn).toContain('stourbridge');
    expect(allEn).toContain('woolsthorpe');
    expect(allEn).toContain('hooke');
  });
});

describe('Newton sources', () => {
  it('have unique ids, both labels, and https links', () => {
    expect(SOURCES.length).toBeGreaterThan(0);
    expect(new Set(SOURCES.map((s) => s.id)).size).toBe(SOURCES.length);
    for (const source of SOURCES) {
      expect(source.label.en.trim().length).toBeGreaterThan(0);
      expect(source.label.vi.trim().length).toBeGreaterThan(0);
      expect(source.url).toMatch(/^https:\/\//);
    }
  });

  it('are cited by every paragraph and all used', () => {
    for (const paragraph of STORY_PARAGRAPHS) {
      expect(paragraph.sources?.length).toBeGreaterThan(0);
    }
    const used = new Set(STORY_PARAGRAPHS.flatMap((p) => p.sources ?? []));
    expect([...used].sort()).toEqual(SOURCES.map((s) => s.id).sort());
  });
});

describe('deepDiveFor', () => {
  it('includes Snell law and minimum deviation formulas with symbols', () => {
    const dive = deepDiveFor('flint');
    expect(dive.formulas.map((f) => f.id)).toEqual(['snell', 'minDeviation']);
    const byId = Object.fromEntries(dive.formulas.map((f) => [f.id, f]));
    expect(byId.snell?.symbols.map((s) => s.symbol)).toEqual(['n_1', 'n_2', 'θ_1', 'θ_2']);
    expect(byId.minDeviation?.symbols.map((s) => s.symbol)).toEqual(['n', 'A', 'δ']);
  });

  it('mentions FAN scaling, simplified second prism, and indigo', () => {
    const simpEn = deepDiveFor('crown').simplifications.map((p) => p.text.en).join(' ');
    expect(simpEn).toContain(`${FAN} times wider`);
    expect(simpEn.toLowerCase()).toContain('two boards');
    expect(simpEn.toLowerCase()).toContain('lens');
    expect(simpEn.toLowerCase()).toContain('indigo');
  });

  it('uses different refractive indices for crown and flint glass', () => {
    const crownExample = deepDiveFor('crown').example[0]?.text.en ?? '';
    const flintExample = deepDiveFor('flint').example[0]?.text.en ?? '';
    expect(crownExample).toContain('N-BK7');
    expect(flintExample).toContain('F2');
    expect(crownExample).not.toEqual(flintExample);
  });

  it('does not use outdated switch names Real world or Thế giới thật', () => {
    const allTexts: Localized[] = [
      ...STORY_PARAGRAPHS.map((p) => p.text),
      ...textsOfDeepDive('crown'),
      ...textsOfDeepDive('flint'),
    ];
    for (const text of allTexts) {
      expect(text.en).not.toContain('Real world');
      expect(text.vi).not.toContain('Thế giới thật');
    }
  });
});
