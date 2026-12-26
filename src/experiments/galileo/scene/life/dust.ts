/**
 * Specks of dust that light up in the sun on the warm side of the diorama. They float entirely in the vertex shader:
 * each speck wanders inside a box, and fades near the walls of the box so that nobody sees it re-enter on the other side.
 */
import { AdditiveBlending, Color, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector3 } from 'three';
import { LIGHT } from '../../../../scene/look';
import { createRandom } from '../../../../scene/random';
import { SUN_POSITION } from '../../layout';
import type { LifePart } from '../../../../scene/life/lifePart';

const COUNT = 170;

const vertexShader = /* glsl */ `
uniform float uTime;
uniform vec3 uMiddle;
uniform vec3 uSize;
uniform vec3 uSun;
attribute vec4 aSeed;
varying vec2 vCorner;
varying float vGlow;
void main() {
  vec3 drift = vec3(0.10, 0.018, 0.035) * (0.5 + aSeed.w);
  vec3 cell = fract(aSeed.xyz + drift * uTime / uSize);
  vec3 wall = smoothstep(0.0, 0.16, cell) * smoothstep(0.0, 0.16, 1.0 - cell);
  vec3 place = uMiddle + (cell - 0.5) * uSize;
  place += 0.16 * vec3(sin(uTime * 0.41 + aSeed.y * 40.0), sin(uTime * 0.33 + aSeed.z * 40.0), cos(uTime * 0.37 + aSeed.x * 40.0));
  // Broad beams that run along the sunlight: specks shine inside a beam and nearly vanish between beams.
  vec3 across = place - uSun * dot(place, uSun);
  float beam = smoothstep(-0.25, 0.9, sin(across.x * 1.5 + across.y * 0.9) + 0.4 * sin(across.z * 2.1 + uTime * 0.07));
  float twinkle = 0.65 + 0.35 * sin(uTime * (0.7 + aSeed.w) + aSeed.x * 60.0);
  vGlow = wall.x * wall.y * wall.z * beam * twinkle;
  vCorner = position.xy;
  vec4 view = modelViewMatrix * vec4(place, 1.0);
  // A speck right in front of the lens would be a big blob.
  vGlow *= smoothstep(3.0, 8.0, -view.z);
  view.xy += position.xy * (0.018 + 0.022 * aSeed.w * aSeed.w);
  gl_Position = projectionMatrix * view;
}`;

const fragmentShader = /* glsl */ `
uniform vec3 uColour;
uniform float uAirOpacity;
varying vec2 vCorner;
varying float vGlow;
void main() {
  float soft = clamp(1.0 - length(vCorner), 0.0, 1.0);
  gl_FragColor = vec4(uColour, soft * soft * vGlow * 0.6 * uAirOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Creates the sun dust. */
export function createDust(): LifePart {
  const random = createRandom(404);
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.instanceCount = COUNT;
  geometry.setAttribute('aSeed', new InstancedBufferAttribute(Float32Array.from({ length: COUNT * 4 }, random), 4));
  const time = { value: 0 };
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uTime: time,
      uMiddle: { value: new Vector3(5, 3.6, 2.6) },
      uSize: { value: new Vector3(10, 7, 10) },
      uSun: { value: new Vector3(...SUN_POSITION).normalize() },
      uColour: { value: new Color(LIGHT.sunColor).multiplyScalar(1.6) },
      uAirOpacity: { value: 1 },
    },
  });
  const object = new Mesh(geometry, material);
  object.name = 'sun dust';
  object.frustumCulled = false;
  object.renderOrder = 3;
  return {
    object,
    update(frame) {
      time.value = frame.time;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
