/**
 * Smooth soft shadow edges. three.js takes 5 shadow samples per pixel in a pattern that is turned randomly from pixel to
 * pixel; close by, that shows as a fine dotted grain. This replaces it with 9 samples in a fixed, weighted 3 x 3 grid:
 * an even gradient without grain. Written for three.js r188; `smoothShadows.test.ts` fails if a later version changes that code.
 */
import { ShaderChunk } from 'three';

/** The part of three's `getShadow` (PCF, directional and spot light) that takes the 5 samples. */
const GRAINY_SAMPLES = /float phi = interleavedGradientNoise\([\s\S]*?\) \* 0\.2;/;

/** Weights 1-2-1 in both directions. Each sample already blends 4 neighbours, so steps below about 1.5 pixels leave no bands. */
const GRID_SAMPLES = /* glsl */ `// smooth shadow edge
				shadow = 0.0;
				for ( int i = - 1; i <= 1; i ++ ) {
					for ( int j = - 1; j <= 1; j ++ ) {
						float weight = float( ( 2 - abs( i ) ) * ( 2 - abs( j ) ) ) / 16.0;
						vec2 offset = vec2( float( i ), float( j ) ) * 0.6 * radius;
						shadow += weight * texture( shadowMap, vec3( shadowCoord.xy + offset, shadowCoord.z ) );
					}
				}`;

/** Returns the shader text with the smooth filter; text without the known samples comes back unchanged. */
export function smoothShadowFilter(shader: string): string {
  return shader.replace(GRAINY_SAMPLES, GRID_SAMPLES);
}

/** Switches the filter on for every material compiled from now on. Calling it again changes nothing. */
export function installSmoothShadows(): void {
  ShaderChunk.shadowmap_pars_fragment = smoothShadowFilter(ShaderChunk.shadowmap_pars_fragment);
}
