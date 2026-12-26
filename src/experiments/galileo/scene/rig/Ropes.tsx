/** The two load ropes: tight and gently swaying, whipping after a cut, dangling after the object was unhooked by hand. */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { Group, Mesh, Vector3, type BufferGeometry } from 'three';
import { LANE_X, metresToUnits } from '../../layout';
import { fallDistance, objectOf, OBJECTS } from '../../physics';
import { labStore } from '../../state/labStore';
import type { Lane, ObjectId } from '../../types';
import { LANES, rigView, ropeLength, ropeTopY, ropeTracker, swipe } from './rigCore';
import { buildFray, buildKnot } from './rigGeometry';
import type { RigMaterials } from './rigMaterials';
import { RopeGeometry } from './ropeMesh';
import { lowerRope, ROPE_POINTS, smoothstep, upperRope } from './ropeMotion';

/**
 * Objects too light to carry a piece of rope: it would weigh more than they do. For them the cut piece slips off and
 * falls by itself, straight to the ground, like any small dense thing.
 */
const SLIPS_OFF: Readonly<Record<ObjectId, boolean>> = {
  cannonball: false, musketBall: false, apple: false, basketball: false, pingPongBall: true, feather: true, hammer: false,
};

/** True when the tie of this object stays on it after the cut. */
export function keepsItsTie(id: ObjectId): boolean {
  return !SLIPS_OFF[id];
}

const UP = new Vector3(0, 1, 0);

/** Geometry shared by both ropes. */
interface EndShapes { fray: BufferGeometry; knotRope: BufferGeometry; knotIron: BufferGeometry }

/** All moving pieces of one rope. */
class LaneRope {
  readonly group = new Group();
  private readonly upper = new RopeGeometry();
  private readonly lower = new RopeGeometry();
  private readonly lowerMesh: Mesh;
  private readonly upperFray: Mesh;
  private readonly lowerFray: Mesh;
  private readonly knot = new Group();
  private readonly tangent = new Vector3();
  private readonly lane: Lane;
  private readonly materials: RigMaterials;

  /** Builds the rope of `lane`. */
  constructor(lane: Lane, materials: RigMaterials, shapes: EndShapes) {
    this.lane = lane;
    this.materials = materials;
    const material = materials.ropes[lane];
    /** A shadow-casting mesh that is added to the group. */
    const add = (geometry: BufferGeometry, parent: Group = this.group, look = material): Mesh => {
      const mesh = new Mesh(geometry, look);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      parent.add(mesh);
      return mesh;
    };
    add(this.upper);
    this.lowerMesh = add(this.lower);
    this.upperFray = add(shapes.fray);
    this.lowerFray = add(shapes.fray);
    add(shapes.knotRope, this.knot);
    add(shapes.knotIron, this.knot, materials.iron);
    this.group.add(this.knot);
  }

  /** Puts an end piece on the first or last point of a rope, pointing away from the rope. */
  private setEnd(end: Mesh | Group, points: Float32Array, last: boolean, outwards: boolean): void {
    const at = last ? (ROPE_POINTS - 1) * 3 : 0;
    const inner = last ? at - 6 : 6;
    this.tangent.set(points[at]! - points[inner]!, points[at + 1]! - points[inner + 1]!, points[at + 2]! - points[inner + 2]!).normalize();
    if (!outwards) this.tangent.negate();
    end.position.set(points[at]!, points[at + 1]!, points[at + 2]);
    end.quaternion.setFromUnitVectors(UP, this.tangent);
  }

  /** Draws the rope for lab time `nowS`. */
  update(nowS: number): void {
    const { lane, upper, lower } = this;
    const rope = ropeTracker.ropes[lane];
    const state = labStore.getState();
    const body = state.bodies[lane];
    const drawn = rigView.bodies[lane];
    const topY = ropeTopY(lane);
    const full = ropeLength(lane);
    const since = nowS - rope.atS;
    const isCut = rope.state === 'cut';
    const radius = objectOf(body).displayRadius;

    // A tight rope shines for a blink when the blade bites; a focused one glows.
    const bite = swipe.isPending(lane) ? 0.5 : isCut && since >= 0 ? 0.5 * Math.exp(-since / 0.05) : 0;
    this.materials.ropes[lane].emissiveIntensity = Math.max(bite, 0.75 * rigView.glow[lane === 0 ? 'rope0' : 'rope1']);

    this.lowerMesh.visible = this.upperFray.visible = this.lowerFray.visible = isCut;
    if (rope.state === 'whole') {
      const reach = radius * drawn.scale;
      upper.setLine(LANE_X[lane], topY, drawn.x - Math.sin(drawn.roll) * reach, drawn.y + radius * (1 - drawn.scale) + Math.cos(drawn.roll) * reach, 0);
      upper.update();
      this.setEnd(this.knot, upper.points, true, false);
      return;
    }
    const upperLength = isCut ? full * rope.fraction : full;
    upperRope(upper.points, { x: LANE_X[lane], y: topY, length: upperLength, sinceCutS: since, side: rope.side, kick: isCut ? 1 : 0.18 });
    upper.update();
    if (!isCut) {
      this.setEnd(this.knot, upper.points, true, false);
      return;
    }
    this.setEnd(this.upperFray, upper.points, true, true);

    const length = full * (1 - rope.fraction);
    if (SLIPS_OFF[body.objectId]) {
      // Falls on its own from where it was cut, a little towards the visitor so that it passes in front of the object.
      const start = topY - full;
      const y = Math.max(0.03, start - metresToUnits(fallDistance(OBJECTS.musketBall, state.world, since)));
      const landing = this.landingTime(start, state.world);
      lowerRope(lower.points, {
        x: LANE_X[lane] + rope.side * 0.25 * smoothstep(0, 1, since), y, z: 0.55 * smoothstep(0, 0.35, since),
        tilt: 0, length, radius: 0.02, sinceCutS: since, sinceLandingS: since - landing, side: rope.side,
      });
    } else {
      lowerRope(lower.points, {
        x: drawn.x, y: drawn.y, z: drawn.z, tilt: -drawn.roll, length, radius, sinceCutS: since, sinceLandingS: drawn.restingS, side: rope.side,
      });
    }
    lower.update(full * rope.fraction);
    this.setEnd(this.lowerFray, lower.points, true, true);
    this.setEnd(this.knot, lower.points, false, false);
  }

  /** Seconds a loose piece of rope needs to fall `height` scene units (bisection on the exact fall formula). */
  private landingTime(height: number, world: Parameters<typeof fallDistance>[1]): number {
    let low = 0;
    let high = 10;
    for (let i = 0; i < 24; i++) {
      const middle = (low + high) / 2;
      if (metresToUnits(fallDistance(OBJECTS.musketBall, world, middle)) < height) low = middle;
      else high = middle;
    }
    return high;
  }

  /** Frees the moving tubes; shared shapes and materials belong to the rig. */
  dispose(): void {
    this.upper.dispose();
    this.lower.dispose();
  }
}

/** Both load ropes. */
export function Ropes({ materials }: { materials: RigMaterials }) {
  const { shapes, ropes } = useMemo(() => {
    const knot = buildKnot();
    const ends: EndShapes = { fray: buildFray(), knotRope: knot.rope, knotIron: knot.iron };
    return { shapes: ends, ropes: LANES.map((lane) => new LaneRope(lane, materials, ends)) };
  }, [materials]);
  useEffect(() => () => {
    ropes.forEach((rope) => rope.dispose());
    Object.values(shapes).forEach((shape: BufferGeometry) => shape.dispose());
  }, [ropes, shapes]);
  useFrame(() => {
    const now = labStore.now();
    for (const rope of ropes) rope.update(now);
  });
  return ropes.map((rope, lane) => <primitive key={lane} object={rope.group} dispose={null} />);
}
