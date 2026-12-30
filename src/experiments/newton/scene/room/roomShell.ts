/**
 * Pure Three.js geometry builders for Newton's 1666 room shell:
 * the left wall pierced with a real window opening, the closed wooden shutter with a real circular hole,
 * and the chamfered diorama plinth resting solidly on the wooden table.
 */
import { BoxGeometry, ExtrudeGeometry, Path, Shape, type BufferAttribute, type BufferGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HOLE, ROOM, TABLE_Y } from '../../layout';
import { ROOM_SHELL } from './roomConstants';

/** Normalises planar UVs of an ExtrudeGeometry onto a consistent world-unit tile scale. */
function scaleExtrudeUvs(geometry: BufferGeometry, scaleU: number, scaleV: number): void {
  const uv = geometry.getAttribute('uv');
  if (!uv) return;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / scaleU, uv.getY(i) / scaleV);
  }
  uv.needsUpdate = true;
}

/**
 * Builds the pierced left wall slab in local (u = z, v = y), extruded along +x from x = 0 to ROOM.wall.
 * Caller places it at `position={[ROOM.xMin - ROOM.wall, 0, 0]}` and rotates around y so local +x maps to world +x.
 */
export function buildPiercedLeftWall(): ExtrudeGeometry {
  const shape = new Shape();
  // In local XY before rotating -90 deg around Y: shape X = -z, shape Y = y.
  const xStart = -ROOM_SHELL.leftCutZ;
  const xEnd = -(ROOM.zBack - ROOM.wall);
  shape.moveTo(xStart, ROOM.yFloor);
  shape.lineTo(xEnd, ROOM.yFloor);
  shape.lineTo(xEnd, ROOM.yTop);
  shape.lineTo(xStart, ROOM.yTop);
  shape.closePath();

  // Rectangular window opening matching ROOM_SHELL.win*.
  const opening = new Path();
  const wx0 = -ROOM_SHELL.winZMax;
  const wx1 = -ROOM_SHELL.winZMin;
  opening.moveTo(wx0, ROOM_SHELL.winYMin);
  opening.lineTo(wx1, ROOM_SHELL.winYMin);
  opening.lineTo(wx1, ROOM_SHELL.winYMax);
  opening.lineTo(wx0, ROOM_SHELL.winYMax);
  opening.closePath();
  shape.holes.push(opening);

  const geo = new ExtrudeGeometry(shape, {
    depth: ROOM.wall,
    bevelEnabled: false,
    curveSegments: 1,
  });
  // Rotate so extrusion axis (+Z) becomes world +X, and shape X becomes world -Z.
  geo.rotateY(Math.PI / 2);
  scaleExtrudeUvs(geo, 4.5, 4.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the closed wooden shutter with a real circular hole at `(HOLE.x, HOLE.y, z = 0)`.
 * Returned in the same world orientation as the left wall (thickness along +X).
 */
export function buildShutterWithHole(thickness = 0.08): ExtrudeGeometry {
  const shape = new Shape();
  const wx0 = -ROOM_SHELL.winZMax - 0.01;
  const wx1 = -ROOM_SHELL.winZMin + 0.01;
  const wy0 = ROOM_SHELL.winYMin - 0.01;
  const wy1 = ROOM_SHELL.winYMax + 0.01;
  shape.moveTo(wx0, wy0);
  shape.lineTo(wx1, wy0);
  shape.lineTo(wx1, wy1);
  shape.lineTo(wx0, wy1);
  shape.closePath();

  // Circular sunbeam hole centred at z = 0 (shape X = 0), y = HOLE.y.
  const hole = new Path();
  hole.absarc(0, HOLE.y, HOLE.radius, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 32,
  });
  geo.rotateY(Math.PI / 2);
  scaleExtrudeUvs(geo, 1.8, 2.8);
  geo.computeVertexNormals();
  return geo;
}

/** Stacked rounded walnut mouldings matching the crafted diorama bases of the other lessons. */
const PLINTH_MOULDINGS = [
  { height: 0.09, out: 0.36, round: 0.042 },
  { height: 0.21, out: 0.24, round: 0.026 },
  { height: 0.075, out: 0.30, round: 0.036 },
  { height: 0.045, out: 0.18, round: 0.022 },
] as const;

/** Builds a stepped, rounded walnut plinth resting solidly from TABLE_Y up under the oak floor. */
export function buildDioramaPlinth(): BufferGeometry {
  const xMin = ROOM.xMin - ROOM.wall;
  const xMax = ROOM.xMax + ROOM.wall;
  const zMin = ROOM.zBack - ROOM.wall;
  const zMax = ROOM.zFront;
  const cx = (xMin + xMax) / 2;
  const cz = (zMin + zMax) / 2;

  let y = TABLE_Y;
  const parts = PLINTH_MOULDINGS.map(({ height, out, round }, row) => {
    const geo = new RoundedBoxGeometry(xMax - xMin + 2 * out, height, zMax - zMin + 2 * out, 3, round);
    geo.translate(cx, y + height / 2, cz);
    const position = geo.getAttribute('position');
    const normal = geo.getAttribute('normal');
    const uv = geo.getAttribute('uv') as BufferAttribute;
    for (let i = 0; i < position.count; i++) {
      const alongZ = Math.abs(normal.getX(i)) > 0.7;
      const [along, across] = alongZ
        ? [position.getZ(i), position.getY(i)]
        : [position.getX(i), position.getY(i) - position.getZ(i)];
      uv.setXY(i, along / 14 + row * 0.29, across / 6 + row * 0.17);
    }
    y += height;
    return geo;
  });

  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged;
}

/** Builds the oak plank floor slab with gently rounded front and side edges, top flush at ROOM.yFloor. */
export function buildRoundedFloor(): BufferGeometry {
  const w = ROOM.xMax - ROOM.xMin + 0.18;
  const d = ROOM.zFront - ROOM.zBack + 0.12;
  const h = 0.09;
  const geo = new RoundedBoxGeometry(w, h, d, 3, 0.026);
  const uv = geo.getAttribute('uv') as BufferAttribute;
  const norm = geo.getAttribute('normal');
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    if (nx > 0.5) uv.setXY(i, (uv.getX(i) * d) / 4.2, (uv.getY(i) * h) / 4.2);
    else if (ny > 0.5) uv.setXY(i, (uv.getX(i) * w) / 4.2, (uv.getY(i) * d) / 4.2);
    else uv.setXY(i, (uv.getX(i) * w) / 4.2, (uv.getY(i) * h) / 4.2);
  }
  uv.needsUpdate = true;
  return geo;
}

/** Builds a thin exterior limestone facing panel pierced identically to the left wall for warm golden ashlar outside. */
export function buildExteriorStoneCladding(): ExtrudeGeometry {
  const shape = new Shape();
  const xStart = -ROOM_SHELL.leftCutZ;
  const xEnd = -(ROOM.zBack - ROOM.wall);
  shape.moveTo(xStart, ROOM.yFloor);
  shape.lineTo(xEnd, ROOM.yFloor);
  shape.lineTo(xEnd, ROOM.yTop);
  shape.lineTo(xStart, ROOM.yTop);
  shape.closePath();

  const opening = new Path();
  opening.moveTo(-ROOM_SHELL.winZMax, ROOM_SHELL.winYMin);
  opening.lineTo(-ROOM_SHELL.winZMin, ROOM_SHELL.winYMin);
  opening.lineTo(-ROOM_SHELL.winZMin, ROOM_SHELL.winYMax);
  opening.lineTo(-ROOM_SHELL.winZMax, ROOM_SHELL.winYMax);
  opening.closePath();
  shape.holes.push(opening);

  const geo = new ExtrudeGeometry(shape, {
    depth: 0.035,
    bevelEnabled: false,
    curveSegments: 1,
  });
  geo.rotateY(Math.PI / 2);
  scaleExtrudeUvs(geo, 4.2, 4.2);
  geo.computeVertexNormals();
  return geo;
}

/** Creates a plain BoxGeometry with world-unit UVs scaled cleanly to avoid stretching on beams and planks. */
export function buildSizedBox(w: number, h: number, d: number, tile = 2.5): BoxGeometry {
  const geo = new BoxGeometry(w, h, d);
  const uv = geo.getAttribute('uv');
  const norm = geo.getAttribute('normal');
  if (uv && norm) {
    for (let i = 0; i < uv.count; i++) {
      const nx = Math.abs(norm.getX(i));
      const ny = Math.abs(norm.getY(i));
      if (nx > 0.5) uv.setXY(i, (uv.getX(i) * d) / tile, (uv.getY(i) * h) / tile);
      else if (ny > 0.5) uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * d) / tile);
      else uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * h) / tile);
    }
    uv.needsUpdate = true;
  }
  return geo;
}
