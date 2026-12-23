/**
 * Shared unit-test setup: adds DOM matchers, fills in browser features that jsdom lacks,
 * and unmounts rendered components after each test.
 */
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

/** jsdom has no matchMedia. This stand-in never matches, which means a wide screen. */
window.matchMedia = () => Object.assign(new EventTarget(), { matches: false }) as unknown as MediaQueryList;

afterEach(() => {
  cleanup();
});
