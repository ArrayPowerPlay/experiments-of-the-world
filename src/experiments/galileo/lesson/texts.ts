/** Bilingual texts added for places, tuning, challenges and Apollo 15, kept out of src/i18n. */
import type { Localized } from '../../../i18n';
import type { PlaceId } from '../types';
import type { ChallengeId } from './challenges';

/** Names of the four places in a sentence or title. */
export const PLACE_NAMES: Record<PlaceId, Localized> = {
  earth: { en: 'Earth', vi: 'Trái Đất' },
  vacuum: { en: 'the vacuum chamber', vi: 'buồng chân không' },
  moon: { en: 'the Moon', vi: 'Mặt Trăng' },
  mars: { en: 'Mars', vi: 'Sao Hoả' },
};

/** Short titles for each place. */
export const PLACE_TITLES: Record<PlaceId, Localized> = {
  earth: { en: 'Earth', vi: 'Trái Đất' },
  vacuum: { en: 'Vacuum chamber', vi: 'Buồng chân không' },
  moon: { en: 'Moon', vi: 'Mặt Trăng' },
  mars: { en: 'Mars', vi: 'Sao Hoả' },
};

/** Task sentence and completion sentence for each challenge. */
export const CHALLENGE_TEXTS: Record<ChallengeId, { task: Localized; found: Localized }> = {
  featherTogether: {
    task: {
      en: 'Make the feather land together with the cannonball',
      vi: 'Cho lông vũ chạm đất cùng lúc với đạn thần công',
    },
    found: {
      en: 'They landed together: this time nothing held the feather back.',
      vi: 'Cả hai chạm đất cùng lúc: lần này chẳng có gì níu chiếc lông vũ lại.',
    },
  },
  lightBeatsHeavy: {
    task: {
      en: 'Make a lighter object clearly beat a heavier one',
      vi: 'Cho một vật nhẹ thắng rõ một vật nặng',
    },
    found: {
      en: 'The lighter one won because it cut through the air more easily.',
      vi: 'Vật nhẹ thắng vì nó rẽ không khí dễ hơn.',
    },
  },
  apollo15: {
    task: {
      en: 'Re-enact Apollo 15: drop the hammer and feather on the Moon',
      vi: 'Làm lại Apollo 15: thả búa và lông vũ trên Mặt Trăng',
    },
    found: {
      en: 'Just like David Scott in 1971, they landed together.',
      vi: 'Giống như David Scott năm 1971, cả hai chạm đất cùng lúc.',
    },
  },
};

/** Extra UI labels for the Galileo lesson story panel. */
export const GALILEO_WORDS = {
  challenges: { en: 'Challenges', vi: 'Thử thách' },
  done: { en: 'done', vi: 'đã xong' },
  tryVacuumFeather: {
    en: 'Try the feather in the vacuum chamber',
    vi: 'Thử lông vũ trong buồng chân không',
  },
  tryApollo15: {
    en: 'Re-enact Apollo 15',
    vi: 'Làm lại màn Apollo 15',
  },
  apolloHeightNote: {
    en: 'Sets the Moon, hammer and feather at 2.0 m (the lowest height on the rig; the real drop was about 1.6 m).',
    vi: 'Chuyển sang Mặt Trăng với búa và lông vũ ở độ cao 2,0 m (mức thấp nhất của giàn; lần thả thật khoảng 1,6 m).',
  },
  guessPlace: {
    en: 'Place: {place}.',
    vi: 'Nơi thả: {place}.',
  },
  guessTuned: {
    en: 'You changed {object}: {changes}.',
    vi: 'Bạn đã chỉnh {object}: {changes}.',
  },
  guessMassFactor: {
    en: 'mass ×{value}',
    vi: 'khối lượng ×{value}',
  },
  guessSizeFactor: {
    en: 'size ×{value}',
    vi: 'kích thước ×{value}',
  },
  imaginedEarthOnly: {
    en: 'Aristotle spoke of the Earth, so this switches back to Earth.',
    vi: 'Aristotle nói về Trái Đất, nên nút này sẽ quay lại Trái Đất.',
  },
} as const satisfies Record<string, Localized>;
