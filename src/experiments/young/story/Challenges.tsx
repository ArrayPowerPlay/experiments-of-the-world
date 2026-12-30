/** The three small discovery challenges of the Young double-slit lesson. */
import { useI18n } from '../../../i18n';
import type { ChallengeId } from './challenges';
import { useStoryState } from './storyState';
import { CHALLENGES, STORY_TEXTS } from './texts';
import styles from './YoungStory.module.css';

/** Challenges in display order. */
const ORDER: readonly ChallengeId[] = ['vanish', 'double', 'widest'];

/** An empty ink circle, or a stamped double-slit mark when the challenge is complete. */
function Stamp({ done }: { done: boolean }) {
  const { pick } = useI18n();
  const spoken = done ? { role: 'img', 'aria-label': pick(STORY_TEXTS.done) } : { 'aria-hidden': true };
  return (
    <svg viewBox="0 0 28 28" width="28" height="28" {...spoken}>
      <circle className={styles.stampRing} cx="14" cy="14" r="12" />
      {done && (
        <g className={styles.stampMark}>
          <rect x="9.5" y="7" width="3" height="14" rx="1" />
          <rect x="15.5" y="7" width="3" height="14" rx="1" />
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
