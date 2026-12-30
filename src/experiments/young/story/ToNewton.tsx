/** The link back to the Newton prism lesson at the end of the Young story. */
import { useI18n } from '../../../i18n';
import { LessonLink } from '../../../story/LessonLink';
import { STORY_TEXTS } from './texts';

/** Links back to Newton and the prism (`#/newton`). */
export function ToNewton() {
  const { pick } = useI18n();
  return <LessonLink to="newton">{pick(STORY_TEXTS.toNewton)}</LessonLink>;
}
