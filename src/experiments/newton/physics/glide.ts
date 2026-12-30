/**
 * Spring-smoothed picture of the Newton lesson state (`shownSetup`) and per-frame cached `liveTrace()`.
 * Stepped once per frame by the scene hands; zero allocations inside the frame loop unless the set-up changes.
 */
import { createSpring, resetSpring, stepSpring } from '../../../scene/motion/spring';
import { newtonStore } from '../state/newtonStore';
import type { GlassId, LightTrace } from '../types';
import { traceLight } from './trace';

/** Spring smoothing time constants in seconds. */
const TURN_SMOOTH_S = 0.09;
const NM_SMOOTH_S = 0.08;
const PRESENCE_SMOOTH_S = 0.14;

/** Smoothly interpolated values read directly by 3D scene components each frame. */
export interface ShownSetup {
  glass: GlassId;
  turnDeg: number;
  boardNm: number;
  /** Presence of the board with the hole, smoothly moving between 0 (hidden) and 1 (in place). */
  board: number;
  /** Presence of the second upside-down prism, smoothly moving between 0 (hidden) and 1 (in place). */
  second: number;
  imagined: boolean;
}

const initial = newtonStore.getState();
const turnSpring = createSpring(initial.prismTurnDeg);
const nmSpring = createSpring(initial.boardNm);
const boardSpring = createSpring(initial.board ? 1 : 0);
const secondSpring = createSpring(initial.second ? 1 : 0);

/** Live mutable smoothed set-up; updated in place by `stepGlide`. */
export const shownSetup: ShownSetup = {
  glass: initial.glass,
  turnDeg: initial.prismTurnDeg,
  boardNm: initial.boardNm,
  board: initial.board ? 1 : 0,
  second: initial.second ? 1 : 0,
  imagined: initial.imagined,
};

let cachedTrace: LightTrace | null = null;
let traceDirty = true;

/** Clamps a presence value strictly to `[0, 1]`. */
function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

/** Snaps all springs and `shownSetup` immediately to the current store state. */
export function resetGlide(): void {
  const s = newtonStore.getState();
  resetSpring(turnSpring, s.prismTurnDeg);
  resetSpring(nmSpring, s.boardNm);
  resetSpring(boardSpring, s.board ? 1 : 0);
  resetSpring(secondSpring, s.second ? 1 : 0);
  shownSetup.glass = s.glass;
  shownSetup.turnDeg = s.prismTurnDeg;
  shownSetup.boardNm = s.boardNm;
  shownSetup.board = s.board ? 1 : 0;
  shownSetup.second = s.second ? 1 : 0;
  shownSetup.imagined = s.imagined;
  traceDirty = true;
}

/** Steps the smoothing springs toward `newtonStore.getState()` by `deltaS` seconds. Call once per frame. */
export function stepGlide(deltaS: number): void {
  const s = newtonStore.getState();
  const prevGlass = shownSetup.glass;
  const prevTurn = shownSetup.turnDeg;
  const prevNm = shownSetup.boardNm;
  const prevBoard = shownSetup.board;
  const prevSecond = shownSetup.second;
  const prevImagined = shownSetup.imagined;

  if (deltaS > 0 && Number.isFinite(deltaS)) {
    const dt = Math.min(deltaS, 0.1);
    shownSetup.turnDeg = stepSpring(turnSpring, s.prismTurnDeg, TURN_SMOOTH_S, dt);
    shownSetup.boardNm = stepSpring(nmSpring, s.boardNm, NM_SMOOTH_S, dt);
    shownSetup.board = clamp01(stepSpring(boardSpring, s.board ? 1 : 0, PRESENCE_SMOOTH_S, dt));
    shownSetup.second = clamp01(stepSpring(secondSpring, s.second ? 1 : 0, PRESENCE_SMOOTH_S, dt));
  }

  shownSetup.glass = s.glass;
  shownSetup.imagined = s.imagined;

  if (
    shownSetup.glass !== prevGlass ||
    shownSetup.imagined !== prevImagined ||
    Math.abs(shownSetup.turnDeg - prevTurn) > 1e-5 ||
    Math.abs(shownSetup.boardNm - prevNm) > 1e-4 ||
    Math.abs(shownSetup.board - prevBoard) > 1e-4 ||
    Math.abs(shownSetup.second - prevSecond) > 1e-4
  ) {
    traceDirty = true;
  }
}

/** Returns the light trace for `shownSetup`, recomputed at most once per change. */
export function liveTrace(): LightTrace {
  if (traceDirty || cachedTrace === null) {
    cachedTrace = traceLight({
      glass: shownSetup.glass,
      prismTurnDeg: shownSetup.turnDeg,
      board: shownSetup.board > 0.5,
      boardNm: shownSetup.boardNm,
      second: shownSetup.second > 0.5,
      imagined: shownSetup.imagined,
    });
    traceDirty = false;
  }
  return cachedTrace;
}
