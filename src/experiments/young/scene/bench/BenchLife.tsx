/**
 * Subtle ambient life above the Young optical bench: warm golden dust motes drifting slowly
 * through the workshop air. Kept clear of the viewing screen face so they never muddy the fringes.
 * Driven by non-periodic sums of sines with zero allocations inside `useFrame`, and softened
 * when `prefers-reduced-motion` is enabled.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { InstancedMesh, MeshBasicMaterial, Object3D, SphereGeometry } from 'three';
import { SCREEN_X, SOURCE_X } from '../../layout';
import { BENCH_LAYOUT } from './benchLayout';

/** Number of drifting golden workshop motes. */
const MOTE_COUNT = 44;

/** Precomputed deterministic mote seed parameters. */
interface MoteSpec {
  baseX: number;
  baseY: number;
  baseZ: number;
  scale: number;
  freqX: number;
  freqY: number;
  freqZ: number;
  phaseX: number;
  phaseY: number;
  phaseZ: number;
  ampX: number;
  ampY: number;
  ampZ: number;
}

/** Deterministic PRNG (mulberry32). */
function makeRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Generates deterministic mote specs kept well clear of the viewing screen face. */
function createMotes(): MoteSpec[] {
  const rng = makeRng(180199);
  const xMin = SOURCE_X - 0.5;
  const xMax = SCREEN_X - 1.3;
  const list: MoteSpec[] = [];
  for (let i = 0; i < MOTE_COUNT; i++) {
    list.push({
      baseX: xMin + rng() * (xMax - xMin),
      baseY: 0.72 + rng() * 2.75,
      baseZ: -2.2 + rng() * 4.4,
      scale: 0.011 + rng() * 0.015,
      freqX: 0.16 + rng() * 0.23,
      freqY: 0.13 + rng() * 0.19,
      freqZ: 0.19 + rng() * 0.21,
      phaseX: rng() * Math.PI * 2,
      phaseY: rng() * Math.PI * 2,
      phaseZ: rng() * Math.PI * 2,
      ampX: 0.18 + rng() * 0.22,
      ampY: 0.12 + rng() * 0.18,
      ampZ: 0.14 + rng() * 0.2,
    });
  }
  return list;
}

/** Renders quietly drifting golden dust motes in the warm air above the optical bench. */
export function BenchLife() {
  const meshRef = useRef<InstancedMesh>(null);
  const elapsedRef = useRef(0);
  const reducedMotionRef = useRef(false);

  const motes = useMemo(() => createMotes(), []);
  const dummy = useMemo(() => new Object3D(), []);
  const geometry = useMemo(() => new SphereGeometry(1, 6, 5), []);
  const material = useMemo(
    () =>
      new MeshBasicMaterial({
        color: BENCH_LAYOUT.colors.brass,
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
      }),
    [],
  );

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      reducedMotionRef.current = query.matches;
    };
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const clamped = Math.min(delta, 0.1);
    elapsedRef.current += clamped;
    const t = elapsedRef.current;
    const motionScale = reducedMotionRef.current ? 0.25 : 1;

    for (let i = 0; i < MOTE_COUNT; i++) {
      const m = motes[i];
      if (!m) continue;
      const dx = (Math.sin(t * m.freqX + m.phaseX) + 0.45 * Math.sin(t * m.freqX * 1.73 + m.phaseZ)) * m.ampX * motionScale;
      const dy = (Math.sin(t * m.freqY + m.phaseY) + 0.35 * Math.cos(t * m.freqY * 1.41 + m.phaseX)) * m.ampY * motionScale;
      const dz = (Math.cos(t * m.freqZ + m.phaseZ) + 0.4 * Math.sin(t * m.freqZ * 1.61 + m.phaseY)) * m.ampZ * motionScale;
      dummy.position.set(m.baseX + dx, m.baseY + dy, m.baseZ + dz);
      const pulse = 0.85 + 0.15 * Math.sin(t * (0.6 + m.freqY * 2) + m.phaseY);
      dummy.scale.setScalar(m.scale * pulse);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={meshRef} name="bench-dust-motes" args={[geometry, material, MOTE_COUNT]} frustumCulled={false} />;
}
