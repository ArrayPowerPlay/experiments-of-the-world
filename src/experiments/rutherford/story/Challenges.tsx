/** The three auto-detected discovery challenges of the Rutherford gold-foil lesson. */
import { useI18n } from '../../../i18n';
import type { ChallengeId } from './challenges';
import styles from './RutherfordStory.module.css';
import { useStoryState } from './storyState';
import { CHALLENGES, STORY_TEXTS } from './texts';

/** Challenges in display order. */
const ORDER: readonly ChallengeId[] = ['bounce', 'compare', 'count'];

/** An empty ink circle, or a stamped rebound mark when the challenge is complete. */
function Stamp({ done }: { done: boolean }) {
  const { pick } = useI18n();
  const spoken = done ? { role: 'img', 'aria-label': pick(STORY_TEXTS.done) } : { 'aria-hidden': true };
  return (
    <svg viewBox="0 0 28 28" width="28" height="28" {...spoken}>
      <circle className={styles.stampRing} cx="14" cy="14" r="12" />
      {done && (
        <g className={styles.stampMark}>
          <circle cx="15" cy="14" r="3" />
          <path d="M8 10 Q18 10 18 14 Q18 18 8 18" fill="none" strokeWidth="1.9" />
        </g>
      )}
    </svg>
  );
}

/** Renders the challenge list; completed items stay in place so nothing jumps. */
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
