/** Step 2 of the story: short list of things to try on the garden bench, plus the live challenges. */
import { useI18n } from '../../../i18n';
import shared from '../../../story/StoryContent.module.css';
import { useStoryLayout } from '../../../story/useStoryLayout';
import { MENDEL_TEXTS } from '../texts';
import { Challenges } from './Challenges';
import styles from './MendelStory.module.css';
import { ReadOn } from './ReadOn';
import { storyState, useStoryState } from './storyState';
import { STORY_TEXTS } from './texts';
import { YourGuess } from './YourGuess';

/** Guides the visitor to cross-pollinate, split the pod, breed F2 hybrids, and grow larger batches. */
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
        <li>{pick(STORY_TEXTS.tryPollinate)}</li>
        <li>{pick(STORY_TEXTS.tryOpenPod)}</li>
        <li>{pick(STORY_TEXTS.tryNextGen)}</li>
        <li>{pick(STORY_TEXTS.tryBatch)}</li>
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
      <p className={styles.scaleNote}>{pick(MENDEL_TEXTS.scale)}</p>
    </>
  );
}
