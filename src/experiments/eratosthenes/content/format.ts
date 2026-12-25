/**
 * Pure number formatters for the Eratosthenes lesson texts, matching hud/useEraFormat.ts.
 * Angles always show one decimal place; thousands use the language's separator (5,000 / 5.000).
 */
import type { Language } from '../../../i18n';

/** True when two numbers differ only by floating-point rounding. */
const isSame = (a: number, b: number) => Math.abs(a - b) < 1e-6;

/** Formats a number rounded to the nearest integer with the language's thousands separator. */
export function formatWhole(value: number, language: Language): string {
  return Math.round(value).toLocaleString(language);
}

/** Formats a number to one decimal place without producing "-0.0" or "-0,0". */
export function formatTenth(value: number, language: Language): string {
  return (Math.round(value * 10) / 10 + 0).toLocaleString(language, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

/** Formats an unsigned angle in degrees with one decimal place and a degree sign. */
export function formatAngle(deg: number, language: Language): string {
  return `${formatTenth(Math.abs(deg), language)}°`;
}

/**
 * Formats an unsigned angle as exactly as it is known (at most three decimals are needed for full hundreds of stadia), so that
 * a reader who puts it into a formula gets the result on the page.
 */
export function formatExactAngle(deg: number, language: Language): string {
  return `${Math.abs(deg).toLocaleString(language, { minimumFractionDigits: 1, maximumFractionDigits: 3 })}°`;
}

/**
 * Formats the number of slices for prose multiplication.
 * Reports `rounded: true` only when the slice count is not exact to one decimal place.
 */
export function formatSlicesInProse(value: number, language: Language): {
  slices: string;
  rounded: boolean;
} {
  return {
    slices: isSame(value, Math.round(value)) ? formatWhole(value, language) : formatTenth(value, language),
    rounded: !isSame(value * 10, Math.round(value * 10)),
  };
}
