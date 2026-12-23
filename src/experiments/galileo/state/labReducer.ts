/**
 * Pure rules of the Galileo lab: (state, action, lab time) -> next state.
 * An action that changes nothing returns the very same state object, so nobody re-renders for it.
 */
import { CARRY_X_MAX, CARRY_X_MIN, HEIGHT_MAX_M, HEIGHT_MIN_M, HEIGHT_START_M, LANE_X } from '../layout';
import { EARTH, momentAt } from '../physics';
import type { BodyState, LabState, Lane, ObjectId } from '../types';

/** Everything the visitor can do. */
export type LabAction =
  | { type: 'setObject'; lane: Lane; id: ObjectId }
  | { type: 'setRigHeight'; heightM: number }
  | { type: 'cutRopes'; lanes: readonly Lane[] }
  | { type: 'grab'; lane: Lane }
  | { type: 'carry'; lane: Lane; heightM: number; x: number }
  | { type: 'letGo'; lane: Lane }
  | { type: 'reset' }
  | { type: 'setSpeed'; speed: number }
  | { type: 'togglePause' };

/** Slowest and fastest lab speed. */
const SPEED_MIN = 0.1;
const SPEED_MAX = 1;

/** Limits a value to [min, max]. */
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** A body hanging on the rope of its lane. */
function hang(lane: Lane, objectId: ObjectId, heightM: number): BodyState {
  return { lane, objectId, mode: 'hanging', heightM, x: LANE_X[lane], releasedAtS: null };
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
    case 'setObject':
      return mapBodies(state, (body) => {
        const objectId = body.lane === action.lane ? action.id : body.objectId;
        if (body.mode === 'released') return hang(body.lane, objectId, state.rigHeightM);
        return objectId === body.objectId ? body : { ...body, objectId };
      });

    case 'setRigHeight': {
      if (!Number.isFinite(action.heightM)) return state;
      const rigHeightM = clamp(action.heightM, HEIGHT_MIN_M, HEIGHT_MAX_M);
      const next = mapBodies(state, (body) => {
        const alreadyThere = body.mode === 'hanging' && body.heightM === rigHeightM;
        return body.mode === 'held' || alreadyThere ? body : hang(body.lane, body.objectId, rigHeightM);
      });
      return next.rigHeightM === rigHeightM ? next : { ...next, rigHeightM };
    }

    case 'cutRopes':
      return mapBodies(state, (body) =>
        body.mode === 'hanging' && action.lanes.includes(body.lane) ? { ...body, mode: 'released', releasedAtS: nowS } : body,
      );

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

    case 'letGo':
      return mapBodies(state, (body) =>
        body.lane === action.lane && body.mode === 'held' ? { ...body, mode: 'released', releasedAtS: nowS } : body,
      );

    case 'reset':
      return mapBodies(state, (body) =>
        body.mode === 'hanging' ? body : hang(body.lane, body.objectId, state.rigHeightM),
      );

    case 'setSpeed': {
      if (!Number.isFinite(action.speed)) return state;
      const speed = clamp(action.speed, SPEED_MIN, SPEED_MAX);
      return speed === state.speed ? state : { ...state, speed };
    }

    case 'togglePause':
      return { ...state, paused: !state.paused };
  }
}
