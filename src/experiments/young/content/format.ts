/**
 * Small formatting and pure-calculation helpers shared by the Young lesson texts and challenges.
 * Keeps number formatting consistent in both English and Vietnamese.
 */
import type { Language } from '../../../i18n';
import { SCREEN_DISTANCE_M, SLIT_WIDTH_UM } from '../layout';
import { YOUNG_TEXTS } from '../texts';

/** Fringe spacing between neighbouring bright stripes: Δy = λL / d, in millimetres. */
export function computeFringeSpacingMm(wavelengthNm: number, slitSeparationUm: number): number {
  return (wavelengthNm * SCREEN_DISTANCE_M) / slitSeparationUm;
}

/** Distance from screen centre to the first single-slit diffraction minimum: y₁ = λL / a, in millimetres. */
export function computeFirstMinMm(wavelengthNm: number): number {
  return (wavelengthNm * SCREEN_DISTANCE_M) / SLIT_WIDTH_UM;
}

/** Formats a decimal number using `.` in English and `,` in Vietnamese. */
export function formatNumber(value: number, digits: number, language: Language): string {
  const text = value.toFixed(digits);
  return language === 'vi' ? text.replace('.', ',') : text;
}

/** Formats wavelength in nanometres (e.g. `550 nm`). */
export function formatNm(wavelengthNm: number): string {
  return `${Math.round(wavelengthNm)} nm`;
}

/** Formats slit separation in micrometres (e.g. `200 µm`). */
export function formatUm(separationUm: number): string {
  return `${Math.round(separationUm)} µm`;
}

/** Formats a distance on the screen in millimetres (e.g. `2.75 mm` / `2,75 mm`). */
export function formatMm(mm: number, language: Language, digits = 2): string {
  return `${formatNumber(mm, digits, language)} mm`;
}

/** Returns the everyday colour name matching a visible wavelength in nanometres. */
export function colourNameFor(wavelengthNm: number, language: Language): string {
  if (wavelengthNm < 450) return YOUNG_TEXTS.colourViolet[language];
  if (wavelengthNm < 490) return YOUNG_TEXTS.colourBlue[language];
  if (wavelengthNm < 520) return YOUNG_TEXTS.colourCyan[language];
  if (wavelengthNm < 565) return YOUNG_TEXTS.colourGreen[language];
  if (wavelengthNm < 590) return YOUNG_TEXTS.colourYellow[language];
  if (wavelengthNm < 625) return YOUNG_TEXTS.colourOrange[language];
  return YOUNG_TEXTS.colourRed[language];
}
