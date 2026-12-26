/**
 * The one sentence that says what to do or what has just happened, paired with its sentence kind
 * so the folded story strip can animate only when the sentence changes, not when numbers tick during a drag.
 */
import { formatMessage, useI18n } from '../../../i18n';
import { useEraFormat } from '../hud/useEraFormat';
import { useShown } from '../hud/useShown';
import { EARTH_STADIA, THIRD_STADIA } from '../layout';
import { NOON_DEG, useEra } from '../state/labStore';
import type { EraState } from '../state/types';
import { ERA_TEXTS } from '../texts';

/** Distinct sentence types shown in the story prompt. */
export type PromptKind = 'start' | 'noon' | 'result' | 'thirdRound' | 'flatTwo' | 'flatThree';

/** Angle (degrees) between Syene and the third city, derived from the layout constants. */
const THIRD_ANGLE_DEG = Math.round((THIRD_STADIA / EARTH_STADIA) * 360);

/**
 * Pure helper determining which sentence kind matches the current lesson state.
 * Keeps `result` above `thirdRound` so a visitor who has the measurement always sees the sum on the round Earth.
 */
export function promptKindOf(state: {
  flat: boolean;
  third: boolean;
  counted: boolean;
  atNoon: boolean;
}): PromptKind {
  if (state.flat && state.third) return 'flatThree';
  if (state.flat) return 'flatTwo';
  if (state.counted) return 'result';
  if (state.third) return 'thirdRound';
  return state.atNoon ? 'noon' : 'start';
}

/** The choices the sentence depends on; the sun is left out, because it changes in every frame of a drag. */
const selectChoices = ({ flat, third, distanceStadia }: EraState) => ({ flat, third, distanceStadia });

/** The present prompt text and kind in the present language. */
export function usePrompt(): { kind: PromptKind; text: string } {
  const { pick } = useI18n();
  const format = useEraFormat();
  const { flat, third, distanceStadia } = useEra(selectChoices);
  const counted = useShown((view) => view.count.done);
  const atNoon = useShown((view) => Math.abs(view.readings.syeneDeg) <= NOON_DEG);
  const slices = useShown((view) => view.readings.slices);
  const realTenths = useShown((view) => Math.round(view.readings.thirdDeg * 10));
  const flatTenths = useShown((view) => Math.round(view.readings.flatThirdDeg * 10));
  const kind = promptKindOf({ flat, third, counted, atNoon });
  if (kind === 'flatThree') {
    return {
      kind,
      text: formatMessage(pick(ERA_TEXTS.flatThree), { flat: format.degrees(flatTenths / 10), real: format.degrees(realTenths / 10) }),
    };
  }
  if (kind === 'flatTwo') return { kind, text: pick(ERA_TEXTS.flatTwo) };
  if (kind === 'result') {
    return {
      kind,
      text: formatMessage(pick(ERA_TEXTS.promptResult), { distance: format.whole(distanceStadia), ...format.slicesInSum(slices) }),
    };
  }
  if (kind === 'thirdRound') {
    return {
      kind,
      text: formatMessage(pick(ERA_TEXTS.thirdRound), { angle: format.whole(THIRD_ANGLE_DEG) }),
    };
  }
  return { kind, text: pick(kind === 'noon' ? ERA_TEXTS.promptNoon : ERA_TEXTS.promptStart) };
}
