/** The five steps of the Galileo lesson inside the story frame, and the prompt on the folded paper. */
import type { ReactNode } from 'react';
import { useI18n, type MessageKey } from '../../../../i18n';
import { LessonLink } from '../../../../story/LessonLink';
import { StoryPanel } from '../../../../story/StoryPanel';
import { CHANGED_WORLD, TRUE_STORY } from '../../content/story';
import { useLab } from '../../state/labStore';
import { lessonStore, useLesson, type StepId } from '../lessonStore';
import type { Outcome } from '../outcome';
import { DoStep } from './DoStep';
import { ExplainStep } from './ExplainStep';
import { GuessStep } from './GuessStep';
import shared from '../../../../story/StoryContent.module.css';
import { SourcedText } from './SourcedText';

/** The steps in their order. */
const STEPS: readonly StepId[] = ['guess', 'do', 'explain', 'story', 'change'];

/** Prompt for each kind of result. */
const RESULT_PROMPT = {
  together: 'lesson.prompt.together',
  sameObject: 'lesson.prompt.together',
  apart: 'lesson.prompt.apart',
  unfair: 'lesson.prompt.landed',
} as const satisfies Record<Outcome['kind'], MessageKey>;

/** What the visitor can do now. A reader of the last two steps sees the title of the step they left. */
function usePrompt(): string {
  const { t } = useI18n();
  const step = useLesson((state) => state.step);
  const outcome = useLesson((state) => state.outcome);
  const falling = useLab((state) => state.bodies.every((body) => body.mode === 'released'));
  if (step === 'guess' || step === 'story' || step === 'change') {
    return t(step === 'guess' ? 'lesson.prompt.guess' : `lesson.${step}.title`);
  }
  if (outcome) return t(RESULT_PROMPT[outcome.kind]);
  return t(falling ? 'lesson.prompt.falling' : 'lesson.prompt.do');
}

/** Leads on to another step. */
function ReadOn({ to }: { to: StepId }) {
  const { t } = useI18n();
  return (
    <button type="button" className={shared.readOn} onClick={() => lessonStore.goTo(to)}>
      {t('lesson.next', { title: t(`lesson.${to}.title`) })}
    </button>
  );
}

/** Shows the story. All five steps can be opened at any time. */
export function GalileoStory() {
  const { t } = useI18n();
  const step = useLesson((state) => state.step);
  const open = useLesson((state) => state.open);
  const prompt = usePrompt();
  const content: Record<StepId, ReactNode> = {
    guess: <GuessStep />,
    do: <DoStep />,
    explain: <><ExplainStep /><ReadOn to="story" /></>,
    story: <><SourcedText paragraphs={TRUE_STORY} /><ReadOn to="change" /></>,
    change: <><SourcedText paragraphs={CHANGED_WORLD} /><LessonLink to="eratosthenes">{t('lesson.toEratosthenes')}</LessonLink></>,
  };
  return (
    <StoryPanel
      steps={STEPS.map((id) => ({ id, title: t(`lesson.${id}.title`), content: <div className={shared.text}>{content[id]}</div> }))}
      current={step}
      open={open}
      prompt={prompt}
      onSelect={(id) => lessonStore.goTo(id as StepId)}
      onOpenChange={lessonStore.setOpen}
    />
  );
}
