/** Button that leads smoothly to the next step of the Rutherford story. */
import { useI18n } from '../../../i18n';
import shared from '../../../story/StoryContent.module.css';
import { storyState, type StepId } from './storyState';

/** Opens the target step when clicked. */
export function ReadOn({ to }: { to: StepId }) {
  const { t } = useI18n();
  return (
    <p>
      <button type="button" className={shared.main} onClick={() => storyState.goTo(to)}>
        {t(`lesson.${to}.title`)}
      </button>
    </p>
  );
}
