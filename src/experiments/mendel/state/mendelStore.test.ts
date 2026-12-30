/**
 * Unit tests for the Mendel and the Peas store (`mendelStore.ts`).
 */
import { describe, expect, it, vi } from 'vitest';
import { createMendelStore } from './mendelStore';

describe('mendelStore', () => {
  it('starts in F1 YY x yy real genetics mode, not yet crossed', () => {
    const store = createMendelStore();
    const state = store.getState();
    expect(state.parentA).toBe('YY');
    expect(state.parentB).toBe('yy');
    expect(state.batchSize).toBe(16);
    expect(state.seed).toBe(1865);
    expect(state.generation).toBe('F1');
    expect(state.imagined).toBe(false);
    expect(state.crossed).toBe(false);
    expect(state.podOpen).toBe(false);
    expect(state.counts.total).toBe(0);
    expect(state.history).toHaveLength(0);
    expect(state.pollinateAt).toBeNull();
    expect(state.podOpenAt).toBeNull();
  });

  it('pollinates F1 YY x yy producing all yellow seeds and then opens the pod', () => {
    const store = createMendelStore();
    const listener = vi.fn();
    store.subscribe(listener);

    store.advance(0.05);
    store.pollinate();
    const afterPollinate = store.getState();
    expect(afterPollinate.crossed).toBe(true);
    expect(afterPollinate.podOpen).toBe(false);
    expect(afterPollinate.counts).toEqual({ yellow: 16, green: 0, blended: 0, total: 16 });
    expect(afterPollinate.crossCount).toBe(1);
    expect(afterPollinate.pollinateAt).toBeCloseTo(0.05, 5);
    expect(afterPollinate.podOpenAt).toBeNull();

    store.advance(0.05);
    store.openPod();
    const afterOpen = store.getState();
    expect(afterOpen.podOpen).toBe(true);
    expect(afterOpen.podOpenAt).toBeCloseTo(0.1, 5);
    expect(afterOpen.history).toHaveLength(1);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('auto-pollinates when openPod is called before pollinate', () => {
    const store = createMendelStore();
    store.openPod();
    const state = store.getState();
    expect(state.crossed).toBe(true);
    expect(state.podOpen).toBe(true);
    expect(state.counts.yellow).toBe(16);
    expect(state.history).toHaveLength(1);
  });

  it('crossNextGeneration breeds F2 (Yy x Yy) with green seeds reappearing', () => {
    const store = createMendelStore();
    store.setBatchSize(64);
    store.crossNextGeneration();
    const state = store.getState();
    expect(state.generation).toBe('F2');
    expect(state.parentA).toBe('Yy');
    expect(state.parentB).toBe('Yy');
    expect(state.crossed).toBe(true);
    expect(state.podOpen).toBe(true);
    expect(state.counts.total).toBe(64);
    expect(state.counts.green).toBeGreaterThan(0);
    expect(state.counts.yellow).toBeGreaterThan(state.counts.green);
    expect(state.history).toHaveLength(1);
  });

  it('relabels existing seeds when toggling imagined blending-paint mode', () => {
    const store = createMendelStore();
    store.pollinate();
    expect(store.getState().counts).toEqual({ yellow: 16, green: 0, blended: 0, total: 16 });

    store.setImagined(true);
    expect(store.getState().counts).toEqual({ yellow: 0, green: 0, blended: 16, total: 16 });

    store.setImagined(false);
    expect(store.getState().counts).toEqual({ yellow: 16, green: 0, blended: 0, total: 16 });
  });

  it('supports speed, pause, and reset cleanly', () => {
    const store = createMendelStore();
    store.setSpeed(2);
    store.advance(0.05);
    expect(store.now()).toBeCloseTo(0.1, 5);

    store.setPaused(true);
    store.advance(0.05);
    expect(store.now()).toBeCloseTo(0.1, 5);

    store.pollinate();
    store.reset();
    const state = store.getState();
    expect(state.crossed).toBe(false);
    expect(state.counts.total).toBe(0);
    expect(store.rate()).toBe(1);
  });
});
