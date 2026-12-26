/** Bilingual names of the sound button, read with `pick()` from `useI18n()`. Why a place is quiet stands in ../hud/texts.ts. */
import type { Localized } from '../../../i18n';

/** What the button will do when it is pressed. */
export const SOUND_TEXTS = {
  toggleOn: { en: 'Turn sound on', vi: 'Bật âm thanh' },
  toggleOff: { en: 'Turn sound off', vi: 'Tắt âm thanh' },
} as const satisfies Record<string, Localized>;
