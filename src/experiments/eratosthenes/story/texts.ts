/** Texts of the story panel that belong to this lesson only and are not explanations, in both languages. */
import type { Localized } from '../../../i18n';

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
  toGalileo: { en: 'To Galileo and the falling objects', vi: 'Sang bài Galileo và vật rơi' },
} as const satisfies Record<string, Localized>;
