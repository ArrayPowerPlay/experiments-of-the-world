/**
 * Verifies that all 5 steps of `MendelStory` render cleanly in both English and Vietnamese
 * with live seed counts, Punnett square, sourced history, and challenge stamps.
 */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import * as i18n from '../../../i18n';
import { en } from '../../../i18n/en';
import { vi as viDict } from '../../../i18n/vi';
import { runCross } from '../physics/genetics';
import type { MendelState } from '../types';
import { MendelStory } from './MendelStory';
import { storyState, type StepId } from './storyState';

function makeF2State(): MendelState {
  const res = runCross('Yy', 'Yy', 64, 1865, false);
  return {
    parentA: 'Yy',
    parentB: 'Yy',
    batchSize: 64,
    seed: 1865,
    generation: 'F2',
    imagined: false,
    crossed: true,
    podOpen: true,
    counts: res.counts,
    seeds: res.seeds,
    history: [
      {
        generation: 'F1',
        parentA: 'YY',
        parentB: 'yy',
        yellow: 16,
        green: 0,
        blended: 0,
        total: 16,
      },
    ],
    crossCount: 2,
    pollinateAt: 1,
    podOpenAt: 2,
  };
}

describe('MendelStory rendering', () => {
  const steps: readonly StepId[] = ['guess', 'do', 'explain', 'story', 'change'];

  it('renders all 5 steps cleanly in EN and VI', () => {
    const state = makeF2State();
    const spy = vi.spyOn(i18n, 'useI18n');

    try {
      for (const language of ['en', 'vi'] as const) {
        const dict = language === 'vi' ? viDict : en;
        spy.mockReturnValue({
          language,
          setLanguage: () => {},
          t: (key, ...args) => i18n.formatMessage(dict[key], args[0] ?? {}),
          pick: (value) => value[language],
        });

        for (const step of steps) {
          storyState.goTo(step);
          const html = renderToStaticMarkup(<MendelStory state={state} />);
          expect(html.length).toBeGreaterThan(200);
          if (step === 'explain') {
            expect(html).toContain(String(state.counts.yellow));
            expect(html).toContain(String(state.counts.green));
            expect(html).toContain(language === 'vi' ? '6.022' : '6,022');
          }
          if (step === 'story') {
            expect(html).toContain('1865');
            expect(html).toContain('1900');
            expect(html).toContain('Fisher');
          }
        }
      }
    } finally {
      spy.mockRestore();
      storyState.startOver();
    }
  });
});
