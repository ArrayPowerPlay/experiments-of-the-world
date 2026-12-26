/**
 * Unit tests for shared sound preference and lazy audio session.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createAudioSession, type AudioContextLike } from './audioSession';
import { SOUND_STORAGE_KEY, soundPreference } from './preference';

/** Minimal fake AudioContext for verifying lazy creation, volume, suspend, resume, and close. */
function makeFakeContext() {
  const gain = { value: 1 };
  const gainNode = {
    gain,
    connect: vi.fn(),
    disconnect: vi.fn(),
  };
  const ctx: AudioContextLike = {
    state: 'running',
    destination: {} as AudioDestinationNode,
    createGain: vi.fn(() => gainNode as unknown as GainNode),
    resume: vi.fn(() => {
      ctx.state = 'running';
      return Promise.resolve();
    }),
    suspend: vi.fn(() => {
      ctx.state = 'suspended';
      return Promise.resolve();
    }),
    close: vi.fn(() => {
      ctx.state = 'closed';
      return Promise.resolve();
    }),
  };
  return { ctx, gain, gainNode };
}

describe('soundPreference', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('is off by default', () => {
    expect(soundPreference.get()).toBe('off');
  });

  it('remembers when turned on and ignores invalid stored values', () => {
    soundPreference.set('on');
    expect(localStorage.getItem(SOUND_STORAGE_KEY)).toBe('on');
    expect(soundPreference.get()).toBe('on');

    localStorage.setItem(SOUND_STORAGE_KEY, 'loud');
    expect(soundPreference.get()).toBe('off');
    soundPreference.set('off');
    expect(soundPreference.get()).toBe('off');
  });
});

describe('createAudioSession', () => {
  it('never creates an AudioContext until unlock() is called', () => {
    const factory = vi.fn(() => makeFakeContext().ctx);
    const session = createAudioSession({ createContext: factory });

    expect(factory).not.toHaveBeenCalled();
    expect(session.getContext()).toBeNull();
    session.setMasterVolume(0.5);
    session.suspend();
    session.dispose();
    expect(factory).not.toHaveBeenCalled();
  });

  it('creates the context once on unlock, connects master gain, and clamps volume', () => {
    const fake = makeFakeContext();
    const factory = vi.fn(() => fake.ctx);
    const session = createAudioSession({ createContext: factory, initialVolume: 0.6 });

    session.unlock();
    session.unlock();

    expect(factory).toHaveBeenCalledTimes(1);
    expect(fake.gainNode.connect).toHaveBeenCalledWith(fake.ctx.destination);
    expect(fake.gain.value).toBeCloseTo(0.6);

    session.setMasterVolume(2.5);
    expect(session.getMasterVolume()).toBe(1);
    expect(fake.gain.value).toBe(1);

    session.setMasterVolume(-1);
    expect(session.getMasterVolume()).toBe(0);
    expect(fake.gain.value).toBe(0);
  });

  it('resumes a suspended context on unlock and closes on dispose', () => {
    const fake = makeFakeContext();
    fake.ctx.state = 'suspended';
    const session = createAudioSession({ createContext: () => fake.ctx });

    session.unlock();
    expect(fake.ctx.resume).toHaveBeenCalledTimes(1);

    session.suspend();
    expect(fake.ctx.suspend).toHaveBeenCalledTimes(1);

    session.dispose();
    expect(fake.gainNode.disconnect).toHaveBeenCalledTimes(1);
    expect(fake.ctx.close).toHaveBeenCalledTimes(1);
    expect(session.getContext()).toBeNull();
  });
});
