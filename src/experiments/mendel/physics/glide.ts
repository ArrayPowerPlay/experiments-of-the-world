/**
 * Pure animation timing and spring-smoothed state helpers for the Mendel garden diorama.
 * Zero Three.js dependencies. All trajectories are pure functions of elapsed lab time
 * and never return NaN or Infinity.
 */
import { createSpring, resetSpring, stepSpring } from '../../../scene/motion/spring';
import {
  POD_OPEN_DURATION_S,
  POD_POS,
  POLLEN_ARC_DURATION_S,
  SEED_DROP_DURATION_S,
  TRAY,
  TRAY_POS,
} from '../layout';
import type { MendelState, Phenotype, SeedDropPose, ShownMendelSetup } from '../types';

/** Spring smoothing time constants, seconds. */
const IMAGINED_SMOOTH_S = 0.16;
const POD_SMOOTH_S = 0.14;

/** Clamps `value` to `[0, 1]`, mapping non-finite inputs to `0`. */
function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

/** Cubic smoothstep easing on `[0, 1]`. */
function smoothstep(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

const imaginedSpring = createSpring(0);
const podSpring = createSpring(0);

/** Live mutable smoothed bench values read by 3D scene components inside `useFrame`. */
export const shownSetup: ShownMendelSetup = {
  imaginedBlend: 0,
  podOpenness: 0,
};

/** Snaps all springs and `shownSetup` immediately to `state` with zero velocity. */
export function resetShownSetup(state: MendelState): void {
  const imaginedTarget = state.imagined ? 1 : 0;
  const podTarget = state.podOpen ? 1 : 0;

  resetSpring(imaginedSpring, imaginedTarget);
  resetSpring(podSpring, podTarget);

  shownSetup.imaginedBlend = imaginedTarget;
  shownSetup.podOpenness = podTarget;
}

/**
 * Advances `shownSetup` toward `state` by `realDeltaS` seconds.
 * When `reducedMotion` is `true`, snaps immediately to `state`.
 */
export function stepShownSetup(state: MendelState, realDeltaS: number, reducedMotion: boolean): void {
  if (reducedMotion) {
    resetShownSetup(state);
    return;
  }
  if (realDeltaS <= 0 || !Number.isFinite(realDeltaS)) return;

  const dt = Math.min(realDeltaS, 0.1);
  const imaginedTarget = state.imagined ? 1 : 0;
  const podTarget = state.podOpen ? 1 : 0;

  shownSetup.imaginedBlend = clamp01(stepSpring(imaginedSpring, imaginedTarget, IMAGINED_SMOOTH_S, dt));
  shownSetup.podOpenness = clamp01(stepSpring(podSpring, podTarget, POD_SMOOTH_S, dt));
}

/**
 * Normalised golden pollen arc progress in `[0, 1]` over `POLLEN_ARC_DURATION_S` (~1.1 s).
 * Returns `0` for non-positive or non-finite elapsed time, `1` once complete.
 */
export function pollenProgress(elapsedS: number): number {
  if (!(elapsedS > 0) || !Number.isFinite(elapsedS)) return 0;
  return smoothstep(elapsedS / POLLEN_ARC_DURATION_S);
}

/**
 * Normalised pea pod split-open progress in `[0, 1]` over `POD_OPEN_DURATION_S` (~0.65 s).
 * Returns `0` for non-positive or non-finite elapsed time, `1` once fully open.
 */
export function podOpenProgress(elapsedS: number): number {
  if (!(elapsedS > 0) || !Number.isFinite(elapsedS)) return 0;
  const t = clamp01(elapsedS / POD_OPEN_DURATION_S);
  // Ease-out cubic so the pod pops open briskly and settles gently.
  return 1 - (1 - t) * (1 - t) * (1 - t);
}

/**
 * Computes a deterministic resting slot inside the sorting tray for seed `index`.
 * Yellow seeds settle in the left compartment, blended seeds near the centre, and
 * green seeds in the right compartment.
 */
export function seedTraySlot(
  index: number,
  total: number,
  phenotype: Phenotype,
): { x: number; y: number; z: number } {
  const safeIndex = Number.isFinite(index) ? Math.max(0, Math.floor(index)) : 0;
  const safeTotal = Number.isFinite(total) ? Math.max(1, Math.floor(total)) : 1;

  // Compartment bounds inside TRAY (keeping clear of the outer rim and dark centre divider).
  const halfW = TRAY.width * 0.5 - 0.32;
  const halfD = TRAY.depth * 0.5 - 0.28;
  let xMin = -halfW;
  let xMax = -0.32;
  if (phenotype === 'green') {
    xMin = 0.32;
    xMax = halfW;
  } else if (phenotype === 'blended') {
    xMin = -1.32;
    xMax = -0.32;
  }

  const density = safeTotal <= 16 ? 4 : safeTotal <= 64 ? 6 : 10;
  const cols = density;
  const rows = Math.max(2, Math.round(density * 0.7));
  const perLayer = cols * rows;

  const layer = Math.floor(safeIndex / perLayer);
  const inLayer = safeIndex % perLayer;
  const col = inLayer % cols;
  const row = Math.floor(inLayer / cols);

  const u = cols > 1 ? col / (cols - 1) : 0.5;
  const v = rows > 1 ? row / (rows - 1) : 0.5;

  // Slight deterministic jitter so peas look natural rather than rigid grid pixels.
  const jitterX = (((safeIndex * 37) % 11) - 5) * 0.012;
  const jitterZ = (((safeIndex * 53) % 11) - 5) * 0.012;

  const x = TRAY_POS[0] + xMin + u * (xMax - xMin) + jitterX;
  const z = TRAY_POS[2] - halfD + v * (halfD * 2) + jitterZ;
  const seedRadius = safeTotal <= 16 ? 0.115 : safeTotal <= 64 ? 0.088 : 0.062;
  const y = TRAY_POS[1] + 0.06 + seedRadius + layer * seedRadius * 1.45;

  return { x, y, z };
}

/**
 * Pure pose `{ x, y, z, scale }` of one pea seed dropping from the opening pod into its
 * sorting-tray compartment with a small parabolic bounce.
 */
export function seedDropPose(
  index: number,
  total: number,
  phenotype: Phenotype,
  elapsedS: number,
): SeedDropPose {
  const safeIndex = Number.isFinite(index) ? Math.max(0, Math.floor(index)) : 0;
  const safeTotal = Number.isFinite(total) ? Math.max(1, Math.floor(total)) : 1;
  const target = seedTraySlot(safeIndex, safeTotal, phenotype);

  const baseScale = safeTotal <= 16 ? 1.0 : safeTotal <= 64 ? 0.78 : 0.56;
  const staggerS = safeTotal > 1 ? Math.min(0.45, (safeIndex / safeTotal) * 0.42) : 0;
  const localT = Number.isFinite(elapsedS) ? elapsedS - staggerS : -1;

  if (localT <= 0) {
    // Still nestled inside the pod seam before release.
    const spreadX = ((safeIndex / Math.max(1, safeTotal - 1)) - 0.5) * 1.3;
    return {
      x: POD_POS[0] + spreadX,
      y: POD_POS[1],
      z: POD_POS[2],
      scale: 0,
    };
  }

  const u = clamp01(localT / SEED_DROP_DURATION_S);
  const startX = POD_POS[0] + ((safeIndex / Math.max(1, safeTotal - 1)) - 0.5) * 1.1;
  const startY = POD_POS[1] - 0.04;
  const startZ = POD_POS[2];

  // Horizontal travel completes smoothly over the full drop.
  const easeH = smoothstep(u);
  const x = startX + (target.x - startX) * easeH;
  const z = startZ + (target.z - startZ) * easeH;

  // Vertical fall with one crisp bounce at u = 0.72.
  let y: number;
  if (u < 0.72) {
    const f = u / 0.72;
    const arc = Math.sin(f * Math.PI) * 0.22;
    y = startY + (target.y - startY) * (f * f) + arc;
  } else {
    const b = (u - 0.72) / 0.28;
    const bounceHeight = 0.14;
    y = target.y + 4 * bounceHeight * b * (1 - b);
  }

  // Scale pops in rapidly as the pod releases the seed.
  const scale = baseScale * clamp01(u / 0.12);

  return { x, y, z, scale };
}
