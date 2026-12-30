/**
 * Space and physical dimensions of the Rutherford gold-foil diorama.
 * The brass-and-slate apparatus sits on the shared wooden table (`TABLE_Y = -0.45`):
 * lead alpha source on the left (`SOURCE_POS`), brass collimator slit (`COLLIMATOR_X`),
 * thin gold foil centred at `[FOIL_X, AXIS_Y, 0]`, and curved zinc-sulfide detector ring
 * around it (`SCREEN_RADIUS`).
 *
 * Notice on scale: the gold nucleus and alpha particles are drawn far larger than true scale
 * (~10,000–20,000× smaller in diameter in reality) so the visitor can clearly see the nucleus
 * and hyperbolic scattering paths inside the atomic lens.
 */

/** Top surface of the site's wooden table beneath the apparatus base plate. */
export const TABLE_Y = -0.45;

/** Circular dark slate and mahogany base plate resting on TABLE_Y (top surface at y = 0). */
export const PLATE = {
  radius: 4.85,
  topY: 0,
  height: 0.28,
} as const;

/** Beam axis height above y = 0 where the source, collimator, foil centre, and screen sit. */
export const AXIS_Y = 1.38;

/** Lead-shielded alpha source box position [x, y, z], pointing along +x. */
export const SOURCE_POS = [-3.55, 1.38, 0] as const;

/** x position of the brass collimator slit stand. */
export const COLLIMATOR_X = -2.15;

/** x position of the thin gold foil frame. */
export const FOIL_X = 0;

/** Physical bounds of the suspended gold foil leaf in scene units. */
export const FOIL = {
  width: 1.75,
  height: 1.75,
  thickness: 0.04,
} as const;

/** Radius of the curved zinc-sulfide scintillation detector screen centred at [0, AXIS_Y, 0]. */
export const SCREEN_RADIUS = 3.25;

/** Vertical height of the curved zinc-sulfide detector screen. */
export const SCREEN_HEIGHT = 1.65;

/** Radius of the circular brass magnifying loupe lens used for the atomic close-up view. */
export const ATOM_LENS_RADIUS = 1.95;

/** Allowed normalised impact parameter (b / d0) range and starting value. */
export const IMPACT_RANGE = { min: -3.5, max: 3.5, start: 0.35 } as const;

/** Allowed alpha particle kinetic energy in MeV and default Ra/Po energy. */
export const ENERGY_RANGE_MEV = { min: 3.5, max: 8.5, start: 5.5 } as const;

/** Atomic number of gold (Au). */
export const GOLD_Z = 79;

/** Allowed burst sizes offered by the controls. */
export const BURST_SIZES = [1, 20, 200, 1000] as const;

/** Maximum number of recent ZnS flashes retained in store state. */
export const MAX_FLASHES = 120;

/** Maximum number of recent particle tracks retained in store state. */
export const MAX_TRACKS = 18;
