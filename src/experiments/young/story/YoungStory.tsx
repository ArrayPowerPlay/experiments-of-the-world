/**
 * The five steps of the Young double-slit lesson inside the shared StoryPanel frame,
 * including automatic challenge detection whenever the visitor adjusts the optical bench.
 */
import { useEffect, type ReactNode } from 'react';
import { formatMessage, useI18n } from '../../../i18n';
import { SourcedText } from '../../../story/SourcedText';
import shared from '../../../story/StoryContent.module.css';
import { StoryPanel } from '../../../story/StoryPanel';
import { computeFringeSpacingMm, formatMm } from '../content/format';
import { SOURCES } from '../content/sources';
import { CHANGED_WORLD, TRUE_STORY } from '../content/story';
import { YOUNG_TEXTS } from '../texts';
import type { YoungState } from '../types';
import { detectChallenges, START_FRINGE_SPACING_MM } from './challenges';
import { DoStep } from './DoStep';
import { ExplainStep } from './ExplainStep';
import { GuessStep } from './GuessStep';
import { ReadOn } from './ReadOn';
import { storyState, useStoryState, type StepId } from './storyState';
import { STORY_TEXTS } from './texts';
import { ToNewton } from './ToNewton';
import styles from './YoungStory.module.css';

/** Props accepted by `YoungStory`. Callbacks are optional so it works both standalone and wired to `youngStore`. */
export interface YoungStoryProps {
  /** Current optical-bench settings controlled by the visitor. */
  state: YoungState;
  /** Optional callback to toggle the left slit shutter. */
  onToggleLeft?: () => void;
  /** Optional callback to toggle the right slit shutter. */
  onToggleRight?: () => void;
  /** Optional callback to reset the bench settings. */
  onReset?: () => void;
  /** Optional callback to toggle between real wave mode and imagined particle mode. */
  onSetImagined?: (on: boolean) => void;
}

/** The five steps in order. */
const STEPS: readonly StepId[] = ['guess', 'do', 'explain', 'story', 'change'];

/** Watches the visitor's bench setup and stamps completed challenges automatically. */
function useNoteChallenges(state: YoungState): void {
  useEffect(() => {
    const found = detectChallenges(state);
    if (found.length > 0) {
      storyState.noteChallenges(found);
    }
  }, [state]);
}

/** Builds the short prompt displayed on the folded story tab. */
function useStripPrompt(state: YoungState): string {
  const { t, pick, language } = useI18n();
  const step = useStoryState((s) => s.step);

  if (step === 'guess') return pick(STORY_TEXTS.promptGuess);
  if (step === 'story' || step === 'change') return t(`lesson.${step}.title`);
  if (state.imagined) return pick(YOUNG_TEXTS.imaginedBadge);
  if (!state.leftOpen && !state.rightOpen) return pick(YOUNG_TEXTS.promptDark);
  if (!state.leftOpen || !state.rightOpen) return pick(YOUNG_TEXTS.promptSingle);

  const spacingMm = computeFringeSpacingMm(state.wavelengthNm, state.slitSeparationUm);
  if (spacingMm >= START_FRINGE_SPACING_MM * 1.4) {
    return formatMessage(pick(YOUNG_TEXTS.promptWide), { spacing: formatMm(spacingMm, language) });
  }
  return pick(YOUNG_TEXTS.promptStart);
}

/** Renders the Young double-slit story panel. All five steps can be opened at any time. */
export function YoungStory({ state }: YoungStoryProps) {
  const { t } = useI18n();
  const step = useStoryState((s) => s.step);
  const open = useStoryState((s) => s.open);
  const prompt = useStripPrompt(state);
  useNoteChallenges(state);

  const content: Record<StepId, ReactNode> = {
    guess: <GuessStep />,
    do: <DoStep />,
    explain: <><ExplainStep state={state} /><ReadOn to="story" /></>,
    story: <><SourcedText paragraphs={TRUE_STORY} sources={SOURCES} /><ReadOn to="change" /></>,
    change: <><SourcedText paragraphs={CHANGED_WORLD} sources={SOURCES} /><ToNewton /></>,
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
