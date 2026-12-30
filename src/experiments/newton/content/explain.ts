/**
 * Plain-language explanation of what just happened in the Newton prism room,
 * using the visitor's own set-up and numbers from traceLight. Contains no formulas.
 */
import type { Language } from '../../../i18n';
import type { LightTrace, NewtonState } from '../types';
import { colourNameFor, formatAngle, glassNameFor } from './format';
import type { Explanation, Guess, SetupKind } from './types';

/** Classifies the visitor's current room set-up into one of the five reachable explanation cases. */
export function setupKindOf(state: NewtonState): SetupKind {
  if (state.imagined) return 'imagined';
  if (state.board && state.second) return 'crucial';
  if (!state.board && state.second) return 'white';
  if (state.board && !state.second) return 'board';
  return 'single';
}

/** Opening sentence judging the visitor's guess. Used ONLY in the crucial real-world set-up. */
function guessLine(guess: Guess | null, language: Language): string | null {
  if (guess === null) return null;

  if (language === 'vi') {
    if (guess === 'all') {
      return 'Bạn đoán sẽ lại ra đủ mọi màu. Nghĩ vậy rất dễ hiểu: thấy lăng kính đầu tiên tách ánh sáng trắng thành cả dải màu, ai cũng nghĩ lăng kính nào cũng tự tạo màu như thế.';
    }
    if (guess === 'white') {
      return 'Bạn đoán sẽ ra ánh sáng trắng. Đây là suy đoán có lý vì lăng kính thứ hai có thể gom màu lại như cũ — nhưng ở đây các màu khác đã bị chặn lại trước rồi.';
    }
    return 'Bạn đoán màu đó vẫn giữ nguyên, và đúng như vậy! Lăng kính không tự nhuộm thêm màu mới.';
  }

  if (guess === 'all') {
    return 'You guessed all colours again. That makes complete sense: the first prism turned white light into a rainbow, so it is natural to think any prism adds colour.';
  }
  if (guess === 'white') {
    return 'You guessed white light. That is a sensible thought, since a second prism can reverse the first — yet here all the other colours were blocked before reaching it.';
  }
  return 'You guessed still the same one colour, and you are right! The prism does not paint new colours.';
}

/** Short friendly note for non-crucial set-ups when the visitor made a guess: never judges it. */
function missingToTestGuess(
  kind: Exclude<SetupKind, 'crucial'>,
  state: NewtonState,
  guess: Guess | null,
  language: Language,
): string | null {
  if (guess === null) return null;

  if (language === 'vi') {
    if (kind === 'board') {
      return 'Để thử lại điều bạn đoán, bạn hãy đặt thêm lăng kính thứ hai phía sau tấm bảng nhé.';
    }
    if (kind === 'white') {
      return 'Để thử lại điều bạn đoán, bạn hãy đặt tấm bảng có lỗ để chỉ còn một màu đi vào lăng kính thứ hai.';
    }
    if (kind === 'imagined') {
      return state.board && state.second
        ? 'Để thử lại điều bạn đoán, bạn hãy gạt sang “Thực tế” nhé.'
        : 'Để thử lại điều bạn đoán, bạn hãy gạt sang “Thực tế”, đặt tấm bảng có lỗ rồi đặt lăng kính thứ hai phía sau.';
    }
    return 'Để thử lại điều bạn đoán, bạn hãy đặt tấm bảng có lỗ rồi đặt thêm lăng kính thứ hai phía sau nhé.';
  }

  if (kind === 'board') {
    return 'To test your guess, add the second prism behind the board.';
  }
  if (kind === 'white') {
    return 'To test your guess, put up the board so only one colour enters the second prism.';
  }
  if (kind === 'imagined') {
    return state.board && state.second
      ? 'To test your guess, switch to “Reality”.'
      : 'To test your guess, switch to “Reality”, put up the board, and place the second prism behind it.';
  }
  return 'To test your guess, put up the board and place the second prism behind it.';
}

/** Truthful note when one or more rays pass above the wall and leave the room. */
function elsewhereLine(trace: LightTrace, language: Language): string | null {
  const count = trace.paths.filter((p) => p.endsOn === 'elsewhere').length;
  if (count === 0) return null;
  const allOut = count === trace.paths.length;

  if (language === 'vi') {
    return allOut
      ? 'Ở góc xoay này, tia sáng bay cao lên phía trên và vượt khỏi tường nên chưa chiếu tới mặt tường.'
      : 'Ở góc xoay này, vài màu ở mép trên bay vượt khỏi tường nên dải màu chưa hiện đủ trên mặt tường.';
  }

  return allOut
    ? 'At this angle, the light rises above the wall and leaves the room without landing on it.'
    : 'At this angle, a few colours at the top pass above the wall and leave the room, so not every colour lands on the wall.';
}

/** Two questions visitors ask most often, answered in plain words with everyday examples. */
function commonQuestions(language: Language): readonly { question: string; answer: string }[] {
  if (language === 'vi') {
    return [
      {
        question: 'Chẳng phải chính miếng kính tạo ra màu sao?',
        answer: 'Không phải đâu. Nếu kính tự nhuộm màu, thì khi bạn chỉ cho riêng tia màu đỏ đi qua lăng kính thứ hai, nó phải lại tỏa ra cả cầu vồng. Đằng này nó vẫn chỉ là màu đỏ. Giống như cái rây sàng sỏi: sỏi to, sỏi nhỏ có sẵn trong nắm sỏi, cái rây chỉ tách chúng ra thôi.',
      },
      {
        question: 'Vì sao tia tím bị bẻ cong nhiều hơn tia đỏ?',
        answer: 'Khi đi vào kính, ánh sáng chạy chậm lại một chút. Tia màu tím bị hãm chậm hơn tia màu đỏ, mà bị hãm càng nhiều thì càng bị bẻ cong nhiều. Bạn cứ hình dung một chiếc xe đẩy chạy từ nền gạch vào bãi cát theo hướng chéo: bánh nào chạm cát trước sẽ chậm lại trước, nên chiếc xe xoay về phía bên đó. Ánh sáng cũng đổi hướng gần như vậy.',
      },
    ];
  }

  return [
    {
      question: 'But is it not the glass that makes the colours?',
      answer: 'No. If the glass painted colours onto light, then sending just red light through a second prism would burst into a whole rainbow again. Instead, it stays red. Think of a sieve sorting pebbles by size: the big and small pebbles were already mixed in the handful, and the sieve only separates them.',
    },
    {
      question: 'Why is violet bent more than red?',
      answer: 'When light enters glass, it travels a little slower. Violet light is slowed down more than red light, and the more a colour is slowed down, the more it is bent. Picture a trolley rolling onto sand at an angle: the wheel that reaches the sand first slows down first, so the trolley turns toward it. Light turns in much the same way.',
    },
  ];
}

/** Explains the visitor's current Newton room set-up using real numbers from `trace`. */
export function explainSetup(
  state: NewtonState,
  trace: LightTrace,
  guess: Guess | null,
  language: Language,
): Explanation {
  const kind = setupKindOf(state);
  const glass = glassNameFor(state.glass, language);
  const colour = colourNameFor(state.boardNm, language);
  const deviation = trace.deviationDeg !== null ? formatAngle(trace.deviationDeg, language) : null;
  const spread = trace.spreadDeg !== null ? formatAngle(trace.spreadDeg, language) : null;
  const numbersLine =
    language === 'vi'
      ? deviation && spread
        ? `Với ${glass}, tia màu xanh lá ở giữa bị bẻ lệch ${deviation}, còn cả dải từ đỏ đến tím mở rộng ${spread}.`
        : `Với ${glass}, ở góc xoay hiện tại một phần ánh sáng không thoát ra ngoài được.`
      : deviation && spread
        ? `With ${glass}, the middle green ray bends by ${deviation}, and the whole fan from red to violet spreads by ${spread}.`
        : `With ${glass}, at this angle part of the light cannot escape the prism.`;
  const awayLine = elsewhereLine(trace, language);

  const body: string[] = [];

  if (language === 'vi') {
    switch (kind) {
      case 'imagined': {
        const missing = missingToTestGuess('imagined', state, guess, language);
        if (missing) body.push(missing);
        body.push(
          'Bạn đang xem “Người xưa tưởng” — đây KHÔNG phải cách ánh sáng thật hoạt động. Cảnh này chỉ minh họa niềm tin cũ rằng kính tự nhuộm màu cho ánh sáng.',
          state.board && state.second
            ? `Dù bạn chỉ cho riêng tia màu ${colour} đi qua lỗ, lăng kính thứ hai ở đây lại nhuộm nó thành cả dải màu mới. Hãy gạt về “Thực tế” để thấy khác biệt.`
            : 'Khi cất tấm bảng, lăng kính thứ hai ở đây vẫn để lại một dải màu thay vì gom về trắng. Hãy gạt về “Thực tế” để xem điều gì thật sự xảy ra.',
        );
        break;
      }
      case 'crucial': {
        const judgment = guessLine(guess, language);
        if (judgment) body.push(judgment);
        body.push(
          `Đây chính là thí nghiệm then chốt của Newton. Tấm bảng chỉ cho riêng tia màu ${colour} đi qua. Khi gặp lăng kính thứ hai, tia màu ${colour} bị bẻ cong thêm một lần nữa, nhưng trên tường vẫn chỉ là màu ${colour}.`,
          `${numbersLine} Kết quả này cho thấy màu sắc đã nằm sẵn trong ánh sáng mặt trời từ đầu, chứ không phải do kính tạo ra.`,
        );
        break;
      }
      case 'white': {
        const missing = missingToTestGuess('white', state, guess, language);
        if (missing) body.push(missing);
        body.push(
          'Khi cất tấm bảng và đặt lăng kính thứ hai úp ngược phía sau, mọi màu lại cùng đi qua kính. Lăng kính thứ hai bẻ ngược lại đúng bằng mức lăng kính đầu đã bẻ, nên các màu nhập lại thành ánh sáng trắng.',
          `${numbersLine} Tách ra rồi gom lại vẫn về trắng.`,
        );
        break;
      }
      case 'board': {
        const missing = missingToTestGuess('board', state, guess, language);
        if (missing) body.push(missing);
        body.push(
          `Tấm bảng đã chặn hết các màu khác, chỉ cho riêng tia màu ${colour} lọt qua lỗ để chiếu thẳng lên tường.`,
          numbersLine,
        );
        break;
      }
      case 'single':
      default: {
        const missing = missingToTestGuess('single', state, guess, language);
        if (missing) body.push(missing);
        body.push(
          'Ánh sáng trắng đi vào lăng kính đầu tiên rồi tỏa thành dải màu: tia màu đỏ ở dưới cùng vì bị bẻ cong ít nhất, tia màu tím ở trên cùng vì bị bẻ cong nhiều nhất.',
          `${numbersLine} Chỉ nhìn một lăng kính thì chưa đủ kết luận: có thể kính đã tạo ra màu.`,
        );
        break;
      }
    }
  } else {
    switch (kind) {
      case 'imagined': {
        const missing = missingToTestGuess('imagined', state, guess, language);
        if (missing) body.push(missing);
        body.push(
          'You are viewing “What people believed” — this is NOT how real light behaves. It illustrates the old belief that glass paints colours onto light.',
          state.board && state.second
            ? `Even though only ${colour} light passes the hole, the second prism here stains it into a whole new rainbow. Switch back to “Reality” to see the difference.`
            : 'Without the board, the second prism here still leaves a coloured band instead of white light. Switch back to “Reality” to see what really happens.',
        );
        break;
      }
      case 'crucial': {
        const judgment = guessLine(guess, language);
        if (judgment) body.push(judgment);
        body.push(
          `This is Newton’s crucial experiment. The board lets only ${colour} light through. When that ${colour} beam enters the second prism, it is bent again, yet on the wall it stays the exact same ${colour}.`,
          `${numbersLine} This shows the colours were already inside sunlight from the start, not painted on by the glass.`,
        );
        break;
      }
      case 'white': {
        const missing = missingToTestGuess('white', state, guess, language);
        if (missing) body.push(missing);
        body.push(
          'With the board removed and the second prism upside down behind the first, all colours pass through again. The second prism bends them back by the same amount the first prism bent them, rejoining them into white light.',
          `${numbersLine} Splitting the colours and putting them back together shows white light is a mixture.`,
        );
        break;
      }
      case 'board': {
        const missing = missingToTestGuess('board', state, guess, language);
        if (missing) body.push(missing);
        body.push(
          `The board blocks every other colour and lets only ${colour} light slip through the hole to reach the wall.`,
          numbersLine,
        );
        break;
      }
      case 'single':
      default: {
        const missing = missingToTestGuess('single', state, guess, language);
        if (missing) body.push(missing);
        body.push(
          'White sunlight enters the first prism and opens into a band of colours: red sits at the bottom because it bends the least, and violet at the top because it bends the most.',
          `${numbersLine} One prism alone cannot settle the question, though: perhaps the glass made the colours.`,
        );
        break;
      }
    }
  }

  if (awayLine) {
    body.push(awayLine);
  }

  return {
    paragraphs: body,
    questions: commonQuestions(language),
  };
}
