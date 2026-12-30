/**
 * Historical and scientific sources behind the Young double-slit lesson texts.
 * Every claim in `story.ts` cites one or more entries below.
 */
import type { Source } from '../../../story/types';

export const SOURCES: readonly Source[] = [
  {
    id: 'young-1802',
    label: {
      en: 'Royal Society: Thomas Young, On the Theory of Light and Colours (Phil. Trans. 92, 1802)',
      vi: 'Hội Hoàng gia: Thomas Young, Về lý thuyết ánh sáng và màu sắc (Phil. Trans. 92, 1802, tiếng Anh)',
    },
    url: 'https://doi.org/10.1098/rstl.1802.0004',
  },
  {
    id: 'young-1804',
    label: {
      en: 'Royal Society: Thomas Young, Experiments and Calculations Relative to Physical Optics (Phil. Trans. 94, 1804)',
      vi: 'Hội Hoàng gia: Thomas Young, Các thí nghiệm và tính toán về quang học vật lý (Phil. Trans. 94, 1804, tiếng Anh)',
    },
    url: 'https://doi.org/10.1098/rstl.1804.0001',
  },
  {
    id: 'young-1807',
    label: {
      en: 'Thomas Young, A Course of Lectures on Natural Philosophy and the Mechanical Arts (1807, Vol. 1)',
      vi: 'Thomas Young, Các bài giảng về triết học tự nhiên và cơ học (1807, Tập 1, tiếng Anh)',
    },
    url: 'https://archive.org/details/courseoflectures01youn',
  },
  {
    id: 'britannica-huygens',
    label: {
      en: 'Encyclopædia Britannica: Huygens’ principle (1690 wave theory vs Newton’s particles)',
      vi: 'Encyclopædia Britannica: Nguyên lý Huygens (lý thuyết sóng 1690 và mô hình hạt của Newton, tiếng Anh)',
    },
    url: 'https://www.britannica.com/science/Huygens-principle',
  },
  {
    id: 'britannica-arago',
    label: {
      en: 'Encyclopædia Britannica: Arago spot (Fresnel’s 1818 wave theory memoir and Arago’s test)',
      vi: 'Encyclopædia Britannica: Điểm sáng Arago (công trình năm 1818 của Fresnel và thí nghiệm của Arago, tiếng Anh)',
    },
    url: 'https://www.britannica.com/science/Arago-spot',
  },
  {
    id: 'maxwell-1865',
    label: {
      en: 'Royal Society: James Clerk Maxwell, A Dynamical Theory of the Electromagnetic Field (read 1864, Phil. Trans. 155, 1865)',
      vi: 'Hội Hoàng gia: James Clerk Maxwell, Lý thuyết động lực học của trường điện từ (đọc 1864, Phil. Trans. 155, 1865, tiếng Anh)',
    },
    url: 'https://royalsocietypublishing.org/',
  },
  {
    id: 'wiki-double-slit',
    label: {
      en: 'Wikipedia: Double-slit experiment (history and quantum extensions)',
      vi: 'Wikipedia: Thí nghiệm hai khe (lịch sử và mở rộng lượng tử, tiếng Anh)',
    },
    url: 'https://en.wikipedia.org/wiki/Double-slit_experiment',
  },
];
