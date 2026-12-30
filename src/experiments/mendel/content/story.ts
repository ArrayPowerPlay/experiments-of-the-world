/**
 * Historical narrative for steps 4 and 5 of the Mendel and the Peas lesson:
 * "The real story" and "How it changed the world", citing verified sources in `sources.ts`.
 */
import type { Paragraph } from '../../../story/types';

/** Step 4: Who did it, when, how long it was overlooked, and the Fisher 1936 controversy. */
export const TRUE_STORY: readonly Paragraph[] = [
  {
    text: {
      en: 'Between 1856 and 1863, Augustinian friar Gregor Mendel tended a quiet patch in his monastery garden in Brünn (now Brno, Czech Republic). Working with ordinary garden peas (Pisum sativum), he grew and carefully scored roughly 28,000 plants — tracking clear traits like yellow versus green seeds and round versus wrinkled pods.',
      vi: 'Từ năm 1856 đến năm 1863, tu sĩ Gregor Mendel chăm sóc một mảnh vườn yên tĩnh trong tu viện ở Brünn (nay là Brno, Cộng hoà Séc). Ông chọn giống đậu Hà Lan bình thường (Pisum sativum), gieo trồng và đếm tỉ mỉ khoảng 28.000 cây — theo dõi các đặc điểm rõ rệt như hạt vàng hay xanh, hạt trơn hay nhăn.',
    },
    sources: ['nhgri-mendel', 'jic-mendel'],
  },
  {
    text: {
      en: 'In February and March 1865, Mendel presented his paper Versuche über Pflanzen-Hybriden (“Experiments on Plant Hybridization”) at two meetings of the Natural History Society of Brünn, and it was printed in 1866. His counts were astonishingly clean: among 8,023 F2 pea seeds scored for colour, 6,022 were yellow and 2,001 were green — a ratio of 3.01 to 1.',
      vi: 'Tháng 2 và tháng 3 năm 1865, Mendel trình bày công trình Versuche über Pflanzen-Hybriden (“Các thí nghiệm lai thực vật”) tại hai buổi họp của Hội Khoa học Tự nhiên Brünn, và bài báo được in năm 1866. Số liệu của ông rõ ràng đến kinh ngạc: trong 8.023 hạt đậu đời F2 xét về màu sắc, có 6.022 hạt vàng và 2.001 hạt xanh — tỉ lệ 3,01 : 1.',
    },
    sources: ['mendel-1866', 'pmc-mendel'],
  },
  {
    text: {
      en: 'At the time, most naturalists believed traits mixed like paint, gradually averaging out over generations. Mendel’s paper sat largely overlooked for 34 years. Only in 1900 — sixteen years after his death — did three European botanists (Hugo de Vries, Carl Correns, and Erich von Tschermak) independently rediscover his laws and bring them to the world.',
      vi: 'Thời bấy giờ, phần lớn giới tự nhiên học tin rằng đặc điểm cha mẹ trộn lẫn như pha màu sơn, dần dần nhạt đi qua các đời. Công trình của Mendel gần như bị lãng quên suốt 34 năm. Phải đến năm 1900 — 16 năm sau khi ông mất — ba nhà thực vật học châu Âu (Hugo de Vries, Carl Correns và Erich von Tschermak) mới độc lập tìm lại các quy luật này.',
    },
    sources: ['wiki-mendel', 'pmc-mendel'],
  },
  {
    text: {
      en: 'The story also has a famous scientific mystery. In 1936, statistician Ronald Fisher analyzed Mendel’s published tables and argued that the counts landed surprisingly close to 3:1 — “too good to be true.” Historians and statisticians still debate whether this reflects unconscious bias while sorting borderline seeds, stopping rules, or how Mendel selected his illustrative data, rather than simple fraud.',
      vi: 'Câu chuyện còn có một bí ẩn khoa học nổi tiếng. Năm 1936, nhà thống kê học Ronald Fisher phân tích các bảng số liệu Mendel công bố và cho rằng chúng khớp tỉ lệ 3:1 gần đến mức khó tin. Cho đến nay, giới khoa học vẫn tranh luận liệu đó là do thiên lệch vô thức khi phân loại các hạt khó phân biệt, do cách dừng thí nghiệm hay cách trình bày số liệu, chứ không đơn giản là gian lận.',
    },
    sources: ['wiki-fisher'],
  },
];

/** Step 5: How discrete hereditary packets launched modern genetics. */
export const CHANGED_WORLD: readonly Paragraph[] = [
  {
    text: {
      en: 'Mendel proved that heredity does not work like mixing liquid paint. Instead, traits travel from parent to child as discrete packets — what we now call genes and alleles. Even when a recessive trait disappears from view for an entire generation, the packet stays completely intact and can re-emerge pure in the next.',
      vi: 'Mendel chứng minh sự di truyền không giống như pha trộn sơn nước. Thay vào đó, các đặc điểm truyền từ bố mẹ sang con cái dưới dạng những gói riêng biệt — ngày nay ta gọi là gen và alen. Ngay cả khi tính trạng lặn biến mất hoàn toàn suốt một đời, gói thông tin ấy vẫn còn nguyên vẹn và có thể xuất hiện trở lại thuần khiết ở đời sau.',
    },
    sources: ['nhgri-mendel', 'mendel-1866'],
  },
  {
    text: {
      en: 'That simple insight resolved a huge puzzle of Darwin’s theory of evolution. If inheritance really blended traits like paint, any useful new variation would quickly dilute away. Discrete genes keep variety alive across generations, giving natural selection lasting material to act on.',
      vi: 'Phát hiện giản dị ấy đã giải được một câu hỏi lớn trong thuyết tiến hoá của Darwin. Nếu đặc điểm thật sự pha loãng như sơn, mọi biến dị có lợi mới xuất hiện sẽ nhanh chóng bị hoà tan biến mất. Các gen rời rạc giữ cho sự đa dạng sống mãi qua nhiều thế hệ, tạo chất liệu bền vững cho chọn lọc tự nhiên.',
    },
    sources: ['wiki-mendel', 'jic-mendel'],
  },
  {
    text: {
      en: 'From Mendel’s garden beds grew the entire science of modern genetics. Later scientists found those invisible packets sitting physically inside chromosomes and spelled out in DNA — powering everything from crop breeding and genetic counselling to modern medicine.',
      vi: 'Từ những luống đậu trong vườn tu viện của Mendel, cả ngành di truyền học hiện đại đã nảy mầm. Các nhà khoa học sau này tìm thấy những “gói” vô hình ấy nằm trên nhiễm sắc thể và được mã hoá trong phân tử DNA — đặt nền móng cho lai tạo giống cây trồng, tư vấn di truyền và y học hiện đại.',
    },
    sources: ['nhgri-mendel', 'brown-mendel'],
  },
];
