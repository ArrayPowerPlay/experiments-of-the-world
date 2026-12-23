/**
 * What happens on the ground when one object lands: dust, grains and pebbles, a ring over the paving and a small mark.
 * Every frame is computed from the lab time since landing alone (see impact.ts), so pause and slow motion just work.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import {
  Color,
  DynamicDrawUsage,
  Group,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Vector4,
} from 'three';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { momentAt } from '../../physics';
import { labStore } from '../../state/labStore';
import type { Lane } from '../../types';
import { roundObstacles } from './copyPlace';
import { createPuffMaterial, createRingMaterial } from './dustMaterial';
import { DUST_LIFE_S, RING_LIFE_S, grainAt, impactStrength, makeGrains, makePuffs, puffAt, ringAt, seeded } from './impact';
import { createMarkTexture } from './markTexture';
import type { ShownDrop } from './useShownDrop';

const MAX_PUFFS = 54;
const MAX_GRAINS = 46;
/** Grains leave no visible trace below this strength, and marks neither. */
const LEAST_TRACE = 0.08;
/** Heights above the paving, scene units: enough to clear its small relief. */
const MARK_Y = 0.012;
const RING_Y = 0.03;

/** All meshes of one landing, built once per lane and moved by `update`. */
class LandingMeshes {
  readonly root = new Group();
  private readonly puffs;
  private readonly grains;
  private readonly place = new InstancedBufferAttribute(new Float32Array(MAX_PUFFS * 4), 4).setUsage(DynamicDrawUsage);
  private readonly look = new InstancedBufferAttribute(new Float32Array(MAX_PUFFS * 2), 2).setUsage(DynamicDrawUsage);
  private readonly dustGeometry = new InstancedBufferGeometry();
  /** Middle and radius of both live balls, shared with the dust shader. */
  private readonly balls = [new Vector4(), new Vector4()];
  private readonly dust: Mesh;
  private readonly plane = new PlaneGeometry(2, 2);
  private readonly ringMaterial = createRingMaterial();
  private readonly ring: Mesh;
  private readonly markMaterial: MeshStandardMaterial;
  private readonly mark: Mesh;
  private readonly stones: InstancedMesh;
  private readonly helper = new Object3D();
  private readonly puffPose = { x: 0, y: 0, z: 0, size: 0, alpha: 0 };
  private readonly grainPose = { x: 0, y: 0, z: 0, turn: 0 };

  constructor(lane: Lane) {
    this.puffs = makePuffs(MAX_PUFFS, 11 + lane);
    this.grains = makeGrains(MAX_GRAINS, 31 + lane);

    const quad = new PlaneGeometry(1, 1);
    this.dustGeometry.index = quad.index;
    this.dustGeometry.setAttribute('position', quad.getAttribute('position'));
    this.dustGeometry.setAttribute('aPlace', this.place);
    this.dustGeometry.setAttribute('aLook', this.look);
    const dustMaterial = createPuffMaterial();
    dustMaterial.uniforms.uBalls!.value = this.balls;
    this.dust = new Mesh(this.dustGeometry, dustMaterial);
    this.dust.renderOrder = 6;

    this.plane.rotateX(-Math.PI / 2);
    this.ring = new Mesh(new PlaneGeometry(2, 2), this.ringMaterial);
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = RING_Y;
    this.ring.renderOrder = 5;

    const random = seeded(71 + lane);
    this.markMaterial = new MeshStandardMaterial({
      ...MATERIALS.paving,
      color: '#ffffff',
      map: createMarkTexture(random),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.mark = new Mesh(this.plane, this.markMaterial);
    this.mark.rotation.y = random() * Math.PI * 2;
    this.mark.position.y = MARK_Y;
    this.mark.receiveShadow = true;
    this.mark.renderOrder = 1;

    this.stones = new InstancedMesh(new IcosahedronGeometry(1, 0), new MeshStandardMaterial({ ...MATERIALS.paving, color: '#ffffff', flatShading: true }), MAX_GRAINS);
    this.stones.castShadow = true;
    this.stones.receiveShadow = true;
    const colours = [PALETTE.paving, PALETTE.pavingDark, PALETTE.soilLight, PALETTE.stone].map((hex) => new Color(hex));
    for (let i = 0; i < MAX_GRAINS; i += 1) this.stones.setColorAt(i, colours[i % colours.length] ?? new Color(PALETTE.paving));

    for (const mesh of [this.mark, this.ring, this.stones, this.dust]) {
      mesh.frustumCulled = false;
      mesh.raycast = () => undefined;
      this.root.add(mesh);
    }
    this.root.visible = false;
  }

  /** Draws the landing at (x, 0), `t` lab seconds after first contact. */
  update(x: number, t: number, strength: number, gravity: number, visibility: number): void {
    this.root.visible = t >= 0 && visibility > 0;
    if (!this.root.visible) return;
    this.root.position.x = x;
    this.drawDust(t, strength, visibility);
    this.drawGrains(t, strength, gravity, visibility);

    const ring = ringAt(t, strength);
    this.ring.visible = t < RING_LIFE_S && strength > LEAST_TRACE;
    this.ring.scale.setScalar(ring.radius);
    this.ringMaterial.uniforms.uAlpha!.value = ring.alpha * 0.75 * visibility;

    this.mark.visible = strength > LEAST_TRACE;
    this.mark.scale.setScalar(0.12 + 0.95 * strength);
    this.markMaterial.opacity = Math.min(1, t / 0.07) * Math.min(1, 0.35 + strength) * visibility;
  }

  /** Frees everything on the graphics card. */
  dispose(): void {
    for (const mesh of [this.mark, this.ring, this.stones, this.dust]) {
      mesh.geometry.dispose();
      (mesh.material as MeshStandardMaterial).dispose();
    }
    this.markMaterial.map?.dispose();
    this.stones.dispose();
  }

  /** Writes all puffs. A weak landing uses fewer. */
  private drawDust(t: number, strength: number, visibility: number): void {
    this.dust.visible = t < DUST_LIFE_S;
    if (!this.dust.visible) return;
    const { bodies, world } = labStore.getState();
    roundObstacles(bodies, world, labStore.now(), this.balls);
    const count = Math.min(MAX_PUFFS, Math.round(7 + strength * MAX_PUFFS));
    this.dustGeometry.instanceCount = count;
    for (let i = 0; i < count; i += 1) {
      const puff = this.puffs[i];
      if (!puff) continue;
      const pose = puffAt(puff, t, strength, this.puffPose);
      this.place.setXYZW(i, pose.x, pose.y, pose.z, pose.size);
      this.look.setXY(i, pose.alpha * 0.62 * visibility, puff.bulk);
    }
    this.place.needsUpdate = true;
    this.look.needsUpdate = true;
  }

  /** Writes all grains; they shrink away when the traces fade. */
  private drawGrains(t: number, strength: number, gravity: number, visibility: number): void {
    this.stones.count = strength > LEAST_TRACE ? Math.round(strength * MAX_GRAINS) : 0;
    for (let i = 0; i < this.stones.count; i += 1) {
      const grain = this.grains[i];
      if (!grain) continue;
      const pose = grainAt(grain, t, strength, gravity, this.grainPose);
      const size = 0.025 * grain.bulk * (0.55 + 0.6 * strength) * visibility;
      this.helper.position.set(pose.x, pose.y + size * 0.6, pose.z);
      this.helper.rotation.set(pose.turn, grain.angle * 3, pose.turn * 0.6);
      this.helper.scale.set(size * 1.25, size * 0.85, size);
      this.helper.updateMatrix();
      this.stones.setMatrixAt(i, this.helper.matrix);
    }
    this.stones.instanceMatrix.needsUpdate = true;
  }
}

/** The landing effects of one lane. */
export function Landing({ lane, shown }: { lane: Lane; shown: ShownDrop }) {
  const { drop, visibility } = shown;
  const meshes = useMemo(() => new LandingMeshes(lane), [lane]);
  useEffect(() => () => meshes.dispose(), [meshes]);
  const strength = useMemo(() => (drop ? impactStrength(drop.objectId, drop.heightM, labStore.getState().world) : 0), [drop]);

  useFrame(() => {
    const { world } = labStore.getState();
    const now = labStore.now();
    const landsAtS = drop ? momentAt(drop, world, now).landsAtS : null;
    meshes.update(drop?.x ?? 0, landsAtS === null ? -1 : now - landsAtS, strength, world.gravity, visibility);
  });

  return <primitive object={meshes.root} />;
}
