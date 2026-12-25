/**
 * Fine sand in the air that lights up in the sun. Every speck wanders inside a box in the vertex shader and fades near its walls, so
 * nobody sees it come in again on the other side. The faint beams lie along the drawn sun.
 */
import { AdditiveBlending, Color, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector3 } from 'three';
import type { LifePart } from '../../../../scene/life/lifePart';
import { LIGHT } from '../../../../scene/look';
import { createRandom } from '../../../../scene/random';
import { sunDirection } from '../../layout';
import { view } from '../hands/hands';

const COUNT = 150;

const VERTEX = /* glsl */ `
uniform float uTime;
uniform vec3 uMiddle, uSize, uSun;
attribute vec4 aSeed;
varying vec2 vCorner;
varying float vGlow;
void main() {
  vec3 drift = vec3(0.13, 0.012, 0.03) * (0.5 + aSeed.w);
  vec3 cell = fract(aSeed.xyz + drift * uTime / uSize);
  vec3 wall = smoothstep(0.0, 0.16, cell) * smoothstep(0.0, 0.16, 1.0 - cell);
  vec3 place = uMiddle + (cell - 0.5) * uSize;
  place += 0.12 * vec3(sin(uTime * 0.41 + aSeed.y * 40.0), sin(uTime * 0.33 + aSeed.z * 40.0), cos(uTime * 0.37 + aSeed.x * 40.0));
  vec3 across = place - uSun * dot(place, uSun);
  float beam = smoothstep(-0.25, 0.9, sin(across.x * 1.7 + 0.5) + 0.4 * sin(across.z * 2.1 + uTime * 0.07));
  vGlow = wall.x * wall.y * wall.z * beam * (0.65 + 0.35 * sin(uTime * (0.7 + aSeed.w) + aSeed.x * 60.0));
  vCorner = position.xy;
  vec4 eye = modelViewMatrix * vec4(place, 1.0);
  vGlow *= smoothstep(3.0, 8.0, -eye.z);
  eye.xy += position.xy * (0.014 + 0.020 * aSeed.w * aSeed.w);
  gl_Position = projectionMatrix * eye;
}`;

const FRAGMENT = /* glsl */ `
uniform vec3 uColour;
varying vec2 vCorner;
varying float vGlow;
void main() {
  float soft = clamp(1.0 - length(vCorner), 0.0, 1.0);
  gl_FragColor = vec4(uColour, soft * soft * vGlow * 0.6);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Creates the dust. */
export function createSunDust(): LifePart {
  const random = createRandom(405);
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.instanceCount = COUNT;
  geometry.setAttribute('aSeed', new InstancedBufferAttribute(Float32Array.from({ length: COUNT * 4 }, random), 4));
  const [time, sun] = [{ value: 0 }, { value: new Vector3(0, 1, 0) }];
  const material = new ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: {
      uTime: time, uSun: sun, uMiddle: { value: new Vector3(-0.8, 1.9, -0.2) }, uSize: { value: new Vector3(15, 4.4, 5) },
      uColour: { value: new Color(LIGHT.sunColor).multiplyScalar(1.6) },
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
      const [x, y, z] = sunDirection(view.sunAngleDeg);
      sun.value.set(x, y, z);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
