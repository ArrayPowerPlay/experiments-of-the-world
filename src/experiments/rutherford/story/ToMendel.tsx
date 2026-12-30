/** Link back to the Mendel and the peas lesson at the end of the Rutherford story. */
import { useI18n } from '../../../i18n';
import shared from '../../../story/StoryContent.module.css';
import { STORY_TEXTS } from './texts';

/** Renders a link to `#/mendel`. */
export function ToMendel() {
  const { pick } = useI18n();
  return (
    <p>
      <a className={shared.lessonLink} href="#/mendel">
        {pick(STORY_TEXTS.toMendel)}
      </a>
    </p>
  );
}
