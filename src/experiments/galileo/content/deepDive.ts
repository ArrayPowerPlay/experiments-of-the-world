/**
 * "Dig deeper": the four formulas behind the fall, one worked example, and where the simulation is simpler than nature.
 * The interface draws the formulas by id:
 *   force       F = m g   and   a = F / m = g
 *   withoutAir  t = sqrt(2h / g)
 *   terminal    v_t = sqrt(2 m g / (ρ C_d A))
 *   time        t = (v_t / g) · arcosh(exp(g h / v_t²))
 * In `symbol`, what follows "_" is meant as a subscript.
 */
import type { DeepDive } from './types';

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
