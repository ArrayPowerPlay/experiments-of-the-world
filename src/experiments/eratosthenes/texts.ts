/** Short bilingual labels for the Eratosthenes lesson (scene, tools, and initial story step). */
import type { Localized } from '../../i18n';

/** `{percent}`, `{value}`, `{distance}`, `{slices}`, `{equals}` (= or ≈), `{flat}`, `{real}`, `{angle}` are filled in with `formatMessage`. */
export const ERA_TEXTS = {
  title: { en: 'Eratosthenes measures the Earth', vi: 'Eratosthenes đo Trái Đất' },
  alexandria: { en: 'Alexandria', vi: 'Alexandria' },
  syene: { en: 'Syene', vi: 'Syene' },
  shadow: { en: 'Shadow angle', vi: 'Góc bóng' },
  shadowLength: { en: '{percent}% of the stick', vi: 'dài bằng {percent}% cây cọc' },
  wellPart: { en: 'Light gets {percent}% of the way down', vi: 'Nắng xuống được {percent}% giếng' },
  wellBottom: { en: 'Light on {percent}% of the bottom', vi: 'Nắng chiếu {percent}% đáy giếng' },
  wellFull: { en: 'The whole bottom is lit', vi: 'Nắng sáng khắp đáy giếng' },
  sun: { en: 'Midday sun', vi: 'Mặt trời giữa trưa' },
  sunWinter: { en: 'towards winter', vi: 'về phía mùa đông' },
  sunMidsummer: { en: 'midsummer', vi: 'giữa mùa hè' },
  spokenShadow: { en: 'shadow in Alexandria {angle}', vi: 'bóng ở Alexandria {angle}' },
  handsGroup: { en: 'Move things in the scene', vi: 'Di chuyển đồ vật trong cảnh' },
  distance: { en: 'Distance between the cities', vi: 'Khoảng cách hai thành phố' },
  stadia: { en: '{value} stadia', vi: '{value} stadion' },
  switchRound: { en: 'Round Earth', vi: 'Trái Đất tròn' },
  flatEarth: { en: 'Flat Earth', vi: 'Trái Đất phẳng' },
  addThird: { en: 'Add a third city', vi: 'Thêm thành phố thứ ba' },
  removeThird: { en: 'Remove the third city', vi: 'Bỏ thành phố thứ ba' },
  reset: { en: 'Start over', vi: 'Làm lại' },
  promptStart: {
    en: 'Drag the sun until it shines straight down the well',
    vi: 'Kéo mặt trời tới khi nắng chiếu thẳng xuống giếng',
  },
  promptNoon: {
    en: 'The well has no shadow. Alexandria still has one!',
    vi: 'Giếng không còn bóng, mà ở Alexandria vẫn còn!',
  },
  promptResult: {
    en: '{distance} × {slices} {equals} 250,000 stadia around the Earth',
    vi: '{distance} × {slices} {equals} 250.000 stadion quanh Trái Đất',
  },
  range: {
    en: 'About 39,000 to 46,000 km. Nobody knows exactly how long a stadion was.',
    vi: 'Khoảng 39.000–46.000 km. Không ai biết chắc 1 stadion dài bao nhiêu.',
  },
  flatTwo: {
    en: 'Two shadows fit a flat Earth as well. Add a third city.',
    vi: 'Trái Đất phẳng cũng có hai bóng như thế. Thử thêm thành phố thứ ba.',
  },
  flatThree: {
    en: 'Flat Earth says {flat}°. The real shadow is {real}°, because the ground curves.',
    vi: 'Trái Đất phẳng đoán {flat}°. Bóng thật là {real}°, vì mặt đất cong.',
  },
  thirdRound: {
    en: 'It leans by {angle}° because it is 1/10 of the way round the Earth from Syene.',
    vi: 'Nó nghiêng {angle}° vì cách Syene 1/10 vòng Trái Đất.',
  },
  scale: {
    en: 'Angles are true. Sizes are not: the Earth is drawn far too small.',
    vi: 'Góc là đúng thật. Kích thước thì không: Trái Đất được vẽ nhỏ hơn thật rất nhiều.',
  },
  gap: { en: '{value} stadia left out', vi: 'Lược bớt {value} stadion' },
} as const satisfies Record<string, Localized>;
