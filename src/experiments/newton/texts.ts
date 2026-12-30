/** Short bilingual labels for the Newton prism lesson (scene, tools, and story prompts). */
import type { Localized } from '../../i18n';

/** `{glass}`, `{deviation}`, `{spread}`, `{colour}` and `{fan}` are filled in with `formatMessage`. */
export const NEWTON_TEXTS = {
  title: { en: 'Newton and the prism', vi: 'Newton và lăng kính' },
  glassCrown: { en: 'Crown glass (N-BK7)', vi: 'Kính crown (N-BK7)' },
  glassFlint: { en: 'Flint glass (F2)', vi: 'Kính flint (F2)' },
  turn: { en: 'Turn the first prism', vi: 'Xoay lăng kính thứ nhất' },
  boardOn: { en: 'Put up the board with a hole', vi: 'Đặt tấm bảng có lỗ' },
  boardOff: { en: 'Take the board away', vi: 'Cất tấm bảng' },
  boardColour: { en: 'Colour', vi: 'Màu qua lỗ' },
  secondOn: { en: 'Add the second prism', vi: 'Đặt thêm lăng kính thứ hai' },
  secondOff: { en: 'Remove the second prism', vi: 'Bỏ lăng kính thứ hai' },
  switchReal: { en: 'Reality', vi: 'Thực tế' },
  switchImagined: { en: 'What people believed', vi: 'Người xưa tưởng' },
  imaginedBadge: {
    en: 'What people believed: every prism stains the light again (imagined).',
    vi: 'Người xưa tưởng: lăng kính nào cũng nhuộm lại màu cho ánh sáng (tưởng tượng).',
  },
  reset: { en: 'Start over', vi: 'Làm lại' },
  handsGroup: { en: 'Move things in the scene', vi: 'Di chuyển đồ vật trong cảnh' },
  scale: {
    en: 'The angle between the colours is drawn {fan} times wider than real so you can see the fan clearly.',
    vi: 'Góc giữa các màu được vẽ rộng gấp {fan} lần thật để bạn nhìn cho rõ.',
  },
  /** The same note for the narrow tag of a phone. */
  scaleShort: {
    en: 'Colours drawn {fan}× wider apart',
    vi: 'Màu được vẽ tách rộng gấp {fan} lần',
  },
  wallBand: { en: 'A band of colours on the wall', vi: 'Dải màu trên tường' },
  wallSingle: { en: 'Only {colour} reaches the wall', vi: 'Chỉ có màu {colour} tới tường' },
  wallWhite: { en: 'White light again!', vi: 'Ánh sáng lại trắng!' },
  promptStart: {
    en: 'Turn the prism or put up the board to separate one colour',
    vi: 'Xoay lăng kính hoặc đặt tấm bảng để tách riêng một màu',
  },
  promptBoard: {
    en: 'Only {colour} passes the hole. Now add the second prism.',
    vi: 'Chỉ tia màu {colour} qua được lỗ. Giờ bạn đặt thêm lăng kính thứ hai.',
  },
  promptCrucial: {
    en: '{colour} is bent again, and stays {colour}!',
    vi: 'Tia màu {colour} bị bẻ cong lần nữa, mà vẫn là màu {colour}!',
  },
  promptWhite: {
    en: 'All colours meet the second prism and become white again!',
    vi: 'Mọi màu qua lăng kính thứ hai rồi nhập lại thành ánh sáng trắng!',
  },
  colourRed: { en: 'red', vi: 'đỏ' },
  colourOrange: { en: 'orange', vi: 'cam' },
  colourYellow: { en: 'yellow', vi: 'vàng' },
  colourGreen: { en: 'green', vi: 'xanh lá' },
  colourBlue: { en: 'blue', vi: 'xanh dương' },
  colourViolet: { en: 'violet', vi: 'tím' },
} as const satisfies Record<string, Localized>;
