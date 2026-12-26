/**
 * Plain-language explanation of the visitor's noon measurement, with their own distance.
 * Contains no formulas; numbers are computed from readingsOf({ sunAngleDeg: 0, distanceStadia }).
 */
import type { Language } from '../../../i18n';
import { EARTH_STADIA, THIRD_STADIA } from '../layout';
import { readingsOf } from '../state/readings';
import { ERA_TEXTS } from '../texts';
import { formatAngle, formatSlicesInProse, formatWhole } from './format';
import type { Explanation, Guess } from './types';

/** Opening sentence matched to the visitor's guess, without ever blaming them. */
function openingLine(distance: string, guess: Guess | null, language: Language): string {
  if (language === 'vi') {
    const first =
      guess === 'whole'
        ? `Bạn đoán phải đi cả vòng. Nghĩ vậy rất tự nhiên: muốn biết một vật dài bao nhiêu thì đo hết nó. Vậy mà bạn vừa tính ra cả vòng chỉ với một đoạn ${distance} stadion.`
        : guess === 'half'
          ? `Bạn đoán phải đi một nửa. Ý đó hay: biết đoạn mình đo là mấy phần của vòng thì chỉ cần nhân lên. Nhưng đoạn ấy có thể ngắn hơn một nửa rất nhiều: của bạn chỉ là ${distance} stadion.`
          : guess === 'piece'
            ? `Bạn đoán một đoạn ngắn là đủ, và đúng vậy. Đoạn của bạn dài ${distance} stadion.`
            : `Bạn vừa đo cả Trái Đất chỉ với một đoạn ${distance} stadion.`;
    return `${first} (Stadion là đơn vị đo chiều dài của người Hy Lạp xưa, thường được cho là khoảng 157 tới 185 mét.)`;
  }

  const first =
    guess === 'whole'
      ? `You guessed the whole way round. Most people would: to know how long something is, you measure all of it. But you have just done it with a piece of ${distance} stadia.`
      : guess === 'half'
        ? `You guessed half of it. A good thought: if you know what part you measured, you can multiply. But the part can be far smaller than half: yours was ${distance} stadia.`
        : guess === 'piece'
          ? `You guessed that a short piece is enough, and it is. Yours was ${distance} stadia.`
          : `You have just measured the whole Earth with a piece of ${distance} stadia.`;
  return `${first} (A stadion was a Greek measure of length, most often taken as about 157 to 185 metres.)`;
}

/** Explains the noon measurement for `distanceStadia` and `guess` (null = skipped), in `language`. */
export function explainMeasurement(distanceStadia: number, guess: Guess | null, language: Language): Explanation {
  const readings = readingsOf({ sunAngleDeg: 0, distanceStadia });
  const distance = formatWhole(distanceStadia, language);
  const angle = formatAngle(readings.alexandriaDeg, language);
  const earth = formatWhole(EARTH_STADIA, language);
  const thirdDistance = formatWhole(THIRD_STADIA, language);
  const flat = formatAngle(readings.flatThirdDeg, language);
  const real = formatAngle(readings.thirdDeg, language);
  const { slices, rounded } = formatSlicesInProse(readings.slices, language);

  if (language === 'vi') {
    const about = rounded ? 'khoảng ' : '';
    return {
      paragraphs: [
        openingLine(distance, guess, language),
        `Mặt trời ở xa tới mức các tia nắng tới hai thành phố đi song song, cùng một hướng. Giữa trưa, nắng rọi thẳng xuống giếng ở Syene. Cũng nắng đó, tới Alexandria lại chiếu xiên ${angle} so với cây cọc. Nắng không hề đổi hướng, mặt đất mới đổi hướng. Cây cọc nào cũng đứng thẳng trên chỗ đất của nó, mà trên một quả cầu thì mỗi nơi có một hướng “thẳng lên” riêng.`,
        `Vậy cái bóng cho biết từ thành phố này sang thành phố kia, mặt đất đã nghiêng đi bao nhiêu: ${angle}. Trọn một vòng là 360 độ, chứa được ${slices} lần góc ${angle}. Giống như chiếc bánh tròn: biết một miếng rộng chừng nào và cả bánh có mấy miếng thì biết cả vành bánh. ${distance} stadion nhân ${slices} ra ${about}${earth} stadion.`,
      ],
      question: 'Nhưng nhỡ Trái Đất phẳng, còn mặt trời thì ở gần thì sao?',
      answer: `Chỉ hai cái bóng thì chưa đủ để biết. Trái Đất phẳng với một mặt trời ở thấp cũng cho đúng hai cái bóng đó. Thành phố thứ ba sẽ phân xử: ở cách Syene ${thirdDistance} stadion, Trái Đất phẳng đoán ${flat}, còn bóng thật là ${real}. Bạn xem thử bằng nút “${ERA_TEXTS.flatEarth.vi}” và “${ERA_TEXTS.addThird.vi}”. Trên Trái Đất tròn, cây cọc nào cũng đứng thẳng trên chỗ đất của nó và chĩa ra từ tâm Trái Đất, như những chiếc tăm cắm trên quả cam — nên khối đất thứ ba mới nghiêng hẳn sang trái như vậy. Thành phố thứ ba là do chúng tôi thêm vào; Eratosthenes thì đã coi Trái Đất là tròn sẵn rồi.`,
    };
  }

  const about = rounded ? 'about ' : '';
  return {
    paragraphs: [
      openingLine(distance, guess, language),
      `The sun is so far away that its rays reach both cities side by side, in the same direction. At noon they shine straight down the well in Syene. In Alexandria the same rays meet the stick at a slant of ${angle}. The rays have not turned; the ground has. A stick stands straight up from its own piece of ground, and on a ball every place has its own “up”.`,
      `So the shadow tells how far the ground has turned between the cities: ${angle}. A full turn is 360 degrees, and ${angle} fits into it ${slices} times. It is like a cake: if you know one slice and how many slices there are, you know the whole edge. ${distance} stadia times ${slices} gives ${about}${earth} stadia.`,
    ],
    question: 'But couldn’t the Earth be flat, with a sun close by?',
    answer: `Two shadows alone cannot tell. A flat Earth under a low sun gives the same two shadows. A third city settles it: ${thirdDistance} stadia from Syene the flat Earth says ${flat}, but the real shadow is ${real}. You can see it with the buttons “${ERA_TEXTS.flatEarth.en}” and “${ERA_TEXTS.addThird.en}”. On a round Earth, every stick stands upright at its own place and points away from the centre, like toothpicks stuck into an orange, which is why the third block leans so far to the left. The third city is our addition; Eratosthenes already took the Earth to be round.`,
  };
}
