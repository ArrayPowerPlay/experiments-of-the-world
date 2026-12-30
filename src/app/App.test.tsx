/** Tests of the application shell: routing between home and experiments, language sync, home store updates, and missing WebGL. */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STOPS } from '../home/catalogue';
import { homeStore } from '../home/homeStore';
import { en } from '../i18n/en';
import { vi as vietnamese } from '../i18n/vi';
import { App } from './App';

vi.mock('../home/HomePage', () => ({
  HomePage: () => <h1>Home row</h1>,
}));

beforeEach(() => {
  localStorage.clear();
  window.location.hash = '';
  homeStore.standAt('eratosthenes');
});

/** Lazy pages are loaded on demand, which takes longer than the usual second while the whole suite is running. */
const LAZY = { timeout: 15_000 };

describe('App', () => {
  it('opens the home page at / and #/ and clears entering', async () => {
    homeStore.goTo(STOPS.findIndex((stop) => stop.opens === 'galileo'));
    homeStore.enter();
    expect(homeStore.getState().entering).toBe('galileo');

    render(<App />);
    expect(await screen.findByRole('heading', { level: 1, name: 'Home row' }, LAZY)).toBeInTheDocument();
    await waitFor(() => expect(homeStore.getState().entering).toBeNull());
  });

  it('explains missing WebGL and hides the tools on an experiment page, with a link back home', async () => {
    window.location.hash = '#/galileo';
    render(<App />);
    expect(await screen.findByRole('alert', {}, LAZY)).toHaveTextContent(en['site.noWebGL.title']);
    expect(screen.queryByRole('region', { name: en['lab.controls'] })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '#/');
  });

  it('switches the texts, the document language and the tab title together', async () => {
    window.location.hash = '#/galileo';
    render(<App />);
    await screen.findByRole('heading', { level: 1, name: en['galileo.title'] }, LAZY);
    await userEvent.click(screen.getByRole('button', { name: 'Tiếng Việt' }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(vietnamese['galileo.title']);
    expect(document.documentElement.lang).toBe('vi');
    expect(document.title).toContain(vietnamese['galileo.title']);
    expect(screen.getByRole('link', { name: 'Trang chủ' })).toHaveAttribute('href', '#/');
  });

  it('records the current experiment in homeStore and navigates between experiments', async () => {
    window.location.hash = '#/eratosthenes';
    render(<App />);
    expect(await screen.findByRole('heading', { level: 1 }, LAZY)).toHaveTextContent('Eratosthenes measures the Earth');
    expect(document.title).toContain('Eratosthenes measures the Earth');
    await waitFor(() => {
      expect(homeStore.getState().stop).toBe(STOPS.findIndex((stop) => stop.opens === 'eratosthenes'));
      expect(homeStore.getState().entering).toBeNull();
    });
    expect(screen.getByRole('alert')).toHaveTextContent(en['site.noWebGL.title']);

    await userEvent.click(screen.getByRole('button', { name: `2. ${en['lesson.do.title']}` }));
    await userEvent.click(screen.getByRole('link', { name: 'To Galileo and the falling objects' }));
    expect(await screen.findByRole('heading', { level: 1 }, LAZY)).toHaveTextContent(en['galileo.title']);
    await waitFor(() => {
      expect(homeStore.getState().stop).toBe(STOPS.findIndex((stop) => stop.opens === 'galileo'));
      expect(homeStore.getState().entering).toBeNull();
    });

    await userEvent.click(screen.getByRole('link', { name: 'Home' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Home row' }, LAZY)).toBeInTheDocument();
    await waitFor(() => {
      expect(homeStore.getState().stop).toBe(STOPS.findIndex((stop) => stop.opens === 'galileo'));
      expect(homeStore.getState().returning).toBe(true);
    });
  }, 2 * LAZY.timeout);
});
