/**
 * Reusable frame of a story. It knows nothing about any experiment: it shows one of several steps on a sheet of paper
 * that hangs beside the scene on wide windows and comes up from below on small ones.
 * The steps are brass eyelets on one piece of twine. Folded, only the top edge remains, with the present prompt on it.
 */
import { useEffect, useId, useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { useI18n } from '../i18n';
import { STORY_SHEET_SHARE, STORY_STRIP_PX, STORY_WIDTH_PX } from './metrics';
import styles from './StoryPanel.module.css';
import { useSheetDrag } from './useSheetDrag';
import { useStoryLayout } from './useStoryLayout';

/** One step of a story. */
export interface StoryStep {
  id: string;
  title: string;
  content: ReactNode;
}

/** What the frame needs from an experiment. */
export interface StoryPanelProps {
  steps: readonly StoryStep[];
  current: string;
  open: boolean;
  /** What the visitor should do now; shown while the story is folded. */
  prompt: string;
  onSelect: (id: string) => void;
  onOpenChange: (open: boolean) => void;
}

/** The sizes from metrics.ts, handed to the style sheet. */
const SIZES = {
  '--width': `${STORY_WIDTH_PX}px`,
  '--strip': `${STORY_STRIP_PX}px`,
  '--share': STORY_SHEET_SHARE,
} as CSSProperties;

/** Name of the page-wide custom property that tells the tool bar how much room the folded sheet takes at the bottom. */
const STRIP_PROPERTY = '--story-strip';

/** Arrow that points to where the paper goes. */
function Chevron() {
  return (
    <svg className={styles.chevron} viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9.5 6 6 6-6" />
    </svg>
  );
}

/** The twine with one eyelet per step. The numbers are real: the steps follow each other. */
function Thread({ steps, current, hidden, onSelect }: Pick<StoryPanelProps, 'steps' | 'current' | 'onSelect'> & { hidden: boolean }) {
  const { t } = useI18n();
  return (
    <nav className={styles.thread} aria-label={t('story.steps')} hidden={hidden}>
      <ol>
        {steps.map((step, index) => (
          <li key={step.id}>
            <button type="button" title={step.title} aria-label={`${index + 1}. ${step.title}`} aria-current={step.id === current ? 'step' : undefined} onClick={() => onSelect(step.id)}>
              <span>{index + 1}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/**
 * Keeps the reader's place. A new step starts at its top. Focus is never taken from elsewhere, but if it was inside the
 * story and its element went away, it moves to the new heading, or to the fold button when the story was folded.
 */
function useKeepPlace(current: string, open: boolean) {
  const root = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  /** React sends no blur when it removes the focused element itself, so this stays true in exactly that case. */
  const hadFocus = useRef(false);

  useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [current]);

  useLayoutEffect(() => {
    if (!hadFocus.current || document.activeElement === toggle.current) return;
    if (!open) toggle.current?.focus({ preventScroll: true });
    else if (!root.current?.contains(document.activeElement)) heading.current?.focus({ preventScroll: true });
  }, [current, open]);

  const focusHandlers = {
    onFocus: () => {
      hadFocus.current = true;
    },
    onBlur: () => {
      hadFocus.current = false;
    },
  };
  return { root, toggle, scroller, heading, focusHandlers };
}

/** Shows the current step, the way to the other steps, and folds away. */
export function StoryPanel({ steps, current, open, prompt, onSelect, onOpenChange }: StoryPanelProps): ReactNode {
  const { t } = useI18n();
  const id = useId();
  const layout = useStoryLayout();
  const { root, toggle, scroller, heading, focusHandlers } = useKeepPlace(current, open);
  const drag = useSheetDrag({ sheet: root, enabled: layout === 'sheet', open, onOpenChange });
  const index = steps.findIndex((candidate) => candidate.id === current);
  const step = steps[index];

  useEffect(() => {
    const { style } = document.documentElement;
    style.setProperty(STRIP_PROPERTY, layout === 'sheet' ? `calc(${STORY_STRIP_PX}px + env(safe-area-inset-bottom, 0px))` : '0px');
    return () => {
      style.removeProperty(STRIP_PROPERTY);
    };
  }, [layout]);

  /** Escape folds the story; focus then moves to the fold button. */
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !open) return;
    event.stopPropagation();
    onOpenChange(false);
  };

  return (
    // The keyboard handler only adds Escape; everything it does is also a button.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <section ref={root} className={styles.frame} style={SIZES} aria-label={t('story.label')} data-layout={layout} data-open={open} onKeyDown={onKeyDown} {...focusHandlers}>
      <div className={styles.paper}>
        <div className={styles.edge} {...drag}>
          <Thread steps={steps} current={current} hidden={!open} onSelect={onSelect} />
          <button ref={toggle} type="button" className={styles.toggle} aria-expanded={open} aria-controls={id} aria-label={open ? t('story.fold') : undefined} title={open ? t('story.fold') : undefined} onClick={() => onOpenChange(!open)}>
            {!open && (
              <span key={prompt} className={styles.prompt}>
                {prompt}
                <span className="sr-only"> {t('story.unfold')}</span>
              </span>
            )}
            <Chevron />
          </button>
        </div>
        <div id={id} ref={scroller} className={styles.scroller} inert={!open}>
          {step && (
            <article key={step.id} className={styles.step} aria-labelledby={`${id}-title`}>
              <h2 id={`${id}-title`} ref={heading} tabIndex={-1}>
                {step.title}
              </h2>
              {step.content}
            </article>
          )}
        </div>
      </div>
      <p role="status" className="sr-only">
        {open ? step && t('story.now', { number: index + 1, title: step.title }) : prompt}
      </p>
    </section>
  );
}
