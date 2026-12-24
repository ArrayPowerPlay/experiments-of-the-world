/**
 * The shape of the measuring sticks. Seen from the front it is a slim stick; in depth it is a lath, so that its shadow on the
 * floor is a broad band and not a hairline. It narrows to a sharp ridge along z at exactly STICK.height above the foot:
 * the end of the shadow is therefore the shadow of that ridge and nothing else, and `shadowTip` is true for the drawn shape.
 */
import { BufferAttribute, BufferGeometry } from 'three';
import { STICK } from '../../layout';

/** Half the depth of the lath. Ridge and shadow are this wide to both sides of z = 0. */
export const HALF_DEPTH = 0.2;
/** Plane in which ray and wedge are drawn: the front end of ridge and shadow. There they touch both and cover neither. */
export const FACE_Z = STICK.z + HALF_DEPTH + 0.02;
/** Below this shadow angle (degrees) the shoulder or the foot reaches further than the ridge; the shadow is then hidden at the foot. */
export const RIDGE_RULES_FROM_DEG = 4;
/** Height at which the wood ends and the brass point begins. */
export const SHOULDER_Y = STICK.height - 0.46;

/** Half width towards x at the foot and at the shoulder; bevel of the long edges. */
const HALF_FOOT = 0.062;
const HALF_SHOULDER = 0.032;
const BEVEL = 0.014;

/** Outline of the lath at one height, against the clock seen from above: a rectangle with cut corners. */
function outline(y: number, halfX: number, bevel: number): [number, number, number][] {
  const z = HALF_DEPTH;
  return [
    [halfX, y, -z + bevel], [halfX, y, z - bevel], [halfX - bevel, y, z], [-halfX + bevel, y, z],
    [-halfX, y, z - bevel], [-halfX, y, -z + bevel], [-halfX + bevel, y, -z], [halfX - bevel, y, -z],
  ];
}

/** Joins two outlines with flat faces. u runs around, v upwards in scene units. */
function between(low: [number, number, number][], high: [number, number, number][]): BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  low.forEach((a, i) => {
    const next = (i + 1) % low.length;
    const [b, c, d] = [low[next]!, high[next]!, high[i]!];
    for (const [corner, u] of [[a, 0], [d, 0], [b, 1], [b, 1], [d, 0], [c, 1]] as const) {
      positions.push(...corner);
      uvs.push((i + u) / low.length, corner[1] / STICK.height);
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  geometry.computeVertexNormals();
  return geometry;
}

/** The wooden part, from the foot to the shoulder. */
export function createShaft(): BufferGeometry {
  return between(outline(0, HALF_FOOT, BEVEL), outline(SHOULDER_Y, HALF_SHOULDER, BEVEL));
}

/** The brass point: from the shoulder to the ridge. */
export function createPoint(): BufferGeometry {
  const ridge = outline(STICK.height, 0, 0);
  return between(outline(SHOULDER_Y, HALF_SHOULDER, BEVEL), ridge);
}
