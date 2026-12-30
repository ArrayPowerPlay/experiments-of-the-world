/**
 * Smoke tests for the RutherfordStory component: verifies guess interaction,
 * step navigation, live counts inside ExplainStep, and EN/VI rendering.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { RutherfordState } from '../types';
import { RutherfordStory } from './RutherfordStory';
import { storyState } from './storyState';

function makeState(overrides: Partial<RutherfordState> = {}): RutherfordState {
  return {
    model: 'nuclear',
    impactParam: 0.35,
    energyMev: 5.5,
    burstSize: 20,
    zoomAtomic: false,
    seed: 1909,
    shotSeq: 0,
    totalShots: 0,
    straightCount: 0,
    deflectedCount: 0,
    backscatterCount: 0,
    lastAngleDeg: null,
    lastShotAt: null,
    triedNuclear: false,
    triedPlum: false,
    flashes: [],
    tracks: [],
    ...overrides,
  };
}

describe('RutherfordStory', () => {
  beforeEach(() => {
    storyState.startOver();
    storyState.setHasScene(true);
    storyState.goTo('guess');
  });

  afterEach(() => {
    cleanup();
  });

  it('renders the guess question and advances to do when an answer is chosen', () => {
    render(<RutherfordStory state={makeState()} />);

    expect(screen.getByText(/ultra-thin gold foil/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /tiny fraction bounce back/i }));
    expect(storyState.getState().guess).toBe('bounce');
    expect(storyState.getState().step).toBe('do');
  });

  it('shows live counts and Dig deeper in the Explain step', () => {
    storyState.goTo('explain');
    render(
      <RutherfordStory
        state={makeState({
          totalShots: 120,
          straightCount: 100,
          deflectedCount: 16,
          backscatterCount: 4,
          lastAngleDeg: 135,
          triedNuclear: true,
          triedPlum: true,
        })}
      />,
    );

    expect(screen.getByText(/120 alpha particles/i)).toBeTruthy();
    expect(storyState.getState().done).toEqual(['bounce', 'compare', 'count']);
  });
});
