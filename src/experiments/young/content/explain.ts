/**
 * Builds the always-visible, everyday explanation for the current bench setup.
 * Zero formulas appear here; every number matches the visitor's live settings.
 */
import type { Language } from '../../../i18n';
import type { YoungState } from '../types';
import {
  colourNameFor,
  computeFirstMinMm,
  computeFringeSpacingMm,
  formatMm,
  formatNm,
  formatUm,
} from './format';
import type { Explanation, Guess, SetupKind } from './types';

/** Classifies the current bench state into one of the four visible outcomes. */
export function setupKindFor(state: YoungState): SetupKind {
  if (!state.leftOpen && !state.rightOpen) return 'dark';
  if (state.imagined) return 'stripes';
  if (state.leftOpen && state.rightOpen) return 'fringes';
  return 'single';
}

/** Short feedback on the visitor's guess, written warmly without judgement. */
function guessFeedback(guess: Guess | null, language: Language): string | null {
  if (!guess) return null;
  if (guess === 'fringes') {
    return language === 'vi'
      ? 'Bạn đoán đúng rồi! Hai chùm sóng ánh sáng đan xen tạo thành các vạch sáng tối xen kẽ.'
      : 'You called it! The two overlapping light waves weave together into alternating bright and dark stripes.';
  }
  if (guess === 'two') {
    return language === 'vi'
      ? 'Đoán hai vạch sáng là rất tự nhiên: với viên bi hay hạt sơn thì đúng là như vậy. Nhưng ánh sáng là sóng, nên khi hai gợn sóng từ hai khe gặp nhau, chúng không chỉ cộng lại thành hai vạch.'
      : 'Guessing two bright stripes makes total sense — marbles or paint spray really would leave two stripes. Because light travels as a wave, the ripples spreading from both slits overlap instead of staying separate.';
  }
  return language === 'vi'
    ? 'Đoán một vệt mờ cũng rất dễ hiểu: khi chỉ mở một khe bạn sẽ thấy đúng một vệt mờ rộng. Điều bất ngờ là khi mở thêm khe thứ hai, các vạch tối rõ rệt lại xuất hiện cắt ngang vệt sáng đó.'
    : 'Guessing one wide blur is very understandable — cover either slit and you really do see a single wide soft patch. The surprise is that opening the second slit carves crisp dark stripes right through that patch.';
}

/** Produces the always-visible explanation and two direct Q&As for the visitor's current state. */
export function buildExplanation(state: YoungState, guess: Guess | null, language: Language): Explanation {
  const kind = setupKindFor(state);
  const colour = colourNameFor(state.wavelengthNm, language);
  const nm = formatNm(state.wavelengthNm);
  const um = formatUm(state.slitSeparationUm);
  const spacing = computeFringeSpacingMm(state.wavelengthNm, state.slitSeparationUm);
  const firstMin = computeFirstMinMm(state.wavelengthNm);
  const spacingStr = formatMm(spacing, language);
  const firstMinStr = formatMm(firstMin, language);
  const openCount = Number(state.leftOpen) + Number(state.rightOpen);
  const openSlitName = state.leftOpen
    ? language === 'vi' ? 'trái' : 'left'
    : language === 'vi' ? 'phải' : 'right';

  const paragraphs: string[] = [];
  const feedback = guessFeedback(guess, language);
  if (feedback) paragraphs.push(feedback);

  if (kind === 'dark') {
    paragraphs.push(
      language === 'vi'
        ? `Cả hai nắp chắn đều đang đóng, nên ánh sáng ${colour} (${nm}) không đi qua được tấm kim loại và màn chắn tối đen. Hãy kéo mở một hoặc cả hai khe để xem sự khác biệt.`
        : `Both shutters are covered, so the ${colour} light (${nm}) cannot reach the screen and it stays dark. Slide open one or both slits to compare what appears.`,
    );
  } else if (kind === 'stripes') {
    paragraphs.push(
      language === 'vi'
        ? `Bạn đang ở thế giới tưởng tượng, nơi ánh sáng ${colour} (${nm}) được vẽ như những hạt nhỏ bay thẳng. Với ${openCount} khe mở cách nhau ${um}, bạn chỉ thấy đúng ${openCount === 2 ? 'hai vạch sáng ngay sau hai khe' : `một vạch sáng ngay sau khe ${openSlitName}`}.`
        : `You are looking at the imagined particle view, where ${colour} light (${nm}) flies in straight lines like tiny grains. With ${openCount} ${openCount === 1 ? 'slit' : 'slits'} open (${um} apart), you simply get ${openCount === 2 ? 'two straight stripes directly behind the slits' : `one straight stripe directly behind the ${openSlitName} slit`}.`,
    );
    paragraphs.push(
      language === 'vi'
        ? 'Hãy chuyển lại sang Thực tế (sóng) để xem điều gì thật sự xảy ra khi ánh sáng đi qua hai khe nhỏ.'
        : 'Switch back to Reality (waves) to see what real light actually does when it passes through two narrow slits.',
    );
  } else if (kind === 'single') {
    paragraphs.push(
      language === 'vi'
        ? `Hiện chỉ mở khe ${openSlitName} với ánh sáng ${colour} (${nm}). Khi chỉ có một chùm sóng đi qua khe hẹp, nó loe rộng ra rồi mờ dần sang hai bên — các vạch sọc nhỏ biến mất hoàn toàn. Mép tối mờ đầu tiên nằm cách tâm màn khoảng ${firstMinStr}.`
        : `Right now only the ${openSlitName} slit is open with ${colour} light (${nm}). A single narrow slit spreads the light into one wide, soft patch that fades out to the sides — the crisp stripes are gone. Its first dim edge sits about ${firstMinStr} from the centre of the screen.`,
    );
    paragraphs.push(
      language === 'vi'
        ? 'Mở thêm khe còn lại để xem hai chùm sóng gặp nhau tạo lại những vạch sáng tối như thế nào.'
        : 'Open the other slit to watch two sets of ripples overlap and bring the bright and dark stripes right back.',
    );
  } else {
    paragraphs.push(
      language === 'vi'
        ? `Cả hai khe (cách nhau ${um}) đều đang mở cho ánh sáng ${colour} (${nm}) đi qua. Từ mỗi khe loe ra một loạt gợn sóng đồng nhịp; khi chồng lên nhau, chúng vẽ lên màn các vạch sáng và tối xen kẽ, mỗi vạch sáng cách nhau ${spacingStr}.`
        : `Both slits (${um} apart) are open to ${colour} light (${nm}). Each slit sends out its own spreading ripples in step with the other; as those ripples overlap, they paint alternating bright and dark stripes on the screen, spaced ${spacingStr} apart.`,
    );
    paragraphs.push(
      language === 'vi'
        ? 'Hãy thử kéo hai khe lại gần nhau hơn hoặc đổi sang màu đỏ: các vạch sáng sẽ giãn rộng ra. Ngược lại, tách hai khe xa hơn hoặc đổi sang màu tím sẽ làm các vạch xích lại gần nhau.'
        : 'Try bringing the slits closer together or switching toward red light: the stripes spread wider. Push the slits farther apart or shift toward violet and the stripes pack tighter.',
    );
  }

  const questions =
    language === 'vi'
      ? [
          {
            question: 'Tại sao thêm ánh sáng lại tạo ra bóng tối?',
            answer:
              'Hãy tưởng tượng mặt nước có hai chỗ gợn sóng. Chỗ nào đỉnh sóng gặp đỉnh sóng thì nước dâng cao gấp đôi — đó là vạch sáng. Chỗ nào đỉnh sóng này vừa khít rơi vào đáy sóng kia thì hai bên tự triệt tiêu nhau, mặt nước đứng yên — đó chính là vạch tối. Ánh sáng không bị mất đi; nó chỉ dồn hết sang các vạch sáng.',
          },
          {
            question: 'Che một khe thì tại sao vạch sọc biến mất?',
            answer:
              'Khi chỉ còn một khe mở, không có chùm sóng thứ hai nào đến đúng nhịp để triệt tiêu nhau nữa. Một chùm sóng vẫn loe ra hơi rộng (nhiễu xạ), nên màn hiện một vệt sáng êm thay vì các vạch sáng tối sắc nét.',
          },
        ]
      : [
          {
            question: 'How can light plus light make darkness?',
            answer:
              'Picture two sets of ripples meeting on a pond. Where a crest meets a crest, the water rises twice as high — a bright stripe. Where a crest meets a trough, the two cancel each other flat — a dark stripe. No light energy is destroyed; it simply moves out of the dark stripes and piles up in the bright ones.',
          },
          {
            question: 'Why do the stripes disappear when I cover one slit?',
            answer:
              'With only one slit open there is no second set of ripples to arrive out of step and cancel the first. The single wave simply fans out softly across the screen instead of carving alternating bright and dark bands.',
          },
        ];

  return { paragraphs, questions };
}
