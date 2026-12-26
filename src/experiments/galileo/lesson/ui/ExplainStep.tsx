/** Step 3 of the story: what the visitor's own drop showed, why, and what to try next. */
import { useI18n } from '../../../../i18n';
import { explainOutcome, type ExplainWords } from '../../content/explain';
import { useFormat } from '../../hud/useFormat';
import { HEIGHT_MIN_M } from '../../layout';
import { lessonStore, useLesson } from '../lessonStore';
import type { Outcome } from '../outcome';
import { Challenges } from './Challenges';
import { DigDeeper } from './DigDeeper';
import { FallTimes } from './FallTimes';
import { glueUnits } from '../../../../story/glue';
import styles from './Lesson.module.css';
import shared from '../../../../story/StoryContent.module.css';
import { useNames } from './names';
import { YourGuess } from './YourGuess';

/** Height at which a feather needs only a few seconds, metres. */
const FEATHER_HEIGHT_M = Math.max(10, HEIGHT_MIN_M);

/** Less than this, metres, would read as "0.0 m": then the text says that it has hardly moved. */
const VISIBLE_M = 0.1;

/** What the same drop would have been in the imagined world. Only for a fair drop of two different weights. */
function BelievedWorld({ outcome }: { outcome: Outcome }) {
  const { t } = useI18n();
  const format = useFormat();
  const names = useNames();
  const [a, b] = outcome.results;
  const light = a.massKg < b.massKg ? a : b;
  const heavy = light === a ? b : a;
  const words = {
    heavy: names.inSentence(heavy.objectId),
    light: names.inSentence(light.objectId),
    time: format.duration(outcome.imaginedFallS[light.lane]),
    real: format.seconds(light.fallS),
  };
  return (
    <aside className={styles.believed}>
      <h3>
        {t('lesson.explain.believedTitle')} <em className={styles.stamp}>{t('world.imagined')}</em>
      </h3>
      <p>
        {glueUnits(
          outcome.imaginedSunkM < VISIBLE_M
            ? t('lesson.explain.believedStill', words)
            : t('lesson.explain.believed', { ...words, sunk: format.shortMetres(outcome.imaginedSunkM) }),
        )}
      </p>
      <p>{t('lesson.explain.believedNote')}</p>
    </aside>
  );
}

/** The explanation, or an invitation to drop something first. */
export function ExplainStep() {
  const { t, language } = useI18n();
  const format = useFormat();
  const names = useNames();
  const outcome = useLesson((state) => state.outcome);
  const guess = useLesson((state) => state.guess);
  const imagined = useLesson((state) => state.imagined);
  const hasScene = useLesson((state) => state.hasScene);

  if (!outcome) {
    return (
      <>
        <p>{t('lesson.explain.empty')}</p>
        <button type="button" className={shared.main} onClick={() => lessonStore.goTo('do')}>
          {t('lesson.do.title')}
        </button>
      </>
    );
  }
  const words: ExplainWords = {
    language,
    objectName: names.title,
    metres: format.metres,
    shortMetres: format.shortMetres,
    seconds: format.seconds,
    mass: format.mass,
    times: format.ratio,
  };
  const isFairPair = outcome.kind === 'together' || outcome.kind === 'apart';
  const hasFeather = outcome.results.some((result) => result.objectId === 'feather');
  return (
    <>
      <YourGuess />
      <FallTimes outcome={outcome} />
      {explainOutcome(outcome, guess, words).map((text) => <p key={text}>{glueUnits(text)}</p>)}
      {imagined && isFairPair && <BelievedWorld outcome={outcome} />}
      <div className={shared.next}>
        {hasScene && !imagined && outcome.place === 'earth' && (
          <button type="button" className={shared.main} onClick={lessonStore.dropInImaginedWorld}>
            {t('lesson.explain.old')}
          </button>
        )}
        {!hasFeather && (
          <button type="button" className={shared.second} onClick={() => lessonStore.tryPair('cannonball', 'feather', FEATHER_HEIGHT_M)}>
            {t('lesson.explain.feather')}
          </button>
        )}
      </div>
      <Challenges />
      <DigDeeper />
    </>
  );
}
