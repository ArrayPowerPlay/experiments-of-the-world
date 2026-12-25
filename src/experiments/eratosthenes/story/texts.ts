/** Texts of the story panel that belong to this lesson only and are not explanations, in both languages. */
import type { Localized } from '../../../i18n';
import type { ChallengeId } from '../state/storyState';

export const STORY_TEXTS = {
  question: {
    en: 'To find the distance all the way round the Earth, how much of it must you measure on foot?',
    vi: 'Muốn biết một vòng quanh Trái Đất dài bao nhiêu, phải đi đo bao nhiêu phần của vòng đó?',
  },
  whole: { en: 'The whole way round', vi: 'Cả vòng' },
  half: { en: 'Half of it, then double it', vi: 'Một nửa, rồi nhân đôi' },
  piece: { en: 'A short piece inside one country', vi: 'Một đoạn ngắn trong một nước là đủ' },
  skip: { en: 'Skip, let me try', vi: 'Bỏ qua, cho mình làm luôn' },
  promptGuess: { en: 'How much of the Earth must you measure?', vi: 'Phải đo bao nhiêu phần của Trái Đất?' },
  show: { en: 'Take me to the sun', vi: 'Cho mình xem mặt trời' },
  noScene: {
    en: 'Dragging the sun needs the 3D scene, and this browser cannot show it. Make a guess instead: the measurement is then explained to you.',
    vi: 'Muốn kéo mặt trời thì phải có cảnh 3D, mà trình duyệt này không hiện được. Bạn cứ đoán đi, trang sẽ giải thích phép đo cho bạn.',
  },
  notMeasured: {
    en: 'You have not measured the Earth yet. Drag the sun until it shines straight down the well. Then you will find out here what your shadow showed.',
    vi: 'Bạn chưa đo Trái Đất. Kéo mặt trời tới khi nắng chiếu thẳng xuống giếng đã, rồi quay lại đây xem cái bóng cho biết điều gì.',
  },
  challenges: { en: 'Three challenges', vi: 'Ba thử thách' },
  done: { en: 'done', vi: 'đã xong' },
  toGalileo: { en: 'To Galileo and the falling objects', vi: 'Sang bài Galileo và vật rơi' },
} as const satisfies Record<string, Localized>;

/** The challenges in their order: what to try, and what it has shown once it is done. */
export const CHALLENGES = {
  noon: {
    task: { en: 'Find the moment when the well has no shadow.', vi: 'Tìm lúc trong giếng không còn bóng.' },
    found: {
      en: 'Light down to the bottom in Syene, and still a shadow in Alexandria.',
      vi: 'Ở Syene nắng xuống tận đáy, vậy mà ở Alexandria vẫn còn bóng.',
    },
  },
  again: {
    task: {
      en: 'Move Alexandria nearer or farther. Does the Earth change its size?',
      vi: 'Kéo Alexandria lại gần hoặc ra xa. Trái Đất có đổi cỡ không?',
    },
    found: {
      en: 'Another distance, another shadow, but the same way round.',
      vi: 'Quãng đường khác, cái bóng khác, nhưng vòng Trái Đất vẫn thế.',
    },
  },
  flat: {
    task: {
      en: 'Catch out the flat Earth: with the sun above the well, find a shadow that it gets wrong.',
      vi: 'Bắt lỗi Trái Đất phẳng: khi mặt trời ở ngay trên giếng, tìm một cái bóng mà nó đoán sai.',
    },
    found: {
      en: 'It fits two shadows, but not the third.',
      vi: 'Hai cái bóng thì khớp, tới cái thứ ba thì sai.',
    },
  },
} as const satisfies Record<ChallengeId, { task: Localized; found: Localized }>;
