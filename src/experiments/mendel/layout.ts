/**
 * Space and physical dimensions of the Mendel and the Peas monastery garden diorama.
 * The wooden raised bed sits on the shared table (`TABLE_Y = -0.45`) with its soil surface at `y = 0`.
 * Two parent pea plants stand along the back row; the interactive pod rack and wooden sorting tray
 * occupy the front workbench zone.
 *
 * Notice on scale: pea pods, seeds, and pollen grains are drawn far larger than real life
 * so visitors can clearly inspect colour ratios and watch traits disappear and reappear.
 */
import type { BatchSize } from './types';

/** Top of the site's shared wooden table beneath the garden raised bed. */
export const TABLE_Y = -0.45;

/** Outer dimensions of the raised wooden garden bed (soil top at y = 0). */
export const BED = {
  xMin: -5.2,
  xMax: 5.2,
  zMin: -3.2,
  zMax: 3.2,
  soilY: 0,
  rimHeight: 0.22,
} as const;

/** Base position of the left parent pea plant (default pure yellow `YY`). */
export const PARENT_A_POS = [-2.6, 0, -1.5] as const;

/** Base position of the right parent pea plant (default pure green `yy`). */
export const PARENT_B_POS = [2.6, 0, -1.5] as const;

/** Left flower pollination target coordinates (hand-swipe start/end). */
export const FLOWER_A_POS = [-2.25, 1.95, -1.15] as const;

/** Right flower pollination target coordinates (hand-swipe start/end). */
export const FLOWER_B_POS = [2.25, 1.95, -1.15] as const;

/** Position of the interactive pea pod suspended above/behind the sorting tray. */
export const POD_POS = [0, 0.72, 0.45] as const;

/** Centre of the wooden seed-sorting tray in the foreground. */
export const TRAY_POS = [0, 0.08, 1.55] as const;

/** Outer dimensions of the wooden seed-sorting tray. */
export const TRAY = {
  width: 5.4,
  depth: 1.85,
  wallHeight: 0.24,
} as const;

/** Selectable harvest batch sizes offered to the visitor. */
export const BATCH_SIZES: readonly BatchSize[] = [4, 16, 64, 200] as const;

/** Default deterministic RNG seed (year Mendel presented his paper). */
export const DEFAULT_SEED = 1865;

/** Duration of the golden pollen transfer arc across the flowers, seconds. */
export const POLLEN_ARC_DURATION_S = 1.1;

/** Duration of the pea pod splitting open, seconds. */
export const POD_OPEN_DURATION_S = 0.65;

/** Duration of a single pea seed dropping and bouncing into its tray slot, seconds. */
export const SEED_DROP_DURATION_S = 0.85;

/** Default camera framing base coordinates (kept Three.js-free for pure modules). */
export const HOME_VIEW = {
  position: [0, 5.4, 9.8] as const,
  target: [0, 0.75, 0.1] as const,
  fov: 38,
} as const;

/** Approximate bounding points kept comfortably inside the viewport on desktop and mobile. */
export const KEEP_IN_VIEW = [
  [-4.6, 0, -2.6],
  [4.6, 0, -2.6],
  [-4.6, 0, 2.7],
  [4.6, 0, 2.7],
  [-2.6, 2.5, -1.5],
  [2.6, 2.5, -1.5],
] as const;

/** Aiming box for the camera framing helper. */
export const AIM_BOX = {
  min: [-5.0, -0.2, -2.8] as const,
  max: [5.0, 2.6, 2.8] as const,
} as const;

/** Expected pixel padding reserved for the tool strip at the bottom/side of the viewport. */
export const TOOLS_PX = {
  bottom: 92,
  side: 16,
} as const;
