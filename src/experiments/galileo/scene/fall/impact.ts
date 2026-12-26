/**
 * What a landing throws up: dust puffs, grains, a ring and a mark, as pure functions of the lab time since landing.
 * Nothing is remembered between frames, so slow motion, pause and replay from any moment simply work.
 * Lengths are scene units. How much happens follows the kinetic energy at impact; sizes are drawn larger than life,
 * like the objects themselves.
 */
import { PALETTE } from '../../../../scene/look';
import { UNITS_PER_METRE } from '../../layout';
import { fallSpeed, fallTime } from '../../physics';
import type { DropObject, PlaceId, World } from '../../types';

/** Lab seconds until the last dust, and the ring, are gone. */
export const DUST_LIFE_S = 2.4;
export const RING_LIFE_S = 1.3;

/** Visual style of landing effects for a place. */
export interface LandingStyle {
  readonly hasPuffs: boolean;
  readonly hasRing: boolean;
  /** Multiplier on grain count (0..1). */
  readonly grainAmount: number;
  /** Multiplier on grain size. */
  readonly grainSizeScale: number;
  /** Multiplier on grain launch speed (slower on Moon). */
  readonly grainSpeedScale: number;
  readonly grainColours: readonly [string, string, string, string];
  readonly puffLit: string;
  readonly puffShade: string;
  readonly markHalo: string;
  readonly markBruise: string;
  readonly markOpacity: number;
}

const LANDING_STYLES: Record<PlaceId, LandingStyle> = {
  earth: {
    hasPuffs: true,
    hasRing: true,
    grainAmount: 1,
    grainSizeScale: 1,
    grainSpeedScale: 1,
    grainColours: [PALETTE.paving, PALETTE.pavingDark, PALETTE.soilLight, PALETTE.stone],
    puffLit: PALETTE.dust,
    puffShade: PALETTE.pavingDark,
    markHalo: PALETTE.pavingLight,
    markBruise: PALETTE.soilDark,
    markOpacity: 1,
  },
  vacuum: {
    hasPuffs: false,
    hasRing: false,
    grainAmount: 0.12,
    grainSizeScale: 0.72,
    grainSpeedScale: 0.55,
    grainColours: [PALETTE.paving, PALETTE.pavingDark, PALETTE.stoneDark, PALETTE.stone],
    puffLit: PALETTE.dust,
    puffShade: PALETTE.pavingDark,
    markHalo: PALETTE.pavingLight,
    markBruise: PALETTE.soilDark,
    markOpacity: 0.55,
  },
  moon: {
    hasPuffs: false,
    hasRing: false,
    grainAmount: 0.9,
    grainSizeScale: 1.35,
    grainSpeedScale: 0.58,
    grainColours: ['#9c9a94', '#7e7c77', '#5e5d5a', '#b6b3ac'],
    puffLit: '#b6b3ac',
    puffShade: '#696865',
    markHalo: '#a5a39c',
    markBruise: '#46474a',
    markOpacity: 0.85,
  },
  mars: {
    hasPuffs: true,
    hasRing: true,
    grainAmount: 1,
    grainSizeScale: 1.08,
    grainSpeedScale: 0.85,
    grainColours: ['#b96f4a', '#965336', '#c98863', '#6e3f2c'],
    puffLit: '#cf8e67',
    puffShade: '#7d4a34',
    markHalo: '#c6835c',
    markBruise: '#5a3222',
    markOpacity: 0.9,
  },
};

/** Returns the landing dust, grain and mark style matching `world`. */
export function landingStyleFor(world: World): LandingStyle {
  return LANDING_STYLES[world.id];
}

/** Impact energy (joules) that counts as full strength: about a cannonball from the top of the rig. */
const FULL_ENERGY_J = 1050;
/** Compresses the huge range of energies (feather to cannonball: 1 to 2 million) to what the eye can compare. */
const STRENGTH_POWER = 0.3;
/** Speed a grain keeps after its single hop. */
const GRAIN_BOUNCE = 0.3;

/** Limits a number to 0..1. */
function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}

/** Smooth 0 to 1 step between two edges. */
function smoothstep(from: number, to: number, x: number): number {
  const t = clamp01((x - from) / (to - from));
  return t * t * (3 - 2 * t);
}

/** Small repeatable random generator (mulberry32), numbers in 0..1. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How hard the object hits, 0..1: a compressed measure of its kinetic energy after falling `heightM`. */
export function impactStrength(object: DropObject, heightM: number, world: World): number {
  const speed = fallSpeed(object, world, fallTime(object, world, heightM));
  return clamp01(((0.5 * object.massKg * speed * speed) / FULL_ENERGY_J) ** STRENGTH_POWER);
}

/** Opacity curve of anything dusty: quick to appear, slow to thin out, exactly 0 outside 0..life. */
export function dustAlpha(t: number, life: number): number {
  if (t <= 0 || t >= life) return 0;
  const u = t / life;
  return smoothstep(0, 0.035, u) * (1 - u) ** 1.6;
}

/** Fixed random character of one dust puff. */
export interface Puff {
  angle: number;
  /** 0..1, how far it is blown sideways. */
  reach: number;
  /** 0..1, how high it is thrown. */
  rise: number;
  /** Relative size. */
  bulk: number;
  delayS: number;
  lifeS: number;
}

/** Position, size and opacity of one puff at one moment. */
export interface PuffPose {
  x: number;
  y: number;
  z: number;
  size: number;
  alpha: number;
}

/** Creates `count` puffs: most hug the ground and spread, every third one rises as a small plume. */
export function makePuffs(count: number, seed: number): Puff[] {
  const random = seeded(seed);
  return Array.from({ length: count }, (_, i) => {
    const plume = i % 3 === 0;
    const delayS = random() * 0.05;
    return {
      angle: ((i + random() * 0.8) / count) * Math.PI * 2 * 5,
      reach: plume ? 0.1 + random() * 0.35 : 0.55 + random() * 0.6,
      rise: plume ? 0.35 + random() * 0.65 : 0.04 + random() * 0.14,
      bulk: 0.6 + random() * 0.6,
      delayS,
      lifeS: (DUST_LIFE_S - delayS) * (0.5 + random() * 0.5),
    };
  });
}

/** Where a puff is `t` seconds after landing: blown out fast, soon stopped by the air, then drifting and thinning. */
export function puffAt(puff: Puff, t: number, strength: number, out: PuffPose): PuffPose {
  const local = Math.max(0, t - puff.delayS);
  const burst = 1 - Math.exp(-local * 7.5);
  const reach = (0.16 + 2.1 * strength) * puff.reach * (burst + 0.12 * local);
  out.x = Math.cos(puff.angle) * reach + 0.07 * local * strength;
  out.z = Math.sin(puff.angle) * reach;
  out.size = (0.09 + 0.62 * strength) * puff.bulk * (0.35 + 0.65 * burst + 0.22 * local);
  out.y = out.size * 0.3 + (0.04 + 0.95 * strength) * puff.rise * (burst + 0.1 * local);
  out.alpha = dustAlpha(t - puff.delayS, puff.lifeS) * Math.min(1, 0.12 + strength * 1.1);
  return out;
}

/** Fixed random character of one grain or pebble. */
export interface Grain {
  angle: number;
  /** Launch speed sideways and up at full strength, units per second. */
  out: number;
  up: number;
  startRadius: number;
  /** Relative size. */
  bulk: number;
  /** Turns per second while in the air. */
  spin: number;
}

/** Position of a grain and how far it has turned (radians). */
export interface GrainPose {
  x: number;
  y: number;
  z: number;
  turn: number;
}

/** Creates `count` grains, thrown in all directions. */
export function makeGrains(count: number, seed: number): Grain[] {
  const random = seeded(seed);
  return Array.from({ length: count }, (_, i) => ({
    angle: ((i + random() * 0.9) / count) * Math.PI * 2 * 3,
    out: 0.5 + random() * 1.7,
    up: 0.6 + random() * 1.5,
    startRadius: 0.12 + random() * 0.22,
    bulk: 0.45 + random() ** 2 * 1.1,
    spin: 1 + random() * 3,
  }));
}

/** Where a grain is `t` seconds after landing: a throw under real gravity, one small hop, then rest. */
export function grainAt(grain: Grain, t: number, strength: number, gravity: number, out: GrainPose): GrainPose {
  const g = gravity * UNITS_PER_METRE;
  const force = Math.sqrt(strength);
  const up = grain.up * force;
  const first = (2 * up) / g;
  const second = first * GRAIN_BOUNCE;
  const time = Math.min(Math.max(0, t), first + second);
  const inFirst = time < first;
  const hop = inFirst ? time : time - first;
  const launch = inFirst ? up : up * GRAIN_BOUNCE;
  out.y = time >= first + second ? 0 : Math.max(0, hop * (launch - 0.5 * g * hop));
  const flown = inFirst ? time : first + hop * GRAIN_BOUNCE;
  const reach = grain.startRadius + grain.out * force * flown;
  out.x = Math.cos(grain.angle) * reach;
  out.z = Math.sin(grain.angle) * reach;
  out.turn = grain.spin * Math.PI * 2 * flown;
  return out;
}

/** Radius and opacity of the dust ring that runs over the paving. */
export function ringAt(t: number, strength: number): { radius: number; alpha: number } {
  const time = Math.max(0, t);
  return {
    radius: 0.2 + (0.35 + 2.5 * strength) * (1 - Math.exp(-time * 3.4)),
    alpha: dustAlpha(t, RING_LIFE_S) * Math.sqrt(strength),
  };
}
