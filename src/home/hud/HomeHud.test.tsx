/** Component tests for the home page HUD: paper tag, timeline, list overlay, no-WebGL fallback, and entering fade. */
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STOPS } from '../catalogue';
import { homeStore } from '../homeStore';
import * as webgl from '../../lib/webgl';
import { HomePage } from '../HomePage';

vi.mock('../scene/HomeScene', () => ({
  default: () => <div data-testid="mock-scene" />,
}));

describe('HomePage HUD', () => {
  beforeEach(() => {
    window.localStorage.clear();
    homeStore.arrive();
    homeStore.goTo(0);
    vi.spyOn(webgl, 'supportsWebGL').mockReturnValue(true);
  });

  it('shows the active stop year, h2 title, question, and Step inside button', () => {
    render(<HomePage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Experiments of the World');
    const tag = screen.getByRole('region', { name: 'Selected experiment' });
    expect(within(tag).getByRole('heading', { level: 2 })).toHaveTextContent(STOPS[0]!.title.en);
    expect(within(tag).getByText(STOPS[0]!.when.en)).toBeInTheDocument();
    expect(within(tag).getByText(STOPS[0]!.question.en)).toBeInTheDocument();
    expect(within(tag).getByRole('button', { name: 'Step inside' })).toBeEnabled();
  });

  it('moves along the timeline with pegs and previous/next buttons', async () => {
    const user = userEvent.setup();
    render(<HomePage />);
    const nav = screen.getByRole('navigation', { name: 'Timeline of experiments' });
    const prev = within(nav).getByRole('button', { name: 'Previous experiment' });
    const next = within(nav).getByRole('button', { name: 'Next experiment' });
    expect(prev).toBeDisabled();
    expect(next).toBeEnabled();

    await user.click(next);
    expect(homeStore.getState().stop).toBe(1);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(STOPS[1]!.title.en);
    expect(prev).toBeEnabled();

    const pegs = within(nav).getAllByRole('button').slice(1, -1);
    expect(pegs).toHaveLength(STOPS.length);
    await user.click(pegs[2]!);
    expect(homeStore.getState().stop).toBe(2);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(STOPS[2]!.title.en);
    expect(screen.getByRole('button', { name: 'Step inside' })).toBeEnabled();
    await user.click(pegs[3]!);
    expect(homeStore.getState().stop).toBe(3);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(STOPS[3]!.title.en);
    expect(screen.getByRole('button', { name: 'Step inside' })).toBeEnabled();
    await user.click(pegs[4]!);
    expect(homeStore.getState().stop).toBe(4);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(STOPS[4]!.title.en);
    expect(screen.getByRole('button', { name: 'Step inside' })).toBeEnabled();
    await user.click(pegs[5]!);
    expect(homeStore.getState().stop).toBe(5);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(STOPS[5]!.title.en);
    expect(screen.getByRole('button', { name: 'Step inside' })).toBeEnabled();
  });

  it('starts entering when clicking Step inside and fades the HUD while entering', async () => {
    const user = userEvent.setup();
    render(<HomePage />);
    await user.click(screen.getByRole('button', { name: 'Step inside' }));
    expect(homeStore.getState().entering).toBe('eratosthenes');
    expect(screen.getByRole('navigation').closest('[data-entering="true"]')).toBeInTheDocument();
  });

  it('opens the accessible text list with real links and closes on Escape', async () => {
    const user = userEvent.setup();
    render(<HomePage />);
    await user.click(screen.getByRole('button', { name: 'All experiments' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('link', { name: /Eratosthenes/i })).toHaveAttribute('href', '#/eratosthenes');
    expect(within(dialog).getByRole('link', { name: /Galileo/i })).toHaveAttribute('href', '#/galileo');
    expect(within(dialog).getByRole('link', { name: /Newton/i })).toHaveAttribute('href', '#/newton');
    expect(within(dialog).getByRole('link', { name: /Young/i })).toHaveAttribute('href', '#/young');
    expect(within(dialog).getByRole('link', { name: /Mendel/i })).toHaveAttribute('href', '#/mendel');
    expect(within(dialog).getByRole('link', { name: /Rutherford/i })).toHaveAttribute('href', '#/rutherford');

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows the standalone experiment list when WebGL is missing', () => {
    vi.spyOn(webgl, 'supportsWebGL').mockReturnValue(false);
    render(<HomePage />);
    expect(screen.queryByTestId('mock-scene')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Eratosthenes/i })).toHaveAttribute('href', '#/eratosthenes');
    expect(screen.getByRole('link', { name: /Galileo/i })).toHaveAttribute('href', '#/galileo');
    expect(screen.queryByRole('navigation', { name: 'Timeline of experiments' })).not.toBeInTheDocument();
  });

  it('switches texts to Vietnamese when the language button is pressed', async () => {
    const user = userEvent.setup();
    render(<HomePage />);
    await user.click(screen.getByRole('button', { name: 'Tiếng Việt' }));
    act(() => { homeStore.goTo(4); });
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(STOPS[4]!.title.vi);
    expect(screen.getByRole('button', { name: 'Bước vào' })).toBeEnabled();
    act(() => { homeStore.goTo(5); });
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(STOPS[5]!.title.vi);
    expect(screen.getByRole('button', { name: 'Bước vào' })).toBeEnabled();
  });
});
