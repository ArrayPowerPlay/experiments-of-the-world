/** The world switch of the Galileo lesson: reality alone, or Aristotle's world beside it. */
import { useI18n } from '../../../../i18n';
import { WorldSwitch } from '../../../../story/WorldSwitch';
import { lessonStore, useLesson } from '../lessonStore';

/** Connects the shared switch to the lesson. */
export function GalileoSwitch() {
  const { t } = useI18n();
  const imagined = useLesson((state) => state.imagined);
  return (
    <WorldSwitch
      label={t('world.label')}
      real={t('world.real')}
      believed={t('world.believed')}
      imagined={t('world.imagined')}
      value={imagined}
      onChange={lessonStore.setImagined}
    />
  );
}
