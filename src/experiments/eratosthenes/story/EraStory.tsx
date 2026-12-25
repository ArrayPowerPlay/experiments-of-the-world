/**
 * The five steps of the Eratosthenes lesson inside the shared story frame, and the prompt on the folded paper.
 *
 * Wraps the shared StoryPanel so the folded prompt tab fits longer prompts on two lines and animates only when
 * the sentence kind changes (updating numbers in place during a drag without blinking blank).
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useI18n } from '../../../i18n';
import { SourcedText } from '../../../story/SourcedText';
import shared from '../../../story/StoryContent.module.css';
import { StoryPanel } from '../../../story/StoryPanel';
import { SOURCES } from '../content/sources';
import { CHANGED_WORLD, TRUE_STORY } from '../content/story';
import { useShown } from '../hud/useShown';
import { NOON_DEG } from '../state/labStore';
import { storyState, useStoryState, type StepId } from '../state/storyState';
import { DoStep } from './DoStep';
import styles from './EraStory.module.css';
import { ExplainStep } from './ExplainStep';
import { GuessStep } from './GuessStep';
import { ReadOn } from './ReadOn';
import { STORY_TEXTS } from './texts';
import { ToGalileo } from './ToGalileo';
import { usePrompt } from './usePrompt';

/** Duration in ms matching StoryPanel's prompt arrive animation. */
const ARRIVE_MS = 520;

/** The steps in their order. */
const STEPS: readonly StepId[] = ['guess', 'do', 'explain', 'story', 'change'];

/** The sentence on the folded paper: the question, the title of what is being read, or what happens in the scene. */
function useStripPrompt(): { kind: string; text: string } {
  const { t, pick } = useI18n();
  const step = useStoryState((state) => state.step);
  const live = usePrompt();
  if (step === 'guess') return { kind: step, text: pick(STORY_TEXTS.promptGuess) };
  if (step === 'story' || step === 'change') return { kind: step, text: t(`lesson.${step}.title`) };
  return live;
}

/** Tells the story when a count around the Earth has ended, and when the third shadow has caught out the flat Earth. */
function useNoteResults(): void {
  // One value, read in one look: the distance that has just been counted, or 0 while nothing is counted.
  const countedDistance = useShown((view) => (view.count.done ? Math.round(view.distanceStadia) : 0));
  useEffect(() => {
    if (countedDistance > 0) storyState.noteMeasured(countedDistance);
  }, [countedDistance]);
  const flatFailed = useShown(({ flat, third, readings }) => flat === 1 && third === 1 && Math.abs(readings.syeneDeg) <= NOON_DEG);
  useEffect(() => {
    if (flatFailed) storyState.noteFlatFailed();
  }, [flatFailed]);
}

/** Shows the story. All five steps can be opened at any time. */
export function EraStory() {
  const { t } = useI18n();
  const step = useStoryState((state) => state.step);
  const open = useStoryState((state) => state.open);
  const { kind, text } = useStripPrompt();
  const lastKind = useRef(kind);
  const [animatePrompt, setAnimatePrompt] = useState(false);
  useNoteResults();

  // Trigger the arrival animation only when the sentence kind changes, not when numbers tick in place.
  useEffect(() => {
    if (lastKind.current === kind) return;
    lastKind.current = kind;
    setAnimatePrompt(true);
    const timer = window.setTimeout(() => setAnimatePrompt(false), ARRIVE_MS);
    return () => window.clearTimeout(timer);
  }, [kind]);

  const content: Record<StepId, ReactNode> = {
    guess: <GuessStep />,
    do: <DoStep />,
    explain: <><ExplainStep /><ReadOn to="story" /></>,
    story: <><SourcedText paragraphs={TRUE_STORY} sources={SOURCES} /><ReadOn to="change" /></>,
    change: <><SourcedText paragraphs={CHANGED_WORLD} sources={SOURCES} /><ToGalileo /></>,
  };
  return (
    <div className={styles.storyWrap} data-animate-prompt={animatePrompt ? kind : undefined}>
      <StoryPanel
        steps={STEPS.map((id) => ({ id, title: t(`lesson.${id}.title`), content: <div className={shared.text}>{content[id]}</div> }))}
        current={step}
        open={open}
        prompt={text}
        onSelect={(id) => storyState.goTo(id as StepId)}
        onOpenChange={storyState.setOpen}
      />
    </div>
  );
}
