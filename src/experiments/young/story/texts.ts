/** Texts of the Young story panel that are not explanations, in both languages. */
import type { Localized } from '../../../i18n';
import type { ChallengeId } from './challenges';

export const STORY_TEXTS = {
  question: {
    en: 'When both slits are open, what appears on the screen?',
    vi: 'Khi mở cả hai khe, trên màn sẽ hiện ra gì?',
  },
  two: { en: 'Two bright stripes', vi: 'Hai vạch sáng' },
  fringes: { en: 'Alternating bright and dark stripes', vi: 'Nhiều vạch sáng tối xen kẽ' },
  blur: { en: 'One wide blur', vi: 'Một vệt mờ rộng' },
  skip: { en: 'Skip, let me try', vi: 'Bỏ qua, cho mình làm luôn' },
  promptGuess: {
    en: 'What appears on the screen?',
    vi: 'Trên màn sẽ hiện gì?',
  },
  show: { en: 'Take me to the bench', vi: 'Cho mình xem bàn thí nghiệm' },
  noScene: {
    en: 'Adjusting the slits needs the 3D scene, and this browser cannot show it. Make a guess instead: the experiment is explained to you right away.',
    vi: 'Muốn chỉnh hai khe thì cần cảnh 3D, mà trình duyệt này không hiện được. Bạn cứ đoán đi, mình giải thích thí nghiệm ngay cho bạn.',
  },
  doIntro: { en: 'Things to try on the bench:', vi: 'Vài việc để bạn thử:' },
  tryCover: {
    en: 'Cover one slit and watch the bright and dark stripes vanish.',
    vi: 'Che một khe lại và xem các vạch sáng tối biến mất.',
  },
  trySpacing: {
    en: 'Turn the brass knob to move the slits closer or farther apart.',
    vi: 'Vặn núm đồng để kéo hai khe lại gần hoặc tách xa nhau.',
  },
  tryColour: {
    en: 'Change the light colour from violet to red and compare the stripe widths.',
    vi: 'Đổi màu ánh sáng từ tím sang đỏ rồi so sánh độ rộng các vạch.',
  },
  tryWorld: {
    en: 'Switch to the imagined particle view to compare straight rays with real waves.',
    vi: 'Chuyển sang thế giới hạt tưởng tượng để so sánh tia thẳng với sóng thật.',
  },
  challenges: { en: 'Three challenges', vi: 'Ba thử thách' },
  done: { en: 'done', vi: 'đã xong' },
  yourGuess: { en: 'Your guess:', vi: 'Bạn đoán:' },
  noGuess: { en: 'You skipped the guess.', vi: 'Bạn đã bỏ qua phần đoán.' },
  toNewton: { en: 'Back to Newton and the prism', vi: 'Quay lại bài Newton và lăng kính' },
} as const satisfies Record<string, Localized>;

/** The three challenges: what to try, and what it confirms once done. */
export const CHALLENGES = {
  vanish: {
    task: {
      en: 'Make the interference stripes vanish by covering one slit.',
      vi: 'Che một khe lại để làm các vạch giao thoa biến mất.',
    },
    found: {
      en: 'Vanished! With only one slit open, there is no second wave to cancel the first.',
      vi: 'Biến mất rồi! Chỉ còn một khe thì không có sóng thứ hai để triệt tiêu nhau nữa.',
    },
  },
  double: {
    task: {
      en: 'Make the stripes at least twice as wide as at the start.',
      vi: 'Làm cho các vạch sáng rộng ít nhất gấp đôi lúc ban đầu.',
    },
    found: {
      en: 'Doubled! Bringing the slits closer (or choosing redder light) spreads the fringes apart.',
      vi: 'Gấp đôi rồi! Kéo hai khe gần hơn (hoặc chọn ánh sáng đỏ hơn) làm các vân giãn rộng ra.',
    },
  },
  widest: {
    task: {
      en: 'Find which colour gives the widest stripes with both slits open.',
      vi: 'Tìm màu ánh sáng cho các vạch rộng nhất khi mở cả hai khe.',
    },
    found: {
      en: 'Found it! Red light has the longest visible wavelength, so its stripes sit farthest apart.',
      vi: 'Tìm ra rồi! Ánh sáng đỏ có bước sóng dài nhất trong vùng nhìn thấy, nên các vạch cách nhau xa nhất.',
    },
  },
} as const satisfies Record<ChallengeId, { task: Localized; found: Localized }>;
