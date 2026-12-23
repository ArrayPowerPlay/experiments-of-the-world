/** Tests of the shell in a browser without WebGL, which is what jsdom is. */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { vi as vietnamese } from '../i18n/vi';
import { App } from './App';

beforeEach(() => localStorage.clear());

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
});
