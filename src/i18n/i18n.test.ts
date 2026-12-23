/**
 * Tests for the interface texts: both languages must stay complete and in step.
 */
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { en } from './en';
import { formatMessage, LANGUAGE_STORAGE_KEY, useI18n } from './index';
import { vi as vietnamese } from './vi';

/** Returns the sorted `{placeholder}` names used in a message. */
function placeholders(message: string): string[] {
  return [...message.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? '').sort();
}

/** Makes the browser report the given preferred language. */
function setBrowserLanguage(tag: string) {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue(tag);
}

beforeEach(() => localStorage.clear());

describe('interface texts', () => {
  it('has the same keys in both languages', () => {
    expect(Object.keys(vietnamese).sort()).toEqual(Object.keys(en).sort());
  });

  it.each(Object.keys(en) as (keyof typeof en)[])('%s is filled in with matching placeholders', (key) => {
    expect(en[key].trim()).not.toBe('');
    expect(vietnamese[key].trim()).not.toBe('');
    expect(placeholders(vietnamese[key])).toEqual(placeholders(en[key]));
  });
});

describe('formatMessage', () => {
  it('fills in every occurrence of each placeholder', () => {
    expect(formatMessage('{a} of {b}, {a}', { a: 1, b: 'ten' })).toBe('1 of ten, 1');
  });

  it('keeps a placeholder that has no value, so the mistake is visible', () => {
    expect(formatMessage('Hi {name}', {})).toBe('Hi {name}');
  });
});

describe('useI18n', () => {
  it.each([
    ['vi', 'vi'],
    ['vi-VN', 'vi'],
    ['en-GB', 'en'],
    ['fr-FR', 'en'],
    ['vie-x', 'en'],
  ])('starts a %s browser in %s', (tag, expected) => {
    setBrowserLanguage(tag);
    expect(renderHook(() => useI18n()).result.current.language).toBe(expected);
  });

  it('switches texts and data together, and remembers the choice over the browser language', () => {
    setBrowserLanguage('en-US');
    const { result } = renderHook(() => useI18n());
    expect(result.current.t('lab.cut')).toBe(en['lab.cut']);

    act(() => result.current.setLanguage('vi'));

    expect(result.current.t('lab.cut')).toBe(vietnamese['lab.cut']);
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('vi');
    expect(renderHook(() => useI18n()).result.current.language).toBe('vi');
  });
});
