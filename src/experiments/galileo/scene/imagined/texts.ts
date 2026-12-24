/** The words on the sign and on the parchment, in both languages, already cut into lines that fit its width. */
import type { Localized } from '../../../../i18n';

/** `title` stands on the sign above the rail; `lines` are written on the parchment. */
export interface ScrollWords {
  title: string;
  lines: readonly string[];
}

export const SCROLL_WORDS: Localized<ScrollWords> = {
  en: { title: 'Imagined', lines: ['The world', 'as people', 'believed it'] },
  vi: { title: 'Tưởng tượng', lines: ['Thế giới', 'theo', 'niềm tin', 'người xưa'] },
};
