/**
 * Martian atmospheric life: a thin swirling dust devil far away on the back rim,
 * and sparse wind-blown rust dust motes drifting across the miniature.
 * Both are pure functions of time `t`, using `modelViewMatrix` so they move cleanly with the base.
 */
import {
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
  Vector3,
} from 'three';
import { createRandom } from '../../../../../scene/random';
import { DUST_DEVIL_PATH, dustDevilPosition } from './marsPlan';
import { MARS_PALETTE } from './marsSurfaces';

/** Handle for animated atmospheric meshes. */
export interface MarsAtmospherePart {
  readonly mesh: Mesh;
  update(t: number): void;
  dispose(): void;
}

const DEVIL_VERT = /* glsl */ `
uniform float uTime;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 pos = position;
  // Subtle helical wobble that grows towards the top of the funnel.
  float h = uv.y;
  float twist = h * 7.0 - uTime * 2.8;
  pos.x += sin(twist) * 0.14 * h * h;
  pos.z += cos(twist) * 0.12 * h * h;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

const DEVIL_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uColor;
varying vec2 vUv;
void main() {
  float h = vUv.y;
  float swirlA = 0.5 + 0.5 * sin(vUv.x * 18.8495 - h * 16.0 - uTime * 4.5);
  float swirlB = 0.5 + 0.5 * sin(vUv.x * 31.4159 - h * 9.0 - uTime * 3.1 + 1.3);
  float streaks = 0.35 + 0.65 * swirlA * swirlB;
  float fadeTop = 1.0 - smoothstep(0.62, 1.0, h);
  float fadeBot = smoothstep(0.0, 0.14, h);
  float alpha = fadeTop * fadeBot * streaks * 0.34;
  gl_FragColor = vec4(uColor, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/** Creates the thin distant dust devil funnel wandering near the back rim. */
export function createDustDevil(detailed: boolean): MarsAtmospherePart {
  const height = DUST_DEVIL_PATH.height;
  const geo = new CylinderGeometry(0.62, 0.12, height, detailed ? 20 : 12, detailed ? 14 : 8, true);
  geo.translate(0, height * 0.5, 0);

  const time = { value: 0 };
  const mat = new ShaderMaterial({
    vertexShader: DEVIL_VERT,
    fragmentShader: DEVIL_FRAG,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: {
      uTime: time,
      uColor: { value: new Color(MARS_PALETTE.dustLight) },
    },
  });

  const mesh = new Mesh(geo, mat);
  mesh.name = 'mars-dust-devil';
  mesh.renderOrder = 2;

  const update = (t: number) => {
    time.value = t;
    const spot = dustDevilPosition(t);
    mesh.position.set(spot.x, spot.y, spot.z);
    mesh.rotation.set(spot.leanZ, 0, spot.leanX);
  };
  update(0);

  return {
    mesh,
    update,
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

const DUST_VERT = /* glsl */ `
uniform float uTime;
uniform vec3 uMiddle;
uniform vec3 uSize;
attribute vec4 aSeed;
varying vec2 vCorner;
varying float vAlpha;
void main() {
  vec3 drift = vec3(0.45, 0.04, 0.12) * (0.6 + aSeed.w);
  vec3 cell = fract(aSeed.xyz + drift * uTime / uSize);
  vec3 wall = smoothstep(0.0, 0.15, cell) * smoothstep(0.0, 0.15, 1.0 - cell);
  vec3 place = uMiddle + (cell - 0.5) * uSize;
  place.y += 0.18 * sin(uTime * 0.45 + aSeed.x * 30.0);
  place.z += 0.22 * cos(uTime * 0.31 + aSeed.y * 25.0);
  vAlpha = wall.x * wall.y * wall.z * (0.28 + 0.34 * aSeed.w);
  vCorner = position.xy;
  vec4 view = modelViewMatrix * vec4(place, 1.0);
  vAlpha *= smoothstep(2.5, 6.5, -view.z);
  view.xy += position.xy * (0.045 + 0.065 * aSeed.w);
  gl_Position = projectionMatrix * view;
}
`;

const DUST_FRAG = /* glsl */ `
uniform vec3 uColor;
varying vec2 vCorner;
varying float vAlpha;
void main() {
  float soft = clamp(1.0 - length(vCorner), 0.0, 1.0);
  gl_FragColor = vec4(uColor, soft * soft * vAlpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/** Creates thin drifting rust dust specks floating gently across the Mars diorama. */
export function createMarsDust(detailed: boolean): MarsAtmospherePart {
  const count = detailed ? 140 : 68;
  const random = createRandom(4919);
  const geo = new InstancedBufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.instanceCount = count;
  geo.setAttribute('aSeed', new InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, random), 4));

  const time = { value: 0 };
  const mat = new ShaderMaterial({
    vertexShader: DUST_VERT,
    fragmentShader: DUST_FRAG,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: time,
      uMiddle: { value: new Vector3(0, 2.2, 0) },
      uSize: { value: new Vector3(17, 4.4, 15) },
      uColor: { value: new Color(MARS_PALETTE.dustLight) },
    },
  });

  const mesh = new Mesh(geo, mat);
  mesh.name = 'mars-drifting-dust';
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;

  return {
    mesh,
    update(t: number) {
      time.value = t;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
