/** Short bilingual labels for Galileo share links, read with `pick()` from `useI18n`. */
import type { Localized } from '../../../i18n';

/** UI texts for copying or manually selecting a share address. */
export const SHARE_TEXTS = {
  copy: { en: 'Share link', vi: 'Chia sẻ liên kết' },
  copied: { en: 'Link copied', vi: 'Đã sao chép liên kết' },
  fallbackLabel: { en: 'Copy this link', vi: 'Sao chép liên kết này' },
  close: { en: 'Close', vi: 'Đóng' },
} as const satisfies Record<string, Localized>;
