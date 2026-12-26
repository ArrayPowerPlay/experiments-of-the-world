/** What a finished drop showed, read from the lab: who landed first, by how much, and what the old belief would have said. */
import { fallTime, imaginedFallTime, momentAt, objectOf } from '../physics';
import type { BodyState, LabState, Lane, ObjectId, PlaceId, Tuning } from '../types';

/** An answer to "which lands first?": one of the lanes, or together. */
export type Guess = Lane | 'same';

/** Fall times that differ by at most this many seconds count as "together": nobody sees or hears the difference. */
export const TOGETHER_S = 0.1;

/** The fall of one object. */
export interface DropResult {
  lane: Lane;
  objectId: ObjectId;
  massKg: number;
  heightM: number;
  fallS: number;
  tuning: Tuning;
}

/** Everything the explanation needs to know about one finished drop. */
export interface Outcome {
  place: PlaceId;
  /** together: gap up to TOGETHER_S; apart: larger gap; sameObject: equal objects; unfair: other height or other release time. */
  kind: 'together' | 'apart' | 'sameObject' | 'unfair';
  results: readonly [DropResult, DropResult];
  /** 'same' when the fall times differ by at most TOGETHER_S. Unfair drops too are judged by fall time, not by who touched first. */
  first: Guess;
  /** Difference of the fall times, never negative. */
  gapS: number;
  /** Heavier mass divided by lighter mass, at least 1. */
  massRatio: number;
  imaginedFallS: readonly [number, number];
  /** How far the lighter one has sunk in the imagined world when the heavier one lands, metres. */
  imaginedSunkM: number;
}

/** Start heights closer than this (metres) are the same drop: the difference in time is a few thousandths of a second. */
const SAME_HEIGHT_M = 0.05;
/** Release times closer than this (seconds) are the same instant; only rounding stays below it. */
const SAME_INSTANT_S = 1e-6;

/** The fall of one body, or null while it hangs, is held or falls. */
function readResult(body: BodyState, state: LabState, nowS: number): DropResult | null {
  if (!momentAt(body, state.world, nowS).landed) return null;
  const object = objectOf(body);
  const { lane, objectId, heightM, tuning } = body;
  return { lane, objectId, massKg: object.massKg, heightM, fallS: fallTime(object, state.world, heightM), tuning };
}

/** Sorts the drop into one of the four kinds. */
function readKind([a, b]: LabState['bodies'], gapS: number): Outcome['kind'] {
  const sameHeight = Math.abs(a.heightM - b.heightM) < SAME_HEIGHT_M;
  const sameInstant = Math.abs((a.releasedAtS ?? 0) - (b.releasedAtS ?? 0)) < SAME_INSTANT_S;
  if (!sameHeight || !sameInstant) return 'unfair';
  const equal = a.objectId === b.objectId && a.tuning.mass === b.tuning.mass && a.tuning.size === b.tuning.size;
  if (equal) return 'sameObject';
  return gapS <= TOGETHER_S ? 'together' : 'apart';
}

/** The outcome of the drop, or null until both objects have landed. */
export function readOutcome(state: LabState, nowS: number): Outcome | null {
  const a = readResult(state.bodies[0], state, nowS);
  const b = readResult(state.bodies[1], state, nowS);
  if (!a || !b) return null;
  const gapS = Math.abs(a.fallS - b.fallS);
  const kind = readKind(state.bodies, gapS);
  const [heavy, light] = a.massKg >= b.massKg ? [a, b] : [b, a];
  const [heavyBody, lightBody] = a.massKg >= b.massKg ? [state.bodies[0], state.bodies[1]] : [state.bodies[1], state.bodies[0]];
  const heavyObject = objectOf(heavyBody);
  /** Fall time of one result in the imagined world. */
  const imagined = (body: BodyState) => imaginedFallTime(objectOf(body), heavyObject, state.world, body.heightM);
  // The share of its way that the lighter one has done when the heavier one lands, both let go at the same instant.
  const lightS = imagined(lightBody);
  const share = lightS > 0 ? Math.min(1, imagined(heavyBody) / lightS) : 0;
  return {
    place: state.world.id,
    kind,
    results: [a, b],
    first: kind === 'sameObject' || gapS <= TOGETHER_S ? 'same' : a.fallS < b.fallS ? 0 : 1,
    gapS,
    massRatio: heavy.massKg / light.massKg,
    imaginedFallS: [imagined(state.bodies[0]), imagined(state.bodies[1])],
    imaginedSunkM: light.heightM * share,
  };
}
