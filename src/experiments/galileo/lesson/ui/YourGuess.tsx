/** One line that reminds the visitor of their guess. */
import { useI18n } from '../../../../i18n';
import { useLab } from '../../state/labStore';
import { useLesson } from '../lessonStore';
import { selectBodies, useNames } from './names';
import styles from './Lesson.module.css';

/** Shows the guess for the present pair, or nothing when there is none. It never says right or wrong: the text does that kindly. */
export function YourGuess() {
  const { t } = useI18n();
  const names = useNames();
  const guess = useLesson((state) => state.guess);
  const bodies = useLab(selectBodies);
  if (guess === null) return null;
  return (
    <p className={styles.yourGuess}>
      {t('lesson.do.yourGuess')}{' '}
      <strong>{guess === 'same' ? t('lesson.guess.together') : t('lesson.do.first', { object: names.inLane(bodies, guess) })}</strong>
    </p>
  );
}
