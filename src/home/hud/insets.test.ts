/** Tests for the pixel insets reserved by the home page HUD across the three reference window sizes. */
import { describe, expect, it } from 'vitest';
import { HOME_INSETS } from './insets';

describe('HOME_INSETS', () => {
  it('leaves a generous central area on desktop 1440x900', () => {
    const insets = HOME_INSETS({ width: 1440, height: 900 });
    expect(insets.top).toBeGreaterThanOrEqual(60);
    expect(insets.bottom).toBeGreaterThanOrEqual(160);
    expect(insets.left).toBeGreaterThanOrEqual(24);
    expect(insets.right).toBeGreaterThanOrEqual(24);
    expect(1440 - insets.left - insets.right).toBeGreaterThan(1000);
    expect(900 - insets.top - insets.bottom).toBeGreaterThan(500);
  });

  it('stacks header and bottom controls cleanly on narrow portrait 390x844', () => {
    const insets = HOME_INSETS({ width: 390, height: 844 });
    expect(insets.top).toBeGreaterThanOrEqual(60);
    expect(insets.bottom).toBeGreaterThanOrEqual(200);
    expect(insets.left).toBeLessThanOrEqual(20);
    expect(insets.right).toBeLessThanOrEqual(20);
    expect(844 - insets.top - insets.bottom).toBeGreaterThan(400);
  });

  it('keeps the bottom inset compact on landscape phone 844x390', () => {
    const insets = HOME_INSETS({ width: 844, height: 390 });
    expect(insets.top).toBeGreaterThanOrEqual(56);
    expect(insets.bottom).toBeLessThanOrEqual(150);
    expect(390 - insets.top - insets.bottom).toBeGreaterThan(180);
  });
});
