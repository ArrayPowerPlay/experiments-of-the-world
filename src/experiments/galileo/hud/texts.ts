/**
 * Bilingual (English / Vietnamese) texts owned by the Galileo HUD for 3B features.
 * Kept out of src/i18n/* and read via `pick()` from `useI18n()`.
 */
import type { Localized } from '../../../i18n';
import type { PlaceId } from '../types';

/** Places that have a short one-sentence quietness note when sound is turned on. */
export type QuietPlaceId = Exclude<PlaceId, 'earth'>;

/** All new labels and short explanations for the HUD tool bar, tags, and the replay button. */
export const HUD_TEXTS = {
  placesLabel: { en: 'Place', vi: 'Nơi thả' },
  placesAria: { en: 'Choose drop place', vi: 'Chọn nơi thả' },
  close: { en: 'Close', vi: 'Đóng' },
  adjust: { en: 'Adjust', vi: 'Chỉnh' },
  adjustLabel: { en: 'Adjust {object}', vi: 'Chỉnh {object}' },
  mass: { en: 'Mass', vi: 'Khối lượng' },
  size: { en: 'Size', vi: 'Kích thước' },
  resetTuning: { en: 'Back to real', vi: 'Về như thật' },
  realValue: { en: 'real', vi: 'thật' },
  watchAgain: { en: 'Watch again', vi: 'Xem lại' },
  soundShort: { en: 'Sound', vi: 'Âm thanh' },
  shareShort: { en: 'Share', vi: 'Chia sẻ' },
  copiedShort: { en: 'Copied!', vi: 'Đã chép!' },
  quietReason: {
    vacuum: {
      en: 'There is no air in the chamber, so you only hear a faint thud through the ground.',
      vi: 'Trong buồng không có không khí, bạn chỉ nghe một tiếng bịch khẽ truyền qua mặt đất.',
    },
    moon: {
      en: 'The Moon has no air, so you only hear a faint thud through the ground.',
      vi: 'Mặt Trăng không có không khí, bạn chỉ nghe một tiếng bịch khẽ truyền qua mặt đất.',
    },
    mars: {
      en: 'The air of Mars is very thin, so every sound is quieter and muffled.',
      vi: 'Không khí Sao Hoả rất loãng, nên mọi âm thanh đều nhỏ và đục hơn.',
    },
  } satisfies Record<QuietPlaceId, Localized>,
} as const;
