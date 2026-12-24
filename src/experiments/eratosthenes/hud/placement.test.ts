/**
 * Tests for the Eratosthenes story prompt helper and the angle label clamping helper.
 */
import { describe, expect, it } from 'vitest';
import { ERA_TEXTS } from '../texts';
import { clampLabelPosition, sunZeroShare } from '../hud/placement';
import { promptKindOf } from '../story/usePrompt';

describe('promptKindOf', () => {
  it('follows the priority order of the lesson states', () => {
    expect(promptKindOf({ flat: true, third: true, counted: true, atNoon: true })).toBe('flatThree');
    expect(promptKindOf({ flat: true, third: false, counted: true, atNoon: true })).toBe('flatTwo');
    expect(promptKindOf({ flat: false, third: false, counted: true, atNoon: true })).toBe('result');
    expect(promptKindOf({ flat: false, third: false, counted: false, atNoon: true })).toBe('noon');
    expect(promptKindOf({ flat: false, third: false, counted: false, atNoon: false })).toBe('start');
  });
});

describe('sunZeroShare', () => {
  it('places midsummer (0°) at the exact proportional spot on the slider track', () => {
    expect(sunZeroShare(-30, 10)).toBeCloseTo(0.75, 10);
    expect(sunZeroShare(-4, 10)).toBeCloseTo(4 / 14, 10);
  });
});

describe('clampLabelPosition', () => {
  it('keeps labels clear of header, tools, and side edges', () => {
    const size = { width: 390, height: 844 };
    const insets = { top: 114, right: 10, bottom: 260, left: 10 };
    const topLeft = clampLabelPosition({ x: 5, y: 10 }, { width: 64, height: 28 }, size, insets);
    expect(topLeft.x - 64 / 2).toBeGreaterThanOrEqual(insets.left);
    expect(topLeft.y - 28 / 2).toBeGreaterThanOrEqual(insets.top);

    const bottomRight = clampLabelPosition({ x: 385, y: 800 }, { width: 64, height: 28 }, size, insets);
    expect(bottomRight.x + 64 / 2).toBeLessThanOrEqual(size.width - insets.right);
    expect(bottomRight.y + 28 / 2).toBeLessThanOrEqual(size.height - insets.bottom);
  });
});

describe('ERA_TEXTS cityHint', () => {
  it('keeps the Alexandria hint in both languages', () => {
    expect(ERA_TEXTS.cityHint.en).toBe('What if Alexandria were farther away?');
    expect(ERA_TEXTS.cityHint.vi).toBe('Nếu Alexandria ở xa hơn thì sao?');
  });
});
