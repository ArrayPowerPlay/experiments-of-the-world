/**
 * Builds the always-visible, everyday-language explanation for step 3 of the Mendel lesson.
 * Zero formulas here — uses the visitor's EXACT current counts, parent genotypes, generation,
 * active world (real genetics vs imagined blending paint), and guess comparison.
 */
import type { Language } from '../../../i18n';
import type { MendelState } from '../types';
import {
  describeGenotype,
  formatCount,
  formatCross,
  formatYellowGreenRatio,
} from './format';
import type { Explanation, Guess } from './types';

/** Short, warm comparison between the visitor's step-1 guess and what real peas actually do. */
function guessReply(guess: Guess, language: Language): string {
  if (guess === 'blend') {
    return language === 'vi'
      ? 'Bạn đoán hạt sẽ pha thành màu vàng xanh nhạt — đó cũng là điều hầu hết mọi người thời Mendel nghĩ! Nhưng ở thế giới thật, không có hạt pha màu nào cả: màu vàng che khuất màu xanh ở đời F1, rồi màu xanh nguyên chất bật ngược lại ở đời F2.'
      : 'You guessed the colours would mix like paint into pale yellow-green — that is exactly what most people expected in Mendel’s time! In real peas, though, no blended seeds appear: yellow covers green in F1, and pure green jumps right back in F2.';
  }
  if (guess === 'gone') {
    return language === 'vi'
      ? 'Bạn đoán màu xanh sẽ biến mất mãi mãi — nhìn vào đời F1 ai cũng dễ nghĩ như vậy! Nhưng bất ngờ lớn nhất nằm ở đời sau: màu xanh vẫn ẩn bên trong hạt vàng và quay trở lại nguyên vẹn khi hai cây F1 lai với nhau.'
      : 'You guessed the green colour would vanish forever — looking only at F1, it certainly seems that way! Yet the real surprise waits one generation later: green stays tucked safely inside the yellow seeds and returns pure when F1 plants are crossed.';
  }
  return language === 'vi'
    ? 'Bạn đoán rất chuẩn! Màu xanh không hề bị pha loãng hay biến mất — nó chỉ tạm nép mình trong một thế hệ rồi quay lại nguyên vẹn ở đời F2.'
    : 'Great intuition! The green colour is neither diluted nor lost — it simply hides quietly for a generation and comes back pure in F2.';
}

/**
 * Produces the plain-language explanation paragraphs and direct Q&A for the current
 * garden bench state.
 */
export function buildExplanation(
  state: MendelState,
  guess: Guess | null,
  language: Language,
): Explanation {
  const { counts, parentA, parentB, generation, imagined, crossed, podOpen } = state;
  const crossLabel = formatCross(parentA, parentB);
  const labelA = describeGenotype(parentA, language, imagined);
  const labelB = describeGenotype(parentB, language, imagined);
  const yellowText = formatCount(counts.yellow, language);
  const greenText = formatCount(counts.green, language);
  const blendedText = formatCount(counts.blended, language);
  const totalText = formatCount(counts.total, language);
  const ratioText = formatYellowGreenRatio(counts, language);

  const paragraphs: string[] = [];

  if (guess) {
    paragraphs.push(guessReply(guess, language));
  }

  if (imagined) {
    if (!crossed || counts.total === 0) {
      paragraphs.push(
        language === 'vi'
          ? `Bạn đang ở thế giới pha màu tưởng tượng với phép lai ${labelA} × ${labelB}. Hãy thụ phấn và tách vỏ đậu để xem điều gì xảy ra nếu màu sắc trộn lẫn như sơn nước.`
          : `You are in the imagined blending-paint world with ${labelA} × ${labelB}. Pollinate the flowers and split open the pod to see what happens if traits mixed like liquid paint.`,
      );
    } else {
      paragraphs.push(
        language === 'vi'
          ? `Trong thế giới pha màu tưởng tượng (${generation}: ${crossLabel}), khay đậu hiện có ${yellowText} hạt vàng, ${blendedText} hạt vàng xanh pha màu và ${greenText} hạt xanh (tổng ${totalText} hạt). Khi các đặc điểm trộn như sơn, hạt lai mang một màu ở giữa thay vì giữ nguyên hai màu tách biệt.`
          : `In this imagined blending-paint world (${generation}: ${crossLabel}), your tray holds ${yellowText} yellow, ${blendedText} blended yellow-green, and ${greenText} green seeds (${totalText} total). When traits mix like paint, hybrids take on an in-between shade instead of keeping both colours separate.`,
      );
      paragraphs.push(
        language === 'vi'
          ? 'Thí nghiệm đậu thật của Mendel bác bỏ điều này: chuyển sang “Di truyền thật” để xem các hạt pha màu lập tức tách thành vàng nguyên chất và xanh nguyên chất.'
          : 'Mendel’s real peas proved otherwise: switch back to “Real genetics” to watch those blended seeds snap straight back into pure yellow and pure green.',
      );
    }
  } else if (!crossed || counts.total === 0) {
    paragraphs.push(
      language === 'vi'
        ? `Hiện hai cây bố/mẹ trên luống là ${labelA} và ${labelB}, nhưng bạn chưa thụ phấn. Hãy quét phấn giữa hai bông hoa rồi tách vỏ quả đậu để xem màu hạt đời ${generation}.`
        : `Right now your two parent plants are ${labelA} and ${labelB}, ready to be crossed. Sweep pollen between the two flowers and pop open the pod to see the ${generation} seeds.`,
    );
  } else if (!podOpen) {
    paragraphs.push(
      language === 'vi'
        ? `Bạn đã thụ phấn cho phép lai ${crossLabel} (đời ${generation})! Bên trong quả đậu đóng kín đang có ${totalText} hạt (${yellowText} vàng, ${greenText} xanh). Hãy tách vỏ đậu để đổ chúng ra khay phân loại.`
        : `You have crossed ${crossLabel} (generation ${generation})! Inside the closed pod sit ${totalText} seeds (${yellowText} yellow, ${greenText} green). Split open the pod to spill them into the sorting tray.`,
    );
  } else if (parentA === 'YY' && parentB === 'yy') {
    paragraphs.push(
      language === 'vi'
        ? `Từ phép lai ${crossLabel} (đời ${generation}), bạn thu được ${yellowText} hạt vàng và ${greenText} hạt xanh trên tổng số ${totalText} hạt. Màu xanh dường như biến mất hoàn toàn — nhưng thực ra mỗi hạt đều đang cất giữ một bản sao màu xanh ẩn bên trong.`
        : `From ${crossLabel} (generation ${generation}), you harvested ${yellowText} yellow seeds and ${greenText} green seeds (${totalText} total). Green appears completely gone — yet every single yellow seed is quietly carrying a hidden green instruction inside.`,
    );
  } else if (parentA === 'Yy' && parentB === 'Yy') {
    paragraphs.push(
      language === 'vi'
        ? `Từ phép lai hai cây lai ${crossLabel} (đời ${generation}), bạn thu được ${yellowText} hạt vàng và ${greenText} hạt xanh trên tổng số ${totalText} hạt (tỉ lệ ${ratioText}). Màu xanh thuần đã quay trở lại từ hai cây bố mẹ đều có màu vàng!`
        : `From crossing two hybrids ${crossLabel} (generation ${generation}), you harvested ${yellowText} yellow seeds and ${greenText} green seeds (${totalText} total, ratio ${ratioText}). Pure green jumped right back out of two yellow parents!`,
    );
    if (counts.total >= 64) {
      paragraphs.push(
        language === 'vi'
          ? 'Với số lượng hạt lớn như vậy, may rủi ít làm lệch kết quả hơn nên tỉ lệ của bạn đang tiến gần con số 3 : 1 mà Mendel tìm thấy trên hơn tám nghìn hạt.'
          : 'With this many seeds counted, luck cancels out better and your ratio settles close to the 3 : 1 split Mendel saw across more than eight thousand seeds.',
      );
    } else {
      paragraphs.push(
        language === 'vi'
          ? 'Hãy thử tăng số hạt mỗi lần gieo lên 64 hoặc 200 hạt: bạn sẽ thấy tỉ lệ bớt nhảy lung tung và tiến sát hơn tới 3 : 1.'
          : 'Try raising the batch size to 64 or 200 seeds: you will watch the ratio stop bouncing around and settle closer to 3 : 1.',
      );
    }
  } else {
    paragraphs.push(
      language === 'vi'
        ? `Từ phép lai ${crossLabel} (đời ${generation}), khay đậu đang có ${yellowText} hạt vàng và ${greenText} hạt xanh (tổng ${totalText} hạt${counts.green > 0 ? `, tỉ lệ ${ratioText}` : ''}).`
        : `From ${crossLabel} (generation ${generation}), your tray holds ${yellowText} yellow and ${greenText} green seeds (${totalText} total${counts.green > 0 ? `, ratio ${ratioText}` : ''}).`,
    );
  }

  const questions = [
    {
      question:
        language === 'vi'
          ? 'Màu xanh đã đi đâu ở đời F1?'
          : 'Where did the green go in F1?',
      answer:
        language === 'vi'
          ? 'Nó không hề mất đi. Mỗi cây con F1 nhận một chỉ dẫn vàng từ cây vàng thuần và một chỉ dẫn xanh từ cây xanh thuần. Chỉ cần có một chỉ dẫn vàng là hạt đã trông vàng rực, nên chỉ dẫn xanh nằm yên không lộ ra ngoài.'
          : 'It never disappeared. Every F1 seed receives one yellow instruction from the pure yellow parent and one green instruction from the pure green parent. One yellow instruction is enough to make the seed look bright yellow, so the green one waits quietly out of sight.',
    },
    {
      question:
        language === 'vi'
          ? 'Làm sao màu xanh thuần lại quay về được ở đời F2?'
          : 'How can pure green come back in F2?',
      answer:
        language === 'vi'
          ? 'Khi hai cây lai vàng F1 ghép cặp, mỗi cây truyền ngẫu nhiên chỉ một trong hai chỉ dẫn của mình. Khoảng một phần tư số hạt tình cờ nhận cả hai chỉ dẫn xanh từ cả bố lẫn mẹ — và những hạt đó lập tức có màu xanh thuần hệt như đời ông bà.'
          : 'When two yellow F1 hybrids are crossed, each passes along just one of its two instructions at random. Roughly one quarter of the seeds happen to receive green from both parents — and those seeds show up pure green again, untouched by the yellow generation before them.',
    },
  ];

  return { paragraphs, questions };
}
