/**
 * Layout plan, clearances, budgets, and pure helpers for the vacuum chamber.
 * Scene units match src/experiments/galileo/layout.ts (1 unit = 4 m, y is up, camera from +z).
 */
import { CARRY_X_MAX, CARRY_X_MIN, LANE_X, groundHeight } from '../../../layout';

/** Outer glass footprint of the tall chamber of this place. */
export const CASE_BOUNDS = {
  minX: 0.5,
  maxX: 5.1,
  minZ: -1.7,
  maxZ: 1.7,
  minY: 0,
  maxY: 15,
} as const;

/** Heights of the two ultra-slim horizontal brass transoms (clear of the 40 m start height at y = 10..11.2). */
export const TRANSOM_Y: readonly number[] = [4.2, 12.6];

/** Heights where the tower-to-mast braces cross the left wall (matches rigGeometry.ts). */
export const BRACE_COLLAR_Y: readonly number[] = [3.3, 6.4, 9.5, 12.1];

/** Placement and size of the small brass air pump beside the front-right corner of the case. */
export const PUMP_LAYOUT = {
  center: [6.06, 0, 0.92] as const,
  baseSize: [1.05, 0.14, 0.72] as const,
  cylinderHeight: 0.96,
  cylinderRadius: 0.17,
  gaugeRadius: 0.25,
  /** Angle around Y so the dial faces the start camera (+z, slightly +x). */
  gaugeYaw: 0.22,
} as const;

/** Start and end points of the suction hose joining the pump manifold to the chamber plinth. */
export const HOSE_ANCHORS = {
  casePort: [CASE_BOUNDS.maxX, 0.22, 0.92] as const,
  pumpPort: [5.66, 0.22, 0.92] as const,
} as const;

/** Hard performance ceilings of this place. */
export const CHAMBER_BUDGET = {
  maxDrawCalls: 45,
  maxTriangles: 250_000,
} as const;

/** Detail settings scaled for desktop or narrow phone screens. */
export interface ChamberBudget {
  readonly maxDrawCalls: number;
  readonly maxTriangles: number;
  readonly radialSegments: number;
  readonly hoseSegments: number;
  readonly gaugeTexturePx: number;
}

/** Returns the size of the glass box as [width, height, depth]. */
export function caseSize(): readonly [number, number, number] {
  return [
    CASE_BOUNDS.maxX - CASE_BOUNDS.minX,
    CASE_BOUNDS.maxY - CASE_BOUNDS.minY,
    CASE_BOUNDS.maxZ - CASE_BOUNDS.minZ,
  ];
}

/** Returns the center of the glass box as [x, y, z]. */
export function caseCenter(): readonly [number, number, number] {
  return [
    (CASE_BOUNDS.minX + CASE_BOUNDS.maxX) / 2,
    (CASE_BOUNDS.minY + CASE_BOUNDS.maxY) / 2,
    (CASE_BOUNDS.minZ + CASE_BOUNDS.maxZ) / 2,
  ];
}

/** Checks whether a world point sits strictly inside the glass case. */
export function isInsideCase(x: number, y: number, z: number): boolean {
  return (
    x > CASE_BOUNDS.minX &&
    x < CASE_BOUNDS.maxX &&
    y > CASE_BOUNDS.minY &&
    y < CASE_BOUNDS.maxY &&
    z > CASE_BOUNDS.minZ &&
    z < CASE_BOUNDS.maxZ
  );
}

/** Returns true when (x, z) stays clear of the drop lanes and the carried-object corridor. */
export function isClearOfDropLane(x: number, z: number, margin = 0.28): boolean {
  if (Math.abs(z) > 0.7 + margin) return true;
  if (x >= CARRY_X_MIN - margin && x <= CARRY_X_MAX + margin) return false;
  return LANE_X.every((lx) => Math.abs(x - lx) > margin);
}

/** Returns true when the ground height at (x, z) is exactly flat (y = 0). */
export function isPointOnFlatGround(x: number, z: number): boolean {
  return Math.abs(groundHeight(x, z)) < 1e-6;
}

/**
 * Converts a pressure fraction (0 = vacuum, 1 = 1 atm) to the dial needle angle in radians.
 * 0 points to the lower-left "0" mark (225 deg); 1 points to the lower-right mark (-45 deg).
 */
export function gaugeNeedleAngleRad(pressureAtm: number): number {
  const clamped = Math.min(1, Math.max(0, pressureAtm));
  const start = (5 * Math.PI) / 4; // lower-left (225 deg in math coords)
  const sweep = (3 * Math.PI) / 2; // clockwise sweep of 270 deg
  return start - clamped * sweep;
}

/** Returns geometry and texture detail budgets; halves segment detail below 700 px width. */
export function chamberBudget(viewportWidth: number): ChamberBudget {
  const narrow = viewportWidth < 700;
  return {
    maxDrawCalls: CHAMBER_BUDGET.maxDrawCalls,
    maxTriangles: CHAMBER_BUDGET.maxTriangles,
    radialSegments: narrow ? 10 : 20,
    hoseSegments: narrow ? 14 : 28,
    gaugeTexturePx: narrow ? 256 : 512,
  };
}

/** Simple deterministic Mulberry32 seeded PRNG returning values in [0, 1). */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
