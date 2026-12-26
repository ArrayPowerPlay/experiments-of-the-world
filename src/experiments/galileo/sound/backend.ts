/**
 * Thin WebAudio synthesis backend for Galileo sounds (wind, rope snap, and landings by object).
 * All sounds are synthesised procedurally with no external audio files.
 * Exports `scheduleEventOnContext` so offline rendering (e.g. WAV listening aid) uses the exact same code.
 */
import type { SoundEvent, WindPlan } from './plan';

/** Backend interface that unit tests can replace with a fake. */
export interface SoundBackend {
  setWind: (plan: WindPlan) => void;
  playEvent: (event: SoundEvent) => void;
  silence: () => void;
  dispose: () => void;
}

/** Deterministic PRNG (mulberry32) so synthesised noise is reproducible and never depends on Math.random. */
function makeRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Creates a mono white-noise AudioBuffer of the requested duration in seconds. */
function createNoiseBuffer(ctx: BaseAudioContext, durationS: number, seed: number): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationS));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const rng = makeRng(seed);
  for (let i = 0; i < length; i += 1) {
    data[i] = rng() * 2 - 1;
  }
  return buffer;
}

/** Creates a looping brown/soft-noise buffer suited for outdoor wind. */
function createWindBuffer(ctx: BaseAudioContext, durationS = 4): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationS));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const rng = makeRng(0x51a9c3);
  let last = 0;
  let peak = 0;
  for (let i = 0; i < length; i += 1) {
    const white = rng() * 2 - 1;
    last = (last + 0.04 * white) / 1.04;
    data[i] = last;
    if (Math.abs(last) > peak) peak = Math.abs(last);
  }
  // Crossfade end into start for a seamless loop and normalize safely.
  const fadeSamples = Math.min(Math.floor(ctx.sampleRate * 0.25), Math.floor(length / 4));
  const norm = peak > 0 ? 0.85 / peak : 1;
  for (let i = 0; i < length; i += 1) {
    data[i] = (data[i] ?? 0) * norm;
  }
  for (let i = 0; i < fadeSamples; i += 1) {
    const t = i / fadeSamples;
    const endIdx = length - fadeSamples + i;
    data[endIdx] = (data[endIdx] ?? 0) * (1 - t) + (data[i] ?? 0) * t;
  }
  return buffer;
}

/** Schedules a short filtered noise burst through a dedicated gain envelope. */
function triggerNoiseBurst(
  ctx: BaseAudioContext,
  destination: AudioNode,
  noiseBuffer: AudioBuffer,
  startAt: number,
  durationS: number,
  gainAmount: number,
  filterType: BiquadFilterType,
  freqHz: number,
  q = 1,
): void {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(Math.max(40, freqHz), startAt);
  filter.Q.setValueAtTime(q, startAt);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, startAt);
  env.gain.linearRampToValueAtTime(Math.max(0.0001, gainAmount), startAt + Math.min(0.006, durationS * 0.25));
  env.gain.exponentialRampToValueAtTime(0.0001, startAt + durationS);

  src.connect(filter);
  filter.connect(env);
  env.connect(destination);
  src.start(startAt);
  src.stop(startAt + durationS + 0.02);
}

/** Schedules a pitched oscillator tone with a fast attack and exponential decay. */
function triggerTone(
  ctx: BaseAudioContext,
  destination: AudioNode,
  startAt: number,
  durationS: number,
  type: OscillatorType,
  startFreqHz: number,
  endFreqHz: number,
  gainAmount: number,
): void {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, startFreqHz), startAt);
  if (endFreqHz !== startFreqHz) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreqHz), startAt + durationS);
  }

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, startAt);
  env.gain.linearRampToValueAtTime(Math.max(0.0001, gainAmount), startAt + Math.min(0.004, durationS * 0.2));
  env.gain.exponentialRampToValueAtTime(0.0001, startAt + durationS);

  osc.connect(env);
  env.connect(destination);
  osc.start(startAt);
  osc.stop(startAt + durationS + 0.02);
}

/**
 * Schedules a single `SoundEvent` onto any BaseAudioContext (live or OfflineAudioContext).
 * Keeps pitch natural regardless of simulation speed.
 */
export function scheduleEventOnContext(
  ctx: BaseAudioContext,
  destination: AudioNode,
  event: SoundEvent,
  startAt: number,
  sharedNoise?: AudioBuffer,
): void {
  const noise = sharedNoise ?? createNoiseBuffer(ctx, 0.5, 0x9e3779b1);
  const g = Math.max(0, Math.min(0.95, event.gain));
  if (g <= 0.0005) return;

  // Per-event place filter: bright on Earth, muffled on Mars, very dull in vacuum/Moon.
  const placeFilter = ctx.createBiquadFilter();
  placeFilter.type = 'lowpass';
  placeFilter.frequency.setValueAtTime(Math.max(80, event.cutoffHz), startAt);
  placeFilter.Q.setValueAtTime(0.7, startAt);
  placeFilter.connect(destination);

  const p = event.pitch;

  // Rope snap: taut hemp cord crack.
  if (event.kind === 'ropeSnap') {
    triggerNoiseBurst(ctx, placeFilter, noise, startAt, 0.065, g * 0.65, 'bandpass', 2200 * p, 2.2);
    triggerTone(ctx, placeFilter, startAt, 0.055, 'triangle', 680 * p, 140 * p, g * 0.35);
    return;
  }

  // Vacuum & Moon: only a very soft, dull thud conducted through the solid ground.
  if (event.groundConducted) {
    triggerTone(ctx, placeFilter, startAt, 0.22, 'sine', 78 * p, 36 * p, g * 0.85);
    triggerTone(ctx, placeFilter, startAt, 0.14, 'triangle', 110 * p, 48 * p, g * 0.25);
    return;
  }

  // Object-specific landings and bounces.
  switch (event.objectId) {
    case 'cannonball': {
      // Heavy iron shot hitting stone: deep sub thud + grit crunch + brief iron ring.
      triggerTone(ctx, placeFilter, startAt, 0.28, 'sine', 92 * p, 34 * p, g * 0.82);
      triggerNoiseBurst(ctx, placeFilter, noise, startAt, 0.12, g * 0.55, 'lowpass', 950 * p, 0.9);
      triggerTone(ctx, placeFilter, startAt, 0.18, 'triangle', 260 * p, 235 * p, g * 0.2);
      triggerTone(ctx, placeFilter, startAt, 0.26, 'sine', 540 * p, 520 * p, g * 0.09);
      return;
    }
    case 'musketBall': {
      // Dense small lead ball: tight clack/tink + compact thud.
      triggerTone(ctx, placeFilter, startAt, 0.09, 'sine', 165 * p, 68 * p, g * 0.5);
      triggerTone(ctx, placeFilter, startAt, 0.11, 'sine', 1320 * p, 1180 * p, g * 0.28);
      triggerNoiseBurst(ctx, placeFilter, noise, startAt, 0.045, g * 0.42, 'bandpass', 2400 * p, 2.0);
      return;
    }
    case 'apple': {
      // Soft fleshy thump on stone/earth.
      triggerTone(ctx, placeFilter, startAt, 0.13, 'sine', 140 * p, 55 * p, g * 0.6);
      triggerNoiseBurst(ctx, placeFilter, noise, startAt, 0.085, g * 0.45, 'bandpass', 720 * p, 1.1);
      return;
    }
    case 'basketball': {
      // Hollow rubber bounce: resonant low-mid boing-thump + quick slap.
      const bounceTighten = Math.min(1.25, 1 + event.bounceIndex * 0.04);
      const base = 108 * p * bounceTighten;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * 1.45, startAt);
      osc.frequency.exponentialRampToValueAtTime(base * 0.88, startAt + 0.045);
      osc.frequency.exponentialRampToValueAtTime(base * 1.08, startAt + 0.16);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, startAt);
      env.gain.linearRampToValueAtTime(g * 0.72, startAt + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.24);
      osc.connect(env);
      env.connect(placeFilter);
      osc.start(startAt);
      osc.stop(startAt + 0.26);
      triggerNoiseBurst(ctx, placeFilter, noise, startAt, 0.04, g * 0.34, 'bandpass', 900 * p, 1.6);
      return;
    }
    case 'pingPongBall': {
      // Crisp hollow plastic tick-tock with very short decay.
      const bright = Math.min(1.22, 1 + event.bounceIndex * 0.03);
      triggerTone(ctx, placeFilter, startAt, 0.042, 'sine', 1880 * p * bright, 1780 * p * bright, g * 0.52);
      triggerTone(ctx, placeFilter, startAt, 0.032, 'sine', 2840 * p * bright, 2720 * p * bright, g * 0.36);
      triggerNoiseBurst(ctx, placeFilter, noise, startAt, 0.018, g * 0.35, 'highpass', 3200 * p, 1.5);
      return;
    }
    case 'feather': {
      // Nearly silent brush against the ground.
      triggerNoiseBurst(ctx, placeFilter, noise, startAt, 0.09, g * 0.32, 'bandpass', 1800 * p, 0.8);
      return;
    }
    case 'hammer': {
      // Steel geologist's hammer on stone: solid clank + short wooden handle knock + low thud.
      triggerTone(ctx, placeFilter, startAt, 0.16, 'sine', 120 * p, 48 * p, g * 0.6);
      triggerTone(ctx, placeFilter, startAt, 0.22, 'triangle', 980 * p, 940 * p, g * 0.26);
      triggerTone(ctx, placeFilter, startAt, 0.18, 'sine', 1640 * p, 1590 * p, g * 0.18);
      triggerTone(ctx, placeFilter, startAt, 0.07, 'triangle', 320 * p, 190 * p, g * 0.25);
      triggerNoiseBurst(ctx, placeFilter, noise, startAt, 0.06, g * 0.45, 'bandpass', 1900 * p, 1.4);
      return;
    }
  }
}

/** Creates a live WebAudio backend attached to a shared AudioContext and master destination node. */
export function createWebAudioBackend(ctx: BaseAudioContext, destination: AudioNode): SoundBackend {
  const noiseBuffer = createNoiseBuffer(ctx, 0.5, 0x9e3779b1);
  const windBuffer = createWindBuffer(ctx, 4);

  // Soft output bus with ceiling compressor so simultaneous landings never clip.
  const bus = ctx.createGain();
  bus.gain.value = 1;
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -8;
  compressor.knee.value = 12;
  compressor.ratio.value = 6;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.12;
  bus.connect(compressor);
  compressor.connect(destination);

  // Looping wind graph (starts silent; smoothly ramps on setWind).
  const windSource = ctx.createBufferSource();
  windSource.buffer = windBuffer;
  windSource.loop = true;

  const windFilter = ctx.createBiquadFilter();
  windFilter.type = 'lowpass';
  windFilter.frequency.value = 400;
  windFilter.Q.value = 1.2;

  const windGain = ctx.createGain();
  windGain.gain.value = 0;

  const lfo = ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.value = 0.16;
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = 120;

  lfo.connect(lfoDepth);
  lfoDepth.connect(windFilter.frequency);
  windSource.connect(windFilter);
  windFilter.connect(windGain);
  windGain.connect(bus);

  const now0 = ctx.currentTime;
  windSource.start(now0);
  lfo.start(now0);

  let disposed = false;

  const setWind = (plan: WindPlan): void => {
    if (disposed) return;
    const t = ctx.currentTime;
    const targetGain = plan.active ? plan.gain : 0;
    // Soft fade on pause / place change so the wind never clicks.
    windGain.gain.setTargetAtTime(targetGain, t, plan.active ? 0.25 : 0.18);
    if (plan.active && plan.cutoffHz > 0) {
      windFilter.frequency.setTargetAtTime(plan.cutoffHz, t, 0.3);
      lfoDepth.gain.setTargetAtTime(plan.cutoffHz * 0.22, t, 0.3);
    }
  };

  const playEvent = (event: SoundEvent): void => {
    if (disposed) return;
    scheduleEventOnContext(ctx, bus, event, ctx.currentTime, noiseBuffer);
  };

  const silence = (): void => {
    if (disposed) return;
    const t = ctx.currentTime;
    windGain.gain.setTargetAtTime(0, t, 0.08);
  };

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    try {
      windGain.gain.setValueAtTime(0, ctx.currentTime);
      windSource.stop();
      lfo.stop();
    } catch {
      /* Already stopped. */
    }
    try {
      windSource.disconnect();
      windFilter.disconnect();
      windGain.disconnect();
      lfo.disconnect();
      lfoDepth.disconnect();
      bus.disconnect();
      compressor.disconnect();
    } catch {
      /* Already disconnected. */
    }
  };

  return { setWind, playEvent, silence, dispose };
}
