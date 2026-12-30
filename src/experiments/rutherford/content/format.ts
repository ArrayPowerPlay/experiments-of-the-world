/**
 * Number and angle formatting helpers for the Rutherford gold-foil lesson (EN and VI conventions).
 */
import type { Language } from '../../../i18n';

/** Formats a decimal number using `.` in English and `,` in Vietnamese. */
export function formatDecimal(value: number, language: Language, digits: number = 1): string {
  const fixed = value.toFixed(digits);
  return language === 'vi' ? fixed.replace('.', ',') : fixed;
}

/** Formats an integer count with thin/locale grouping separators. */
export function formatCount(value: number, language: Language): string {
  return Math.round(value).toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US');
}

/** Formats a deflection angle magnitude in degrees (e.g. `90.0°` or `90,0°`). */
export function formatAngleDeg(angleDeg: number, language: Language): string {
  const abs = Math.abs(angleDeg);
  const digits = abs < 1 ? 2 : abs < 10 ? 1 : 0;
  return `${formatDecimal(abs, language, digits)}°`;
}

/** Formats a distance of closest approach in femtometres (fm). */
export function formatFm(fm: number, language: Language): string {
  return `${formatDecimal(fm, language, 1)} fm`;
}

/** Formats a normalised impact parameter `b / d₀`. */
export function formatImpact(bOverD0: number, language: Language): string {
  const rounded = Math.abs(bOverD0) < 0.005 ? 0 : bOverD0;
  return formatDecimal(rounded, language, 2);
}
