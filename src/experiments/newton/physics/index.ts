/**
 * Public API of the Newton lesson physics module: glass dispersion, prism geometry,
 * ray optics, full room light tracing, and the spring-smoothed live trace cache.
 */
export { GLASSES, WAVELENGTHS_NM, WAVELENGTH_COUNT, minDeviationDeg, refractiveIndex } from './glasses';
export type { GlassModel } from './glasses';
export { prismFaces, prismVertices } from './geometry';
export type { PrismFace, PrismPose } from './geometry';
export { intersectRayPrism, normalize, rayToX, refractRay, traceThroughPrism } from './optics';
export type { PrismHit, PrismTrace } from './optics';
export { BOARD_BAND_NM, boardHoleY, prismPose, secondPrismPose, traceLight } from './trace';
export { liveTrace, resetGlide, shownSetup, stepGlide } from './glide';
export type { ShownSetup } from './glide';
