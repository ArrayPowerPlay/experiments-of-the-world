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
  'galileo.hint': 'Vuốt ngang dây để cắt, hoặc cầm một vật lên rồi thả tay.',

  'lab.controls': 'Bảng điều khiển thí nghiệm',
  'lab.rope.0': 'Dây trái',
  'lab.rope.1': 'Dây phải',
  'lab.dropHeight': 'Độ cao thả',
  'lab.metres': '{value} m',
  'lab.metresPerSecond': '{value} m/s',
  'lab.seconds': '{value} giây',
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
};
