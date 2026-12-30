/**
 * Curved zinc-sulfide scintillation detector ring screen centred at `[0, AXIS_Y, 0]`
 * with radius `SCREEN_RADIUS = 3.25` and an open entry gap (`±28°` around `-x`) for the
 * alpha particle beam. Displays live glowing green-gold flash dots (`InstancedMesh`)
 * along the inner phosphor surface, driven by `state.flashes` and `flashBrightness`.
 * Also includes a classic movable brass scintillation microscope on a rotating radial arm.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Color, DoubleSide, InstancedMesh, Object3D } from 'three';
import { MATERIALS } from '../../../../scene/look';
import { AXIS_Y, MAX_FLASHES, SCREEN_HEIGHT, SCREEN_RADIUS } from '../../layout';
import { flashBrightness } from '../../physics';
import type { DetectorFlash } from '../../types';
import { LAB_LAYOUT, SCREEN_ARC_RAD, SCREEN_GAP_HALF_RAD } from '../lab/labLayout';
import { createPhosphorTexture } from '../lab/labTextures';

const STANCHION_ANGLES_DEG = [-135, -75, -20, 20, 75, 135] as const;

export interface DetectorScreenProps {
  /** Reads the current list of detector flashes without triggering React re-renders. */
  getFlashes: () => readonly DetectorFlash[];
  /** Reads the current lab clock time in seconds. */
  readTime: () => number;
  /** Optional static demo flashes for the home page miniature (ignores `readTime` decay). */
  demoFlashes?: readonly Pick<DetectorFlash, 'angleDeg' | 'kind'>[];
}

/** Curved ZnS phosphor screen, brass stanchions, live scintillation flashes, and rotating eyepiece. */
export function DetectorScreen({ getFlashes, readTime, demoFlashes }: DetectorScreenProps) {
  const phosphorTex = useMemo(() => createPhosphorTexture(), []);
  const flashRef = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const color = useMemo(() => new Color(), []);

  useEffect(() => () => phosphorTex.dispose(), [phosphorTex]);

  useEffect(() => {
    const mesh = flashRef.current;
    return () => {
      mesh?.geometry.dispose();
    };
  }, []);

  // Three.js CylinderGeometry thetaStart = 0 points along +z; rotate so the open gap faces -x.
  const thetaStart = -Math.PI / 2 + SCREEN_GAP_HALF_RAD;
  const bottomY = AXIS_Y - SCREEN_HEIGHT / 2;
  const topY = AXIS_Y + SCREEN_HEIGHT / 2;

  useFrame(() => {
    const mesh = flashRef.current;
    if (!mesh) return;

    if (demoFlashes) {
      const count = Math.min(demoFlashes.length, MAX_FLASHES);
      for (let i = 0; i < MAX_FLASHES; i++) {
        if (i >= count) {
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
          continue;
        }
        const f = demoFlashes[i];
        if (!f) continue;
        const rad = (f.angleDeg * Math.PI) / 180;
        const r = SCREEN_RADIUS - 0.04;
        const yOff = ((i % 3) - 1) * 0.14;
        dummy.position.set(Math.cos(rad) * r, AXIS_Y + yOff, Math.sin(rad) * r);
        dummy.lookAt(0, AXIS_Y + yOff, 0);
        const s = f.kind === 'backscatter' ? 0.13 : f.kind === 'deflected' ? 0.1 : 0.085;
        dummy.scale.set(s, s, 0.03);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        color.set(
          f.kind === 'backscatter'
            ? LAB_LAYOUT.materials.flashBackscatter
            : f.kind === 'deflected'
              ? LAB_LAYOUT.materials.flashDeflected
              : LAB_LAYOUT.materials.flashStraight,
        );
        mesh.setColorAt(i, color);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      return;
    }

    const flashes = getFlashes();
    const now = readTime();
    const count = Math.min(flashes.length, MAX_FLASHES);

    for (let i = 0; i < MAX_FLASHES; i++) {
      if (i >= count) {
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }
      const f = flashes[i];
      if (!f) continue;
      const age = now - f.bornAt;
      const b = flashBrightness(age);
      // Keep a faint glowing afterimage for recent hits so visitors can read where particles struck.
      const intensity = Math.max(b, age >= 0 && age < 14 ? 0.24 : 0);
      if (intensity <= 0.01) {
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }
      const rad = (f.angleDeg * Math.PI) / 180;
      const r = SCREEN_RADIUS - 0.045;
      // Deterministic tiny vertical spread so multiple hits at 0° form a crisp twinkling cluster.
      const hashY = ((((f.id * 2654435761) >>> 0) % 100) / 100 - 0.5) * 0.42;
      dummy.position.set(Math.cos(rad) * r, AXIS_Y + hashY, Math.sin(rad) * r);
      dummy.lookAt(0, AXIS_Y + hashY, 0);
      const baseSize = f.kind === 'backscatter' ? 0.14 : f.kind === 'deflected' ? 0.11 : 0.088;
      const s = baseSize * (0.65 + 0.75 * intensity);
      dummy.scale.set(s, s, 0.025);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      const hex =
        f.kind === 'backscatter'
          ? LAB_LAYOUT.materials.flashBackscatter
          : f.kind === 'deflected'
            ? LAB_LAYOUT.materials.flashDeflected
            : LAB_LAYOUT.materials.flashStraight;
      color.set(hex).multiplyScalar(0.75 + 0.95 * intensity);
      mesh.setColorAt(i, color);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  // Fixed showcase angle for the rotating brass scintillation microscope arm.
  const scopeAngle = (52 * Math.PI) / 180;

  return (
    <group name="rutherford-detector-screen">
      {/* Curved dark olive zinc-sulfide inner phosphor cylinder (open behind source) */}
      <mesh position={[0, AXIS_Y, 0]} castShadow receiveShadow>
        <cylinderGeometry
          args={[SCREEN_RADIUS, SCREEN_RADIUS, SCREEN_HEIGHT, 72, 1, true, thetaStart, SCREEN_ARC_RAD]}
        />
        <meshStandardMaterial
          color="#ffffff"
          map={phosphorTex}
          roughness={0.78}
          metalness={0.08}
          side={DoubleSide}
        />
      </mesh>

      {/* Slightly larger outer dark brass housing ring giving the screen real wall thickness */}
      <mesh position={[0, AXIS_Y, 0]} castShadow receiveShadow>
        <cylinderGeometry
          args={[SCREEN_RADIUS + 0.06, SCREEN_RADIUS + 0.06, SCREEN_HEIGHT + 0.04, 72, 1, true, thetaStart, SCREEN_ARC_RAD]}
        />
        <meshStandardMaterial
          {...MATERIALS.brass}
          color={LAB_LAYOUT.materials.brassDark}
          roughness={0.44}
          side={DoubleSide}
        />
      </mesh>

      {/* Upper & lower thin brass binding rims along the detector arc */}
      {[topY + 0.015, bottomY - 0.015].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0]} rotation={[Math.PI / 2, 0, Math.PI - SCREEN_GAP_HALF_RAD]} castShadow>
          <torusGeometry args={[SCREEN_RADIUS + 0.03, 0.042, 10, 80, SCREEN_ARC_RAD]} />
          <meshStandardMaterial {...MATERIALS.brass} roughness={0.28} />
        </mesh>
      ))}

      {/* Brass stanchion posts supporting the screen, resting flush on y = 0 */}
      {STANCHION_ANGLES_DEG.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const x = Math.cos(rad) * (SCREEN_RADIUS + 0.06);
        const z = Math.sin(rad) * (SCREEN_RADIUS + 0.06);
        return (
          <group key={deg} position={[x, 0, z]}>
            <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.14, 0.17, 0.06, 16]} />
              <meshStandardMaterial {...MATERIALS.brass} color={LAB_LAYOUT.materials.brassDark} roughness={0.38} />
            </mesh>
            <mesh position={[0, topY / 2, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.042, 0.05, topY, 12]} />
              <meshStandardMaterial {...MATERIALS.brass} roughness={0.3} />
            </mesh>
          </group>
        );
      })}

      {/* Live glowing green-gold zinc-sulfide scintillation hit discs */}
      <instancedMesh ref={flashRef} args={[undefined, undefined, MAX_FLASHES]} frustumCulled={false}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </instancedMesh>

      {/* Classic brass scintillation microscope / eyepiece mounted on the outside of the ring */}
      <group position={[0, 0, 0]} rotation={[0, -scopeAngle, 0]}>
        {/* Brass radial arm along the slate plate */}
        <mesh position={[(SCREEN_RADIUS + 0.72) / 2, 0.06, 0]} castShadow receiveShadow>
          <boxGeometry args={[SCREEN_RADIUS + 0.72, 0.06, 0.14]} />
          <meshStandardMaterial {...MATERIALS.brass} color={LAB_LAYOUT.materials.brassDark} roughness={0.38} />
        </mesh>
        {/* Microscope upright stanchion resting flush on the arm */}
        <mesh position={[SCREEN_RADIUS + 0.56, AXIS_Y / 2 + 0.04, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.055, 0.07, AXIS_Y - 0.04, 14]} />
          <meshStandardMaterial {...MATERIALS.brass} roughness={0.28} />
        </mesh>
        {/* Brass eyepiece barrel pointing inward toward the foil */}
        <mesh position={[SCREEN_RADIUS + 0.58, AXIS_Y, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.11, 0.09, 0.85, 18]} />
          <meshStandardMaterial {...MATERIALS.brass} roughness={0.24} />
        </mesh>
        {/* Flared viewing cup */}
        <mesh position={[SCREEN_RADIUS + 1.02, AXIS_Y, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.14, 0.11, 0.12, 18]} />
          <meshStandardMaterial color="#1d1a18" roughness={0.62} metalness={0.2} />
        </mesh>
      </group>
    </group>
  );
}
