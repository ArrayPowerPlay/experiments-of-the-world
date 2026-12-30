/**
 * Optical glass models (SCHOTT catalog Sellmeier dispersion formulas) and visible wavelength sampling
 * for the Newton prism experiment.
 *
 * Source: SCHOTT Optical Glass Data Sheets (N-BK7 crown glass and F2 flint glass), as tabulated in
 * refractiveindex.info using the 3-term Sellmeier equation (wavelength in micrometres):
 *   n^2(λ) - 1 = B1·λ^2/(λ^2 - C1) + B2·λ^2/(λ^2 - C2) + B3·λ^2/(λ^2 - C3)
 */
import { APEX_DEG, LIGHT_NM } from '../layout';
import type { GlassId } from '../types';

const DEG = Math.PI / 180;

/** Number of visible wavelengths traced from red to violet. */
export const WAVELENGTH_COUNT = 25;

/** Evenly spaced wavelengths from LIGHT_NM.red (660 nm) down to LIGHT_NM.violet (410 nm). */
export const WAVELENGTHS_NM: readonly number[] = Array.from(
  { length: WAVELENGTH_COUNT },
  (_, i) => LIGHT_NM.red + ((LIGHT_NM.violet - LIGHT_NM.red) * i) / (WAVELENGTH_COUNT - 1),
);

/** Sellmeier dispersion parameters for one optical glass. */
export interface GlassModel {
  id: GlassId;
  name: string;
  source: string;
  /** Dimensionless numerator coefficients B1, B2, B3. */
  B: readonly [number, number, number];
  /** Squared resonance wavelength coefficients C1, C2, C3 in µm². */
  C: readonly [number, number, number];
}

/** Supported glasses: borosilicate crown (N-BK7) and dense flint (F2). */
export const GLASSES: Record<GlassId, GlassModel> = {
  crown: {
    id: 'crown',
    name: 'SCHOTT N-BK7',
    source: 'SCHOTT optical glass catalog (refractiveindex.info)',
    B: [1.03961212, 0.231792344, 1.01046945],
    C: [0.00600069867, 0.0200179144, 103.560653],
  },
  flint: {
    id: 'flint',
    name: 'SCHOTT F2',
    source: 'SCHOTT optical glass catalog (refractiveindex.info)',
    B: [1.34533359, 0.209073176, 0.937357162],
    C: [0.00997743871, 0.0470450767, 111.886764],
  },
};

/** Computes the refractive index of `glass` at `wavelengthNm` using the 3-term Sellmeier formula. */
export function refractiveIndex(glass: GlassId, wavelengthNm: number): number {
  const { B, C } = GLASSES[glass];
  const l2 = (wavelengthNm / 1000) ** 2;
  const n2 = 1 + (B[0] * l2) / (l2 - C[0]) + (B[1] * l2) / (l2 - C[1]) + (B[2] * l2) / (l2 - C[2]);
  return Math.sqrt(n2);
}

/** Computes the closed-form minimum deviation angle in degrees for an equilateral prism of `glass`. */
export function minDeviationDeg(glass: GlassId, wavelengthNm: number): number {
  const n = refractiveIndex(glass, wavelengthNm);
  const halfApexRad = (APEX_DEG * DEG) / 2;
  const sinIncidence = n * Math.sin(halfApexRad);
  if (Math.abs(sinIncidence) > 1) return Number.NaN;
  return (2 * Math.asin(sinIncidence)) / DEG - APEX_DEG;
}
