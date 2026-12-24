/** Switch between reality alone and the world people believed in, shown beside it. */
import { useId } from 'react';
import { useI18n } from '../../../../i18n';
import { lessonStore, useLesson } from '../lessonStore';
import styles from './WorldSwitch.module.css';

/** Two radio buttons in one brass plate. The word "imagined" always stands on the second one, also for screen readers. */
export function WorldSwitch() {
  const { t } = useI18n();
  const name = useId();
  const imagined = useLesson((state) => state.imagined);
  return (
    <fieldset className={styles.switch}>
      <legend className="sr-only">{t('world.label')}</legend>
      <label>
        <input type="radio" name={name} className="sr-only" checked={!imagined} onChange={() => lessonStore.setImagined(false)} />
        {t('world.real')}
      </label>
      <label>
        <input type="radio" name={name} className="sr-only" checked={imagined} onChange={() => lessonStore.setImagined(true)} />
        {t('world.believed')} <em>{t('world.imagined')}</em>
      </label>
    </fieldset>
  );
}
