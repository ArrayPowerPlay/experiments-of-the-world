/** Shapes of the well of Syene, cut in half like a doll's house. Measured from the middle of its mouth; the cut is z = 0. */
import { BufferGeometry, CircleGeometry, CylinderGeometry, ExtrudeGeometry, PlaneGeometry, Shape } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PALETTE } from '../../../../scene/look';
import { WELL } from '../../layout';
import { BlockBuilder } from './blocks';
import { WELL_RING } from './earthShape';
import { COURSE } from './wellMaterials';

const RADIUS = WELL.width / 2;
/** Thickness of the stone lining, seen on the cut, and how far its stones stand out of the rock. */
const LINING = { width: 0.12, out: 0.014, depth: 0.16 } as const;

/** Round back wall and bottom of the shaft. */
export function buildShaft(): BufferGeometry {
  // Half a pipe behind the cut (negative z), with rows of its own so that the light can be judged per point.
  const wall = new CylinderGeometry(RADIUS, RADIUS, WELL.depth, 40, 1, true, Math.PI / 2, Math.PI);
  wall.translate(0, -WELL.depth / 2, 0);
  const bottom = new CircleGeometry(RADIUS, 32, 0, Math.PI);
  bottom.rotateX(-Math.PI / 2);
  bottom.translate(0, -WELL.depth, 0);
  const shaft = mergeGeometries([wall, bottom]);
  wall.dispose();
  bottom.dispose();
  return shaft;
}

/** The plane of the cut, where beam and water are drawn. */
export function buildBeam(): BufferGeometry {
  const plane = new PlaneGeometry(WELL.width, WELL.depth);
  plane.translate(0, -WELL.depth / 2, 0.002);
  return plane;
}

/** Cut stones on both sides of the shaft and under it, in the rows of the wall. */
export function buildLining(): BufferGeometry {
  const stones = new BlockBuilder(77, 4);
  for (const side of [-1, 1]) {
    for (let row = 0; row < WELL.depth / COURSE - 0.5; row++) {
      // Every second stone reaches a little farther into the rock.
      const width = LINING.width + (row % 2 === 0 ? 0.05 : 0);
      stones.box(side * (RADIUS + width / 2), -(row + 1) * COURSE + 0.004, LINING.out - LINING.depth / 2, width, COURSE - 0.008, LINING.depth, {
        color: row % 3 === 1 ? PALETTE.paving : PALETTE.stone, vary: 0.2, foot: 0.08, bevel: 0.014,
      });
    }
  }
  stones.box(0, -WELL.depth - 0.11, LINING.out - LINING.depth / 2, WELL.width + 2 * LINING.width, 0.108, LINING.depth, { color: PALETTE.pavingDark, foot: 0.1, bevel: 0.014 });
  return stones.build();
}

/** The ring of worn stones around the mouth. Their tops lie level with the mouth, so they never shade it. */
export function buildRing(): BufferGeometry {
  const count = 7;
  const stones = Array.from({ length: count }, (_, i) => {
    const gap = 0.022;
    const [from, to] = [(Math.PI * i) / count + gap, (Math.PI * (i + 1)) / count - gap];
    const bevel = 0.012;
    const outer = WELL_RING + 0.03 * Math.sin(i * 2.3);
    const shape = new Shape();
    shape.absarc(0, 0, outer - bevel, from, to, false);
    // A hair outside the wall, so that the two never fight for the same pixels.
    shape.absarc(0, 0, RADIUS + bevel + 0.004, to, from, true);
    const stone = new ExtrudeGeometry(shape, { depth: 0.09, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 5 });
    // Drawn flat, then laid down behind the cut with its top at y = 0.
    stone.translate(0, 0, -0.09 - bevel);
    stone.rotateX(-Math.PI / 2);
    return stone;
  });
  const ring = mergeGeometries(stones);
  stones.forEach((stone) => stone.dispose());
  return ring;
}

/** What people left beside the well: a clay jar, a bucket and a coil of rope, all on the side away from the sun's way in. */
export function buildThings(): BufferGeometry {
  const things = new BlockBuilder(9, 4);
  const clay = { color: PALETTE.terracotta, foot: 0.3, vary: 0.05 };
  // Jar: foot, belly, shoulder, neck, lip.
  const jar = [[0.045, 0.03, 0.075], [0.075, 0.09, 0.115], [0.115, 0.07, 0.085], [0.085, 0.05, 0.045], [0.045, 0.045, 0.042], [0.042, 0.018, 0.062]] as const;
  let y = -0.02;
  for (const [low, height, high] of jar) {
    things.drum(0.86, y, -0.3, low, height, clay, high, 18);
    y += height;
  }
  const wood = { color: PALETTE.woodDark, foot: 0.25 };
  things.drum(-0.8, -0.015, -0.24, 0.06, 0.12, wood, 0.08, 14);
  things.drum(-0.8, 0.07, -0.24, 0.078, 0.014, { color: PALETTE.iron, vary: 0 }, 0.081, 14);
  things.drum(-0.8, 0.103, -0.24, 0.068, 0.004, { color: PALETTE.soilDark, vary: 0 }, 0.068, 14);
  // Rope, wound in rings.
  for (let i = 0; i < 4; i++) things.drum(-1.02 + 0.006 * (i % 2), -0.012 + i * 0.02, -0.34, 0.085 - 0.006 * i, 0.021, { color: PALETTE.rope, vary: 0.3, foot: 0.45 }, 0.082 - 0.006 * i, 18);
  things.drum(-1.02, 0.062, -0.34, 0.035, 0.009, { color: PALETTE.soilDark, vary: 0 }, 0.035, 14);
  return things.build();
}
