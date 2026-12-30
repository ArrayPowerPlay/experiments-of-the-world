/**
 * Warm white sunbeam entering through the shutter hole and travelling to the first prism,
 * plus a full-width internal ray running flush from face to face inside the glass.
 * Reads `liveTrace()` and `newtonStore.now()` directly inside `useFrame` with zero allocations.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, DoubleSide, NormalBlending, ShaderMaterial } from 'three';
import type { Group, Mesh } from 'three';
import { BEAM_WIDTH, HOLE } from '../../layout';
import { liveTrace } from '../../physics/glide';
import { newtonStore } from '../../state/newtonStore';
import { extractSunbeamSegments } from './beamMath';
import { HOLE_GLOW_FRAGMENT, QUAD_VERTEX, SUNBEAM_FRAGMENT } from './shaders';
import { WARM_SUN_RGB } from './spectrum';

/** Small helper to orient a unit quad mesh along a 2D segment in the z = 0 plane. */
function placeSegment(
  mesh: Mesh,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  width: number,
): void {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy);
  if (len < 1e-4) {
    mesh.visible = false;
    return;
  }
  mesh.visible = true;
  mesh.position.set((ax + bx) * 0.5, (ay + by) * 0.5, 0);
  mesh.rotation.set(0, 0, Math.atan2(dy, dx));
  mesh.scale.set(len, width, 1);
}

/** Renders the incoming warm sunbeam from the shutter hole to the first prism and inside its glass. */
export function SunBeam() {
  const groupRef = useRef<Group>(null);
  const incomingARef = useRef<Mesh>(null);
  const incomingBRef = useRef<Mesh>(null);
  const internalRef = useRef<Mesh>(null);
  const holeGlowRef = useRef<Mesh>(null);

  const materials = useMemo(() => {
    // Broad luminous sunlit shaft: additive so it reads as the brightest light against the warm wall.
    const incoming = new ShaderMaterial({
      vertexShader: QUAD_VERTEX,
      fragmentShader: SUNBEAM_FRAGMENT,
      uniforms: {
        uColor: { value: [1.0, 0.94, 0.78] },
        uIntensity: { value: 0.5 },
        uTime: { value: 0 },
        uFadeStart: { value: 0.015 },
        uFadeEnd: { value: 0.035 },
        uEdgeTint: { value: 0.0 },
        uAlongStart: { value: 1.38 },
        uAlongEnd: { value: 0.8 },
        uCoreBoost: { value: 0.65 },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
    });

    // Soft bright warm-white heart inside the incoming beam (Gaussian, zero hard line).
    const incomingCore = new ShaderMaterial({
      vertexShader: QUAD_VERTEX,
      fragmentShader: SUNBEAM_FRAGMENT,
      uniforms: {
        uColor: { value: [1.0, 0.97, 0.88] },
        uIntensity: { value: 0.27 },
        uTime: { value: 0 },
        uFadeStart: { value: 0.01 },
        uFadeEnd: { value: 0.035 },
        uEdgeTint: { value: 0.0 },
        uAlongStart: { value: 1.45 },
        uAlongEnd: { value: 0.85 },
        uCoreBoost: { value: 0.95 },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
    });

    const internal = new ShaderMaterial({
      vertexShader: QUAD_VERTEX,
      fragmentShader: SUNBEAM_FRAGMENT,
      uniforms: {
        uColor: { value: [WARM_SUN_RGB[0], WARM_SUN_RGB[1], WARM_SUN_RGB[2]] },
        uIntensity: { value: 0.52 },
        uTime: { value: 0 },
        uFadeStart: { value: 0.0 },
        uFadeEnd: { value: 0.0 },
        uEdgeTint: { value: 0.55 },
        uAlongStart: { value: 1.05 },
        uAlongEnd: { value: 0.92 },
        uCoreBoost: { value: 0.35 },
      },
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      side: DoubleSide,
    });

    const holeGlow = new ShaderMaterial({
      vertexShader: QUAD_VERTEX,
      fragmentShader: HOLE_GLOW_FRAGMENT,
      uniforms: {
        uColor: { value: [1.0, 0.94, 0.78] },
        uIntensity: { value: 0.95 },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
    });

    return { incoming, incomingCore, internal, holeGlow };
  }, []);

  useEffect(() => {
    return () => {
      materials.incoming.dispose();
      materials.incomingCore.dispose();
      materials.internal.dispose();
      materials.holeGlow.dispose();
    };
  }, [materials]);

  const matsRef = useRef(materials);
  useEffect(() => {
    matsRef.current = materials;
  }, [materials]);

  useFrame(() => {
    const mats = matsRef.current;
    const trace = liveTrace();
    const t = newtonStore.now();
    if (mats.incoming.uniforms.uTime) mats.incoming.uniforms.uTime.value = t;
    if (mats.incomingCore.uniforms.uTime) mats.incomingCore.uniforms.uTime.value = t;
    if (mats.internal.uniforms.uTime) mats.internal.uniforms.uTime.value = t;

    const { incoming, internal } = extractSunbeamSegments(trace);

    if (incomingARef.current && incomingBRef.current) {
      if (incoming) {
        // Outer feathery sunlit shaft + softer inner warm-white heart (both in the z = 0 light plane).
        placeSegment(
          incomingARef.current,
          incoming.start.x,
          incoming.start.y,
          incoming.end.x,
          incoming.end.y,
          BEAM_WIDTH * 1.48,
        );
        placeSegment(
          incomingBRef.current,
          incoming.start.x,
          incoming.start.y,
          incoming.end.x,
          incoming.end.y,
          BEAM_WIDTH * 0.88,
        );
      } else {
        incomingARef.current.visible = false;
        incomingBRef.current.visible = false;
      }
    }

    if (internalRef.current) {
      if (internal) {
        // Runs flush from entry face to exit face with the full width of the incoming sunbeam.
        placeSegment(
          internalRef.current,
          internal.start.x,
          internal.start.y,
          internal.end.x,
          internal.end.y,
          BEAM_WIDTH * 1.06,
        );
      } else {
        internalRef.current.visible = false;
      }
    }

    if (holeGlowRef.current) {
      const pulse = 1 + 0.03 * Math.sin(t * 1.3);
      holeGlowRef.current.scale.setScalar(HOLE.radius * 4.4 * pulse);
    }
  });

  return (
    <group ref={groupRef} name="newton-sun-beam">
      {/* Soft broad dusty warm sunlight shaft */}
      <mesh ref={incomingARef} renderOrder={4}>
        <planeGeometry args={[1, 1]} />
        <primitive object={materials.incoming} attach="material" />
      </mesh>
      {/* Luminous soft warm-white heart inside the sunbeam */}
      <mesh ref={incomingBRef} renderOrder={5}>
        <planeGeometry args={[1, 1]} />
        <primitive object={materials.incomingCore} attach="material" />
      </mesh>

      {/* Full-width internal beam running face-to-face inside the first prism */}
      <mesh ref={internalRef} renderOrder={5}>
        <planeGeometry args={[1, 1]} />
        <primitive object={materials.internal} attach="material" />
      </mesh>

      {/* Soft radial entry flare right where sunlight enters the shutter hole */}
      <mesh
        ref={holeGlowRef}
        position={[HOLE.x + 0.03, HOLE.y, 0]}
        rotation={[0, Math.PI * 0.5, 0]}
        renderOrder={6}
      >
        <planeGeometry args={[1, 1]} />
        <primitive object={materials.holeGlow} attach="material" />
      </mesh>
    </group>
  );
}
