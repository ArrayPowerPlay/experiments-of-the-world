/**
 * The lawn: thousands of tufts of real blades with a few small flowers, bent by the shared wind in the vertex shader.
 * Blades cast no shadow of their own (they are too small to notice); their dark feet give the depth instead.
 */
import { Color, Group, InstancedMesh, Matrix4, Quaternion, Vector3, type BufferGeometry } from 'three';
import { PALETTE } from '../../../../scene/look';
import { createRandom } from '../../../../scene/random';
import { groundHeight } from '../../layout';
import { lawnAmount, SOIL_RADIUS } from '../ground/groundPlan';
import type { LifePart } from '../../../../scene/life/lifePart';
import { PlantBuilder } from '../../../../scene/life/plantBuilder';
import { noise2 } from '../../../../scene/noise';
import { CYPRESS_SPOTS, PINE_SPOTS, disposeInstanced } from './trees';
import type { WindUniforms } from '../../../../scene/life/wind';
import { createPlantMaterial, type PlantMotion, type PlantShadeHook } from '../../../../scene/life/windMaterial';
import { CLOUD_SHADOW_GLSL, type CloudShadowUniforms } from './cloudShadows';

/** Tall tufts stand in a short, dense under-layer, which hides the soil cheaply. */
const TALL: TuftStyle = { count: 740, blades: 6, bent: true, halfWidth: 0.08, spread: 0.4, size: 0.27 };
const SHORT: TuftStyle = { count: 4100, blades: 9, bent: false, halfWidth: 0.13, spread: 0.95, size: 0.145 };
const FLOWER_COUNT = 100;
/** One layer of the lawn. Widths and spread are shares of the tuft's height, `size` is that height in scene units. */
interface TuftStyle {
  readonly count: number;
  readonly blades: number;
  /** Bent blades have 3 triangles and a curve; the others are single triangles. */
  readonly bent: boolean;
  readonly halfWidth: number;
  readonly spread: number;
  readonly size: number;
}

/** Nearer than this the lawn is kept short, so nothing tall stands around the drop. */
const TALL_START = 6.4;

/** A tuft is modelled 1 unit tall and scaled down, so these are shares of its height. */
const GRASS_MOTION: PlantMotion = { height: 1, bend: 0.75, curve: 1.6, flutter: 0.004, lag: 0.05, sheen: 0.45 };
const FLOWER_MOTION: PlantMotion = { height: 1, bend: 0.5, curve: 1.6, flutter: 0.004, lag: 0.05, sheen: 0.45 };

const FLOWER_COLOURS = [PALETTE.paper, PALETTE.paper, PALETTE.highlight, PALETTE.terracotta] as const;

/** True where nothing may grow: the drop lanes and the visitor's carrying area. */
export function isDropArea(x: number, z: number): boolean {
  return x > 0.3 && x < 4.8 && Math.abs(z) < 2.2;
}

/** How thickly grass grows here, 0..1: a patchy lawn wherever the ground plan has soil, never on paving, path or drop area. */
export function grassDensity(x: number, z: number): number {
  if (isDropArea(x, z)) return 0;
  const patch = noise2(x * 0.8 + 40, z * 0.8 + 40) * 0.65 + noise2(x * 2.3 + 90, z * 2.3 + 90) * 0.35;
  return Math.min(1, lawnAmount(x, z) * (0.45 + 0.9 * patch));
}

/** Chance of a tall tuft: gathered in clumps on the outer lawn. */
function tallDensity(x: number, z: number): number {
  const outer = Math.min(1, Math.max(0, (Math.hypot(x, z) - TALL_START) / 1.5));
  return outer * grassDensity(x, z) ** 2.5;
}

/** Builds one tuft: curved blades leaning outward, dark at the foot and pale at the tip. */
function buildTuft(style: TuftStyle): BufferGeometry {
  const random = createRandom(5);
  const plant = new PlantBuilder();
  const foot = new Color('#ffffff').multiplyScalar(0.58);
  const middle = new Color('#ffffff').multiplyScalar(0.92);
  const tip = new Color('#fff3cf').multiplyScalar(1.25);
  for (let i = 0; i < style.blades; i++) {
    const a = (i / style.blades) * Math.PI * 2 + random() * 0.7;
    const out = new Vector3(Math.cos(a), 0, Math.sin(a));
    const side = new Vector3(-out.z, 0, out.x).multiplyScalar(style.halfWidth);
    const height = 0.62 + 0.4 * random();
    const lean = 0.18 + 0.32 * random();
    const root = out.clone().multiplyScalar(0.08 + style.spread * random());
    const bend = root.clone().addScaledVector(out, lean * 0.35).setY(height * 0.55);
    const end = root.clone().addScaledVector(out, lean).setY(height);
    // Mostly upward normals: the lawn is lit as one soft surface, not as thousands of glittering cards.
    const n = new Vector3(0, 1, 0).addScaledVector(out, 0.35).normalize();
    const phase = random() * 6.28;
    if (!style.bent) {
      for (const [p, c, w] of [[root.clone().sub(side), foot, 0], [root.clone().add(side), foot, 0], [end, tip, 1]] as const) {
        plant.vertex(p, n, c, w, phase);
      }
      continue;
    }
    const [a0, b0] = [root.clone().sub(side), root.clone().add(side)];
    const [a1, b1] = [bend.clone().addScaledVector(side, -0.75), bend.clone().addScaledVector(side, 0.75)];
    for (const [p, c, w] of [
      [a0, foot, 0], [b0, foot, 0], [b1, middle, 0.5],
      [a0, foot, 0], [b1, middle, 0.5], [a1, middle, 0.5],
      [a1, middle, 0.5], [b1, middle, 0.5], [end, tip, 1],
    ] as const) plant.vertex(p, n, c, w, phase);
  }
  return plant.build();
}

/** Builds one flower: thin stem, five petals (coloured per instance) and a warm heart. */
function buildFlower(): BufferGeometry {
  const plant = new PlantBuilder();
  const up = new Vector3(0, 1, 0);
  const white = new Color('#ffffff');
  const shade = new Color('#ffffff').multiplyScalar(0.72);
  const stem = new Color(PALETTE.leafDark);
  const top = new Vector3(0, 0.95, 0);
  for (const [p, c] of [[new Vector3(-0.03, 0, 0), stem], [new Vector3(0.03, 0, 0), stem], [top, stem]] as const) plant.vertex(p, up, c);
  const petals = 5;
  for (let i = 0; i < petals; i++) {
    const at = (offset: number, r: number, y: number): Vector3 => {
      const a = ((i + offset) / petals) * Math.PI * 2;
      return new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    };
    // A rounded petal, cupped upward: a fan from the middle over four rim points.
    const rim = [at(-0.44, 0.2, 0.98), at(-0.24, 0.34, 1.02), at(0.24, 0.34, 1.02), at(0.44, 0.2, 0.98)];
    for (let j = 0; j < rim.length - 1; j++) {
      for (const [p, c] of [[top, shade], [rim[j] ?? top, white], [rim[j + 1] ?? top, white]] as const) plant.vertex(p, up, c, 0.3, 0);
    }
    const heart = new Color('#8a5a1c');
    for (const p of [new Vector3(0, 1.07, 0), at(-0.5, 0.11, 1.05), at(0.5, 0.11, 1.05)]) plant.vertex(p, up, heart, 0.3, 0);
  }
  return plant.build();
}

/** Scatters `count` instances where `accept` says yes, and colours each one. */
function scatter(
  mesh: InstancedMesh,
  seed: number,
  size: number,
  accept: (x: number, z: number, chance: number) => boolean,
  colour: (x: number, z: number, random: () => number) => Color,
): void {
  const random = createRandom(seed);
  const up = new Vector3(0, 1, 0);
  let placed = 0;
  // The attempt limit only guards against an endless loop if the rules above are changed badly.
  for (let attempt = 0; placed < mesh.count && attempt < mesh.count * 60; attempt++) {
    const r = Math.sqrt(random()) * SOIL_RADIUS;
    const a = random() * Math.PI * 2;
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    if (!accept(x, z, random())) continue;
    const s = size * (0.75 + 0.5 * random());
    const turn = new Quaternion().setFromAxisAngle(up, random() * Math.PI * 2);
    mesh.setMatrixAt(placed, new Matrix4().compose(new Vector3(x, groundHeight(x, z) - 0.01, z), turn, new Vector3(s, s, s)));
    mesh.setColorAt(placed, colour(x, z, random));
    placed++;
  }
  mesh.count = placed;
  mesh.computeBoundingSphere();
}

/** Creates the lawn and its flowers. */
export function createGrass(wind: WindUniforms, cloudShadow?: CloudShadowUniforms): LifePart {
  const object = new Group();
  object.name = 'grass';
  const trunks = [...CYPRESS_SPOTS, ...PINE_SPOTS];
  const free = (x: number, z: number): boolean => trunks.every(([tx, tz]) => Math.hypot(x - tx, z - tz) > 0.2);

  const shadeHook: PlantShadeHook | undefined = cloudShadow
    ? {
      cacheKey: 'galileo-clouds-v1',
      uniforms: {
        uCloudTime: cloudShadow.uCloudTime,
        uCloudStrength: cloudShadow.uCloudStrength,
      },
      glsl: CLOUD_SHADOW_GLSL,
      apply: 'diffuseColor.rgb *= galileoCloudShadowFactor(vWorldXZ);',
    }
    : undefined;

  const [dark, mid, straw] = [new Color(PALETTE.grassDark), new Color(PALETTE.grass), new Color(PALETTE.grassLight)];
  const layers = [TALL, SHORT].map((style, i) => {
    const layer = new InstancedMesh(buildTuft(style), createPlantMaterial(wind, GRASS_MOTION, shadeHook), style.count);
    const density = i === 0 ? tallDensity : grassDensity;
    const accept = (x: number, z: number, chance: number): boolean => chance < density(x, z) && free(x, z);
    scatter(layer, 71 + i, style.size, accept, (x, z, random) => {
      const tone = noise2(x * 0.55 + 7, z * 0.55 + 7) * 0.7 + random() * 0.3;
      return tone < 0.5 ? dark.clone().lerp(mid, 0.25 + tone * 1.5) : mid.clone().lerp(straw, (tone - 0.5) * 1.5);
    });
    layer.receiveShadow = true;
    return layer;
  });

  const flowers = new InstancedMesh(buildFlower(), createPlantMaterial(wind, FLOWER_MOTION, shadeHook), FLOWER_COUNT);
  scatter(
    flowers,
    37,
    0.16,
    // Flowers keep together in a few drifts instead of being sprinkled evenly.
    (x, z, chance) => Math.hypot(x, z) > TALL_START && lawnAmount(x, z) > 0.9 && noise2(x * 0.7 + 300, z * 0.7 + 300) > 0.6 + 0.25 * chance,
    (_x, _z, random) => new Color(FLOWER_COLOURS[Math.floor(random() * FLOWER_COLOURS.length)] ?? PALETTE.paper),
  );
  flowers.receiveShadow = true;

  object.add(...layers, flowers);
  return { object, dispose: () => [...layers, flowers].forEach(disposeInstanced) };
}
