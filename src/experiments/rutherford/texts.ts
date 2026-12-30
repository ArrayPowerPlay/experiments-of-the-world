/**
 * Short bilingual labels for the Rutherford gold-foil lesson (scene, tools, counters, and prompts).
 */
import type { Localized } from '../../i18n';

/** `{angle}`, `{count}`, `{energy}`, and `{d0}` are filled in with `formatMessage`. */
export const RUTHERFORD_TEXTS = {
  title: { en: 'Rutherford and the gold foil', vi: 'Rutherford và lá vàng' },
  modelLabel: { en: 'Atomic model', vi: 'Mô hình nguyên tử' },
  modelNuclear: { en: 'Nuclear atom', vi: 'Có hạt nhân' },
  modelPlum: { en: 'Plum pudding', vi: 'Bánh pudding mận' },
  plumBadge: {
    en: 'Imagined plum-pudding view: positive charge is spread evenly like soft dough, so heavy alpha particles slice straight through with barely a nudge.',
    vi: 'Mô hình tưởng tượng (bánh pudding mận): điện tích dương trải đều như bột mềm, nên hạt alpha nặng xuyên thẳng qua mà hầu như không lệch.',
  },
  viewLabel: { en: 'View', vi: 'Góc nhìn' },
  viewLab: { en: 'Lab bench', vi: 'Bàn thí nghiệm' },
  viewAtom: { en: 'Inside the atom', vi: 'Bên trong nguyên tử' },
  fireOne: { en: 'Fire 1 particle', vi: 'Bắn 1 hạt' },
  fireBurst: { en: 'Fire {count} particles', vi: 'Bắn {count} hạt' },
  burstSize: { en: 'Burst size', vi: 'Số hạt mỗi loạt' },
  aimLabel: { en: 'Aim offset (b / d₀)', vi: 'Độ lệch ngắm (b / d₀)' },
  energyLabel: { en: 'Alpha energy (MeV)', vi: 'Năng lượng alpha (MeV)' },
  reset: { en: 'Start over', vi: 'Làm lại' },
  countersTitle: { en: 'Scattering count', vi: 'Thống kê tán xạ' },
  totalLabel: { en: 'Total fired', vi: 'Tổng số hạt' },
  straightLabel: { en: 'Straight through (< 15°)', vi: 'Đi thẳng (< 15°)' },
  deflectedLabel: { en: 'Deflected (15°–90°)', vi: 'Bị lệch (15°–90°)' },
  backscatterLabel: { en: 'Bounced back (> 90°)', vi: 'Bật ngược (> 90°)' },
  lastAngleLabel: { en: 'Last angle', vi: 'Góc gần nhất' },
  closestApproach: { en: 'Closest approach d₀ ≈ {d0} fm', vi: 'Khoảng cách gần nhất d₀ ≈ {d0} fm' },
  scaleNote: {
    en: 'The gold nucleus and alpha particles are drawn far larger than true scale (~10,000–20,000× smaller in diameter in reality).',
    vi: 'Hạt nhân vàng và hạt alpha được vẽ lớn hơn kích thước thật rất nhiều (ngoài đời nhỏ hơn khoảng 10.000–20.000 lần về đường kính).',
  },
  scaleShort: {
    en: 'Nucleus drawn larger than true scale',
    vi: 'Hạt nhân vẽ lớn hơn tỉ lệ thật',
  },
  promptStart: {
    en: 'Aim near zero and fire to see if a heavy particle can bounce straight back.',
    vi: 'Hãy ngắm gần vị trí không rồi bắn thử xem hạt nặng có thể bật ngược lại không.',
  },
  promptBounce: {
    en: 'It bounced back by {angle}! Only a tiny, heavy nucleus can do that.',
    vi: 'Hạt đã bật ngược {angle}! Chỉ một hạt nhân nhỏ và rất nặng mới làm được điều đó.',
  },
  promptPlum: {
    en: 'In the plum-pudding model, every particle slips straight past with less than 1° bend.',
    vi: 'Trong mô hình bánh pudding mận, mọi hạt đều đi gần như thẳng, lệch chưa đến 1°.',
  },
  handsGroup: { en: 'Operate the gold-foil apparatus', vi: 'Điều khiển bộ thí nghiệm lá vàng' },
  handFire: { en: 'Fire one alpha particle from the lead source', vi: 'Bắn một hạt alpha từ nguồn chì' },
  handToggleView: { en: 'Toggle between lab bench and inside the atom', vi: 'Chuyển giữa bàn thí nghiệm và bên trong nguyên tử' },
  handAimCloser: { en: 'Aim closer to the nucleus centre', vi: 'Ngắm gần tâm hạt nhân hơn' },
  handAimFarther: { en: 'Aim farther from the nucleus centre', vi: 'Ngắm xa tâm hạt nhân hơn' },
} as const satisfies Record<string, Localized>;
