/**
 * "The true story" and "How it changed the world".
 * Each paragraph names the pages it rests on; what is only a legend is called one.
 */
import type { Paragraph } from './types';

export const TRUE_STORY: readonly Paragraph[] = [
  {
    text: {
      en: 'The Greek thinker Aristotle (384–322 BCE) wrote that a body twice as heavy needs only half the time to fall the same distance. It was no silly idea: a stone really does beat a leaf. His books were studied for many centuries.',
      vi: 'Nhà tư tưởng Hy Lạp Aristotle (384–322 trước Công nguyên) viết rằng vật nặng gấp đôi thì chỉ cần một nửa thời gian để rơi hết cùng một quãng đường. Nghĩ vậy không hề ngớ ngẩn: hòn đá đúng là rơi nhanh hơn chiếc lá. Sách của ông còn được học suốt nhiều thế kỷ sau.',
    },
    sources: ['aristotle-heavens', 'aristotle-physics', 'aristotle-life'],
  },
  {
    text: {
      en: 'But some people checked. In the 6th century Philoponus, a scholar in Alexandria, wrote that two very unequal weights land almost together. In a book printed in 1586, Simon Stevin told how he and Jan Cornets de Groot dropped two lead balls, one ten times heavier, from 30 feet (about 9 metres). They heard a single knock.',
      vi: 'Nhưng cũng có người chịu thử. Vào thế kỷ 6, học giả Philoponus ở Alexandria viết rằng hai vật nặng nhẹ khác hẳn nhau vẫn chạm đất gần như cùng lúc. Trong cuốn sách in năm 1586, Simon Stevin kể ông và Jan Cornets de Groot đã thả hai viên bi chì, viên này nặng gấp mười viên kia, từ độ cao 30 feet (khoảng 9 mét). Họ chỉ nghe thấy một tiếng “cộp”.',
    },
    sources: ['philoponus-text', 'philoponus-life', 'stevin-works', 'stevin-life'],
  },
  {
    text: {
      en: 'And Galileo at the leaning tower of Pisa? That tale comes from his pupil Viviani, who wrote it down in 1654, after Galileo’s death. Galileo himself never tells it. Many historians take it for a legend; a few think something like it did happen.',
      vi: 'Còn chuyện Galileo thả vật từ tháp nghiêng Pisa? Người kể là Viviani, học trò của ông, viết lại năm 1654, khi Galileo đã mất. Chính Galileo thì không hề kể chuyện này. Nhiều nhà sử học coi đó là giai thoại, một số ít cho rằng có thể đã có một buổi thả tương tự.',
    },
    sources: ['viviani-text', 'viviani-life', 'pisa-doubt', 'pisa-overview'],
  },
  {
    text: {
      en: 'What we do have is his argument, in the book Two New Sciences (1638). Tie a light stone to a heavy one. If light things fall slowly, the light stone must hold the heavy one back. But tied together they weigh more, so they should fall faster. Both cannot be true.',
      vi: 'Cái còn lại chắc chắn là lập luận của ông trong cuốn Hai khoa học mới (1638). Hãy buộc một hòn đá nhẹ vào một hòn đá nặng. Nếu vật nhẹ rơi chậm thì hòn nhẹ phải ghì hòn nặng lại. Nhưng buộc vào nhau thì cả hai nặng hơn, vậy phải rơi nhanh hơn. Hai điều đó không thể cùng đúng.',
    },
    sources: ['two-new-sciences', 'pisa-doubt'],
  },
  {
    text: {
      en: 'On August 2, 1971, at the end of the last Apollo 15 moon walk, Commander David Scott dropped a 1.32 kg hammer and a falcon feather from about 1.6 m. Before letting go, he said: “in my left hand, I have a feather; in my right hand, a hammer.” They struck the lunar dust together, and he said: “How about that! Which proves that Mr. Galileo was correct in his findings.”',
      vi: 'Ngày 2 tháng Tám năm 1971, vào cuối chuyến đi bộ cuối cùng của Apollo 15, chỉ huy David Scott thả một chiếc búa 1,32 kg và một chiếc lông chim ưng từ độ cao khoảng 1,6 m. Trước khi thả, ông nói: “trên tay trái tôi là chiếc lông vũ; trên tay phải là chiếc búa.” Cả hai chạm bụi Mặt Trăng cùng lúc, và ông reo lên: “Thấy không! Điều đó chứng minh ngài Galileo đã đúng.”',
    },
    sources: ['apollo-drop', 'apollo-15', 'apollo-15-history'],
  },
];

export const CHANGED_WORLD: readonly Paragraph[] = [
  {
    text: {
      en: '“The heavier one falls faster” sounds so reasonable that it is easy to repeat without trying it. In Galileo’s book, one speaker even doubts that Aristotle ever did. The lesson reaches far beyond falling: an idea can sound right, come from a very wise person, and still be wrong. So test it.',
      vi: '“Vật nặng rơi nhanh hơn” nghe hợp lý đến mức người ta dễ nhắc lại mà chẳng cần thử. Trong sách của Galileo, có nhân vật còn ngờ rằng chính Aristotle cũng chưa từng thử. Bài học ở đây không chỉ là chuyện vật rơi: một ý nghe rất đúng, lại do một người rất giỏi nói ra, vẫn có thể sai. Vậy nên hãy thử.',
    },
    sources: ['two-new-sciences'],
  },
  {
    text: {
      en: 'And why does everything fall alike? In 1907 that riddle led Albert Einstein to what he later called the happiest thought of his life. Whoever falls freely sees everything around them fall along, as if gravity had vanished. This became one starting point of general relativity, his new theory of gravity.',
      vi: 'Mà vì sao mọi vật lại rơi như nhau? Năm 1907, câu hỏi ấy đưa Albert Einstein tới điều mà sau này ông gọi là ý nghĩ hạnh phúc nhất đời mình: khi bạn rơi tự do, mọi thứ quanh bạn cũng rơi theo y như vậy, cứ như thể trọng lực đã biến mất. Đó là một trong những điểm xuất phát của thuyết tương đối rộng, lý thuyết mới của ông về trọng lực.',
    },
    sources: ['einstein-relativity', 'einstein-thought'],
  },
];
