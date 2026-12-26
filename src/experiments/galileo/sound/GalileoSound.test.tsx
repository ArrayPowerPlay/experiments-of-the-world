/** Tests that a remembered "on" really gives sound: browsers allow it only after the visitor has touched the page. */
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { audioSession, soundPreference } from '../../../lab/sound';
import { GalileoSound } from './GalileoSound';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  soundPreference.set('off');
});

it('waits for the first touch of the page when sound was left on at the last visit', () => {
  const unlock = vi.spyOn(audioSession, 'unlock').mockReturnValue(null);
  soundPreference.set('on');
  render(<GalileoSound />);
  expect(unlock).not.toHaveBeenCalled();
  fireEvent.pointerUp(window);
  expect(unlock).toHaveBeenCalledTimes(1);
});

it('listens for nothing while sound is off', () => {
  const unlock = vi.spyOn(audioSession, 'unlock').mockReturnValue(null);
  render(<GalileoSound />);
  fireEvent.pointerUp(window);
  expect(unlock).not.toHaveBeenCalled();
});
