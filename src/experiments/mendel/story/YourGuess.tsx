/** Reminds the visitor of what they guessed in step 1. */
import { useI18n } from '../../../i18n';
import { useStoryState } from './storyState';
import { STORY_TEXTS } from './texts';

/** Shows the visitor's guess, or a brief note when they skipped it. */
export function YourGuess() {
  const { pick } = useI18n();
  const guess = useStoryState((state) => state.guess);
  const skipped = useStoryState((state) => state.skipped);
  if (!guess && !skipped) return null;
  return (
    <p>
      {guess ? (
        <>
          <strong>{pick(STORY_TEXTS.yourGuess)}</strong> {pick(STORY_TEXTS[guess])}
        </>
      ) : (
        pick(STORY_TEXTS.noGuess)
      )}
    </p>
  );
}
