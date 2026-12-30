/**
 * Shared types for the Young double-slit lesson: visitor-controlled settings and pure physics outputs.
 * Coordinates live in the optical bench frame (x from light source to screen, y up, z across the screen).
 */

/** What the visitor has chosen on the optical bench. Plain values only; the lab clock is not part of it. */
export interface YoungState {
  /** Wavelength of the light source in nanometres (400 violet .. 700 red). */
  wavelengthNm: number;
  /** Centre-to-centre distance between the two slits in micrometres (100 .. 500 µm). */
  slitSeparationUm: number;
  /** Whether the left slit (at negative z, farther from the front viewer) is open. */
  leftOpen: boolean;
  /** Whether the right slit (at positive z, closer to the front viewer) is open. */
  rightOpen: boolean;
  /** Imagined corpuscle/particle world: light flies strictly straight, leaving shadow stripes instead of interference. */
  imagined: boolean;
}

/** One sampled point along the viewing screen. */
export interface ScreenSample {
  /** Real horizontal position along the screen from centre, millimetres. */
  yMm: number;
  /** Normalised intensity in [0, 1], where 1 is the central peak with both slits open. */
  intensity: number;
}

/** Summary of the pattern on the viewing screen for a given state. */
export interface PatternSummary {
  /** Number of slits currently open: 0, 1, or 2. */
  openSlits: 0 | 1 | 2;
  /** Distance between neighbouring bright fringes (Δy = λL / d), millimetres; null when fewer than 2 slits are open or imagined. */
  fringeSpacingMm: number | null;
  /** Distance from centre to the first single-slit diffraction minimum (λL / a), millimetres; null when no slit is open or imagined. */
  firstMinMm: number | null;
  /** Maximum normalised intensity across the screen (1 for two slits, 0.25 for one slit, 0 for none). */
  peakIntensity: number;
  /** What the visitor sees on the screen. */
  kind: 'dark' | 'single' | 'fringes' | 'stripes';
}

/** Smoothly animated bench values used by the 3D scene while sliders or shutters glide. */
export interface ShownYoungSetup {
  /** Smoothed wavelength, nanometres. */
  wavelengthNm: number;
  /** Smoothed slit separation, micrometres. */
  slitSeparationUm: number;
  /** Left slit openness: 0 (closed) to 1 (open). */
  leftOpenness: number;
  /** Right slit openness: 0 (closed) to 1 (open). */
  rightOpenness: number;
  /** Imagined world blend: 0 (real waves) to 1 (imagined particles). */
  imaginedBlend: number;
}
