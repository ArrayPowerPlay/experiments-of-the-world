/** Step 2 of the story: invites the visitor to fire, zoom inside the atom, and compare models. */
import { useI18n } from '../../../i18n';
import shared from '../../../story/StoryContent.module.css';
import { useStoryLayout } from '../../../story/useStoryLayout';
import { RUTHERFORD_TEXTS } from '../texts';
import { Challenges } from './Challenges';
import { ReadOn } from './ReadOn';
import styles from './RutherfordStory.module.css';
import { storyState, useStoryState } from './storyState';
import { STORY_TEXTS } from './texts';
import { YourGuess } from './YourGuess';

/** Guides the visitor through aiming, firing bursts, zooming inside the atom, and comparing models. */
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
        <li>{pick(STORY_TEXTS.tryAim)}</li>
        <li>{pick(STORY_TEXTS.tryAtom)}</li>
        <li>{pick(STORY_TEXTS.tryBurst)}</li>
        <li>{pick(STORY_TEXTS.tryPlum)}</li>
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
      <p className={styles.scaleNote}>{pick(RUTHERFORD_TEXTS.scaleNote)}</p>
    </>
  );
}
