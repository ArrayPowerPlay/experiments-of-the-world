/**
 * Builds, reads, applies, and copies shareable Galileo experiment links.
 * Addresses look like `#/galileo?place=moon&a=hammer&b=feather&h=10&ma=1&sa=1&mb=1&sb=1&speed=1`,
 * keeping only values that differ from the start state.
 */
import { HEIGHT_MAX_M, HEIGHT_MIN_M, HEIGHT_START_M } from '../layout';
import { OBJECTS, WORLDS } from '../physics';
import { initialLabState } from '../state/labReducer';
import type { LabStore } from '../state/labStore';
import type { LabState, ObjectId, PlaceId } from '../types';

/** Valid choices parsed from a share link query string. */
export interface LinkChoices {
  place?: PlaceId;
  a?: ObjectId;
  b?: ObjectId;
  /** Rig height in metres. */
  h?: number;
  /** Mass factor for lane 0. */
  ma?: number;
  /** Size factor for lane 0. */
  sa?: number;
  /** Mass factor for lane 1. */
  mb?: number;
  /** Size factor for lane 1. */
  sb?: number;
  speed?: number;
}

/** Result of copying a share address; `copied` is false when the caller should show `url` in a selectable field. */
export interface CopyResult {
  copied: boolean;
  url: string;
}

const START = initialLabState();
const MASS_MIN = 0.1;
const MASS_MAX = 10;
const SIZE_MIN = 0.5;
const SIZE_MAX = 2;
const SPEED_MIN = 0.1;
const SPEED_MAX = 1;

/** Rounds to 3 decimal places and drops trailing zeros so links stay short and free of float noise. */
function formatNumber(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}

/** Returns the current page address without its hash fragment. */
function defaultBase(): string {
  if (typeof window === 'undefined') return '';
  const href = window.location.href;
  const hashIndex = href.indexOf('#');
  return hashIndex === -1 ? href : href.slice(0, hashIndex);
}

/** Parses a strictly numeric string within `[min, max]`, or returns undefined when invalid. */
function parseNumber(raw: string | null, min: number, max: number): number | undefined {
  if (raw === null) return undefined;
  const trimmed = raw.trim();
  if (trimmed === '') return undefined;
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value < min || value > max) return undefined;
  return value;
}

/** Parses a place id if it is known. */
function parsePlace(raw: string | null): PlaceId | undefined {
  if (raw === null || !Object.hasOwn(WORLDS, raw)) return undefined;
  return raw as PlaceId;
}

/** Parses an object id if it is known. */
function parseObject(raw: string | null): ObjectId | undefined {
  if (raw === null || !Object.hasOwn(OBJECTS, raw)) return undefined;
  return raw as ObjectId;
}

/** Adds `key=value` only when the rounded value differs from `start`. */
function setIfDifferent(params: URLSearchParams, key: string, value: number, start: number): void {
  const formatted = formatNumber(value);
  if (formatted !== formatNumber(start)) params.set(key, formatted);
}

/**
 * Turns a Galileo lab state into a full shareable URL.
 * Only parameters that differ from the start state are included.
 */
export function linkTo(state: LabState, base: string = defaultBase()): string {
  const params = new URLSearchParams();
  const [bodyA, bodyB] = state.bodies;

  if (state.world.id !== START.world.id) params.set('place', state.world.id);
  if (bodyA.objectId !== START.bodies[0].objectId) params.set('a', bodyA.objectId);
  if (bodyB.objectId !== START.bodies[1].objectId) params.set('b', bodyB.objectId);
  setIfDifferent(params, 'h', state.rigHeightM, HEIGHT_START_M);
  setIfDifferent(params, 'ma', bodyA.tuning.mass, START.bodies[0].tuning.mass);
  setIfDifferent(params, 'sa', bodyA.tuning.size, START.bodies[0].tuning.size);
  setIfDifferent(params, 'mb', bodyB.tuning.mass, START.bodies[1].tuning.mass);
  setIfDifferent(params, 'sb', bodyB.tuning.size, START.bodies[1].tuning.size);
  setIfDifferent(params, 'speed', state.speed, START.speed);

  const query = params.toString();
  return query ? `${base}#/galileo?${query}` : `${base}#/galileo`;
}

/** Reads a query string into validated link choices. Unknown keys and bad values are ignored. */
export function readLink(query: string): LinkChoices {
  const params = new URLSearchParams(query);
  const choices: LinkChoices = {};

  const place = parsePlace(params.get('place'));
  const a = parseObject(params.get('a'));
  const b = parseObject(params.get('b'));
  const h = parseNumber(params.get('h'), HEIGHT_MIN_M, HEIGHT_MAX_M);
  const ma = parseNumber(params.get('ma'), MASS_MIN, MASS_MAX);
  const sa = parseNumber(params.get('sa'), SIZE_MIN, SIZE_MAX);
  const mb = parseNumber(params.get('mb'), MASS_MIN, MASS_MAX);
  const sb = parseNumber(params.get('sb'), SIZE_MIN, SIZE_MAX);
  const speed = parseNumber(params.get('speed'), SPEED_MIN, SPEED_MAX);

  if (place !== undefined) choices.place = place;
  if (a !== undefined) choices.a = a;
  if (b !== undefined) choices.b = b;
  if (h !== undefined) choices.h = h;
  if (ma !== undefined) choices.ma = ma;
  if (sa !== undefined) choices.sa = sa;
  if (mb !== undefined) choices.mb = mb;
  if (sb !== undefined) choices.sb = sb;
  if (speed !== undefined) choices.speed = speed;

  return choices;
}

/**
 * Applies validated link choices to a lab store in order: place, objects, tuning, height, speed.
 * Applying objects before tuning prevents `setObject` from wiping the tuning factors.
 */
export function applyLink(store: LabStore, choices: LinkChoices): void {
  if (choices.place !== undefined) store.setPlace(choices.place);

  if (choices.a !== undefined) store.setObject(0, choices.a);
  if (choices.b !== undefined) store.setObject(1, choices.b);

  if (choices.ma !== undefined || choices.sa !== undefined) {
    const current = store.getState().bodies[0].tuning;
    store.setTuning(0, { mass: choices.ma ?? current.mass, size: choices.sa ?? current.size });
  }
  if (choices.mb !== undefined || choices.sb !== undefined) {
    const current = store.getState().bodies[1].tuning;
    store.setTuning(1, { mass: choices.mb ?? current.mass, size: choices.sb ?? current.size });
  }

  if (choices.h !== undefined) store.setRigHeight(choices.h);
  if (choices.speed !== undefined) store.setSpeed(choices.speed);
}

/**
 * Copies a share address using the Clipboard API when allowed.
 * When clipboard access is unavailable or rejected, returns `{ copied: false, url }` for a manual selectable field.
 */
export async function copyLink(url: string): Promise<CopyResult> {
  if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
    return { copied: false, url };
  }
  try {
    await navigator.clipboard.writeText(url);
    return { copied: true, url };
  } catch {
    return { copied: false, url };
  }
}

/** The choices of an untouched lab. A link names only what differs from them, so they stand for everything it leaves out. */
export function startChoices(): Required<LinkChoices> {
  const { world, bodies, rigHeightM, speed } = initialLabState();
  const [a, b] = bodies;
  return {
    place: world.id, a: a.objectId, b: b.objectId, h: rigHeightM,
    ma: a.tuning.mass, sa: a.tuning.size, mb: b.tuning.mass, sb: b.tuning.size, speed,
  };
}
