/**
 * Number and genotype formatting helpers for the Mendel and the Peas lesson.
 * Produces clean English (`.` decimal) and Vietnamese (`,` decimal) strings.
 */
import type { Language } from '../../../i18n';
import type { Genotype, TraitCounts } from '../types';

/** Formats a numeric ratio (e.g. `3.01`) using the active language's decimal separator. */
export function formatRatio(value: number, language: Language, decimals = 2): string {
  const fixed = value.toFixed(decimals);
  return language === 'vi' ? fixed.replace('.', ',') : fixed;
}

/** Formats an integer count using thousands separators appropriate for the language. */
export function formatCount(value: number, language: Language): string {
  const n = Math.round(value);
  return n.toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US');
}

/** Returns a short human-readable description of the active parent cross (e.g. `YY × yy`). */
export function formatCross(parentA: Genotype, parentB: Genotype): string {
  return `${parentA} × ${parentB}`;
}

/**
 * Formats the observed yellow-to-green ratio string (e.g. `3.01 : 1`),
 * or `'—'` when there are no green seeds to divide by.
 */
export function formatYellowGreenRatio(counts: TraitCounts, language: Language): string {
  if (counts.green <= 0) return '—';
  const ratio = counts.yellow / counts.green;
  return `${formatRatio(ratio, language, ratio >= 10 ? 1 : 2)} : 1`;
}

/** Returns an everyday colour name for a genotype in real or imagined mode. */
export function describeGenotype(g: Genotype, language: Language, imagined = false): string {
  if (g === 'YY') {
    return language === 'vi' ? 'vàng thuần (YY)' : 'pure yellow (YY)';
  }
  if (g === 'yy') {
    return language === 'vi' ? 'xanh thuần (yy)' : 'pure green (yy)';
  }
  if (imagined) {
    return language === 'vi' ? 'vàng xanh pha màu (Yy)' : 'blended yellow-green (Yy)';
  }
  return language === 'vi' ? 'vàng lai (Yy)' : 'hybrid yellow (Yy)';
}
