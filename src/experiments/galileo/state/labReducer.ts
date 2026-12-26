/**
 * Pure rules of the Galileo lab: (state, action, lab time) -> next state.
 * An action that changes nothing returns the very same state object, so nobody re-renders for it.
 */
import { CARRY_X_MAX, CARRY_X_MIN, HEIGHT_MAX_M, HEIGHT_MIN_M, HEIGHT_START_M, LANE_X } from '../layout';
import { DEFAULT_TUNING, EARTH, WORLDS, momentAt } from '../physics';
import type { BodyState, LabState, Lane, ObjectId, PlaceId, Tuning } from '../types';

/** Everything the visitor can do. */
export type LabAction =
  | { type: 'setPlace'; id: PlaceId }
  | { type: 'setObject'; lane: Lane; id: ObjectId }
  | { type: 'setTuning'; lane: Lane; tuning: Tuning }
  | { type: 'setRigHeight'; heightM: number }
  | { type: 'cutRopes'; lanes: readonly Lane[] }
  | { type: 'grab'; lane: Lane }
  | { type: 'carry'; lane: Lane; heightM: number; x: number }
  | { type: 'letGo'; lane: Lane }
  | { type: 'replay' }
  | { type: 'reset' }
  | { type: 'setSpeed'; speed: number }
  | { type: 'togglePause' };

/** Slowest and fastest lab speed. */
const SPEED_MIN = 0.1;
const SPEED_MAX = 1;
/** Allowed tuning factor ranges for mass and diameter. */
const TUNING_MASS_MIN = 0.1;
const TUNING_MASS_MAX = 10;
const TUNING_SIZE_MIN = 0.5;
const TUNING_SIZE_MAX = 2;
/** Lead time before a replay starts falling, lab seconds. */
const REPLAY_DELAY_S = 0.5;

/** Limits a value to [min, max]. */
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** A body hanging on the rope of its lane. */
function hang(lane: Lane, objectId: ObjectId, heightM: number, tuning: Tuning = DEFAULT_TUNING): BodyState {
  return { lane, objectId, tuning, mode: 'hanging', heightM, x: LANE_X[lane], releasedAtS: null };
}

/**
 * The lab as the visitor first finds it.
 * Heavy against light, both dense: they land almost together, which is the point of the lesson.
 * (A feather would need about 26 s from the start height, too long for a first look.)
 */
export function initialLabState(): LabState {
  return {
    world: EARTH,
    rigHeightM: HEIGHT_START_M,
    bodies: [hang(0, 'cannonball', HEIGHT_START_M), hang(1, 'musketBall', HEIGHT_START_M)],
    speed: 1,
    paused: false,
    replays: 0,
  };
}

/** Applies `change` to both bodies; keeps the old state object when neither body changed. */
function mapBodies(state: LabState, change: (body: BodyState) => BodyState): LabState {
  const [a, b] = state.bodies;
  const nextA = change(a);
  const nextB = change(b);
  return nextA === a && nextB === b ? state : { ...state, bodies: [nextA, nextB] };
}

/** Next state after `action` at lab time `nowS`. Values that are not finite numbers are ignored. */
export function labReducer(state: LabState, action: LabAction, nowS: number): LabState {
  switch (action.type) {
    case 'setPlace': {
      const world = WORLDS[action.id];
      const next = mapBodies(state, (body) =>
        body.mode === 'hanging' && body.heightM === state.rigHeightM && body.x === LANE_X[body.lane]
          ? body
          : hang(body.lane, body.objectId, state.rigHeightM, body.tuning),
      );
      if (next === state && state.world.id === world.id && state.replays === 0) return state;
      return { ...next, world, replays: 0 };
    }

    case 'setObject': {
      const next = mapBodies(state, (body) => {
        const isTarget = body.lane === action.lane;
        const objectId = isTarget ? action.id : body.objectId;
        const tuning = isTarget && action.id !== body.objectId ? DEFAULT_TUNING : body.tuning;
        if (body.mode === 'released') return hang(body.lane, objectId, state.rigHeightM, tuning);
        return objectId === body.objectId && tuning === body.tuning ? body : { ...body, objectId, tuning };
      });
      return next === state ? state : state.replays === 0 ? next : { ...next, replays: 0 };
    }

    case 'setTuning': {
      if (!Number.isFinite(action.tuning.mass) || !Number.isFinite(action.tuning.size)) return state;
      const mass = clamp(action.tuning.mass, TUNING_MASS_MIN, TUNING_MASS_MAX);
      const size = clamp(action.tuning.size, TUNING_SIZE_MIN, TUNING_SIZE_MAX);
      const next = mapBodies(state, (body) => {
        if (body.lane !== action.lane) return body;
        const unchanged = body.tuning.mass === mass && body.tuning.size === size;
        const tuning: Tuning = unchanged ? body.tuning : { mass, size };
        if (body.mode === 'released') return hang(body.lane, body.objectId, state.rigHeightM, tuning);
        return unchanged ? body : { ...body, tuning };
      });
      return next === state ? state : state.replays === 0 ? next : { ...next, replays: 0 };
    }

    case 'setRigHeight': {
      if (!Number.isFinite(action.heightM)) return state;
      const rigHeightM = clamp(action.heightM, HEIGHT_MIN_M, HEIGHT_MAX_M);
      const next = mapBodies(state, (body) => {
        const alreadyThere = body.mode === 'hanging' && body.heightM === rigHeightM;
        return body.mode === 'held' || alreadyThere ? body : hang(body.lane, body.objectId, rigHeightM, body.tuning);
      });
      if (next.rigHeightM === rigHeightM && next === state) return state;
      const replays = next.bodies !== state.bodies ? 0 : state.replays;
      return { ...next, rigHeightM, replays };
    }

    case 'cutRopes': {
      const next = mapBodies(state, (body) =>
        body.mode === 'hanging' && action.lanes.includes(body.lane) ? { ...body, mode: 'released', releasedAtS: nowS } : body,
      );
      return next === state ? state : { ...next, replays: 0 };
    }

    case 'grab':
      return mapBodies(state, (body) => {
        if (body.lane !== action.lane || body.mode === 'held') return body;
        const { heightM } = momentAt(body, state.world, nowS);
        return { ...body, mode: 'held', heightM, releasedAtS: null };
      });

    case 'carry': {
      if (!Number.isFinite(action.heightM) || !Number.isFinite(action.x)) return state;
      // The floor is the ground, not HEIGHT_MIN_M: a landed object must not jump up 2 m when lifted.
      const heightM = clamp(action.heightM, 0, HEIGHT_MAX_M);
      const x = clamp(action.x, CARRY_X_MIN, CARRY_X_MAX);
      return mapBodies(state, (body) => {
        const moves = body.lane === action.lane && body.mode === 'held' && (body.heightM !== heightM || body.x !== x);
        return moves ? { ...body, heightM, x } : body;
      });
    }

    case 'letGo': {
      const next = mapBodies(state, (body) =>
        body.lane === action.lane && body.mode === 'held' ? { ...body, mode: 'released', releasedAtS: nowS } : body,
      );
      return next === state ? state : { ...next, replays: 0 };
    }

    case 'replay': {
      const [a, b] = state.bodies;
      if (a.mode !== 'released' || b.mode !== 'released' || a.releasedAtS === null || b.releasedAtS === null) return state;
      const first = Math.min(a.releasedAtS, b.releasedAtS);
      const shift = nowS + REPLAY_DELAY_S - first;
      return {
        ...state,
        bodies: [
          { ...a, releasedAtS: a.releasedAtS + shift },
          { ...b, releasedAtS: b.releasedAtS + shift },
        ],
        replays: state.replays + 1,
      };
    }

    case 'reset': {
      const next = mapBodies(state, (body) =>
        body.mode === 'hanging' ? body : hang(body.lane, body.objectId, state.rigHeightM, body.tuning),
      );
      if (next === state && state.replays === 0) return state;
      return { ...next, replays: 0 };
    }

    case 'setSpeed': {
      if (!Number.isFinite(action.speed)) return state;
      const speed = clamp(action.speed, SPEED_MIN, SPEED_MAX);
      return speed === state.speed ? state : { ...state, speed };
    }

    case 'togglePause':
      return { ...state, paused: !state.paused };
  }
}
