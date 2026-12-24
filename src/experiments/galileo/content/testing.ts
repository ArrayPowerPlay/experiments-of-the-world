/** Small readers of prose, used only by the tests of the lesson texts. */
import type { Language } from '../../../i18n';

/** Number of words in a text. */
export function countWords(text: string): number {
  return text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

/** Every number in a text, read with the decimal and thousands signs of the language, in ascending order. */
export function numbersIn(text: string, language: Language): number[] {
  const written = text.match(/\d+(?:[.,]\d+)*/g) ?? [];
  return written
    .map((number) => Number(language === 'vi' ? number.replaceAll('.', '').replace(',', '.') : number.replaceAll(',', '')))
    .sort((a, b) => a - b);
}
