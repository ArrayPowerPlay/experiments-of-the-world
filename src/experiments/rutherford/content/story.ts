/**
 * Historical narrative for steps 4 and 5 of the Rutherford gold-foil lesson:
 * "The real story" and "How it changed the world". Every historical claim cites `sources.ts`.
 */
import type { Paragraph } from '../../../story/types';

/** Step 4: Geiger, Marsden, and Rutherford at Manchester (1909–1913) and the 1936 tissue-paper quote. */
export const TRUE_STORY: readonly Paragraph[] = [
  {
    text: {
      en: 'At the start of the twentieth century, most physicists pictured the atom like J.J. Thomson’s “plum pudding”: a soft cloud of positive charge spread evenly through the whole atom, with tiny light electrons tucked inside. Heavy, fast alpha particles fired at a paper-thin metal foil were expected to blast right through with barely a wobble.',
      vi: 'Vào đầu thế kỷ hai mươi, phần lớn các nhà vật lý hình dung nguyên tử giống như “bánh pudding mận” của J.J. Thomson: một đám điện tích dương mềm mại trải đều khắp nguyên tử, với những electron nhỏ nhẹ nằm xen bên trong. Các hạt alpha nặng và bay nhanh bắn vào lá kim loại mỏng như tờ giấy lụa được kỳ vọng sẽ xuyên thẳng qua mà hầu như không lệch hướng.',
    },
    sources: ['wiki-rutherford'],
  },
  {
    text: {
      en: 'In 1909, Hans Geiger and undergraduate Ernest Marsden, working under Ernest Rutherford at the University of Manchester, watched faint green flashes on a zinc-sulfide screen in a darkened room. They tested several thin metal reflectors — not just gold — and published their results in Proceedings of the Royal Society (July 1909). For a platinum reflector, roughly 1 in 8,000 incoming alpha particles bounced backward by more than 90°.',
      vi: 'Năm 1909, Hans Geiger và sinh viên Ernest Marsden, làm việc dưới sự hướng dẫn của Ernest Rutherford tại Đại học Manchester, ngồi trong phòng tối quan sát những tia chớp xanh mờ trên màn kẽm sunfua. Họ thử nhiều lá kim loại mỏng khác nhau — chứ không riêng gì vàng — và công bố kết quả trên tạp chí Proceedings of the Royal Society (tháng 7/1909). Với tấm bạch kim (platinum), cứ khoảng 8.000 hạt alpha bắn vào thì có chừng 1 hạt bật ngược hơn 90°.',
    },
    sources: ['geiger-marsden-1909'],
  },
  {
    text: {
      en: 'Thomson’s soft pudding could never kick a heavy alpha particle backward. In May 1911, Rutherford published the nuclear model in Philosophical Magazine: almost all of an atom’s mass and positive charge must be packed into a tiny, dense core at the centre. Using Coulomb’s electric repulsion law, he predicted the exact fraction of particles scattered at every angle — proportional to 1 / sin⁴(θ / 2).',
      vi: 'Khối bánh mềm của Thomson không bao giờ có thể hất ngược một hạt alpha nặng nề như thế. Tháng 5/1911, Rutherford công bố mô hình nguyên tử có hạt nhân trên Philosophical Magazine: gần như toàn bộ khối lượng và điện tích dương của nguyên tử phải dồn nén vào một lõi cực nhỏ, cực đặc ở chính giữa. Dùng định luật đẩy tĩnh điện Coulomb, ông suy ra chính xác tỉ lệ hạt bị tán xạ theo mọi góc — tỉ lệ với 1 / sin⁴(θ / 2).',
    },
    sources: ['rutherford-1911'],
  },
  {
    text: {
      en: 'In 1913, Geiger and Marsden tested Rutherford’s prediction across different metals, foil thicknesses, and angles — and matched the formula cleanly. Decades later, in a 1936 Cambridge lecture (published in 1938), Rutherford recalled the shock of that 1909 result: it was “almost as incredible as if you fired a 15-inch shell at a piece of tissue paper and it came back and hit you.”',
      vi: 'Năm 1913, Geiger và Marsden kiểm chứng dự đoán của Rutherford qua nhiều kim loại, độ dày và góc đo khác nhau — kết quả khớp chặt chẽ với công thức. Nhiều thập kỷ sau, trong một bài giảng tại Cambridge năm 1936 (in năm 1938), Rutherford nhớ lại cú sốc năm 1909: điều đó “gần như khó tin đến mức tựa như bạn bắn một viên đạn pháo 15 inch vào một tờ giấy lụa rồi nó bật ngược lại trúng mình.”',
    },
    sources: ['geiger-marsden-1913', 'rutherford-1936'],
  },
];

/** Step 5: How discovering the empty, nuclear atom reshaped modern science. */
export const CHANGED_WORLD: readonly Paragraph[] = [
  {
    text: {
      en: 'Overnight, solid matter turned out to be almost entirely empty space. A gold nucleus is roughly 10,000 to 20,000 times smaller across than the atom around it — like a marble sitting in the middle of a sports stadium — yet it holds nearly every bit of the atom’s weight.',
      vi: 'Chỉ sau một khám phá, vật chất đặc chắc hoá ra lại gần như toàn bộ là khoảng trống. Đường kính hạt nhân vàng nhỏ hơn nguyên tử bao quanh nó khoảng 10.000 đến 20.000 lần — ví như một viên bi đặt giữa sân vận động — nhưng lại chứa gần trọn khối lượng của cả nguyên tử.',
    },
    sources: ['rutherford-1911', 'wiki-rutherford'],
  },
  {
    text: {
      en: 'That discovery immediately opened the puzzle of how electrons stay outside the nucleus without crashing in. Just two years later (1913), Niels Bohr introduced quantised electron orbits, launching quantum atomic theory and explaining why every element glows with its own spectrum of colours.',
      vi: 'Phát hiện ấy lập tức đặt ra câu hỏi hóc búa: làm sao các electron cứ ở bên ngoài mà không lao sập vào hạt nhân? Chỉ hai năm sau (1913), Niels Bohr đưa ra mô hình quỹ đạo lượng tử cho electron, mở màn cho lý thuyết nguyên tử lượng tử và giải thích vì sao mỗi nguyên tố phát ra một dải màu quang phổ riêng biệt.',
    },
    sources: ['rutherford-1911', 'wiki-rutherford'],
  },
  {
    text: {
      en: 'From that tiny glowing speck on a dark screen grew nuclear physics, radiometric dating of ancient rocks, medical imaging and radiation therapy, and the modern understanding of chemical bonding that underpins materials science and electronics today.',
      vi: 'Từ đốm sáng nhỏ xíu lóe lên trên màn tối năm ấy đã nảy sinh ngành vật lý hạt nhân, phương pháp định tuổi đá cổ bằng phóng xạ, chẩn đoán hình ảnh và xạ trị y học, cùng hiểu biết hiện đại về liên kết hoá học — nền tảng của khoa học vật liệu và điện tử ngày nay.',
    },
    sources: ['rutherford-1911', 'geiger-marsden-1913'],
  },
];
