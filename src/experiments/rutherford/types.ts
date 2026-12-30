/**
 * Shared types for the Rutherford gold-foil lesson: visitor-controlled settings,
 * detector flash history, particle tracks, and pure scattering physics outputs.
 */

/** Which atomic model is active: the real nuclear atom or Thomson's imagined plum-pudding model. */
export type AtomModel = 'nuclear' | 'plum';

/** Allowed number of alpha particles fired in one burst. */
export type ShotCount = 1 | 20 | 200 | 1000;

/** How strongly a scattered alpha particle deflected from the forward direction. */
export type AngleKind = 'straight' | 'deflected' | 'backscatter';

/** One sampled 2D point along an alpha particle trajectory in the atomic lens plane. */
export interface TrajectoryPoint {
  /** Horizontal coordinate from source (-x) toward forward screen (+x). */
  x: number;
  /** Vertical coordinate perpendicular to the incoming beam. */
  y: number;
}

/** One scintillation hit recorded on the curved zinc-sulfide detector ring. */
export interface DetectorFlash {
  /** Unique monotonically increasing flash id. */
  id: number;
  /** Signed deflection angle in degrees (-180..180; 0 is straight through). */
  angleDeg: number;
  /** Category of the deflection angle. */
  kind: AngleKind;
  /** Atomic model active when this flash occurred. */
  model: AtomModel;
  /** Lab clock time (seconds) when the particle struck the detector. */
  bornAt: number;
}

/** One particle path shown inside the atomic lens close-up. */
export interface ParticleTrack {
  /** Unique monotonically increasing track id. */
  id: number;
  /** Normalised impact parameter b / d0. */
  bOverD0: number;
  /** Resulting signed deflection angle in degrees. */
  angleDeg: number;
  /** Category of the deflection angle. */
  kind: AngleKind;
  /** Atomic model active when this track was fired. */
  model: AtomModel;
  /** Lab clock time (seconds) when this particle left the source. */
  bornAt: number;
}

/** Individual sample inside a simulated burst. */
export interface BurstSample {
  /** Normalised impact parameter b / d0. */
  bOverD0: number;
  /** Signed deflection angle in degrees. */
  angleDeg: number;
  /** Category of the deflection angle. */
  kind: AngleKind;
}

/** Aggregated result returned by `runBurst`. */
export interface BurstResult {
  /** Atomic model used for the burst. */
  model: AtomModel;
  /** Total number of particles fired in the burst. */
  count: number;
  /** Particles passing nearly straight through (|θ| < 15°). */
  straight: number;
  /** Particles noticeably deflected (15° <= |θ| <= 90°). */
  deflected: number;
  /** Particles bouncing backward past 90° (|θ| > 90°). */
  backscatter: number;
  /** Signed deflection angle of the final particle in the burst, degrees. */
  lastAngleDeg: number;
  /** Per-particle samples generated for tracks and detector flashes. */
  samples: readonly BurstSample[];
}

/** What the visitor has set up on the Rutherford apparatus. */
export interface RutherfordState {
  /** Active atomic model ('nuclear' real, 'plum' imagined). */
  model: AtomModel;
  /** Normalised impact parameter (aim offset b / d0). */
  impactParam: number;
  /** Alpha particle kinetic energy in MeV. */
  energyMev: number;
  /** Burst size fired by the burst button. */
  burstSize: ShotCount;
  /** Whether the camera/view is zoomed inside the gold atom loupe. */
  zoomAtomic: boolean;
  /** Deterministic random seed for repeatable bursts. */
  seed: number;
  /** Increments on every single shot or burst to trigger lab-time animations. */
  shotSeq: number;
  /** Total alpha particles fired so far. */
  totalShots: number;
  /** Count of particles with |θ| < 15°. */
  straightCount: number;
  /** Count of particles with 15° <= |θ| <= 90°. */
  deflectedCount: number;
  /** Count of particles with |θ| > 90°. */
  backscatterCount: number;
  /** Deflection angle of the most recent particle, degrees; null before first shot. */
  lastAngleDeg: number | null;
  /** Lab clock time of the most recent shot/burst; null before first shot. */
  lastShotAt: number | null;
  /** Whether the visitor has fired at least one particle in the nuclear model. */
  triedNuclear: boolean;
  /** Whether the visitor has fired at least one particle in the plum-pudding model. */
  triedPlum: boolean;
  /** Most recent ZnS detector flashes (capped). */
  flashes: readonly DetectorFlash[];
  /** Most recent atomic-lens particle tracks (capped). */
  tracks: readonly ParticleTrack[];
}

/** Smoothly animated apparatus values consumed by the 3D scene inside `useFrame`. */
export interface ShownRutherfordSetup {
  /** Smoothed impact parameter b / d0. */
  impactParam: number;
  /** Smoothed alpha kinetic energy, MeV. */
  energyMev: number;
  /** View zoom blend: 0 (lab bench) to 1 (inside the atom). */
  zoomBlend: number;
  /** Model blend: 0 (real nuclear atom) to 1 (imagined plum pudding). */
  plumBlend: number;
}
