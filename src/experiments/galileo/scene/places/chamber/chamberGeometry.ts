/**
 * Procedural merged geometries for the tall vacuum chamber and its small brass air pump.
 * Keeps draw calls low (under 12 meshes total) while bevelled brass edges catch the warm Tuscan light.
 */
import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  CylinderGeometry,
  Euler,
  Matrix4,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  BRACE_COLLAR_Y,
  CASE_BOUNDS,
  HOSE_ANCHORS,
  PUMP_LAYOUT,
  TRANSOM_Y,
  caseCenter,
  caseSize,
  gaugeNeedleAngleRad,
  type ChamberBudget,
} from './chamberPlan';

type Vec3 = readonly [number, number, number];

/** Converts a geometry to non-indexed, applies position and rotation, and returns it ready to merge. */
function placed(geometry: BufferGeometry, at: Vec3, turn: Vec3 = [0, 0, 0]): BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  if (!flat.getAttribute('uv')) {
    flat.dispose();
    throw new Error('chamberGeometry: geometry missing UV attribute');
  }
  flat.applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(...turn)).setPosition(...at));
  return flat;
}

/** Merges geometries and disposes the temporary source buffers. */
function merged(parts: BufferGeometry[]): BufferGeometry {
  const result = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  if (!result) throw new Error('chamberGeometry: failed to merge geometries');
  return result;
}

/** Rounded box helper for chamfered brass rails and plinth mouldings. */
function rbox(size: Vec3, at: Vec3, radius = 0.018, segments = 2, turn: Vec3 = [0, 0, 0]): BufferGeometry {
  const minDim = Math.min(...size);
  const r = Math.min(radius, minDim * 0.4);
  return placed(new RoundedBoxGeometry(size[0], size[1], size[2], segments, r), at, turn);
}

/** Cylinder helper placed at `at` with optional Euler rotation. */
function cyl(
  rTop: number,
  rBot: number,
  height: number,
  segments: number,
  at: Vec3,
  turn: Vec3 = [0, 0, 0],
): BufferGeometry {
  return placed(new CylinderGeometry(rTop, rBot, height, segments), at, turn);
}

/** Builds a horizontal rectangular perimeter ring made of four bars. */
function rectFrame(
  parts: BufferGeometry[],
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  y: number,
  barThick: number,
  barHeight: number,
  radius = 0.016,
): void {
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const w = maxX - minX + barThick;
  const d = maxZ - minZ - barThick;
  parts.push(
    rbox([w, barHeight, barThick], [cx, y, minZ], radius),
    rbox([w, barHeight, barThick], [cx, y, maxZ], radius),
    rbox([barThick, barHeight, Math.max(0.02, d)], [minX, y, cz], radius),
    rbox([barThick, barHeight, Math.max(0.02, d)], [maxX, y, cz], radius),
  );
}

/** Complete set of merged geometries for the vacuum chamber and pump. */
export interface ChamberGeometries {
  readonly brass: BufferGeometry;
  readonly darkMetal: BufferGeometry;
  readonly walnut: BufferGeometry;
  readonly hose: BufferGeometry;
  readonly glass: BufferGeometry;
  readonly gaugeDial: BufferGeometry;
  readonly gaugeNeedle: BufferGeometry;
  readonly gaugeLens: BufferGeometry;
  dispose(): void;
}

/** Builds all geometries for the chamber and pump according to the active detail budget. */
export function buildChamberGeometries(budget: ChamberBudget): ChamberGeometries {
  const { minX, maxX, minZ, maxZ, maxY } = CASE_BOUNDS;
  const [cx, cy, cz] = caseCenter();
  const [w, h, d] = caseSize();
  const seg = budget.radialSegments;

  const brassParts: BufferGeometry[] = [];
  const darkParts: BufferGeometry[] = [];
  const walnutParts: BufferGeometry[] = [];

  // 1. Heavy stepped brass base plinth resting cleanly at y = 0.
  rectFrame(brassParts, minX - 0.04, maxX + 0.04, minZ - 0.04, maxZ + 0.04, 0.05, 0.16, 0.1, 0.02);
  rectFrame(brassParts, minX - 0.015, maxX + 0.015, minZ - 0.015, maxZ + 0.015, 0.145, 0.11, 0.1, 0.015);
  // Thin dark rubber gasket sealing the bottom glass edge.
  rectFrame(darkParts, minX, maxX, minZ, maxZ, 0.215, 0.052, 0.04, 0.005);

  // Corner anchor bolts on the plinth.
  const corners: readonly (readonly [number, number])[] = [
    [minX, minZ],
    [maxX, minZ],
    [minX, maxZ],
    [maxX, maxZ],
  ];
  for (const [x, z] of corners) {
    // Tall slender chamfered corner post.
    brassParts.push(rbox([0.115, h - 0.06, 0.115], [x, cy, z], 0.024, 2));
    // Slim inner dark gasket backing on each corner.
    const ox = x === minX ? 0.042 : -0.042;
    const oz = z === minZ ? 0.042 : -0.042;
    darkParts.push(placed(new BoxGeometry(0.032, h - 0.36, 0.032), [x + ox * 0.5, cy, z + oz * 0.5]));
    // Base corner gusset block & refined top corner finial.
    brassParts.push(rbox([0.2, 0.22, 0.2], [x, 0.11, z], 0.025));
    brassParts.push(rbox([0.19, 0.14, 0.19], [x, maxY + 0.01, z], 0.025));
    brassParts.push(cyl(0.04, 0.066, 0.09, Math.max(8, Math.floor(seg * 0.6)), [x, maxY + 0.115, z]));
    brassParts.push(placed(new SphereGeometry(0.036, Math.max(8, Math.floor(seg * 0.5)), 6), [x, maxY + 0.175, z]));
  }

  // Anchor rivets spaced along the front and back plinth rails.
  for (let i = 0; i <= 4; i++) {
    const rx = minX + 0.35 + ((w - 0.7) * i) / 4;
    for (const rz of [minZ - 0.095, maxZ + 0.095]) {
      darkParts.push(cyl(0.022, 0.026, 0.03, 8, [rx, 0.085, rz], [Math.PI / 2, 0, 0]));
    }
  }

  // 2. Two ultra-slim horizontal glazing transoms + corner rivet plates.
  for (const ty of TRANSOM_Y) {
    rectFrame(brassParts, minX, maxX, minZ, maxZ, ty, 0.06, 0.052, 0.012);
    rectFrame(darkParts, minX, maxX, minZ, maxZ, ty, 0.036, 0.072, 0.005);
    for (const [x, z] of corners) {
      brassParts.push(rbox([0.14, 0.11, 0.14], [x, ty, z], 0.016));
    }
  }

  // 3. Stepped top cornice rail and central roof bleeder valve.
  rectFrame(brassParts, minX, maxX, minZ, maxZ, maxY - 0.05, 0.12, 0.11, 0.018);
  rectFrame(brassParts, minX - 0.03, maxX + 0.03, minZ - 0.03, maxZ + 0.03, maxY + 0.04, 0.16, 0.09, 0.02);
  // Roof cross-mullion (front to back) holding the top panes and valve.
  brassParts.push(rbox([0.075, 0.07, d], [cx, maxY - 0.01, cz], 0.012));
  brassParts.push(cyl(0.18, 0.24, 0.08, seg, [cx, maxY + 0.03, cz]));
  brassParts.push(cyl(0.07, 0.07, 0.14, seg, [cx, maxY + 0.12, cz]));
  darkParts.push(placed(new TorusGeometry(0.11, 0.018, 8, seg), [cx, maxY + 0.2, cz], [Math.PI / 2, 0, 0]));

  // 4. Brass port collar on the right plinth where the suction hose connects.
  const [hx, hy, hz] = HOSE_ANCHORS.casePort;
  brassParts.push(cyl(0.08, 0.105, 0.12, seg, [hx + 0.04, hy, hz], [0, 0, Math.PI / 2]));
  darkParts.push(cyl(0.062, 0.062, 0.05, seg, [hx + 0.1, hy, hz], [0, 0, Math.PI / 2]));

  // 5. Subtle brass sealing collars on the left glass wall where the tower braces meet x = 0.5.
  for (const by of BRACE_COLLAR_Y) {
    brassParts.push(cyl(0.075, 0.075, 0.07, Math.max(8, Math.floor(seg * 0.6)), [minX, by, 0], [0, 0, Math.PI / 2]));
    darkParts.push(cyl(0.052, 0.052, 0.082, Math.max(8, Math.floor(seg * 0.6)), [minX, by, 0], [0, 0, Math.PI / 2]));
  }

  // 6. Small brass air pump seated at y = 0 beside the front-right corner.
  const [px, py, pz] = PUMP_LAYOUT.center;
  const [bw, bh, bd] = PUMP_LAYOUT.baseSize;
  walnutParts.push(rbox([bw, bh, bd], [px, py + bh / 2, pz], 0.025, 2));
  // Four small brass corner feet under the walnut plinth.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      brassParts.push(cyl(0.055, 0.068, 0.04, 8, [px + sx * (bw / 2 - 0.1), 0.02, pz + sz * (bd / 2 - 0.1)]));
    }
  }

  // Brass valve manifold block joining pump cylinder, suction hose, and gauge stem.
  const manifoldX = px - 0.24;
  brassParts.push(rbox([0.28, 0.22, 0.24], [manifoldX, 0.24, pz], 0.024));
  // Hose nipple on left side of manifold.
  brassParts.push(cyl(0.058, 0.07, 0.1, seg, [manifoldX - 0.16, 0.22, pz], [0, 0, Math.PI / 2]));

  // Vertical ribbed brass pump cylinder.
  const cylX = px + 0.18;
  const cylBaseY = bh;
  const cylH = PUMP_LAYOUT.cylinderHeight;
  const cylR = PUMP_LAYOUT.cylinderRadius;
  brassParts.push(cyl(cylR * 1.18, cylR * 1.24, 0.09, seg, [cylX, cylBaseY + 0.045, pz]));
  brassParts.push(cyl(cylR, cylR, cylH, seg, [cylX, cylBaseY + cylH / 2, pz]));
  // Three turned cooling / reinforcement ribs around the barrel.
  for (const frac of [0.28, 0.56, 0.84]) {
    brassParts.push(
      placed(new TorusGeometry(cylR + 0.016, 0.018, 8, seg), [cylX, cylBaseY + cylH * frac, pz], [Math.PI / 2, 0, 0]),
    );
  }
  // Top gland nut and raised piston rod with turned walnut T-handle.
  brassParts.push(cyl(cylR * 1.12, cylR * 1.12, 0.08, seg, [cylX, cylBaseY + cylH + 0.03, pz]));
  brassParts.push(cyl(0.036, 0.036, 0.36, Math.max(8, Math.floor(seg * 0.6)), [cylX, cylBaseY + cylH + 0.24, pz]));
  darkParts.push(cyl(0.058, 0.058, 0.07, 8, [cylX, cylBaseY + cylH + 0.085, pz]));
  walnutParts.push(cyl(0.044, 0.044, 0.44, Math.max(8, Math.floor(seg * 0.6)), [cylX, cylBaseY + cylH + 0.43, pz], [0, 0, Math.PI / 2]));
  brassParts.push(cyl(0.05, 0.05, 0.05, 8, [cylX - 0.22, cylBaseY + cylH + 0.43, pz], [0, 0, Math.PI / 2]));
  brassParts.push(cyl(0.05, 0.05, 0.05, 8, [cylX + 0.22, cylBaseY + cylH + 0.43, pz], [0, 0, Math.PI / 2]));

  // Small horizontal copper connector pipe between cylinder base and manifold.
  brassParts.push(cyl(0.042, 0.042, 0.36, 8, [(cylX + manifoldX) / 2, 0.24, pz], [0, 0, Math.PI / 2]));

  // 7. Vacuum pressure gauge mounted cleanly above the manifold, angled toward the camera.
  const gaugeCenterY = 0.72;
  const gaugeR = PUMP_LAYOUT.gaugeRadius;
  const gaugeYaw = PUMP_LAYOUT.gaugeYaw;
  // Vertical brass stem.
  brassParts.push(cyl(0.038, 0.046, gaugeCenterY - 0.32, Math.max(8, Math.floor(seg * 0.6)), [manifoldX, (gaugeCenterY + 0.32) / 2, pz]));
  // Brass cylindrical bezel housing: rotate X first to face +Z, THEN yaw cleanly around Y.
  const gaugeBody = new CylinderGeometry(gaugeR + 0.036, gaugeR + 0.036, 0.11, seg).toNonIndexed();
  gaugeBody.rotateX(Math.PI / 2);
  gaugeBody.rotateY(gaugeYaw);
  gaugeBody.translate(manifoldX, gaugeCenterY, pz);
  brassParts.push(gaugeBody);
  // Front rounded brass bezel ring.
  const bezelOffset = 0.052;
  brassParts.push(
    placed(
      new TorusGeometry(gaugeR + 0.012, 0.028, 10, seg),
      [manifoldX + Math.sin(gaugeYaw) * bezelOffset, gaugeCenterY, pz + Math.cos(gaugeYaw) * bezelOffset],
      [0, gaugeYaw, 0],
    ),
  );
  // Raised brass center pivot cap on the dial face.
  const capOffset = 0.072;
  brassParts.push(
    placed(
      new CylinderGeometry(0.026, 0.026, 0.018, 12).rotateX(Math.PI / 2),
      [manifoldX + Math.sin(gaugeYaw) * capOffset, gaugeCenterY, pz + Math.cos(gaugeYaw) * capOffset],
      [0, gaugeYaw, 0],
    ),
  );

  // Dial face, needle pointing to "0", and protective domed lens (all concentric in gauge frame).
  const dialForward = 0.058;
  const dialAt: Vec3 = [
    manifoldX + Math.sin(gaugeYaw) * dialForward,
    gaugeCenterY,
    pz + Math.cos(gaugeYaw) * dialForward,
  ];
  const gaugeDial = placed(new CircleGeometry(gaugeR, seg), dialAt, [0, gaugeYaw, 0]);

  const needleForward = 0.068;
  const needleAt: Vec3 = [
    manifoldX + Math.sin(gaugeYaw) * needleForward,
    gaugeCenterY,
    pz + Math.cos(gaugeYaw) * needleForward,
  ];
  const needleAngle = gaugeNeedleAngleRad(0);
  const needleLength = gaugeR * 0.78;
  const needleShape = new BoxGeometry(needleLength, 0.016, 0.008);
  needleShape.translate(needleLength * 0.36, 0, 0);
  needleShape.rotateZ(needleAngle);
  const gaugeNeedle = placed(needleShape, needleAt, [0, gaugeYaw, 0]);

  const lensForward = 0.082;
  const lensAt: Vec3 = [
    manifoldX + Math.sin(gaugeYaw) * lensForward,
    gaugeCenterY,
    pz + Math.cos(gaugeYaw) * lensForward,
  ];
  const gaugeLens = placed(new CircleGeometry(gaugeR, seg), lensAt, [0, gaugeYaw, 0]);

  // 8. Curved flexible suction hose clearing the walnut plinth cleanly between the case valve and pump manifold.
  const [ax, ay, az] = HOSE_ANCHORS.casePort;
  const [bx, by, bz] = HOSE_ANCHORS.pumpPort;
  const curve = new CatmullRomCurve3([
    new Vector3(ax + 0.08, ay, az),
    new Vector3(ax + 0.19, ay - 0.05, az + 0.04),
    new Vector3((ax + bx) / 2, 0.16, az + 0.07),
    new Vector3(bx - 0.1, by - 0.03, bz + 0.03),
    new Vector3(bx + 0.02, by, bz),
  ]);
  const hose = new TubeGeometry(curve, budget.hoseSegments, 0.036, Math.max(6, Math.floor(seg * 0.5)), false);

  // 9. Glass panes (front, back, left, right, roof) merged into one geometry with per-pane 0..1 UVs.
  const glassInset = 0.008;
  const glassParts: BufferGeometry[] = [
    // Front (+z)
    placed(new PlaneGeometry(w - 0.04, h - 0.26), [cx, cy + 0.06, maxZ - glassInset], [0, 0, 0]),
    // Back (-z)
    placed(new PlaneGeometry(w - 0.04, h - 0.26), [cx, cy + 0.06, minZ + glassInset], [0, Math.PI, 0]),
    // Left (-x)
    placed(new PlaneGeometry(d - 0.04, h - 0.26), [minX + glassInset, cy + 0.06, cz], [0, -Math.PI / 2, 0]),
    // Right (+x)
    placed(new PlaneGeometry(d - 0.04, h - 0.26), [maxX - glassInset, cy + 0.06, cz], [0, Math.PI / 2, 0]),
    // Roof (+y)
    placed(new PlaneGeometry(w - 0.04, d - 0.04), [cx, maxY - 0.02, cz], [-Math.PI / 2, 0, 0]),
  ];
  const glass = merged(glassParts);

  const brass = merged(brassParts);
  const darkMetal = merged(darkParts);
  const walnut = merged(walnutParts);

  return {
    brass,
    darkMetal,
    walnut,
    hose,
    glass,
    gaugeDial,
    gaugeNeedle,
    gaugeLens,
    dispose() {
      brass.dispose();
      darkMetal.dispose();
      walnut.dispose();
      hose.dispose();
      glass.dispose();
      gaugeDial.dispose();
      gaugeNeedle.dispose();
      gaugeLens.dispose();
    },
  };
}
