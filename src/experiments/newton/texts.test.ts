/**
 * Tests for Newton localized label data.
 * Verifies every entry has non-empty English and Vietnamese text with matching placeholders
 * and uses the exact header switch labels.
 */
import { describe, expect, it } from 'vitest';
import { NEWTON_TEXTS } from './texts';

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? '').sort();
}

describe('NEWTON_TEXTS', () => {
  it('has non-empty en and vi text with matching placeholders for every key', () => {
    for (const [key, value] of Object.entries(NEWTON_TEXTS)) {
      expect(value.en.trim().length, `${key}.en`).toBeGreaterThan(0);
      expect(value.vi.trim().length, `${key}.vi`).toBeGreaterThan(0);
      expect(placeholders(value.vi), `${key} placeholders`).toEqual(placeholders(value.en));
    }
  });

  it('uses exact header switch names and avoids Real world / Thế giới thật', () => {
    expect(NEWTON_TEXTS.switchReal.en).toBe('Reality');
    expect(NEWTON_TEXTS.switchReal.vi).toBe('Thực tế');
    expect(NEWTON_TEXTS.switchImagined.en).toBe('What people believed');
    expect(NEWTON_TEXTS.switchImagined.vi).toBe('Người xưa tưởng');
    for (const [key, value] of Object.entries(NEWTON_TEXTS)) {
      expect(value.en, `${key}.en`).not.toContain('Real world');
      expect(value.vi, `${key}.vi`).not.toContain('Thế giới thật');
    }
  });
});
