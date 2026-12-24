/** Texts of the story panel that the scene does not need, in both languages. */
import type { Localized } from '../../../i18n';

export const STORY_TEXTS = {
  doIt: { en: 'Do it yourself', vi: 'Tự tay làm' },
  toGalileo: { en: 'To Galileo and the falling objects', vi: 'Sang bài Galileo và vật rơi' },
} as const satisfies Record<string, Localized>;
