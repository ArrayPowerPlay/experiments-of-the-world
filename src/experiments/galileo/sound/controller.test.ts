/**
 * Unit tests for the Galileo sound controller using a fake backend and fake lab store.
 */
import { describe, expect, it, vi } from 'vitest';
import { createLabStore } from '../state/labStore';
import type { SoundBackend } from './backend';
import { createGalileoSoundController } from './controller';
import type { SoundEvent, WindPlan } from './plan';

function makeFakeBackend() {
  const played: SoundEvent[] = [];
  const windCalls: WindPlan[] = [];
  const backend: SoundBackend = {
    setWind: vi.fn((plan: WindPlan) => windCalls.push(plan)),
    playEvent: vi.fn((event: SoundEvent) => played.push(event)),
    silence: vi.fn(),
    dispose: vi.fn(),
  };
  return { backend, played, windCalls };
}

describe('createGalileoSoundController', () => {
  it('follows the lab clock in slow motion (0.25x) and keeps natural pitch', () => {
    const lab = createLabStore();
    lab.setSpeed(0.25);
    const fake = makeFakeBackend();
    const controller = createGalileoSoundController({ lab, backend: fake.backend });

    lab.cutRopes([0]);
    // 0.04 real s at 0.25x = 0.01 lab s
    lab.advance(0.04);
    controller.tick();

    const snap = fake.played.find((e) => e.kind === 'ropeSnap');
    expect(snap).toBeDefined();
    expect(snap?.pitch).toBe(1);

    // Landing has not happened yet at 0.01 lab s
    expect(fake.played.some((e) => e.kind === 'landing')).toBe(false);

    // Advance in small steps until landing
    for (let i = 0; i < 400; i += 1) {
      lab.advance(0.04);
      controller.tick();
    }
    expect(fake.played.some((e) => e.kind === 'landing')).toBe(true);
    controller.dispose();
  });

  it('never plays a drop from an earlier moment when activated after the drop', () => {
    const lab = createLabStore();
    lab.cutRopes([0]);
    // Advance well past landing before controller starts
    lab.advance(10);

    const fake = makeFakeBackend();
    const controller = createGalileoSoundController({ lab, backend: fake.backend });
    controller.tick();

    expect(fake.played).toHaveLength(0);
    controller.dispose();
  });

  it('plays again on replay', () => {
    const lab = createLabStore();
    const fake = makeFakeBackend();
    const controller = createGalileoSoundController({ lab, backend: fake.backend });

    lab.cutRopes([0, 1]);
    for (let i = 0; i < 400; i += 1) {
      lab.advance(0.02);
      controller.tick();
    }
    const firstLandings = fake.played.filter((e) => e.kind === 'landing').length;
    expect(firstLandings).toBe(2);

    lab.replay();
    // Replay starts 0.5 s in the future
    for (let i = 0; i < 450; i += 1) {
      lab.advance(0.02);
      controller.tick();
    }
    const totalLandings = fake.played.filter((e) => e.kind === 'landing').length;
    expect(totalLandings).toBe(4);
    controller.dispose();
  });

  it('stops wind softly on pause and silences/disposes on dispose', () => {
    const lab = createLabStore();
    const fake = makeFakeBackend();
    const controller = createGalileoSoundController({ lab, backend: fake.backend });

    controller.tick();
    expect(fake.windCalls.at(-1)?.active).toBe(true);

    lab.togglePause();
    controller.tick();
    expect(fake.windCalls.at(-1)?.active).toBe(false);

    controller.dispose();
    expect(fake.backend.silence).toHaveBeenCalledTimes(1);
    expect(fake.backend.dispose).toHaveBeenCalledTimes(1);
  });

  it('silences on hidden tab and skips events missed while hidden', () => {
    const lab = createLabStore();
    const fake = makeFakeBackend();
    const controller = createGalileoSoundController({ lab, backend: fake.backend });

    lab.cutRopes([0]);
    controller.setHidden(true);
    expect(fake.backend.silence).toHaveBeenCalledTimes(1);

    // Time passes while tab is hidden
    lab.advance(10);
    controller.tick();
    expect(fake.played).toHaveLength(0);

    // Coming back does not replay the missed drop late
    controller.setHidden(false);
    controller.tick();
    expect(fake.played).toHaveLength(0);
    controller.dispose();
  });
});
