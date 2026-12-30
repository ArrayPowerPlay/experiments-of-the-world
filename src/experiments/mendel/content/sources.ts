/**
 * Historical and scientific sources behind the Mendel and the Peas lesson texts.
 * Every claim in `story.ts` and `deepDive.ts` cites one or more entries below,
 * matching the "Mendel and the peas" section of `docs/sources.md`.
 */
import type { Source } from '../../../story/types';

export const SOURCES: readonly Source[] = [
  {
    id: 'nhgri-mendel',
    label: {
      en: 'NHGRI / genome.gov: Gregor Mendel and pea genetics (~28,000 plants, 1856–1863)',
      vi: 'NHGRI / genome.gov: Gregor Mendel và di truyền học đậu Hà Lan (~28.000 cây, 1856–1863, tiếng Anh)',
    },
    url: 'https://www.genome.gov/',
  },
  {
    id: 'jic-mendel',
    label: {
      en: 'John Innes Centre: Gregor Mendel’s pea experiments and heritage',
      vi: 'Trung tâm John Innes: Các thí nghiệm đậu Hà Lan của Gregor Mendel (tiếng Anh)',
    },
    url: 'https://www.jic.ac.uk/',
  },
  {
    id: 'mendel-1866',
    label: {
      en: 'Gregor Mendel, Versuche über Pflanzen-Hybriden (lectures Feb–Mar 1865, published 1866; via ESP)',
      vi: 'Gregor Mendel, Thí nghiệm lai thực vật (báo cáo tháng 2–3/1865, in 1866; qua ESP, tiếng Anh)',
    },
    url: 'https://www.esp.org/',
  },
  {
    id: 'pmc-mendel',
    label: {
      en: 'NIH / PubMed Central: Mendel’s published F2 pea counts (6,022 yellow : 2,001 green)',
      vi: 'NIH / PubMed Central: Số liệu đời F2 do Mendel công bố (6.022 vàng : 2.001 xanh, tiếng Anh)',
    },
    url: 'https://www.ncbi.nlm.nih.gov/pmc/',
  },
  {
    id: 'brown-mendel',
    label: {
      en: 'Brown University: Mendel’s seed shape F2 counts (5,474 round : 1,850 wrinkled)',
      vi: 'Đại học Brown: Số liệu hình dạng hạt đời F2 của Mendel (5.474 trơn : 1.850 nhăn, tiếng Anh)',
    },
    url: 'https://www.brown.edu/',
  },
  {
    id: 'wiki-mendel',
    label: {
      en: 'Wikipedia: Gregor Mendel and 1900 rediscovery (de Vries, Correns, Tschermak)',
      vi: 'Wikipedia: Gregor Mendel và sự tái khám phá năm 1900 (de Vries, Correns, Tschermak, tiếng Anh)',
    },
    url: 'https://en.wikipedia.org/wiki/Gregor_Mendel',
  },
  {
    id: 'wiki-fisher',
    label: {
      en: 'Wikipedia: Mendel–Fisher controversy (R. A. Fisher, 1936)',
      vi: 'Wikipedia: Tranh luận Mendel–Fisher (R. A. Fisher, 1936, tiếng Anh)',
    },
    url: 'https://en.wikipedia.org/wiki/Mendel%E2%80%93Fisher_controversy',
  },
];
