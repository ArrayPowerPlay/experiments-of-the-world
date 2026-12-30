/**
 * Historical narrative for steps 4 and 5 of the Young double-slit lesson:
 * "The real story" and "How it changed the world", carefully separating Young's thin card from two slits.
 */
import type { Paragraph } from '../../../story/types';

/** Step 4: Who did it, when, what people believed at the time, and the thin-card nuance. */
export const TRUE_STORY: readonly Paragraph[] = [
  {
    text: {
      en: 'After Christiaan Huygens proposed a wave theory of light in 1690 (Traité de la lumière), Isaac Newton’s corpuscular (particle) picture still dominated for more than a century because of Newton’s enormous authority.',
      vi: 'Sau khi Christiaan Huygens đề xuất lý thuyết sóng về ánh sáng năm 1690 (Traité de la lumière), mô hình hạt của Isaac Newton vẫn chiếm ưu thế suốt hơn một thế kỷ nhờ uy tín quá lớn của Newton.',
    },
    sources: ['britannica-huygens', 'wiki-double-slit'],
  },
  {
    text: {
      en: 'In 1801, the English physician and polymath Thomas Young challenged that view in a Bakerian Lecture to the Royal Society (read November 12, 1801; published in 1802). He introduced the wave principle of interference to explain how light rays from the same source can brighten or cancel each other — though he did not yet present a modern two-slit bench.',
      vi: 'Năm 1801, bác sĩ và học giả đa tài người Anh Thomas Young đã thách thức quan niệm đó trong bài giảng Bakerian trước Hội Hoàng gia (đọc ngày 12 tháng 11 năm 1801; xuất bản năm 1802). Ông nêu nguyên lý giao thoa sóng để giải thích cách các tia sáng cùng nguồn có thể làm nhau sáng hơn hoặc triệt tiêu lẫn nhau — dù khi đó ông chưa trình bày bộ thí nghiệm hai khe kiểu hiện đại.',
    },
    sources: ['young-1802'],
  },
  {
    text: {
      en: 'Here is a famous historical detail: in his 1803 Bakerian Lecture (published in 1804), Young did not use two slits cut side by side. In a darkened room, he let a narrow beam of sunlight pass through a needle hole and placed a thin slip of card (about one-thirtieth of an inch wide) edgewise in the beam, watching parallel fringes appear inside the shadow and vanish when he blocked one side. Only in his 1807 lectures did he publish the familiar two-aperture interference diagram and the pond-ripple analogy that textbooks draw today.',
      vi: 'Có một chi tiết lịch sử rất thú vị: trong bài giảng Bakerian năm 1803 (xuất bản năm 1804), Young không dùng hai khe cắt cạnh nhau. Trong phòng tối, ông cho một tia nắng hẹp đi qua lỗ kim rồi đặt một mảnh bìa mỏng (rộng khoảng 1/30 inch) chặn dọc giữa chùm sáng, quan sát các vạch sáng tối song song hiện ngay trong bóng của mảnh bìa và biến mất khi che một bên. Phải đến bộ bài giảng năm 1807, ông mới công bố hình vẽ hai lỗ giao thoa quen thuộc cùng phép ví như gợn sóng trên mặt ao.',
    },
    sources: ['young-1804', 'young-1807'],
  },
  {
    text: {
      en: 'Contemporaries pushed back hard, unwilling to abandon Newton. Anonymous reviews by Henry Brougham in the Edinburgh Review (1803 and 1804) dismissed Young’s papers as unfounded hypotheses, and the wave theory stayed controversial for more than a decade.',
      vi: 'Những người đương thời phản đối kịch liệt vì không muốn từ bỏ mô hình của Newton. Các bài điểm sách ẩn danh của Henry Brougham trên tạp chí Edinburgh Review (1803 và 1804) gạt bỏ công trình của Young như những giả thuyết vô căn cứ, khiến lý thuyết sóng vẫn gây tranh cãi suốt hơn một thập kỷ.',
    },
    sources: ['young-1802', 'young-1804', 'wiki-double-slit'],
  },
];

/** Step 5: How wave interference transformed physics from Fresnel and Maxwell to quantum mechanics. */
export const CHANGED_WORLD: readonly Paragraph[] = [
  {
    text: {
      en: 'In 1818, the French Academy of Sciences ran a prize competition on diffraction. Augustin-Jean Fresnel submitted a mathematical wave theory; judge Siméon Denis Poisson argued it predicted an absurd bright spot at the centre of a circular disc’s shadow — and when fellow judge François Arago tested it, the spot appeared right where Fresnel’s equations predicted.',
      vi: 'Năm 1818, Viện Hàn lâm Khoa học Pháp tổ chức cuộc thi giải thích hiện tượng nhiễu xạ. Augustin-Jean Fresnel nộp lý thuyết sóng bằng toán học; giám khảo Siméon Denis Poisson suy ra một dự đoán nghe rất vô lý rằng sẽ có một điểm sáng ngay chính giữa bóng của một đĩa tròn — nhưng khi giám khảo François Arago làm thí nghiệm kiểm tra, điểm sáng ấy thực sự xuất hiện đúng như phương trình của Fresnel.',
    },
    sources: ['britannica-arago', 'wiki-double-slit'],
  },
  {
    text: {
      en: 'Decades later, James Clerk Maxwell (paper read in 1864, published in 1865) showed that light is an electromagnetic disturbance travelling as waves — uniting electricity, magnetism, and optics into a single theory that underpins radio, cameras, fibre optics, and modern screens.',
      vi: 'Vài thập kỷ sau, James Clerk Maxwell (bài đọc năm 1864, xuất bản năm 1865) chứng minh ánh sáng là nhiễu động điện từ lan truyền dưới dạng sóng — hợp nhất điện, từ và quang học thành một lý thuyết chung, đặt nền móng cho vô tuyến, máy ảnh, cáp quang và màn hình ngày nay.',
    },
    sources: ['maxwell-1865', 'wiki-double-slit'],
  },
  {
    text: {
      en: 'In the twentieth century, Young’s two slits returned with an even bigger surprise. Claus Jönsson (1961) observed interference with electrons through multiple slits; Akira Tonomura’s team (1989) built up fringes one electron at a time; and Anton Zeilinger’s team (1999) demonstrated interference with C₆₀ fullerene molecules. Each arrives as a discrete dot, yet together they form the exact same bright and dark stripes — the heart of quantum mechanics.',
      vi: 'Sang thế kỷ hai mươi, thí nghiệm hai khe của Young quay trở lại với một bất ngờ còn lớn hơn. Claus Jönsson (1961) quan sát giao thoa electron qua nhiều khe; nhóm Akira Tonomura (1989) dựng lại các vân giao thoa từ từng electron bắn ra một; và nhóm Anton Zeilinger (1999) chứng minh giao thoa với phân tử fullerene C₆₀. Từng hạt đập lên màn thành một chấm riêng lẻ, nhưng cộng lại vẫn xếp thành đúng các vạch sáng tối xen kẽ — trung tâm của cơ học lượng tử.',
    },
    sources: ['wiki-double-slit'],
  },
];
