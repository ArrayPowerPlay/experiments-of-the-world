/** Bilingual texts of the Mendel story panel (prompts, guess question, try list, and challenges). */
import type { Localized } from '../../../i18n';
import type { ChallengeId } from './challenges';

export const STORY_TEXTS = {
  question: {
    en: 'When you cross pure yellow and pure green peas, what happens to the green colour?',
    vi: 'Khi lai đậu vàng thuần với đậu xanh thuần, màu xanh sẽ đi đâu?',
  },
  blend: {
    en: 'It blends into yellowish-green',
    vi: 'Trộn thành màu vàng xanh nhạt',
  },
  gone: {
    en: 'It disappears forever',
    vi: 'Biến mất mãi mãi',
  },
  hide: {
    en: 'It hides for a generation, then returns',
    vi: 'Ẩn đi một đời rồi quay lại',
  },
  skip: { en: 'Skip, let me try', vi: 'Bỏ qua, cho mình thử luôn' },
  promptGuess: {
    en: 'What happens to the green colour?',
    vi: 'Màu xanh sẽ đi đâu?',
  },
  show: { en: 'Take me to the garden', vi: 'Cho mình xem vườn đậu' },
  noScene: {
    en: 'Pollinating the flowers needs the 3D scene, and this browser cannot show it. Make a guess instead: the experiment is explained right away.',
    vi: 'Muốn thụ phấn trực tiếp thì cần cảnh 3D, mà trình duyệt này không hiện được. Bạn cứ đoán đi, mình giải thích thí nghiệm ngay cho bạn.',
  },
  doIntro: { en: 'Things to try on the garden bench:', vi: 'Vài việc để bạn thử trên luống đậu:' },
  tryPollinate: {
    en: 'Sweep golden pollen between the yellow and green pea flowers.',
    vi: 'Quét phấn vàng giữa bông hoa vàng và bông hoa xanh.',
  },
  tryOpenPod: {
    en: 'Pop open the pea pod to spill the F1 seeds into the sorting tray.',
    vi: 'Tách vỏ quả đậu để đổ hạt đời F1 vào khay phân loại.',
  },
  tryNextGen: {
    en: 'Cross two F1 hybrid plants (Yy × Yy) to see pure green return in F2.',
    vi: 'Lai hai cây lai F1 (Yy × Yy) để xem màu xanh thuần quay lại ở đời F2.',
  },
  tryBatch: {
    en: 'Raise the batch size to 64 or 200 seeds so the ratio settles near 3 : 1.',
    vi: 'Tăng số hạt lên 64 hoặc 200 hạt để tỉ lệ tiến sát về 3 : 1.',
  },
  challenges: { en: 'Three challenges', vi: 'Ba thử thách' },
  done: { en: 'done', vi: 'đã xong' },
  yourGuess: { en: 'Your guess:', vi: 'Bạn đoán:' },
  noGuess: { en: 'You skipped the guess.', vi: 'Bạn đã bỏ qua phần đoán.' },
  toYoung: { en: 'Back to Young and the two slits', vi: 'Quay lại bài Young và hai khe' },
} as const satisfies Record<string, Localized>;

/** The three challenges: what to try, and what it confirms once completed. */
export const CHALLENGES = {
  disappear: {
    task: {
      en: 'Cross pure yellow (YY) and pure green (yy) in real mode and open the F1 pod.',
      vi: 'Lai vàng thuần (YY) với xanh thuần (yy) ở chế độ thật rồi tách vỏ đậu F1.',
    },
    found: {
      en: 'Green vanished! Every F1 seed is bright yellow, hiding green inside.',
      vi: 'Màu xanh biến mất rồi! Mọi hạt F1 đều vàng rực, giấu màu xanh bên trong.',
    },
  },
  reappear: {
    task: {
      en: 'Breed F1 hybrids (Yy × Yy) and watch pure green reappear in F2.',
      vi: 'Lai hai cây lai F1 (Yy × Yy) và xem màu xanh thuần quay lại ở đời F2.',
    },
    found: {
      en: 'Green is back! Pure green seeds popped right out of two yellow parents.',
      vi: 'Màu xanh đã trở lại! Hạt xanh thuần xuất hiện từ hai cây bố mẹ đều màu vàng.',
    },
  },
  ratio: {
    task: {
      en: 'Count at least 64 F2 seeds (Yy × Yy) to see the ratio settle near 3 : 1.',
      vi: 'Đếm ít nhất 64 hạt đời F2 (Yy × Yy) để thấy tỉ lệ tiến gần 3 : 1.',
    },
    found: {
      en: 'Close to 3 : 1! Larger harvests smooth out chance and reveal Mendel’s law.',
      vi: 'Gần tỉ lệ 3 : 1 rồi! Gieo nhiều hạt giúp bớt ngẫu nhiên và lộ rõ quy luật Mendel.',
    },
  },
} as const satisfies Record<ChallengeId, { task: Localized; found: Localized }>;
