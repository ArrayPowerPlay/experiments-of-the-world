/**
 * Turns a finished drop into plain paragraphs: what happened, what that says about the guess,
 * why the heavier one is not faster, what the air (or lack of air) and gravity do, and what changed if the visitor tuned mass or size.
 * No formulas; those are in deepDive.ts. Every number is the visitor's own.
 * Earth with default tuning keeps its original wording word for word.
 */
import type { Language } from '../../../i18n';
import type { DropResult, Guess, Outcome } from '../lesson/outcome';
import type { ObjectId, PlaceId, Tuning } from '../types';

/** How names, numbers and units are written in the visitor's language. */
export interface ExplainWords {
  language: Language;
  objectName: (id: ObjectId) => string;
  metres: (value: number) => string;
  /** Short distances below 1 m with two significant digits, e.g. 0.47 m. */
  shortMetres: (value: number) => string;
  seconds: (value: number) => string;
  mass: (kg: number) => string;
  /** A plain number for "86 times as heavy", without the × sign. */
  times: (value: number) => string;
}

/** What the sentences are made of: names ready to stand inside a sentence, numbers ready to be shown. */
interface Facts {
  /** In the order of the lanes. */
  a: string;
  b: string;
  massA: string;
  massB: string;
  heightA: string;
  heightB: string;
  timeA: string;
  timeB: string;
  heavy: string;
  light: string;
  fast: string;
  slow: string;
  /** Difference of the times as they are shown, so that the visitor can subtract them. */
  gap: string;
  /** False when both shown times are equal. */
  gapShows: boolean;
  /** Mass ratio with two significant digits. */
  ratio: string;
  /** How far the light one would have sunk if weight decided the speed; null when that is next to nothing. */
  sunk: string | null;
  /** Which one never fell at all because it was let go on the ground. */
  grounded: string | null;
  /** The object to try next to two equal ones, and whether it is lighter than they are. */
  partner: string;
  partnerIsLighter: boolean;
  /** True when the pair is the feather and cannonball (the great no-air moment). */
  isFeatherCannonball: boolean;
  /** True when the pair is the hammer and feather on the Moon (Apollo 15). */
  isHammerFeather: boolean;
}

/** What the guess was, seen from the result: null = no guess. */
type GuessKind = 'none' | 'together' | 'heavy' | 'light';

/** The sentences of one language. */
interface Prose {
  /** Name of an object inside a sentence; `side` tells two equal ones apart. */
  name: (label: string, id: ObjectId, side?: 0 | 1) => string;
  nothingFell: () => string[];
  sameObject: (facts: Facts, guess: GuessKind) => string[];
  unfair: (facts: Facts, guess: GuessKind) => string[];
  /** Different objects, fair drop. `together` = too close for anybody to notice. */
  fair: (facts: Facts, guess: GuessKind, together: boolean) => string[];
}

/** Capital letter at the start of a sentence. */
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** True when a body has default mass and size. */
const isDefaultTuning = (tuning: Tuning) => tuning.mass === 1 && tuning.size === 1;

/** The answer to "surely it is pulled harder?", the heart of the lesson on Earth. */
const englishPull = ({ heavy, ratio }: Facts) =>
  `But surely the heavier one is pulled harder? Yes, the Earth pulls ${heavy} about ${ratio} times as hard. But it is also that many times harder to get moving, as a loaded lorry is harder to push off than a bicycle. The two cancel out exactly, so weight alone makes nothing fall faster.`;

/** Place-aware version of the pull paragraph for non-Earth places. */
function englishPullAt(f: Facts, place: PlaceId): string {
  const body = place === 'moon' ? 'the Moon' : place === 'mars' ? 'Mars' : 'the Earth';
  const gravity = place === 'moon'
    ? ' The Moon pulls more gently than Earth, so everything falls more slowly here, but equally so.'
    : place === 'mars'
      ? ' Mars pulls more gently than Earth, so everything falls more slowly here, but equally so.'
      : '';
  return `But surely the heavier one is pulled harder? Yes, ${body} pulls ${f.heavy} about ${f.ratio} times as hard. But it is also that many times harder to get moving, as a loaded lorry is harder to push off than a bicycle. The two cancel out exactly, so weight alone makes nothing fall faster.${gravity}`;
}

const ENGLISH: Prose = {
  name: (label, _id, side) => `the ${side === undefined ? '' : side === 0 ? 'left ' : 'right '}${label.toLowerCase()}`,

  nothingFell: () => [
    'Both were already on the ground when you let go, so nothing fell this time.',
    'Falling needs room. Something that falls starts at rest and gets faster and faster on its way down. Only a longer way shows whether one object gets ahead of the other.',
    'Press “Start over” to hang both up again. Pull the beam high up, then cut both ropes in one stroke. Then come back here and see what your own drop showed.',
  ],

  sameObject: (f, guess) => [
    `Two equal objects, ${f.massA} each, fell from ${f.heightA}. Both needed ${f.timeA}, so they landed together.`,
    ...(guess === 'none' ? [] : [
      guess === 'together'
        ? 'That is what you guessed, and for a good reason: nothing gives one of them an advantage.'
        : 'You picked one of the two. But they are exactly alike, so nothing gives either of them an advantage.',
    ]),
    'Here is something to think about. Imagine the two glued together, side by side. The pair weighs twice as much. Should it now fall twice as fast? Each half would simply go on falling as it just did. So the pair would land after the same time, although it is twice as heavy.',
    `Do you want to see that for real? Hang up two objects of very different weight. Swap one of these for ${f.partner}, which is much ${f.partnerIsLighter ? 'lighter' : 'heavier'}, and guess again.`,
  ],

  unfair: (f, guess) => [
    f.grounded
      ? `${cap(f.grounded)} was let go on the ground, so it did not fall at all.`
      : `${cap(f.a)} fell from ${f.heightA} and needed ${f.timeA}. ${cap(f.b)} fell from ${f.heightB} and needed ${f.timeB}.`,
    `${f.heightA === f.heightB
      ? 'But you did not let them go at the same moment. The one that starts first has a head start, whatever it weighs.'
      : 'But they did not start at the same height. The one with the longer way is at a disadvantage, whatever it weighs.'} So who touched the ground first says nothing yet about heavy and light.${guess === 'none' ? '' : ' Your guess is still open.'}`,
    'It is like a running race: it only counts if everybody starts from the same line, at the same moment. To compare two objects, only one thing may be different, and here that should be the object itself.',
    'Press “Start over”, and both hang at the same height again. Then cut both ropes in one stroke. That is a fair race.',
  ],

  fair: (f, guess, together) => [
    `${cap(f.a)} (${f.massA}) and ${f.b} (${f.massB}) fell from ${f.heightA}. ${cap(f.a)} needed ${f.timeA}, ${f.b} ${f.timeB}. ${
      !together ? `${cap(f.slow)} landed ${f.gap} later.`
        : f.gapShows ? `They were only ${f.gap} apart, as good as together.`
          : 'They were not even a hundredth of a second apart.'}`,
    ...englishGuess(f, guess, together),
    englishPull(f),
    together
      ? `${f.gapShows ? 'The tiny difference comes from the air.' : 'From higher up, the air would make a tiny difference.'} Whatever falls has to push air aside, and for its weight, ${f.slow} has more air to push aside than ${f.fast}. That holds it back a little. Without air, both would land at exactly the same moment.`
      : `The difference comes from the air. Whatever falls has to push air aside, and for its weight, ${f.slow} has more air to push aside than ${f.fast}. So the air holds it back more. Drop two equal sheets of paper, one flat, one crumpled: the crumpled one lands first. Without air, both your objects would land at exactly the same moment.`,
  ],
};

/** The paragraph about the guess after a fair drop of two different objects; empty without a guess. */
function englishGuess(f: Facts, guess: GuessKind, together: boolean): string[] {
  if (guess === 'none') return [];
  if (guess === 'together') {
    return [together
      ? 'You guessed that they would land together, and so they did. Now for the interesting part: why?'
      : 'You guessed that they would land together. Without air you would be exactly right. Here, something held one of them back.'];
  }
  const chosen = guess === 'heavy' ? f.heavy : f.light;
  const won = chosen === f.fast;
  const start = `You guessed that ${chosen} would land first.`;
  if (!together && won) {
    return [guess === 'heavy'
      ? `${start} It did! But the reason is not the one that comes to mind first.`
      : `${start} It did, although it is the lighter one! But being light is not the reason either.`];
  }
  if (guess === 'light') {
    return [`${start} That is a sensible thought: light things are easy to set moving. But the Earth pulls them less, too, so they gain nothing.${
      together && won && f.gapShows ? ' It was ahead only by a hair.' : ''}`];
  }
  const old = `if weight decided the speed, ${f.light} would ${f.sunk ? `have come down only ${f.sunk}` : 'hardly have left its place'} by the time ${f.heavy} landed.`;
  return [`${start} That is a sensible guess: in your hand it feels much heavier. ${
    together && won && f.gapShows ? `It was ahead, too, though only by a hair. ${cap(old)}` : `But ${old}`}`];
}

/** Place-aware guess paragraph for Moon, vacuum chamber, and Mars. */
function englishGuessAt(f: Facts, guess: GuessKind, together: boolean, place: PlaceId): string[] {
  if (guess === 'none') return [];
  const hasAir = place === 'mars';
  if (guess === 'together') {
    if (hasAir) {
      return [together
        ? 'You guessed that they would land together, and so they did. Now for the interesting part: why?'
        : 'You guessed that they would land together. Without any air you would be exactly right. Even Mars has a thin whisper of air that slowed one down a little.'];
    }
    return ['You guessed that they would land together, and they did! With no air in the way, both fall at the exact same rate.'];
  }
  const chosen = guess === 'heavy' ? f.heavy : f.light;
  const won = chosen === f.fast;
  const start = `You guessed that ${chosen} would land first.`;
  if (!together && won) {
    return [guess === 'heavy'
      ? `${start} It did! But the reason is not the one that comes to mind first.`
      : `${start} It did, although it is the lighter one! But being light is not the reason either.`];
  }
  const body = place === 'moon' ? 'the Moon' : place === 'mars' ? 'Mars' : 'the Earth';
  if (guess === 'light') {
    return [`${start} That is a sensible thought: light things are easy to set moving. But ${body} pulls them less, too, so they gain nothing.${
      together && won && f.gapShows ? ' It was ahead only by a hair.' : ''}`];
  }
  const old = `if weight decided the speed, ${f.light} would ${f.sunk ? `have come down only ${f.sunk}` : 'hardly have left its place'} by the time ${f.heavy} landed.`;
  return [`${start} That is a sensible guess: in your hand it feels much heavier. ${
    together && won && f.gapShows ? `It was ahead, too, though only by a hair. ${cap(old)}` : `But ${old}`}`];
}

/** Describes what the visitor tuned on either object (English). */
function englishTuning(outcome: Outcome, words: ExplainWords, hasAir: boolean): string | null {
  const notes: string[] = [];
  for (const result of outcome.results) {
    const { mass, size } = result.tuning;
    if (mass === 1 && size === 1) continue;
    const objName = ENGLISH.name(words.objectName(result.objectId), result.objectId);
    const parts: string[] = [];
    if (mass !== 1) parts.push(`mass to ${words.times(mass)} times normal`);
    if (size !== 1) parts.push(`size to ${words.times(size)} times normal`);
    notes.push(`You changed the ${objName.replace(/^the /, '')}: ${parts.join(' and ')}.`);
  }
  if (notes.length === 0) return null;
  const lesson = hasAir
    ? ' Without air, a different mass would change nothing. With air it does: the heavier and the more compact an object is, the more easily it cuts through.'
    : ' Where there is no air, heavy or light, large or small, everything falls alike.';
  return notes.join(' ') + lesson;
}

/** The answer to "nặng hơn thì phải bị kéo mạnh hơn chứ?", the heart of the lesson on Earth. */
const vietnamesePull = ({ heavy, ratio }: Facts) =>
  `Nhưng nặng hơn thì phải bị kéo mạnh hơn chứ? Đúng vậy. Trái Đất kéo ${heavy} mạnh gấp khoảng ${ratio} lần. Có điều, làm cho nó chuyển động cũng khó hơn đúng chừng ấy lần, giống như đẩy một chiếc xe tải chở đầy hàng khó hơn nhiều so với đẩy một chiếc xe đạp. Hai điều đó bù trừ nhau vừa khít. Vì thế, chỉ riêng việc nặng hơn không làm vật rơi nhanh hơn.`;

/** Place-aware version of the pull paragraph for non-Earth places (Vietnamese). */
function vietnamesePullAt(f: Facts, place: PlaceId): string {
  const body = place === 'moon' ? 'Mặt Trăng' : place === 'mars' ? 'Sao Hoả' : 'Trái Đất';
  const gravity = place === 'moon'
    ? ' Mặt Trăng kéo nhẹ hơn Trái Đất, nên mọi vật rơi chậm hơn, nhưng vẫn đều nhau.'
    : place === 'mars'
      ? ' Sao Hoả kéo nhẹ hơn Trái Đất, nên mọi vật rơi chậm hơn, nhưng vẫn đều nhau.'
      : '';
  return `Nhưng nặng hơn thì phải bị kéo mạnh hơn chứ? Đúng vậy. ${body} kéo ${f.heavy} mạnh gấp khoảng ${f.ratio} lần. Có điều, làm cho nó chuyển động cũng khó hơn đúng chừng ấy lần, giống như đẩy một chiếc xe tải chở đầy hàng khó hơn nhiều so với đẩy một chiếc xe đạp. Hai điều đó bù trừ nhau vừa khít. Vì thế, chỉ riêng việc nặng hơn không làm vật rơi nhanh hơn.${gravity}`;
}

/** The word that Vietnamese puts before some nouns; the other names already contain theirs. */
const CLASSIFIER: Partial<Record<ObjectId, string>> = {
  cannonball: 'viên ', musketBall: 'viên ', basketball: 'quả ', pingPongBall: 'quả ', feather: 'chiếc ', hammer: 'chiếc ',
};

const VIETNAMESE: Prose = {
  name: (label, id, side) =>
    `${CLASSIFIER[id] ?? ''}${label.toLowerCase()}${side === undefined ? '' : side === 0 ? ' bên trái' : ' bên phải'}`,

  nothingFell: () => [
    'Lúc bạn thả tay, cả hai đã nằm sẵn trên mặt đất, nên lần này chưa có vật nào rơi cả.',
    'Muốn rơi thì phải có chỗ để rơi. Vật rơi bắt đầu từ đứng yên, rồi càng xuống càng nhanh. Đường rơi có dài thì mới thấy được vật này có vượt lên trước vật kia hay không.',
    'Bạn bấm “Làm lại” để treo cả hai lên, kéo thanh ngang lên thật cao, rồi cắt hai dây bằng một đường vuốt. Sau đó quay lại đây xem lần thả của bạn cho thấy điều gì nhé.',
  ],

  sameObject: (f, guess) => [
    `Hai vật giống hệt nhau, mỗi vật ${f.massA}, cùng rơi từ độ cao ${f.heightA}. Cả hai đều rơi mất ${f.timeA}, nên chạm đất cùng lúc.`,
    ...(guess === 'none' ? [] : [
      guess === 'together'
        ? 'Đúng như bạn đoán, và đoán vậy là có lý: chẳng có gì giúp vật này hơn được vật kia.'
        : 'Bạn đã chọn một trong hai. Nhưng chúng giống hệt nhau, nên chẳng có gì giúp vật này hơn được vật kia.',
    ]),
    'Giờ bạn thử nghĩ xem. Tưởng tượng ta dán hai vật cạnh nhau thành một. Cả khối nặng gấp đôi. Vậy nó có rơi nhanh gấp đôi không? Mỗi nửa vẫn cứ rơi y như vừa rồi thôi. Thế nên cả khối cũng chạm đất sau ngần ấy thời gian, dù nặng gấp đôi.',
    `Bạn muốn thấy tận mắt không? Hãy treo hai vật nặng nhẹ khác hẳn nhau. Đổi một vật thành ${f.partner}, ${f.partnerIsLighter ? 'nhẹ' : 'nặng'} hơn nhiều, rồi đoán lại nhé.`,
  ],

  unfair: (f, guess) => [
    f.grounded
      ? `${cap(f.grounded)} được thả khi đã ở sát mặt đất, nên không hề rơi.`
      : `${cap(f.a)} rơi từ độ cao ${f.heightA}, mất ${f.timeA}. ${cap(f.b)} rơi từ độ cao ${f.heightB}, mất ${f.timeB}.`,
    `${f.heightA === f.heightB
      ? 'Nhưng bạn không thả chúng cùng một lúc. Vật được thả trước thì có lợi thế, dù nặng hay nhẹ.'
      : 'Nhưng chúng không bắt đầu từ cùng một độ cao. Vật phải rơi quãng đường dài hơn thì chịu thiệt, dù nặng hay nhẹ.'} Vì vậy, vật nào chạm đất trước vẫn chưa nói lên điều gì về chuyện nặng nhẹ.${guess === 'none' ? '' : ' Điều bạn đoán vẫn còn để ngỏ.'}`,
    'Cũng như chạy thi: phải xuất phát cùng một vạch, cùng một lúc thì kết quả mới tính. Muốn so sánh hai vật thì chỉ được để một thứ khác nhau, và ở đây thứ đó là chính vật được thả.',
    'Bạn bấm “Làm lại” để hai vật treo cao bằng nhau, rồi cắt cả hai dây bằng một đường vuốt. Thế mới là cuộc đua công bằng.',
  ],

  fair: (f, guess, together) => [
    `${cap(f.a)} (${f.massA}) và ${f.b} (${f.massB}) cùng rơi từ độ cao ${f.heightA}. ${cap(f.a)} rơi mất ${f.timeA}, ${f.b} mất ${f.timeB}. ${
      !together ? `${cap(f.slow)} chạm đất muộn hơn ${f.gap}.`
        : f.gapShows ? `Chúng chỉ chênh nhau ${f.gap}, coi như cùng lúc.`
          : 'Chúng chênh nhau chưa tới một phần trăm giây.'}`,
    ...vietnameseGuess(f, guess, together),
    vietnamesePull(f),
    together
      ? `${f.gapShows ? 'Khoảng chênh nhỏ xíu ấy là do không khí.' : 'Nếu thả từ cao hơn, không khí sẽ tạo ra một chút chênh lệch.'} Vật nào rơi cũng phải rẽ không khí mà đi. So với sức nặng của mình, ${f.slow} phải rẽ nhiều không khí hơn ${f.fast}, nên bị giữ lại một chút. Nếu không có không khí, cả hai sẽ chạm đất đúng cùng một lúc.`
      : `Khác biệt là do không khí. Vật nào rơi cũng phải rẽ không khí mà đi. So với sức nặng của mình, ${f.slow} phải rẽ nhiều không khí hơn ${f.fast}, nên bị cản lại nhiều hơn. Bạn thử thả hai tờ giấy như nhau mà xem, một tờ để phẳng, một tờ vo tròn: tờ vo tròn chạm đất trước. Nếu không có không khí, hai vật của bạn sẽ chạm đất đúng cùng một lúc.`,
  ],
};

/** The Vietnamese twin of `englishGuess`. */
function vietnameseGuess(f: Facts, guess: GuessKind, together: boolean): string[] {
  if (guess === 'none') return [];
  if (guess === 'together') {
    return [together
      ? 'Bạn đoán hai vật chạm đất cùng lúc, và đúng là như vậy. Giờ mới tới phần thú vị: vì sao thế?'
      : 'Bạn đoán hai vật chạm đất cùng lúc. Nếu không có không khí thì bạn đúng hoàn toàn. Còn ở đây, có thứ đã giữ một vật lại.'];
  }
  const chosen = guess === 'heavy' ? f.heavy : f.light;
  const won = chosen === f.fast;
  const start = `Bạn đoán ${chosen} chạm đất trước.`;
  if (!together && won) {
    return [guess === 'heavy'
      ? `${start} Đúng rồi! Nhưng lý do lại không phải điều ta thường nghĩ tới đầu tiên.`
      : `${start} Đúng rồi, dù nó là vật nhẹ hơn! Nhưng lý do cũng không phải vì nó nhẹ.`];
  }
  if (guess === 'light') {
    return [`${start} Nghĩ vậy cũng có lý: vật nhẹ thì dễ làm cho chuyển động. Nhưng Trái Đất cũng kéo vật nhẹ yếu hơn, nên rốt cuộc nó chẳng được lợi gì.${
      together && won && f.gapShows ? ' Nó chỉ về trước một chút xíu thôi.' : ''}`];
  }
  const old = `nếu cứ nặng hơn bao nhiêu là rơi nhanh hơn bấy nhiêu, thì lúc ${f.heavy} chạm đất, ${f.light} ${
    f.sunk ? `mới xuống được có ${f.sunk}` : 'gần như vẫn còn ở nguyên chỗ cũ'}.`;
  return [`${start} Đoán vậy rất dễ hiểu: cầm trên tay, bạn thấy nó nặng hơn hẳn. ${
    together && won && f.gapShows ? `Nó về trước thật, nhưng chỉ một chút xíu thôi. ${cap(old)}` : `Nhưng ${old}`}`];
}

/** Place-aware guess paragraph for Moon, vacuum chamber, and Mars (Vietnamese). */
function vietnameseGuessAt(f: Facts, guess: GuessKind, together: boolean, place: PlaceId): string[] {
  if (guess === 'none') return [];
  const hasAir = place === 'mars';
  if (guess === 'together') {
    if (hasAir) {
      return [together
        ? 'Bạn đoán hai vật chạm đất cùng lúc, và đúng là như vậy. Giờ mới tới phần thú vị: vì sao thế?'
        : 'Bạn đoán hai vật chạm đất cùng lúc. Nếu không có chút không khí nào thì bạn đúng hoàn toàn. Ở Sao Hoả vẫn còn lớp không khí rất mỏng giữ một vật lại đôi chút.'];
    }
    return ['Bạn đoán hai vật chạm đất cùng lúc, và đúng thật! Vì không có không khí, cả hai rơi đều hệt như nhau.'];
  }
  const chosen = guess === 'heavy' ? f.heavy : f.light;
  const won = chosen === f.fast;
  const start = `Bạn đoán ${chosen} chạm đất trước.`;
  if (!together && won) {
    return [guess === 'heavy'
      ? `${start} Đúng rồi! Nhưng lý do lại không phải điều ta thường nghĩ tới đầu tiên.`
      : `${start} Đúng rồi, dù nó là vật nhẹ hơn! Nhưng lý do cũng không phải vì nó nhẹ.`];
  }
  const body = place === 'moon' ? 'Mặt Trăng' : place === 'mars' ? 'Sao Hoả' : 'Trái Đất';
  if (guess === 'light') {
    return [`${start} Nghĩ vậy cũng có lý: vật nhẹ thì dễ làm cho chuyển động. Nhưng ${body} cũng kéo vật nhẹ yếu hơn, nên rốt cuộc nó chẳng được lợi gì.${
      together && won && f.gapShows ? ' Nó chỉ về trước một chút xíu thôi.' : ''}`];
  }
  const old = `nếu cứ nặng hơn bao nhiêu là rơi nhanh hơn bấy nhiêu, thì lúc ${f.heavy} chạm đất, ${f.light} ${
    f.sunk ? `mới xuống được có ${f.sunk}` : 'gần như vẫn còn ở nguyên chỗ cũ'}.`;
  return [`${start} Đoán vậy rất dễ hiểu: cầm trên tay, bạn thấy nó nặng hơn hẳn. ${
    together && won && f.gapShows ? `Nó về trước thật, nhưng chỉ một chút xíu thôi. ${cap(old)}` : `Nhưng ${old}`}`];
}

/** Describes what the visitor tuned on either object (Vietnamese). */
function vietnameseTuning(outcome: Outcome, words: ExplainWords, hasAir: boolean): string | null {
  const notes: string[] = [];
  for (const result of outcome.results) {
    const { mass, size } = result.tuning;
    if (mass === 1 && size === 1) continue;
    const objName = VIETNAMESE.name(words.objectName(result.objectId), result.objectId);
    const parts: string[] = [];
    if (mass !== 1) parts.push(`khối lượng gấp ${words.times(mass)} lần bình thường`);
    if (size !== 1) parts.push(`kích thước gấp ${words.times(size)} lần bình thường`);
    notes.push(`Bạn đã chỉnh ${objName}: ${parts.join(' và ')}.`);
  }
  if (notes.length === 0) return null;
  const lesson = hasAir
    ? ' Nếu không có không khí, đổi khối lượng chẳng làm vật rơi nhanh hay chậm đi. Có không khí thì khác: vật càng nặng mà càng nhỏ gọn thì càng dễ rẽ không khí mà rơi.'
    : ' Ở nơi không có không khí, nặng hay nhẹ, to hay nhỏ đều rơi như nhau.';
  return notes.join(' ') + lesson;
}

const PROSE: Record<Language, Prose> = { en: ENGLISH, vi: VIETNAMESE };

/** Rounds to the hundredths of a second that the interface shows. */
const shownHundredths = (seconds: number) => Math.round(seconds * 100);

/** Reads everything the sentences need from the outcome. */
function readFacts({ results, massRatio, imaginedSunkM }: Outcome, words: ExplainWords): Facts {
  const [a, b] = results;
  const { name } = PROSE[words.language];
  const equal = a.objectId === b.objectId;
  /** Name of one of the two inside a sentence. */
  const nameOf = (result: DropResult) => name(words.objectName(result.objectId), result.objectId, equal ? result.lane : undefined);
  const [heavy, light] = a.massKg >= b.massKg ? [a, b] : [b, a];
  const [fast, slow] = a.fallS <= b.fallS ? [a, b] : [b, a];
  const gap = shownHundredths(slow.fallS) - shownHundredths(fast.fallS);
  const partnerIsLighter = a.objectId === 'cannonball';
  const partnerId: ObjectId = partnerIsLighter ? 'musketBall' : 'cannonball';
  const ids = new Set([a.objectId, b.objectId]);
  return {
    a: nameOf(a),
    b: nameOf(b),
    massA: words.mass(a.massKg),
    massB: words.mass(b.massKg),
    heightA: words.metres(a.heightM),
    heightB: words.metres(b.heightM),
    timeA: words.seconds(a.fallS),
    timeB: words.seconds(b.fallS),
    heavy: nameOf(heavy),
    light: nameOf(light),
    fast: nameOf(fast),
    slow: nameOf(slow),
    gap: words.seconds(gap / 100),
    gapShows: gap > 0,
    ratio: words.times(Number(massRatio.toPrecision(2))),
    sunk: imaginedSunkM >= 0.1 ? words.shortMetres(imaginedSunkM) : null,
    grounded: shownHundredths(fast.fallS) === 0 ? nameOf(fast) : null,
    partner: name(words.objectName(partnerId), partnerId),
    partnerIsLighter,
    isFeatherCannonball: ids.has('feather') && ids.has('cannonball'),
    isHammerFeather: ids.has('hammer') && ids.has('feather'),
  };
}

/** What the guess was, seen from the weights. */
function readGuess(guess: Guess | null, [a, b]: Outcome['results']): GuessKind {
  if (guess === null) return 'none';
  if (guess === 'same') return 'together';
  const [chosen, other] = guess === a.lane ? [a, b] : [b, a];
  return chosen.massKg >= other.massKg ? 'heavy' : 'light';
}

/** Ending paragraph for vacuum chamber or Moon: never blames air for slowing anything down. */
function noAirEnding(language: Language, place: PlaceId, f: Facts): string {
  const where = place === 'moon'
    ? (language === 'vi' ? 'Trên Mặt Trăng' : 'On the Moon')
    : (language === 'vi' ? 'Trong buồng chân không' : 'In the vacuum chamber');
  if (f.isFeatherCannonball) {
    return language === 'vi'
      ? `${where}, không có không khí nên chẳng có gì cản lại. Chiếc lông vũ và viên đạn thần công cùng rơi xuống và chạm đất đúng một lúc. Vậy là bạn thấy tận mắt: mọi vật đều rơi như nhau.`
      : `${where}, there is no air, so nothing gets in the way. The feather and the cannonball fall side by side and land at the exact same moment. Here you can see it with your own eyes: everything falls alike.`;
  }
  if (place === 'moon' && f.isHammerFeather) {
    return language === 'vi'
      ? `${where}, không có không khí nên chẳng có gì cản lại. Chiếc búa và chiếc lông vũ chạm đất đúng một lúc, y như màn thả Apollo 15 năm 1971.`
      : `${where}, there is no air, so nothing gets in the way. The hammer and the feather land at the exact same moment, just like Apollo 15 in 1971.`;
  }
  return language === 'vi'
    ? `${where}, không có không khí nên chẳng có gì cản vật nào lại. Đó là lý do cả hai chạm đất đúng cùng một lúc.`
    : `${where}, there is no air, so nothing gets in the way. That is why both land at the exact same moment.`;
}

/** Ending paragraph for Mars: thin air (about 1/77 of Earth's) still slows light, wide objects slightly. */
function marsEnding(language: Language, f: Facts, together: boolean): string {
  if (language === 'vi') {
    return together
      ? 'Không khí trên Sao Hoả chỉ dày bằng khoảng 1/77 so với Trái Đất, rất mỏng. Với hai vật này, nó gần như không tạo ra khác biệt. Nếu đổi sang vật nhẹ và rộng hơn như lông vũ, bạn vẫn sẽ thấy nó bị giữ lại một chút.'
      : `Không khí trên Sao Hoả chỉ dày bằng khoảng 1/77 so với Trái Đất, rất mỏng. Nhưng lớp không khí mỏng ấy vẫn đủ giữ ${f.slow} lại một chút so với ${f.fast}.`;
  }
  return together
    ? 'Mars has very thin air, about 1/77 as dense as Earth’s. For these two objects it hardly makes any difference. With something lighter and wider like a feather, it still holds it back a little.'
    : `Mars has very thin air, about 1/77 as dense as Earth’s. Even that thin air is still enough to hold ${f.slow} back a little compared to ${f.fast}.`;
}

/** Mass ratio below which both would be shown with the same weight. */
const SAME_WEIGHT = 1.005;

/** Guess and pull for two objects of equal weight: neither is the heavier one, so only size and shape can matter. */
function sameWeightPart(language: Language, kind: GuessKind, guess: Guess | null, { first }: Outcome): string[] {
  const vi = language === 'vi';
  const pull = vi
    ? 'Hai vật nặng bằng nhau, nên bị kéo xuống mạnh như nhau. Lần này cân nặng không thể tạo ra khác biệt nào.'
    : 'Both weigh the same, so both are pulled down equally hard. This time weight cannot make any difference.';
  if (kind === 'none') return [pull];
  const right = guess === first;
  const verdict = vi
    ? (right ? 'Bạn đoán đúng rồi.' : 'Lần này kết quả khác với điều bạn đoán.')
    : (right ? 'You guessed right.' : 'This time it went another way than you guessed.');
  return [`${verdict} ${pull}`];
}

/** Plain paragraphs about what just happened, for the visitor's own drop, place, tuning and guess (null = no guess). */
export function explainOutcome(outcome: Outcome, guess: Guess | null, words: ExplainWords): readonly string[] {
  const { language } = words;
  const prose = PROSE[language];
  if (outcome.results.every((result) => shownHundredths(result.fallS) === 0)) return prose.nothingFell();

  const place = outcome.place;
  const hasTuned = outcome.results.some((result) => !isDefaultTuning(result.tuning));
  const facts = readFacts(outcome, words);
  const guessed = readGuess(guess, outcome.results);

  // Keep Earth with default tuning word for word.
  if (place === 'earth' && !hasTuned) {
    if (outcome.kind === 'sameObject') return prose.sameObject(facts, guessed);
    if (outcome.kind === 'unfair') return prose.unfair(facts, guessed);
    return prose.fair(facts, guessed, outcome.kind === 'together');
  }

  const hasAir = place === 'earth' || place === 'mars';
  const tuningLine = language === 'vi'
    ? vietnameseTuning(outcome, words, hasAir)
    : englishTuning(outcome, words, hasAir);

  if (outcome.kind === 'sameObject') {
    const base = prose.sameObject(facts, guessed);
    return tuningLine ? [...base, tuningLine] : base;
  }
  if (outcome.kind === 'unfair') {
    const base = prose.unfair(facts, guessed);
    return tuningLine ? [...base, tuningLine] : base;
  }

  const together = outcome.kind === 'together';
  const tuningPart = tuningLine ? [tuningLine] : [];
  // Two of equal weight have no heavier one to talk about; that happens only after tuning.
  const sameWeight = outcome.massRatio < SAME_WEIGHT;
  const onEarth = prose.fair(facts, guessed, together);
  // The first sentence of the Earth's text says only what fell and how long it took: it is true everywhere.
  const opening = onEarth[0]!;
  const ending = place === 'earth' ? onEarth[onEarth.length - 1]! : place === 'mars' ? marsEnding(language, facts, together) : noAirEnding(language, place, facts);
  if (sameWeight) return [opening, ...sameWeightPart(language, guessed, guess, outcome), ending, ...tuningPart];
  if (place === 'earth') return [...onEarth, ...tuningPart];
  return language === 'vi'
    ? [opening, ...vietnameseGuessAt(facts, guessed, together, place), vietnamesePullAt(facts, place), ending, ...tuningPart]
    : [opening, ...englishGuessAt(facts, guessed, together, place), englishPullAt(facts, place), ending, ...tuningPart];
}
