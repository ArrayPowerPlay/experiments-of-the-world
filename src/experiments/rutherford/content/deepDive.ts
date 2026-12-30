/**
 * "Dig deeper" content for the Rutherford gold-foil lesson:
 * hyperbolic Coulomb deflection, distance of closest approach d₀, symbol meanings,
 * a worked example at Eₖ = 5.5 MeV and Z = 79 (d₀ ≈ 41.4 fm, b = d₀/2 -> 90°),
 * and explicit modelling simplifications.
 */
import { GOLD_Z } from '../layout';
import { closestApproachD0 } from '../physics';
import { formatFm } from './format';
import type { RutherfordDeepDive } from './types';

/** Worked example alpha kinetic energy in MeV (matching the lesson default). */
const EXAMPLE_ENERGY_MEV = 5.5;

/** Builds the formulas, worked example, and simplifications for "Dig deeper". */
export function buildDeepDive(): RutherfordDeepDive {
  const exampleD0 = closestApproachD0(EXAMPLE_ENERGY_MEV, GOLD_Z);

  return {
    formulas: [
      {
        id: 'deflection',
        title: {
          en: 'Hyperbolic Coulomb deflection angle',
          vi: 'Góc lệch Coulomb theo đường hypebol',
        },
        text: {
          en: 'Because both the alpha particle (+2e) and the gold nucleus (+Ze) are positively charged, they repel with an inverse-square electric force. The particle swings smoothly around the nucleus along a hyperbola, bending sharply whenever its aim offset b is small compared to d₀.',
          vi: 'Vì cả hạt alpha (+2e) và hạt nhân vàng (+Ze) đều mang điện dương nên chúng đẩy nhau theo định luật tỉ lệ nghịch bình phương khoảng cách. Hạt alpha lượn quanh hạt nhân theo một đường hypebol và bẻ ngoặt mạnh khi độ lệch ngắm b nhỏ so với d₀.',
        },
        symbols: [
          { symbol: 'θ', meaning: { en: 'deflection angle measured from the original forward direction', vi: 'góc lệch đo từ phương bay thẳng ban đầu' } },
          { symbol: 'd₀', meaning: { en: 'head-on distance of closest approach between alpha and nucleus', vi: 'khoảng cách tiếp cận gần nhất khi va chạm trực diện' } },
          { symbol: 'b', meaning: { en: 'impact parameter: sideways aim offset from the nucleus centre', vi: 'tham số va chạm: độ lệch ngang so với tâm hạt nhân' } },
        ],
      },
      {
        id: 'closestApproach',
        title: {
          en: 'Distance of closest approach (head-on turn point)',
          vi: 'Khoảng cách tiếp cận gần nhất (điểm quay đầu trực diện)',
        },
        text: {
          en: 'For a dead-centre hit (b = 0), the alpha particle slows to a stop when all of its kinetic energy Eₖ turns into electric potential energy, then shoots straight back along its incoming path.',
          vi: 'Khi bắn trúng chính tâm (b = 0), hạt alpha chậm dần rồi dừng lại đúng lúc toàn bộ động năng Eₖ chuyển thành thế năng điện, sau đó bật thẳng ngược lại theo đúng đường cũ.',
        },
        symbols: [
          { symbol: 'Z', meaning: { en: `atomic number of the foil metal (Z = ${GOLD_Z} for gold)`, vi: `số hiệu nguyên tử của kim loại lá mỏng (Z = ${GOLD_Z} với vàng)` } },
          { symbol: 'e', meaning: { en: 'elementary charge (alpha carries +2e, nucleus carries +Ze)', vi: 'điện tích nguyên tố (hạt alpha mang +2e, hạt nhân mang +Ze)' } },
          { symbol: 'ε₀', meaning: { en: 'vacuum permittivity constant', vi: 'hằng số điện môi chân không' } },
          { symbol: 'Eₖ', meaning: { en: 'incoming kinetic energy of the alpha particle (MeV)', vi: 'động năng ban đầu của hạt alpha (MeV)' } },
        ],
      },
    ],
    example: [
      {
        text: {
          en: `For a typical ${EXAMPLE_ENERGY_MEV} MeV alpha particle striking gold (Z = ${GOLD_Z}), using e² / (4πε₀) ≈ 1.44 MeV·fm gives d₀ = (2 × 79 × 1.44) / 5.5 ≈ ${formatFm(exampleD0, 'en')}.`,
          vi: `Với một hạt alpha điển hình có năng lượng ${String(EXAMPLE_ENERGY_MEV).replace('.', ',')} MeV bắn vào vàng (Z = ${GOLD_Z}), dùng e² / (4πε₀) ≈ 1,44 MeV·fm ta được d₀ = (2 × 79 × 1,44) / 5,5 ≈ ${formatFm(exampleD0, 'vi')}.`,
        },
      },
      {
        text: {
          en: 'If the particle is aimed sideways by exactly half that distance (b = d₀ / 2, so b / d₀ = 0.50), then tan(θ / 2) = 1, giving a crisp right-angle deflection of θ = 90°!',
          vi: 'Nếu hạt được ngắm lệch ngang đúng bằng một nửa khoảng cách đó (b = d₀ / 2, tức b / d₀ = 0,50), thì tan(θ / 2) = 1, tạo ra góc lệch vuông chính xác θ = 90°!',
        },
      },
    ],
    simplifications: [
      {
        text: {
          en: 'Scale warning: the gold nucleus and alpha particles are drawn far larger than true scale. A real gold nucleus is roughly 10,000–20,000 times smaller in diameter than the atom around it — if the nucleus were drawn to scale here, it would be invisible.',
          vi: 'Lưu ý tỉ lệ: hạt nhân vàng và hạt alpha được vẽ lớn hơn rất nhiều so với kích thước thật. Đường kính hạt nhân vàng thực tế nhỏ hơn nguyên tử khoảng 10.000–20.000 lần — nếu vẽ đúng tỉ lệ, bạn sẽ không thể nhìn thấy nó.',
        },
      },
      {
        text: {
          en: 'Burst rate note: in the educational close-up, random bursts aim near a single gold nucleus so you can witness bounce-backs quickly without clicking 20,000 times. In Geiger and Marsden’s 1909 platinum reflector test, only about 1 in 8,000 alpha particles bounced past 90°.',
          vi: 'Lưu ý tỉ lệ loạt bắn: trong góc nhìn cận cảnh này, các loạt bắn ngẫu nhiên được ngắm quanh một hạt nhân vàng để bạn quan sát được hạt bật ngược ngay mà không phải bấm 20.000 lần. Trong thí nghiệm năm 1909 của Geiger và Marsden với tấm bạch kim, chỉ khoảng 1 trong 8.000 hạt alpha bật ngược hơn 90°.',
        },
      },
      {
        text: {
          en: 'Fixed nucleus and classical motion: gold atoms are about 50 times heavier than alpha particles, so we hold the nucleus still (ignoring tiny recoil) and use classical Coulomb paths without quantum wave effects or nuclear strong-force collisions at very high energies.',
          vi: 'Hạt nhân đứng yên và cơ học cổ điển: nguyên tử vàng nặng gấp khoảng 50 lần hạt alpha, nên ta xem hạt nhân đứng yên (bỏ qua độ giật nhỏ) và dùng quỹ đạo Coulomb cổ điển, chưa xét hiệu ứng sóng lượng tử hay lực hạt nhân mạnh ở năng lượng rất cao.',
        },
      },
    ],
  };
}
