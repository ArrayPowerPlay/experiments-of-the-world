/**
 * Plain-language explanation for step 3 of the Rutherford gold-foil lesson.
 * Zero formulas here — uses the visitor's exact live counts, active model, and guess.
 */
import type { Language } from '../../../i18n';
import type { RutherfordState } from '../types';
import { formatAngleDeg, formatCount } from './format';
import type { Explanation, Guess } from './types';

/** Builds a kind, non-shaming response comparing the visitor's guess to the active results. */
function guessLine(guess: Guess | null, state: RutherfordState, language: Language): string | null {
  if (!guess) return null;
  if (language === 'vi') {
    if (state.model === 'plum') {
      if (guess === 'all') return 'Trong mô hình bánh pudding mận tưởng tượng này, đúng là mọi hạt đều đi gần như thẳng qua lá vàng.';
      return 'Bạn đang xem mô hình bánh pudding mận tưởng tượng — nơi điện tích dương quá loãng nên chưa hạt nào bật ngược được. Hãy thử chuyển sang mô hình thực tế!';
    }
    if (guess === 'bounce') {
      return state.backscatterCount > 0
        ? 'Bạn đoán rất chuẩn: phần lớn hạt đi thẳng, nhưng bạn đã tận mắt thấy hạt bật ngược hơn 90°.'
        : 'Bạn đoán rất đúng hướng! Phần lớn hạt đi thẳng, hãy thử ngắm gần số 0 rồi bắn thêm để tận mắt thấy hạt bật ngược.';
    }
    if (guess === 'all') {
      return 'Đó cũng là điều hầu hết các nhà vật lý đầu thế kỷ 20 kỳ vọng. Phần lớn hạt thực sự đi thẳng, nhưng chính số ít bật ngược đã lật đổ ý nghĩ ấy.';
    }
    return 'Hạt alpha nặng và bay rất nhanh nên lá vàng mỏng không thể chặn hết chúng. Ngược lại, đa số xuyên thẳng — chỉ số ít đụng sát hạt nhân mới bị hất ngược.';
  }

  if (state.model === 'plum') {
    if (guess === 'all') return 'In this imagined plum-pudding world, every particle really does slip nearly straight through.';
    return 'You are looking at the imagined plum-pudding model, where positive charge is too spread out to bounce anything back. Switch back to the real nuclear model to test your guess!';
  }
  if (guess === 'bounce') {
    return state.backscatterCount > 0
      ? 'Spot on: almost all particles sail straight through, and you already caught a rare bounce-back past 90°.'
      : 'Good instinct! Most particles really do pass straight through — aim closer to zero and fire again to catch a sharp bounce-back.';
  }
  if (guess === 'all') {
    return 'That is exactly what most physicists expected too. Nearly all particles do pass straight through — which made the few sharp rebounds such a shock.';
  }
  return 'Alpha particles are heavy and fast, so ultra-thin gold foil cannot stop them all. Most glide straight past empty space, and only rare near-misses whip backward.';
}

/**
 * Generates the always-visible explanation in everyday words from the visitor's live counts.
 * Zero mathematical formulas appear in this output.
 */
export function buildExplanation(
  state: RutherfordState,
  guess: Guess | null,
  language: Language,
): Explanation {
  const paragraphs: string[] = [];
  const total = formatCount(state.totalShots, language);
  const straight = formatCount(state.straightCount, language);
  const deflected = formatCount(state.deflectedCount, language);
  const bounced = formatCount(state.backscatterCount, language);
  const lastAngle = state.lastAngleDeg === null ? null : formatAngleDeg(state.lastAngleDeg, language);

  const feedback = guessLine(guess, state, language);
  if (feedback) paragraphs.push(feedback);

  if (language === 'vi') {
    if (state.totalShots === 0) {
      paragraphs.push(
        'Bạn chưa bắn hạt alpha nào. Hãy bấm “Bắn 1 hạt” hoặc bắn một loạt từ nguồn chì bên trái để xem các đốm sáng lóe lên trên màn kẽm sunfua.',
      );
    } else if (state.model === 'plum') {
      paragraphs.push(
        `Trong số ${total} hạt đã bắn (tổng cả hai mô hình), bạn đang quan sát thế giới tưởng tượng “bánh pudding mận”: ${straight} hạt đi gần như thẳng, ${deflected} hạt lệch vừa và ${bounced} hạt bật ngược.${lastAngle ? ` Hạt gần nhất chỉ lệch ${lastAngle}.` : ''}`,
      );
      paragraphs.push(
        'Khi điện tích dương bị dàn mỏng khắp cả nguyên tử, không có điểm nào đủ đặc và đủ mạnh để đẩy bật một hạt alpha nặng quay đầu lại.',
      );
    } else {
      paragraphs.push(
        `Cho đến lúc này bạn đã bắn ${total} hạt alpha: ${straight} hạt đi gần như thẳng, ${deflected} hạt bị bẻ lệch rõ rệt và ${bounced} hạt bật ngược quá góc vuông.${lastAngle ? ` Hạt gần nhất lệch ${lastAngle}.` : ''}`,
      );
      if (state.backscatterCount > 0) {
        paragraphs.push(
          'Những hạt bật ngược ấy chính là bằng chứng vàng: phần lớn lá vàng thực ra là khoảng trống, nên hầu hết hạt đi qua dễ dàng — chỉ những hạt vô tình lao sát một lõi cực nhỏ, cực nặng ở giữa nguyên tử mới bị hất ngược trở lại.',
        );
      } else {
        paragraphs.push(
          'Đa số hạt bay thẳng qua khoảng trống bên trong nguyên tử mà chẳng hề vướng gì. Hãy thử kéo độ lệch ngắm về gần 0 rồi bắn thêm để thấy hạt bật ngược!',
        );
      }
    }

    return {
      paragraphs,
      questions: [
        {
          question: 'Tại sao các electron trong vàng không chặn nổi hạt alpha?',
          answer:
            'Mỗi hạt alpha nặng gấp hơn bảy nghìn lần một electron. Tưởng tượng một quả bóng bowling lao xuyên qua đám bọ cánh cứng nhỏ — các electron có thể rung nhẹ, nhưng không thể làm viên đạn nặng ấy dừng lại hay quay đầu.',
        },
        {
          question: 'Làm sao một hạt nặng lại có thể bật ngược thẳng về phía nguồn?',
          answer:
            'Lực đẩy giữa hai vật mang điện dương chỉ trở nên cực mạnh khi chúng lại gần nhau vô cùng. Muốn đẩy ngược một hạt alpha đang bay nhanh, gần như toàn bộ khối lượng và điện tích dương của nguyên tử vàng phải dồn vào một hạt nhân tí hon ở chính giữa.',
        },
      ],
    };
  }

  if (state.totalShots === 0) {
    paragraphs.push(
      'You have not fired any alpha particles yet. Press “Fire 1 particle” or launch a burst from the lead box on the left to watch flashes appear on the curved zinc-sulfide screen.',
    );
  } else if (state.model === 'plum') {
    paragraphs.push(
      `So far you have fired ${total} particles in total: ${straight} went nearly straight, ${deflected} bent noticeably, and ${bounced} bounced back past a right angle.${lastAngle ? ` Your last particle deflected by ${lastAngle}.` : ''}`,
    );
    paragraphs.push(
      'In the imagined plum-pudding atom, positive charge is spread thinly like soft dough across the whole atom. Nothing inside is dense or concentrated enough to turn a heavy alpha particle around.',
    );
  } else {
    paragraphs.push(
      `So far you have fired ${total} alpha particles: ${straight} sailed nearly straight through, ${deflected} deflected noticeably, and ${bounced} bounced back past a right angle.${lastAngle ? ` Your last particle deflected by ${lastAngle}.` : ''}`,
    );
    if (state.backscatterCount > 0) {
      paragraphs.push(
        'Those sharp rebounds tell the whole story: an atom is almost completely empty space, so most particles pass effortlessly — only the rare ones that aim near a tiny, dense central core get flung backward.',
      );
    } else {
      paragraphs.push(
        'Most particles glide right through the wide empty space inside the gold atoms. Slide the aim closer to zero and fire again to catch a particle bouncing sharply backward!',
      );
    }
  }

  return {
    paragraphs,
    questions: [
      {
        question: 'Why didn’t the gold electrons stop the alpha particles?',
        answer:
          'A single alpha particle is more than seven thousand times heavier than an electron. Like a bowling ball rolling through a swarm of tiny gnats, the electrons scatter lightly without stopping or turning the heavy projectile around.',
      },
      {
        question: 'How could something fly straight back?',
        answer:
          'The electric push between two positive charges grows fierce only at tiny distances. To fling a speeding alpha particle straight backward, nearly all of the gold atom’s mass and positive charge must be packed into one tiny, heavy nucleus at the centre.',
      },
    ],
  };
}
