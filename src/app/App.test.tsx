/** Tests of the shell in a browser without WebGL, which is what jsdom is. */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { vi as vietnamese } from '../i18n/vi';
import { App } from './App';

beforeEach(() => {
  localStorage.clear();
  window.location.hash = '';
});

/** The page of an experiment is loaded on demand, which takes longer than the usual second while the whole suite is running. */
const LAZY = { timeout: 15_000 };

describe('App', () => {
  it('explains missing WebGL and hides the tools that would do nothing', () => {
    render(<App />);
    expect(screen.getByRole('alert')).toHaveTextContent(en['site.noWebGL.title']);
    expect(screen.queryByRole('region', { name: en['lab.controls'] })).not.toBeInTheDocument();
  });

  it('switches the texts, the document language and the tab title together', async () => {
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: 'Tiếng Việt' }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(vietnamese['galileo.title']);
    expect(document.documentElement.lang).toBe('vi');
    expect(document.title).toContain(vietnamese['galileo.title']);
  });

  it('shows the second experiment at its own address, with a way back to Galileo', async () => {
    window.location.hash = '#/eratosthenes';
    render(<App />);
    expect(await screen.findByRole('heading', { level: 1 }, LAZY)).toHaveTextContent('Eratosthenes measures the Earth');
    expect(document.title).toContain('Eratosthenes measures the Earth');
    expect(screen.getByRole('alert')).toHaveTextContent(en['site.noWebGL.title']);
    await userEvent.click(screen.getByRole('button', { name: `2. ${en['lesson.do.title']}` }));
    await userEvent.click(screen.getByRole('link', { name: 'To Galileo and the falling objects' }));
    expect(await screen.findByRole('heading', { level: 1 }, LAZY)).toHaveTextContent(en['galileo.title']);
  }, 2 * LAZY.timeout);
});
