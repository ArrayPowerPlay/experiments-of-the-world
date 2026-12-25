/**
 * Builds the geometry of the long walnut gallery table spanning the whole home page timeline row.
 * Follows the exact plank construction and rounded-edge warmth of `src/scene/table/tableGeometry.ts`.
 */
import { BufferAttribute, type BufferGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRandom } from '../../../scene/random';
import { LONG_TABLE } from './shelfLayout';

/** Builds one rounded walnut board with its own grain offset, flip and slight warm colour variation. */
function buildBoard(
  length: number,
  width: number,
  x: number,
  z: number,
  across: boolean,
  random: () => number,
): BufferGeometry {
  const geometry = new RoundedBoxGeometry(length, LONG_TABLE.thickness, width, 2, 0.045);
  const position = geometry.getAttribute('position') as BufferAttribute;
  const uv = geometry.getAttribute('uv') as BufferAttribute;
  const shiftU = random();
  const shiftV = random();
  const flip = random() < 0.5 ? -1 : 1;
  const tint = 0.85 + 0.24 * random();
  const colors = new Float32Array(position.count * 3);

  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, (flip * position.getX(i)) / 22 + shiftU, (position.getZ(i) - position.getY(i)) / 8 + shiftV);
    colors.set([tint, tint * (0.98 + 0.03 * shiftU), tint * (0.95 + 0.05 * shiftV)], i * 3);
  }

  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  if (across) geometry.rotateY(Math.PI / 2);
  geometry.translate(x, LONG_TABLE.topY - LONG_TABLE.thickness / 2, z);
  return geometry;
}

/**
 * The long table top: parallel walnut planks closed by a cross board at each end.
 * Its top surface lies strictly at `LONG_TABLE.topY` (0).
 */
export function buildLongTable(): BufferGeometry {
  const random = createRandom(1638);
  const gap = 0.024;
  const innerLength = LONG_TABLE.length - 2 * LONG_TABLE.endBoard;
  const boardWidth = LONG_TABLE.width / LONG_TABLE.boards;

  const boards = Array.from({ length: LONG_TABLE.boards }, (_, i) =>
    buildBoard(
      innerLength - gap,
      boardWidth - gap,
      LONG_TABLE.centerX,
      LONG_TABLE.backZ + (i + 0.5) * boardWidth,
      false,
      random,
    ),
  );

  for (const side of [-1, 1]) {
    boards.push(
      buildBoard(
        LONG_TABLE.width,
        LONG_TABLE.endBoard - gap,
        LONG_TABLE.centerX + (side * (innerLength + LONG_TABLE.endBoard)) / 2,
        0,
        true,
        random,
      ),
    );
  }

  const merged = mergeGeometries(boards);
  boards.forEach((board) => board.dispose());
  return merged;
}

/**
 * Recessed walnut apron beam beneath the table top so low camera angles see real structural depth.
 */
export function buildTableApron(): BufferGeometry {
  const length = LONG_TABLE.length - LONG_TABLE.apronInset * 2;
  const width = LONG_TABLE.width - LONG_TABLE.apronInset * 2;
  const geometry = new RoundedBoxGeometry(length, LONG_TABLE.apronHeight, width, 1, 0.04);
  const position = geometry.getAttribute('position') as BufferAttribute;
  const uv = geometry.getAttribute('uv') as BufferAttribute;
  const colors = new Float32Array(position.count * 3);

  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) / 22, (position.getY(i) + position.getZ(i)) / 8);
    // Slightly darker under the overhang so the table top lip catches warm light cleanly.
    colors.set([0.74, 0.71, 0.68], i * 3);
  }

  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.translate(
    LONG_TABLE.centerX,
    LONG_TABLE.topY - LONG_TABLE.thickness - LONG_TABLE.apronHeight / 2,
    0,
  );
  return geometry;
}
