/**
 * Integrity checks for the Young lesson's bilingual texts, sources, and "Dig deeper" content.
 */
import { describe, expect, it } from 'vitest';
import type { Localized } from '../../../i18n';
import { YOUNG_TEXTS } from '../texts';
import { buildDeepDive } from './deepDive';
import { SOURCES } from './sources';
import { CHANGED_WORLD, TRUE_STORY } from './story';
import { CHALLENGES, STORY_TEXTS } from '../story/texts';

describe('Young bilingual texts and sources', () => {
  it('has non-empty EN and VI entries in YOUNG_TEXTS and STORY_TEXTS', () => {
    const tables: readonly Record<string, Localized>[] = [YOUNG_TEXTS, STORY_TEXTS];
    for (const table of tables) {
      for (const [key, entry] of Object.entries(table)) {
        expect(entry.en.trim(), `${key}.en`).not.toBe('');
        expect(entry.vi.trim(), `${key}.vi`).not.toBe('');
      }
    }
  });

  it('has non-empty EN and VI task and found text for every challenge', () => {
    for (const [id, entry] of Object.entries(CHALLENGES)) {
      expect(entry.task.en.trim(), `${id}.task.en`).not.toBe('');
      expect(entry.task.vi.trim(), `${id}.task.vi`).not.toBe('');
      expect(entry.found.en.trim(), `${id}.found.en`).not.toBe('');
      expect(entry.found.vi.trim(), `${id}.found.vi`).not.toBe('');
    }
  });

  it('gives every source an https URL and maintains two-way citation parity with story.ts', () => {
    const ids = new Set(SOURCES.map((s) => s.id));
    const citedIds = new Set<string>();
    expect(ids.size).toBe(SOURCES.length);
    for (const source of SOURCES) {
      expect(source.url).toMatch(/^https:\/\//);
      expect(source.label.en.trim()).not.toBe('');
      expect(source.label.vi.trim()).not.toBe('');
    }
    for (const paragraph of [...TRUE_STORY, ...CHANGED_WORLD]) {
      expect(paragraph.text.en.trim()).not.toBe('');
      expect(paragraph.text.vi.trim()).not.toBe('');
      expect(paragraph.sources?.length ?? 0).toBeGreaterThan(0);
      for (const id of paragraph.sources ?? []) {
        expect(ids.has(id), `unknown source id: ${id}`).toBe(true);
        citedIds.add(id);
      }
    }
    for (const source of SOURCES) {
      expect(citedIds.has(source.id), `uncited source id: ${source.id}`).toBe(true);
    }
  });

  it('includes the worked example result 2.75 mm / 2,75 mm in Dig deeper', () => {
    const deep = buildDeepDive();
    expect(deep.formulas.map((f) => f.id)).toEqual(['intensity', 'spacing']);
    expect(deep.example.some((p) => p.text.en.includes('2.75 mm'))).toBe(true);
    expect(deep.example.some((p) => p.text.vi.includes('2,75 mm'))).toBe(true);
    expect(deep.simplifications.length).toBeGreaterThanOrEqual(3);
  });
});
