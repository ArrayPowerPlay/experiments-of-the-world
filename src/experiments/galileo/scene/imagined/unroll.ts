/**
 * The shape of the hanging scroll as pure functions: a flat part of length `open` below the rod, and the rest wound up
 * in a spiral that curls towards the visitor. The same formulas are printed into the shader (`unrollGlsl`), so the picture, its
 * shadow and the wooden core in the roll always agree. `s` is the distance along the parchment from its upper end.
 */
import { ROLLER, SHEET, SHEET_FOOT_Y } from './places';

/** Radius of the wooden core in the roll, and how much the radius grows with every turn. */
export const CORE_RADIUS = 0.085;
const TURN_GROWTH = 0.03;

/** Length that lies over the rod at the upper end. */
export const OVER_ROD = ROLLER.radius * Math.PI * 0.6;
/** Flat length between the rod and the roll, when closed and when fully open. */
export const OPEN_MIN = 0.3;
export const OPEN_MAX = ROLLER.y - SHEET_FOOT_Y;
/** Whole length: about one turn and a half stays on the core even when the scroll is open, as in a real one. */
export const SHEET_LENGTH = OVER_ROD + OPEN_MAX + 0.95;

/** Radius of the roll while `rest` units of parchment are wound on it. */
export function rollRadius(rest: number): number {
  return Math.sqrt(CORE_RADIUS ** 2 + (Math.max(0, rest) * TURN_GROWTH) / Math.PI);
}

/** Angle, counted from the core, at which `rest` units have been wound. */
function windAngle(rest: number): number {
  return ((rollRadius(rest) - CORE_RADIUS) * 2 * Math.PI) / TURN_GROWTH;
}

/** Flat length for a progress of 0 (closed) to 1 (open). A little more than 1 is allowed: the soft bounce at the end. */
export function openLength(progress: number): number {
  return OPEN_MIN + (OPEN_MAX - OPEN_MIN) * Math.max(0, progress);
}

/** Middle of the roll: height, and distance in front of the hanging parchment. */
export function rollCentre(open: number): { y: number; z: number } {
  return { y: ROLLER.y - open, z: rollRadius(SHEET_LENGTH - OVER_ROD - open) };
}

/** Turn of the wooden core in radians; it stands still relative to the innermost turn of the parchment. */
export function coreTurn(open: number): number {
  return windAngle(SHEET_LENGTH - OVER_ROD - open);
}

/** Place (y, and z in front of the sheet plane) and front normal of the point `s` along the parchment, without any wind. */
export function sheetPoint(s: number, open: number): { y: number; z: number; ny: number; nz: number } {
  if (s < OVER_ROD) {
    const angle = (OVER_ROD - s) / ROLLER.radius;
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    return { y: ROLLER.y + ROLLER.radius * sin, z: ROLLER.radius * (cos - 1), ny: sin, nz: cos };
  }
  const down = s - OVER_ROD;
  if (down <= open) return { y: ROLLER.y - down, z: 0, ny: 0, nz: 1 };
  const rest = SHEET_LENGTH - OVER_ROD - open;
  const left = rest - (down - open);
  const angle = windAngle(rest) - windAngle(left);
  const radius = rollRadius(left);
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  return { y: ROLLER.y - open - radius * sin, z: rollRadius(rest) - radius * cos, ny: sin, nz: cos };
}

/** Height on the open parchment at the distance `s` from its upper end, and the reverse. */
export function heightAt(s: number): number {
  return ROLLER.y - (s - OVER_ROD);
}
export function distanceAt(y: number): number {
  return OVER_ROD + ROLLER.y - y;
}

/** Prints a number as a GLSL float. */
const f = (value: number): string => value.toFixed(6);

/**
 * Shader twin of `sheetPoint`: `vec4 sheetPoint(float s)` returns y, z, ny, nz. Declares `uOpen`.
 */
export const unrollGlsl = /* glsl */ `
uniform float uOpen;
float rollRadius(float rest) { return sqrt(${f(CORE_RADIUS ** 2)} + max(0.0, rest) * ${f(TURN_GROWTH / Math.PI)}); }
float windAngle(float rest) { return (rollRadius(rest) - ${f(CORE_RADIUS)}) * ${f((2 * Math.PI) / TURN_GROWTH)}; }
vec4 sheetPoint(float s) {
  if (s < ${f(OVER_ROD)}) {
    float a = (${f(OVER_ROD)} - s) / ${f(ROLLER.radius)};
    return vec4(${f(ROLLER.y)} + ${f(ROLLER.radius)} * sin(a), ${f(ROLLER.radius)} * (cos(a) - 1.0), sin(a), cos(a));
  }
  float down = s - ${f(OVER_ROD)};
  if (down <= uOpen) return vec4(${f(ROLLER.y)} - down, 0.0, 0.0, 1.0);
  float rest = ${f(SHEET_LENGTH - OVER_ROD)} - uOpen;
  float left = rest - (down - uOpen);
  float a = windAngle(rest) - windAngle(left);
  float r = rollRadius(left);
  return vec4(${f(ROLLER.y)} - uOpen - r * sin(a), rollRadius(rest) - r * cos(a), sin(a), cos(a));
}
`;

/** Width of the whole roll with its parchment, for the wooden core. */
export const CORE_HALF_LENGTH = SHEET.halfWidth + 0.06;
