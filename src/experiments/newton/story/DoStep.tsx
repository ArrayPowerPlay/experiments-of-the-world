/** Step 2 of the story: short list of things to try in the room, plus the challenges. */
import { formatMessage, useI18n } from '../../../i18n';
import shared from '../../../story/StoryContent.module.css';
import { useStoryLayout } from '../../../story/useStoryLayout';
import { FAN } from '../layout';
import { NEWTON_TEXTS } from '../texts';
import { Challenges } from './Challenges';
import styles from './NewtonStory.module.css';
import { ReadOn } from './ReadOn';
import { storyState, useStoryState } from './storyState';
import { STORY_TEXTS } from './texts';
import { YourGuess } from './YourGuess';

/** Guides the visitor to explore the prisms, board, and second prism directly in the scene. */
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
        <li>{pick(STORY_TEXTS.tryTurn)}</li>
        <li>{pick(STORY_TEXTS.tryBoard)}</li>
        <li>{pick(STORY_TEXTS.trySecond)}</li>
        <li>{pick(STORY_TEXTS.tryWhite)}</li>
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
      <p>{formatMessage(pick(NEWTON_TEXTS.scale), { fan: FAN })}</p>
    </>
  );
}
