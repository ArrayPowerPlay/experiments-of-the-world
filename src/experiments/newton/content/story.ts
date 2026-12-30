/**
 * "The true story" and "How it changed the world" for the Newton prism lesson.
 * Every paragraph cites the opened sources that support its claims.
 * Disputed dates, anecdotes, and Newton's own error on lenses are stated honestly.
 */
import type { Paragraph } from '../../../story/types';

export const TRUE_STORY: readonly Paragraph[] = [
  {
    text: {
      en: 'From summer 1665 to March 1667, plague in Cambridge kept Isaac Newton at his family home in Woolsthorpe, with a brief return to Cambridge in spring 1666. In his famous 1672 letter, he wrote that in the beginning of 1666 he got a triangular glass prism to test “the celebrated Phenomena of Colours” in his darkened chamber.',
      vi: 'Từ mùa hè năm 1665 đến tháng 3 năm 1667, dịch hạch ở Cambridge buộc Isaac Newton về quê nhà ở Woolsthorpe, chỉ quay lại Cambridge một thời gian ngắn vào mùa xuân năm 1666. Trong bức thư nổi tiếng năm 1672, ông viết rằng đầu năm 1666 ông có được một lăng kính thủy tinh tam giác để thử những hiện tượng màu sắc trong căn phòng tối của mình.',
    },
    sources: ['newton-timeline', 'newton-1672'],
  },
  {
    text: {
      en: 'People commonly believed that white light was plain and uniform, and that glass or matter somehow changed it into colours. Robert Hooke argued that colour was a disturbance of a pulse of light caused by refraction. Newton’s crucial experiment pointed the other way: sunlight was already a mixture of colours, each bent by its own amount.',
      vi: 'Người thời đó thường tin ánh sáng trắng vốn thuần nhất, còn thủy tinh hay vật chất đã biến đổi nó thành màu. Robert Hooke cho rằng màu sắc là do xung ánh sáng bị nhiễu khi khúc xạ. Thí nghiệm then chốt của Newton cho thấy điều ngược lại: nắng vốn là hỗn hợp nhiều màu, mỗi màu bị bẻ cong một mức khác nhau.',
    },
    sources: ['newton-1672', 'hooke-1672'],
  },
  {
    text: {
      en: 'Newton sent his account from Cambridge on 6 February 1672 (dated 1671/72 in the old calendar), and the Royal Society printed it in Philosophical Transactions No. 80. Hooke’s sharp critique was read soon after, and Newton replied in November 1672. Their quarrel dragged on until Hooke died in 1703, and Opticks appeared in 1704; it is often told that Newton waited until after Hooke’s death to publish it.',
      vi: 'Newton gửi thư từ Cambridge ngày 6 tháng 2 năm 1672 (lịch cũ ghi 1671/72), rồi Hội Hoàng gia in trong tập san Philosophical Transactions số 80. Ít lâu sau, lời phản biện gay gắt của Hooke được đọc trước Hội, và Newton đáp lại vào tháng 11 năm 1672. Hai người tranh cãi đến khi Hooke mất năm 1703, còn cuốn Opticks ra đời năm 1704; người ta thường kể rằng Newton đã chờ đến sau khi Hooke qua đời mới in sách.',
    },
    sources: ['newton-1672', 'hooke-1672', 'newton-reply-1672', 'newton-timeline', 'newton-opticks-1704'],
  },
  {
    text: {
      en: 'Some popular details are disputed. A later draft by John Conduitt says Newton bought his prism at Stourbridge Fair in August 1665, yet a 1665 Cambridge diary records a royal proclamation cancelling the fair because of the plague, and Newton’s 1672 letter says early 1666. Likewise, popular tales place the trials at Woolsthorpe, while the letter only says “my chamber.”',
      vi: 'Một vài chi tiết quen thuộc vẫn gây tranh cãi. Bản thảo đời sau của John Conduitt kể Newton mua lăng kính ở hội chợ Stourbridge vào tháng 8 năm 1665, nhưng nhật ký Cambridge năm 1665 ghi có lệnh vua hủy hội chợ vì dịch hạch, còn thư năm 1672 của Newton lại ghi đầu năm 1666. Tương tự, nhiều sách đặt thí nghiệm ở Woolsthorpe, nhưng bức thư chỉ nói “căn phòng của tôi.”',
    },
    sources: ['conduitt-draft', 'capturing-cambridge-stourbridge', 'newton-1672'],
  },
];

export const CHANGED_WORLD: readonly Paragraph[] = [
  {
    text: {
      en: 'Newton saw that coloured fringes in lenses came from light itself, so in 1668 he built a reflecting telescope with a mirror. His second model was shown at the Royal Society in 1671, and he became a Fellow in 1672. Yet even Newton erred here: he thought lenses could never be freed of coloured edges, until John Dollond combined flint and crown glass into an achromatic doublet in 1758.',
      vi: 'Newton hiểu ra viền màu trong thấu kính bắt nguồn từ chính ánh sáng, nên năm 1668 ông làm kính thiên văn phản xạ dùng gương. Chiếc thứ hai được trình diễn ở Hội Hoàng gia năm 1671, và ông trở thành hội viên năm 1672. Dù vậy, chính Newton cũng có lúc nhầm: ông tưởng thấu kính không bao giờ hết viền màu, mãi tới năm 1758 John Dollond mới ghép kính flint và crown để khử màu.',
    },
    sources: ['newton-1672', 'royal-society-telescope', 'newton-timeline', 'lindahall-dollond'],
  },
  {
    text: {
      en: 'By splitting and measuring light, the prism opened the road to spectroscopy. Joseph Fraunhofer charted hundreds of dark lines in sunlight; in 1859 Robert Bunsen and Gustav Kirchhoff built the spectroscope, Kirchhoff realised those lines come from elements in the Sun’s atmosphere, and in 1860 they found cesium and rubidium. Today, each element’s unique spectrum lets astronomers read what distant stars are made of.',
      vi: 'Nhờ tách và đo được ánh sáng, lăng kính mở đường cho quang phổ học. Joseph Fraunhofer vẽ hàng trăm vạch tối trong quang phổ Mặt Trời; năm 1859 Robert Bunsen và Gustav Kirchhoff chế tạo kính quang phổ, Kirchhoff nhận ra các vạch đó do nguyên tố trong khí quyển Mặt Trời hấp thụ ánh sáng, và năm 1860 họ tìm ra xêsi và rubidi. Ngày nay, quang phổ riêng của từng nguyên tố giúp các nhà thiên văn biết các ngôi sao xa xôi được cấu tạo từ gì.',
    },
    sources: ['esa-soho-spectra', 'science-history-bunsen', 'esawebb-spectroscopy'],
  },
];
