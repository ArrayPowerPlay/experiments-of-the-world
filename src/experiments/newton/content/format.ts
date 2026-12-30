/**
 * Pure number and colour formatters for the Newton lesson texts.
 * Angles show one decimal place; refractive indices show three decimal places.
 */
import type { Language } from '../../../i18n';
import { NEWTON_TEXTS } from '../texts';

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

/** Formats a refractive index to three decimal places in the visitor's locale. */
export function formatIndex(value: number, language: Language): string {
  return value.toLocaleString(language, {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });
}

/** Formats a wavelength in nanometres as a whole number. */
export function formatNm(nm: number, language: Language): string {
  return `${Math.round(nm).toLocaleString(language)} nm`;
}

/** Plain everyday colour name for a visible wavelength in nanometres. */
export function colourNameFor(nm: number, language: Language): string {
  if (nm >= 620) return NEWTON_TEXTS.colourRed[language];
  if (nm >= 590) return NEWTON_TEXTS.colourOrange[language];
  if (nm >= 565) return NEWTON_TEXTS.colourYellow[language];
  if (nm >= 495) return NEWTON_TEXTS.colourGreen[language];
  if (nm >= 450) return NEWTON_TEXTS.colourBlue[language];
  return NEWTON_TEXTS.colourViolet[language];
}

/** Plain display name of the chosen glass. */
export function glassNameFor(glass: 'crown' | 'flint', language: Language): string {
  return glass === 'crown' ? NEWTON_TEXTS.glassCrown[language] : NEWTON_TEXTS.glassFlint[language];
}
