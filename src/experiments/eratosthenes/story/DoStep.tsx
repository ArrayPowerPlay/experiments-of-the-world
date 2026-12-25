/** Step 2 of the story: what to do now, what else to try, what is not to scale, and the way to Galileo. */
import { useI18n } from '../../../i18n';
import { formatRoute } from '../../../router/routes';
import { glueUnits } from '../../../story/glue';
import shared from '../../../story/StoryContent.module.css';
import { useStoryLayout } from '../../../story/useStoryLayout';
import { storyState, useStoryState } from '../state/storyState';
import { ERA_TEXTS } from '../texts';
import styles from './EraStory.module.css';
import { ReadOn } from './ReadOn';
import { STORY_TEXTS } from './texts';
import { usePrompt } from './usePrompt';
import { YourGuess } from './YourGuess';

/** The way to the other lesson. It is there without a scene too: until the home page exists, nothing else leads back. */
function ToGalileo() {
  const { pick } = useI18n();
  return <p><a className={styles.toGalileo} href={formatRoute({ page: 'galileo' })}>{pick(STORY_TEXTS.toGalileo)}</a></p>;
}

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
      <p className={styles.hint}>{pick(ERA_TEXTS.cityHint)}</p>
      <p>{pick(ERA_TEXTS.scale)}</p>
      <p>{glueUnits(pick(ERA_TEXTS.range))}</p>
      <ToGalileo />
    </>
  );
}
