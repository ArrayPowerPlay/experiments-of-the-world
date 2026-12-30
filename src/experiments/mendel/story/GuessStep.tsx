/** Step 1 of the story: what happens to the green colour when crossing pure yellow and pure green peas? */
import { useI18n } from '../../../i18n';
import shared from '../../../story/StoryContent.module.css';
import type { Guess } from '../content/types';
import styles from './MendelStory.module.css';
import { PeaGuessDrawing } from './PeaGuessDrawing';
import { storyState, useStoryState } from './storyState';
import { STORY_TEXTS } from './texts';

/** The three answers in their display order. */
const ANSWERS: readonly Guess[] = ['blend', 'gone', 'hide'];

/** Renders the guess question, three equal choices, and a skip link. */
export function GuessStep() {
  const { pick } = useI18n();
  const chosen = useStoryState((state) => state.guess);
  return (
    <>
      <p className={shared.question}>{pick(STORY_TEXTS.question)}</p>
      <div
        role="group"
        aria-label={pick(STORY_TEXTS.question)}
        className={`${shared.answers} ${styles.answers}`}
      >
        {ANSWERS.map((guess) => (
          <button
            key={guess}
            type="button"
            className={`${shared.answer} ${styles.answer}`}
            data-guess={guess}
            aria-pressed={chosen === guess}
            onClick={() => storyState.makeGuess(guess)}
          >
            <PeaGuessDrawing guess={guess} />
            <strong>{pick(STORY_TEXTS[guess])}</strong>
          </button>
        ))}
      </div>
      <button type="button" className={shared.quiet} onClick={storyState.skipGuess}>
        {pick(STORY_TEXTS.skip)}
      </button>
    </>
  );
}
