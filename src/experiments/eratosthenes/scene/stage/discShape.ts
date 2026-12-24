/** Shapes of the Earth disc: body with rounded rim, its cut face, brass cradle and post, small sticks, threads, medal, walnut box. */
import {
  BoxGeometry, BufferGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute, LatheGeometry, TorusGeometry, Vector2,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BACK_STAGE, TABLE_Y } from '../../layout';
import { PALETTE } from '../../../../scene/look';
import { noise2 } from '../../../../scene/noise';
import { CRUST, groundAt } from './discSurface';
import { BOX, DISC_DROP } from './stagePlace';

const R = BACK_STAGE.discRadius;
/** Plane of the cut, seen from the middle of the disc. */
export const CUT_Z = 0.2;
/** The medal in the middle, which counts. */
export const MEDAL = { radius: 0.8, z: CUT_Z + 0.12 } as const;
/** The slices reach from the medal to below the layers of rock, which stay visible around them. */
export const SLICE = { inner: MEDAL.radius + 0.015, outer: R - CRUST, z: CUT_Z + 0.02 } as const;
/** The small sticks on the disc. */
export const MINI_STICK = { height: 0.56, foot: 0.072, z: CUT_Z - 0.02 } as const;

/** Land, sea and ice on the outside, linear light. */
const GROUND_COLORS = Object.fromEntries((['land', 'sea', 'ice'] as const)
  .map((kind) => [kind, new Color({ land: PALETTE.sandLight, sea: '#3f8fa0', ice: '#eef0ea' }[kind]).toArray()])) as Record<'land' | 'sea' | 'ice', number[]>;

/** Merges parts and frees them. */
export function merge(parts: BufferGeometry[]): BufferGeometry {
  const plain = parts.map((part) => (part.index ? part.toNonIndexed() : part));
  const merged = mergeGeometries(plain);
  for (const part of new Set([...parts, ...plain])) part.dispose();
  return merged;
}

/** Sandy ground all around, with a slightly uneven surface, and a plain back. The outline of the cut itself stays a true circle. */
function buildBody(): BufferGeometry {
  const profile = [[0, -CUT_Z], [R - 0.08, -CUT_Z], [R - 0.02, -CUT_Z + 0.03], [R, -CUT_Z + 0.09], [R, 0], [R, CUT_Z - 0.09], [R - 0.004, CUT_Z - 0.03], [R - 0.02, CUT_Z]];
  const body = new LatheGeometry(profile.map(([r, z]) => new Vector2(r, z)), 240).rotateX(Math.PI / 2);
  const position = body.getAttribute('position');
  const colors: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const tone = 0.92 + 0.12 * noise2(position.getX(i) * 4 + 50, position.getY(i) * 4 + position.getZ(i) * 9 + 50);
    const deg = (Math.atan2(-position.getX(i), position.getY(i)) * 180) / Math.PI;
    colors.push(...GROUND_COLORS[Math.hypot(position.getX(i), position.getY(i)) > R - 0.05 ? groundAt(deg) : 'land'].map((c) => c * tone));
  }
  body.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return body;
}

/** A small stick with a brass point, foot at the origin. Wood and point are one shape with vertex colours. */
function buildStick(): BufferGeometry {
  const { height, foot } = MINI_STICK;
  const tip = height * 0.2;
  const wood = new CylinderGeometry(foot * 0.36, foot * 0.55, height - tip, 8).translate(0, (height - tip) / 2, 0);
  const point = new ConeGeometry(foot * 0.42, tip, 8).translate(0, height - tip / 2, 0);
  const paint = (part: BufferGeometry, rgb: readonly number[]): BufferGeometry => {
    const count = part.getAttribute('position').count;
    return part.setAttribute('color', new Float32BufferAttribute(Array.from({ length: count }, () => rgb).flat(), 3));
  };
  return merge([paint(wood, [0.25, 0.11, 0.04]), paint(point, [0.8, 0.46, 0.1])]);
}

/** A brass shoe under the disc and the post that carries it; long enough to reach the box when the disc is up. */
function buildCradle(): BufferGeometry {
  const arc = 1.5;
  const shoe = (z: number) => new TorusGeometry(R + 0.05, 0.05, 10, 48, arc).rotateZ(-Math.PI / 2 - arc / 2).translate(0, 0, z);
  const length = DISC_DROP - 2 * R + 1.4;
  return merge([
    shoe(-0.12), shoe(0.12),
    new CylinderGeometry(0.09, 0.09, length, 20).translate(0, -R - 0.06 - length / 2, 0),
    new CylinderGeometry(0.2, 0.13, 0.22, 24).translate(0, -R - 0.17, 0),
  ]);
}

/** The walnut box on the table, with a dark slot on top. */
function buildBox(): { box: BufferGeometry; slot: BufferGeometry } {
  const [width, height, x] = [BOX.xMax - BOX.xMin, BOX.topY - TABLE_Y, (BOX.xMin + BOX.xMax) / 2];
  const lid = 0.07;
  const box = merge([
    new RoundedBoxGeometry(width, height, BOX.depth, 2, 0.03).translate(x, TABLE_Y + height / 2, 0),
    new RoundedBoxGeometry(width + 0.12, lid, BOX.depth + 0.12, 2, 0.03).translate(x, BOX.topY - lid / 2, 0),
  ]);
  return { box, slot: new BoxGeometry(width - 0.3, 0.006, 0.62).translate(x, BOX.topY + 0.004, 0) };
}

/** Everything that keeps its shape. The caller disposes it. */
export function buildDisc() {
  const { box, slot } = buildBox();
  return {
    body: buildBody(),
    cut: new CircleGeometry(R - 0.018, 160).translate(0, 0, CUT_Z),
    stick: buildStick(),
    // One unit long, from the middle upwards: laid from the medal to the ground.
    thread: new BoxGeometry(0.022, 1, 0.012).translate(0, 0.5, 0),
    cradle: buildCradle(),
    medal: new CylinderGeometry(MEDAL.radius, MEDAL.radius, 0.12, 72).rotateX(Math.PI / 2).translate(0, 0, MEDAL.z - 0.061),
    medalRim: new TorusGeometry(MEDAL.radius - 0.03, 0.04, 12, 72).translate(0, 0, MEDAL.z),
    medalFace: new CircleGeometry(MEDAL.radius - 0.05, 64).translate(0, 0, MEDAL.z + 0.002),
    box,
    slot,
  };
}
