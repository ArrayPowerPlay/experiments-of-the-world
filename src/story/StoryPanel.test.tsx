/** Tests of the story frame: steps, folding by button, keyboard and finger, and the reader's place. */
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { StoryPanel } from './StoryPanel';
import { settlesOpen } from './useSheetDrag';

const STEPS = [
  { id: 'a', title: 'First', content: <button type="button">Inside first</button> },
  { id: 'b', title: 'Second', content: <p>Text of second</p> },
];

/** A story that remembers its own state, as an experiment would. */
function Story() {
  const [current, setCurrent] = useState('a');
  const [open, setOpen] = useState(true);
  return (
    <>
      <StoryPanel steps={STEPS} current={current} open={open} prompt="Now do it" onSelect={setCurrent} onOpenChange={setOpen} />
      <button type="button" onClick={() => setCurrent('b')}>outside</button>
    </>
  );
}

/** Gives the window a size; the layout follows from it. */
function resize(width: number, height: number) {
  Object.assign(window, { innerWidth: width, innerHeight: height });
  fireEvent(window, new Event('resize'));
}

/** The fold button in either state. */
const toggle = () => document.querySelector<HTMLButtonElement>('[aria-expanded]')!;

beforeEach(() => {
  localStorage.clear();
  resize(1440, 900);
});

describe('StoryPanel', () => {
  it('shows the current step and opens another one', async () => {
    render(<Story />);
    expect(screen.getByRole('heading', { name: 'First' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '2. Second' }));
    expect(screen.getByText('Text of second')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '2. Second' })).toHaveAttribute('aria-current', 'step');
  });

  it('folds to the prompt and unfolds again, on the same button', async () => {
    render(<Story />);
    const button = screen.getByRole('button', { name: en['story.fold'] });
    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveTextContent('Now do it');
    expect(button).toHaveFocus();
    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
  });

  it('folds with Escape and hands the focus to the fold button', async () => {
    render(<Story />);
    screen.getByRole('button', { name: 'Inside first' }).focus();
    await userEvent.keyboard('{Escape}');
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    expect(toggle()).toHaveFocus();
  });

  it('never takes the focus from the rest of the page', async () => {
    render(<Story />);
    await userEvent.click(screen.getByRole('button', { name: 'outside' }));
    expect(screen.getByRole('heading', { name: 'Second' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'outside' })).toHaveFocus();
  });

  it('tells the tool bar how much room the folded sheet takes', () => {
    render(<Story />);
    const strip = () => document.documentElement.style.getPropertyValue('--story-strip');
    expect(strip()).toBe('0px');
    resize(390, 844);
    expect(strip()).toContain('52px');
  });
});

describe('dragging the sheet', () => {
  it('goes to the nearer end, unless it was flicked', () => {
    expect(settlesOpen(100, 400, 0)).toBe(true);
    expect(settlesOpen(300, 400, 0)).toBe(false);
    expect(settlesOpen(100, 400, 1)).toBe(false);
    expect(settlesOpen(300, 400, -1)).toBe(true);
  });

  it('folds when pulled down far enough, and the click after the drag does nothing', () => {
    resize(390, 844);
    render(<Story />);
    const edge = toggle().parentElement!;
    const frame = edge.closest('section')!;
    edge.setPointerCapture = () => undefined;
    Object.defineProperty(frame, 'offsetHeight', { value: 440 });
    Object.defineProperty(edge, 'offsetHeight', { value: 52 });
    fireEvent.pointerDown(edge, { pointerId: 1, button: 0, clientY: 400 });
    fireEvent.pointerMove(edge, { pointerId: 1, clientY: 700 });
    expect(frame.style.transform).toBe('translateY(300px)');
    fireEvent.pointerUp(edge, { pointerId: 1, clientY: 700 });
    fireEvent.click(toggle());
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    expect(frame.style.transform).toBe('');
  });

  it('leaves a press without movement to the button', async () => {
    resize(390, 844);
    render(<Story />);
    await userEvent.click(toggle());
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
  });
});
