/**
 * Bilingual copy for the five steps of the Rutherford gold-foil story panel.
 */
import type { Localized } from '../../../i18n';
import type { ChallengeId } from './challenges';

/** Labels, prompts, and guess choices shared by the story components. */
export const STORY_TEXTS = {
  question: {
    en: 'When you fire heavy alpha particles at ultra-thin gold foil, what happens?',
    vi: 'Khi bạn bắn các hạt alpha nặng vào lá vàng siêu mỏng, chuyện gì sẽ xảy ra?',
  },
  all: {
    en: 'All pass straight through',
    vi: 'Tất cả đi xuyên thẳng qua',
  },
  stop: {
    en: 'All stop at the foil',
    vi: 'Tất cả bị lá vàng chặn đứng',
  },
  bounce: {
    en: 'Most go straight, a tiny fraction bounce back',
    vi: 'Đa số đi thẳng, một phần rất nhỏ bật ngược lại',
  },
  skip: {
    en: 'Skip guessing and try it',
    vi: 'Bỏ qua câu đoán và thử ngay',
  },
  yourGuess: {
    en: 'Your guess:',
    vi: 'Bạn đã đoán:',
  },
  noGuess: {
    en: 'You skipped guessing — jump straight in and test it.',
    vi: 'Bạn đã bỏ qua bước đoán — hãy thử bắn ngay để tự quan sát.',
  },
  promptGuess: {
    en: 'Guess what happens to alpha particles hitting gold foil.',
    vi: 'Hãy đoán xem chuyện gì xảy ra khi hạt alpha bắn vào lá vàng.',
  },
  doIntro: {
    en: 'Try these on the apparatus:',
    vi: 'Hãy thử ngay trên bộ thí nghiệm:',
  },
  tryAim: {
    en: 'Slide the aim offset (b / d₀) toward 0 and press Fire 1 to see a sharp bounce-back.',
    vi: 'Kéo độ lệch ngắm (b / d₀) về gần 0 rồi bấm Bắn 1 để thấy hạt bật ngược mạnh.',
  },
  tryAtom: {
    en: 'Switch to “Inside the atom” to watch the curved path around the gold nucleus.',
    vi: 'Chuyển sang “Bên trong nguyên tử” để xem đường cong quanh hạt nhân vàng.',
  },
  tryBurst: {
    en: 'Fire a burst of 200 particles and watch green-gold flashes scatter around the screen.',
    vi: 'Bắn một loạt 200 hạt và quan sát các tia chớp xanh vàng loé quanh màn detector.',
  },
  tryPlum: {
    en: 'Flip the top switch to “Plum pudding (imagined)” and compare how particles pass through.',
    vi: 'Gạt công tắc phía trên sang “Bánh pudding mận (tưởng tượng)” để so sánh đường đi của hạt.',
  },
  show: {
    en: 'Show the apparatus',
    vi: 'Xem bộ thí nghiệm',
  },
  noScene: {
    en: 'The 3D scene could not be displayed here. You can still read the full explanation and story.',
    vi: 'Không thể hiển thị cảnh 3D tại đây. Bạn vẫn có thể đọc phần giải thích và câu chuyện đầy đủ.',
  },
  challenges: {
    en: 'Discovery challenges',
    vi: 'Thử thách khám phá',
  },
  done: {
    en: 'Completed',
    vi: 'Hoàn thành',
  },
  toMendel: {
    en: 'Previous lesson: Mendel and the peas →',
    vi: 'Bài trước: Mendel và những hạt đậu →',
  },
} as const satisfies Record<string, Localized>;

/** Display text for each of the three auto-detected discovery challenges. */
export const CHALLENGES: Record<ChallengeId, { task: Localized; found: Localized }> = {
  bounce: {
    task: {
      en: 'Catch an alpha particle bouncing back past 90°.',
      vi: 'Bắt gặp một hạt alpha bật ngược quá góc 90°.',
    },
    found: {
      en: 'Caught a rebound!',
      vi: 'Đã thấy hạt bật ngược!',
    },
  },
  compare: {
    task: {
      en: 'Fire particles in both the Nuclear atom and Plum pudding models.',
      vi: 'Bắn thử hạt ở cả mô hình có hạt nhân và mô hình bánh pudding mận.',
    },
    found: {
      en: 'Both models compared!',
      vi: 'Đã so sánh cả hai mô hình!',
    },
  },
  count: {
    task: {
      en: 'Fire at least 100 alpha particles total.',
      vi: 'Bắn tổng cộng ít nhất 100 hạt alpha.',
    },
    found: {
      en: '100+ particles observed!',
      vi: 'Đã quan sát hơn 100 hạt!',
    },
  },
};
