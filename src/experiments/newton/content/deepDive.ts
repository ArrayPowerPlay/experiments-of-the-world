/**
 * "Dig deeper" content for the Newton prism lesson:
 * Snell's law, minimum deviation, a worked example with the visitor's chosen glass,
 * and every way the room model simplifies reality (including the FAN angle scaling and indigo).
 */
import { APEX_DEG, FAN, LIGHT_NM } from '../layout';
import { GLASSES, minDeviationDeg, refractiveIndex } from '../physics';
import type { GlassId } from '../types';
import { formatAngle, formatIndex, formatNm, glassNameFor } from './format';
import type { NewtonDeepDive } from './types';

/** Builds the formulas, a live example for `glass`, and the list of simplifications. */
export function deepDiveFor(glass: GlassId): NewtonDeepDive {
  const nRed = refractiveIndex(glass, LIGHT_NM.red);
  const nMid = refractiveIndex(glass, LIGHT_NM.middle);
  const nViolet = refractiveIndex(glass, LIGHT_NM.violet);
  const devRed = minDeviationDeg(glass, LIGHT_NM.red);
  const devMid = minDeviationDeg(glass, LIGHT_NM.middle);
  const devViolet = minDeviationDeg(glass, LIGHT_NM.violet);
  const spreadDeg = devViolet - devRed;

  const model = GLASSES[glass];
  const nameEn = glassNameFor(glass, 'en');
  const nameVi = glassNameFor(glass, 'vi');

  return {
    formulas: [
      {
        id: 'snell',
        title: { en: 'Snell’s law of refraction', vi: 'Định luật khúc xạ Snell' },
        text: {
          en: 'When a ray crosses from air into glass (or back out), it bends according to the refractive index n of each medium. Because n is slightly larger for violet than for red, violet bends further from the straight line at both faces of the prism.',
          vi: 'Khi đi từ không khí vào kính (hoặc ngược lại), tia sáng đổi hướng theo chiết suất n của từng chất. Vì n của màu tím hơi lớn hơn màu đỏ, tia màu tím bị bẻ lệch mạnh hơn ở cả hai mặt lăng kính.',
        },
        symbols: [
          { symbol: 'n_1', meaning: { en: 'refractive index of the first medium (about 1.000 for air)', vi: 'chiết suất môi trường thứ nhất (không khí xấp xỉ 1,000)' } },
          { symbol: 'n_2', meaning: { en: 'refractive index of the second medium (glass)', vi: 'chiết suất môi trường thứ hai (thủy tinh)' } },
          { symbol: 'θ_1', meaning: { en: 'angle between the incoming ray and the normal (perpendicular) line to the surface', vi: 'góc giữa tia tới và đường vuông góc với mặt kính' } },
          { symbol: 'θ_2', meaning: { en: 'angle between the bent ray and the normal line', vi: 'góc giữa tia khúc xạ và đường vuông góc với mặt kính' } },
        ],
      },
      {
        id: 'minDeviation',
        title: { en: 'Position of least deviation', vi: 'Vị trí lệch cực tiểu' },
        text: {
          en: 'When the ray travels symmetrically through the prism, its total bend δ reaches its smallest value. That makes the band stand lowest on the wall in this room.',
          vi: 'Khi tia sáng đi đối xứng qua lăng kính, tổng góc lệch δ đạt giá trị nhỏ nhất. Đó chính là vị trí dải màu đứng thấp nhất trên tường trong căn phòng này.',
        },
        symbols: [
          { symbol: 'n', meaning: { en: 'refractive index of the glass at that colour', vi: 'chiết suất của kính ở màu đó' } },
          { symbol: 'A', meaning: { en: `apex angle of the prism (${APEX_DEG}° here)`, vi: `góc đỉnh của lăng kính (ở đây là ${APEX_DEG}°)` } },
          { symbol: 'δ', meaning: { en: 'least deviation angle between the incoming and outgoing ray', vi: 'góc lệch nhỏ nhất giữa tia đi vào và tia đi ra' } },
        ],
      },
    ],
    example: [
      {
        text: {
          en: `Present glass: ${nameEn} (${model.name}). Its refractive index is n = ${formatIndex(nRed, 'en')} for red (${formatNm(LIGHT_NM.red, 'en')}), ${formatIndex(nMid, 'en')} for green (${formatNm(LIGHT_NM.middle, 'en')}), and ${formatIndex(nViolet, 'en')} for violet (${formatNm(LIGHT_NM.violet, 'en')}).`,
          vi: `Loại kính hiện tại: ${nameVi} (${model.name}). Chiết suất lần lượt là n = ${formatIndex(nRed, 'vi')} với màu đỏ (${formatNm(LIGHT_NM.red, 'vi')}), ${formatIndex(nMid, 'vi')} với màu xanh lá (${formatNm(LIGHT_NM.middle, 'vi')}), và ${formatIndex(nViolet, 'vi')} với màu tím (${formatNm(LIGHT_NM.violet, 'vi')}).`,
        },
      },
      {
        text: {
          en: `With an apex angle A = ${APEX_DEG}°, the least deviation is ${formatAngle(devRed, 'en')} for red, ${formatAngle(devMid, 'en')} for green, and ${formatAngle(devViolet, 'en')} for violet. That gives a true spread of ${formatAngle(spreadDeg, 'en')} between red and violet.`,
          vi: `Với góc đỉnh A = ${APEX_DEG}°, góc lệch nhỏ nhất là ${formatAngle(devRed, 'vi')} cho màu đỏ, ${formatAngle(devMid, 'vi')} cho màu xanh lá, và ${formatAngle(devViolet, 'vi')} cho màu tím. Chênh lệch thật giữa màu đỏ và màu tím chỉ là ${formatAngle(spreadDeg, 'vi')}.`,
        },
      },
    ],
    simplifications: [
      {
        text: {
          en: `The real spread between red and violet is only a couple of degrees. Behind every prism we draw the angle between each colour and green ${FAN} times wider than real so the band is easy to see.`,
          vi: `Độ mở thật giữa tia đỏ và tia tím chỉ vài độ. Sau mỗi lăng kính, chúng tôi vẽ góc lệch giữa từng màu với tia xanh lá rộng gấp ${FAN} lần thật để bạn nhìn rõ dải màu.`,
        },
      },
      {
        text: {
          en: 'The second prism is simplified. In his 1672 crucial experiment Newton used two boards with small holes about 12 feet apart before the second prism. To rejoin the spread-out colours into white light, his later Opticks (1704) used a convex lens (or a lens between two prisms).',
          vi: 'Cách bố trí lăng kính thứ hai đã được đơn giản hóa. Trong thí nghiệm then chốt năm 1672, Newton dùng hai tấm bảng có lỗ nhỏ cách nhau khoảng 12 foot trước lăng kính thứ hai. Để gom các màu đã tách thành ánh sáng trắng, cuốn Opticks (1704) sau này của ông dùng thấu kính hội tụ (hoặc thấu kính đặt giữa hai lăng kính).',
        },
      },
      {
        text: {
          en: 'What about “indigo”? A prism casts a smooth, continuous band of colours with no sharp borders. In Opticks (Book I, Part II, Prop. III and VI), Newton divided the band into seven colours—adding orange and indigo—in proportion to the seven intervals of a musical scale.',
          vi: 'Còn màu “chàm” (indigo) thì sao? Lăng kính tạo ra dải màu chuyển tiếp liền mạch, không có ranh giới cứng. Trong cuốn Opticks (Quyển I, Phần II, Mệnh đề III và VI), Newton chia dải màu thành bảy màu—thêm cam và chàm—theo tỉ lệ của bảy quãng trong một thang âm nhạc.',
        },
      },
      {
        text: {
          en: `Our two glasses (${GLASSES.crown.name} and ${GLASSES.flint.name}) use modern SCHOTT Sellmeier optical data so every angle follows Snell’s law accurately; Newton did not have those named glass formulas in 1666.`,
          vi: `Hai loại kính (${GLASSES.crown.name} và ${GLASSES.flint.name}) dùng dữ liệu quang học hiện đại của SCHOTT để mọi góc đều đúng định luật Snell; năm 1666 Newton chưa có các công thức kính này.`,
        },
      },
    ],
  };
}
