/**
 * Radial ground wipe helper for pop-up book place transitions.
 * Clips ground surfaces along an expanding circle centred on the mast so outgoing and incoming
 * grounds never overlap, flicker, or z-fight at any moment during a switch.
 */
import { Vector2, type MeshStandardMaterial } from 'three';
import { MAST } from '../../layout';
import { CLOUD_SHADOW_GLSL, type CloudShadowUniforms } from '../life/cloudShadows';

/** Shared uniforms mutated inside `useFrame` without triggering React re-renders. */
export interface GroundWipeUniforms {
  uWipeCenter: { value: Vector2 };
  uWipeRadius: { value: number };
  /** 0 = keep pixels inside radius (incoming ground); 1 = keep pixels outside radius (outgoing ground). */
  uWipeInvert: { value: number };
  /** 0 = disabled (draw everything identically to rest); 1 = active radial clip. */
  uWipeEnabled: { value: number };
}

/** Creates a fresh set of ground wipe uniforms centred on the mast. */
export function createGroundWipeUniforms(): GroundWipeUniforms {
  return {
    uWipeCenter: { value: new Vector2(MAST.x, MAST.z) },
    uWipeRadius: { value: 14 },
    uWipeInvert: { value: 0 },
    uWipeEnabled: { value: 0 },
  };
}

/** Updates uniforms for the current frame from a place pose. */
export function updateGroundWipe(
  uniforms: GroundWipeUniforms,
  mode: 'off' | 'in' | 'out',
  radius: number,
): void {
  uniforms.uWipeEnabled.value = mode === 'off' ? 0 : 1;
  uniforms.uWipeInvert.value = mode === 'out' ? 1 : 0;
  uniforms.uWipeRadius.value = radius;
}

/**
 * Patches a `MeshStandardMaterial` so fragments are cleanly clipped against a circle around the mast,
 * and optionally tinted by soft drifting cloud shadows when `cloudShadow` is supplied.
 * When `uWipeEnabled` is 0, nothing is discarded and lighting/shadows are untouched.
 */
export function applyGroundWipe(
  material: MeshStandardMaterial,
  uniforms: GroundWipeUniforms,
  cloudShadow?: CloudShadowUniforms,
): void {
  material.customProgramCacheKey = () => (cloudShadow ? 'galileo-ground-wipe-clouds-v1' : 'galileo-ground-wipe-v1');
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWipeCenter = uniforms.uWipeCenter;
    shader.uniforms.uWipeRadius = uniforms.uWipeRadius;
    shader.uniforms.uWipeInvert = uniforms.uWipeInvert;
    shader.uniforms.uWipeEnabled = uniforms.uWipeEnabled;
    if (cloudShadow) {
      shader.uniforms.uCloudTime = cloudShadow.uCloudTime;
      shader.uniforms.uCloudStrength = cloudShadow.uCloudStrength;
    }

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec2 vWipeXZ;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vec4 wipeWorldPos = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  wipeWorldPos = instanceMatrix * wipeWorldPos;
#endif
wipeWorldPos = modelMatrix * wipeWorldPos;
vWipeXZ = wipeWorldPos.xz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec2 uWipeCenter;
uniform float uWipeRadius;
uniform float uWipeInvert;
uniform float uWipeEnabled;
varying vec2 vWipeXZ;${cloudShadow ? `\n${CLOUD_SHADOW_GLSL}` : ''}`,
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
if (uWipeEnabled > 0.5) {
  float wipeDist = distance(vWipeXZ, uWipeCenter);
  if (uWipeInvert < 0.5) {
    if (wipeDist >= uWipeRadius) discard;
  } else {
    if (wipeDist < uWipeRadius) discard;
  }
}`,
      );
    if (cloudShadow) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
diffuseColor.rgb *= galileoCloudShadowFactor(vWipeXZ);`,
      );
    }
  };
  material.needsUpdate = true;
}
