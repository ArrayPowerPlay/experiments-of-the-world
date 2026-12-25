/**
 * Bilingual texts owned by the home page HUD. Kept local to `src/home/hud/` so other workers can edit shared i18n
 * files without conflicts.
 */
import type { Localized } from '../../i18n';

export const HOME_TEXTS = {
  stepInside: { en: 'Step inside', vi: 'Bước vào' },
  stillBuilding: { en: 'Still being built', vi: 'Đang làm' },
  previous: { en: 'Previous experiment', vi: 'Thí nghiệm trước' },
  next: { en: 'Next experiment', vi: 'Thí nghiệm sau' },
  timelineLabel: { en: 'Timeline of experiments', vi: 'Dòng thời gian thí nghiệm' },
  stopPosition: { en: '{current} of {total}: {title}', vi: '{current} trên {total}: {title}' },
  openList: { en: 'All experiments', vi: 'Danh sách' },
  closeList: { en: 'Close list', vi: 'Đóng danh sách' },
  listTitle: { en: 'All experiments', vi: 'Tất cả thí nghiệm' },
  listIntro: {
    en: 'Pick an experiment to step inside, or browse the ones still under a cloth.',
    vi: 'Chọn một thí nghiệm để bước vào xem, hoặc xem trước những bài đang dựng.',
  },
  noWebGLIntro: {
    en: 'Your browser cannot draw the 3D table right now, so here is the full list of experiments. You can still open and read each finished lesson.',
    vi: 'Trình duyệt hiện chưa vẽ được bàn sa bàn 3D. Bạn vẫn có thể mở và đọc trọn vẹn từng bài thí nghiệm đã xong bên dưới.',
  },
  coveredBadge: { en: 'Being built', vi: 'Đang làm' },
  openBadge: { en: 'Ready', vi: 'Đã xong' },
  stopSummaryLabel: { en: 'Selected experiment', vi: 'Thí nghiệm đang chọn' },
} satisfies Record<string, Localized>;
