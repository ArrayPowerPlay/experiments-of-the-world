/**
 * Barrel exports for the Rutherford gold-foil pure scattering physics and lab-time helpers.
 */
export {
  FLASH_DURATION_S,
  FLIGHT_DURATION_S,
  flashBrightness,
  particleProgress,
  resetShownSetup,
  shownSetup,
  stepShownSetup,
} from './glide';
export {
  COULOMB_K_MEV_FM,
  DEFAULT_TRAJECTORY_BOUNDS,
  HISTORICAL_BACKSCATTER,
  classifyAngle,
  closestApproachD0,
  coulombDeflectionDeg,
  deflectionDeg,
  plumPuddingDeflectionDeg,
  runBurst,
  sampleTrajectory,
} from './scattering';
export type { TrajectoryBounds } from './scattering';
