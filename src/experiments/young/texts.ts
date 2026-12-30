/** Short bilingual labels for the Young double-slit lesson (scene, tools, and story prompts). */
import type { Localized } from '../../i18n';

/** `{wavelength}`, `{separation}`, and `{spacing}` are filled in with `formatMessage`. */
export const YOUNG_TEXTS = {
  title: { en: 'Young and the two slits', vi: 'Young và hai khe' },
  wavelength: { en: 'Light colour', vi: 'Màu ánh sáng' },
  separation: { en: 'Slit spacing', vi: 'Khoảng cách hai khe' },
  leftSlit: { en: 'Left slit', vi: 'Khe trái' },
  rightSlit: { en: 'Right slit', vi: 'Khe phải' },
  slitOpen: { en: 'Open', vi: 'Mở' },
  slitClosed: { en: 'Covered', vi: 'Đã che' },
  coverLeft: { en: 'Cover left slit', vi: 'Che khe trái' },
  openLeft: { en: 'Open left slit', vi: 'Mở khe trái' },
  coverRight: { en: 'Cover right slit', vi: 'Che khe phải' },
  openRight: { en: 'Open right slit', vi: 'Mở khe phải' },
  switchReal: { en: 'Reality (waves)', vi: 'Thực tế (sóng)' },
  switchImagined: { en: 'Particle view', vi: 'Thế giới hạt' },
  imaginedBadge: {
    en: 'Imagined particle view: tiny light particles fly strictly straight through the slits, leaving shadow stripes instead of interference.',
    vi: 'Thế giới tưởng tượng (hạt): ánh sáng bay thẳng như những hạt nhỏ qua hai khe, chỉ để lại hai vạch sáng thay vì vân giao thoa.',
  },
  reset: { en: 'Start over', vi: 'Làm lại' },
  handsGroup: { en: 'Move things on the bench', vi: 'Di chuyển đồ vật trên bàn quang học' },
  scale: {
    en: 'Waves are drawn much larger and slower than real light so you can watch them overlap and cancel.',
    vi: 'Sóng được vẽ to và chậm hơn ánh sáng thật rất nhiều để bạn thấy rõ chỗ chúng chồng lên nhau và triệt tiêu nhau.',
  },
  scaleShort: {
    en: 'Waves drawn larger and slower',
    vi: 'Sóng vẽ to và chậm hơn thật',
  },
  screenFringes: {
    en: 'Bright and dark stripes ({spacing} apart)',
    vi: 'Vân sáng tối xen kẽ (cách nhau {spacing})',
  },
  screenSingle: {
    en: 'One wide soft patch on the screen',
    vi: 'Một vệt sáng rộng, mờ dần ra hai bên',
  },
  screenDark: {
    en: 'Both slits are covered — the screen is dark',
    vi: 'Cả hai khe đều bị che — màn tối đen',
  },
  screenStripes: {
    en: 'Two sharp particle stripes (imagined)',
    vi: 'Hai vạch sáng rõ (tưởng tượng)',
  },
  promptStart: {
    en: 'Try covering one slit, or turn the knob to widen the stripes',
    vi: 'Thử che một khe, hoặc vặn núm để làm các vạch rộng ra',
  },
  promptSingle: {
    en: 'Only one slit is open — the stripes vanished! Open both to bring them back.',
    vi: 'Chỉ mở một khe — các vạch sọc biến mất rồi! Mở cả hai để thấy chúng quay lại.',
  },
  promptDark: {
    en: 'Both slits are covered. Slide open a shutter to let light through.',
    vi: 'Cả hai khe đều đóng. Kéo nắp chắn ra để ánh sáng đi qua.',
  },
  promptWide: {
    en: 'Notice how the stripes widen to {spacing} apart!',
    vi: 'Xem kìa: các vạch sáng giãn rộng ra, cách nhau {spacing}!',
  },
  colourViolet: { en: 'violet', vi: 'tím' },
  colourBlue: { en: 'blue', vi: 'xanh dương' },
  colourCyan: { en: 'cyan', vi: 'xanh ngọc' },
  colourGreen: { en: 'green', vi: 'xanh lá' },
  colourYellow: { en: 'yellow', vi: 'vàng' },
  colourOrange: { en: 'orange', vi: 'cam' },
  colourRed: { en: 'red', vi: 'đỏ' },
} as const satisfies Record<string, Localized>;
