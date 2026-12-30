/**
 * Subtle real-time ambient life for the Edwardian laboratory diorama:
 * softly drifting warm dust motes sparkling in the lamp cone and a very faint
 * breathing amber glow inside the radium source barrel. Uses non-looping sine sums
 * and honours `prefers-reduced-motion`.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { InstancedMesh, Object3D } from 'three';
import { createRandom } from '../../../../scene/random';
import { AXIS_Y, SOURCE_POS } from '../../layout';
import { prefersCalm } from '../hands/hands';
import { LAB_LAYOUT } from './labLayout';

const MOTE_COUNT = 34;

interface DustSeed {
  x: number;
  y: number;
  z: number;
  speed: number;
  phase: number;
  scale: number;
}

/** Gently drifting dust motes and subtle radioactive slit pulse. */
export function LabLife() {
  const dustRef = useRef<InstancedMesh>(null);
  const glowRef = useRef<InstancedMesh>(null);
  const timeRef = useRef(0);
  const dummy = useMemo(() => new Object3D(), []);

  const motes = useMemo<DustSeed[]>(() => {
    const rng = createRandom(19096);
    return Array.from({ length: MOTE_COUNT }, () => ({
      x: (rng() - 0.5) * 8.2,
      y: 0.45 + rng() * 2.9,
      z: (rng() - 0.5) * 6.5,
      speed: 0.25 + rng() * 0.45,
      phase: rng() * Math.PI * 2,
      scale: 0.012 + rng() * 0.018,
    }));
  }, []);

  useEffect(() => {
    const dust = dustRef.current;
    const glow = glowRef.current;
    return () => {
      dust?.geometry.dispose();
      glow?.geometry.dispose();
    };
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(0.1, delta);
    const scale = prefersCalm() ? 0.22 : 1;
    timeRef.current += dt * scale;
    const t = timeRef.current;

    const dust = dustRef.current;
    if (dust) {
      for (let i = 0; i < MOTE_COUNT; i++) {
        const m = motes[i];
        if (!m) continue;
        const dx = Math.sin(t * m.speed * 0.71 + m.phase) * 0.16 + Math.sin(t * m.speed * 0.37 + m.phase * 1.7) * 0.09;
        const dy = Math.sin(t * m.speed * 0.53 + m.phase * 1.3) * 0.14;
        const dz = Math.cos(t * m.speed * 0.61 + m.phase * 0.9) * 0.14;
        const shimmer = 0.7 + 0.3 * Math.sin(t * 1.4 + m.phase * 2.1);
        dummy.position.set(m.x + dx, m.y + dy, m.z + dz);
        dummy.scale.setScalar(m.scale * shimmer);
        dummy.updateMatrix();
        dust.setMatrixAt(i, dummy.matrix);
      }
      dust.instanceMatrix.needsUpdate = true;
    }

    const glow = glowRef.current;
    if (glow) {
      const pulse = 1 + 0.16 * Math.sin(t * 2.1) + 0.08 * Math.sin(t * 3.37 + 1.1);
      dummy.position.set(SOURCE_POS[0] + 0.54, AXIS_Y, 0);
      dummy.scale.set(0.06, 0.09 * pulse, 0.09 * pulse);
      dummy.updateMatrix();
      glow.setMatrixAt(0, dummy.matrix);
      glow.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group name="rutherford-lab-life">
      <instancedMesh ref={dustRef} args={[undefined, undefined, MOTE_COUNT]} frustumCulled={false}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial color="#ffe5b8" transparent opacity={0.34} depthWrite={false} />
      </instancedMesh>
      <instancedMesh ref={glowRef} args={[undefined, undefined, 1]} frustumCulled={false}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshBasicMaterial
          color={LAB_LAYOUT.materials.radiumGlow}
          transparent
          opacity={0.42}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
}
