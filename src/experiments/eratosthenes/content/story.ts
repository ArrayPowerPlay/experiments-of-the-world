/**
 * "The true story" and "How it changed the world" for the Eratosthenes lesson.
 * Every paragraph names the sources it rests on; all numbers and claims match docs/sources.md.
 */
import type { Paragraph } from '../../../story/types';

export const TRUE_STORY: readonly Paragraph[] = [
  {
    text: {
      en: 'Eratosthenes worked in Alexandria in the 3rd century BCE. His own book about measuring the Earth is lost. What we know comes from later writers, above all Cleomedes.',
      vi: 'Eratosthenes làm việc ở Alexandria vào thế kỷ 3 trước Công nguyên. Cuốn sách ông viết về việc đo Trái Đất đã thất lạc. Những gì ta biết là nhờ người đời sau chép lại, nhất là Cleomedes.',
    },
    sources: ['mactutor-eratosthenes', 'wiki-geodesy'],
  },
  {
    text: {
      en: 'Learned Greeks of his time already knew that the Earth is round. About a century earlier Aristotle had pointed to the curved shadow it throws on the Moon in an eclipse, and wrote that mathematicians put its circumference at 400,000 stadia.',
      vi: 'Giới học giả Hy Lạp thời đó đã biết Trái Đất tròn. Trước đó khoảng một thế kỷ, Aristotle đã chỉ ra cái bóng cong của Trái Đất in lên Mặt Trăng khi có nguyệt thực, và viết rằng các nhà toán học tính vòng quanh Trái Đất là 400.000 stadion.',
    },
    sources: ['aristotle-heavens-2', 'wiki-geodesy'],
  },
  {
    text: {
      en: 'The well is in the old books: Pliny the Elder writes that in Syene at midsummer noon no shadow falls and light reaches the bottom of a well. He does not say that Eratosthenes looked into it himself. The 5,000 stadia are a round number too; later accounts say that professional surveyors had measured the way.',
      vi: 'Cái giếng có trong sách xưa: Pliny Già viết rằng ở Syene, giữa trưa ngày giữa hè, không vật nào có bóng và nắng rọi tới đáy một cái giếng. Ông không nói Eratosthenes đã tự mình nhìn xuống giếng. Con số 5.000 stadion cũng là số tròn; người đời sau kể rằng quãng đường ấy do những người chuyên đo đất đo ra.',
    },
    sources: ['pliny-nh2', 'wiki-geodesy', 'wiki-eratosthenes'],
  },
  {
    text: {
      en: 'Even the result comes in two versions: 250,000 stadia in one account, 252,000 in others. And nobody is sure how long his stadion was. In kilometres that makes about 39,000 to 46,000; the true value is about 40,000.',
      vi: 'Ngay cả kết quả cũng có hai bản: chỗ thì chép 250.000 stadion, chỗ thì chép 252.000. Cũng không ai chắc stadion của ông dài bao nhiêu. Đổi ra kilômét là khoảng 39.000 tới 46.000; con số thật là khoảng 40.000.',
    },
    sources: ['mactutor-eratosthenes', 'pliny-nh2', 'wiki-eratosthenes', 'wiki-stadion', 'wiki-circumference'],
  },
];

export const CHANGED_WORLD: readonly Paragraph[] = [
  {
    text: {
      en: 'One shadow, one distance and a little geometry gave the size of the whole planet. Nobody had to leave Egypt.',
      vi: 'Một cái bóng, một quãng đường và chút hình học là đủ biết cỡ của cả hành tinh. Không ai phải rời Ai Cập.',
    },
    sources: ['mactutor-eratosthenes', 'wiki-geodesy'],
  },
  {
    text: {
      en: 'Many centuries later, others went back to the same idea: measure a piece of the arc and an angle. Willebrord Snellius did it in the Netherlands in 1615, Jean Picard in France in 1669–1670. Picard came within half a percent of today’s value, and Isaac Newton used his figure when he worked on gravity.',
      vi: 'Nhiều thế kỷ sau, người ta lại quay về đúng cách ấy: đo một đoạn của vòng tròn và một góc. Willebrord Snellius làm ở Hà Lan năm 1615, Jean Picard làm ở Pháp năm 1669–1670. Kết quả của Picard lệch chưa tới nửa phần trăm so với số đo ngày nay, và Isaac Newton đã dùng con số ấy khi nghiên cứu về trọng lực.',
    },
    sources: ['wiki-snellius', 'wiki-picard'],
  },
  {
    text: {
      en: 'It is also a way of thinking: something far too big to measure can be worked out from a small part, if you know which part it is.',
      vi: 'Đó còn là một cách nghĩ: thứ quá lớn để đo trực tiếp vẫn có thể tính ra từ một phần nhỏ, miễn là biết phần đó chiếm bao nhiêu.',
    },
    sources: ['mactutor-eratosthenes', 'wiki-geodesy'],
  },
];
