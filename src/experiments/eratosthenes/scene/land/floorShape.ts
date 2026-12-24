/** Builds the stone floor under a stick: rows of slabs whose tops all lie exactly at y = 0, around a pale lane for the shadow. */
import type { BufferGeometry } from 'three';
import { PALETTE } from '../../../../scene/look';
import { BlockBuilder } from './blocks';

/** Size of a floor, measured from the foot of its stick. */
export interface FloorSize {
  north: number;
  south: number;
  halfDepth: number;
  thickness: number;
}

/** Gap between two slabs, and their thickness; the bed between them is dark mortar. */
const JOINT = 0.014;
const SLAB_HEIGHT = 0.07;
/** Half the width of the pale lane, width of the inlay beside it, width of the border. */
const LANE = 0.21;
const INLAY = 0.035;
const BORDER = 0.12;

/** The whole floor as one mesh, about 60 slabs. North is -x. */
export function buildFloor({ north, south, halfDepth, thickness }: FloorSize): BufferGeometry {
  const floor = new BlockBuilder(2305, 4);
  const length = north + south;
  const middle = (south - north) / 2;
  floor.box(middle, -thickness, 0, length - 0.02, thickness - 0.016, 2 * halfDepth - 0.02, { color: PALETTE.mortar, vary: 0, bevel: 0.01 });

  /** Lays one row of slabs between two z, from the north end to the south end. */
  const row = (from: number, to: number, slab: number, color: () => string, vary: number, inset = 0): void => {
    const count = Math.max(1, Math.round((length - 2 * inset) / slab));
    // Uneven lengths, the same total.
    const shares = Array.from({ length: count }, () => 0.75 + 0.5 * floor.next());
    const total = shares.reduce((sum, share) => sum + share, 0);
    let x = -north + inset;
    for (const share of shares) {
      const width = ((length - 2 * inset) * share) / total;
      floor.box(x + width / 2, -SLAB_HEIGHT, (from + to) / 2, width - JOINT, SLAB_HEIGHT, to - from - JOINT, {
        color: color(), vary, foot: 0, bevel: 0.008, open: true,
      });
      x += width;
    }
  };
  const pale = (): string => PALETTE.stoneLight;
  const plain = (): string => (floor.next() < 0.55 ? PALETTE.paving : floor.next() < 0.5 ? PALETTE.pavingLight : PALETTE.stone);
  const dark = (): string => PALETTE.pavingDark;

  row(-LANE, LANE, 0.75, pale, 0.05, BORDER);
  for (const side of [-1, 1]) {
    /** Row on one side, given by distances from the middle line. */
    const beside = (near: number, far: number, slab: number, color: () => string, vary: number, inset = BORDER): void =>
      row(Math.min(side * near, side * far), Math.max(side * near, side * far), slab, color, vary, inset);
    beside(LANE, LANE + INLAY, 1.2, () => PALETTE.sandstoneRed, 0.08);
    const inner = LANE + INLAY;
    const outer = halfDepth - BORDER;
    beside(inner, (inner + outer) / 2, 0.42, plain, 0.16);
    beside((inner + outer) / 2, outer, 0.5, plain, 0.16);
    beside(outer, halfDepth, 0.62, dark, 0.14, 0);
  }
  // Border at the two short ends.
  for (const x of [-north + BORDER / 2, south - BORDER / 2]) {
    for (let k = 0; k < 4; k++) {
      const width = (2 * (halfDepth - BORDER)) / 4;
      floor.box(x, -SLAB_HEIGHT, -halfDepth + BORDER + (k + 0.5) * width, BORDER - JOINT, SLAB_HEIGHT, width - JOINT, {
        color: PALETTE.pavingDark, vary: 0.14, foot: 0, bevel: 0.008, open: true,
      });
    }
  }
  return floor.build();
}
