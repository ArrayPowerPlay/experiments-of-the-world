/**
 * Verified historical and scientific sources behind the Rutherford gold-foil lesson texts.
 * Every source matches `docs/sources.md` (verified 2026-12-30).
 */
import type { Source } from '../../../story/types';

/** Ordered list of sources cited by `story.ts` and `deepDive.ts`. */
export const SOURCES: readonly Source[] = [
  {
    id: 'geiger-marsden-1909',
    label: {
      en: 'Geiger & Marsden (1909), “On a Diffuse Reflection of the α-Particles”, Proc. R. Soc. A 82(557): 495–500',
      vi: 'Geiger & Marsden (1909), “Về sự phản xạ khuếch tán của các hạt α”, Proc. R. Soc. A 82(557): 495–500 (tiếng Anh)',
    },
    url: 'https://doi.org/10.1098/rspa.1909.0054',
  },
  {
    id: 'rutherford-1911',
    label: {
      en: 'Rutherford (1911), “The Scattering of α and β Particles by Matter and the Structure of the Atom”, Phil. Mag. 21: 669–688',
      vi: 'Rutherford (1911), “Sự tán xạ hạt α và β bởi vật chất và cấu trúc nguyên tử”, Phil. Mag. 21: 669–688 (tiếng Anh)',
    },
    url: 'https://en.wikipedia.org/wiki/Rutherford_scattering',
  },
  {
    id: 'geiger-marsden-1913',
    label: {
      en: 'Geiger & Marsden (1913), “The Laws of Deflexion of α Particles through Large Angles”, Phil. Mag.',
      vi: 'Geiger & Marsden (1913), “Các định luật lệch góc lớn của hạt α”, Phil. Mag. (tiếng Anh)',
    },
    url: 'https://en.wikipedia.org/wiki/Rutherford_scattering_experiments',
  },
  {
    id: 'rutherford-1936',
    label: {
      en: 'Rutherford (1936 Cambridge lecture; published 1938 in Background to Modern Science)',
      vi: 'Rutherford (bài giảng tại Cambridge năm 1936; in năm 1938 trong Background to Modern Science, tiếng Anh)',
    },
    url: 'https://archive.org/',
  },
  {
    id: 'wiki-rutherford',
    label: {
      en: 'Wikipedia: Rutherford scattering (atomic and nuclear scale, scattering law)',
      vi: 'Wikipedia: Tán xạ Rutherford (kích thước nguyên tử, hạt nhân và định luật tán xạ, tiếng Anh)',
    },
    url: 'https://en.wikipedia.org/wiki/Rutherford_scattering',
  },
];
