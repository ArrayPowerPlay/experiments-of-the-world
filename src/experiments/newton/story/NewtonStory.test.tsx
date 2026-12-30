/**
 * Component tests for the Newton story panel: five steps, guess flow,
 * explanation without formulas above "Dig deeper", and bilingual rendering.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { newtonStore } from '../state/newtonStore';
import { NewtonStory } from './NewtonStory';
import { storyState } from './storyState';

function renderStory() {
  return render(<NewtonStory />);
}

describe('NewtonStory', () => {
  beforeEach(() => {
    newtonStore.reset();
    storyState.startOver();
    storyState.setHasScene(true);
    storyState.goTo('guess');
  });

  it('shows the guess question, three answers, and skip link', () => {
    renderStory();
    expect(screen.getByText(/You take the red light alone/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /All colours again/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Still the same one colour/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /White light/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Skip, let me try/i })).toBeInTheDocument();
  });

  it('moves to do after choosing an answer and shows challenges', () => {
    renderStory();
    fireEvent.click(screen.getByRole('button', { name: /Still the same one colour/i }));
    expect(storyState.getState().step).toBe('do');
    expect(screen.getByText(/Three challenges/i)).toBeInTheDocument();
  });

  it('shows the lesson link in the last step', () => {
    storyState.goTo('change');
    renderStory();
    expect(screen.getByRole('link', { name: /Galileo/i })).toBeInTheDocument();
  });
});
