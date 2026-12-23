/**
 * Lays out the paving: which stone lies where, its outline, tone and height. Pure geometry, no three.js.
 *
 * The plan is a formal Tuscan inlay: two round landing stones under the ropes, each in a ring of wedges, together framed
 * by oval courses. Around it, plain stones run in circles around the tower and are cut to fit the oval.
 */
import { createRandom } from '../../../../scene/random';
import { LANE_X, TOWER } from '../../layout';
import { PATH_POINTS, itemAt, plazaDistance } from './groundPlan';

/** A point in the plan: x and z. */
export type Point = readonly [number, number];

/**
 * 'landing' = round marble under each rope; 'inlay' = the ring of coloured wedges around it; 'frame' = pale oval courses;
 * 'border' = thin dark band that closes the oval; 'paving' = plain stones; 'curb' = the edge of the plaza;
 * 'step' = stepping stone in the path.
 */
export type StoneKind = 'landing' | 'inlay' | 'frame' | 'border' | 'paving' | 'curb' | 'step';

/** One stone of the paving. */
export interface Stone {
  kind: StoneKind;
  /** Convex outline, counter-clockwise when x points right and z points up. */
  outline: Point[];
  /** Position of the stone in its ring (0, 1, 2...), for alternating colours. */
  index: number;
  /** Random 0..1, for tone and wear. */
  tone: number;
  /** How far the top lies below y = 0. */
  sink: number;
}

/** Half the gap between two stones: fine joints in the inlay, wider ones in the plain paving. */
const JOINT = { inlay: 0.006, paving: 0.013 } as const;
/** Radius of the landing stone, and outer radius and number of the wedges around it (even, so two colours alternate). */
const LANDING_RADIUS = 0.4;
const INLAY = { outer: 0.595, count: 20 } as const;
/** Oval courses around the landing places: from and to are distances from the line between them. */
const OVAL_COURSES: readonly { from: number; to: number; length: number; kind: StoneKind }[] = [
  { from: 0.6, to: 0.9, length: 0.42, kind: 'frame' },
  { from: 0.9, to: 0.99, length: 0.5, kind: 'border' },
  { from: 0.99, to: 1.36, length: 0.52, kind: 'frame' },
  { from: 1.36, to: 1.46, length: 0.56, kind: 'border' },
];
/** Circular courses around the tower. */
const TOWER_COURSES = { first: 1.6, last: 8.2, width: 0.4, length: 0.66 } as const;
/** Edging stones of the plaza: distance of their inner and outer side from its edge, and how many there are. */
const CURB = { inner: -0.19, outer: -0.02, count: 46 } as const;
/** Smallest piece a mason would still lay. */
const SMALLEST_AREA = 0.03;

/** Keeps the part of a convex polygon where nx·x + nz·z <= limit. */
export function clipPolygon(polygon: readonly Point[], nx: number, nz: number, limit: number): Point[] {
  const result: Point[] = [];
  polygon.forEach((a, i) => {
    const b = itemAt(polygon, i + 1);
    const da = nx * a[0] + nz * a[1] - limit;
    const db = nx * b[0] + nz * b[1] - limit;
    if (da <= 0) result.push(a);
    if (da < 0 !== db < 0 && da !== db) {
      const t = da / (da - db);
      if (t > 0 && t < 1) result.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  });
  return result;
}

/** Area of a polygon (positive when counter-clockwise). */
export function polygonArea(polygon: readonly Point[]): number {
  return polygon.reduce((sum, [ax, az], i) => {
    const [bx, bz] = itemAt(polygon, i + 1);
    return sum + (ax * bz - bx * az) / 2;
  }, 0);
}

/** Moves every side of a convex polygon inwards; returns an empty list when nothing is left. */
export function shrinkPolygon(polygon: readonly Point[], by: number): Point[] {
  let result = [...polygon];
  polygon.forEach(([ax, az], i) => {
    const [bx, bz] = itemAt(polygon, i + 1);
    const length = Math.hypot(bx - ax, bz - az);
    if (length < 1e-9) return;
    const nx = (bz - az) / length;
    const nz = -(bx - ax) / length;
    result = clipPolygon(result, nx, nz, nx * ax + nz * az - by);
  });
  return result;
}

/**
 * A stone in a circular course between two radii and two angles. Its inner side is straight and touches the inner
 * circle, its outer side follows the outer circle in `steps` short straight parts, so neighbours never overlap.
 */
function ringStone(
  cx: number, cz: number, inner: number, outer: number, from: number, to: number, steps: number,
): Point[] {
  const outside = Array.from({ length: steps + 1 }, (_, i): Point => {
    const a = from + ((to - from) * i) / steps;
    return [cx + outer * Math.cos(a), cz + outer * Math.sin(a)];
  });
  const corner = inner / Math.cos((to - from) / 2);
  return [
    ...outside,
    [cx + corner * Math.cos(to), cz + corner * Math.sin(to)],
    [cx + corner * Math.cos(from), cz + corner * Math.sin(from)],
  ];
}

/** The round landing stone and its wedges, for one lane. */
function landingPlace(laneX: number, random: () => number): Stone[] {
  const disc = Array.from({ length: 40 }, (_, i): Point => {
    const a = (i / 40) * Math.PI * 2;
    return [laneX + LANDING_RADIUS * Math.cos(a), LANDING_RADIUS * Math.sin(a)];
  });
  const stones: Stone[] = [
    { kind: 'landing', outline: shrinkPolygon(disc, JOINT.inlay), index: 0, tone: random(), sink: 0 },
  ];
  const step = (Math.PI * 2) / INLAY.count;
  for (let i = 0; i < INLAY.count; i++) {
    const outline = ringStone(laneX, 0, LANDING_RADIUS, INLAY.outer, i * step, (i + 1) * step, 2);
    stones.push({ kind: 'inlay', outline: shrinkPolygon(outline, JOINT.inlay), index: i, tone: random(), sink: 0 });
  }
  return stones;
}

/** The two small triangles that fill the gap between the two rings of wedges and the first oval course. */
function gapStones(random: () => number): Stone[] {
  const middle = (LANE_X[0] + LANE_X[1]) / 2;
  const half = (LANE_X[1] - LANE_X[0]) / 2;
  /** Height where a straight line can pass beside the round wedges. */
  const tip = 0.27;
  const top = INLAY.outer;
  return [1, -1].map((side) => {
    const triangle: Point[] = [[middle, side * tip], [middle + half * 0.58, side * top], [middle - half * 0.58, side * top]];
    const outline = polygonArea(triangle) > 0 ? triangle : triangle.reverse();
    return { kind: 'border', outline: shrinkPolygon(outline, 0.022), index: 0, tone: random(), sink: 0 };
  });
}

/** One oval course: straight stones along the two long sides, ring stones around the two ends. */
function ovalCourse(course: (typeof OVAL_COURSES)[number], random: () => number): Stone[] {
  const { from, to, length, kind } = course;
  const [left, right] = LANE_X;
  const outlines: Point[][] = [];
  const straight = Math.max(1, Math.round((right - left) / length));
  const bend = Math.round((Math.PI * (from + to)) / 2 / length);
  for (let i = 0; i < straight; i++) {
    const a = left + ((right - left) * i) / straight;
    const b = left + ((right - left) * (i + 1)) / straight;
    outlines.push([[a, from], [b, from], [b, to], [a, to]], [[a, -to], [b, -to], [b, -from], [a, -from]]);
  }
  for (let i = 0; i < bend; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / bend;
    const b = -Math.PI / 2 + (Math.PI * (i + 1)) / bend;
    outlines.push(ringStone(right, 0, from, to, a, b, 3), ringStone(left, 0, from, to, a + Math.PI, b + Math.PI, 3));
  }
  return outlines.map((outline, index) => ({
    kind, outline: shrinkPolygon(outline, JOINT.inlay), index, tone: random(), sink: random() * 0.003,
  }));
}

/** Cuts a stone along the oval, so that nothing of it lies inside. */
function cutAtOval(outline: readonly Point[], radius: number): Point[] {
  const x = outline.reduce((sum, p) => sum + p[0], 0) / outline.length;
  const z = outline.reduce((sum, p) => sum + p[1], 0) / outline.length;
  const nearestX = Math.min(LANE_X[1], Math.max(LANE_X[0], x));
  const distance = Math.hypot(x - nearestX, z);
  if (distance < 1e-6) return [];
  const nx = (x - nearestX) / distance;
  const nz = z / distance;
  return clipPolygon(outline, -nx, -nz, -(nx * nearestX + radius));
}

/** Cuts a stone along the inside of the curb. */
function cutAtCurb(outline: readonly Point[]): Point[] {
  const x = outline.reduce((sum, p) => sum + p[0], 0) / outline.length;
  const z = outline.reduce((sum, p) => sum + p[1], 0) / outline.length;
  const here = plazaDistance(x, z);
  // Direction in which the edge is nearest, from small differences.
  const dx = plazaDistance(x + 1e-3, z) - here;
  const dz = plazaDistance(x, z + 1e-3) - here;
  const length = Math.hypot(dx, dz) || 1;
  return clipPolygon(outline, dx / length, dz / length, (x * dx + z * dz) / length + CURB.inner - 0.012 - here);
}

/** Point where a ray from the middle of the plaza reaches a given distance from its edge. */
function plazaEdgePoint(angle: number, distance: number): Point {
  const x = (TOWER.x + LANE_X[1]) / 2;
  let near = 0;
  let far = 12;
  for (let i = 0; i < 30; i++) {
    const r = (near + far) / 2;
    if (plazaDistance(x + r * Math.cos(angle), r * Math.sin(angle)) < distance) near = r;
    else far = r;
  }
  return [x + near * Math.cos(angle), near * Math.sin(angle)];
}

/** The edging stones, one after the other around the plaza. */
function curbStones(random: () => number): Stone[] {
  return Array.from({ length: CURB.count }, (_, i) => {
    const a = (i / CURB.count) * Math.PI * 2;
    const b = ((i + 1) / CURB.count) * Math.PI * 2;
    const outline = [
      plazaEdgePoint(a, CURB.outer), plazaEdgePoint((a + b) / 2, CURB.outer), plazaEdgePoint(b, CURB.outer),
      plazaEdgePoint(b, CURB.inner), plazaEdgePoint(a, CURB.inner),
    ];
    return { kind: 'curb', outline: shrinkPolygon(outline, JOINT.paving), index: i, tone: random(), sink: random() * 0.006 };
  });
}

/** Plain stones in circles around the tower, joints staggered from course to course. */
function towerCourses(random: () => number): Stone[] {
  const oval = itemAt(OVAL_COURSES, -1).to;
  const stones: Stone[] = [];
  for (let inner: number = TOWER_COURSES.first, course = 0; inner < TOWER_COURSES.last; course++) {
    const outer = inner + TOWER_COURSES.width * (0.9 + 0.22 * random());
    const count = Math.round((Math.PI * (inner + outer)) / TOWER_COURSES.length);
    const turn = (course % 2) / 2 + random() * 0.2;
    // Joints are not perfectly even: every stone was cut by hand.
    const joints = Array.from({ length: count }, (_, i) => ((i + turn + (random() - 0.5) * 0.34) / count) * Math.PI * 2);
    joints.forEach((from, i) => {
      const to = i + 1 < count ? itemAt(joints, i + 1) : itemAt(joints, 0) + Math.PI * 2;
      const whole = ringStone(TOWER.x, TOWER.z, inner, outer, from, to, 2);
      const outline = shrinkPolygon(cutAtCurb(cutAtOval(whole, oval)), JOINT.paving);
      const tone = random();
      const settle = random() * random() * 0.016;
      if (outline.length < 3 || polygonArea(outline) < SMALLEST_AREA) return;
      const cx = outline.reduce((sum, p) => sum + p[0], 0) / outline.length;
      const cz = outline.reduce((sum, p) => sum + p[1], 0) / outline.length;
      if (plazaDistance(cx, cz) > CURB.inner) return;
      stones.push({ kind: 'paving', outline, index: course, tone, sink: settle });
    });
    inner = outer;
  }
  return stones;
}

/** Irregular flat stones along the path, a comfortable step apart. */
function steppingStones(random: () => number): Stone[] {
  const stones: Stone[] = [];
  let carry = 0.55;
  for (let i = 1; i < PATH_POINTS.length; i++) {
    const [ax, az] = itemAt(PATH_POINTS, i - 1);
    const [bx, bz] = itemAt(PATH_POINTS, i);
    const length = Math.hypot(bx - ax, bz - az);
    for (; carry < length; carry += 0.74 + random() * 0.12) {
      const x = ax + ((bx - ax) * carry) / length;
      const z = az + ((bz - az) * carry) / length;
      if (Math.hypot(x, z) > 10 || plazaDistance(x, z) < 0.35) continue;
      const side = stones.length % 2 ? 0.17 : -0.17;
      const cx = x + (side * (bz - az)) / length;
      const cz = z - (side * (bx - ax)) / length;
      const corners = 6 + Math.floor(random() * 2);
      const turn = random() * 6.28;
      const outline = Array.from({ length: corners }, (_, k): Point => {
        const a = turn + ((k + (random() - 0.5) * 0.45) / corners) * Math.PI * 2;
        const r = 0.27 + random() * 0.07;
        return [cx + r * 1.12 * Math.cos(a), cz + r * 0.92 * Math.sin(a)];
      });
      stones.push({ kind: 'step', outline, index: stones.length, tone: random(), sink: -0.018 });
    }
    carry -= length;
  }
  return stones;
}

/** All stones of the plaza and the path. The same seed number always gives the same paving. */
export function layPaving(seedNumber = 1590): Stone[] {
  const random = createRandom(seedNumber);
  return [
    ...LANE_X.flatMap((lane) => landingPlace(lane, random)),
    ...gapStones(random),
    ...OVAL_COURSES.flatMap((course) => ovalCourse(course, random)),
    ...towerCourses(random),
    ...curbStones(random),
    ...steppingStones(random),
  ];
}
