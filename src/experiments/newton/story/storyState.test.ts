/**
 * Tests for the Newton story state store.
 */
import { describe, expect, it, vi } from 'vitest';
import { createStoryState } from './storyState';

describe('createStoryState', () => {
  it('starts at guess with the panel open', () => {
    const store = createStoryState(() => {}, () => false);
    expect(store.getState().step).toBe('guess');
    expect(store.getState().open).toBe(true);
    expect(store.getState().guess).toBeNull();
  });

  it('advances to do after guessing when a scene exists, and closes sheet on small screens', () => {
    const desktop = createStoryState(() => {}, () => false);
    desktop.makeGuess('same');
    expect(desktop.getState().step).toBe('do');
    expect(desktop.getState().open).toBe(true);
    expect(desktop.getState().guess).toBe('same');

    const mobile = createStoryState(() => {}, () => true);
    mobile.skipGuess();
    expect(mobile.getState().step).toBe('do');
    expect(mobile.getState().open).toBe(false);
    expect(mobile.getState().skipped).toBe(true);
  });

  it('skips directly to explain when there is no 3D scene', () => {
    const store = createStoryState(() => {}, () => false);
    store.setHasScene(false);
    store.makeGuess('all');
    expect(store.getState().step).toBe('explain');
    expect(store.getState().open).toBe(true);
  });

  it('records challenges without duplicates and resets properly', () => {
    const resetLab = vi.fn();
    const store = createStoryState(resetLab, () => false);
    store.noteChallenges(['white']);
    store.noteChallenges(['white', 'single']);
    expect(store.getState().done).toEqual(['white', 'single']);

    store.startOver();
    expect(resetLab).toHaveBeenCalledTimes(1);
    expect(store.getState().done).toEqual([]);
    expect(store.getState().step).toBe('guess');
  });
});
