/** Tests of the Eratosthenes story: every way a visitor can go through its five steps. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createStoryState, OTHER_DISTANCE, type StoryStore } from './storyState';

let story: StoryStore;
let isSheet: boolean;
const resetLab = vi.fn();

beforeEach(() => {
  isSheet = false;
  resetLab.mockClear();
  story = createStoryState(resetLab, () => isSheet);
});

const BEGINNING = { step: 'guess', open: true, guess: null, skipped: false, measured: false, firstDistance: null, done: [], hasScene: true };

describe('the usual way', () => {
  it('starts with the question, open', () => {
    expect(story.getState()).toEqual(BEGINNING);
  });

  it('goes from the guess to the scene to the explanation', () => {
    story.makeGuess('half');
    expect(story.getState()).toMatchObject({ step: 'do', guess: 'half', open: true, measured: false });
    story.noteMeasured(5000);
    expect(story.getState()).toMatchObject({ step: 'explain', guess: 'half', measured: true });
  });

  it('can be skipped, and a guess can still follow', () => {
    story.skipGuess();
    expect(story.getState()).toMatchObject({ step: 'do', guess: null, skipped: true });
    story.makeGuess('whole');
    expect(story.getState()).toMatchObject({ step: 'do', guess: 'whole', skipped: false });
  });

  it('accepts a measurement before any answer', () => {
    story.noteMeasured(5000);
    expect(story.getState()).toMatchObject({ step: 'explain', guess: null, skipped: false, measured: true });
  });

  it('lets the guess be changed later without touching the scene', () => {
    story.makeGuess('whole');
    story.noteMeasured(5000);
    story.goTo('guess');
    story.makeGuess('piece');
    expect(story.getState()).toMatchObject({ step: 'do', guess: 'piece', measured: true });
    expect(resetLab).not.toHaveBeenCalled();
  });
});

describe('a measurement', () => {
  it.each(['story', 'change'] as const)('does not call a reader away from "%s"', (step) => {
    story.goTo(step);
    story.noteMeasured(5000);
    expect(story.getState()).toMatchObject({ step, measured: true });
  });

  it('leads on only the first time: a new distance leaves the visitor where they are', () => {
    story.noteMeasured(5000);
    story.goTo('do');
    const listener = vi.fn();
    story.subscribe(listener);
    story.noteMeasured(5000);
    expect(story.getState().step).toBe('do');
    expect(listener).not.toHaveBeenCalled();
  });

  it.each([true, false])('leaves the paper as it is (open: %s)', (open) => {
    story.setOpen(open);
    story.noteMeasured(5000);
    expect(story.getState().open).toBe(open);
  });
});

describe('starting over', () => {
  it('resets the scene, forgets guess and measurement and asks again', () => {
    story.makeGuess('half');
    story.noteMeasured(5000);
    story.setOpen(false);
    story.startOver();
    expect(resetLab).toHaveBeenCalledTimes(1);
    expect(story.getState()).toEqual({ ...BEGINNING, open: false });
  });

  it('forgets a skipped question, and the next measurement explains again', () => {
    story.skipGuess();
    story.noteMeasured(5000);
    story.startOver();
    expect(story.getState().skipped).toBe(false);
    story.noteMeasured(5000);
    expect(story.getState().step).toBe('explain');
  });

  it.each(['story', 'change'] as const)('leaves a reader at "%s"', (step) => {
    story.goTo(step);
    story.startOver();
    expect(story.getState()).toMatchObject({ step, measured: false });
  });
});

describe('folding', () => {
  it('folds the sheet of a phone when the scene is needed, never the panel', () => {
    for (const act of [() => story.makeGuess('whole'), story.skipGuess]) {
      for (const sheet of [true, false]) {
        isSheet = sheet;
        story.goTo('guess');
        act();
        expect(story.getState().open).toBe(!sheet);
      }
    }
  });

  it('unfolds when a step is chosen', () => {
    story.setOpen(false);
    story.goTo('story');
    expect(story.getState()).toMatchObject({ step: 'story', open: true });
  });

  it('tells its listeners only about real changes', () => {
    const listener = vi.fn();
    const stop = story.subscribe(listener);
    story.setOpen(true);
    expect(listener).not.toHaveBeenCalled();
    story.setOpen(false);
    stop();
    story.setOpen(true);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('without a scene', () => {
  it('answers a guess or a skipped question at once, also on a phone', () => {
    isSheet = true;
    story.setHasScene(false);
    expect(story.getState().step).toBe('guess');
    story.makeGuess('half');
    expect(story.getState()).toMatchObject({ step: 'explain', open: true, guess: 'half', measured: false });
    story.goTo('guess');
    story.skipGuess();
    expect(story.getState()).toMatchObject({ step: 'explain', open: true, skipped: true });
  });

  it('goes on to the explanation when the scene breaks after the guess', () => {
    story.makeGuess('half');
    story.setHasScene(false);
    expect(story.getState()).toMatchObject({ step: 'explain', guess: 'half' });
  });
});

describe('the challenges', () => {
  it('ticks the first one with the first measurement', () => {
    story.noteMeasured(5000);
    expect(story.getState().done).toEqual(['noon']);
  });

  it('ticks the second one only for a clearly different distance', () => {
    story.noteMeasured(5000);
    story.noteMeasured(5000);
    story.noteMeasured(5000 + OTHER_DISTANCE - 1);
    expect(story.getState().done).toEqual(['noon']);
    story.noteMeasured(5000 - OTHER_DISTANCE);
    expect(story.getState().done).toEqual(['noon', 'again']);
  });

  it('ticks the third one when the flat Earth has failed, in any order and only once', () => {
    story.noteFlatFailed();
    story.noteFlatFailed();
    expect(story.getState()).toMatchObject({ done: ['flat'], step: 'guess', measured: false });
    story.noteMeasured(4000);
    expect(story.getState().done).toEqual(['flat', 'noon']);
  });

  it('forgets them after starting over', () => {
    story.noteMeasured(5000);
    story.noteFlatFailed();
    story.startOver();
    expect(story.getState()).toMatchObject({ done: [], firstDistance: null });
  });
});
