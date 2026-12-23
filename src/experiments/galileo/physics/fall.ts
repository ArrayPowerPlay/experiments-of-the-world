/**
 * Falling from rest with quadratic air drag, in closed form (no step-by-step integration).
 *   vt² = 2mg / (ρ·Cd·A),  h(t) = (vt²/g)·ln cosh(gt/vt),  T(h) = (vt/g)·arcosh(exp(g·h/vt²))
 * Written so that neither cosh nor exp can overflow and tiny values keep their precision.
 * The buoyancy of air is ignored.
 */
import type { DropObject, World } from '../types';

/** ln(cosh(x)) for x >= 0, precise near zero and safe for huge x. */
function lnCosh(x: number): number {
  if (x < 1) return Math.log1p(2 * Math.sinh(x / 2) ** 2);
  return x - Math.LN2 + Math.log1p(Math.exp(-2 * x));
}

/** arcosh(exp(y)) for y >= 0, precise near zero and safe for huge y. */
function arcoshExp(y: number): number {
  return y + Math.log1p(Math.sqrt(-Math.expm1(-2 * y)));
}

/** Highest speed (m/s) the object can reach while falling; Infinity without air. */
export function terminalSpeed(object: DropObject, world: World): number {
  const drag = world.airDensity * object.dragCoefficient * object.areaM2;
  return drag > 0 ? Math.sqrt((2 * object.massKg * world.gravity) / drag) : Infinity;
}

/** Metres fallen t seconds after release; 0 for t <= 0. Ignores the ground. */
export function fallDistance(object: DropObject, world: World, t: number): number {
  if (t <= 0) return 0;
  const g = world.gravity;
  const vt = terminalSpeed(object, world);
  if (vt === Infinity) return 0.5 * g * t * t;
  return ((vt * vt) / g) * lnCosh((g * t) / vt);
}

/** Speed (m/s) t seconds after release; 0 for t <= 0. Ignores the ground. */
export function fallSpeed(object: DropObject, world: World, t: number): number {
  if (t <= 0) return 0;
  const vt = terminalSpeed(object, world);
  if (vt === Infinity) return world.gravity * t;
  return vt * Math.tanh((world.gravity * t) / vt);
}

/** Seconds needed to fall heightM metres from rest; 0 for heights <= 0. */
export function fallTime(object: DropObject, world: World, heightM: number): number {
  if (heightM <= 0) return 0;
  const g = world.gravity;
  const vt = terminalSpeed(object, world);
  if (vt === Infinity) return Math.sqrt((2 * heightM) / g);
  return (vt / g) * arcoshExp((g * heightM) / (vt * vt));
}
