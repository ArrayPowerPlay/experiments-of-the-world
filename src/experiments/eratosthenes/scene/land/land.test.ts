/** Budgets and truth of the land: triangles, the empty lane of the shadows, heights, true places, and motion without jumps. */
import { InstancedBufferGeometry, InstancedMesh, Mesh, Vector3, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { DISTANCE_RANGE, FLOOR, SHADOW_LANE_Z, SLAB, SUN_RANGE, SYENE, THIRD_BLOCK, WELL, distanceAt, placeOnEarth, shadowTip } from '../../layout';
import { plantSpots } from './banks';
import { STAND } from '../sun/sunShape';
import { buildCaravan, CARAVAN_HALF, caravanX } from './caravan';
import { buildAlexandria, buildSyene, buildThird, TOWN } from './cityShapes';
import { buildEarth, ROAD, SLAB_PIECE, THIRD_PIECE } from './earthShape';
import { buildFloor } from './floorShape';
import { kiteAt } from './kites';
import { buildRoadStones, ROAD_STONE } from './Land';
import { createLife } from './Life';
import { breakLines } from './lettering';
import { gapStadia } from './signTexts';
import { boatAt } from './nile';
import { buildFir, buildPalm } from './plants';
import { buildContactShade, buildPlinth } from './plinth';
import { buildLining, buildRing, buildShaft, buildThings } from './wellShape';

/** Triangles of a geometry. */
const count = (geometry: BufferGeometry): number => (geometry.index ?? geometry.getAttribute('position')).count / 3;
/** Box around a geometry. */
function box(geometry: BufferGeometry) {
  geometry.computeBoundingBox();
  if (!geometry.boundingBox) throw new Error('empty');
  return geometry.boundingBox;
}
const towns = { alexandria: buildAlexandria(), syene: buildSyene(), third: buildThird() };
const floor = buildFloor(FLOOR);
const plan = { xMin: -9, xMax: 7, zMin: -3, zMax: 2 };

describe('budget', () => {
  it('keeps the land below 90,000 triangles', () => {
    const earth = [SLAB_PIECE, THIRD_PIECE].flatMap((piece) => Object.values(buildEarth(piece)) as BufferGeometry[]);
    const well = [buildShaft(), buildLining(), buildRing(), buildThings()];
    const others = [buildRoadStones(), buildCaravan(), buildPlinth(plan), buildPlinth(plan), buildContactShade(plan), floor, floor, floor];
    const trees = 10 * count(buildPalm()) + 5 * count(buildFir());
    const total = [...earth, ...well, ...others, ...Object.values(towns)].reduce((sum, g) => sum + count(g), 0) + trees;
    const parts = { earth, well, others, towns: Object.values(towns) };
    const list = Object.entries(parts).map(([name, all]) => `${name} ${all.map(count).join('+')}`).join(', ');
    expect(total, `${list}, trees ${trees}`).toBeLessThan(90_000);
  });

  it('keeps everything alive below 60,000 triangles and 10 draw calls', () => {
    const { parts } = createLife();
    let [triangles, draws] = [0, 0];
    for (const part of parts) {
      part.object.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        const geometry = object.geometry as BufferGeometry;
        const copies = object instanceof InstancedMesh ? object.count : geometry instanceof InstancedBufferGeometry ? geometry.instanceCount : 1;
        triangles += count(geometry) * copies;
        draws++;
      });
      part.dispose();
    }
    expect(triangles).toBeLessThan(60_000);
    expect(draws).toBeLessThanOrEqual(10);
  });
});

describe('the lane of the shadows', () => {
  it('holds nothing but the stone floors, whose tops lie exactly at the foot of the stick', () => {
    for (const town of Object.values(towns)) {
      expect(box(town).max.z).toBeLessThan(SHADOW_LANE_Z.min - 0.4);
      expect(box(town).max.y).toBeLessThan(TOWN.highest);
      expect(box(town).min.z).toBeGreaterThan(-2.35);
    }
    expect(box(floor).max.y).toBeCloseTo(0, 9);
    expect(box(floor).min.x).toBeGreaterThanOrEqual(-FLOOR.north);
    expect(box(floor).max.x).toBeLessThanOrEqual(FLOOR.south);
    const third = buildFloor({ ...FLOOR, north: THIRD_BLOCK.north });
    expect(box(third).max.y).toBeCloseTo(0, 9);
    const { papyrus, grass, dry, palms } = plantSpots();
    for (const { z } of [...papyrus, ...grass, ...dry, ...palms]) expect(z < -1.9 || z > FLOOR.halfDepth).toBe(true);
    for (const { z } of [...papyrus, ...grass, ...palms]) expect(z).toBeGreaterThan(SLAB.zMin);
  });

  it('leaves room for Alexandria at its nearest: the towns never touch', () => {
    const gap = (DISTANCE_RANGE.min / 250_000) * 360;
    expect(gap).toBeCloseTo(4.32, 9);
    // 4.2 units between the feet of the sticks.
    expect(box(towns.alexandria).max.x - box(towns.syene).min.x).toBeLessThan(4.19);
  });
});

describe('nothing hides the lesson', () => {
  it('keeps the caravan on the road, out of the lane and between all shadows at every distance', () => {
    const caravan = box(buildCaravan());
    expect(Math.max(caravan.max.x, -caravan.min.x)).toBeLessThan(CARAVAN_HALF);
    expect(ROAD.z + caravan.min.z).toBeGreaterThan(FLOOR.halfDepth);
    expect(caravan.max.y).toBeLessThan(0.5);
    for (let distance: number = DISTANCE_RANGE.min; distance <= DISTANCE_RANGE.max; distance += 100) {
      const alexandria = placeOnEarth(distance);
      const x = caravanX(distance);
      // Longest shadow of Alexandria to the south, and of Syene to the north.
      const south = shadowTip(alexandria, (distance / 250_000) * 360 - SUN_RANGE.max)[0];
      const north = shadowTip({ ...SYENE, tiltRad: 0 }, -SUN_RANGE.min)[0];
      expect(x - CARAVAN_HALF).toBeGreaterThan(Math.max(alexandria.x, south));
      expect(x + CARAVAN_HALF).toBeLessThan(north);
    }
  });

  it('keeps the road stones below the foot of the sticks in the start view', () => {
    // On the screen a point sinks by z * sin(pitch) and rises by y * cos(pitch); the shadow band is 0.2 deep on each side.
    const pitch = 0.16;
    expect(ROAD_STONE.height * Math.cos(pitch) - ROAD_STONE.z * Math.sin(pitch)).toBeLessThan(-0.2 * Math.sin(pitch) - 0.05);
  });

  it('leaves the foot of the stand of the sun free', () => {
    const p = towns.syene.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const away = Math.hypot(p.getX(i) + SYENE.x - STAND.x, p.getZ(i) - STAND.z);
      expect(away).toBeGreaterThan(0.31);
    }
  });
});

describe('true places', () => {
  it('puts a road stone every 1,000 stadia', () => {
    const position = buildRoadStones().getAttribute('position');
    const each = position.count / 9;
    for (let stone = 0; stone < 9; stone++) {
      const middle = new Vector3();
      const p = new Vector3();
      for (let i = 0; i < each; i++) middle.add(p.fromBufferAttribute(position, stone * each + i));
      middle.divideScalar(each);
      expect(distanceAt(middle.x, middle.y) / 1000).toBeCloseTo(stone + 1, 1);
    }
  });

  it('never lets the ring of the well rise above its mouth or narrow it', () => {
    const ring = buildRing();
    expect(box(ring).max.y).toBeLessThanOrEqual(1e-6);
    const p = ring.getAttribute('position');
    for (let i = 0; i < p.count; i++) expect(Math.hypot(p.getX(i), p.getZ(i))).toBeGreaterThan(WELL.width / 2);
  });
});

describe('motion', () => {
  it('moves boat and kites without jumps, over the seam of the boat as well', () => {
    const [a, b] = [{ x: 0, heading: 0, sail: 0 }, { x: 0, heading: 0, sail: 0 }];
    const [k, l] = [new Vector3(), new Vector3()];
    for (let t = 0; t < 300; t += 0.05) {
      boatAt(t, a);
      boatAt(t + 0.05, b);
      expect(Math.abs(b.x - a.x)).toBeLessThan(0.012);
      expect(Math.abs(b.sail - a.sail)).toBeLessThan(0.02);
      // Directions are compared as directions: a full turn is the same as none.
      expect(Math.cos(b.heading - a.heading)).toBeGreaterThan(0.998);
      expect(kiteAt(0, t, k).distanceTo(kiteAt(0, t + 0.05, l))).toBeLessThan(0.06);
    }
    // Sail up on the way south, with the bow to the south.
    boatAt(32, a);
    expect(a.sail).toBe(1);
    expect(Math.cos(a.heading)).toBeCloseTo(1, 9);
    boatAt(100, a);
    expect(a.sail).toBe(0);
    expect(Math.cos(a.heading)).toBeCloseTo(-1, 9);
  });
});

describe('breakLines', () => {
  it('breaks words so that the letters get largest, and keeps every word', () => {
    const measure = (text: string): number => text.length * 0.5;
    const wide = breakLines('20,000 stadia left out', measure, 40, 1);
    expect(wide.lines).toHaveLength(1);
    const square = breakLines('20,000 stadia left out', measure, 6, 4);
    expect(square.lines.length).toBeGreaterThan(1);
    expect(square.lines.join(' ')).toBe('20,000 stadia left out');
    for (const line of square.lines) expect(measure(line) * square.size).toBeLessThanOrEqual(6 + 1e-9);
  });
});

it('counts what the sign in the gap leaves out from where Alexandria stands now, in full steps', () => {
  expect(gapStadia(5000)).toBe(20_000);
  expect(gapStadia(3000)).toBe(22_000);
  expect(gapStadia(7000)).toBe(18_000);
  // While the city slides the sign changes only from step to step.
  expect(gapStadia(3449.6)).toBe(21_600);
});
