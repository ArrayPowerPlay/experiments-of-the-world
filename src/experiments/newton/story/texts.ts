/** Texts of the Newton story panel that are not explanations, in both languages. */
import type { Localized } from '../../../i18n';
import type { ChallengeId } from './challenges';

export const STORY_TEXTS = {
  question: {
    en: 'You take the red light alone and send it through a second prism. What comes out?',
    vi: 'Bạn chỉ lấy riêng tia màu đỏ rồi chiếu qua lăng kính thứ hai. Tia đi ra có màu gì?',
  },
  all: { en: 'All colours again', vi: 'Đủ mọi màu lại' },
  same: { en: 'Still the same one colour', vi: 'Vẫn đúng một màu đó' },
  white: { en: 'White light', vi: 'Ánh sáng trắng' },
  skip: { en: 'Skip, let me try', vi: 'Bỏ qua, cho mình làm luôn' },
  promptGuess: { en: 'What comes out of the second prism?', vi: 'Tia nào đi ra khỏi lăng kính thứ hai?' },
  show: { en: 'Take me to the prism', vi: 'Cho mình xem lăng kính' },
  noScene: {
    en: 'Turning the prism needs the 3D scene, and this browser cannot show it. Make a guess instead: the experiment is explained to you right away.',
    vi: 'Muốn xoay lăng kính thì cần cảnh 3D, mà trình duyệt này không hiện được. Bạn cứ đoán đi, mình giải thích thí nghiệm ngay cho bạn.',
  },
  doIntro: { en: 'Things to try in the room:', vi: 'Vài việc để bạn thử:' },
  tryTurn: { en: 'Turn the first prism and watch the band move.', vi: 'Xoay lăng kính thứ nhất và xem dải màu chạy lên xuống.' },
  tryBoard: { en: 'Put up the board to let one colour through.', vi: 'Đặt tấm bảng có lỗ để chỉ cho một màu đi qua.' },
  trySecond: { en: 'Put the second prism behind the board.', vi: 'Đặt lăng kính thứ hai phía sau tấm bảng.' },
  tryWhite: { en: 'Take the board away and see the colours become white.', vi: 'Cất tấm bảng đi và xem các màu nhập lại thành ánh sáng trắng.' },
  challenges: { en: 'Three challenges', vi: 'Ba thử thách' },
  done: { en: 'done', vi: 'đã xong' },
  yourGuess: { en: 'Your guess:', vi: 'Bạn đoán:' },
  noGuess: { en: 'You skipped the guess.', vi: 'Bạn đã bỏ qua phần đoán.' },
  readExplain: { en: 'See what just happened', vi: 'Xem chuyện gì vừa xảy ra' },
  toGalileo: { en: 'To Galileo and the falling objects', vi: 'Sang bài Galileo và vật rơi' },
} as const satisfies Record<string, Localized>;

/** The three challenges: what to try, and what it confirms once done. */
export const CHALLENGES = {
  white: {
    task: {
      en: 'Make the colours become white again.',
      vi: 'Cho các màu nhập lại thành ánh sáng trắng.',
    },
    found: {
      en: 'Rejoined! All colours bent back together make white light.',
      vi: 'Nhập lại rồi! Mọi màu bẻ ngược lại đều thành ánh sáng trắng.',
    },
  },
  single: {
    task: {
      en: 'Take one colour through the board and show that it stays the same.',
      vi: 'Tách riêng một màu qua bảng và xem nó có giữ nguyên không.',
    },
    found: {
      en: 'Bent again, yet still the very same colour.',
      vi: 'Bị bẻ cong lần nữa, mà vẫn đúng màu đó.',
    },
  },
  minDev: {
    task: {
      en: 'Turn the prism away, then find the turn where the band stands lowest.',
      vi: 'Xoay lăng kính đi chỗ khác, rồi tìm góc làm dải màu đứng thấp nhất.',
    },
    found: {
      en: 'Found it! That symmetric turn is the angle of least deviation.',
      vi: 'Tìm ra rồi! Góc đối xứng đó là vị trí tia sáng bị bẻ lệch ít nhất.',
    },
  },
} as const satisfies Record<ChallengeId, { task: Localized; found: Localized }>;
