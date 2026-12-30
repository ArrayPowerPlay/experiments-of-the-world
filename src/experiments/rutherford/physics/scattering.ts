/**
 * Pure Rutherford Coulomb and Thomson plum-pudding scattering physics.
 * Zero Three.js dependencies so every formula can be unit-tested directly.
 */
import { createRandom } from '../../../scene/random';
import { GOLD_Z } from '../layout';
import type { AngleKind, AtomModel, BurstResult, BurstSample, TrajectoryPoint } from '../types';

/** Electrostatic constant e² / (4πε₀) in MeV·fm. */
export const COULOMB_K_MEV_FM = 1.439964;

/** Historical Geiger–Marsden (1909) backscatter rates quoted in the lesson story. */
export const HISTORICAL_BACKSCATTER = {
  platinumRatio: 1 / 8000,
  goldOrder: '1 in 8,000–20,000',
} as const;

/** Bounds used when sampling 2D particle trajectories inside the atomic lens. */
export interface TrajectoryBounds {
  xMin: number;
  xMax: number;
  yMax: number;
}

/** Default atomic-lens trajectory clipping bounds. */
export const DEFAULT_TRAJECTORY_BOUNDS: TrajectoryBounds = {
  xMin: -2.2,
  xMax: 2.2,
  yMax: 2.2,
};

/** Visual distance-of-closest-approach scale (scene units) inside the atomic lens. */
const DRAWN_D0 = 0.42;

/** Minimum |b / d0| treated as a pure head-on collision returning along the incoming axis. */
const HEAD_ON_EPS = 1e-6;

/**
 * Classical head-on distance of closest approach `d0` in femtometres (fm)
 * for an alpha particle (charge +2e) approaching a nucleus of charge +Ze.
 */
export function closestApproachD0(energyMev: number, targetZ: number = GOLD_Z): number {
  const safeEnergy = Math.max(energyMev, 1e-6);
  return (2 * targetZ * COULOMB_K_MEV_FM) / safeEnergy;
}

/**
 * Exact Rutherford Coulomb deflection angle in degrees for normalised impact parameter `b / d0`.
 * Returns `180` for an exact head-on collision (`b / d0 === 0`) and `±90°` at `|b / d0| = 0.5`.
 */
export function coulombDeflectionDeg(bOverD0: number): number {
  if (!Number.isFinite(bOverD0) || Math.abs(bOverD0) < 1e-12) return 180;
  const sign = bOverD0 < 0 ? -1 : 1;
  const rad = 2 * Math.atan(1 / (2 * Math.abs(bOverD0)));
  return sign * ((rad * 180) / Math.PI);
}

/**
 * Smooth tiny deflection predicted by Thomson's plum-pudding model (degrees).
 * Always stays strictly below 0.9° and never backscatters.
 */
export function plumPuddingDeflectionDeg(bNorm: number): number {
  if (!Number.isFinite(bNorm)) return 0;
  return 0.75 * Math.exp(-0.4 * bNorm * bNorm) * Math.tanh(bNorm * 2);
}

/** Dispatches deflection angle calculation to the active atomic model. */
export function deflectionDeg(bOverD0: number, model: AtomModel): number {
  return model === 'nuclear' ? coulombDeflectionDeg(bOverD0) : plumPuddingDeflectionDeg(bOverD0);
}

/** Classifies a deflection angle in degrees into straight, deflected, or backscatter. */
export function classifyAngle(angleDeg: number): AngleKind {
  const absAngle = Math.abs(angleDeg);
  if (absAngle < 15) return 'straight';
  if (absAngle <= 90) return 'deflected';
  return 'backscatter';
}

/** Clamps a point list strictly to the requested bounding box along each segment. */
function isInside(p: TrajectoryPoint, bounds: TrajectoryBounds): boolean {
  return p.x >= bounds.xMin - 1e-6 && p.x <= bounds.xMax + 1e-6 && Math.abs(p.y) <= bounds.yMax + 1e-6;
}

/**
 * Linearly clips a polyline segment going from inside point `inside` to outside point `outside`
 * against the rectangular `bounds`.
 */
function clipSegment(inside: TrajectoryPoint, outside: TrajectoryPoint, bounds: TrajectoryBounds): TrajectoryPoint {
  let t = 1;
  const dx = outside.x - inside.x;
  const dy = outside.y - inside.y;

  if (outside.x < bounds.xMin && dx < 0) t = Math.min(t, (bounds.xMin - inside.x) / dx);
  if (outside.x > bounds.xMax && dx > 0) t = Math.min(t, (bounds.xMax - inside.x) / dx);
  if (outside.y > bounds.yMax && dy > 0) t = Math.min(t, (bounds.yMax - inside.y) / dy);
  if (outside.y < -bounds.yMax && dy < 0) t = Math.min(t, (-bounds.yMax - inside.y) / dy);

  const clampedT = Math.max(0, Math.min(1, t));
  return {
    x: inside.x + dx * clampedT,
    y: inside.y + dy * clampedT,
  };
}

/**
 * Samples a smooth 2D trajectory for an alpha particle entering from the left (`bounds.xMin`)
 * and interacting with a gold atom centred at `[0, 0]`.
 *
 * - In `'nuclear'` mode, computes the exact analytical repulsive Coulomb hyperbola.
 *   For a head-on hit (`|bOverD0| ≈ 0`), the particle reaches `x = -DRAWN_D0` and reverses back to `xMin`.
 * - In `'plum'` mode, computes a nearly straight path with a tiny deflection (`< 0.9°`).
 */
export function sampleTrajectory(
  bOverD0: number,
  model: AtomModel,
  bounds: TrajectoryBounds = DEFAULT_TRAJECTORY_BOUNDS,
  segments: number = 72,
): readonly TrajectoryPoint[] {
  const count = Math.max(8, Math.floor(segments));
  const safeB = Number.isFinite(bOverD0) ? bOverD0 : 0;

  if (model === 'plum') {
    const thetaRad = (plumPuddingDeflectionDeg(safeB) * Math.PI) / 180;
    const slope = Math.tan(thetaRad);
    const yIn = Math.max(-bounds.yMax * 0.95, Math.min(bounds.yMax * 0.95, safeB * DRAWN_D0));
    const points: TrajectoryPoint[] = [];

    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const x = bounds.xMin + (bounds.xMax - bounds.xMin) * t;
      // Smooth blend from horizontal beam into the tiny outgoing slope around the atom at x = 0.
      const blend = 0.5 * (1 + Math.tanh(x * 1.4));
      const y = yIn + slope * x * blend;
      points.push({
        x,
        y: Math.max(-bounds.yMax, Math.min(bounds.yMax, y)),
      });
    }
    return points;
  }

  // Exact head-on Coulomb rebound along the negative x-axis.
  if (Math.abs(safeB) < HEAD_ON_EPS) {
    const half = Math.floor(count / 2);
    const points: TrajectoryPoint[] = [];
    const turnX = -DRAWN_D0;
    for (let i = 0; i <= half; i++) {
      const t = i / half;
      // Slow down slightly near closest approach using cosine easing.
      const ease = Math.sin((t * Math.PI) / 2);
      points.push({ x: bounds.xMin + (turnX - bounds.xMin) * ease, y: 0 });
    }
    for (let i = 1; i <= count - half; i++) {
      const t = i / (count - half);
      const ease = 1 - Math.cos((t * Math.PI) / 2);
      points.push({ x: turnX + (bounds.xMin - turnX) * ease, y: 0 });
    }
    return points;
  }

  // Analytical repulsive Coulomb hyperbola: r(u) = p / (e * cos(u) - 1)
  const absB = Math.abs(safeB);
  const sign = safeB < 0 ? -1 : 1;
  const e = Math.sqrt(1 + 4 * absB * absB);
  const p = 0.5 * DRAWN_D0 * (e * e - 1);
  const uInf = Math.acos(1 / e);

  // Far-field cutoff slightly beyond the bounding box diagonal so clipping stays exact.
  const rMax = Math.hypot(bounds.xMax - bounds.xMin, 2 * bounds.yMax) * 1.25;
  const cosLimit = Math.min(1, Math.max(-1, (1 + p / rMax) / e));
  const uLimit = Math.min(uInf * 0.9995, Math.acos(cosLimit));

  // Orient periapsis at α = π - uInf so the incoming asymptote (u = +uInf) enters from (-∞, +b)
  // and the outgoing asymptote (u = -uInf) leaves at deflection angle +θ = π - 2*uInf.
  const alpha = Math.PI - uInf;
  const rawPoints: TrajectoryPoint[] = [];

  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const u = uLimit * (1 - 2 * t);
    const denom = e * Math.cos(u) - 1;
    const r = p / Math.max(denom, 1e-6);
    const angle = alpha + u;
    rawPoints.push({
      x: r * Math.cos(angle),
      y: sign * r * Math.sin(angle),
    });
  }

  // Trim raw hyperbola cleanly to the bounding box while preserving smooth entry and exit.
  const clipped: TrajectoryPoint[] = [];
  let entered = false;

  for (let i = 0; i < rawPoints.length; i++) {
    const curr = rawPoints[i];
    if (!curr) continue;
    const inside = isInside(curr, bounds);

    if (inside) {
      const prev = i > 0 ? rawPoints[i - 1] : undefined;
      if (!entered && prev) {
        clipped.push(clipSegment(curr, prev, bounds));
      }
      clipped.push(curr);
      entered = true;
    } else if (entered) {
      const prev = rawPoints[i - 1];
      if (prev) clipped.push(clipSegment(prev, curr, bounds));
      break;
    }
  }

  if (clipped.length >= 2) return clipped;

  // Fallback for very large |b| outside the vertical box: straight line clamped to yMax.
  const yClamp = Math.max(-bounds.yMax, Math.min(bounds.yMax, safeB * DRAWN_D0));
  return [
    { x: bounds.xMin, y: yClamp },
    { x: bounds.xMax, y: yClamp },
  ];
}

/**
 * Generates a deterministic seeded burst of alpha particles for interactive exploration.
 *
 * Educational sampling note: in a real gold foil experiment, only ~1 in 8,000–20,000 particles
 * bounces backward (`HISTORICAL_BACKSCATTER`). For this interactive close-up right next to a
 * single gold nucleus, nuclear bursts sample across three regimes so visitors see most particles
 * pass straight through (`|θ| < 15°`), a noticeable fraction deflect (`15°–90°`), and occasional
 * near-head-on hits bounce back (`|θ| > 90°`) without clicking 20,000 times.
 */
export function runBurst(count: number, model: AtomModel, seed: number): BurstResult {
  const total = Math.max(1, Math.floor(count));
  const rng = createRandom(seed);
  const samples: BurstSample[] = [];
  let straight = 0;
  let deflected = 0;
  let backscatter = 0;
  let lastAngleDeg = 0;

  for (let i = 0; i < total; i++) {
    let bOverD0: number;
    if (model === 'nuclear') {
      const roll = rng();
      const sign = rng() < 0.5 ? -1 : 1;
      if (roll < 0.08) {
        bOverD0 = sign * rng() * 0.48;
      } else if (roll < 0.3) {
        bOverD0 = sign * (0.52 + rng() * 2.98);
      } else {
        bOverD0 = sign * (3.9 + rng() * 14.1);
      }
    } else {
      bOverD0 = (rng() * 2 - 1) * 3.2;
    }

    const angleDeg = deflectionDeg(bOverD0, model);
    const kind = classifyAngle(angleDeg);

    if (kind === 'straight') straight += 1;
    else if (kind === 'deflected') deflected += 1;
    else backscatter += 1;

    lastAngleDeg = angleDeg;
    samples.push({ bOverD0, angleDeg, kind });
  }

  return {
    model,
    count: total,
    straight,
    deflected,
    backscatter,
    lastAngleDeg,
    samples,
  };
}
