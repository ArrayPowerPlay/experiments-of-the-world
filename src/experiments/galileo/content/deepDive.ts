/**
 * "Dig deeper": the four formulas behind the fall, one worked example, and where the simulation is simpler than nature.
 * The interface draws the formulas by id:
 *   force       F = m g   and   a = F / m = g
 *   withoutAir  t = sqrt(2h / g)
 *   terminal    v_t = sqrt(2 m g / (ρ C_d A))
 *   time        t = (v_t / g) · arcosh(exp(g h / v_t²))
 * In `symbol`, what follows "_" is meant as a subscript.
 */
import type { DeepDive, Paragraph } from './types';
import { fallSpeed, objectOf, terminalSpeed } from '../physics';
import type { Outcome } from '../lesson/outcome';
import type { ObjectId, PlaceId, World } from '../types';
import { PLACE_NAMES } from '../lesson/texts';

/** A number with a fixed count of digits, in the way of the language. */
const fmt = (value: number, digits: number, lang: 'en' | 'vi') =>
  value.toLocaleString(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** A mass in grams below 1 kg, otherwise in kilograms. */
const fmtMass = (kg: number, lang: 'en' | 'vi') =>
  kg < 1
    ? `${(kg * 1000).toLocaleString(lang, { maximumFractionDigits: 1 })} g`
    : `${kg.toLocaleString(lang, { maximumFractionDigits: 2 })} kg`;

/** Builds a DeepDive tuned to the visitor's current place and (if available) last finished drop. */
export function deepDiveFor(
  world: World,
  outcome: Outcome | null,
  objectName: (id: ObjectId, lang: 'en' | 'vi') => string,
): DeepDive {
  const place: PlaceId = world.id;
  const isOwnDrop = outcome !== null && (place !== 'earth' || outcome.results.some(({ objectId, tuning }) => objectId === 'hammer' || tuning.mass !== 1 || tuning.size !== 1));
  // The approved text of the Earth stays as it is for objects as they are in reality.
  if (place === 'earth' && !isOwnDrop) return DEEP_DIVE;

  const hasAir = world.airDensity > 0;
  const gEn = fmt(world.gravity, 2, 'en');
  const gVi = fmt(world.gravity, 2, 'vi');
  const rhoEn = world.airDensity.toLocaleString('en', { maximumFractionDigits: 3 });
  const rhoVi = world.airDensity.toLocaleString('vi', { maximumFractionDigits: 3 });
  const placeEn = PLACE_NAMES[place].en;
  const placeVi = PLACE_NAMES[place].vi;

  const formulas = DEEP_DIVE.formulas.map((formula) => ({
    ...formula,
    symbols: formula.symbols.map((sym) => {
      if (sym.symbol === 'g') {
        return {
          ...sym,
          meaning: {
            en: `acceleration of free fall (${placeEn}), ${gEn} m/s²`,
            vi: `gia tốc rơi tự do (${placeVi}), ${gVi} m/s²`,
          },
        };
      }
      if (sym.symbol === 'ρ') {
        return {
          ...sym,
          meaning: {
            en: hasAir
              ? `density of the air (${placeEn}), ${rhoEn} kg/m³`
              : `density of the air (${placeEn}): 0 kg/m³ (no air)`,
            vi: hasAir
              ? `khối lượng riêng của không khí (${placeVi}), ${rhoVi} kg/m³`
              : `khối lượng riêng của không khí (${placeVi}): 0 kg/m³ (không có không khí)`,
          },
        };
      }
      return sym;
    }),
  }));

  const example: readonly Paragraph[] = outcome ? buildExample(world, outcome, objectName) : DEEP_DIVE.example;
  const simplifications: readonly Paragraph[] = buildSimplifications(place, outcome);

  return { formulas, example, simplifications };
}

/** The visitor's own drop put into the formulas. */
function buildExample(
  world: World,
  outcome: Outcome,
  objectName: (id: ObjectId, lang: 'en' | 'vi') => string,
): Paragraph[] {
  const [a, b] = outcome.results;
  const placeEn = PLACE_NAMES[world.id].en;
  const placeVi = PLACE_NAMES[world.id].vi;
  const gEn = fmt(world.gravity, 2, 'en');
  const gVi = fmt(world.gravity, 2, 'vi');
  const objA = objectOf({ objectId: a.objectId, tuning: a.tuning });
  const objB = objectOf({ objectId: b.objectId, tuning: b.tuning });
  const nameAEn = objectName(a.objectId, 'en').toLowerCase();
  const nameAVi = objectName(a.objectId, 'vi').toLowerCase();
  const nameBEn = objectName(b.objectId, 'en').toLowerCase();
  const nameBVi = objectName(b.objectId, 'vi').toLowerCase();
  const hAEn = fmt(a.heightM, 1, 'en');
  const hAVi = fmt(a.heightM, 1, 'vi');
  const tAEn = fmt(a.fallS, 2, 'en');
  const tAVi = fmt(a.fallS, 2, 'vi');
  const tBEn = fmt(b.fallS, 2, 'en');
  const tBVi = fmt(b.fallS, 2, 'vi');
  const vA = fallSpeed(objA, world, a.fallS);
  const vB = fallSpeed(objB, world, b.fallS);
  const vAEn = fmt(vA, 1, 'en');
  const vAVi = fmt(vA, 1, 'vi');
  const vBEn = fmt(vB, 1, 'en');
  const vBVi = fmt(vB, 1, 'vi');

  if (world.airDensity === 0) {
    const noAirParagraph: Paragraph = {
      text: {
        en: `Your drop ${world.id === 'moon' ? 'on' : 'in'} ${placeEn} (no air, g = ${gEn} m/s²): from ${hAEn} m, t = √(2 × ${hAEn} / ${gEn}) = ${tAEn} s for the ${nameAEn} (${fmtMass(a.massKg, 'en')}).`,
        vi: `Lần thả của bạn ${world.id === 'moon' ? 'trên' : 'trong'} ${placeVi} (không có không khí, g = ${gVi} m/s²): từ ${hAVi} m, t = √(2 × ${hAVi} / ${gVi}) = ${tAVi} giây cho ${nameAVi} (${fmtMass(a.massKg, 'vi')}).`,
      },
    };
    const bothParagraph: Paragraph = {
      text: {
        en: `The ${nameBEn} (${fmtMass(b.massKg, 'en')}) needed ${tBEn} s. Both hit the ground at ${vAEn} m/s and ${vBEn} m/s.`,
        vi: `${nameBVi.charAt(0).toUpperCase() + nameBVi.slice(1)} (${fmtMass(b.massKg, 'vi')}) mất ${tBVi} giây. Cả hai chạm đất ở tốc độ ${vAVi} m/s và ${vBVi} m/s.`,
      },
    };
    return [noAirParagraph, bothParagraph];
  }

  const vtA = terminalSpeed(objA, world);
  const vtB = terminalSpeed(objB, world);
  const vtAEn = fmt(vtA, 1, 'en');
  const vtAVi = fmt(vtA, 1, 'vi');
  const vtBEn = fmt(vtB, 1, 'en');
  const vtBVi = fmt(vtB, 1, 'vi');
  return [
    {
      text: {
        en: `Your drop on ${placeEn} (g = ${gEn} m/s², air density ${world.airDensity.toLocaleString('en', { maximumFractionDigits: 3 })} kg/m³): the ${nameAEn} (${fmtMass(a.massKg, 'en')}) has a top speed of ${vtAEn} m/s and fell from ${hAEn} m in ${tAEn} s.`,
        vi: `Lần thả của bạn trên ${placeVi} (g = ${gVi} m/s², khối lượng riêng của không khí ${world.airDensity.toLocaleString('vi', { maximumFractionDigits: 3 })} kg/m³): ${nameAVi} (${fmtMass(a.massKg, 'vi')}) có tốc độ cao nhất ${vtAVi} m/s và rơi từ ${hAVi} m mất ${tAVi} giây.`,
      },
    },
    {
      text: {
        en: `The ${nameBEn} (${fmtMass(b.massKg, 'en')}) has a top speed of ${vtBEn} m/s and fell in ${tBEn} s. Their landing speeds were ${vAEn} m/s and ${vBEn} m/s.`,
        vi: `${nameBVi.charAt(0).toUpperCase() + nameBVi.slice(1)} (${fmtMass(b.massKg, 'vi')}) có tốc độ cao nhất ${vtBVi} m/s và rơi mất ${tBVi} giây. Tốc độ lúc chạm đất lần lượt là ${vAVi} m/s và ${vBVi} m/s.`,
      },
    },
  ];
}

/** The approved simplifications of the Earth, with what is different at another place put in the place of the air's. */
function buildSimplifications(place: PlaceId, outcome: Outcome | null): Paragraph[] {
  const [size, lift, drag, wind, imagined] = DEEP_DIVE.simplifications as readonly [Paragraph, Paragraph, Paragraph, Paragraph, Paragraph];
  const byPlace: Record<PlaceId, readonly Paragraph[]> = {
    earth: [size, lift, drag, wind, imagined],
    mars: [size, { text: {
      en: 'The air of Mars is very thin, about 1/77 of ours, and changes with the season. We use 0.016 kg/m³ all year round.',
      vi: 'Không khí Sao Hoả rất mỏng, chỉ khoảng 1/77 của Trái Đất, và thay đổi theo mùa. Mô phỏng dùng 0,016 kg/m³ quanh năm.',
    } }, drag],
    moon: [size, { text: {
      en: 'Even the Moon has a trace of gas around it, but far too little to slow a falling feather. We count it as nothing.',
      vi: 'Quanh Mặt Trăng vẫn có một chút khí, nhưng quá ít để làm chậm một chiếc lông vũ đang rơi. Mô phỏng coi như không có.',
    } }],
    vacuum: [size, { text: {
      en: 'A real vacuum chamber keeps a trace of air, but far too little to slow a falling feather. We count it as nothing.',
      vi: 'Buồng chân không thật vẫn còn sót một chút không khí, nhưng quá ít để làm chậm một chiếc lông vũ đang rơi. Mô phỏng coi như không có.',
    } }],
  };
  const hammer: Paragraph = { text: {
    en: 'The hammer weighs 1.32 kg like the one of Apollo 15. How much air it catches while tumbling, and how it bounces, are our estimates.',
    vi: 'Chiếc búa nặng 1,32 kg như chiếc búa của Apollo 15. Lúc lộn vòng nó cản gió bao nhiêu và nảy ra sao là số chúng tôi ước lượng.',
  } };
  return outcome?.results.some((result) => result.objectId === 'hammer') ? [...byPlace[place], hammer] : [...byPlace[place]];
}

export const DEEP_DIVE: DeepDive = {
  formulas: [
    {
      id: 'force',
      title: { en: 'Why weight cancels out', vi: 'Vì sao sức nặng tự triệt tiêu' },
      text: {
        en: 'The pull of the Earth grows with the mass. But a push or pull changes the motion less, the more mass it has to move. So the mass stands once above and once below the fraction line, and it drops out. What remains is g, the same for everything.',
        vi: 'Khối lượng càng lớn thì Trái Đất kéo càng mạnh. Nhưng khối lượng càng lớn thì cùng một lực lại càng khó làm vật đổi chuyển động. Vậy là khối lượng vừa nằm trên, vừa nằm dưới dấu gạch của phân số, nên bị rút gọn mất. Chỉ còn lại g, giống nhau cho mọi vật.',
      },
      symbols: [
        { symbol: 'F', meaning: { en: 'pull of the Earth, in newtons (N)', vi: 'lực kéo của Trái Đất, đo bằng niutơn (N)' } },
        { symbol: 'm', meaning: { en: 'mass, in kilograms', vi: 'khối lượng, đo bằng kilôgam' } },
        { symbol: 'a', meaning: { en: 'acceleration: how much faster it gets in each second', vi: 'gia tốc: mỗi giây vật rơi nhanh thêm bao nhiêu' } },
        { symbol: 'g', meaning: { en: 'acceleration of free fall on Earth, 9.81 m/s²', vi: 'gia tốc rơi tự do trên Trái Đất, 9,81 m/s²' } },
      ],
    },
    {
      id: 'withoutAir',
      title: { en: 'Fall time without air', vi: 'Thời gian rơi khi không có không khí' },
      text: {
        en: 'Only the height and g appear here. There is no letter for the mass, so a feather and a cannonball get the same time.',
        vi: 'Ở đây chỉ có độ cao và g. Không có chữ nào chỉ khối lượng, nên lông vũ và đạn thần công rơi mất thời gian như nhau.',
      },
      symbols: [
        { symbol: 't', meaning: { en: 'fall time, in seconds', vi: 'thời gian rơi, đo bằng giây' } },
        { symbol: 'h', meaning: { en: 'height, in metres', vi: 'độ cao, đo bằng mét' } },
        { symbol: 'g', meaning: { en: 'acceleration of free fall, 9.81 m/s²', vi: 'gia tốc rơi tự do, 9,81 m/s²' } },
      ],
    },
    {
      id: 'terminal',
      title: { en: 'The top speed in air', vi: 'Tốc độ cao nhất khi rơi trong không khí' },
      text: {
        en: 'The faster something falls, the harder the air pushes back. At some speed this push is as strong as the pull of the Earth, and the object gets no faster. That is its top speed, also called terminal velocity. Here the mass does count: much mass behind a small surface gives a high top speed.',
        vi: 'Vật rơi càng nhanh thì không khí cản càng mạnh. Đến một tốc độ nào đó, sức cản mạnh đúng bằng lực kéo của Trái Đất, và vật không nhanh thêm được nữa. Đó là tốc độ cao nhất của nó, còn gọi là vận tốc giới hạn. Ở đây khối lượng lại có vai trò: vật nặng mà diện tích cản gió nhỏ thì tốc độ này rất cao.',
      },
      symbols: [
        { symbol: 'v_t', meaning: { en: 'top speed, in metres per second', vi: 'tốc độ cao nhất, đo bằng mét trên giây' } },
        { symbol: 'm', meaning: { en: 'mass, in kilograms', vi: 'khối lượng, đo bằng kilôgam' } },
        { symbol: 'g', meaning: { en: 'acceleration of free fall, 9.81 m/s²', vi: 'gia tốc rơi tự do, 9,81 m/s²' } },
        { symbol: 'ρ', meaning: { en: 'density of the air, 1.225 kg/m³', vi: 'khối lượng riêng của không khí, 1,225 kg/m³' } },
        { symbol: 'C_d', meaning: { en: 'drag coefficient: how badly the shape slips through the air', vi: 'hệ số cản: hình dạng của vật khó lướt qua không khí tới mức nào' } },
        { symbol: 'A', meaning: { en: 'area that meets the air, in square metres', vi: 'diện tích hứng gió, đo bằng mét vuông' } },
      ],
    },
    {
      id: 'time',
      title: { en: 'Fall time in air', vi: 'Thời gian rơi trong không khí' },
      text: {
        en: 'The simulation uses this exact formula. If the top speed is very high, it gives almost the same time as without air. If the top speed is low, it comes close to height divided by top speed. (arcosh is the inverse of the hyperbolic cosine; exp is the exponential function.)',
        vi: 'Mô phỏng dùng đúng công thức này. Nếu tốc độ cao nhất rất lớn, kết quả gần như giống lúc không có không khí. Nếu tốc độ cao nhất nhỏ, kết quả gần bằng độ cao chia cho tốc độ ấy. (arcosh là hàm ngược của cosin hyperbol, exp là hàm mũ.)',
      },
      symbols: [
        { symbol: 't', meaning: { en: 'fall time, in seconds', vi: 'thời gian rơi, đo bằng giây' } },
        { symbol: 'v_t', meaning: { en: 'top speed from the formula above', vi: 'tốc độ cao nhất, tính từ công thức ở trên' } },
        { symbol: 'g', meaning: { en: 'acceleration of free fall, 9.81 m/s²', vi: 'gia tốc rơi tự do, 9,81 m/s²' } },
        { symbol: 'h', meaning: { en: 'height, in metres', vi: 'độ cao, đo bằng mét' } },
      ],
    },
  ],
  example: [
    {
      text: {
        en: 'Height 40 m, no air: t = √(2 × 40 / 9.81) = 2.86 s, for every object.',
        vi: 'Độ cao 40 m, không có không khí: t = √(2 × 40 / 9,81) = 2,86 giây, cho mọi vật.',
      },
    },
    {
      text: {
        en: 'Now with air. The top speeds are 122.7 m/s for the cannonball, 67.1 m/s for the musket ball and only 1.6 m/s for the feather.',
        vi: 'Giờ thêm không khí. Tốc độ cao nhất của đạn thần công là 122,7 m/s, của đạn súng hoả mai là 67,1 m/s, còn của lông vũ chỉ là 1,6 m/s.',
      },
    },
    {
      text: {
        en: 'So from 40 m the cannonball needs 2.87 s, the musket ball 2.90 s and the feather 25.90 s.',
        vi: 'Vì vậy, từ 40 m, đạn thần công rơi mất 2,87 giây, đạn súng hoả mai mất 2,90 giây, còn lông vũ mất 25,90 giây.',
      },
    },
    {
      text: {
        en: 'The cannonball hits the ground at 27.7 m/s, still far below its top speed. The air has hardly slowed it. The feather reaches its top speed almost at once and then floats down steadily.',
        vi: 'Đạn thần công chạm đất ở tốc độ 27,7 m/s, còn kém xa tốc độ cao nhất của nó, nên không khí gần như chưa làm nó chậm lại. Lông vũ thì gần như ngay lập tức đạt tốc độ cao nhất, rồi cứ thế từ từ rơi xuống đều đều.',
      },
    },
  ],
  simplifications: [
    {
      text: {
        en: 'The objects are drawn larger than they are, so that you can see them. The calculation uses their real size.',
        vi: 'Các vật được vẽ to hơn thật để bạn dễ nhìn. Phép tính vẫn dùng kích thước thật.',
      },
    },
    {
      text: {
        en: 'Air also lifts things a little, the way water lifts a cork. We leave this out. It matters most for the ping-pong ball.',
        vi: 'Không khí còn nâng vật lên một chút, giống như nước nâng cái nút bấc. Mô phỏng bỏ qua điều này. Bóng bàn là vật bị ảnh hưởng nhiều nhất.',
      },
    },
    {
      text: {
        en: 'Each object keeps one drag coefficient at every speed; in nature it changes a little. For the feather, area and drag are our estimates, and a real feather would tumble and drift.',
        vi: 'Mỗi vật chỉ có một hệ số cản cho mọi tốc độ, còn ngoài đời hệ số này thay đổi đôi chút. Diện tích và hệ số cản của lông vũ là số ước lượng của chúng tôi, và lông vũ thật còn chao lượn, trôi dạt.',
      },
    },
    {
      text: {
        en: 'The wind you see moves the grass and the trees, but it does not push the falling objects.',
        vi: 'Gió trong cảnh làm cỏ cây lay động, nhưng không đẩy các vật đang rơi.',
      },
    },
    {
      text: {
        en: 'The world of “What people believed” is imagined. Aristotle never gave numbers like ours. We simply let the speed be steady and grow exactly with the weight. In that world, when the cannonball lands from 40 m, the musket ball has sunk only 0.47 m.',
        vi: 'Thế giới “Người xưa tưởng” là tưởng tượng. Aristotle chưa bao giờ đưa ra những con số như ở đây. Chúng tôi chỉ đơn giản cho vật rơi đều, và nặng hơn bao nhiêu thì nhanh hơn bấy nhiêu. Trong thế giới đó, khi đạn thần công rơi từ 40 m chạm đất thì đạn súng hoả mai mới xuống được 0,47 m.',
      },
    },
  ],
};
