/**
 * Pure sound planning for the Galileo lesson: which sounds happen at which lab time,
 * how loud they are, and how bright or muffled they sound. No React and no WebAudio here.
 */
import { LANE_X } from '../layout';
import { fallSpeed, fallTime, objectOf } from '../physics';
import type { BodyState, Lane, ObjectId, PlaceId, World } from '../types';

/** Same bounce cutoff as physics/momentAt.ts so sound matches the visible bounces. */
const MIN_BOUNCE_SPEED = 0.6;

/** Upper bound on scheduled bounce sounds per drop so ping-pong tails stay tidy. */
const MAX_BOUNCE_SOUNDS = 10;

/** What kind of discrete event is scheduled on the lab clock. */
export type SoundEventKind = 'ropeSnap' | 'landing' | 'bounce';

/** A single planned sound cue placed on the lab clock. */
export interface SoundEvent {
  /** Unique id per lane, release timestamp, kind, and bounce index (prevents double-play). */
  id: string;
  kind: SoundEventKind;
  lane: Lane;
  objectId: ObjectId;
  place: PlaceId;
  /** Exact lab time (seconds) when the sound should trigger. */
  labTimeS: number;
  /** Normalized amplitude before master volume (0..1). */
  gain: number;
  /** Natural pitch multiplier (always independent of lab slow-motion speed). */
  pitch: number;
  /** Low-pass filter cutoff (Hz): open on Earth, muffled on Mars, very dull in vacuum/Moon. */
  cutoffHz: number;
  /** Impact speed (m/s) for landings and bounces; 0 for rope snap. */
  impactSpeedMps: number;
  /** 0 for initial landing, 1+ for subsequent hops. */
  bounceIndex: number;
  /** True when sound is only a soft thud travelling through solid ground (vacuum / Moon). */
  groundConducted: boolean;
}

/** Continuous wind state for a place and pause flag. */
export interface WindPlan {
  active: boolean;
  /** Normalized steady gain (0..1). */
  gain: number;
  /** Low-pass cutoff frequency (Hz). */
  cutoffHz: number;
}

/** True when the place has practically no air to carry sound. */
function isAirless(place: PlaceId): boolean {
  return place === 'vacuum' || place === 'moon';
}

/** Low-pass cutoff frequency for airborne/ground sound in a given place. */
function placeCutoffHz(place: PlaceId): number {
  switch (place) {
    case 'earth':
      return 9000;
    case 'mars':
      return 1650;
    case 'vacuum':
    case 'moon':
      return 140;
  }
}

/** Amplitude factor for a given place (reflects air density or ground-only conduction). */
function placeGainFactor(place: PlaceId): number {
  switch (place) {
    case 'earth':
      return 1;
    case 'mars':
      return 0.4;
    case 'vacuum':
    case 'moon':
      return 0.16;
  }
}

/** Base pitch multiplier per lane so two identical objects still sound subtly distinct. */
function lanePitch(lane: Lane): number {
  return lane === 0 ? 1 : 1.03;
}

/** Clamps a number to [0, 1]. */
function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** Plans the ambient wind for the current place and pause state. */
export function planWind(place: PlaceId, paused: boolean): WindPlan {
  if (paused || isAirless(place)) {
    return { active: false, gain: 0, cutoffHz: 0 };
  }
  if (place === 'mars') {
    return { active: true, gain: 0.032, cutoffHz: 320 };
  }
  return { active: true, gain: 0.085, cutoffHz: 680 };
}

/**
 * Computes normalized landing loudness (0..1) from mass, impact speed, and place.
 * Heavy and fast impacts are loud (capped below clipping); a feather is barely audible.
 */
export function impactLoudness(massKg: number, speedMps: number, place: PlaceId): number {
  if (massKg <= 0 || speedMps <= 0) return 0;
  // Log-compressed mass term: feather (0.5 g) -> ~0.12, cannonball (2.72 kg) -> ~0.88, heavy tuned -> ~1.0.
  const massNorm = clamp01((Math.log10(massKg * 1000 + 1) - 0.1) / 3.95);
  // Smooth speed term: slow feather (1.5 m/s) -> ~0.26, fast drop (20 m/s) -> ~0.85.
  const speedNorm = clamp01(Math.sqrt(speedMps / 26));
  const raw = clamp01(massNorm * 0.72 * (0.28 + 0.72 * speedNorm) + speedNorm * 0.18 * massNorm);
  const scaled = raw * placeGainFactor(place);
  return clamp01(Math.min(0.95, scaled));
}

/**
 * Plans the rope-snap cue, landing cue, and bounce cues for a single body. The state does not say who let it go: it fell from
 * its rope when it started exactly below the beam, at `rigHeightM`; anywhere else a hand let it go, and no rope snaps.
 */
export function planBodyEvents(body: BodyState, world: World, rigHeightM = body.heightM): SoundEvent[] {
  if (body.mode !== 'released' || body.releasedAtS === null) return [];

  const place = world.id;
  const airless = isAirless(place);
  const cutoffHz = placeCutoffHz(place);
  const pitch = lanePitch(body.lane);
  const releaseKey = body.releasedAtS.toFixed(4);
  const object = objectOf(body);
  const events: SoundEvent[] = [];

  // Rope snap travels through the air; absent in vacuum and on the Moon.
  const wasCut = body.x === LANE_X[body.lane] && body.heightM === rigHeightM;
  if (!airless && wasCut) {
    events.push({
      id: `${body.lane}|${releaseKey}|ropeSnap|0`,
      kind: 'ropeSnap',
      lane: body.lane,
      objectId: body.objectId,
      place,
      labTimeS: body.releasedAtS,
      gain: place === 'mars' ? 0.14 : 0.34,
      pitch,
      cutoffHz,
      impactSpeedMps: 0,
      bounceIndex: 0,
      groundConducted: false,
    });
  }

  const duration = fallTime(object, world, body.heightM);
  const landsAtS = body.releasedAtS + duration;
  const impactSpeed = fallSpeed(object, world, duration);
  const landingGain = impactLoudness(object.massKg, impactSpeed, place);

  events.push({
    id: `${body.lane}|${releaseKey}|landing|0`,
    kind: 'landing',
    lane: body.lane,
    objectId: body.objectId,
    place,
    labTimeS: landsAtS,
    gain: landingGain,
    pitch,
    cutoffHz,
    impactSpeedMps: impactSpeed,
    bounceIndex: 0,
    groundConducted: airless,
  });

  // In vacuum and on the Moon, only the initial soft ground-conducted thud is played.
  if (airless || object.restitution <= 0) return events;

  // Match the exact geometric bounce schedule of physics/momentAt.ts.
  let launch = impactSpeed * object.restitution;
  let elapsedAfterLanding = 0;
  let bounceIndex = 1;
  while (launch >= MIN_BOUNCE_SPEED && bounceIndex <= MAX_BOUNCE_SOUNDS) {
    const hopDuration = (2 * launch) / world.gravity;
    elapsedAfterLanding += hopDuration;
    const hitSpeed = launch;
    const gain = impactLoudness(object.massKg, hitSpeed, place) * Math.max(0.2, 1 - bounceIndex * 0.08);
    if (gain >= 0.012) {
      events.push({
        id: `${body.lane}|${releaseKey}|bounce|${bounceIndex}`,
        kind: 'bounce',
        lane: body.lane,
        objectId: body.objectId,
        place,
        labTimeS: landsAtS + elapsedAfterLanding,
        gain,
        pitch: pitch * (1 + Math.min(0.18, bounceIndex * 0.025)),
        cutoffHz,
        impactSpeedMps: hitSpeed,
        bounceIndex,
        groundConducted: false,
      });
    }
    launch *= object.restitution;
    bounceIndex += 1;
  }

  return events;
}

/** Plans and time-sorts all sound events for both lanes. */
export function planDropEvents(bodies: readonly [BodyState, BodyState], world: World, rigHeightM?: number): SoundEvent[] {
  return bodies.flatMap((body) => planBodyEvents(body, world, rigHeightM)).sort(
    (a, b) => a.labTimeS - b.labTimeS,
  );
}

/**
 * Selects events whose labTimeS fell in `[prevLabTimeS, nowLabTimeS]` and are not
 * older than `maxLateS` seconds. Callers track played ids so events on the boundary
 * never play twice. Prevents playing drops from an earlier moment late.
 */
export function selectDueEvents(
  events: readonly SoundEvent[],
  prevLabTimeS: number,
  nowLabTimeS: number,
  maxLateS = 0.15,
): SoundEvent[] {
  if (nowLabTimeS < prevLabTimeS) return [];
  const earliestAllowed = nowLabTimeS - Math.max(0, maxLateS);
  return events.filter(
    (event) =>
      event.labTimeS >= prevLabTimeS &&
      event.labTimeS <= nowLabTimeS &&
      event.labTimeS >= earliestAllowed,
  );
}
