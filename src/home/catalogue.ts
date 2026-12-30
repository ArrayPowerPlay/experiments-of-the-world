/**
 * The experiments on the home page, from the oldest to the newest. Those without a page yet stand covered with a cloth.
 * Years and the reading behind them: docs/sources.md.
 */
import type { Localized } from '../i18n';
import type { ExperimentId } from '../router/routes';

/** Every place in the row. */
export type StopId = ExperimentId | 'newton' | 'young' | 'mendel' | 'rutherford';

/** One place in the row. */
export interface Stop {
  id: StopId;
  /** The page it leads to, or null while the experiment is still covered. */
  opens: ExperimentId | null;
  /** Place on the time line; negative before our era. */
  year: number;
  /** The year as it is written, for example "about 1590". */
  when: Localized;
  title: Localized;
  /** The question the experiment answers. */
  question: Localized;
}

export const STOPS: readonly Stop[] = [
  {
    id: 'eratosthenes', opens: 'eratosthenes', year: -240,
    when: { en: '3rd century BC', vi: 'thế kỷ 3 TCN' },
    title: { en: 'Eratosthenes measures the Earth', vi: 'Eratosthenes đo Trái Đất' },
    question: { en: 'How can a shadow measure the whole Earth?', vi: 'Làm sao một cái bóng đo được cả Trái Đất?' },
  },
  {
    id: 'galileo', opens: 'galileo', year: 1590,
    when: { en: 'about 1590', vi: 'khoảng năm 1590' },
    title: { en: 'Galileo and the falling objects', vi: 'Galileo và vật rơi' },
    question: { en: 'Do heavy things fall faster?', vi: 'Vật nặng có rơi nhanh hơn không?' },
  },
  {
    id: 'newton', opens: 'newton', year: 1666,
    when: { en: '1666', vi: '1666' },
    title: { en: 'Newton and the prism', vi: 'Newton và lăng kính' },
    question: { en: 'Where do the colours come from?', vi: 'Màu sắc từ đâu ra?' },
  },
  {
    id: 'young', opens: 'young', year: 1801,
    when: { en: '1801', vi: '1801' },
    title: { en: 'Young and the two slits', vi: 'Young và hai khe' },
    question: { en: 'Can light and light make darkness?', vi: 'Ánh sáng cộng ánh sáng có thể thành bóng tối không?' },
  },
  {
    id: 'mendel', opens: null, year: 1865,
    when: { en: '1865', vi: '1865' },
    title: { en: 'Mendel and the peas', vi: 'Mendel và đậu Hà Lan' },
    question: { en: 'Why does a grandchild look like a grandparent?', vi: 'Vì sao cháu lại giống ông bà?' },
  },
  {
    id: 'rutherford', opens: null, year: 1909,
    when: { en: '1909', vi: '1909' },
    title: { en: 'Rutherford and the gold foil', vi: 'Rutherford và lá vàng' },
    question: { en: 'What is inside an atom?', vi: 'Bên trong nguyên tử có gì?' },
  },
];
