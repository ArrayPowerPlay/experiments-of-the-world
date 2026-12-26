/**
 * Per-place lighting table next to `LIGHT` in `src/scene/look.ts`.
 * Earth and the vacuum chamber literally reuse the approved `LIGHT` values so nothing shifts there.
 * Moon uses a hard cool-white sun with deep but readable shadows; Mars uses dusty, warm butterscotch light.
 */
import { Color } from 'three';
import { LIGHT } from './look';

/** Light mood parameters for a single place. */
export interface PlaceLightLook {
  readonly sunColor: string;
  readonly sunIntensity: number;
  readonly skyColor: string;
  readonly bounceColor: string;
  readonly skyIntensity: number;
  readonly environmentIntensity: number;
}

/** Mutable target for zero-allocation per-frame light blending. */
export interface MutablePlaceLightLook {
  sunColor: string;
  sunIntensity: number;
  skyColor: string;
  bounceColor: string;
  skyIntensity: number;
  environmentIntensity: number;
}

/** Place IDs supported by the Galileo lighting table. */
export type LightPlaceId = 'earth' | 'vacuum' | 'moon' | 'mars';

/** Lighting table keyed by place. Earth and vacuum stay identical to `LIGHT`. */
export const PLACE_LIGHTS: Record<LightPlaceId, PlaceLightLook> = {
  earth: {
    sunColor: LIGHT.sunColor,
    sunIntensity: LIGHT.sunIntensity,
    skyColor: LIGHT.skyColor,
    bounceColor: LIGHT.bounceColor,
    skyIntensity: LIGHT.skyIntensity,
    environmentIntensity: LIGHT.environmentIntensity,
  },
  vacuum: {
    sunColor: LIGHT.sunColor,
    sunIntensity: LIGHT.sunIntensity,
    skyColor: LIGHT.skyColor,
    bounceColor: LIGHT.bounceColor,
    skyIntensity: LIGHT.skyIntensity,
    environmentIntensity: LIGHT.environmentIntensity,
  },
  moon: {
    sunColor: '#f5f7fc',
    sunIntensity: 4.4,
    skyColor: '#7286a8',
    bounceColor: '#3c3a37',
    skyIntensity: 0.36,
    environmentIntensity: 0.3,
  },
  mars: {
    sunColor: '#ffd2a6',
    sunIntensity: 4.1,
    skyColor: '#dfbe99',
    bounceColor: '#9c5a3c',
    skyIntensity: 0.56,
    environmentIntensity: 0.42,
  },
};

const colourA = new Color();
const colourB = new Color();

/** Linearly blends two hex colours into a hex string without allocating beyond the returned string. */
function blendHex(a: string, b: string, t: number): string {
  colourA.set(a);
  colourB.set(b);
  colourA.lerp(colourB, t);
  return `#${colourA.getHexString()}`;
}

/** Smoothly blends two lighting moods into `out`. */
export function lerpLight(a: PlaceLightLook, b: PlaceLightLook, t: number, out: MutablePlaceLightLook): MutablePlaceLightLook {
  const u = Math.min(1, Math.max(0, t));
  out.sunColor = blendHex(a.sunColor, b.sunColor, u);
  out.sunIntensity = a.sunIntensity + (b.sunIntensity - a.sunIntensity) * u;
  out.skyColor = blendHex(a.skyColor, b.skyColor, u);
  out.bounceColor = blendHex(a.bounceColor, b.bounceColor, u);
  out.skyIntensity = a.skyIntensity + (b.skyIntensity - a.skyIntensity) * u;
  out.environmentIntensity = a.environmentIntensity + (b.environmentIntensity - a.environmentIntensity) * u;
  return out;
}
