/** What flies when a rope parts: a short flash at the cut and loose fibres. All of it is a function of the lab time since the cut. */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import {
  AdditiveBlending, Color, CylinderGeometry, DataTexture, Group, InstancedMesh, LinearFilter, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, Sprite, SpriteMaterial,
} from 'three';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { LANE_X } from '../../layout';
import { labStore } from '../../state/labStore';
import type { Lane } from '../../types';
import { LANES, ropeLength, ropeTopY, ropeTracker, swipe } from './rigCore';

const FIBRES = 22;
/** Seconds until the fibres have faded, and until the flash is gone. */
const FIBRE_LIFE_S = 1.3;
const FLASH_LIFE_S = 0.13;
/** Air stops a fibre's throw at this rate (1/s); then it sinks at this speed (units/s). */
const FIBRE_DRAG = 5;
const FIBRE_SINK = 1.1;

/** Soft round glow with four fine rays, 64 x 64 px. */
function flashTexture(): DataTexture {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const x = ((i % size) + 0.5) / (size / 2) - 1;
    const y = (Math.floor(i / size) + 0.5) / (size / 2) - 1;
    const r = Math.hypot(x, y);
    const edge = Math.max(0, 1 - r);
    const rays = Math.exp(-Math.abs(x * y) * 90) * edge;
    data.fill(Math.round(255 * Math.min(1, edge ** 4 + rays * edge * 0.8)), i * 4, i * 4 + 4);
  }
  const texture = new DataTexture(data, size, size);
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** The effect of one lane. */
class LaneSparks {
  readonly group = new Group();
  private readonly fibres: InstancedMesh<CylinderGeometry, MeshStandardMaterial>;
  private readonly flash: Sprite;
  private readonly dummy = new Object3D();
  private readonly lane: Lane;

  /** Builds the flash and the fibres of `lane`. */
  constructor(lane: Lane) {
    this.lane = lane;
    this.fibres = new InstancedMesh(new CylinderGeometry(0.0045, 0.002, 0.1, 4), new MeshStandardMaterial({ ...MATERIALS.rope, color: PALETTE.woodLight }), FIBRES);
    this.fibres.frustumCulled = false;
    this.flash = new Sprite(new SpriteMaterial({
      map: flashTexture(), color: new Color(PALETTE.highlight), blending: AdditiveBlending, transparent: true, depthWrite: false,
    }));
    this.group.add(this.fibres, this.flash);
  }

  /** Places everything for lab time `nowS`. */
  update(nowS: number): void {
    const rope = ropeTracker.ropes[this.lane];
    const t = nowS - rope.atS;
    const waiting = swipe.isPending(this.lane);
    const isFlying = rope.state === 'cut' && t >= 0 && t < FIBRE_LIFE_S;
    this.group.visible = isFlying || waiting;
    if (!this.group.visible) return;
    const cutY = ropeTopY(this.lane) - ropeLength(this.lane) * rope.fraction;
    // The flash appears at once, also while the cut waits a moment for the second rope.
    const shine = waiting ? 0.7 : Math.max(0, 1 - t / FLASH_LIFE_S);
    this.flash.visible = shine > 0;
    this.flash.position.set(LANE_X[this.lane], cutY, 0.1);
    this.flash.scale.setScalar(0.45 + 0.5 * (1 - shine));
    this.flash.material.opacity = shine;
    this.fibres.visible = isFlying;
    if (!isFlying) return;
    for (let i = 0; i < FIBRES; i++) {
      // Fixed pseudo-random numbers per fibre: the same cut always looks the same at the same moment.
      const a = (i * 0.618 + 0.13) % 1;
      const b = (i * 0.755 + 0.41) % 1;
      const c = (i * 0.569 + 0.77) % 1;
      const thrown = (1 - Math.exp(-FIBRE_DRAG * t)) / FIBRE_DRAG;
      const sunk = FIBRE_SINK * (t - (1 - Math.exp(-3 * t)) / 3);
      this.dummy.position.set(
        LANE_X[this.lane] + thrown * (rope.side * (0.4 + 3 * a) + (b - 0.5) * 2.4) + 0.04 * Math.sin(6 * t + i),
        cutY + thrown * (c * 4.4 - 1.2) - sunk,
        thrown * (b * 3.4 - 1.1),
      );
      this.dummy.rotation.set(a * 6 + t * (4 + 8 * b), b * 6 + t * 3, c * 6 + t * (6 * a - 3));
      this.dummy.scale.setScalar((0.6 + 0.8 * c) * Math.min(1, (FIBRE_LIFE_S - t) / 0.5));
      this.dummy.updateMatrix();
      this.fibres.setMatrixAt(i, this.dummy.matrix);
    }
    this.fibres.instanceMatrix.needsUpdate = true;
  }

  /** Frees everything on the graphics card. */
  dispose(): void {
    this.fibres.geometry.dispose();
    this.fibres.material.dispose();
    this.fibres.dispose();
    (this.flash.material as SpriteMaterial | MeshBasicMaterial).map?.dispose();
    this.flash.material.dispose();
  }
}

/** Flash and fibres of both ropes. */
export function CutSparks() {
  const sparks = useMemo(() => LANES.map((lane) => new LaneSparks(lane)), []);
  useEffect(() => () => sparks.forEach((spark) => spark.dispose()), [sparks]);
  useFrame(() => {
    const now = labStore.now();
    for (const spark of sparks) spark.update(now);
  });
  return sparks.map((spark, lane) => <primitive key={lane} object={spark.group} dispose={null} />);
}
