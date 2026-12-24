/** Keeps a number and its unit on one line, so that no text breaks between "0.5" and "g". */

/** A space between a digit and one of the units used in the texts. Whole words only: "3 more" stays as it is. */
const UNIT_SPACE = /(?<=\d) (?=(?:kg|g|m|s|N|giây|phút|giờ|mét|metres|seconds|minutes|hours|feet)(?!\p{L}))/gu;

/** Replaces these spaces by ones that do not break. */
export function glueUnits(text: string): string {
  return text.replace(UNIT_SPACE, '\u00a0');
}
