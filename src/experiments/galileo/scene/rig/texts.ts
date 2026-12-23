/** Texts of the keyboard and screen-reader controls that belong to the rig, in both languages. */
import type { Localized } from '../../../../i18n';

/** `{object}` = name of the object, `{rope}` = name of the rope; filled in with `formatMessage`. */
export const RIG_TEXTS = {
  group: { en: 'Do the experiment by hand', vi: 'Tự tay làm thí nghiệm' },
  pickUp: { en: 'Pick up: {object}', vi: 'Cầm lên: {object}' },
  letGo: { en: 'Let go: {object}', vi: 'Thả ra: {object}' },
  carryHelp: {
    en: 'Enter or Space picks it up and lets it go. The arrow keys move it while you hold it.',
    vi: 'Nhấn Enter hoặc phím cách để cầm lên rồi thả ra. Đang cầm thì dùng các phím mũi tên để di chuyển.',
  },
  cut: { en: 'Cut: {rope}', vi: 'Cắt: {rope}' },
  beam: { en: 'Move the beam up or down', vi: 'Kéo giàn thả lên hoặc xuống' },
} as const satisfies Record<string, Localized>;
