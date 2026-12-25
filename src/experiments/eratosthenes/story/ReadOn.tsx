/** The line at the end of a step that leads on to another one. */
import { useI18n } from '../../../i18n';
import shared from '../../../story/StoryContent.module.css';
import { storyState, type StepId } from '../state/storyState';

/** Names the step it leads to. */
export function ReadOn({ to }: { to: StepId }) {
  const { t } = useI18n();
  return (
    <button type="button" className={shared.readOn} onClick={() => storyState.goTo(to)}>
      {t('lesson.next', { title: t(`lesson.${to}.title`) })}
    </button>
  );
}
