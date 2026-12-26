/**
 * Shared data types of the Galileo experiment.
 * Physics, state, scene and HUD all speak in these types; units are metres, kilograms and seconds unless noted.
 */

/** The two drop positions: 0 is nearer the tower, 1 is farther out. */
export type Lane = 0 | 1;

/** Every place where the experiment can be run. */
export type PlaceId = 'earth' | 'vacuum' | 'moon' | 'mars';

/** Every object the visitor can drop. */
export type ObjectId = 'cannonball' | 'musketBall' | 'apple' | 'basketball' | 'pingPongBall' | 'feather' | 'hammer';

/** Factors on an object's real mass and diameter; 1 means as in reality. */
export interface Tuning {
  mass: number;
  size: number;
}

/** True physical data plus how large the object is drawn. */
export interface DropObject {
  id: ObjectId;
  massKg: number;
  /** Frontal area in square metres. */
  areaM2: number;
  dragCoefficient: number;
  /** 0 = no bounce, 1 = perfect bounce. */
  restitution: number;
  /** Drawn radius in scene units (larger than life). */
  displayRadius: number;
}

/** The place where objects fall. */
export interface World {
  id: PlaceId;
  /** Metres per second squared. */
  gravity: number;
  /** Kilograms per cubic metre; 0 means vacuum. */
  airDensity: number;
}

/** What one object is doing. Its position while falling is not stored: it is computed by `momentAt`. */
export interface BodyState {
  lane: Lane;
  objectId: ObjectId;
  /** Factors on mass and size; changing the object resets this to 1,1. */
  tuning: Tuning;
  /** 'hanging' on its rope, 'held' by the visitor, or 'released' (falling or landed). */
  mode: 'hanging' | 'held' | 'released';
  /** Height of the lowest point, metres: current height when hanging/held, start height once released. */
  heightM: number;
  /** Scene x; equals the lane x unless the visitor carried the object sideways. */
  x: number;
  /** Lab time in seconds at the moment of release (may lie in the future during a replay), otherwise null. */
  releasedAtS: number | null;
}

/** Everything the visitor can change. Lab time is deliberately absent: read it with `labStore.now()`. */
export interface LabState {
  world: World;
  rigHeightM: number;
  bodies: readonly [BodyState, BodyState];
  /** Lab seconds per real second: 1, 0.5, 0.25 or 0.1. */
  speed: number;
  paused: boolean;
  /** Number of replays since the last real release. */
  replays: number;
}

/** Where a body is at one moment. */
export interface BodyMoment {
  heightM: number;
  /** Size of the velocity, never negative. */
  speedMps: number;
  /** True from the first contact on, also during the small bounces. */
  landed: boolean;
  /** Lab time of first contact (already known while falling), or null when not released. */
  landsAtS: number | null;
}
