/** The small tasks of this lesson. The scene recognises them by itself; a stamp and one sentence say what was found. */
import { useI18n } from '../../../i18n';
import { useStoryState, type ChallengeId } from '../state/storyState';
import styles from './EraStory.module.css';
import { CHALLENGES, STORY_TEXTS } from './texts';

/** In the order in which they build on each other. */
const ORDER: readonly ChallengeId[] = ['noon', 'again', 'flat'];

/** An empty circle in ink, or the sun stamped into it in copper, which is read aloud as "done". */
function Stamp({ done }: { done: boolean }) {
  const { pick } = useI18n();
  const spoken = done ? { role: 'img', 'aria-label': pick(STORY_TEXTS.done) } : { 'aria-hidden': true };
  return (
    <svg viewBox="0 0 28 28" width="28" height="28" {...spoken}>
      <circle className={styles.stampRing} cx="14" cy="14" r="12" />
      {done && (
        <g className={styles.stampSun}>
          <circle cx="14" cy="14" r="4.5" />
          {Array.from({ length: 8 }, (_, i) => <path key={i} d="M14 7.5V4.5" transform={`rotate(${i * 45} 14 14)`} />)}
        </g>
      )}
    </svg>
  );
}

/** The list. A challenge that is done keeps its place, so that nothing jumps. */
export function Challenges() {
  const { pick } = useI18n();
  const done = useStoryState((state) => state.done);
  return (
    <>
      <h3>{pick(STORY_TEXTS.challenges)}</h3>
      <ul className={styles.challenges}>
        {ORDER.map((id) => {
          const isDone = done.includes(id);
          return (
            <li key={id} data-challenge={id} data-done={isDone}>
              <Stamp done={isDone} />
              <span>
                {pick(CHALLENGES[id].task)}
                {isDone && <strong>{pick(CHALLENGES[id].found)}</strong>}
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}
