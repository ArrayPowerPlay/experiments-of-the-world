/** The link to another lesson at the end of the Newton story. */
import { useI18n } from '../../../i18n';
import { LessonLink } from '../../../story/LessonLink';
import { STORY_TEXTS } from './texts';

/** Links to the Galileo lesson, matching the pattern of the other lessons. */
export function ToGalileo() {
  const { pick } = useI18n();
  return <LessonLink to="galileo">{pick(STORY_TEXTS.toGalileo)}</LessonLink>;
}
