/** Step 2 of the story: what to do now, the challenges, what is not to scale, and the way to Galileo. */
import { useI18n } from '../../../i18n';
import { glueUnits } from '../../../story/glue';
import shared from '../../../story/StoryContent.module.css';
import { useStoryLayout } from '../../../story/useStoryLayout';
import { storyState, useStoryState } from '../state/storyState';
import { ERA_TEXTS } from '../texts';
import { Challenges } from './Challenges';
import styles from './EraStory.module.css';
import { ReadOn } from './ReadOn';
import { STORY_TEXTS } from './texts';
import { ToGalileo } from './ToGalileo';
import { usePrompt } from './usePrompt';
import { YourGuess } from './YourGuess';

/** Follows the scene with the live sentence. After a measurement it also leads back to the explanation. */
export function DoStep() {
  const { t, pick } = useI18n();
  const { text } = usePrompt();
  const layout = useStoryLayout();
  const hasScene = useStoryState((state) => state.hasScene);
  const measured = useStoryState((state) => state.measured);

  if (!hasScene) {
    return (
      <>
        <p>{pick(STORY_TEXTS.noScene)}</p>
        <button type="button" className={shared.main} onClick={() => storyState.goTo('guess')}>
          {t('lesson.guess.title')}
        </button>
        <ToGalileo />
      </>
    );
  }
  return (
    <>
      <YourGuess />
      <p className={styles.live}>{glueUnits(text)}</p>
      {layout === 'sheet' && (
        <p>
          <button type="button" className={shared.main} onClick={() => storyState.setOpen(false)}>
            {pick(STORY_TEXTS.show)}
          </button>
        </p>
      )}
      {measured && <ReadOn to="explain" />}
      <Challenges />
      <p>{pick(ERA_TEXTS.scale)}</p>
      <p>{glueUnits(pick(ERA_TEXTS.range))}</p>
      <ToGalileo />
    </>
  );
}
