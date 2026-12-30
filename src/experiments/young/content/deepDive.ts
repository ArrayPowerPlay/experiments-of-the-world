/**
 * "Dig deeper" content for the Young double-slit lesson:
 * the Fraunhofer intensity formula, fringe spacing Δy = λL / d, symbol meanings,
 * a worked example (550 nm, 1 m, 200 µm -> 2.75 mm), and the model's simplifications.
 */
import { SCREEN_DISTANCE_M, SLIT_WIDTH_UM } from '../layout';
import { computeFringeSpacingMm, formatMm, formatNm, formatUm } from './format';
import type { YoungDeepDive } from './types';

/** Worked example parameters (matching the lesson's starting green light setup). */
const EXAMPLE_LAMBDA_NM = 550;
const EXAMPLE_D_UM = 200;

/** Builds the formulas, worked example, and simplifications for "Dig deeper". */
export function buildDeepDive(): YoungDeepDive {
  const exampleSpacing = computeFringeSpacingMm(EXAMPLE_LAMBDA_NM, EXAMPLE_D_UM);

  return {
    formulas: [
      {
        id: 'intensity',
        title: {
          en: 'Two-slit intensity (Fraunhofer pattern)',
          vi: 'Cường độ sáng qua hai khe (mẫu Fraunhofer)',
        },
        text: {
          en: 'The brightness on the screen is the product of two parts: a fast ripple from the two slits interfering, multiplied by a slow outer fade caused by the finite width of each individual slit.',
          vi: 'Độ sáng trên màn là tích của hai phần: phần dao động nhanh do hai khe giao thoa với nhau, nhân với phần mờ dần chậm rãi ở hai bên do mỗi khe có độ rộng hữu hạn.',
        },
        symbols: [
          { symbol: 'I_0', meaning: { en: 'brightness at the very centre of the screen (with both slits open)', vi: 'độ sáng tại chính giữa màn (khi cả hai khe mở)' } },
          { symbol: 'δ', meaning: { en: 'phase difference between waves from the two slits', vi: 'độ lệch pha giữa sóng từ hai khe' } },
          { symbol: 'β', meaning: { en: 'half the phase difference across one slit’s own width', vi: 'nửa độ lệch pha qua bề rộng của một khe' } },
          { symbol: 'θ', meaning: { en: 'angle from the screen centre line to the spot you look at', vi: 'góc lệch so với đường giữa màn' } },
        ],
      },
      {
        id: 'spacing',
        title: {
          en: 'Distance between neighbouring bright fringes',
          vi: 'Khoảng cách giữa hai vạch sáng liền kề',
        },
        text: {
          en: 'For small angles, neighbouring bright stripes are evenly spaced. Longer wavelengths (red) or closer slits make wider stripes; shorter wavelengths (violet) or wider slits pack them tighter.',
          vi: 'Ở góc nhỏ, các vạch sáng kề nhau cách đều nhau. Bước sóng càng dài (đỏ) hoặc hai khe càng gần nhau thì vạch càng rộng; bước sóng ngắn (tím) hoặc hai khe càng xa thì vạch càng khít.',
        },
        symbols: [
          { symbol: 'Δy', meaning: { en: 'distance between two neighbouring bright stripes on the screen', vi: 'khoảng cách giữa hai vạch sáng cạnh nhau trên màn' } },
          { symbol: 'λ', meaning: { en: 'wavelength of the light source', vi: 'bước sóng của nguồn sáng' } },
          { symbol: 'L', meaning: { en: `distance from the slits to the screen (${SCREEN_DISTANCE_M.toFixed(1)} m here)`, vi: `khoảng cách từ hai khe tới màn (ở đây là ${SCREEN_DISTANCE_M.toFixed(1).replace('.', ',')} m)` } },
          { symbol: 'd', meaning: { en: 'centre-to-centre distance between the two slits', vi: 'khoảng cách giữa tâm hai khe' } },
        ],
      },
    ],
    example: [
      {
        text: {
          en: `Take the starting setup: green light λ = ${formatNm(EXAMPLE_LAMBDA_NM)}, screen distance L = ${SCREEN_DISTANCE_M.toFixed(1)} m, and slit separation d = ${formatUm(EXAMPLE_D_UM)}.`,
          vi: `Lấy cấu hình ban đầu: ánh sáng xanh lá λ = ${formatNm(EXAMPLE_LAMBDA_NM)}, khoảng cách tới màn L = ${SCREEN_DISTANCE_M.toFixed(1).replace('.', ',')} m, và hai khe cách nhau d = ${formatUm(EXAMPLE_D_UM)}.`,
        },
      },
      {
        text: {
          en: `Putting the numbers in metres: Δy = (550 × 10⁻⁹ m × 1.0 m) / (200 × 10⁻⁶ m) = ${formatMm(exampleSpacing, 'en')} between neighbouring bright stripes.`,
          vi: `Đổi ra mét rồi thay vào công thức: Δy = (550 × 10⁻⁹ m × 1,0 m) / (200 × 10⁻⁶ m) = ${formatMm(exampleSpacing, 'vi')} giữa hai vạch sáng liền kề.`,
        },
      },
    ],
    simplifications: [
      {
        text: {
          en: 'Waves are drawn vastly larger and slower than real light. Real visible light oscillates hundreds of trillions of times per second with wavelengths under a thousandth of a millimetre.',
          vi: 'Sóng trên bàn quang học được vẽ to và chậm hơn ánh sáng thật rất nhiều. Ánh sáng khả kiến thật dao động hàng trăm nghìn tỷ lần mỗi giây với bước sóng nhỏ hơn một phần nghìn milimét.',
        },
      },
      {
        text: {
          en: 'We show two neat slits cut into a brass plate — the modern descendant of the two-aperture diagram in Young’s 1807 lectures. In his 1803 Bakerian Lecture (published 1804), he split a narrow sunbeam with a thin slip of card (about 1/30 inch wide) held edgewise in the beam.',
          vi: 'Ở đây ta vẽ hai khe cắt gọn trên tấm đồng — dạng hiện đại bắt nguồn từ hình vẽ hai lỗ trong tập bài giảng năm 1807 của Young. Trong bài giảng Bakerian năm 1803 (xuất bản năm 1804), ông tách một tia nắng hẹp bằng một mẩu bìa mỏng (rộng khoảng 1/30 inch) đặt dọc giữa tia sáng.',
        },
      },
      {
        text: {
          en: `Our lamp emits one pure, coherent wavelength at a time so the pattern stays crisp. Real sunlight mixes all colours together, so each colour makes its own overlapping rainbow-fringed stripes. Each slit has a fixed width of ${SLIT_WIDTH_UM} µm.`,
          vi: `Đèn trong cảnh phát một bước sóng thuần, đồng pha để vân luôn rõ nét. Ánh nắng thật trộn mọi màu lại nên các vân sáng hơi viền cầu vồng. Mỗi khe ở đây có bề rộng cố định là ${SLIT_WIDTH_UM} µm.`,
        },
      },
      {
        text: {
          en: 'The fringe spacing formula uses the small-angle (Fraunhofer) approximation, which is very accurate here because the screen is 1 m away while the stripes are only a few millimetres wide.',
          vi: 'Công thức khoảng vân dùng xấp xỉ góc nhỏ (Fraunhofer), rất chính xác ở đây vì màn đặt xa 1 m trong khi các vạch chỉ rộng vài milimét.',
        },
      },
    ],
  };
}
