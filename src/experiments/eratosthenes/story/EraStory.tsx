/**
 * The story of the Eratosthenes lesson. One step for now: what to do, the hint about Alexandria's distance,
 * what is not to scale, and the way to Galileo.
 *
 * Wraps the shared StoryPanel so the folded prompt tab fits longer prompts on two lines and animates only when
 * the sentence kind changes (updating numbers in place during a drag without blinking blank).
 */
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../../i18n';
import { formatRoute } from '../../../router/routes';
import { StoryPanel } from '../../../story/StoryPanel';
import { storyState, useStoryState } from '../state/storyState';
import { ERA_TEXTS } from '../texts';
import styles from './EraStory.module.css';
import { STORY_TEXTS } from './texts';
import { usePrompt } from './usePrompt';

/** Duration in ms matching StoryPanel's prompt arrive animation. */
const ARRIVE_MS = 520;

/** Shows the one step in the shared story frame. */
export function EraStory() {
  const { pick } = useI18n();
  const open = useStoryState((state) => state.open);
  const { kind, text } = usePrompt();
  const lastKind = useRef(kind);
  const [animatePrompt, setAnimatePrompt] = useState(false);

  // Trigger the arrival animation only when the sentence kind changes, not when numbers tick in place.
  useEffect(() => {
    if (lastKind.current === kind) return;
    lastKind.current = kind;
    setAnimatePrompt(true);
    const timer = window.setTimeout(() => setAnimatePrompt(false), ARRIVE_MS);
    return () => window.clearTimeout(timer);
  }, [kind]);

  return (
    <div className={styles.storyWrap} data-animate-prompt={animatePrompt ? kind : undefined}>
      <StoryPanel
        steps={[{
          id: 'do',
          title: pick(STORY_TEXTS.doIt),
          content: (
            <div className={styles.text}>
              <p>{text}</p>
              <p className={styles.hint}>{pick(ERA_TEXTS.cityHint)}</p>
              <p>{pick(ERA_TEXTS.scale)}</p>
              <p>{pick(ERA_TEXTS.range)}</p>
              <p><a href={formatRoute({ page: 'galileo' })}>{pick(STORY_TEXTS.toGalileo)}</a></p>
            </div>
          ),
        }]}
        current="do"
        open={open}
        prompt={text}
        onSelect={() => storyState.setOpen(true)}
        onOpenChange={storyState.setOpen}
      />
    </div>
  );
}
