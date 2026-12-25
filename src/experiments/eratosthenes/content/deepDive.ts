/**
 * "Dig deeper" content for the Eratosthenes lesson:
 * the three formulas (circumference, shadow, flatSun), a worked example using
 * the visitor's distance, and every way the simulation simplifies reality.
 */
import { EARTH_STADIA } from '../layout';
import { flatSunHeight } from '../physics';
import { readingsOf } from '../state/readings';
import { formatExactAngle, formatSlicesInProse, formatWhole } from './format';
import type { EraDeepDive } from './types';

/** Short stadion length used in Wikipedia's History of geodesy (metres). */
const SHORT_STADION_M = 157.5;
/** Attic/Ptolemaic stadion length used in Wikipedia's Stadion page (metres). */
const LONG_STADION_M = 185;
/** Modern polar (meridional) circumference rounded to the nearest kilometre. */
const POLAR_CIRCUMFERENCE_KM = 40_008;

/** Builds the formulas, a live example for `distanceStadia`, and the list of simplifications. */
export function deepDiveFor(distanceStadia: number): EraDeepDive {
  const readings = readingsOf({ sunAngleDeg: 0, distanceStadia });
  const angleDeg = Math.abs(readings.alexandriaDeg);
  const sharePct = Math.round(readings.alexandriaShadowShare * 100);
  const heightStadia = Math.round(flatSunHeight(distanceStadia, angleDeg) ?? 0);

  const slicesEn = formatSlicesInProse(readings.slices, 'en');
  const slicesVi = formatSlicesInProse(readings.slices, 'vi');

  const shortKm = Math.round((EARTH_STADIA * SHORT_STADION_M) / 1000);
  const longKm = Math.round((EARTH_STADIA * LONG_STADION_M) / 1000);

  return {
    formulas: [
      {
        id: 'circumference',
        title: { en: 'Circumference of the Earth', vi: 'Chu vi Trái Đất' },
        text: {
          en: 'The angle at the centre takes up α out of a full 360° circle. So the ground between the cities is the same fraction of the whole way round. Multiply the distance by 360° / α to get the circumference.',
          vi: 'Góc ở tâm Trái Đất chiếm α trên trọn vòng tròn 360°. Vậy quãng đường giữa hai thành phố cũng chiếm đúng chừng đó phần của cả vòng Trái Đất. Nhân quãng đường với 360° / α là ra chu vi.',
        },
        symbols: [
          { symbol: 'C', meaning: { en: 'distance round the Earth, in stadia', vi: 'chu vi Trái Đất, tính bằng stadion' } },
          { symbol: 'D', meaning: { en: 'distance between the two cities, in stadia', vi: 'khoảng cách giữa hai thành phố, tính bằng stadion' } },
          { symbol: 'α', meaning: { en: 'shadow angle in Alexandria when Syene has none', vi: 'góc bóng ở Alexandria khi Syene không có bóng' } },
        ],
      },
      {
        id: 'shadow',
        title: { en: 'Shadow length and equal angles', vi: 'Độ dài bóng và hai góc bằng nhau' },
        text: {
          en: 'Because the sun’s rays arrive parallel and cross the line running from the Earth’s centre straight up through the stick, the angle at the centre equals the shadow angle at the top of the stick (alternate angles). The stick and its shadow form a right triangle, so the shadow length equals the stick multiplied by tan α.',
          vi: 'Vì các tia nắng đi song song và cắt đường thẳng nối từ tâm Trái Đất đi thẳng lên qua cây cọc, nên góc ở tâm Trái Đất bằng đúng góc bóng ở đỉnh cây cọc (hai góc so le trong). Cây cọc và bóng của nó tạo thành một tam giác vuông, nên độ dài bóng bằng chiều cao cọc nhân tan α.',
        },
        symbols: [
          { symbol: 's', meaning: { en: 'length of the shadow on level ground', vi: 'độ dài cái bóng trên nền phẳng' } },
          { symbol: 'L', meaning: { en: 'height of the stick (gnomon)', vi: 'chiều cao cây cọc' } },
          { symbol: 'α', meaning: { en: 'shadow angle from the stick to the sun ray', vi: 'góc bóng hợp bởi cây cọc và tia nắng' } },
        ],
      },
      {
        id: 'flatSun',
        title: { en: 'If the Earth were flat', vi: 'Nếu Trái Đất phẳng' },
        text: {
          en: 'On a flat Earth with the sun straight above Syene, the sun, Syene and Alexandria form a right triangle. From the same distance D and shadow angle α, the sun would have to sit at height H = D / tan α.',
          vi: 'Trên Trái Đất phẳng với mặt trời ở ngay trên đầu Syene, thì mặt trời, Syene và Alexandria tạo thành một tam giác vuông. Với cùng khoảng cách D và góc bóng α, mặt trời sẽ phải ở độ cao H = D / tan α.',
        },
        symbols: [
          { symbol: 'H', meaning: { en: 'height of the sun above a flat Earth, in stadia', vi: 'độ cao mặt trời trên Trái Đất phẳng, tính bằng stadion' } },
          { symbol: 'D', meaning: { en: 'distance between the two cities, in stadia', vi: 'khoảng cách giữa hai thành phố, tính bằng stadion' } },
          { symbol: 'α', meaning: { en: 'shadow angle in Alexandria', vi: 'góc bóng ở Alexandria' } },
        ],
      },
    ],
    example: [
      {
        text: {
          en: `With D = ${formatWhole(distanceStadia, 'en')} stadia and α = ${formatExactAngle(angleDeg, 'en')}: there are ${slicesEn.rounded ? 'about ' : ''}${slicesEn.slices} slices in 360°, so C = ${formatWhole(distanceStadia, 'en')} × 360° / ${formatExactAngle(angleDeg, 'en')} = ${formatWhole(EARTH_STADIA, 'en')} stadia.`,
          vi: `Với D = ${formatWhole(distanceStadia, 'vi')} stadion và α = ${formatExactAngle(angleDeg, 'vi')}: cả vòng 360° có ${slicesVi.rounded ? 'khoảng ' : ''}${slicesVi.slices} phần, nên C = ${formatWhole(distanceStadia, 'vi')} × 360° / ${formatExactAngle(angleDeg, 'vi')} = ${formatWhole(EARTH_STADIA, 'vi')} stadion.`,
        },
      },
      {
        text: {
          en: `Shadow length: s = L × tan ${formatExactAngle(angleDeg, 'en')}, which gives about ${sharePct}% of the stick.`,
          vi: `Độ dài bóng: s = L × tan ${formatExactAngle(angleDeg, 'vi')}, tức là dài bằng khoảng ${sharePct}% cây cọc.`,
        },
      },
      {
        text: {
          en: `In kilometres: ${formatWhole(EARTH_STADIA, 'en')} × 157.5 m = ${formatWhole(shortKm, 'en')} km; × 185 m = ${formatWhole(longKm, 'en')} km. Measured today through the poles: ${formatWhole(POLAR_CIRCUMFERENCE_KM, 'en')} km. We give the range because nobody knows which stadion he used; picking the best one would be cheating.`,
          vi: `Đổi ra kilômét: ${formatWhole(EARTH_STADIA, 'vi')} × 157,5 m = ${formatWhole(shortKm, 'vi')} km; × 185 m = ${formatWhole(longKm, 'vi')} km. Số đo hiện nay qua hai cực là ${formatWhole(POLAR_CIRCUMFERENCE_KM, 'vi')} km. Chúng tôi nêu cả khoảng vì không ai biết ông đã dùng loại stadion nào; chọn riêng con số khớp nhất thì là ăn gian.`,
        },
      },
      {
        text: {
          en: `On a flat Earth, the sun would stand H = ${formatWhole(distanceStadia, 'en')} / tan ${formatExactAngle(angleDeg, 'en')} ≈ ${formatWhole(heightStadia, 'en')} stadia high.`,
          vi: `Trên Trái Đất phẳng, mặt trời sẽ phải ở độ cao H = ${formatWhole(distanceStadia, 'vi')} / tan ${formatExactAngle(angleDeg, 'vi')} ≈ ${formatWhole(heightStadia, 'vi')} stadion.`,
        },
      },
    ],
    simplifications: [
      {
        text: {
          en: `The model Earth is given ${formatWhole(EARTH_STADIA, 'en')} stadia, so every distance leads to that number. The scene shows how the reasoning works; it does not prove the size.`,
          vi: `Trái Đất mô hình được đặt sẵn chu vi ${formatWhole(EARTH_STADIA, 'vi')} stadion, nên khoảng cách nào cũng dẫn về con số đó. Cảnh này cho thấy cách suy luận, không phải để chứng minh kích thước thật.`,
        },
      },
      {
        text: {
          en: 'The Earth is drawn far too small so you can see the curve, but all angles are true.',
          vi: 'Trái Đất được vẽ nhỏ hơn thật rất nhiều để bạn thấy độ cong, còn mọi góc đều đúng thật.',
        },
      },
      {
        text: {
          en: 'The stick in Syene is our addition; the old story has only the well.',
          vi: 'Cây cọc ở Syene là do chúng tôi thêm vào; câu chuyện xưa chỉ có cái giếng.',
        },
      },
      {
        text: {
          en: 'Dragging the sun changes the day of the year, always at noon.',
          vi: 'Kéo mặt trời là đổi ngày trong năm, lúc nào cũng ở giữa trưa.',
        },
      },
      {
        text: {
          en: 'In reality, Syene lies a little north of the line where the sun can stand straight overhead, and Alexandria lies about 3° of longitude west of Syene, not directly north.',
          vi: 'Ngoài đời, Syene nằm hơi chếch lên phía bắc so với đường nơi mặt trời có thể rọi thẳng đứng, còn Alexandria nằm lệch khoảng 3° kinh độ về phía tây so với Syene, chứ không thẳng hướng bắc.',
        },
      },
    ],
  };
}
