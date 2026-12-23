/** Faint streaks of air above a fast falling object. Their length and strength follow its speed from the physics. */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, Float32BufferAttribute } from 'three';
import { SKY } from '../../../../scene/look';
import { metresToUnits } from '../../layout';
import { OBJECTS, momentAt } from '../../physics';
import { labStore } from '../../state/labStore';
import type { Lane } from '../../types';

/** Speeds (m/s) at which streaks begin to show and are strongest. */
const SLOW = 7;
const FAST = 26;
/** A streak covers the way the object travelled in this many lab seconds. */
const TRAIL_S = 0.13;
const OPACITY = 0.34;
/** Seconds a streak needs to vanish after landing. */
const END_S = 0.12;
/** Sideways place, width (parts of the radius) and relative length of each streak. */
const STREAKS = [
  [-0.82, 0.05, 0.7],
  [-0.36, 0.035, 1],
  [0.12, 0.05, 0.85],
  [0.55, 0.035, 1.1],
  [0.86, 0.05, 0.6],
] as const;

/** A unit ribbon standing on y = 0, strongest at its foot and gone at its top. */
function createRibbon(): PlaneGeometry {
  const ribbon = new PlaneGeometry(1, 1, 1, 4);
  ribbon.translate(0, 0.5, 0);
  const at = ribbon.getAttribute('position');
  const colours: number[] = [];
  for (let i = 0; i < at.count; i += 1) colours.push(1, 1, 1, (1 - at.getY(i)) ** 1.5);
  ribbon.setAttribute('color', new Float32BufferAttribute(colours, 4));
  return ribbon;
}

/** The streaks of one lane: a few ribbons that turn towards the camera. */
class StreakMeshes {
  readonly group = new Group();
  private readonly ribbon = createRibbon();
  private readonly material = new MeshBasicMaterial({ color: SKY.sunGlow, vertexColors: true, transparent: true, depthWrite: false });

  constructor(private readonly lane: Lane) {
    for (let i = 0; i < STREAKS.length; i += 1) {
      const mesh = new Mesh(this.ribbon, this.material);
      mesh.raycast = () => undefined;
      mesh.renderOrder = 4;
      this.group.add(mesh);
    }
    this.group.visible = false;
  }

  /** Places the streaks for the present lab time, turned towards a camera at (cameraX, cameraZ). */
  update(cameraX: number, cameraZ: number): void {
    const { group } = this;
    const { bodies, world } = labStore.getState();
    const body = bodies[this.lane];
    const now = labStore.now();
    const { landsAtS } = momentAt(body, world, now);
    const over = landsAtS === null ? 1 : (now - landsAtS) / END_S;
    group.visible = false;
    if (landsAtS === null || over >= 1) return;
    // After the landing the last falling moment is used while the streaks run out.
    const moment = momentAt(body, world, Math.min(now, landsAtS - 1e-6));
    const force = Math.min(1, Math.max(0, (moment.speedMps - SLOW) / (FAST - SLOW)));
    if (force === 0) return;
    group.visible = true;
    this.material.opacity = OPACITY * force * (1 - Math.max(0, over));
    const radius = OBJECTS[body.objectId].displayRadius;
    const length = metresToUnits(Math.min(moment.speedMps * TRAIL_S, body.heightM - moment.heightM));
    group.position.set(body.x, metresToUnits(moment.heightM) + radius, 0);
    group.rotation.y = Math.atan2(cameraX - body.x, cameraZ);
    STREAKS.forEach(([side, width, share], i) => {
      const streak = group.children[i];
      // Each streak starts at the upper edge of the round outline.
      streak?.position.set(side * radius, radius * Math.sqrt(1 - side * side) * 0.9, 0);
      streak?.scale.set(width * radius * 1.6, Math.max(0.001, length * share), 1);
    });
  }

  /** Frees geometry and material. */
  dispose(): void {
    this.ribbon.dispose();
    this.material.dispose();
  }
}

/** Streaks of the object in one lane. */
export function SpeedStreaks({ lane }: { lane: Lane }) {
  const streaks = useMemo(() => new StreakMeshes(lane), [lane]);
  useEffect(() => () => streaks.dispose(), [streaks]);
  useFrame(({ camera }) => streaks.update(camera.position.x, camera.position.z));
  return <primitive object={streaks.group} />;
}
