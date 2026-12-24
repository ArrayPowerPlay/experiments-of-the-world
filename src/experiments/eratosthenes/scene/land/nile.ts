/**
 * The Nile along the back of the slab, and the small boat on it. The wind of the scene blows from the north, as it does in Egypt:
 * the boat sails south (to the right) with its sail up, and drifts back north with the current and the sail down.
 */
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, type IUniform } from 'three';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import type { LifePart } from '../../../../scene/life/lifePart';
import { SLAB } from '../../layout';
import { BlockBuilder } from './blocks';
import { groundY, riverZ, RIVER, smoothstep } from './earthShape';

/** Strip of water that follows the bends and the curve of the Earth. uv.x = way along the river in scene units, uv.y = across, -1..1. */
export function buildWater(): BufferGeometry {
  const [columns, rows] = [170, 4];
  const [from, to] = [SLAB.xMin + 0.28, SLAB.xMax];
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= columns; i++) for (let j = 0; j <= rows; j++) {
    const x = from + ((to - from) * i) / columns;
    const across = (2 * j) / rows - 1;
    // A little wider than the bed, so that the bank hides its edge.
    positions.push(x, groundY(x) - RIVER.waterDepth, riverZ(x) + across * RIVER.halfWidth * 1.2);
    uvs.push(x, across);
    if (i === columns || j === rows) continue;
    const a = i * (rows + 1) + j;
    indices.push(a, a + 1, a + rows + 2, a, a + rows + 2, a + rows + 1);
  }
  const water = new BufferGeometry();
  water.setAttribute('position', new Float32BufferAttribute(positions, 3));
  water.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  water.setIndex(indices);
  water.computeVertexNormals();
  return water;
}

/** Water that mirrors the sky, with small waves and glints that wander with the current. */
function createWaterMaterial(time: IUniform<number>): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ color: PALETTE.nile, roughness: 0.16, metalness: 0 });
  material.defines = { ...material.defines, USE_UV: '' };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.uniforms.uGlint = { value: new Color(PALETTE.highlight) };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
uniform float uTime;
uniform vec3 uGlint;
/** Height of the waves; phases with unrelated speeds, so there is no loop to notice. */
float waves(vec2 p) {
  return 0.45 * sin(p.x * 19.0 + p.y * 2.1 + uTime * 1.31) + 0.3 * sin(p.x * 33.0 - p.y * 4.7 + uTime * 1.97 + 1.0)
    + 0.25 * sin(p.x * 11.0 + p.y * 7.3 + uTime * 0.83 + 4.0);
}`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
// Deeper and darker in the middle, silt at the banks.
diffuseColor.rgb *= mix(0.72, 1.25, smoothstep(0.3, 0.95, abs(vUv.y)));`)
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
{
  float here = waves(vUv);
  vec2 slope = vec2(waves(vUv + vec2(0.01, 0.0)) - here, waves(vUv + vec2(0.0, 0.03)) - here);
  normal = normalize(normal - (viewMatrix * vec4(slope.x * 0.55, 0.0, slope.y * 0.55, 0.0)).xyz);
}`)
      .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
{
  // Glints: where a wave crest passes one of many scattered places.
  vec2 cell = vec2(vUv.x * 13.0 + uTime * 0.35, vUv.y * 2.5 + 2.5);
  vec2 id = floor(cell);
  vec2 off = fract(cell) - 0.5;
  float seed = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453);
  float life = pow(max(0.0, sin(uTime * (0.9 + 1.3 * seed) + seed * 40.0)), 10.0);
  float shape = smoothstep(0.5, 0.0, length(off * vec2(1.0, 1.7)));
  totalEmissiveRadiance += uGlint * 1.5 * life * shape * step(0.45, seed) * smoothstep(-0.2, 0.6, waves(vUv));
}`);
  };
  return material;
}

/** Turning points of the boat, seconds for the way there and back, and how long it takes to turn round at each end. */
const COURSE = { from: -5.4, to: 0.7, sail: 64, drift: 78, turn: 7 } as const;
const PERIOD = COURSE.sail + COURSE.drift;

/** Where the boat is and how it stands. */
export interface BoatPose {
  x: number;
  /** 0 = bow to the south (right), pi = bow to the north. */
  heading: number;
  /** 0 = sail down, 1 = up. */
  sail: number;
}

/** Fills `out` with the boat's pose at `t` seconds. A pure, continuous function of time. */
export function boatAt(t: number, out: BoatPose): BoatPose {
  const s = ((t % PERIOD) + PERIOD) % PERIOD;
  const south = s < COURSE.sail;
  const share = south ? smoothstep(0, COURSE.sail, s) : 1 - smoothstep(COURSE.sail, PERIOD, s);
  out.x = COURSE.from + (COURSE.to - COURSE.from) * share;
  // Turns while it hardly moves: half of the turn before the end of a leg, half after it. A full turn is the same as none.
  const half = COURSE.turn / 2;
  const turns = smoothstep(COURSE.sail - half, COURSE.sail + half, s) + smoothstep(PERIOD - half, PERIOD + half, s)
    + (s < half ? smoothstep(-half, half, s) - 1 : 0);
  out.heading = Math.PI * turns;
  out.sail = smoothstep(half * 0.6, half * 0.6 + 5, s) * (1 - smoothstep(COURSE.sail - half - 5, COURSE.sail - half, s));
  return out;
}

/** Hull with raised ends, mast, cabin; bow at +x. Length 0.66. */
function buildHull(): BufferGeometry {
  const boat = new BlockBuilder(12, 4);
  const pieces = 11;
  for (let i = 0; i < pieces; i++) {
    const at = (i / (pieces - 1)) * 2 - 1;
    const width = 0.15 * (1 - Math.abs(at) ** 2.6) + 0.022;
    boat.box(at * 0.3, -0.03 + 0.12 * Math.abs(at) ** 3, 0, 0.074, 0.06, width, { color: PALETTE.wood, vary: 0.12, foot: 0.4, bevel: 0.012, lean: 0.75 * at * Math.abs(at) });
  }
  boat.box(-0.13, 0.025, 0, 0.13, 0.07, 0.09, { color: PALETTE.ropeDark, foot: 0.2 }).box(-0.13, 0.092, 0, 0.16, 0.014, 0.11, { color: PALETTE.linen, foot: 0 });
  boat.drum(0.05, 0.02, 0, 0.008, 0.5, { color: PALETTE.woodDark }, 0.006, 6);
  // Steering oar.
  boat.box(-0.3, -0.03, 0.06, 0.012, 0.2, 0.012, { color: PALETTE.woodDark, lean: 0.6 });
  return boat.build();
}

/** Square sail filled by the wind, hanging from y = 0 down to -1; scaled to raise it. */
function buildSail(): BufferGeometry {
  const sail = new Float32BufferAttribute(new Float32Array(7 * 5 * 3), 3);
  const colors = new Float32BufferAttribute(new Float32Array(7 * 5 * 3), 3);
  const index: number[] = [];
  const [linen, dye] = [new Color(PALETTE.linen), new Color(PALETTE.dyeRed)];
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) {
    const [across, down] = [(i / 6) * 2 - 1, j / 4];
    const belly = 0.075 * (1 - across ** 2) * Math.sin(Math.PI * (0.15 + 0.7 * down));
    sail.setXYZ(i * 5 + j, belly, -down, across * 0.17);
    (i === 3 ? dye : linen).toArray(colors.array, (i * 5 + j) * 3);
    if (i < 6 && j < 4) index.push(i * 5 + j, i * 5 + j + 1, i * 5 + j + 6, i * 5 + j, i * 5 + j + 6, i * 5 + j + 5);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', sail);
  geometry.setAttribute('color', colors);
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Height of the yard above the water, and of the full sail. */
const YARD = { y: 0.49, sail: 0.33 } as const;

/** Creates river and boat. */
export function createNile(): LifePart {
  const time = { value: 0 };
  const object = new Group();
  object.name = 'nile';
  const water = new Mesh(buildWater(), createWaterMaterial(time));
  water.receiveShadow = true;
  const boat = new Group();
  const hull = new Mesh(buildHull(), new MeshStandardMaterial({ ...MATERIALS.wood, color: '#ffffff', vertexColors: true }));
  const sail = new Mesh(buildSail(), new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: DoubleSide }));
  hull.castShadow = sail.castShadow = true;
  sail.position.set(0.062, YARD.y, 0);
  boat.add(hull, sail);
  object.add(water, boat);
  const pose: BoatPose = { x: 0, heading: 0, sail: 1 };
  return {
    object,
    update(frame) {
      time.value = frame.time;
      boatAt(frame.time, pose);
      const slope = Math.asin((groundY(pose.x + 0.1) - groundY(pose.x - 0.1)) / 0.2);
      boat.position.set(pose.x, groundY(pose.x) - RIVER.waterDepth + 0.004 * Math.sin(frame.time * 1.7), riverZ(pose.x));
      // Small rolling and pitching with unrelated periods, on top of the slope of the water.
      boat.rotation.set(0.05 * Math.sin(frame.time * 1.13) + 0.03 * Math.sin(frame.time * 1.91), pose.heading, slope + 0.02 * Math.sin(frame.time * 0.87), 'ZYX');
      sail.scale.y = 0.03 + (YARD.sail - 0.03) * pose.sail;
      sail.scale.x = 0.25 + 0.75 * pose.sail + 0.1 * Math.sin(frame.time * 2.3) * pose.sail;
    },
    dispose() {
      for (const mesh of [water, hull, sail]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
