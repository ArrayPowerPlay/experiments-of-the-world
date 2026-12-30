/**
 * Golden animated pollination arc sweeping from `FLOWER_A_POS` to `FLOWER_B_POS` using
 * `pollenProgress(elapsedS)` from `physics/glide.ts`. Before the visitor's first cross,
 * a subtle shimmering dotted arc invites brushing pollen between the two pea flowers.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  CatmullRomCurve3,
  InstancedMesh,
  Object3D,
  TubeGeometry,
  Vector3,
  type Mesh,
} from 'three';
import { FLOWER_A_POS, FLOWER_B_POS, POLLEN_ARC_DURATION_S } from '../../layout';
import { pollenProgress } from '../../physics/glide';
import { mendelStore, useMendel } from '../../state/mendelStore';

const GRAIN_COUNT = 22;
const dummy = new Object3D();

/** Animated golden pollen stream and soft invitation arc between both parent flowers. */
export function PollenArc() {
  const crossed = useMendel((s) => s.crossed);
  const grainsRef = useRef<InstancedMesh>(null);
  const leadRef = useRef<Mesh>(null);
  const hintRef = useRef<Mesh>(null);
  const clockRef = useRef(0);

  const curve = useMemo(() => {
    const start = new Vector3(...FLOWER_A_POS);
    const end = new Vector3(...FLOWER_B_POS);
    const mid = new Vector3(
      (start.x + end.x) * 0.5,
      Math.max(start.y, end.y) + 1.05,
      (start.z + end.z) * 0.5 + 0.55,
    );
    return new CatmullRomCurve3([start, mid, end]);
  }, []);

  const hintGeom = useMemo(() => new TubeGeometry(curve, 36, 0.014, 6, false), [curve]);
  useEffect(() => () => hintGeom.dispose(), [hintGeom]);

  const tempPos = useMemo(() => new Vector3(), []);

  useFrame((_, deltaS) => {
    clockRef.current += Math.min(0.1, deltaS);
    const tReal = clockRef.current;

    const state = mendelStore.getState();
    const elapsed = state.pollinateAt !== null ? mendelStore.now() - state.pollinateAt : -1;
    const isSweeping = elapsed >= 0 && elapsed <= POLLEN_ARC_DURATION_S + 0.5;

    // Gentle shimmer arc hint before first cross.
    if (hintRef.current) {
      const mat = hintRef.current.material;
      if ('opacity' in mat && typeof mat.opacity === 'number') {
        const base = !crossed ? 0.24 + Math.sin(tReal * 2.4) * 0.1 : 0.0;
        mat.opacity = isSweeping ? 0.32 : base;
      }
      hintRef.current.visible = !crossed || isSweeping;
    }

    // Golden leading swirl spark.
    if (leadRef.current) {
      if (isSweeping) {
        const p = pollenProgress(elapsed);
        curve.getPointAt(Math.min(1, Math.max(0, p)), tempPos);
        leadRef.current.position.copy(tempPos);
        const fade = p < 0.08 ? p / 0.08 : p > 0.9 ? (1 - p) / 0.1 : 1;
        leadRef.current.scale.setScalar(0.12 * Math.max(0.01, fade));
        leadRef.current.visible = p > 0 && p < 1;
      } else {
        leadRef.current.visible = false;
      }
    }

    // Trailing golden pollen grains sweeping across the arc.
    const mesh = grainsRef.current;
    if (!mesh) return;
    if (!isSweeping) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    const head = pollenProgress(elapsed);
    for (let i = 0; i < GRAIN_COUNT; i += 1) {
      const lag = (i / GRAIN_COUNT) * 0.46;
      const gp = head - lag;
      if (gp <= 0 || gp >= 1) {
        dummy.scale.setScalar(0);
      } else {
        curve.getPointAt(gp, tempPos);
        const swirl = (i % 2 === 0 ? 1 : -1) * Math.sin(tReal * 7 + i * 1.1) * 0.08;
        dummy.position.set(
          tempPos.x,
          tempPos.y + swirl * 0.7,
          tempPos.z + Math.cos(tReal * 6 + i * 1.3) * 0.08,
        );
        const tailFade = (1 - i / GRAIN_COUNT) * Math.min(1, gp * 6) * Math.min(1, (1 - gp) * 6);
        dummy.scale.setScalar(0.042 * (0.4 + tailFade * 0.9));
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="pollen-arc">
      <mesh ref={hintRef} geometry={hintGeom}>
        <meshBasicMaterial color="#ffd966" transparent opacity={0.25} depthWrite={false} />
      </mesh>
      <mesh ref={leadRef} visible={false}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial
          color="#ffe066"
          emissive="#ffcf40"
          emissiveIntensity={1.1}
          roughness={0.35}
        />
      </mesh>
      <instancedMesh ref={grainsRef} args={[undefined, undefined, GRAIN_COUNT]} visible={false}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshBasicMaterial color="#ffd54f" transparent opacity={0.88} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}
