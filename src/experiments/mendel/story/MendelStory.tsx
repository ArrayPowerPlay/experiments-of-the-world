/**
 * The five steps of the Mendel and the Peas lesson inside the shared StoryPanel frame,
 * including automatic challenge detection whenever the visitor pollinates or opens a pod.
 */
import { useEffect, type ReactNode } from 'react';
import { formatMessage, useI18n } from '../../../i18n';
import { SourcedText } from '../../../story/SourcedText';
import shared from '../../../story/StoryContent.module.css';
import { StoryPanel } from '../../../story/StoryPanel';
import { formatYellowGreenRatio } from '../content/format';
import { SOURCES } from '../content/sources';
import { CHANGED_WORLD, TRUE_STORY } from '../content/story';
import { MENDEL_TEXTS } from '../texts';
import type { MendelState } from '../types';
import { detectChallenges } from './challenges';
import { DoStep } from './DoStep';
import { ExplainStep } from './ExplainStep';
import { GuessStep } from './GuessStep';
import styles from './MendelStory.module.css';
import { ReadOn } from './ReadOn';
import { storyState, useStoryState, type StepId } from './storyState';
import { STORY_TEXTS } from './texts';
import { ToYoung } from './ToYoung';

/** Props accepted by `MendelStory`. */
export interface MendelStoryProps {
  /** Current garden bench state controlled by the visitor. */
  state: MendelState;
}

/** The five steps in order. */
const STEPS: readonly StepId[] = ['guess', 'do', 'explain', 'story', 'change'];

/** Watches the visitor's harvest state and stamps completed challenges automatically. */
function useNoteChallenges(state: MendelState): void {
  useEffect(() => {
    const found = detectChallenges(state);
    if (found.length > 0) {
      storyState.noteChallenges(found);
    }
  }, [state]);
}

/** Builds the short prompt displayed on the folded story strip. */
function useStripPrompt(state: MendelState): string {
  const { t, pick, language } = useI18n();
  const step = useStoryState((s) => s.step);

  if (step === 'guess') return pick(STORY_TEXTS.promptGuess);
  if (step === 'story' || step === 'change') return t(`lesson.${step}.title`);
  if (state.imagined) return pick(MENDEL_TEXTS.promptBlended);
  if (!state.crossed) return pick(MENDEL_TEXTS.promptStart);
  if (!state.podOpen) return pick(MENDEL_TEXTS.promptOpenPod);
  if (state.counts.green === 0 && state.counts.yellow > 0) {
    return pick(MENDEL_TEXTS.promptF1Surprise);
  }
  const ratio = formatYellowGreenRatio(state.counts, language).replace(/\s*:\s*1$/, '');
  return formatMessage(pick(MENDEL_TEXTS.promptF2Reappear), {
    total: String(state.counts.total),
    ratio,
  });
}

/** Renders the Mendel and the Peas story panel. All five steps can be opened at any time. */
export function MendelStory({ state }: MendelStoryProps) {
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
        <ToYoung />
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
