/**
 * The flat world, in its own scale both up and sideways: a level board, sticks at their true distances, one small near sun.
 * Every angle is measured at the FOOT of a stick, between the stick and the straight line to the sun: exactly the shadow angle that
 * the physics gives for a flat Earth. The sticks themselves are far too tall, as everywhere in this scene.
 */
import { BoxGeometry, BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, EdgesGeometry, SphereGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BACK_STAGE, FLAT_STAGE } from '../../layout';
import { merge } from './discShape';
import { FLAT_DROP } from './stagePlace';

/** The board, measured from Syene's stick. */
export const BOARD = { left: -5.05, right: 1.6, thickness: 0.34, depth: 1.15 } as const;
export const FLAT_STICK = { height: 1.38, width: 0.11, depth: 0.22 } as const;
/** Height of the sun above the board. */
export const SUN_HEIGHT = FLAT_STAGE.sunHeight;
export const FLAT_SUN_RADIUS = 0.29;
/** The word that says what this is: on a post at the far end, clear of all rays. */
export const FLAT_SIGN = { x: -4.2, postX: -4.72, y: 3.1, width: 2.55, height: 1.05 } as const;
/** Radius of the angle drawn at the foot of a stick. */
export const FLAT_WEDGE = 1.25;

/** Place on the board, from Syene's stick, of a stick so many stadia to the north. */
export function flatX(stadia: number): number {
  return -stadia / BACK_STAGE.flatStadiaPerUnit;
}

/** Place of the near sun over the board: straight above the point without a shadow. */
export function flatSunX(sunAngleDeg: number): number {
  return -SUN_HEIGHT * Math.tan((sunAngleDeg * Math.PI) / 180);
}

/** Angle at the foot of a stick at `x` between the stick and the line to the sun; positive: the shadow falls to the north. */
export function flatAngleRad(x: number, sunX: number): number {
  return Math.atan2(sunX - x, SUN_HEIGHT);
}

/** Corners of a sector as (share of the angle, share of the radius, 0). */
function createSector(steps = 24): BufferGeometry {
  const corners = Array.from({ length: steps }, (_, i) => [0, 0, 0, i / steps, 1, 0, (i + 1) / steps, 1, 0]).flat();
  return new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(corners), 3));
}

/** All shapes; the caller disposes them. */
export function createFlatShapes() {
  const width = BOARD.right - BOARD.left;
  const middle = (BOARD.left + BOARD.right) / 2;
  const sharp = new BoxGeometry(width, BOARD.thickness, BOARD.depth).translate(middle, -BOARD.thickness / 2, 0);
  const outline = new EdgesGeometry(sharp);
  sharp.dispose();
  const { height, width: across, depth } = FLAT_STICK;
  return {
    board: new RoundedBoxGeometry(width, BOARD.thickness, BOARD.depth, 2, 0.02).translate(middle, -BOARD.thickness / 2, 0),
    outline,
    stick: new BoxGeometry(across, height, depth).translate(0, height / 2, 0),
    sun: new SphereGeometry(FLAT_SUN_RADIUS, 32, 20),
    spikes: merge(Array.from({ length: 12 }, (_, i) => new ConeGeometry(0.045, i % 2 ? 0.1 : 0.16, 5)
      .translate(0, FLAT_SUN_RADIUS + (i % 2 ? 0.08 : 0.11), 0).rotateZ((i * Math.PI) / 6))),
    /** One unit long, from its lower end upwards. */
    ray: new CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, 0.5, 0),
    sector: createSector(),
    /** The light that falls between the outermost sticks; its corners are moved: sun, right foot, left foot. */
    fan: new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(9), 3)),
    legs: merge([BOARD.left + 1.3, BOARD.right - 1.3].map((x) => new CylinderGeometry(0.075, 0.075, FLAT_DROP, 16)
      .translate(x, -BOARD.thickness - FLAT_DROP / 2, 0))),
    post: new CylinderGeometry(0.035, 0.045, FLAT_SIGN.y + FLAT_SIGN.height / 2 + 0.08, 10)
      .translate(FLAT_SIGN.postX, (FLAT_SIGN.y + FLAT_SIGN.height / 2 + 0.08) / 2, -0.06),
    sign: new RoundedBoxGeometry(FLAT_SIGN.width, FLAT_SIGN.height, 0.06, 2, 0.02).translate(FLAT_SIGN.x, FLAT_SIGN.y, 0),
  };
}
