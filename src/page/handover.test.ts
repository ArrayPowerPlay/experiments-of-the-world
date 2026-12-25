/** Unit tests for the scene handover state machine between pages. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHandoverStore, HANDOVER_FADE_MS, HANDOVER_FRAMES, HANDOVER_TIMEOUT_MS } from './handover';

/** Creates a minimal canvas-like object whose toDataURL returns the given value or throws. */
function fakeCanvas(result: string | Error): HTMLCanvasElement {
  return {
    toDataURL: () => {
      if (result instanceof Error) throw result;
      return result;
    },
  } as unknown as HTMLCanvasElement;
}

/** The canvas of the arriving page. */
const NEXT_SCENE = {} as HTMLCanvasElement;

describe('createHandoverStore', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts idle with no image', () => {
    const store = createHandoverStore();
    expect(store.getState()).toEqual({ image: null, phase: 'idle', drawnFrames: 0 });
  });

  it('captures a picture and holds it until three frames are reported, then fades and clears', () => {
    const store = createHandoverStore();
    const listener = vi.fn();
    store.subscribe(listener);

    expect(store.captureScene(fakeCanvas('data:image/png;base64,abc'))).toBe(true);
    expect(store.getState()).toEqual({ image: 'data:image/png;base64,abc', phase: 'holding', drawnFrames: 0 });

    for (let i = 1; i < HANDOVER_FRAMES; i += 1) {
      store.reportSceneFrame(NEXT_SCENE);
      expect(store.getState().phase).toBe('holding');
      expect(store.getState().drawnFrames).toBe(i);
    }

    store.reportSceneFrame(NEXT_SCENE);
    expect(store.getState()).toEqual({ image: 'data:image/png;base64,abc', phase: 'fading', drawnFrames: HANDOVER_FRAMES });

    // Extra frames during fade do nothing.
    const callsAtFade = listener.mock.calls.length;
    store.reportSceneFrame(NEXT_SCENE);
    expect(listener).toHaveBeenCalledTimes(callsAtFade);

    vi.advanceTimersByTime(HANDOVER_FADE_MS - 1);
    expect(store.getState().phase).toBe('fading');

    vi.advanceTimersByTime(1);
    expect(store.getState()).toEqual({ image: null, phase: 'idle', drawnFrames: 0 });
  });

  it('does not count frames that the old scene still draws before it is taken away', () => {
    const store = createHandoverStore();
    const old = fakeCanvas('data:image/png;base64,abc');
    store.captureScene(old);
    for (let i = 0; i < 2 * HANDOVER_FRAMES; i += 1) store.reportSceneFrame(old);
    expect(store.getState()).toMatchObject({ phase: 'holding', drawnFrames: 0 });
  });

  it('gives up and clears after the timeout when frames never arrive', () => {
    const store = createHandoverStore();
    store.captureScene(fakeCanvas('data:image/png;base64,xyz'));
    store.reportSceneFrame(NEXT_SCENE);
    expect(store.getState().phase).toBe('holding');

    vi.advanceTimersByTime(HANDOVER_TIMEOUT_MS - 1);
    expect(store.getState().phase).toBe('holding');

    vi.advanceTimersByTime(1);
    expect(store.getState()).toEqual({ image: null, phase: 'idle', drawnFrames: 0 });
  });

  it('cancels the give-up timeout once fading starts', () => {
    const store = createHandoverStore();
    store.captureScene(fakeCanvas('data:image/png;base64,xyz'));
    for (let i = 0; i < HANDOVER_FRAMES; i += 1) store.reportSceneFrame(NEXT_SCENE);
    expect(store.getState().phase).toBe('fading');

    vi.advanceTimersByTime(HANDOVER_FADE_MS);
    expect(store.getState().phase).toBe('idle');

    // No extra notifications after the fade completes.
    const listener = vi.fn();
    store.subscribe(listener);
    vi.advanceTimersByTime(HANDOVER_TIMEOUT_MS);
    expect(listener).not.toHaveBeenCalled();
  });

  it('replaces a previous capture cleanly and resets timers', () => {
    const store = createHandoverStore();
    store.captureScene(fakeCanvas('data:image/png;base64,one'));
    vi.advanceTimersByTime(HANDOVER_TIMEOUT_MS / 2);
    store.reportSceneFrame(NEXT_SCENE);

    store.captureScene(fakeCanvas('data:image/png;base64,two'));
    expect(store.getState()).toEqual({ image: 'data:image/png;base64,two', phase: 'holding', drawnFrames: 0 });

    // The old timer must not clear the new capture early.
    vi.advanceTimersByTime(HANDOVER_TIMEOUT_MS / 2 + 10);
    expect(store.getState().phase).toBe('holding');
    expect(store.getState().image).toBe('data:image/png;base64,two');
  });

  it('returns false and stays idle if canvas capture fails or is empty', () => {
    const store = createHandoverStore();
    expect(store.captureScene(fakeCanvas(new Error('tainted')))).toBe(false);
    expect(store.getState().phase).toBe('idle');

    expect(store.captureScene(fakeCanvas('data:,'))).toBe(false);
    expect(store.getState().phase).toBe('idle');
  });

  it('clears immediately when clear is called', () => {
    const store = createHandoverStore();
    store.captureScene(fakeCanvas('data:image/png;base64,abc'));
    store.clear();
    expect(store.getState()).toEqual({ image: null, phase: 'idle', drawnFrames: 0 });
  });
});
