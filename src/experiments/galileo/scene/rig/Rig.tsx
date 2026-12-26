/**
 * The drop rig: a timber mast tied to the tower, a carriage with a long beam that slides on it, a hoist rope over two
 * pulley wheels to a lead counterweight, the height scale, and the two ropes that hold the objects.
 * Positions come from `rigView` (see rigCore.ts); this file only draws them.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { Group, Mesh, type BufferGeometry, type Material } from 'three';
import { MAST } from '../../layout';
import { BladeTrail } from './BladeTrail';
import { CutSparks } from './CutSparks';
import { FocusRing } from './FocusRing';
import { HeightMarks } from './HeightMarks';
import { getBracePose } from '../places/placeRuntime';
import { rigView } from './rigCore';
import { buildBeamLashings, buildBraces, buildCarriage, buildFrame, buildWeight, buildWheel, HOIST, WEIGHT_SUM_Y, wheelPlaces } from './rigGeometry';
import { useRigMaterials, type RigMaterials } from './rigMaterials';
import { RigPointer } from './RigPointer';
import { RopeGeometry } from './ropeMesh';
import { Ropes } from './Ropes';

/** Half thickness of the hoist rope. */
const HOIST_ROPE_RADIUS = 0.024;
/** Where the hoist rope is tied on the carriage, above the middle of the beam. */
const HOIST_EYE_Y = 0.46;

/** Mast, carriage with beam, hoist and counterweight as Three.js objects with one update per frame. */
export class RigMachine {
  readonly group = new Group();
  private readonly braces = new Group();
  private readonly carriage = new Group();
  private readonly weight = new Group();
  private readonly wheels: Mesh[] = [];
  private readonly liftRope = new RopeGeometry(HOIST_ROPE_RADIUS);
  private readonly topRope = new RopeGeometry(HOIST_ROPE_RADIUS);
  private readonly weightRope = new RopeGeometry(HOIST_ROPE_RADIUS);
  private readonly shapes: BufferGeometry[] = [];
  private readonly materials: RigMaterials;

  /** Builds all shapes once. */
  constructor(materials: RigMaterials) {
    this.materials = materials;
    const frame = buildFrame();
    this.add(this.group, frame.wood, materials.wood);
    this.add(this.group, frame.iron, materials.iron);
    const braces = buildBraces();
    this.braces.name = 'rig-braces';
    this.add(this.braces, braces.wood, materials.wood);
    this.add(this.braces, braces.iron, materials.iron);
    this.group.add(this.braces);
    const carriage = buildCarriage();
    this.add(this.carriage, carriage.wood, materials.movingWood);
    this.add(this.carriage, carriage.iron, materials.iron);
    this.add(this.carriage, buildBeamLashings(), materials.hoistRope);
    const weight = buildWeight();
    this.add(this.weight, weight.lead, materials.lead);
    this.add(this.weight, weight.iron, materials.iron);
    const { places, turnY } = wheelPlaces();
    const wheel = buildWheel();
    for (const place of places) {
      const holder = new Group();
      holder.position.set(...place);
      holder.rotation.y = turnY;
      this.wheels.push(this.add(holder, wheel, materials.iron));
      this.group.add(holder);
    }
    for (const rope of [this.liftRope, this.topRope, this.weightRope]) {
      this.add(this.group, rope, materials.hoistRope).frustumCulled = false;
    }
    this.layTopRope(places);
    this.group.add(this.carriage, this.weight);
  }

  /** Adds one mesh with shadows and remembers its shape for `dispose`. */
  private add(parent: Group, shape: BufferGeometry, material: Material): Mesh {
    const mesh = new Mesh(shape, material);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    this.shapes.push(shape);
    return mesh;
  }

  /** Lays the short stretch over the two wheels. It never moves, only its strands travel, so its points are written once. */
  private layTopRope([a, b]: ReturnType<typeof wheelPlaces>['places']): void {
    const { points } = this.topRope;
    const count = points.length / 3;
    const r = HOIST.wheelRadius + 0.012;
    const span = Math.hypot(a[0] - b[0], a[2] - b[2]);
    const dirX = (a[0] - b[0]) / span;
    const dirZ = (a[2] - b[2]) / span;
    const total = Math.PI * r + span;
    for (let i = 0; i < count; i++) {
      const s = (i / (count - 1)) * total;
      const quarter = (Math.PI / 2) * r;
      let along: number;
      let y: number;
      if (s < quarter) {
        along = span + Math.cos(s / r) * r;
        y = Math.sin(s / r) * r;
      } else if (s < quarter + span) {
        along = span - (s - quarter);
        y = r;
      } else {
        const turn = (s - quarter - span) / r;
        along = -Math.sin(turn) * r;
        y = Math.cos(turn) * r;
      }
      points[i * 3] = b[0] + dirX * along;
      points[i * 3 + 1] = HOIST.y + y;
      points[i * 3 + 2] = b[2] + dirZ * along;
    }
  }

  /** Moves everything to the beam height of this frame (defaults to `rigView`). */
  update(pose?: { beamY: number; beamTilt: number; glowBeam: number }): void {
    const beamY = pose?.beamY ?? rigView.beamY;
    const beamTilt = pose?.beamTilt ?? rigView.beamTilt;
    const glowBeam = pose?.glowBeam ?? rigView.glow.beam;
    this.carriage.position.set(MAST.x, beamY, MAST.z);
    this.carriage.rotation.z = beamTilt;
    this.materials.movingWood.emissiveIntensity = 0.42 * glowBeam;
    const weightY = WEIGHT_SUM_Y - beamY;
    this.weight.position.set(HOIST.weight.x, weightY, HOIST.weight.z);
    const eyeY = beamY + HOIST_EYE_Y;
    // The strands move with the carriage, over the wheels and down the other side.
    const liftX = HOIST.carriage.x + 0.012;
    this.liftRope.setLine(liftX, eyeY, liftX, Math.max(eyeY, HOIST.y), HOIST.carriage.z);
    this.liftRope.update();
    this.topRope.update(HOIST.y - eyeY);
    const weightX = HOIST.weight.x - 0.008;
    this.weightRope.setLine(weightX, HOIST.y, weightX, weightY - 0.03, HOIST.weight.z);
    this.weightRope.update(HOIST.y - eyeY + 0.6);
    for (const wheel of this.wheels) wheel.rotation.z = beamY / HOIST.wheelRadius;
    const bracePose = getBracePose();
    this.braces.visible = bracePose.visible && bracePose.scale > 0.005;
    this.braces.scale.set(1, Math.max(0.001, bracePose.scale), 1);
  }

  /** Frees all shapes; the materials belong to `useRigMaterials`. */
  dispose(): void {
    this.shapes.forEach((shape) => shape.dispose());
  }
}

/** Mast, carriage, beam and ropes, with everything that lets the visitor handle them. */
export function Rig() {
  const materials = useRigMaterials();
  const machine = useMemo(() => new RigMachine(materials), [materials]);
  useEffect(() => () => machine.dispose(), [machine]);
  useFrame(() => machine.update());
  return (
    <group>
      <primitive object={machine.group} dispose={null} />
      <HeightMarks />
      <Ropes materials={materials} />
      <CutSparks />
      <RigPointer />
      <BladeTrail />
      <FocusRing />
    </group>
  );
}
