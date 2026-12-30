/** Link back to the Young double-slit lesson at the end of the Mendel story. */
import { useI18n } from '../../../i18n';
import { LessonLink } from '../../../story/LessonLink';
import { STORY_TEXTS } from './texts';

/** Links back to Young and the two slits (`#/young`). */
export function ToYoung() {
  const { pick } = useI18n();
  return <LessonLink to="young">{pick(STORY_TEXTS.toYoung)}</LessonLink>;
}
