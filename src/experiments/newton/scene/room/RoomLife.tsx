/**
 * Gentle ambient life inside and just outside Newton's 1666 room:
 * - an undyed linen curtain tucked behind the window's back jamb (z <= -0.88), breathing softly in a draft;
 * - sparse dust motes drifting lazily in the dim air outside the central light plane;
 * - a few sunlit pollen specks outside the shuttered window.
 * Runs on elapsed real time with zero React state per frame and zero allocations in `useFrame`.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { DoubleSide, DynamicDrawUsage, InstancedMesh, Matrix4, PlaneGeometry, type BufferAttribute } from 'three';
import { createRandom } from '../../../../scene/random';
import { HOLE } from '../../layout';
import { CURTAIN, ROOM_COLORS } from './roomConstants';

/** Number of ambient dust motes inside the dim room (away from z in [-0.8, 0.8]). */
const INDOOR_MOTES = 34;
/** Number of warm sunlit specks floating right outside the left shutter window. */
const OUTDOOR_MOTES = 18;

/** Seeded particle motion descriptor. */
interface Mote {
  x: number;
  y: number;
  z: number;
  ax: number;
  ay: number;
  az: number;
  fx: number;
  fy: number;
  fz: number;
  phase: number;
  scale: number;
}

/** Generates deterministic drifting motes outside the central light path. */
function makeIndoorMotes(): Mote[] {
  const rand = createRandom(166602);
  const out: Mote[] = [];
  for (let i = 0; i < INDOOR_MOTES; i++) {
    // Place motes safely in the back region (z < -0.95) or near the front open edge (z > 0.95).
    const inBack = i < 24;
    const z = inBack ? -2.85 + rand() * 1.85 : 0.95 + rand() * 1.25;
    out.push({
      x: -5.2 + rand() * 10.4,
      y: 0.7 + rand() * 6.0,
      z,
      ax: 0.14 + rand() * 0.22,
      ay: 0.10 + rand() * 0.16,
      az: 0.08 + rand() * 0.14,
      fx: 0.22 + rand() * 0.28,
      fy: 0.17 + rand() * 0.22,
      fz: 0.19 + rand() * 0.25,
      phase: rand() * Math.PI * 2,
      scale: 0.01 + rand() * 0.008,
    });
  }
  return out;
}

/** Generates deterministic sunlit dust specks drifting just outside the shuttered window. */
function makeOutdoorMotes(): Mote[] {
  const rand = createRandom(166603);
  const out: Mote[] = [];
  for (let i = 0; i < OUTDOOR_MOTES; i++) {
    out.push({
      x: -7.5 + rand() * 1.0,
      y: HOLE.y - 1.8 + rand() * 2.8,
      z: -1.15 + rand() * 1.6,
      ax: 0.14 + rand() * 0.18,
      ay: 0.10 + rand() * 0.14,
      az: 0.12 + rand() * 0.16,
      fx: 0.28 + rand() * 0.24,
      fy: 0.2 + rand() * 0.18,
      fz: 0.24 + rand() * 0.22,
      phase: rand() * Math.PI * 2,
      scale: 0.011 + rand() * 0.009,
    });
  }
  return out;
}

/** Renders the breathing linen curtain and drifting ambient dust motes. */
export function RoomLife() {
  const curtainRef = useRef<PlaneGeometry | null>(null);
  const indoorRef = useRef<InstancedMesh | null>(null);
  const outdoorRef = useRef<InstancedMesh | null>(null);
  const timeRef = useRef(0);

  const indoorMotes = useMemo(() => makeIndoorMotes(), []);
  const outdoorMotes = useMemo(() => makeOutdoorMotes(), []);
  const dummy = useMemo(() => new Matrix4(), []);

  // Store rest positions of the curtain vertices once so we deform relative to rest with zero drift.
  const curtainBase = useMemo(() => {
    const geo = new PlaneGeometry(CURTAIN.width, CURTAIN.height, 8, 18);
    // Shift so top edge sits at y = 0 and drapes downward.
    geo.translate(0, -CURTAIN.height / 2, 0);
    // Add gentle vertical fabric pleats along X.
    const pos = geo.getAttribute('position') as BufferAttribute;
    const base = new Float32Array(pos.array.length);
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const drop = Math.min(1, Math.max(0, -py / CURTAIN.height));
      // Subtle gathering pinch halfway down (tied back feel).
      const pinch = 1 - 0.34 * Math.exp(-Math.pow((drop - 0.56) * 4.2, 2));
      const x = px * pinch;
      const pleat = Math.sin((px / CURTAIN.width) * Math.PI * 5.0) * 0.032 * (0.35 + 0.65 * drop);
      pos.setXYZ(i, x, py, pleat);
    }
    base.set(pos.array);
    pos.setUsage(DynamicDrawUsage);
    geo.computeVertexNormals();
    return { geo, base };
  }, []);

  useEffect(() => {
    curtainRef.current = curtainBase.geo;
    return () => {
      curtainBase.geo.dispose();
    };
  }, [curtainBase]);

  // Respect prefers-reduced-motion cleanly.
  const reduced = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  useFrame((_, rawDelta) => {
    const delta = Math.min(0.1, rawDelta);
    const scale = reduced ? 0.25 : 1;
    timeRef.current += delta;
    const t = timeRef.current;

    // 1. Curtain breathing gently with unrelated sine periods.
    const geo = curtainRef.current;
    if (geo) {
      const pos = geo.getAttribute('position') as BufferAttribute;
      const arr = pos.array as Float32Array;
      const base = curtainBase.base;
      const breath = (Math.sin(t * 0.62) * 0.65 + Math.sin(t * 1.13 + 1.4) * 0.35) * scale;
      for (let i = 0; i < pos.count; i++) {
        const idx = i * 3;
        const py = base[idx + 1] ?? 0;
        const px = base[idx] ?? 0;
        const pz = base[idx + 2] ?? 0;
        const drop = Math.min(1, Math.max(0, -py / CURTAIN.height));
        const sway = drop * drop;
        const ripple = Math.sin(t * 1.4 + py * 2.1 + px * 4.5) * 0.012 * sway * scale;
        arr[idx] = px + breath * 0.025 * sway;
        arr[idx + 2] = pz + breath * 0.068 * sway + ripple;
      }
      pos.needsUpdate = true;
    }

    // 2. Indoor ambient dust motes outside the light plane.
    const inMesh = indoorRef.current;
    if (inMesh) {
      for (let i = 0; i < indoorMotes.length; i++) {
        const m = indoorMotes[i];
        if (!m) continue;
        const x = m.x + Math.sin(t * m.fx + m.phase) * m.ax * scale;
        const y = m.y + Math.sin(t * m.fy + m.phase * 1.3) * m.ay * scale;
        const z = m.z + Math.cos(t * m.fz + m.phase * 0.7) * m.az * scale;
        dummy.makeScale(m.scale, m.scale, m.scale);
        dummy.setPosition(x, y, z);
        inMesh.setMatrixAt(i, dummy);
      }
      inMesh.instanceMatrix.needsUpdate = true;
    }

    // 3. Sunlit pollen/dust specks outside the left window.
    const outMesh = outdoorRef.current;
    if (outMesh) {
      for (let i = 0; i < outdoorMotes.length; i++) {
        const m = outdoorMotes[i];
        if (!m) continue;
        const x = m.x + Math.sin(t * m.fx + m.phase) * m.ax * scale;
        const y = m.y + Math.cos(t * m.fy + m.phase * 1.1) * m.ay * scale;
        const z = m.z + Math.sin(t * m.fz + m.phase * 0.9) * m.az * scale;
        dummy.makeScale(m.scale, m.scale, m.scale);
        dummy.setPosition(x, y, z);
        outMesh.setMatrixAt(i, dummy);
      }
      outMesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group name="room-life">
      {/* Tied-back undyed linen curtain on the back edge of the window (well behind z = -0.88) */}
      <group position={[CURTAIN.x, CURTAIN.topY, CURTAIN.z]} rotation={[0, Math.PI / 2, 0]}>
        {/* Thin dark iron rod bracket holding the curtain */}
        <mesh position={[0, 0.02, -0.02]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.02, 0.02, CURTAIN.width + 0.16, 8]} />
          <meshStandardMaterial color="#3c3834" roughness={0.55} metalness={0.8} />
        </mesh>
        <mesh geometry={curtainBase.geo} castShadow receiveShadow>
          <meshStandardMaterial
            color={ROOM_COLORS.curtain}
            roughness={0.94}
            side={DoubleSide}
          />
        </mesh>
      </group>

      {/* Sparse dim indoor dust motes outside the central light path */}
      <instancedMesh ref={indoorRef} args={[undefined, undefined, INDOOR_MOTES]} frustumCulled={false}>
        <sphereGeometry args={[1, 6, 5]} />
        <meshBasicMaterial color="#e8d8ba" transparent opacity={0.16} depthWrite={false} />
      </instancedMesh>

      {/* Sunlit warm dust motes drifting right outside the shutter */}
      <instancedMesh ref={outdoorRef} args={[undefined, undefined, OUTDOOR_MOTES]} frustumCulled={false}>
        <sphereGeometry args={[1, 6, 5]} />
        <meshBasicMaterial color="#fff0c8" transparent opacity={0.28} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}
