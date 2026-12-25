/** One line that reminds the visitor of their guess. */
import { useI18n } from '../../../i18n';
import shared from '../../../story/StoryContent.module.css';
import { useStoryState } from '../state/storyState';
import { STORY_TEXTS } from './texts';

/** Shows the guess, or nothing when there is none. It never says right or wrong: the explanation does that kindly. */
export function YourGuess() {
  const { t, pick } = useI18n();
  const guess = useStoryState((state) => state.guess);
  if (guess === null) return null;
  return (
    <p className={shared.yourGuess}>
      {t('lesson.do.yourGuess')} <strong>{pick(STORY_TEXTS[guess])}</strong>
    </p>
  );
}
