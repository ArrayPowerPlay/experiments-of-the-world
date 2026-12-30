/**
 * "Dig deeper" content for the Mendel and the Peas lesson:
 * Punnett square (`YY / Yy / yY / yy`), symbol meanings, worked example using Mendel's
 * real F2 seed-colour count (6,022 yellow : 2,001 green = 3.01 : 1), and simplifications.
 */
import { MENDEL_HISTORICAL } from '../physics/genetics';
import { formatCount, formatRatio } from './format';
import type { MendelDeepDive } from './types';

/** Builds the formulas, worked example, and simplifications for "Dig deeper". */
export function buildDeepDive(): MendelDeepDive {
  const ratioEn = formatRatio(MENDEL_HISTORICAL.ratio, 'en', 2);
  const ratioVi = formatRatio(MENDEL_HISTORICAL.ratio, 'vi', 2);

  return {
    formulas: [
      {
        id: 'punnett',
        title: {
          en: 'The Punnett square (hybrid cross Yy × Yy)',
          vi: 'Bảng Punnett (phép lai hai cây lai Yy × Yy)',
        },
        text: {
          en: 'Each parent holds two copies (alleles) of the seed-colour gene and passes one copy at random to every seed. Combining the two choices from each parent creates four equally likely pairs.',
          vi: 'Mỗi cây bố/mẹ mang hai bản sao (alen) của gen màu hạt và truyền ngẫu nhiên một bản sao cho mỗi hạt con. Ghép hai lựa chọn của bên này với hai lựa chọn của bên kia sẽ cho bốn cặp đồng khả năng.',
        },
        symbols: [
          {
            symbol: 'Y',
            meaning: {
              en: 'dominant allele for yellow seed colour (one copy is enough to look yellow)',
              vi: 'alen trội quy định màu vàng (chỉ cần một bản sao là hạt có màu vàng)',
            },
          },
          {
            symbol: 'y',
            meaning: {
              en: 'recessive allele for green seed colour (needs two copies, yy, to look green)',
              vi: 'alen lặn quy định màu xanh (cần cả hai bản sao yy hạt mới có màu xanh)',
            },
          },
          {
            symbol: 'YY / Yy',
            meaning: {
              en: 'yellow seeds in real genetics (1 YY + 2 Yy = 3 out of 4 squares)',
              vi: 'hạt vàng trong di truyền thật (1 YY + 2 Yy = 3 trên 4 ô)',
            },
          },
          {
            symbol: 'yy',
            meaning: {
              en: 'pure green seeds (1 out of 4 squares, completely unchanged)',
              vi: 'hạt xanh thuần (1 trên 4 ô, hoàn toàn nguyên vẹn như đời ông bà)',
            },
          },
        ],
      },
      {
        id: 'ratio',
        title: {
          en: 'Expected 3 : 1 colour ratio in F2',
          vi: 'Tỉ lệ màu 3 : 1 kỳ vọng ở đời F2',
        },
        text: {
          en: 'Because both YY and Yy seeds look yellow, three out of four outcomes appear yellow while one out of four appears green. Small batches bounce around because of chance; larger harvests settle close to 3 : 1.',
          vi: 'Vì cả YY lẫn Yy đều cho hạt màu vàng, nên trung bình ba phần tư số hạt có màu vàng và một phần tư có màu xanh. Khi gieo ít hạt, ngẫu nhiên làm tỉ lệ dao động mạnh; khi gieo nhiều hơn, tỉ lệ tiến dần sát về 3 : 1.',
        },
        symbols: [
          {
            symbol: 'F1',
            meaning: {
              en: 'first child generation (from crossing pure yellow YY with pure green yy)',
              vi: 'đời con thứ nhất (từ phép lai vàng thuần YY × xanh thuần yy)',
            },
          },
          {
            symbol: 'F2',
            meaning: {
              en: 'second generation (from crossing two F1 hybrids, Yy × Yy)',
              vi: 'đời cháu thứ hai (từ phép lai hai cây lai F1, Yy × Yy)',
            },
          },
          {
            symbol: '3 : 1',
            meaning: {
              en: 'ratio of visible colours (yellow : green) from a hidden 1 : 2 : 1 genotype split',
              vi: 'tỉ lệ màu nhìn thấy (vàng : xanh) ẩn bên dưới tỉ lệ kiểu gen 1 : 2 : 1',
            },
          },
        ],
      },
    ],
    example: [
      {
        text: {
          en: `In Mendel’s 1865/1866 report, he counted ${formatCount(MENDEL_HISTORICAL.total, 'en')} F2 pea seeds for colour: ${formatCount(MENDEL_HISTORICAL.yellow, 'en')} yellow and ${formatCount(MENDEL_HISTORICAL.green, 'en')} green.`,
          vi: `Trong báo cáo năm 1865/1866, Mendel đã đếm tổng cộng ${formatCount(MENDEL_HISTORICAL.total, 'vi')} hạt đậu đời F2 về màu sắc: ${formatCount(MENDEL_HISTORICAL.yellow, 'vi')} hạt vàng và ${formatCount(MENDEL_HISTORICAL.green, 'vi')} hạt xanh.`,
        },
      },
      {
        text: {
          en: `Dividing the two counts gives ${formatCount(MENDEL_HISTORICAL.yellow, 'en')} / ${formatCount(MENDEL_HISTORICAL.green, 'en')} = ${ratioEn} : 1 — remarkably close to the Punnett square prediction of 3 : 1.`,
          vi: `Chia hai con số cho nhau: ${formatCount(MENDEL_HISTORICAL.yellow, 'vi')} / ${formatCount(MENDEL_HISTORICAL.green, 'vi')} = ${ratioVi} : 1 — rất sát với dự đoán 3 : 1 của bảng Punnett.`,
        },
      },
      {
        text: {
          en: `He saw the same pattern in seed shape too: ${formatCount(MENDEL_HISTORICAL.round, 'en')} round to ${formatCount(MENDEL_HISTORICAL.wrinkled, 'en')} wrinkled (${formatRatio(MENDEL_HISTORICAL.round / MENDEL_HISTORICAL.wrinkled, 'en', 2)} : 1).`,
          vi: `Ông cũng thấy cùng quy luật đó ở hình dạng hạt: ${formatCount(MENDEL_HISTORICAL.round, 'vi')} hạt trơn so với ${formatCount(MENDEL_HISTORICAL.wrinkled, 'vi')} hạt nhăn (${formatRatio(MENDEL_HISTORICAL.round / MENDEL_HISTORICAL.wrinkled, 'vi', 2)} : 1).`,
        },
      },
    ],
    simplifications: [
      {
        text: {
          en: 'Pea pods, seeds, and golden pollen grains are drawn much larger than real life so every colour and count is easy to spot.',
          vi: 'Quả đậu, hạt đậu và hạt phấn vàng được vẽ to hơn thật rất nhiều để dễ nhìn thấy và đếm từng màu.',
        },
      },
      {
        text: {
          en: 'This garden bed follows one single-gene trait (seed colour) with complete dominance. Many real traits in humans and plants involve multiple genes, partial dominance, and environmental effects.',
          vi: 'Mảnh vườn này chỉ theo dõi một tính trạng đơn gen (màu hạt) với sự trội hoàn toàn. Nhiều đặc điểm thật ở người và thực vật chịu ảnh hưởng của nhiều gen, trội không hoàn toàn và cả môi trường.',
        },
      },
      {
        text: {
          en: 'Each seed draws one allele independently at random from each parent, matching Mendel’s law of segregation and independent assortment.',
          vi: 'Mỗi hạt nhận ngẫu nhiên và độc lập một alen từ mỗi cây bố/mẹ, đúng theo quy luật phân li và phân li độc lập của Mendel.',
        },
      },
    ],
  };
}
