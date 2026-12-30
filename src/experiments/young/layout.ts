/**
 * Space and physical dimensions of the Young double-slit diorama.
 * The optical bench runs along the x-axis on the shared wooden table (`TABLE_Y = -0.45`):
 * lamp at the left (`SOURCE_X`), double-slit plate (`SLIT_X`), ripple bed between slits and screen,
 * and upright cream viewing screen at the right (`SCREEN_X`).
 *
 * Notice on scale: real light wavelengths are ~0.4–0.7 µm and real slits are 0.1–0.5 mm apart.
 * The slits and waves on the bench are drawn far larger and slower so the interference pattern can be seen.
 */

/** Top of the site's wooden table beneath the bench plinth. */
export const TABLE_Y = -0.45;

/** Outer dimensions of the bench base plinth (resting on TABLE_Y, top surface at y = 0). */
export const BENCH = {
  xMin: -5.8,
  xMax: 5.4,
  zMin: -3.0,
  zMax: 3.0,
  plinthTop: 0,
  bedY: 0.36,
  railHalfZ: 1.55,
  railHeight: 0.14,
} as const;

/** Optical axis height above y = 0 where the lamp aperture, slit centres, and screen centre sit. */
export const OPTIC_Y = 1.75;

/** Height of the horizontal ripple plane above the dark slate bed (low enough to see slit plates clearly). */
export const WAVE_FIELD_Y = 0.44;

/** x position of the collimated light source aperture. */
export const SOURCE_X = -4.6;

/** x position of the double-slit brass plate. */
export const SLIT_X = -2.0;

/** x position of the front face of the upright parchment viewing screen. */
export const SCREEN_X = 4.4;

/** Viewing screen physical bounds in scene units (centred on z = 0, optical axis at OPTIC_Y). */
export const SCREEN = {
  x: SCREEN_X,
  halfWidth: 2.55,
  bottomY: 0.4,
  topY: 3.1,
  thickness: 0.18,
} as const;

/** Physical distance from the slits to the screen in the real calculation, metres. */
export const SCREEN_DISTANCE_M = 1.0;

/** Fixed width of each individual slit in the real calculation, micrometres. */
export const SLIT_WIDTH_UM = 40;

/** Real horizontal half-width represented by the viewing screen, millimetres (±15 mm -> 30 mm total). */
export const SCREEN_REAL_HALF_WIDTH_MM = 15;

/** Allowed visible light wavelengths, nanometres, and default green. */
export const WAVELENGTH_RANGE_NM = { min: 400, max: 700, start: 550 } as const;

/** Allowed centre-to-centre slit separations, micrometres, and default value. */
export const SEPARATION_RANGE_UM = { min: 100, max: 500, start: 200 } as const;

/** Visual slit spacing on the 3D bench (scene units) corresponding to min..max real separation. */
export const SLIT_DRAWN_SPAN = { minHalfZ: 0.24, maxHalfZ: 0.92 } as const;

/**
 * Drawn ripple wavelength range on the optical bed (scene units) scaled proportionally to real λ.
 * Kept large and slow so the visitor clearly watches wavefront crests overlap and cancel.
 */
export const WAVE_DRAWN = {
  /** Scene units for 400 nm violet. */
  minLambda: 0.32,
  /** Scene units for 700 nm red. */
  maxLambda: 0.56,
  /** Propagation speed in scene units per lab second. */
  speed: 1.35,
} as const;
