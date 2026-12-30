/**
 * Glowing alpha particle streaks rendered on the full lab bench when `zoomBlend < 0.98`:
 * shows a faint incoming aim guide line from the lead source to the gold foil, plus animated
 * luminous streaks shooting from `SOURCE_POS` through the collimator to `[FOIL_X, AXIS_Y, 0]`
 * and straight/deflecting/bouncing out to the curved zinc-sulfide detector ring.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { InstancedMesh, Object3D, Color } from 'three';
import { AXIS_Y, FOIL_X, MAX_TRACKS, SCREEN_RADIUS, SOURCE_POS } from '../../layout';
import { particleProgress } from '../../physics';
import type { ParticleTrack, ShownRutherfordSetup } from '../../types';
import { aimOffsetZ } from '../apparatus/AlphaSource';
import { LAB_LAYOUT } from '../lab/labLayout';

export interface ParticleBeamsProps {
  /** Spring-smoothed apparatus setup read inside `useFrame`. */
  setupRef: RefObject<ShownRutherfordSetup>;
  /** Reads the recent particle track list without triggering React re-renders. */
  getTracks: () => readonly ParticleTrack[];
  /** Reads the current lab clock time in seconds. */
  readTime: () => number;
}

/** Animated glowing alpha bullets and faint incoming guide beam across the lab bench. */
export function ParticleBeams({ setupRef, getTracks, readTime }: ParticleBeamsProps) {
  const bulletsRef = useRef<InstancedMesh>(null);
  const trailsRef = useRef<InstancedMesh>(null);
  const guideRef = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const color = useMemo(() => new Color(), []);

  useEffect(() => {
    const b = bulletsRef.current;
    const t = trailsRef.current;
    const g = guideRef.current;
    return () => {
      b?.geometry.dispose();
      t?.geometry.dispose();
      g?.geometry.dispose();
    };
  }, []);

  useFrame(() => {
    const zoom = setupRef.current.zoomBlend;
    const benchAlpha = Math.max(0, 1 - zoom * 1.35);

    const guide = guideRef.current;
    if (guide) {
      if (benchAlpha <= 0.02) {
        dummy.scale.setScalar(0);
      } else {
        const z = aimOffsetZ(setupRef.current.impactParam) * 0.4;
        const startX = SOURCE_POS[0] + 0.56;
        const len = FOIL_X - startX;
        dummy.position.set(startX + len / 2, AXIS_Y, z);
        dummy.rotation.set(0, 0, Math.PI / 2);
        dummy.scale.set(0.016, len, 0.016);
      }
      dummy.updateMatrix();
      guide.setMatrixAt(0, dummy.matrix);
      guide.instanceMatrix.needsUpdate = true;
    }

    const bullets = bulletsRef.current;
    const trails = trailsRef.current;
    if (!bullets || !trails) return;

    const tracks = getTracks();
    const now = readTime();
    const startX = SOURCE_POS[0] + 0.56;
    const incomingLen = FOIL_X - startX;
    const outgoingLen = SCREEN_RADIUS - 0.06;
    const totalLen = incomingLen + outgoingLen;
    const foilFrac = incomingLen / totalLen;

    for (let i = 0; i < MAX_TRACKS; i++) {
      if (i >= tracks.length || benchAlpha <= 0.02) {
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        bullets.setMatrixAt(i, dummy.matrix);
        trails.setMatrixAt(i, dummy.matrix);
        continue;
      }

      const tr = tracks[i];
      if (!tr) continue;
      const elapsed = now - tr.bornAt;
      const p = particleProgress(elapsed);
      const rad = (tr.angleDeg * Math.PI) / 180;
      const hex =
        tr.kind === 'backscatter'
          ? LAB_LAYOUT.materials.flashBackscatter
          : tr.kind === 'deflected'
            ? LAB_LAYOUT.materials.flashDeflected
            : LAB_LAYOUT.materials.flashStraight;

      // Bullet flying from source to foil, then deflecting to detector ring.
      if (elapsed >= 0 && p < 1) {
        let bx: number;
        let bz: number;
        let yaw = 0;
        if (p < foilFrac) {
          const u = p / foilFrac;
          bx = startX + incomingLen * u;
          bz = 0;
        } else {
          const u = (p - foilFrac) / (1 - foilFrac);
          bx = FOIL_X + Math.cos(rad) * outgoingLen * u;
          bz = Math.sin(rad) * outgoingLen * u;
          yaw = -rad;
        }
        dummy.position.set(bx, AXIS_Y, bz);
        dummy.rotation.set(0, yaw, Math.PI / 2);
        dummy.scale.set(0.055, 0.22, 0.055);
        dummy.updateMatrix();
        bullets.setMatrixAt(i, dummy.matrix);
        color.set(hex).multiplyScalar(1.4);
        bullets.setColorAt(i, color);
      } else {
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        bullets.setMatrixAt(i, dummy.matrix);
      }

      // Faint glowing scattered exit ray persisting briefly after impact.
      const fade = elapsed >= 0 && elapsed < 3.6 ? Math.max(0, 1 - elapsed / 3.6) * benchAlpha : 0;
      if (fade > 0.03 && p >= foilFrac) {
        const len = outgoingLen * Math.min(1, (p - foilFrac) / (1 - foilFrac));
        dummy.position.set(FOIL_X + Math.cos(rad) * (len / 2), AXIS_Y, Math.sin(rad) * (len / 2));
        dummy.rotation.set(0, -rad, Math.PI / 2);
        dummy.scale.set(0.015 * (0.4 + fade * 0.8), Math.max(0.01, len), 0.015 * (0.4 + fade * 0.8));
        dummy.updateMatrix();
        trails.setMatrixAt(i, dummy.matrix);
        color.set(hex).multiplyScalar(0.55 + fade * 0.75);
        trails.setColorAt(i, color);
      } else {
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        trails.setMatrixAt(i, dummy.matrix);
      }
    }

    bullets.instanceMatrix.needsUpdate = true;
    if (bullets.instanceColor) bullets.instanceColor.needsUpdate = true;
    trails.instanceMatrix.needsUpdate = true;
    if (trails.instanceColor) trails.instanceColor.needsUpdate = true;
  });

  return (
    <group name="rutherford-lab-beams">
      <instancedMesh ref={guideRef} args={[undefined, undefined, 1]} frustumCulled={false}>
        <cylinderGeometry args={[1, 1, 1, 8]} />
        <meshBasicMaterial color={LAB_LAYOUT.materials.radiumGlow} transparent opacity={0.28} depthWrite={false} />
      </instancedMesh>
      <instancedMesh ref={bulletsRef} args={[undefined, undefined, MAX_TRACKS]} frustumCulled={false}>
        <cylinderGeometry args={[0.7, 1, 1, 10]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={trailsRef} args={[undefined, undefined, MAX_TRACKS]} frustumCulled={false}>
        <cylinderGeometry args={[1, 1, 1, 6]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.58} depthWrite={false} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
