/**
 * Idle living motion in the Mendel monastery garden driven by real time (never frozen when
 * the lab clock slows or pauses): sunlit golden pollen motes drifting through the warm air,
 * and two tiny fluttering white butterflies meandering safely above the back monastery wall.
 * Uses non-looping sine sums so no seam ever shows. Respects `prefers-reduced-motion`.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Color, InstancedMesh, Matrix4, Object3D, type Group } from 'three';
import { createRandom } from '../../../../scene/random';

const MOTE_COUNT = 54;
const dummy = new Object3D();
const tempColor = new Color();

interface MoteSeed {
  x: number;
  y: number;
  z: number;
  speed: number;
  phase: number;
  radius: number;
  scale: number;
}

/** Checks `prefers-reduced-motion` without forcing React state. */
function isReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** A tiny cream-white garden butterfly with two hinged flapping wings. */
function Butterfly({
  groupRef,
  leftWingRef,
  rightWingRef,
}: {
  groupRef: React.RefObject<Group | null>;
  leftWingRef: React.RefObject<Group | null>;
  rightWingRef: React.RefObject<Group | null>;
}) {
  return (
    <group ref={groupRef}>
      <mesh>
        <capsuleGeometry args={[0.012, 0.06, 4, 6]} />
        <meshStandardMaterial color="#4b3f35" roughness={0.85} />
      </mesh>
      <group ref={leftWingRef} position={[0, 0, 0]}>
        <mesh position={[-0.065, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0.25]}>
          <circleGeometry args={[0.065, 10]} />
          <meshStandardMaterial color="#f5f0df" emissive="#ffeec7" emissiveIntensity={0.2} roughness={0.65} side={2} />
        </mesh>
        <mesh position={[-0.045, 0.01, -0.048]} rotation={[-Math.PI / 2, 0, -0.35]}>
          <circleGeometry args={[0.042, 8]} />
          <meshStandardMaterial color="#ede4cb" emissive="#ffeec7" emissiveIntensity={0.18} roughness={0.65} side={2} />
        </mesh>
      </group>
      <group ref={rightWingRef} position={[0, 0, 0]}>
        <mesh position={[0.065, 0.015, 0]} rotation={[-Math.PI / 2, 0, -0.25]}>
          <circleGeometry args={[0.065, 10]} />
          <meshStandardMaterial color="#f5f0df" emissive="#ffeec7" emissiveIntensity={0.2} roughness={0.65} side={2} />
        </mesh>
        <mesh position={[0.045, 0.01, -0.048]} rotation={[-Math.PI / 2, 0, 0.35]}>
          <circleGeometry args={[0.042, 8]} />
          <meshStandardMaterial color="#ede4cb" emissive="#ffeec7" emissiveIntensity={0.18} roughness={0.65} side={2} />
        </mesh>
      </group>
    </group>
  );
}

/** Sunlit drifting pollen motes and two fluttering butterflies above the monastery wall. */
export function GardenLife() {
  const motesRef = useRef<InstancedMesh>(null);
  const b1Ref = useRef<Group>(null);
  const b1L = useRef<Group>(null);
  const b1R = useRef<Group>(null);
  const b2Ref = useRef<Group>(null);
  const b2L = useRef<Group>(null);
  const b2R = useRef<Group>(null);
  const clockRef = useRef(0);

  const motes = useMemo<MoteSeed[]>(() => {
    const rng = createRandom(1865);
    const list: MoteSeed[] = [];
    for (let i = 0; i < MOTE_COUNT; i += 1) {
      list.push({
        x: (rng() - 0.5) * 9.0,
        y: 0.45 + rng() * 2.5,
        z: -2.4 + rng() * 4.8,
        speed: 0.3 + rng() * 0.45,
        phase: rng() * Math.PI * 2,
        radius: 0.14 + rng() * 0.28,
        scale: 0.018 + rng() * 0.018,
      });
    }
    return list;
  }, []);

  useEffect(() => {
    const mesh = motesRef.current;
    if (!mesh) return;
    const mat = new Matrix4();
    for (let i = 0; i < MOTE_COUNT; i += 1) {
      const m = motes[i];
      if (!m) continue;
      tempColor.setHSL(0.12 + (i % 5) * 0.008, 0.78, 0.76);
      mesh.setColorAt(i, tempColor);
      mat.makeTranslation(m.x, m.y, m.z);
      mesh.setMatrixAt(i, mat);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [motes]);

  useFrame((_, deltaS) => {
    const calm = isReducedMotion();
    const step = calm ? deltaS * 0.25 : deltaS;
    clockRef.current += Math.min(0.1, step);
    const t = clockRef.current;

    const mesh = motesRef.current;
    if (mesh) {
      for (let i = 0; i < MOTE_COUNT; i += 1) {
        const m = motes[i];
        if (!m) continue;
        const x = m.x + Math.sin(t * m.speed + m.phase) * m.radius;
        const y = m.y + Math.sin(t * m.speed * 0.63 + m.phase * 1.7) * 0.14;
        const z = m.z + Math.cos(t * m.speed * 0.81 + m.phase * 0.9) * m.radius;
        const pulse = 0.8 + 0.35 * Math.sin(t * 2.1 + m.phase);
        dummy.position.set(x, y, z);
        dummy.scale.setScalar(m.scale * pulse);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }

    // Butterfly 1: gentle figure-eight meandering high above the back wall.
    if (b1Ref.current && b1L.current && b1R.current) {
      const bx = -1.6 + Math.sin(t * 0.37) * 2.2 + Math.sin(t * 0.91) * 0.35;
      const by = 2.65 + Math.sin(t * 0.73) * 0.26;
      const bz = -2.45 + Math.cos(t * 0.29) * 0.55;
      const nx = -1.6 + Math.sin((t + 0.08) * 0.37) * 2.2;
      b1Ref.current.position.set(bx, by, bz);
      b1Ref.current.rotation.y = Math.atan2(nx - bx, 0.05);
      const flap = calm ? 0.35 : Math.sin(t * 14.5) * 0.85;
      b1L.current.rotation.z = flap;
      b1R.current.rotation.z = -flap;
    }

    // Butterfly 2: smaller companion meandering right of the arch.
    if (b2Ref.current && b2L.current && b2R.current) {
      const bx = 2.1 + Math.cos(t * 0.31 + 1.4) * 1.7;
      const by = 2.38 + Math.sin(t * 0.83 + 2.1) * 0.22;
      const bz = -2.35 + Math.sin(t * 0.41 + 0.7) * 0.5;
      const nx = 2.1 + Math.cos((t + 0.08) * 0.31 + 1.4) * 1.7;
      b2Ref.current.position.set(bx, by, bz);
      b2Ref.current.rotation.y = Math.atan2(nx - bx, 0.05);
      b2Ref.current.scale.setScalar(0.86);
      const flap = calm ? 0.35 : Math.sin(t * 16.2 + 1.2) * 0.82;
      b2L.current.rotation.z = flap;
      b2R.current.rotation.z = -flap;
    }
  });

  return (
    <group name="garden-life">
      <instancedMesh ref={motesRef} args={[undefined, undefined, MOTE_COUNT]}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial color="#ffe599" transparent opacity={0.58} depthWrite={false} />
      </instancedMesh>
      <Butterfly groupRef={b1Ref} leftWingRef={b1L} rightWingRef={b1R} />
      <Butterfly groupRef={b2Ref} leftWingRef={b2L} rightWingRef={b2R} />
    </group>
  );
}
