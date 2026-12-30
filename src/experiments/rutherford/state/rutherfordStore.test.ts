/**
 * Unit tests for the Rutherford store: single shots, bursts, model toggling,
 * caps on flashes/tracks, clock pause/speed, and reset behaviour.
 */
import { describe, expect, it, vi } from 'vitest';
import { MAX_FLASHES, MAX_TRACKS } from '../layout';
import { createRutherfordStore } from './rutherfordStore';

describe('createRutherfordStore', () => {
  it('starts in the real nuclear model with clean counters', () => {
    const store = createRutherfordStore();
    const s = store.getState();
    expect(s.model).toBe('nuclear');
    expect(s.impactParam).toBe(0.35);
    expect(s.energyMev).toBe(5.5);
    expect(s.burstSize).toBe(20);
    expect(s.zoomAtomic).toBe(false);
    expect(s.totalShots).toBe(0);
    expect(s.lastAngleDeg).toBeNull();
    expect(s.lastShotAt).toBeNull();
    expect(s.triedNuclear).toBe(false);
    expect(s.triedPlum).toBe(false);
    expect(s.flashes).toHaveLength(0);
    expect(s.tracks).toHaveLength(0);
  });

  it('fires a head-on nuclear particle as backscatter and notifies subscribers', () => {
    const store = createRutherfordStore();
    const listener = vi.fn();
    store.subscribe(listener);

    store.setImpactParam(0);
    store.advance(0.05);
    store.fireSingle();

    const s = store.getState();
    expect(s.totalShots).toBe(1);
    expect(s.backscatterCount).toBe(1);
    expect(s.lastAngleDeg).toBe(180);
    expect(s.lastShotAt).toBeCloseTo(0.05, 6);
    expect(s.triedNuclear).toBe(true);
    expect(s.triedPlum).toBe(false);
    expect(s.flashes).toHaveLength(1);
    expect(s.tracks).toHaveLength(1);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('caps detector flashes and particle tracks after large bursts', () => {
    const store = createRutherfordStore();
    store.fireBurst(1000);
    const s = store.getState();
    expect(s.totalShots).toBe(1000);
    expect(s.straightCount + s.deflectedCount + s.backscatterCount).toBe(1000);
    expect(s.flashes).toHaveLength(MAX_FLASHES);
    expect(s.tracks).toHaveLength(MAX_TRACKS);
  });

  it('supports setImagined and tracks triedPlum separately from triedNuclear', () => {
    const store = createRutherfordStore();
    store.setImagined(true);
    expect(store.getState().model).toBe('plum');
    store.fireBurst(20);
    const s = store.getState();
    expect(s.triedPlum).toBe(true);
    expect(s.triedNuclear).toBe(false);
    expect(s.backscatterCount).toBe(0);
    expect(s.straightCount).toBe(20);
  });

  it('supports pause and speed multiplier on the lab clock', () => {
    const store = createRutherfordStore();
    store.setSpeed(2);
    store.advance(0.05);
    expect(store.now()).toBeCloseTo(0.1, 6);

    store.setPaused(true);
    expect(store.rate()).toBe(0);
    store.advance(0.05);
    expect(store.now()).toBeCloseTo(0.1, 6);

    store.setPaused(false);
    store.advance(0.05);
    expect(store.now()).toBeCloseTo(0.2, 6);
  });

  it('resets state cleanly without rewinding the lab clock', () => {
    const store = createRutherfordStore();
    store.advance(0.05);
    store.setModel('plum');
    store.setZoomAtomic(true);
    store.fireBurst(20);
    store.reset();

    const s = store.getState();
    expect(s.model).toBe('nuclear');
    expect(s.zoomAtomic).toBe(false);
    expect(s.totalShots).toBe(0);
    expect(s.flashes).toHaveLength(0);
    expect(store.now()).toBeCloseTo(0.05, 6);
  });
});
