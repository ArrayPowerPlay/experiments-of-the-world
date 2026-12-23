/**
 * Tests for remembered user preferences, including browsers that block storage.
 */
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPreference } from './preference.ts';

/** Builds a two-value preference whose default is "a". */
const makePreference = () =>
  createPreference({ key: 'test-pref', values: ['a', 'b'], detect: () => 'a' });

beforeEach(() => localStorage.clear());

describe('createPreference', () => {
  it('uses the detected value until one is chosen', () => {
    const preference = makePreference();
    expect(preference.get()).toBe('a');
    preference.set('b');
    expect(preference.get()).toBe('b');
    expect(localStorage.getItem('test-pref')).toBe('b');
  });

  it('ignores an unknown stored value', () => {
    localStorage.setItem('test-pref', 'nonsense');
    expect(makePreference().get()).toBe('a');
  });

  it('still works for the visit when storage is blocked', () => {
    const blocked = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    const preference = makePreference();
    preference.set('b');
    expect(preference.get()).toBe('b');
  });

  it('follows a change made in another browser tab', () => {
    const preference = makePreference();
    const { result } = renderHook(() => preference.use());
    act(() => {
      localStorage.setItem('test-pref', 'b');
      window.dispatchEvent(new StorageEvent('storage', { key: 'test-pref' }));
    });
    expect(result.current).toBe('b');
  });
});
