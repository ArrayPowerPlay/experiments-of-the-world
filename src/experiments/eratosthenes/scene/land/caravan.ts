/**
 * A small caravan on the road between the two cities: three loaded camels and their driver, on the way to Syene. It fills the open sand
 * and says "a long way". Decoration only: it measures nothing. It stands in the middle of the gap and moves aside when Alexandria is dragged.
 */
import { Color, Vector3, type BufferGeometry } from 'three';
import { PlantBuilder } from '../../../../scene/life/plantBuilder';
import { PALETTE } from '../../../../scene/look';
import { FLOOR, SYENE, placeOnEarth } from '../../layout';

/** Distance from the middle of the caravan to its first and last foot, scene units. */
export const CARAVAN_HALF = 0.72;

/** Size of the figures against the measures below: a camel is a little taller than the doors of the houses. */
const SCALE = 0.95;

/** Middle of the open sand between the two stone floors, as x of the scene. */
export function caravanX(distanceStadia: number): number {
  return (placeOnEarth(distanceStadia).x + FLOOR.south + SYENE.x - FLOOR.north) / 2;
}

/** How one camel differs from the next. */
interface CamelLook {
  /** Place of its middle along the road. */
  at: number;
  size: number;
  fur: Color;
  cloth: Color;
  /** Where in its step it stopped, radians. */
  step: number;
  /** How high it carries its head, 0..1. */
  head: number;
}

const point = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z);

/** One camel, looking along +z: body, hump, neck, legs, striped cloth and two bags. */
function addCamel(builder: PlantBuilder, { at, size, fur, cloth, step, head }: CamelLook): void {
  /** A tapered tube in the camel's own measures. */
  const tube = (points: readonly Vector3[], radii: readonly number[], sides: number, tint: (v: number, a: number) => Color): void =>
    builder.branch(points.map((p) => p.clone().multiplyScalar(size).add(point(0, 0, at))), radii.map((r) => r * size), sides, tint);
  const [dark, pale] = [fur.clone().multiplyScalar(0.62), fur.clone().lerp(new Color(PALETTE.sandLight), 0.25)];
  const body = (): Color => fur;
  const [linen, sack] = [new Color(PALETTE.linen), new Color(PALETTE.rope)];

  tube([-0.17, -0.155, -0.1, 0, 0.09, 0.145, 0.165].map((z) => point(0, 0.25 - z * 0.06, z)), [0, 0.035, 0.062, 0.07, 0.062, 0.04, 0], 9, body);
  tube([point(0, 0.27, -0.01), point(0, 0.33, -0.012), point(0, 0.368, -0.016), point(0, 0.385, -0.02)], [0.085, 0.062, 0.032, 0], 10, () => pale);
  const top = 0.36 + 0.06 * head;
  tube([point(0, 0.25, 0.12), point(0, 0.225, 0.19), point(0, 0.27, 0.245), point(0, top, 0.262)], [0.045, 0.033, 0.024, 0.02], 8, (v) => dark.clone().lerp(fur, v));
  tube([point(0, top + 0.012, 0.236), point(0, top + 0.014, 0.262), point(0, top + 0.004, 0.3), point(0, top - 0.014, 0.335), point(0, top - 0.018, 0.342)], [0, 0.026, 0.022, 0.015, 0], 8, body);
  for (const side of [-1, 1]) {
    tube([point(side * 0.016, top + 0.026, 0.252), point(side * 0.024, top + 0.05, 0.244)], [0.008, 0.001], 5, () => dark);
    for (const [z, phase] of [[-0.11, 0], [0.1, 1.3]] as const) {
      const swing = 0.035 * Math.sin(step + phase + (side > 0 ? Math.PI : 0));
      tube([point(side * 0.034, 0.23, z), point(side * 0.036, 0.12, z + swing * 0.3 + 0.006), point(side * 0.036, 0.02, z + swing), point(side * 0.036, -0.006, z + swing + 0.004)], [0.032, 0.015, 0.011, 0.018], 5, (v) => fur.clone().lerp(dark, v * 0.7));
    }
    // A long woven sack on both sides, with a dyed band.
    tube([-0.105, -0.1, -0.05, 0, 0.05, 0.09, 0.095].map((z) => point(side * 0.082, 0.232 - 0.12 * z, z)), [0, 0.026, 0.035, 0.036, 0.035, 0.026, 0], 8, (v) => (Math.abs(v - 0.5) < 0.1 ? cloth : sack));
  }
  // The cloth lies over back and hump: a wide flat band with stripes.
  tube([-0.09, -0.089, 0.074, 0.075].map((z) => point(0, 0.264, z)), [0.066, 0.079, 0.079, 0.066], 12, (_, a) => (Math.round(a * 12) % 3 === 0 ? linen : cloth));
  tube([point(0, 0.25, -0.16), point(0, 0.19, -0.182), point(0, 0.15, -0.18)], [0.008, 0.005, 0.009], 5, () => dark);
}

/** The driver: a long robe, a turban and a staff. Looks along +z. */
function addDriver(builder: PlantBuilder, at: number): void {
  const [robe, skin, turban] = [new Color(PALETTE.dyeBlue), new Color(PALETTE.woodDark), new Color(PALETTE.linen)];
  builder.branch([0, 0.03, 0.12, 0.17, 0.19, 0.196].map((y) => point(0, y, at)), [0.044, 0.04, 0.029, 0.031, 0.016, 0], 10, (v) => robe.clone().multiplyScalar(0.75 + 0.35 * v));
  builder.branch([0.186, 0.2, 0.216, 0.228].map((y) => point(0, y, at + 0.004)), [0.008, 0.017, 0.018, 0.012], 8, () => skin);
  builder.branch([0.217, 0.222, 0.238, 0.246].map((y) => point(0, y, at)), [0.012, 0.024, 0.021, 0], 10, () => turban);
  builder.branch([point(0.03, 0.155, at), point(0.045, 0.13, at + 0.03), point(0.046, 0.14, at + 0.055)], [0.012, 0.011, 0.008], 6, () => robe);
  builder.branch([point(0.046, -0.01, at + 0.07), point(0.046, 0.25, at + 0.05)], [0.005, 0.004], 5, () => new Color(PALETTE.woodLight));
}

/** The whole caravan as one mesh, centred at 0, walking towards +x with its feet at y = 0. About 2,400 triangles. */
export function buildCaravan(): BufferGeometry {
  const builder = new PlantBuilder();
  const fur = new Color(PALETTE.mudBrickDark).lerp(new Color(PALETTE.mudBrick), 0.35);
  const camels: readonly CamelLook[] = [
    { at: -0.5, size: 0.92, fur: fur.clone().multiplyScalar(0.86), cloth: new Color(PALETTE.dyeRed), step: 0.6, head: 0.2 },
    { at: -0.03, size: 1.02, fur: fur.clone().lerp(new Color(PALETTE.sandDark), 0.5), cloth: new Color(PALETTE.dyeBlue), step: 2.4, head: 0.9 },
    { at: 0.42, size: 0.97, fur, cloth: new Color(PALETTE.dyeRed), step: 4.4, head: 0.6 },
  ];
  for (const camel of camels) addCamel(builder, camel);
  addDriver(builder, 0.66);
  // Ropes from each head to the one in front, hanging in an arc.
  const rope = new Color(PALETTE.ropeDark);
  for (const [from, to, end] of [[-0.21, -0.18, 0.24], [0.27, 0.3, 0.24], [0.72, 0.68, 0.14]] as const) {
    const points = [0, 0.25, 0.5, 0.75, 1].map((t) => point(0.01, 0.35 + (end - 0.35) * t - 0.1 * t * (1 - t), from + (to - from) * t));
    builder.branch(points, points.map(() => 0.004), 4, () => rope);
  }
  const caravan = builder.build();
  caravan.deleteAttribute('aSway');
  // Branches are wound inside out, for plants drawn from both sides: the mirror turns every face outwards.
  caravan.scale(-SCALE, SCALE, SCALE);
  caravan.rotateY(Math.PI / 2);
  return caravan;
}
