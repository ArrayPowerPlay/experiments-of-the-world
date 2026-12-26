/** The three small tasks of the Galileo lesson. The page recognises them automatically; a stamp and one sentence show each one completed. */
import { useI18n } from '../../../../i18n';
import { HEIGHT_MIN_M } from '../../layout';
import { CHALLENGE_ORDER } from '../challenges';
import { lessonStore, useLesson } from '../lessonStore';
import { CHALLENGE_TEXTS, GALILEO_WORDS } from '../texts';
import styles from './Lesson.module.css';
import shared from '../../../../story/StoryContent.module.css';

/** Default height for the vacuum-chamber feather drop, metres. */
const FEATHER_HEIGHT_M = Math.max(10, HEIGHT_MIN_M);

/** An empty circle in ink, or a copper stamp when done (read aloud as "done"). */
function Stamp({ done }: { done: boolean }) {
  const { pick } = useI18n();
  const spoken = done ? { role: 'img', 'aria-label': pick(GALILEO_WORDS.done) } : { 'aria-hidden': true };
  return (
    <svg viewBox="0 0 28 28" width="28" height="28" {...spoken}>
      <circle className={styles.stampRing} cx="14" cy="14" r="12" />
      {done && (
        <g className={styles.stampMark}>
          <path d="M8.5 14.5l3.7 3.7 7.3-7.9" fill="none" />
        </g>
      )}
    </svg>
  );
}

/** Shows the three challenges with stamps and quick buttons for the vacuum feather drop and Apollo 15. */
export function Challenges() {
  const { pick } = useI18n();
  const done = useLesson((state) => state.done);

  return (
    <section className={styles.challengeBox}>
      <h3>{pick(GALILEO_WORDS.challenges)}</h3>
      <ul className={styles.challenges}>
        {CHALLENGE_ORDER.map((id) => {
          const isDone = done.includes(id);
          return (
            <li key={id} data-challenge={id} data-done={isDone}>
              <Stamp done={isDone} />
              <span>
                {pick(CHALLENGE_TEXTS[id].task)}
                {isDone && <strong>{pick(CHALLENGE_TEXTS[id].found)}</strong>}
              </span>
            </li>
          );
        })}
      </ul>
      <div className={shared.next}>
        <button
          type="button"
          className={shared.second}
          onClick={() => lessonStore.tryPlace('vacuum', 'cannonball', 'feather', FEATHER_HEIGHT_M)}
        >
          {pick(GALILEO_WORDS.tryVacuumFeather)}
        </button>
        <button
          type="button"
          className={shared.second}
          onClick={() => lessonStore.tryPlace('moon', 'hammer', 'feather', HEIGHT_MIN_M)}
        >
          {pick(GALILEO_WORDS.tryApollo15)}
        </button>
      </div>
      <p className={styles.apolloNote}>{pick(GALILEO_WORDS.apolloHeightNote)}</p>
    </section>
  );
}
