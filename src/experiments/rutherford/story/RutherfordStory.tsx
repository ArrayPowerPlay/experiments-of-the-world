/**
 * The five steps of the Rutherford gold-foil lesson inside the shared StoryPanel frame,
 * with automatic challenge detection as the visitor fires particles and compares models.
 */
import { useEffect, type ReactNode } from 'react';
import { formatMessage, useI18n } from '../../../i18n';
import { SourcedText } from '../../../story/SourcedText';
import shared from '../../../story/StoryContent.module.css';
import { StoryPanel } from '../../../story/StoryPanel';
import { formatAngleDeg } from '../content/format';
import { SOURCES } from '../content/sources';
import { CHANGED_WORLD, TRUE_STORY } from '../content/story';
import { RUTHERFORD_TEXTS } from '../texts';
import type { RutherfordState } from '../types';
import { detectChallenges } from './challenges';
import { DoStep } from './DoStep';
import { ExplainStep } from './ExplainStep';
import { GuessStep } from './GuessStep';
import { ReadOn } from './ReadOn';
import styles from './RutherfordStory.module.css';
import { storyState, useStoryState, type StepId } from './storyState';
import { STORY_TEXTS } from './texts';
import { ToMendel } from './ToMendel';

/** Props accepted by `RutherfordStory`. */
export interface RutherfordStoryProps {
  /** Current apparatus state controlled by the visitor. */
  state: RutherfordState;
}

/** The five steps in order. */
const STEPS: readonly StepId[] = ['guess', 'do', 'explain', 'story', 'change'];

/** Watches the visitor's scattering history and marks completed challenges automatically. */
function useNoteChallenges(state: RutherfordState): void {
  useEffect(() => {
    const found = detectChallenges(state);
    if (found.length > 0) {
      storyState.noteChallenges(found);
    }
  }, [state]);
}

/** Builds the short prompt displayed on the folded story tab. */
function useStripPrompt(state: RutherfordState): string {
  const { t, pick, language } = useI18n();
  const step = useStoryState((s) => s.step);

  if (step === 'guess') return pick(STORY_TEXTS.promptGuess);
  if (step === 'story' || step === 'change') return t(`lesson.${step}.title`);
  if (state.model === 'plum') return pick(RUTHERFORD_TEXTS.promptPlum);
  if (state.lastAngleDeg !== null && Math.abs(state.lastAngleDeg) > 90) {
    return formatMessage(pick(RUTHERFORD_TEXTS.promptBounce), {
      angle: formatAngleDeg(state.lastAngleDeg, language),
    });
  }
  return pick(RUTHERFORD_TEXTS.promptStart);
}

/** Renders the Rutherford gold-foil story panel. All five steps can be opened at any time. */
export function RutherfordStory({ state }: RutherfordStoryProps) {
  const { t } = useI18n();
  const step = useStoryState((s) => s.step);
  const open = useStoryState((s) => s.open);
  const prompt = useStripPrompt(state);
  useNoteChallenges(state);

  const content: Record<StepId, ReactNode> = {
    guess: <GuessStep />,
    do: <DoStep />,
    explain: (
      <>
        <ExplainStep state={state} />
        <ReadOn to="story" />
      </>
    ),
    story: (
      <>
        <SourcedText paragraphs={TRUE_STORY} sources={SOURCES} />
        <ReadOn to="change" />
      </>
    ),
    change: (
      <>
        <SourcedText paragraphs={CHANGED_WORLD} sources={SOURCES} />
        <ToMendel />
      </>
    ),
  };

  return (
    <div className={styles.storyWrap}>
      <StoryPanel
        steps={STEPS.map((id) => ({
          id,
          title: t(`lesson.${id}.title`),
          content: <div className={shared.text}>{content[id]}</div>,
        }))}
        current={step}
        open={open}
        prompt={prompt}
        onSelect={(id) => storyState.goTo(id as StepId)}
        onOpenChange={storyState.setOpen}
      />
    </div>
  );
}
