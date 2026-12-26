/**
 * Vietnamese interface texts. The type makes a missing or an extra key a TypeScript error.
 */
import type { MessageKey } from './index';

export const vi: Record<MessageKey, string> = {
  'site.name': 'Những thí nghiệm nổi tiếng',
  'site.pageTitle': '{page} · Những thí nghiệm nổi tiếng',
  'site.loading': 'Đang dựng sa bàn…',
  'site.loadError': 'Chưa hiện được cảnh 3D. Bạn kiểm tra mạng rồi tải lại trang nhé.',
  'site.reload': 'Tải lại trang',
  'site.noWebGL.title': 'Trình duyệt này chưa vẽ được cảnh 3D',
  'site.noWebGL.body':
    'Thí nghiệm cần WebGL 2. Bạn hãy cập nhật trình duyệt, hoặc bật “tăng tốc phần cứng” trong phần cài đặt, rồi tải lại trang.',

  'galileo.title': 'Galileo và vật rơi',

  'lab.controls': 'Bảng điều khiển thí nghiệm',
  'lab.rope.0': 'Dây trái',
  'lab.rope.1': 'Dây phải',
  'lab.dropHeight': 'Độ cao thả',
  'lab.metres': '{value} m',
  'lab.metresPerSecond': '{value} m/s',
  'lab.seconds': '{value} giây',
  'lab.minutes': '{value} phút',
  'lab.hours': '{value} giờ',
  'lab.kilograms': '{value} kg',
  'lab.grams': '{value} g',
  'lab.cut': 'Cắt dây',
  'lab.reset': 'Làm lại',
  'lab.pause': 'Tạm dừng',
  'lab.play': 'Chạy tiếp',
  'lab.speed': 'Tốc độ phát',
  'lab.speedValue': '{value}×',
  'lab.height': 'Độ cao',
  'lab.fallSpeed': 'Tốc độ',
  'lab.landing': 'Rơi trong',
  'lab.notLanded': 'chưa chạm đất',
  'lab.landedMessage': '{object} chạm đất sau {time}.',

  'object.cannonball': 'Đạn thần công',
  'object.musketBall': 'Đạn súng hoả mai',
  'object.apple': 'Quả táo',
  'object.basketball': 'Bóng rổ',
  'object.pingPongBall': 'Bóng bàn',
  'object.feather': 'Lông vũ',
  'object.hammer': 'Búa',

  'story.label': 'Câu chuyện',
  'story.steps': 'Các bước của câu chuyện',
  'story.fold': 'Gấp câu chuyện lại',
  'story.unfold': 'Mở câu chuyện',
  'story.now': 'Bước {number}: {title}',

  'lesson.guess.title': 'Bạn đoán xem',
  'lesson.guess.question': 'Cắt hai dây cùng một lúc. Vật nào chạm đất trước?',
  'lesson.guess.heavier': '{heavy} nặng gấp {times} lần {light}. Cả hai cùng treo cao {height}.',
  'lesson.guess.sameWeight': 'Cả hai cùng treo cao {height}.',
  'lesson.guess.place': '{rope} · {mass}',
  'lesson.guess.together': 'Cùng lúc',
  'lesson.guess.togetherNote': 'không vật nào thắng',
  'lesson.guess.skip': 'Bỏ qua, cho mình thả luôn',

  'lesson.do.title': 'Tự tay làm',
  'lesson.do.yourGuess': 'Bạn đoán:',
  'lesson.do.first': '{object} chạm đất trước',
  'lesson.do.cut': 'Vuốt một đường ngang qua cả hai sợi dây, như đang cầm dao. Hoặc bấm “{button}”.',
  'lesson.do.watch': 'Rồi nhìn xuống đất xem vật nào tới trước nhé.',
  'lesson.do.noScene':
    'Muốn cắt dây thì phải có cảnh 3D, mà trình duyệt này không hiện được. Bạn cứ đoán đi, trang sẽ tính lần thả đó giúp bạn.',
  'lesson.do.show': 'Cho mình xem hai sợi dây',
  'lesson.do.more': 'Bạn còn có thể',
  'lesson.do.carry': 'cầm một vật lên rồi thả ở chỗ bạn thích',
  'lesson.do.height': 'kéo thanh ngang lên xuống để đổi độ cao',
  'lesson.do.choose': 'treo vật khác: chọn trên thẻ giấy',
  'lesson.do.slow': 'chọn {speed} để xem vật rơi thật chậm',

  'lesson.explain.title': 'Chuyện gì vừa xảy ra',
  'lesson.explain.empty':
    'Chưa có gì chạm đất cả. Bạn thả hai vật xuống trước đã, rồi quay lại đây xem lần thả đó cho thấy điều gì.',
  'lesson.explain.fallTimes': 'Mỗi vật rơi mất bao lâu',
  'lesson.explain.gap': 'Chênh nhau',
  'lesson.explain.from': 'từ {height}',
  'lesson.explain.believedTitle': 'Còn trong thế giới người xưa tưởng?',
  'lesson.explain.believed':
    'Lúc {heavy} chạm đất, {light} mới xuống được {sunk}. Nó phải mất {time} mới rơi hết quãng đường. Còn lần thả thật của bạn, nó chỉ mất {real}.',
  'lesson.explain.believedStill':
    'Lúc {heavy} chạm đất, {light} gần như vẫn còn ở nguyên chỗ cũ. Nó phải mất {time} mới rơi hết quãng đường. Còn lần thả thật của bạn, nó chỉ mất {real}.',
  'lesson.explain.believedNote':
    'Các con số này là cách hiểu đơn giản của trang về niềm tin cũ: nặng gấp đôi thì nhanh gấp đôi. Aristotle chưa từng tính ra như vậy.',
  'lesson.explain.old': 'Xem theo cách người xưa nghĩ',
  'lesson.explain.feather': 'Thử với lông vũ',

  'lesson.deep.title': 'Đào sâu',
  'lesson.deep.note': 'có công thức',
  'lesson.deep.example': 'Thử thay số vào',
  'lesson.deep.simplified': 'Những chỗ mô phỏng đơn giản hơn đời thật',

  'lesson.story.title': 'Chuyện thật',

  'lesson.change.title': 'Đổi thế giới ra sao',

  'lesson.next': 'Đọc tiếp: {title}',
  'lesson.toEratosthenes': 'Sang bài Eratosthenes đo Trái Đất',
  'lesson.sources': 'Nguồn',
  'lesson.source': 'Nguồn {number}: {label}',

  'lesson.prompt.guess': 'Vật nào chạm đất trước?',
  'lesson.prompt.do': 'Giờ thì cắt dây đi nào',
  'lesson.prompt.falling': 'Nhìn xuống đất nhé…',
  'lesson.prompt.together': 'Gần như cùng lúc! Vì sao nhỉ?',
  'lesson.prompt.apart': 'Không cùng lúc! Vì sao nhỉ?',
  'lesson.prompt.landed': 'Chạm đất cả rồi. Xem vì sao',

  'world.label': 'Chọn thế giới để xem',
  'world.real': 'Thực tế',
  'world.believed': 'Người xưa tưởng',
  'world.imagined': 'tưởng tượng',
};
