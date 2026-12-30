/**
 * Verifies that every Mendel text entry is complete in both English and Vietnamese,
 * that every historical paragraph cites real sources in `sources.ts`, and that the
 * worked example uses Mendel's exact published counts.
 */
import { describe, expect, it } from 'vitest';
import { MENDEL_TEXTS } from '../texts';
import { buildDeepDive } from './deepDive';
import { SOURCES } from './sources';
import { CHANGED_WORLD, TRUE_STORY } from './story';

describe('mendel content completeness', () => {
  it('has non-empty EN and VI strings for every MENDEL_TEXTS key', () => {
    for (const [key, value] of Object.entries(MENDEL_TEXTS)) {
      expect(value.en.trim().length, `MENDEL_TEXTS.${key}.en`).toBeGreaterThan(0);
      expect(value.vi.trim().length, `MENDEL_TEXTS.${key}.vi`).toBeGreaterThan(0);
    }
  });

  it('has verified sources with valid https URLs and bilingual labels', () => {
    expect(SOURCES.length).toBeGreaterThanOrEqual(5);
    const ids = new Set<string>();
    for (const source of SOURCES) {
      expect(ids.has(source.id)).toBe(false);
      ids.add(source.id);
      expect(source.url.startsWith('https://')).toBe(true);
      expect(source.label.en.trim().length).toBeGreaterThan(0);
      expect(source.label.vi.trim().length).toBeGreaterThan(0);
    }
  });

  it('cites only known source IDs in TRUE_STORY and CHANGED_WORLD', () => {
    const known = new Set(SOURCES.map((s) => s.id));
    for (const paragraph of [...TRUE_STORY, ...CHANGED_WORLD]) {
      expect(paragraph.text.en.trim().length).toBeGreaterThan(0);
      expect(paragraph.text.vi.trim().length).toBeGreaterThan(0);
      const sources = paragraph.sources ?? [];
      expect(sources.length).toBeGreaterThan(0);
      for (const id of sources) {
        expect(known.has(id), `unknown source id: ${id}`).toBe(true);
      }
    }
  });

  it('includes Mendel’s exact F2 seed colour count in Dig deeper', () => {
    const deepDive = buildDeepDive();
    const enExample = deepDive.example.map((item) => item.text.en).join(' ');
    const viExample = deepDive.example.map((item) => item.text.vi).join(' ');
    expect(enExample).toContain('6,022');
    expect(enExample).toContain('2,001');
    expect(enExample).toContain('3.01');
    expect(viExample).toContain('6.022');
    expect(viExample).toContain('2.001');
    expect(viExample).toContain('3,01');
  });
});
