/**
 * Magnified inside-the-atom cutaway lens centred at `[FOIL_X, AXIS_Y, 0]` (`ATOM_LENS_RADIUS = 1.95`),
 * framed inside a crisp turned-brass circular magnifying bezel. Visible when `zoomBlend > 0.02`.
 *
 * - **Nuclear model (`'nuclear'`)**: compact glowing gold nucleus core surrounded by vast empty
 *   space and faint translucent electron shell rings.
 * - **Plum-pudding model (`'plum'`)**: soft translucent warm pink-amber glowing positive-charge
 *   sphere with tiny cool blue-cyan electrons speckled gently inside.
 * - **Live hyperbolic trajectories**: sampled directly from `sampleTrajectory(bOverD0, model)` as
 *   luminous tubes with an animated bright alpha particle bullet riding along the path via
 *   `particleProgress(now - bornAt)`.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { CatmullRomCurve3, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, TubeGeometry, Vector3 } from 'three';
import { MATERIALS } from '../../../../scene/look';
import { createRandom } from '../../../../scene/random';
import { ATOM_LENS_RADIUS, AXIS_Y, FOIL_X } from '../../layout';
import { particleProgress, sampleTrajectory } from '../../physics';
import type { ParticleTrack, ShownRutherfordSetup } from '../../types';
import { LAB_LAYOUT } from '../lab/labLayout';

/** Scale factor mapping trajectory bounds (±2.2) neatly inside the circular lens bezel. */
const TRAJ_SCALE = (ATOM_LENS_RADIUS - 0.12) / 2.2;

export interface AtomicViewProps {
  /** Spring-smoothed apparatus setup read inside `useFrame`. */
  setupRef: RefObject<ShownRutherfordSetup>;
  /** Reactive list of recent particle tracks to render inside the lens. */
  tracks: readonly ParticleTrack[];
  /** Reads the current lab clock time in seconds. */
  readTime: () => number;
}

/** One rendered trajectory tube + animated alpha bullet flying along the hyperbola. */
function TrackTube({ track, readTime }: { track: ParticleTrack; readTime: () => number }) {
  const bulletRef = useRef<Mesh>(null);
  const tubeMatRef = useRef<MeshBasicMaterial>(null);

  const { geometry, curve, colorHex } = useMemo(() => {
    const pts2 = sampleTrajectory(track.bOverD0, track.model, undefined, 56);
    const maxR = ATOM_LENS_RADIUS - 0.14;
    const pts3: Vector3[] = [];
    for (const p of pts2) {
      const sx = p.x * TRAJ_SCALE;
      const sy = p.y * TRAJ_SCALE;
      if (Math.hypot(sx, sy) <= maxR) {
        pts3.push(new Vector3(sx, sy, 0.04));
      }
    }
    if (pts3.length < 2) {
      const ySafe = Math.max(-maxR * 0.82, Math.min(maxR * 0.82, track.bOverD0 * 0.36 * TRAJ_SCALE));
      const xLim = Math.sqrt(Math.max(0.1, maxR * maxR - ySafe * ySafe));
      pts3.length = 0;
      pts3.push(new Vector3(-xLim, ySafe, 0.04), new Vector3(xLim, ySafe, 0.04));
    }
    const c = new CatmullRomCurve3(pts3);
    const g = new TubeGeometry(c, Math.max(16, Math.min(48, pts3.length)), 0.022, 6, false);
    const hex =
      track.kind === 'backscatter'
        ? LAB_LAYOUT.materials.flashBackscatter
        : track.kind === 'deflected'
          ? LAB_LAYOUT.materials.flashDeflected
          : LAB_LAYOUT.materials.flashStraight;
    return { geometry: g, curve: c, colorHex: hex };
  }, [track.bOverD0, track.model, track.kind]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(() => {
    const elapsed = readTime() - track.bornAt;
    const p = particleProgress(elapsed);
    const bullet = bulletRef.current;
    if (bullet) {
      if (elapsed >= 0 && p < 1) {
        bullet.visible = true;
        curve.getPointAt(p, bullet.position);
      } else {
        bullet.visible = false;
      }
    }
    const mat = tubeMatRef.current;
    if (mat) {
      const fade = elapsed >= 0 ? Math.max(0.22, 1 - Math.max(0, elapsed - 1.5) * 0.08) : 0.6;
      mat.opacity = fade;
    }
  });

  return (
    <group>
      <mesh geometry={geometry}>
        <meshBasicMaterial
          ref={tubeMatRef}
          color={colorHex}
          transparent
          opacity={0.85}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={bulletRef}>
        <sphereGeometry args={[0.072, 12, 12]} />
        <meshBasicMaterial color="#fff3cf" toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Subtle nucleon cluster positions around the gold nucleus centre. */
const NUCLEON_OFFSETS = (() => {
  const rng = createRandom(19097);
  return Array.from({ length: 14 }, (_, i) => {
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const r = i === 0 ? 0 : 0.072 + rng() * 0.032;
    return {
      pos: [r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta)] as const,
      isProton: i % 2 === 0,
    };
  });
})();

/** Speckled cool blue-cyan electrons inside Thomson's imagined plum-pudding sphere. */
const PLUM_ELECTRONS = (() => {
  const rng = createRandom(19098);
  return Array.from({ length: 24 }, () => {
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const r = (0.28 + rng() * 0.62) * (ATOM_LENS_RADIUS * 0.68);
    return [r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta)] as const;
  });
})();

/** Magnified circular atomic model cutaway mounted directly inside the gold foil frame. */
export function AtomicView({ setupRef, tracks, readTime }: AtomicViewProps) {
  const rootRef = useRef<Group>(null);
  const nuclearRef = useRef<Group>(null);
  const plumRef = useRef<Group>(null);
  const plumMatRef = useRef<MeshStandardMaterial>(null);
  const aimLineRef = useRef<Mesh>(null);

  useFrame(() => {
    const z = setupRef.current.zoomBlend;
    const plum = setupRef.current.plumBlend;

    if (rootRef.current) {
      rootRef.current.visible = z > 0.02;
      const s = 0.72 + 0.28 * z;
      rootRef.current.scale.setScalar(s);
    }
    if (nuclearRef.current) {
      nuclearRef.current.visible = plum < 0.96;
      const s = Math.max(0.01, 1 - plum * 0.6);
      nuclearRef.current.scale.setScalar(s);
    }
    if (plumRef.current) {
      plumRef.current.visible = plum > 0.04;
    }
    if (plumMatRef.current) {
      plumMatRef.current.opacity = 0.28 * plum * z;
    }
    if (aimLineRef.current) {
      const yAim = Math.max(
        -ATOM_LENS_RADIUS * 0.85,
        Math.min(ATOM_LENS_RADIUS * 0.85, setupRef.current.impactParam * 0.42 * TRAJ_SCALE),
      );
      aimLineRef.current.position.set(-ATOM_LENS_RADIUS * 0.48, yAim, 0.03);
    }
  });

  // Show up to the 10 most recent tracks inside the lens so paths stay crisp and readable.
  const visibleTracks = tracks.slice(-10);

  return (
    <group ref={rootRef} name="rutherford-atomic-view" position={[FOIL_X, AXIS_Y, 0]} visible={false}>
      {/* Turned brass magnifying lens bezel facing the visitor (+z) */}
      <mesh>
        <torusGeometry args={[ATOM_LENS_RADIUS, 0.085, 16, 64]} />
        <meshStandardMaterial {...MATERIALS.brass} roughness={0.22} />
      </mesh>
      <mesh>
        <torusGeometry args={[ATOM_LENS_RADIUS + 0.085, 0.026, 10, 64]} />
        <meshStandardMaterial {...MATERIALS.brass} color={LAB_LAYOUT.materials.brassDark} roughness={0.34} />
      </mesh>

      {/* Dark translucent glass backing disc so glowing tracks read with high contrast */}
      <mesh position={[0, 0, -0.06]}>
        <circleGeometry args={[ATOM_LENS_RADIUS - 0.04, 64]} />
        <meshBasicMaterial color="#12141a" transparent opacity={0.84} depthWrite={false} />
      </mesh>

      {/* Incoming aim preview ray matching current `impactParam` */}
      <mesh ref={aimLineRef} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.014, 0.014, ATOM_LENS_RADIUS * 0.94, 8]} />
        <meshBasicMaterial color={LAB_LAYOUT.materials.radiumGlow} transparent opacity={0.45} depthWrite={false} />
      </mesh>

      {/* Real NUCLEAR model: tiny dense gold nucleus + vast empty space + faint electron shells */}
      <group ref={nuclearRef}>
        <mesh>
          <sphereGeometry args={[0.145, 24, 24]} />
          <meshStandardMaterial
            color={LAB_LAYOUT.materials.gold}
            emissive="#ffae34"
            emissiveIntensity={0.85}
            roughness={0.24}
            metalness={0.7}
          />
        </mesh>
        {NUCLEON_OFFSETS.map((n, i) => (
          <mesh key={i} position={n.pos}>
            <sphereGeometry args={[0.052, 10, 10]} />
            <meshStandardMaterial
              color={n.isProton ? '#ffb84d' : '#c9b38c'}
              emissive={n.isProton ? '#cc6e14' : '#3a2c18'}
              emissiveIntensity={0.55}
              roughness={0.3}
            />
          </mesh>
        ))}

        {/* Faint translucent concentric electron orbit rings */}
        {[0.82, 1.36].map((r, i) => (
          <mesh key={i} position={[0, 0, -0.02]}>
            <ringGeometry args={[r - 0.012, r + 0.012, 64]} />
            <meshBasicMaterial color="#8fd3ff" transparent opacity={0.28} depthWrite={false} />
          </mesh>
        ))}
      </group>

      {/* Imagined PLUM-PUDDING model: soft pink-amber positive sphere + cool cyan electrons */}
      <group ref={plumRef} visible={false}>
        <mesh position={[0, 0, -0.01]}>
          <sphereGeometry args={[ATOM_LENS_RADIUS * 0.72, 32, 32]} />
          <meshStandardMaterial
            ref={plumMatRef}
            color={LAB_LAYOUT.materials.plumPositive}
            emissive={LAB_LAYOUT.materials.plumPositive}
            emissiveIntensity={0.32}
            transparent
            opacity={0.28}
            depthWrite={false}
            roughness={0.65}
          />
        </mesh>
        {PLUM_ELECTRONS.map((pos, i) => (
          <mesh key={i} position={pos}>
            <sphereGeometry args={[0.048, 10, 10]} />
            <meshBasicMaterial color={LAB_LAYOUT.materials.plumElectron} />
          </mesh>
        ))}
      </group>

      {/* Live hyperbolic alpha particle trajectories */}
      {visibleTracks.map((track) => (
        <TrackTube key={track.id} track={track} readTime={readTime} />
      ))}
    </group>
  );
}
