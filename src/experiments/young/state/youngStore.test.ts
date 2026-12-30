/**
 * Unit tests for the Young double-slit lesson store and lab clock integration.
 */
import { describe, expect, it, vi } from 'vitest';
import { SEPARATION_RANGE_UM, WAVELENGTH_RANGE_NM } from '../layout';
import { createYoungStore } from './youngStore';

describe('createYoungStore', () => {
  it('starts at 550 nm, 200 µm, both slits open, real wave mode', () => {
    const store = createYoungStore();
    expect(store.getState()).toEqual({
      wavelengthNm: 550,
      slitSeparationUm: 200,
      leftOpen: true,
      rightOpen: true,
      imagined: false,
    });
    expect(store.now()).toBe(0);
    expect(store.rate()).toBe(1);
  });

  it('clamps wavelength and slit separation and ignores NaN / Infinity', () => {
    const store = createYoungStore();

    store.setWavelength(100);
    expect(store.getState().wavelengthNm).toBe(WAVELENGTH_RANGE_NM.min);
    store.setWavelength(9999);
    expect(store.getState().wavelengthNm).toBe(WAVELENGTH_RANGE_NM.max);
    store.setWavelength(Number.NaN);
    expect(store.getState().wavelengthNm).toBe(WAVELENGTH_RANGE_NM.max);
    store.setWavelength(Number.POSITIVE_INFINITY);
    expect(store.getState().wavelengthNm).toBe(WAVELENGTH_RANGE_NM.max);

    store.setSlitSeparation(10);
    expect(store.getState().slitSeparationUm).toBe(SEPARATION_RANGE_UM.min);
    store.setSlitSeparation(2000);
    expect(store.getState().slitSeparationUm).toBe(SEPARATION_RANGE_UM.max);
    store.setSlitSeparation(Number.NaN);
    expect(store.getState().slitSeparationUm).toBe(SEPARATION_RANGE_UM.max);
    store.setSlitSeparation(Number.NEGATIVE_INFINITY);
    expect(store.getState().slitSeparationUm).toBe(SEPARATION_RANGE_UM.max);
  });

  it('updates slit shutters and imagined mode and resets cleanly', () => {
    const store = createYoungStore();
    store.setWavelength(640);
    store.setSlitSeparation(350);
    store.setLeftOpen(false);
    store.setRightOpen(false);
    store.setImagined(true);

    expect(store.getState()).toEqual({
      wavelengthNm: 640,
      slitSeparationUm: 350,
      leftOpen: false,
      rightOpen: false,
      imagined: true,
    });

    store.reset();
    expect(store.getState()).toEqual({
      wavelengthNm: 550,
      slitSeparationUm: 200,
      leftOpen: true,
      rightOpen: true,
      imagined: false,
    });
  });

  it('notifies subscribers only when state actually changes, never on clock ticks', () => {
    const store = createYoungStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.setWavelength(550);
    expect(listener).not.toHaveBeenCalled();

    store.advance(0.05);
    expect(store.now()).toBeCloseTo(0.05, 10);
    expect(listener).not.toHaveBeenCalled();

    store.setWavelength(600);
    expect(listener).toHaveBeenCalledTimes(1);

    store.setWavelength(600);
    expect(listener).toHaveBeenCalledTimes(1);

    store.setImagined(true);
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    store.setLeftOpen(false);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('advances the clock smoothly and ignores reset for clock time', () => {
    const store = createYoungStore();
    store.advance(0.1);
    store.advance(0.1);
    const tBeforeReset = store.now();
    expect(tBeforeReset).toBeGreaterThan(0);

    store.setWavelength(480);
    store.reset();
    expect(store.now()).toBeCloseTo(tBeforeReset, 10);
  });
});
