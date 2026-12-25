/** Keeps a number and its unit, and both sides of a fraction such as "360° / α", on one line. */

/** A space between a digit and one of the units used in the texts. Whole words only: "3 more" stays as it is. */
const UNIT_SPACE = /(?<=\d) (?=(?:kg|g|m|s|N|km|giây|phút|giờ|mét|metres|seconds|minutes|hours|feet|stadia|stadion)(?!\p{L}))/gu;

/** The spaces around a fraction stroke. */
const FRACTION = / \/ /g;

/** Replaces these spaces by ones that do not break. */
export function glueUnits(text: string): string {
  return text.replace(UNIT_SPACE, '\u00a0').replace(FRACTION, '\u00a0/\u00a0');
}
