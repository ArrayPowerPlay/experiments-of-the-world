/**
 * Draws the caravan on the road and keeps it in the middle between the two cities while Alexandria is moved.
 * Heads/necks, tails and loads sway gently in real time, each animal on its own rhythm; feet stay grounded.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { MeshStandardMaterial, type Group, type Mesh } from 'three';
import { MATERIALS } from '../../../../scene/look';
import { EARTH_RADIUS, SYENE } from '../../layout';
import { prefersCalm, view } from '../hands/hands';
import { buildCaravanParts, caravanMotionAt, caravanX, createCaravanMotion } from './caravan';
import { groundY, ROAD, sandOffset } from './earthShape';

/** Longest frame step counted for real-time idle motion, seconds. */
const LONGEST_FRAME = 0.1;

/** Static grounded bodies plus three sets of pivoted head/tail/load meshes sharing one material. */
export function Caravan() {
  const group = useRef<Group>(null);
  const heads = useRef<(Mesh | null)[]>([null, null, null]);
  const tails = useRef<(Mesh | null)[]>([null, null, null]);
  const loads = useRef<(Mesh | null)[]>([null, null, null]);
  const anim = useRef({ time: 0, motion: createCaravanMotion() });

  const parts = useMemo(() => buildCaravanParts(), []);
  const material = useMemo(() => new MeshStandardMaterial({ ...MATERIALS.rope, color: '#ffffff', vertexColors: true }), []);

  useEffect(() => () => {
    parts.body.dispose();
    for (const camel of parts.camels) {
      camel.head.dispose();
      camel.tail.dispose();
      camel.load.dispose();
    }
    material.dispose();
  }, [parts, material]);

  useFrame((_, deltaS) => {
    if (!group.current) return;
    const x = caravanX(view.distanceStadia);
    group.current.position.set(x, groundY(x) + sandOffset(x, ROAD.z), ROAD.z);
    group.current.rotation.z = Math.asin((SYENE.x - x) / EARTH_RADIUS);

    const state = anim.current;
    state.time += Math.min(deltaS, LONGEST_FRAME);
    caravanMotionAt(state.time, prefersCalm(), state.motion);
    for (let i = 0; i < 3; i++) {
      const m = state.motion.camels[i]!;
      const head = heads.current[i];
      if (head) {
        head.rotation.z = m.headPitch;
        head.rotation.y = m.headYaw;
      }
      const tail = tails.current[i];
      if (tail) tail.rotation.x = m.tailSway;
      const load = loads.current[i];
      if (load) load.rotation.x = m.loadRoll;
    }
  });

  return (
    <group ref={group} name="caravan">
      <mesh geometry={parts.body} material={material} castShadow receiveShadow />
      {parts.camels.map((camel, i) => (
        <group key={i}>
          <mesh
            ref={(el) => { heads.current[i] = el; }}
            geometry={camel.head}
            material={material}
            position={[camel.headPivot[0], camel.headPivot[1], camel.headPivot[2]]}
            castShadow
            receiveShadow
          />
          <mesh
            ref={(el) => { tails.current[i] = el; }}
            geometry={camel.tail}
            material={material}
            position={[camel.tailPivot[0], camel.tailPivot[1], camel.tailPivot[2]]}
            castShadow
            receiveShadow
          />
          <mesh
            ref={(el) => { loads.current[i] = el; }}
            geometry={camel.load}
            material={material}
            position={[camel.loadPivot[0], camel.loadPivot[1], camel.loadPivot[2]]}
            castShadow
            receiveShadow
          />
        </group>
      ))}
    </group>
  );
}
