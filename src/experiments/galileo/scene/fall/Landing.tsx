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
import { momentAt, objectOf } from '../../physics';
import { labStore } from '../../state/labStore';
import type { Lane, PlaceId } from '../../types';
import { roundObstacles } from './copyPlace';
import { createPuffMaterial, createRingMaterial } from './dustMaterial';
import { DUST_LIFE_S, RING_LIFE_S, grainAt, impactStrength, landingStyleFor, makeGrains, makePuffs, puffAt, ringAt, seeded, type LandingStyle } from './impact';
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
  private readonly dustMaterial;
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
  private styledPlace: PlaceId | null = null;
  private readonly earthDustLit = new Color();
  private readonly earthDustShade = new Color();
  private readonly earthRingLit = new Color();
  private readonly stoneColour = new Color();

  constructor(lane: Lane) {
    this.puffs = makePuffs(MAX_PUFFS, 11 + lane);
    this.grains = makeGrains(MAX_GRAINS, 31 + lane);

    const quad = new PlaneGeometry(1, 1);
    this.dustGeometry.index = quad.index;
    this.dustGeometry.setAttribute('position', quad.getAttribute('position'));
    this.dustGeometry.setAttribute('aPlace', this.place);
    this.dustGeometry.setAttribute('aLook', this.look);
    this.dustMaterial = createPuffMaterial();
    this.dustMaterial.uniforms.uBalls!.value = this.balls;
    this.earthDustLit.copy(this.dustMaterial.uniforms.uLit!.value as Color);
    this.earthDustShade.copy(this.dustMaterial.uniforms.uShade!.value as Color);
    this.dust = new Mesh(this.dustGeometry, this.dustMaterial);
    this.dust.renderOrder = 6;

    this.plane.rotateX(-Math.PI / 2);
    this.ring = new Mesh(new PlaneGeometry(2, 2), this.ringMaterial);
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = RING_Y;
    this.ring.renderOrder = 5;
    this.earthRingLit.copy(this.ringMaterial.uniforms.uLit!.value as Color);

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

  /** Applies ground/dust colours for the active place only when the place changes. */
  private applyStyle(place: PlaceId, style: LandingStyle): void {
    if (this.styledPlace === place) return;
    this.styledPlace = place;
    const colours = style.grainColours.map((hex) => new Color(hex));
    for (let i = 0; i < MAX_GRAINS; i += 1) {
      this.stones.setColorAt(i, colours[i % colours.length] ?? this.stoneColour.set(PALETTE.paving));
    }
    if (this.stones.instanceColor) this.stones.instanceColor.needsUpdate = true;
    this.markMaterial.color.set(place === 'earth' || place === 'vacuum' ? '#ffffff' : style.markHalo);
    if (place === 'mars') {
      (this.dustMaterial.uniforms.uLit!.value as Color).set(style.puffLit).multiplyScalar(1.35);
      (this.dustMaterial.uniforms.uShade!.value as Color).set(style.puffShade).multiplyScalar(0.8);
      (this.ringMaterial.uniforms.uLit!.value as Color).set(style.puffLit).multiplyScalar(1.25);
    } else {
      (this.dustMaterial.uniforms.uLit!.value as Color).copy(this.earthDustLit);
      (this.dustMaterial.uniforms.uShade!.value as Color).copy(this.earthDustShade);
      (this.ringMaterial.uniforms.uLit!.value as Color).copy(this.earthRingLit);
    }
  }

  /** Draws the landing at (x, 0), `t` lab seconds after first contact. */
  update(x: number, t: number, strength: number, gravity: number, visibility: number, place: PlaceId, style: LandingStyle): void {
    this.root.visible = t >= 0 && visibility > 0;
    if (!this.root.visible) return;
    this.applyStyle(place, style);
    this.root.position.x = x;
    this.drawDust(t, strength, visibility, style);
    this.drawGrains(t, strength, gravity, visibility, style);

    const ring = ringAt(t, strength);
    this.ring.visible = style.hasRing && t < RING_LIFE_S && strength > LEAST_TRACE;
    this.ring.scale.setScalar(ring.radius);
    this.ringMaterial.uniforms.uAlpha!.value = ring.alpha * 0.75 * visibility;

    this.mark.visible = strength > LEAST_TRACE && style.markOpacity > 0.01;
    this.mark.scale.setScalar(0.12 + 0.95 * strength);
    this.markMaterial.opacity = Math.min(1, t / 0.07) * Math.min(1, 0.35 + strength) * visibility * style.markOpacity;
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
  private drawDust(t: number, strength: number, visibility: number, style: LandingStyle): void {
    this.dust.visible = style.hasPuffs && t < DUST_LIFE_S;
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
  private drawGrains(t: number, strength: number, gravity: number, visibility: number, style: LandingStyle): void {
    this.stones.count = strength > LEAST_TRACE ? Math.round(strength * MAX_GRAINS * style.grainAmount) : 0;
    const grainTime = t * style.grainSpeedScale;
    for (let i = 0; i < this.stones.count; i += 1) {
      const grain = this.grains[i];
      if (!grain) continue;
      const pose = grainAt(grain, grainTime, strength, gravity / (style.grainSpeedScale * style.grainSpeedScale), this.grainPose);
      const size = 0.025 * grain.bulk * (0.55 + 0.6 * strength) * style.grainSizeScale * visibility;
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
  const strength = useMemo(() => (drop ? impactStrength(objectOf(drop), drop.heightM, labStore.getState().world) : 0), [drop]);

  useFrame(() => {
    const { world } = labStore.getState();
    const now = labStore.now();
    const landsAtS = drop ? momentAt(drop, world, now).landsAtS : null;
    meshes.update(drop?.x ?? 0, landsAtS === null ? -1 : now - landsAtS, strength, world.gravity, visibility, world.id, landingStyleFor(world));
  });

  return <primitive object={meshes.root} />;
}
