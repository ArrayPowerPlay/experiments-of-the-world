/** The way to the other lesson. */
import { useI18n } from '../../../i18n';
import { LessonLink } from '../../../story/LessonLink';
import { STORY_TEXTS } from './texts';

/** Stands in the second and the last step, without a scene too. */
export function ToGalileo() {
  const { pick } = useI18n();
  return <LessonLink to="galileo">{pick(STORY_TEXTS.toGalileo)}</LessonLink>;
}
