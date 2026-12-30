/**
 * Unit tests for the Young story panel state store.
 */
import { describe, expect, it, vi } from 'vitest';
import { createStoryState } from './storyState';

describe('Young storyState', () => {
  it('starts on the guess step and moves to do after guessing on desktop', () => {
    const store = createStoryState(undefined, () => false);
    expect(store.getState().step).toBe('guess');
    expect(store.getState().open).toBe(true);

    store.makeGuess('fringes');
    expect(store.getState().guess).toBe('fringes');
    expect(store.getState().step).toBe('do');
    expect(store.getState().open).toBe(true);
  });

  it('folds the sheet after guessing on phone and skips straight to explain without WebGL', () => {
    const phone = createStoryState(undefined, () => true);
    phone.skipGuess();
    expect(phone.getState().skipped).toBe(true);
    expect(phone.getState().open).toBe(false);

    const noGl = createStoryState(undefined, () => false);
    noGl.setHasScene(false);
    noGl.makeGuess('two');
    expect(noGl.getState().step).toBe('explain');
    expect(noGl.getState().open).toBe(true);
  });

  it('deduplicates completed challenges and calls reset callback on startOver', () => {
    const reset = vi.fn();
    const store = createStoryState(reset, () => false);
    store.noteChallenges(['vanish', 'vanish', 'widest']);
    expect(store.getState().done).toEqual(['vanish', 'widest']);

    store.goTo('story');
    store.startOver();
    expect(reset).toHaveBeenCalledTimes(1);
    expect(store.getState().done).toEqual([]);
    expect(store.getState().step).toBe('story');
  });
});
