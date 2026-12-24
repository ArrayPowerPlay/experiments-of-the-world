/** Builds the wooden table every diorama stands on. */
import { BufferAttribute, type BufferGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRandom } from '../random';

/** Table size: length (x), width (z) and thickness; the two end boards run across. */
export const TABLE = { length: 46, width: 35, thickness: 0.9, boards: 9, endBoard: 3.2 } as const;

/** One board with rounded edges, grain along its length, its own part of the texture and its own tint. */
function buildBoard(
  length: number, width: number, x: number, z: number, topY: number, across: boolean, random: () => number,
): BufferGeometry {
  const geometry = new RoundedBoxGeometry(length, TABLE.thickness, width, 2, 0.045);
  const position = geometry.getAttribute('position') as BufferAttribute;
  const uv = geometry.getAttribute('uv') as BufferAttribute;
  const shiftU = random();
  const shiftV = random();
  const flip = random() < 0.5 ? -1 : 1;
  const tint = 0.84 + 0.26 * random();
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, (flip * position.getX(i)) / 22 + shiftU, (position.getZ(i) - position.getY(i)) / 8 + shiftV);
    colors.set([tint, tint * (0.98 + 0.03 * shiftU), tint * (0.95 + 0.06 * shiftV)], i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  if (across) geometry.rotateY(Math.PI / 2);
  geometry.translate(x, topY - TABLE.thickness / 2, z);
  return geometry;
}

/** The table top: long boards side by side, closed by a cross board at each end. Its surface lies at height `topY`. */
export function buildTable(topY: number): BufferGeometry {
  const random = createRandom(1638);
  const gap = 0.022;
  const inner = TABLE.length - 2 * TABLE.endBoard;
  const boardWidth = TABLE.width / TABLE.boards;
  const boards = Array.from({ length: TABLE.boards }, (_, i) =>
    buildBoard(inner - gap, boardWidth - gap, 0, (i + 0.5) * boardWidth - TABLE.width / 2, topY, false, random),
  );
  for (const side of [-1, 1]) {
    boards.push(buildBoard(TABLE.width, TABLE.endBoard - gap, (side * (inner + TABLE.endBoard)) / 2, 0, topY, true, random));
  }
  const table = mergeGeometries(boards);
  boards.forEach((board) => board.dispose());
  return table;
}
