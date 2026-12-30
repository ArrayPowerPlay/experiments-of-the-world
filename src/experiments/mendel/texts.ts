/** Short bilingual labels for the Mendel and the Peas lesson (scene, tools, badges, and story prompts). */
import type { Localized } from '../../i18n';

/** `{yellow}`, `{green}`, `{blended}`, `{total}`, and `{ratio}` are filled in with `formatMessage`. */
export const MENDEL_TEXTS = {
  title: { en: 'Mendel and the peas', vi: 'Mendel và đậu Hà Lan' },
  parentA: { en: 'Left parent', vi: 'Cây bố/mẹ trái' },
  parentB: { en: 'Right parent', vi: 'Cây bố/mẹ phải' },
  genotypeYY: { en: 'Pure yellow (YY)', vi: 'Vàng thuần (YY)' },
  genotypeYy: { en: 'Hybrid yellow (Yy)', vi: 'Vàng lai (Yy)' },
  genotypeyy: { en: 'Pure green (yy)', vi: 'Xanh thuần (yy)' },
  batchSize: { en: 'Seeds per pod', vi: 'Số hạt mỗi lần gieo' },
  batchLabel: { en: '{count} seeds', vi: '{count} hạt' },
  pollinate: { en: 'Cross-pollinate', vi: 'Thụ phấn chéo' },
  openPod: { en: 'Open pea pod', vi: 'Tách vỏ đậu' },
  nextGen: { en: 'Breed F2 (Yy × Yy)', vi: 'Lai đời F2 (Yy × Yy)' },
  reset: { en: 'Start over', vi: 'Làm lại' },
  switchReal: { en: 'Real genetics', vi: 'Di truyền thật' },
  switchImagined: { en: 'Blending paint', vi: 'Pha màu' },
  imaginedBadge: {
    en: 'Imagined blending-paint view: yellow and green mix into pale yellowish-green hybrids instead of staying separate.',
    vi: 'Thế giới pha màu (tưởng tượng): vàng và xanh trộn lẫn thành hạt vàng xanh nhạt thay vì tách biệt nhau.',
  },
  handsGroup: { en: 'Garden bench controls', vi: 'Điều khiển bàn vườn tu viện' },
  pollinateAria: {
    en: 'Sweep pollen between the two pea flowers',
    vi: 'Quét phấn hoa giữa hai bông đậu',
  },
  openPodAria: {
    en: 'Split open the pea pod to drop seeds into the sorting tray',
    vi: 'Tách vỏ quả đậu để thả hạt vào khay phân loại',
  },
  nextGenAria: {
    en: 'Cross two F1 hybrid plants (Yy by Yy) to grow the F2 generation',
    vi: 'Lai hai cây lai F1 (Yy × Yy) để tạo đời F2',
  },
  generationF1: { en: 'Generation F1', vi: 'Đời F1' },
  generationF2: { en: 'Generation F2', vi: 'Đời F2' },
  yellowLabel: { en: 'Yellow', vi: 'Vàng' },
  greenLabel: { en: 'Green', vi: 'Xanh' },
  blendedLabel: { en: 'Blended', vi: 'Pha màu' },
  ratioLabel: { en: 'Yellow : Green', vi: 'Tỉ lệ Vàng : Xanh' },
  scale: {
    en: 'Pea pods, seeds, and pollen grains are drawn larger than real life so every colour is easy to count.',
    vi: 'Quả đậu, hạt đậu và hạt phấn được vẽ to hơn thật để dễ quan sát và đếm màu.',
  },
  scaleShort: {
    en: 'Pods and seeds drawn larger than life',
    vi: 'Quả và hạt vẽ to hơn thật',
  },
  promptStart: {
    en: 'Sweep pollen between the yellow and green flowers to cross them.',
    vi: 'Quét phấn giữa hoa vàng và hoa xanh để thụ phấn chéo.',
  },
  promptOpenPod: {
    en: 'Tap the pea pod to split it open and spill the seeds.',
    vi: 'Chạm vào quả đậu để tách vỏ và xem màu hạt bên trong.',
  },
  promptF1Surprise: {
    en: 'Every F1 seed is yellow — green vanished! Now breed F1 hybrids (Yy × Yy).',
    vi: 'Tất cả hạt F1 đều vàng — màu xanh biến mất! Giờ hãy lai hai cây F1 (Yy × Yy).',
  },
  promptF2Reappear: {
    en: 'Green is back! With {total} seeds, the ratio is {ratio} : 1 (Mendel found ~3 : 1).',
    vi: 'Màu xanh quay lại! Với {total} hạt, tỉ lệ là {ratio} : 1 (Mendel tìm ra ~3 : 1).',
  },
  promptBlended: {
    en: 'In a blending-paint world, hybrids mix into pale yellow-green.',
    vi: 'Trong thế giới pha màu, hạt lai trộn thành màu vàng xanh nhạt.',
  },
  summaryLine: {
    en: '{yellow} yellow · {green} green ({total} seeds)',
    vi: '{yellow} vàng · {green} xanh ({total} hạt)',
  },
  summaryLineBlended: {
    en: '{yellow} yellow · {blended} blended · {green} green ({total} seeds)',
    vi: '{yellow} vàng · {blended} pha màu · {green} xanh ({total} hạt)',
  },
} as const satisfies Record<string, Localized>;
