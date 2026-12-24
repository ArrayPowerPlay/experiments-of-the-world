/** The words on the sign, in both languages, already cut into lines that fit its width. */
import type { Localized } from '../../../../i18n';

/** `title` stands large and red on the sign, `lines` in brown ink below it. */
export interface ScrollWords {
  title: string;
  lines: readonly string[];
}

export const SCROLL_WORDS: Localized<ScrollWords> = {
  en: { title: 'Imagined', lines: ['The world as', 'people believed it'] },
  vi: { title: 'Tưởng tượng', lines: ['Thế giới theo', 'niềm tin người xưa'] },
};
