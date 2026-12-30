/**
 * Tests verifying that Rutherford bilingual content, sources, citations, and DeepDive values
 * are complete and consistent in both English and Vietnamese.
 */
import { describe, expect, it } from 'vitest';
import { buildDeepDive } from './deepDive';
import { formatAngleDeg, formatDecimal, formatFm } from './format';
import { SOURCES } from './sources';
import { CHANGED_WORLD, TRUE_STORY } from './story';

describe('Rutherford content sources and bilingual text', () => {
  it('provides non-empty EN/VI labels and https URLs for every source', () => {
    expect(SOURCES.length).toBeGreaterThanOrEqual(4);
    for (const source of SOURCES) {
      expect(source.id.length).toBeGreaterThan(0);
      expect(source.label.en.trim().length).toBeGreaterThan(0);
      expect(source.label.vi.trim().length).toBeGreaterThan(0);
      expect(source.url.startsWith('https://')).toBe(true);
    }
  });

  it('cites only valid source ids in TRUE_STORY and CHANGED_WORLD', () => {
    const validIds = new Set(SOURCES.map((s) => s.id));
    for (const paragraph of [...TRUE_STORY, ...CHANGED_WORLD]) {
      expect(paragraph.text.en.trim().length).toBeGreaterThan(20);
      expect(paragraph.text.vi.trim().length).toBeGreaterThan(20);
      expect(paragraph.sources?.length ?? 0).toBeGreaterThan(0);
      for (const id of paragraph.sources ?? []) {
        expect(validIds.has(id)).toBe(true);
      }
    }
  });

  it('mentions platinum ~1 in 8,000, Geiger & Marsden 1909, and Rutherford 1911', () => {
    const enStory = TRUE_STORY.map((p) => p.text.en).join(' ');
    expect(enStory).toContain('Geiger');
    expect(enStory).toContain('Marsden');
    expect(enStory).toContain('1909');
    expect(enStory).toContain('platinum');
    expect(enStory).toContain('1 in 8,000');
    expect(enStory).toContain('1911');
    expect(enStory).toContain('15-inch shell');
  });

  it('builds DeepDive with 5.5 MeV worked example (~41.4 fm) and bilingual fields', () => {
    const deep = buildDeepDive();
    expect(deep.formulas.length).toBe(2);
    for (const formula of deep.formulas) {
      expect(formula.title.en.trim().length).toBeGreaterThan(0);
      expect(formula.title.vi.trim().length).toBeGreaterThan(0);
      expect(formula.text.en.trim().length).toBeGreaterThan(0);
      expect(formula.text.vi.trim().length).toBeGreaterThan(0);
      expect(formula.symbols.length).toBeGreaterThan(0);
      for (const sym of formula.symbols) {
        expect(sym.meaning.en.trim().length).toBeGreaterThan(0);
        expect(sym.meaning.vi.trim().length).toBeGreaterThan(0);
      }
    }
    const exampleEn = deep.example.map((p) => p.text.en).join(' ');
    const exampleVi = deep.example.map((p) => p.text.vi).join(' ');
    expect(exampleEn).toContain('41.4 fm');
    expect(exampleVi).toContain('41,4 fm');
    expect(exampleEn).toContain('90°');
    expect(deep.simplifications.length).toBeGreaterThanOrEqual(3);
  });

  it('formats numbers using locale decimal markers', () => {
    expect(formatDecimal(41.4, 'en', 1)).toBe('41.4');
    expect(formatDecimal(41.4, 'vi', 1)).toBe('41,4');
    expect(formatFm(41.4, 'en')).toBe('41.4 fm');
    expect(formatAngleDeg(-90, 'en')).toBe('90°');
    expect(formatAngleDeg(0.45, 'vi')).toBe('0,45°');
  });
});
