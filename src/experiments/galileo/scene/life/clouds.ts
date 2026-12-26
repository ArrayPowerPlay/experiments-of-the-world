/**
 * Miniature clouds, like cotton wool: each is a heap of soft round puffs that always face the camera. The shader gives every puff
 * a rounded light side and shadow side and frays its edge with noise, so together they look like one soft volume.
 * Clouds drift with the wind behind the tower, thin out before the end of their way and form again at the start.
 * All puffs are one draw call, sorted from far to near each frame.
 */
import {
  Color, DataTexture, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Float32BufferAttribute, LinearFilter,
  LinearMipmapLinearFilter, Mesh, RepeatWrapping, RGBAFormat, ShaderMaterial, Vector3,
} from 'three';
import { LIGHT, PALETTE, SKY } from '../../../../scene/look';
import { createRandom } from '../../../../scene/random';
import { SUN_POSITION } from '../../layout';
import type { LifePart } from '../../../../scene/life/lifePart';
import { noise2 } from '../../../../scene/noise';

/** One cloud's fixed properties. It travels along x at constant height and depth. */
export interface CloudSpec {
  readonly y: number;
  readonly z: number;
  readonly scale: number;
  /** Place on its way at time zero, 0..1. */
  readonly start: number;
}

/** Half the length of the way, and the stretch at each end where a cloud forms or dissolves. */
const WAY_HALF = 15;
const FADE = 5;
const PUFFS = 40;
/** Units per second. One speed for all, so clouds stay evenly spread and never bunch up or leave the sky empty. */
const DRIFT = 0.15;

/** Farther clouds are larger. All stay behind the tower. */
export const CLOUDS: readonly CloudSpec[] = [
  { y: 11.4, z: -6.4, scale: 1.2, start: 0.3 },
  { y: 10.3, z: -8.2, scale: 1.45, start: 0.72 },
  { y: 14.8, z: -5.2, scale: 0.85, start: 0.5 },
  { y: 13.6, z: -9.4, scale: 1.6, start: 0.1 },
  { y: 12.3, z: -5.6, scale: 0.7, start: 0.9 },
];

/** Where a cloud is and how solid. */
export interface CloudMoment {
  x: number;
  opacity: number;
}

/** Creates a record to be reused every frame. */
export function createCloudMoment(): CloudMoment {
  return { x: 0, opacity: 0 };
}

/** Fills `out` with the cloud's place at `t` seconds. It is fully dissolved when it jumps back to the start. */
export function cloudMomentAt(cloud: CloudSpec, t: number, out: CloudMoment): CloudMoment {
  const way = WAY_HALF * 2;
  const s = (cloud.start + (DRIFT * t) / way) % 1;
  out.x = -WAY_HALF + s * way;
  const edge = Math.min(1, (WAY_HALF - Math.abs(out.x)) / FADE);
  out.opacity = edge * edge * (3 - 2 * edge);
  return out;
}

/**
 * How solid a cloud may be when it hangs `towards` units nearer to the camera than the tower (negative = behind it).
 * Seen from the back of the diorama the clouds would cover the experiment, so there they turn into a thin veil.
 */
export function cloudVeil(towards: number): number {
  const s = Math.min(1, Math.max(0, (towards - 1) / 4));
  return 1 - 0.88 * s * s * (3 - 2 * s);
}

/** One puff at rest inside its cloud. */
interface Puff {
  cloud: number;
  x: number; y: number; z: number;
  size: number;
  spin: number;
  /** Direction from the cloud's middle, for light that wraps the whole cloud. */
  out: Vector3;
}

/** Heaps the puffs of every cloud: a flat underside, a few big domes, small scraps at the ends. */
function heapPuffs(): Puff[] {
  const puffs: Puff[] = [];
  CLOUDS.forEach((cloud, index) => {
    const random = createRandom(100 + index * 17);
    const domes = [-0.55, 0.05, 0.6].map((c) => ({ c: c + (random() - 0.5) * 0.25, h: 0.55 + 0.6 * random() }));
    for (let i = 0; i < PUFFS; i++) {
      const u = -1 + (2 * (i + 0.5)) / PUFFS + (random() - 0.5) * 0.12;
      const height = domes.reduce((most, d) => Math.max(most, d.h * Math.exp(-(((u - d.c) / 0.36) ** 2))), 0.12);
      const x = u * 1.4;
      const y = height * Math.pow(random(), 0.7) * 0.95;
      const z = (random() - 0.5) * 1.1 * Math.sqrt(Math.max(0.05, 1 - u * u));
      const size = (0.42 + 0.26 * random()) * (1 - 0.3 * u * u) * (1 - 0.25 * y);
      // Small puffs sit higher and large ones lower than their size suggests: that keeps the underside level.
      const lifted = y + size * 0.75;
      puffs.push({
        cloud: index,
        x: x * cloud.scale, y: lifted * cloud.scale, z: z * cloud.scale,
        size: size * cloud.scale,
        spin: random() * Math.PI * 2,
        out: new Vector3(x / 2.4, (y - 0.25) / 0.5, z / 0.8).clampLength(0, 1),
      });
    }
  });
  return puffs;
}

/** Tiling noise: red = soft lumps, green = fine cotton fibres. */
function createWoolTexture(): DataTexture {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const lumps = noise2(u * 5, v * 5, 5) * 0.55 + noise2(u * 11, v * 11, 11) * 0.3 + noise2(u * 23, v * 23, 23) * 0.15;
      // Fibres: fine noise pulled along a direction that the lumps bend.
      const bend = lumps * 1.5;
      const fibres = noise2(u * 48 + bend * 3, v * 16 + bend * 6, 256) * 0.5 + noise2(u * 40, v * 40, 40) * 0.5;
      const at = (y * size + x) * 4;
      data[at] = lumps * 255;
      data[at + 1] = fibres * 255;
      data[at + 3] = 255;
    }
  }
  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

const vertexShader = /* glsl */ `
attribute vec4 aPlace;  // xyz = middle of the puff, w = size
attribute vec4 aLook;   // xyz = direction from the cloud's middle, w = turn
attribute float aSolid; // opacity
varying vec2 vCorner;
varying vec2 vWool;
varying vec3 vOut;
varying float vSolid;
void main() {
  vCorner = position.xy;
  float c = cos(aLook.w), s = sin(aLook.w);
  vWool = mat2(c, s, -s, c) * position.xy * 0.33 + aLook.w * vec2(0.37, 0.71);
  vOut = aLook.xyz;
  vSolid = aSolid;
  vec4 view = modelViewMatrix * vec4(aPlace.xyz, 1.0);
  view.xy += position.xy * aPlace.w;
  gl_Position = projectionMatrix * view;
}`;

const fragmentShader = /* glsl */ `
uniform sampler2D uWool;
uniform vec3 uSun;
uniform vec3 uLit;
uniform vec3 uShade;
uniform vec3 uGlow;
uniform float uAirOpacity;
varying vec2 vCorner;
varying vec2 vWool;
varying vec3 vOut;
varying float vSolid;
void main() {
  float r = length(vCorner);
  if (r > 1.0) discard;
  vec2 wool = texture2D(uWool, vWool).rg;
  float body = (1.0 - r) - 0.42 * (wool.r - 0.25) - 0.12 * (wool.g - 0.5);
  float alpha = smoothstep(0.0, 0.55, body) * vSolid * uAirOpacity;
  if (alpha < 0.004) discard;
  // The puff is treated as a ball: rebuild its surface direction, roughened by the wool.
  vec3 ball = vec3(vCorner, sqrt(max(0.0, 1.0 - r * r)));
  ball.xy += (wool - 0.5) * vec2(0.7, 0.5);
  vec3 facing = normalize(ball * mat3(viewMatrix) * 0.8 + vOut * 0.75);
  float sun = clamp(dot(facing, uSun) * 0.5 + 0.5, 0.0, 1.0);
  float light = smoothstep(0.12, 0.88, sun) * smoothstep(-1.1, 0.5, vOut.y + ball.y * 0.5) + (wool.g - 0.5) * 0.14 + (wool.r - 0.5) * 0.16;
  vec3 colour = mix(uShade, uLit, clamp(light, 0.0, 1.0));
  // Thin edges glow a little when the sun is behind them.
  vec3 toEye = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  colour += uGlow * (1.0 - alpha) * pow(clamp(dot(-toEye, uSun), 0.0, 1.0), 2.0);
  gl_FragColor = vec4(colour, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Creates the drifting clouds. */
export function createClouds(): LifePart {
  const puffs = heapPuffs();
  const count = puffs.length;
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.instanceCount = count;
  const place = new InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(DynamicDrawUsage);
  const look = new InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(DynamicDrawUsage);
  const solid = new InstancedBufferAttribute(new Float32Array(count), 1).setUsage(DynamicDrawUsage);
  geometry.setAttribute('aPlace', place);
  geometry.setAttribute('aLook', look);
  geometry.setAttribute('aSolid', solid);

  const wool = createWoolTexture();
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uWool: { value: wool },
      uSun: { value: new Vector3(...SUN_POSITION).normalize() },
      uLit: { value: new Color(PALETTE.paper).lerp(new Color(LIGHT.sunColor), 0.4).multiplyScalar(1.95) },
      uShade: { value: new Color(SKY.top).lerp(new Color(PALETTE.pavingDark), 0.62).multiplyScalar(1.35) },
      uGlow: { value: new Color(LIGHT.sunColor).multiplyScalar(0.5) },
      uAirOpacity: { value: 1 },
    },
  });
  const object = new Mesh(geometry, material);
  object.name = 'clouds';
  // The puffs are placed in the shader, so the box around the geometry means nothing.
  object.frustumCulled = false;
  object.renderOrder = 2;

  const moments = CLOUDS.map(createCloudMoment);
  const order = Uint16Array.from({ length: count }, (_, i) => i);
  const depth = new Float32Array(count);
  const veils = new Float32Array(CLOUDS.length);

  return {
    object,
    update({ time, camera }) {
      const eye = camera.matrixWorld.elements;
      for (let i = 0; i < CLOUDS.length; i++) {
        const cloud = CLOUDS[i];
        const moment = moments[i];
        if (!cloud || !moment) continue;
        cloudMomentAt(cloud, time, moment);
        veils[i] = cloudVeil(moment.x * (eye[8] ?? 0) + cloud.z * (eye[10] ?? 0));
      }
      for (let i = 0; i < count; i++) {
        const p = puffs[i];
        const cloud = p && CLOUDS[p.cloud];
        const moment = p && moments[p.cloud];
        if (!p || !cloud || !moment) continue;
        // Distance in front of the camera plane (the camera looks along its own -z axis).
        depth[i] = -((moment.x + p.x) * (eye[8] ?? 0) + (cloud.y + p.y) * (eye[9] ?? 0) + (cloud.z + p.z) * (eye[10] ?? 0));
      }
      // Insertion sort: from one frame to the next the order hardly changes, so this is almost free.
      for (let i = 1; i < count; i++) {
        const item = order[i] ?? 0;
        const d = depth[item] ?? 0;
        let j = i - 1;
        while (j >= 0 && (depth[order[j] ?? 0] ?? 0) < d) {
          order[j + 1] = order[j] ?? 0;
          j--;
        }
        order[j + 1] = item;
      }
      for (let slot = 0; slot < count; slot++) {
        const index = order[slot] ?? 0;
        const p = puffs[index];
        const cloud = p && CLOUDS[p.cloud];
        const moment = p && moments[p.cloud];
        if (!p || !cloud || !moment) continue;
        // Each puff swells and rolls very slowly, so a cloud changes shape as it drifts.
        const swell = 1 + 0.07 * Math.sin(time * 0.21 + index * 2.4);
        const grow = 0.55 + 0.45 * moment.opacity;
        place.setXYZW(slot, moment.x + p.x * grow, cloud.y + p.y * grow + 0.05 * Math.sin(time * 0.17 + index), cloud.z + p.z * grow, p.size * swell * grow);
        look.setXYZW(slot, p.out.x, p.out.y, p.out.z, p.spin + 0.12 * Math.sin(time * 0.06 + index * 1.7));
        solid.setX(slot, moment.opacity * (veils[p.cloud] ?? 1) * 0.92);
      }
      place.needsUpdate = look.needsUpdate = solid.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      wool.dispose();
    },
  };
}
