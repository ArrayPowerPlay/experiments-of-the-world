/** Step 2 of the story: short list of things to try on the optical bench, plus the challenges. */
import { useI18n } from '../../../i18n';
import shared from '../../../story/StoryContent.module.css';
import { useStoryLayout } from '../../../story/useStoryLayout';
import { YOUNG_TEXTS } from '../texts';
import { Challenges } from './Challenges';
import { ReadOn } from './ReadOn';
import { storyState, useStoryState } from './storyState';
import { STORY_TEXTS } from './texts';
import styles from './YoungStory.module.css';
import { YourGuess } from './YourGuess';

/** Guides the visitor to cover slits, adjust spacing, change colour, and toggle the imagined world. */
export function DoStep() {
  const { t, pick } = useI18n();
  const layout = useStoryLayout();
  const hasScene = useStoryState((state) => state.hasScene);

  if (!hasScene) {
    return (
      <>
        <p>{pick(STORY_TEXTS.noScene)}</p>
        <button type="button" className={shared.main} onClick={() => storyState.goTo('guess')}>
          {t('lesson.guess.title')}
        </button>
      </>
    );
  }

  return (
    <>
      <YourGuess />
      <p><strong>{pick(STORY_TEXTS.doIntro)}</strong></p>
      <ul className={styles.tryList}>
        <li>{pick(STORY_TEXTS.tryCover)}</li>
        <li>{pick(STORY_TEXTS.trySpacing)}</li>
        <li>{pick(STORY_TEXTS.tryColour)}</li>
        <li>{pick(STORY_TEXTS.tryWorld)}</li>
      </ul>
      {layout === 'sheet' && (
        <p>
          <button type="button" className={shared.main} onClick={() => storyState.setOpen(false)}>
            {pick(STORY_TEXTS.show)}
          </button>
        </p>
      )}
      <ReadOn to="explain" />
      <Challenges />
      <p className={styles.scaleNote}>{pick(YOUNG_TEXTS.scale)}</p>
    </>
  );
}
