/** Tests of the Eratosthenes story as a visitor meets it: guess, noon, explanation, other distances, starting over. */
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { en } from '../../../i18n/en';
import { formatRoute } from '../../../router/routes';
import { explainMeasurement } from '../content/explain';
import { CHANGED_WORLD, TRUE_STORY } from '../content/story';
import { hands } from '../scene/hands/hands';
import { eraStore } from '../state/labStore';
import { storyState } from '../state/storyState';
import { ERA_TEXTS } from '../texts';
import { EraStory } from './EraStory';
import { CHALLENGES, STORY_TEXTS } from './texts';

/** Longer than the count around the Earth, in frames of 0.1 s. */
const COUNT_FRAMES = 70;

/** Lets the model run for some frames and the texts look at it again. */
function run(frames = 1) {
  act(() => {
    for (let i = 0; i < frames; i += 1) {
      eraStore.advance(0.1);
      hands.step(0.1);
    }
    vi.advanceTimersByTime(200);
  });
}

/** Puts the sun straight above the well. */
function findNoon() {
  act(() => hands.put('sun', 0));
}

const user = userEvent.setup();
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const heading = (name: string) => screen.getByRole('heading', { name });
const paper = () => document.querySelector('[aria-expanded]')!;
/** Text on the page, whatever spaces join a number to its unit. */
const pageText = () => document.body.textContent.replaceAll('\u00a0', ' ');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  localStorage.clear();
  Object.assign(window, { innerWidth: 1440, innerHeight: 900 });
  storyState.setHasScene(true);
  storyState.goTo('guess');
  storyState.startOver();
  for (let i = 0; i < 100; i += 1) hands.step(0.1);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the usual way', () => {
  it('asks, takes the guess and says what to do', async () => {
    render(<EraStory />);
    expect(screen.getByRole('group', { name: STORY_TEXTS.question.en })).toBeInTheDocument();
    await user.click(button(STORY_TEXTS.half.en));
    expect(heading(en['lesson.do.title'])).toBeInTheDocument();
    expect(pageText()).toContain(`${en['lesson.do.yourGuess']} ${STORY_TEXTS.half.en}`);
    expect(pageText()).toContain(ERA_TEXTS.promptStart.en);
  });

  it('keeps the answer pressed when the visitor comes back to it', async () => {
    render(<EraStory />);
    await user.click(button(STORY_TEXTS.whole.en));
    await user.click(button(`1. ${en['lesson.guess.title']}`));
    expect(button(STORY_TEXTS.whole.en)).toHaveAttribute('aria-pressed', 'true');
    expect(button(STORY_TEXTS.piece.en)).toHaveAttribute('aria-pressed', 'false');
  });

  it('can be skipped', async () => {
    render(<EraStory />);
    await user.click(button(STORY_TEXTS.skip.en));
    expect(heading(en['lesson.do.title'])).toBeInTheDocument();
    expect(screen.queryByText(en['lesson.do.yourGuess'])).not.toBeInTheDocument();
  });

  it('explains when the count has ended, not before, with the visitor\u2019s guess and numbers', async () => {
    render(<EraStory />);
    await user.click(button(STORY_TEXTS.whole.en));
    findNoon();
    run(5);
    expect(heading(en['lesson.do.title'])).toBeInTheDocument();
    run(COUNT_FRAMES);
    expect(heading(en['lesson.explain.title'])).toBeInTheDocument();
    expect(pageText()).toContain('5,000 × 50 = 250,000 stadia around the Earth');
    const { paragraphs, question, answer } = explainMeasurement(5000, 'whole', 'en');
    for (const text of [...paragraphs, question, answer]) expect(pageText()).toContain(text.replaceAll('\u00a0', ' '));
  });

  it('follows another distance while the explanation is open', () => {
    render(<EraStory />);
    findNoon();
    run(COUNT_FRAMES);
    act(() => hands.put('city', 3000));
    run(COUNT_FRAMES);
    expect(heading(en['lesson.explain.title'])).toBeInTheDocument();
    expect(pageText()).toContain('3,000 × 83.3 ≈ 250,000 stadia around the Earth');
    expect(pageText()).toContain(explainMeasurement(3000, null, 'en').paragraphs[0]!.replaceAll('\u00a0', ' '));
  });

  it('shows the way back to the explanation when the guess was changed after measuring', async () => {
    render(<EraStory />);
    findNoon();
    run(COUNT_FRAMES);
    await user.click(button(`1. ${en['lesson.guess.title']}`));
    await user.click(button(STORY_TEXTS.piece.en));
    await user.click(button(`Read on: ${en['lesson.explain.title']}`));
    expect(heading(en['lesson.explain.title'])).toBeInTheDocument();
  });
});

describe('at any time', () => {
  it('sends an early reader of the explanation back to the scene', async () => {
    render(<EraStory />);
    await user.click(button(`3. ${en['lesson.explain.title']}`));
    expect(screen.getByText(STORY_TEXTS.notMeasured.en)).toBeInTheDocument();
    await user.click(button(en['lesson.do.title']));
    expect(heading(en['lesson.do.title'])).toBeInTheDocument();
  });

  it('reads on from the explanation to the end', async () => {
    render(<EraStory />);
    act(() => storyState.goTo('explain'));
    await user.click(button(`Read on: ${en['lesson.story.title']}`));
    expect(pageText()).toContain(TRUE_STORY[0]!.text.en);
    await user.click(button(`Read on: ${en['lesson.change.title']}`));
    expect(pageText()).toContain(CHANGED_WORLD[0]!.text.en);
  });

  it('asks again after starting over', () => {
    render(<EraStory />);
    act(() => storyState.makeGuess('half'));
    findNoon();
    run(COUNT_FRAMES);
    act(() => storyState.startOver());
    run(30);
    expect(heading(en['lesson.guess.title'])).toBeInTheDocument();
    expect(button(STORY_TEXTS.half.en)).toHaveAttribute('aria-pressed', 'false');
  });

  it('keeps the way to Galileo in the second step', () => {
    render(<EraStory />);
    act(() => storyState.goTo('do'));
    expect(screen.getByRole('link', { name: STORY_TEXTS.toGalileo.en })).toHaveAttribute('href', formatRoute({ page: 'galileo' }));
    act(() => storyState.goTo('change'));
    expect(screen.getByRole('link', { name: STORY_TEXTS.toGalileo.en })).toBeInTheDocument();
  });
});

describe('the challenges', () => {
  /** The challenges on the page that carry the stamp. */
  const stamped = () => screen.getAllByRole('listitem').filter((item) => item.dataset['done'] === 'true').map((item) => item.dataset['challenge']);

  it('recognises each one when it is done in the scene', () => {
    render(<EraStory />);
    act(() => storyState.goTo('do'));
    expect(stamped()).toEqual([]);
    findNoon();
    run(COUNT_FRAMES);
    expect(stamped()).toEqual(['noon']);
    expect(pageText()).toContain(CHALLENGES.noon.found.en);
    act(() => hands.put('city', 3000));
    run(3);
    expect(stamped()).toEqual(['noon']);
    run(COUNT_FRAMES);
    expect(stamped()).toEqual(['noon', 'again']);
    act(() => { eraStore.setFlat(true); eraStore.setThird(true); });
    run(COUNT_FRAMES);
    expect(stamped()).toEqual(['noon', 'again', 'flat']);
    expect(pageText()).toContain(CHALLENGES.flat.found.en);
  });

  it('does not count a flat Earth without the third city', () => {
    render(<EraStory />);
    act(() => { storyState.goTo('do'); eraStore.setFlat(true); });
    findNoon();
    run(COUNT_FRAMES);
    expect(stamped()).toEqual(['noon']);
  });
});

describe('the folded paper', () => {
  it('shows the question, then what to do, then the title of what is being read', () => {
    render(<EraStory />);
    act(() => storyState.setOpen(false));
    expect(paper()).toHaveTextContent(STORY_TEXTS.promptGuess.en);
    act(() => { storyState.skipGuess(); storyState.setOpen(false); });
    expect(paper()).toHaveTextContent(ERA_TEXTS.promptStart.en);
    findNoon();
    run(COUNT_FRAMES);
    expect(paper()).toHaveAttribute('aria-expanded', 'false');
    expect(paper()).toHaveTextContent('5,000 × 50 = 250,000 stadia');
    act(() => { storyState.goTo('story'); storyState.setOpen(false); });
    expect(paper()).toHaveTextContent(en['lesson.story.title']);
  });

  it('folds on a phone after the guess, and has a button for it', async () => {
    Object.assign(window, { innerWidth: 390, innerHeight: 844 });
    render(<EraStory />);
    await user.click(button(STORY_TEXTS.whole.en));
    expect(paper()).toHaveAttribute('aria-expanded', 'false');
    act(() => storyState.goTo('do'));
    await user.click(button(STORY_TEXTS.show.en));
    expect(paper()).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('without a scene', () => {
  it('explains at once with 5,000 stadia and never asks to drag anything', async () => {
    act(() => storyState.setHasScene(false));
    render(<EraStory />);
    await user.click(button(STORY_TEXTS.half.en));
    expect(pageText()).toContain('5,000 × 50 = 250,000 stadia around the Earth');
    expect(pageText()).toContain(explainMeasurement(5000, 'half', 'en').answer);
    expect(pageText()).not.toContain(ERA_TEXTS.promptStart.en);
    act(() => storyState.goTo('do'));
    expect(screen.getByText(STORY_TEXTS.noScene.en)).toBeInTheDocument();
  });
});
