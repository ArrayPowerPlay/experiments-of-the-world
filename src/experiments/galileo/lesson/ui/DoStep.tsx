/** Step 2 of the story: asks for the cut, and tells what else can be done with bare hands. */
import { useI18n } from '../../../../i18n';
import { useStoryLayout } from '../../../../story/useStoryLayout';
import { useFormat } from '../../hud/useFormat';
import { lessonStore, useLesson } from '../lessonStore';
import shared from '../../../../story/StoryContent.module.css';
import { YourGuess } from './YourGuess';

/** The slow-motion speed recommended for a first look. */
const SLOW = 0.25;

/** Has no "cut" button of its own: the tool bar has one, and the ropes are there to be cut. */
export function DoStep() {
  const { t } = useI18n();
  const format = useFormat();
  const layout = useStoryLayout();
  const hasScene = useLesson((state) => state.hasScene);

  if (!hasScene) {
    return (
      <>
        <p>{t('lesson.do.noScene')}</p>
        <button type="button" className={shared.main} onClick={() => lessonStore.goTo('guess')}>
          {t('lesson.guess.title')}
        </button>
      </>
    );
  }
  return (
    <>
      <YourGuess />
      <p>{t('lesson.do.cut', { button: t('lab.cut') })}</p>
      <p>{t('lesson.do.watch')}</p>
      {layout === 'sheet' && (
        <button type="button" className={shared.main} onClick={() => lessonStore.setOpen(false)}>
          {t('lesson.do.show')}
        </button>
      )}
      <h3>{t('lesson.do.more')}</h3>
      <ul className={shared.list}>
        <li>{t('lesson.do.carry')}</li>
        <li>{t('lesson.do.height')}</li>
        <li>{t('lesson.do.choose')}</li>
        <li>{t('lesson.do.slow', { speed: format.times(SLOW) })}</li>
      </ul>
    </>
  );
}
