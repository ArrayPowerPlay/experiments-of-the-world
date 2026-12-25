/** Step 1 of the story: how much of the way round must be measured on foot? */
import { useI18n } from '../../../i18n';
import shared from '../../../story/StoryContent.module.css';
import type { Guess } from '../content/types';
import { storyState, useStoryState } from '../state/storyState';
import styles from './EraStory.module.css';
import { GlobeDrawing } from './GlobeDrawing';
import { STORY_TEXTS } from './texts';

/** The answers, from the longest way to the shortest. */
const ANSWERS: readonly Guess[] = ['whole', 'half', 'piece'];

/** The question with three equal answers. An answer given before stays pressed and can be changed. */
export function GuessStep() {
  const { pick } = useI18n();
  const chosen = useStoryState((state) => state.guess);
  return (
    <>
      <p className={shared.question}>{pick(STORY_TEXTS.question)}</p>
      <div role="group" aria-label={pick(STORY_TEXTS.question)} className={`${shared.answers} ${styles.answers}`}>
        {ANSWERS.map((guess) => (
          <button key={guess} type="button" className={`${shared.answer} ${styles.answer}`} data-guess={guess} aria-pressed={chosen === guess} onClick={() => storyState.makeGuess(guess)}>
            <GlobeDrawing guess={guess} />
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
