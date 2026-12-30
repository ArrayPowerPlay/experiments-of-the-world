/**
 * The five steps of the Newton prism lesson inside the shared StoryPanel frame,
 * including automatic challenge detection whenever the visitor changes the set-up.
 */
import { useEffect, useMemo, type ReactNode } from 'react';
import { formatMessage, useI18n } from '../../../i18n';
import { SourcedText } from '../../../story/SourcedText';
import shared from '../../../story/StoryContent.module.css';
import { StoryPanel } from '../../../story/StoryPanel';
import { colourNameFor } from '../content/format';
import { SOURCES } from '../content/sources';
import { CHANGED_WORLD, TRUE_STORY } from '../content/story';
import { traceLight } from '../physics';
import { useNewton } from '../state/newtonStore';
import { NEWTON_TEXTS } from '../texts';
import { MIN_DEV_AWAY_DEG, detectChallenges } from './challenges';
import { DoStep } from './DoStep';
import { ExplainStep } from './ExplainStep';
import { GuessStep } from './GuessStep';
import styles from './NewtonStory.module.css';
import { ReadOn } from './ReadOn';
import { storyState, useStoryState, type StepId } from './storyState';
import { STORY_TEXTS } from './texts';
import { ToGalileo } from './ToGalileo';

/** The five steps in order. */
const STEPS: readonly StepId[] = ['guess', 'do', 'explain', 'story', 'change'];

/** Watches the visitor's set-up and stamps completed challenges automatically. */
function useNoteChallenges(): void {
  const state = useNewton((s) => s);
  const turnedAway = useStoryState((s) => s.turnedAway);
  const trace = useMemo(() => traceLight(state), [state]);

  useEffect(() => {
    if (Math.abs(state.prismTurnDeg) >= MIN_DEV_AWAY_DEG && !turnedAway) {
      storyState.noteTurnedAway();
    }
    const found = detectChallenges(state, trace, turnedAway || Math.abs(state.prismTurnDeg) >= MIN_DEV_AWAY_DEG);
    if (found.length > 0) {
      storyState.noteChallenges(found);
    }
  }, [state, trace, turnedAway]);
}

/** Builds the short prompt displayed on the folded story tab. */
function useStripPrompt(): string {
  const { t, pick, language } = useI18n();
  const step = useStoryState((s) => s.step);
  const state = useNewton((s) => s);

  if (step === 'guess') return pick(STORY_TEXTS.promptGuess);
  if (step === 'story' || step === 'change') return t(`lesson.${step}.title`);
  if (state.imagined) return pick(NEWTON_TEXTS.imaginedBadge);
  if (state.board && state.second) {
    return formatMessage(pick(NEWTON_TEXTS.promptCrucial), { colour: colourNameFor(state.boardNm, language) });
  }
  if (!state.board && state.second) return pick(NEWTON_TEXTS.promptWhite);
  if (state.board) {
    return formatMessage(pick(NEWTON_TEXTS.promptBoard), { colour: colourNameFor(state.boardNm, language) });
  }
  return pick(NEWTON_TEXTS.promptStart);
}

/** Renders the Newton lesson story panel. All five steps can be opened at any time. */
export function NewtonStory() {
  const { t } = useI18n();
  const step = useStoryState((s) => s.step);
  const open = useStoryState((s) => s.open);
  const prompt = useStripPrompt();
  useNoteChallenges();

  const content: Record<StepId, ReactNode> = {
    guess: <GuessStep />,
    do: <DoStep />,
    explain: <><ExplainStep /><ReadOn to="story" /></>,
    story: <><SourcedText paragraphs={TRUE_STORY} sources={SOURCES} /><ReadOn to="change" /></>,
    change: <><SourcedText paragraphs={CHANGED_WORLD} sources={SOURCES} /><ToGalileo /></>,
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
