/**
 * Pure Three.js geometry builders for the Newton prisms, hand-turned wooden stands,
 * brass joints/collars, and the aperture board with a real cut-out round hole.
 */
import { ExtrudeGeometry, LatheGeometry, Path, Shape, Vector2, type BufferGeometry } from 'three';

/** One 2D corner of the prism cross-section. */
export interface TriangleVertex {
  x: number;
  y: number;
}

/** Returns the exact triangle count of a BufferGeometry for performance budget checks. */
export function prismTriangleBudget(geometry: BufferGeometry): number {
  if (geometry.index) return geometry.index.count / 3;
  const pos = geometry.getAttribute('position');
  return pos ? pos.count / 3 : 0;
}

/**
 * Returns the 3 corners [apex, bottomLeft, bottomRight] of an equilateral triangle
 * centred at the origin (0, 0) with its apex pointing straight up (+y).
 */
export function buildPrismTriangle(side: number): [TriangleVertex, TriangleVertex, TriangleVertex] {
  const height = (side * Math.sqrt(3)) / 2;
  return [
    { x: 0, y: (2 * height) / 3 },
    { x: -side / 2, y: -height / 3 },
    { x: side / 2, y: -height / 3 },
  ];
}

/**
 * Builds an equilateral glass prism centred at (0,0,0), extruded along z from -length/2 to +length/2,
 * with crisp bevelled edges so warm light and specular highlights catch every arris.
 */
export function createBeveledPrismGeometry(side: number, length: number, bevel = 0.024): ExtrudeGeometry {
  const [apex, left, right] = buildPrismTriangle(side);
  const inset = bevel * 1.15;
  const scale = Math.max(0.5, (side - inset * 2) / side);

  const shape = new Shape();
  shape.moveTo(apex.x * scale, apex.y * scale);
  shape.lineTo(left.x * scale, left.y * scale);
  shape.lineTo(right.x * scale, right.y * scale);
  shape.closePath();

  const depth = Math.max(0.1, length - bevel * 2);
  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 1,
  });

  geometry.translate(0, 0, -depth / 2);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds the hollow triangular brass bezel frame that grips each end face of the glass prism.
 * The open interior leaves the glass body clear while the bevelled brass rim visibly turns
 * with the prism like a hand-made optical instrument.
 */
export function createPrismEndCapGeometry(side: number, thickness = 0.052): ExtrudeGeometry {
  const outer = buildPrismTriangle(side * 1.035);
  const inner = buildPrismTriangle(side * 0.86);

  const shape = new Shape();
  shape.moveTo(outer[0].x, outer[0].y);
  shape.lineTo(outer[1].x, outer[1].y);
  shape.lineTo(outer[2].x, outer[2].y);
  shape.closePath();

  // Reverse winding for the inner cutout hole.
  const hole = new Path();
  hole.moveTo(inner[0].x, inner[0].y);
  hole.lineTo(inner[2].x, inner[2].y);
  hole.lineTo(inner[1].x, inner[1].y);
  hole.closePath();
  shape.holes.push(hole);

  const geometry = new ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 1,
  });
  geometry.translate(0, 0, -thickness / 2);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds a small bevelled brass corner claw that wraps tightly around one sharp vertex tip
 * of the glass prism without encroaching on the clear front triangle or the flat light faces.
 */
export function createCornerClawGeometry(radius = 0.056, depth = 0.085): ExtrudeGeometry {
  const shape = new Shape();
  // Local +Y points radially outward from the prism centre toward the vertex tip.
  shape.moveTo(0, radius * 0.62);
  shape.lineTo(radius * 0.92, -radius * 0.85);
  shape.lineTo(radius * 0.42, -radius * 0.95);
  shape.lineTo(0, -radius * 0.22);
  shape.lineTo(-radius * 0.42, -radius * 0.95);
  shape.lineTo(-radius * 0.92, -radius * 0.85);
  shape.closePath();

  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 1,
  });
  geometry.translate(0, 0, -depth / 2);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds a hand-turned circular walnut base resting cleanly on y = 0.
 * Features a plinth step, ogee curve, torus bead, and flat collar seat for the column.
 */
export function createWoodBaseGeometry(radius = 0.56, height = 0.22): LatheGeometry {
  const h = height;
  const r = radius;
  const profile: Vector2[] = [
    new Vector2(0.0, 0.0),
    new Vector2(r * 0.96, 0.0),
    new Vector2(r, h * 0.08),
    new Vector2(r, h * 0.26),
    new Vector2(r * 0.94, h * 0.34),
    new Vector2(r * 0.84, h * 0.42),
    new Vector2(r * 0.72, h * 0.54),
    new Vector2(r * 0.68, h * 0.64),
    new Vector2(r * 0.58, h * 0.74),
    new Vector2(r * 0.46, h * 0.82),
    new Vector2(r * 0.38, h * 0.92),
    new Vector2(r * 0.31, h),
    new Vector2(0.0, h),
  ];

  const geometry = new LatheGeometry(profile, 36);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds a hand-turned wooden outer column of unit height (0..height),
 * with subtle decorative beads at top and bottom.
 */
export function createTurnedColumnGeometry(height: number, radius = 0.125): LatheGeometry {
  const h = Math.max(0.15, height);
  const r = radius;
  const profile: Vector2[] = [
    new Vector2(r * 1.24, 0.0),
    new Vector2(r * 1.32, h * 0.05),
    new Vector2(r * 1.18, h * 0.12),
    new Vector2(r * 0.98, h * 0.18),
    new Vector2(r * 0.9, h * 0.34),
    new Vector2(r * 1.02, h * 0.48),
    new Vector2(r * 1.08, h * 0.52),
    new Vector2(r * 1.02, h * 0.56),
    new Vector2(r * 0.88, h * 0.72),
    new Vector2(r * 0.96, h * 0.88),
    new Vector2(r * 1.18, h * 0.94),
    new Vector2(r * 1.12, h),
    new Vector2(r * 0.62, h),
  ];

  const geometry = new LatheGeometry(profile, 28);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds a stepped brass locking collar with chamfered rim that sits atop the wooden column
 * and clamps the inner telescopic brass rod.
 */
export function createBrassCollarGeometry(outerRadius = 0.155, innerRadius = 0.058, height = 0.13): LatheGeometry {
  const h = height;
  const rOut = outerRadius;
  const rIn = innerRadius;
  const profile: Vector2[] = [
    new Vector2(rIn, 0.0),
    new Vector2(rOut * 0.92, 0.0),
    new Vector2(rOut, h * 0.14),
    new Vector2(rOut, h * 0.42),
    new Vector2(rOut * 0.82, h * 0.52),
    new Vector2(rOut * 0.78, h * 0.82),
    new Vector2(rOut * 0.68, h),
    new Vector2(rIn, h),
  ];

  const geometry = new LatheGeometry(profile, 28);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds the upright wooden aperture board lying in the YZ plane (thin along X),
 * with a real circular hole cut straight through at (0, 0) in local coordinates.
 */
export function createBoardGeometry(width: number, height: number, thickness: number, holeRadius: number): ExtrudeGeometry {
  const hw = width / 2;
  const hh = height / 2;
  const corner = 0.05;

  const shape = new Shape();
  shape.moveTo(-hw + corner, -hh);
  shape.lineTo(hw - corner, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + corner);
  shape.lineTo(hw, hh - corner);
  shape.quadraticCurveTo(hw, hh, hw - corner, hh);
  shape.lineTo(-hw + corner, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - corner);
  shape.lineTo(-hw, -hh + corner);
  shape.quadraticCurveTo(-hw, -hh, -hw + corner, -hh);

  const hole = new Path();
  hole.absarc(0, 0, holeRadius, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const bevel = 0.012;
  const depth = Math.max(0.02, thickness - bevel * 2);
  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 24,
  });

  // Extrude is along +Z; rotate so the board faces along X (light travels along +X through the hole).
  geometry.translate(0, 0, -depth / 2);
  geometry.rotateY(Math.PI / 2);
  geometry.computeVertexNormals();
  return geometry;
}
