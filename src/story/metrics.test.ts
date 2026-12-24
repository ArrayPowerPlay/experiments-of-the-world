/** Tests for the choice between the panel beside the scene and the sheet from below. */
import { describe, expect, it } from 'vitest';
import { storyLayout } from './metrics';

describe('storyLayout', () => {
  it.each([
    [1440, 900, 'panel'],
    [1280, 720, 'panel'],
    [1024, 768, 'panel'],
    [768, 1024, 'sheet'],
    [844, 390, 'sheet'],
    [1180, 500, 'sheet'],
    [390, 844, 'sheet'],
    [360, 640, 'sheet'],
  ] as const)('%i x %i has a %s', (width, height, expected) => {
    expect(storyLayout({ width, height })).toBe(expected);
  });
});
