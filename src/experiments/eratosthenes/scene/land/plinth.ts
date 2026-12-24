/** The walnut plinth that carries a piece of the Earth on the table, its brass plate, and the soft shade it leaves on the table. */
import { BufferAttribute, BufferGeometry, Float32BufferAttribute } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TABLE_Y } from '../../layout';
import { PLINTH_TOP } from './earthShape';

/** Outline of a plinth on the table. */
export interface PlinthPlan {
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
}

/** From the table up: height of each moulding and how far it stands out beyond the plan. */
const MOULDINGS = [
  { height: 0.09, out: 0.2, round: 0.04 },
  { height: 0.39, out: 0.13, round: 0.02 },
  { height: 0.075, out: 0.17, round: 0.036 },
  { height: 0.045, out: 0.09, round: 0.02 },
] as const;
/** How far the plain band, which carries the plate, stands out. */
export const BAND = { out: MOULDINGS[1].out, middleY: TABLE_Y + MOULDINGS[0].height + MOULDINGS[1].height / 2, height: MOULDINGS[1].height } as const;

/** Stacked mouldings; the grain of the walnut texture (22 x 8 units) runs along x. */
export function buildPlinth({ xMin, xMax, zMin, zMax }: PlinthPlan): BufferGeometry {
  let y = TABLE_Y;
  const parts = MOULDINGS.map(({ height, out, round }, row) => {
    const shape = new RoundedBoxGeometry(xMax - xMin + 2 * out, height, zMax - zMin + 2 * out, 2, round);
    shape.translate((xMin + xMax) / 2, y + height / 2, (zMin + zMax) / 2);
    const position = shape.getAttribute('position');
    const normal = shape.getAttribute('normal');
    const uv = shape.getAttribute('uv') as BufferAttribute;
    for (let i = 0; i < position.count; i++) {
      const alongZ = Math.abs(normal.getX(i)) > 0.7;
      const [along, across] = alongZ ? [position.getZ(i), position.getY(i)] : [position.getX(i), position.getY(i) - position.getZ(i)];
      uv.setXY(i, along / 22 + row * 0.31, across / 8 + row * 0.17);
    }
    y += height;
    return shape;
  });
  const plinth = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return plinth;
}

/** The mouldings end exactly where the cut rock begins to show. */
export const PLINTH_HEIGHT = MOULDINGS.reduce((sum, { height }) => sum + height, 0);
if (Math.abs(TABLE_Y + PLINTH_HEIGHT - PLINTH_TOP) > 1e-9) throw new Error('plinth and rock do not meet');

/** Darkness on the table around the foot, where the sky cannot reach: strongest at the wood, 0 at `reach`. */
export function buildContactShade({ xMin, xMax, zMin, zMax }: PlinthPlan, reach = 1.7): BufferGeometry {
  const stops = [
    { out: -0.3, alpha: 0.85 }, { out: 0.18, alpha: 0.8 }, { out: 0.3, alpha: 0.5 }, { out: 0.55, alpha: 0.27 },
    { out: 0.55 + reach * 0.35, alpha: 0.1 }, { out: 0.55 + reach, alpha: 0 },
  ];
  const corner = 8;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const around = 4 * (corner + 1);
  stops.forEach(({ out, alpha }, ring) => {
    for (let s = 0; s < around; s++) {
      const quarter = Math.floor(s / (corner + 1));
      const angle = ((quarter + (s % (corner + 1)) / corner) * Math.PI) / 2;
      const right = quarter === 0 || quarter === 3;
      const front = quarter < 2;
      const radius = Math.max(out, 0);
      const inset = Math.min(out, 0);
      positions.push(
        (right ? xMax + inset : xMin - inset) + radius * Math.cos(angle), TABLE_Y + 0.006,
        (front ? zMax + inset : zMin - inset) + radius * Math.sin(angle),
      );
      colors.push(1, 1, 1, alpha);
      if (ring === stops.length - 1) continue;
      const a = ring * around + s;
      const b = ring * around + ((s + 1) % around);
      indices.push(a, b, a + around, b, b + around, a + around);
    }
  });
  const shade = new BufferGeometry();
  shade.setAttribute('position', new Float32BufferAttribute(positions, 3));
  shade.setAttribute('color', new Float32BufferAttribute(colors, 4));
  shade.setIndex(indices);
  return shade;
}
