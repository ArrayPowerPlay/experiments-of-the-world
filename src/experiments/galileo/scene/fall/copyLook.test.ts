/**
 * Tests for after-image styling: only feather and ping-pong ball get the stronger translucent look,
 * the other four objects keep the exact approved opacity and depth, and no copy cuts through the live object.
 */
import { DoubleSide, FrontSide, MeshStandardMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import type { ObjectId } from '../../types';
import {
  COPY_DEPTH,
  COPY_OPACITY,
  copyDepth,
  copyOpacity,
  createEnhancedCopyMaterial,
  hasEnhancedCopy,
} from './copyLook';

const UNCHANGED: readonly ObjectId[] = ['cannonball', 'musketBall', 'apple', 'basketball'];

describe('after-image look', () => {
  it('enhances only the feather and the ping-pong ball', () => {
    expect(hasEnhancedCopy('feather')).toBe(true);
    expect(hasEnhancedCopy('pingPongBall')).toBe(true);
    for (const id of UNCHANGED) {
      expect(hasEnhancedCopy(id)).toBe(false);
    }
  });

  it('keeps the exact approved opacity for the other four objects', () => {
    for (const id of UNCHANGED) {
      expect(copyOpacity(id, 1)).toBe(COPY_OPACITY);
      expect(copyOpacity(id, 0.5)).toBeCloseTo(COPY_OPACITY * 0.5);
      expect(copyOpacity(id, 0)).toBe(0);
    }
  });

  it('uses a higher translucent opacity (still well below solid) for feather and ping-pong ball', () => {
    for (const id of ['feather', 'pingPongBall'] as const) {
      const value = copyOpacity(id, 1);
      expect(value).toBeGreaterThan(COPY_OPACITY);
      expect(value).toBeLessThan(0.85);
      expect(copyOpacity(id, 0.5)).toBeCloseTo(value * 0.5);
      expect(copyOpacity(id, 0)).toBe(0);
    }
  });

  it('keeps the exact approved push-behind depth for the other four objects and clears the live radius for enhanced ones', () => {
    for (const id of UNCHANGED) {
      expect(copyDepth(id)).toBe(COPY_DEPTH);
    }
    expect(copyDepth('pingPongBall')).toBeGreaterThanOrEqual(2);
    expect(copyDepth('feather')).toBeGreaterThanOrEqual(COPY_DEPTH);
  });

  it('creates transparent, non-depth-writing volumetric materials for feather and ping-pong ball', () => {
    const ball = createEnhancedCopyMaterial('pingPongBall', { twoSided: false }, 0.68);
    expect(ball).toBeInstanceOf(MeshStandardMaterial);
    expect(ball.transparent).toBe(true);
    expect(ball.depthWrite).toBe(false);
    expect(ball.forceSinglePass).toBe(true);
    expect(ball.side).toBe(FrontSide);
    expect(ball.color.getHSL({ h: 0, s: 0, l: 0 }).l).toBeLessThan(0.8);
    expect(ball.customProgramCacheKey()).toBe('ghost-enhanced-ball');
    ball.dispose();

    const feather = createEnhancedCopyMaterial('feather', { vertexColors: true, twoSided: true }, 0.72);
    expect(feather.transparent).toBe(true);
    expect(feather.depthWrite).toBe(false);
    expect(feather.forceSinglePass).toBe(true);
    expect(feather.side).toBe(DoubleSide);
    expect(feather.vertexColors).toBe(true);
    expect(feather.color.getHSL({ h: 0, s: 0, l: 0 }).l).toBeLessThan(0.6);
    expect(feather.customProgramCacheKey()).toBe('ghost-enhanced-feather');
    feather.dispose();
  });
});
