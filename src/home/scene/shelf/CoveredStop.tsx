/**
 * A diorama stop that is still being built: a wooden plinth with brass trim and a draped linen cloth
 * resting over a silhouette that hints at the experiment underneath (prism, two slits + lamp, pea canes, or round chamber).
 * When `live` is true, the hanging pleats stir very slightly in the breeze. When `live` is false, zero per-frame work runs.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { BackSide, FrontSide, MeshStandardMaterial, Vector2 } from 'three';
import { MATERIALS, PALETTE } from '../../../scene/look';
import { bakeSurface } from '../../../scene/textures/bakeSurface';
import { WALNUT } from '../../../scene/textures/surfaces';
import type { StopId } from '../../catalogue';
import { buildCoveredStop } from './coveredGeometry';
import { LINEN } from './linenSurface';

export interface CoveredStopProps {
  /** Which stop in the catalogue this plinth represents. */
  id: StopId;
  /** Enables a very gentle breeze stirring the hanging cloth folds when this stop is in the middle. */
  live?: boolean;
}

const WOOD_GRAIN = new Vector2(0.55, 0.55);
const LINEN_BUMP = new Vector2(0.55, 0.55);

/** Unique phase seed per stop so neighbours never breathe in lockstep. */
function stopPhase(id: StopId): number {
  switch (id) {
    case 'newton': return 0.4;
    case 'young': return 2.1;
    case 'mendel': return 3.7;
    case 'rutherford': return 5.2;
    default: return 1.1;
  }
}

/** Builds the woven linen material with a subtle breeze vertex patch and a setter for frame updates. */
function createLinenMaterial(
  linenMap: ReturnType<typeof bakeSurface>,
  linenNormal: ReturnType<typeof bakeSurface>,
  linenRoughness: ReturnType<typeof bakeSurface>,
  initialTime: number,
  initialStir: number,
) {
  const uniforms = {
    uTime: { value: initialTime },
    uStir: { value: initialStir },
  };
  const material = new MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    map: linenMap,
    normalMap: linenNormal,
    normalScale: LINEN_BUMP,
    roughness: 1,
    roughnessMap: linenRoughness,
    metalness: 0,
    side: FrontSide,
    // Render only the inner shell into the shadow map so the sunlit outer cloth never self-shadows.
    shadowSide: BackSide,
  });
  material.customProgramCacheKey = () => 'covered-linen-breeze-v2';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uStir = uniforms.uStir;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        attribute float aPin;
        uniform float uTime;
        uniform float uStir;
        `,
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        if (uStir > 0.001 && aPin > 0.001) {
          float waveA = sin(uTime * 0.95 + position.x * 0.72 + position.z * 0.38);
          float waveB = sin(uTime * 1.48 - position.z * 0.88 + position.x * 0.31);
          float gust = (waveA * 0.65 + waveB * 0.35) * 0.065 * aPin * uStir;
          transformed.x += gust;
          transformed.z += gust * 0.42;
          transformed.y += gust * 0.14;
        }
        `,
      );
  };
  return {
    material,
    setBreeze: (time: number, stir: number) => {
      uniforms.uTime.value = time;
      uniforms.uStir.value = stir;
    },
  };
}

/**
 * Renders one covered diorama plinth centred at x = 0, z = 0, with its base bottom resting at y = 0.
 */
export function CoveredStop({ id, live = false }: CoveredStopProps) {
  const gl = useThree((state) => state.gl);
  const timeRef = useRef(stopPhase(id));
  const stirRef = useRef(live ? 1 : 0);

  const textures = useMemo(
    () => ({
      woodMap: bakeSurface(gl, WALNUT, 'map'),
      woodNormal: bakeSurface(gl, WALNUT, 'normalMap'),
      woodRoughness: bakeSurface(gl, WALNUT, 'roughnessMap'),
      linenMap: bakeSurface(gl, LINEN, 'map'),
      linenNormal: bakeSurface(gl, LINEN, 'normalMap'),
      linenRoughness: bakeSurface(gl, LINEN, 'roughnessMap'),
    }),
    [gl],
  );

  const geometries = useMemo(() => buildCoveredStop(id), [id]);

  // Build the linen material with a subtle vertex breeze patch tied to the `aPin` weight attribute.
  const cloth = useMemo(
    () =>
      createLinenMaterial(
        textures.linenMap,
        textures.linenNormal,
        textures.linenRoughness,
        stopPhase(id),
        live ? 1 : 0,
      ),
    // Initial time/stir are only seeds; live transitions are handled smoothly inside useFrame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [textures.linenMap, textures.linenNormal, textures.linenRoughness, id],
  );

  useEffect(() => {
    return () => {
      geometries.dispose();
      cloth.material.dispose();
    };
  }, [geometries, cloth]);

  // Only advance when live or gently settling back to still.
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    if (live) {
      timeRef.current = (timeRef.current + dt) % (Math.PI * 200);
      stirRef.current = Math.min(1, stirRef.current + dt * 2.5);
      cloth.setBreeze(timeRef.current, stirRef.current);
    } else if (stirRef.current > 0) {
      stirRef.current = Math.max(0, stirRef.current - dt * 2.5);
      cloth.setBreeze(timeRef.current, stirRef.current);
    }
  });

  // Subtle colour cue on the barely-visible apparatus underneath the hem.
  const propColor = id === 'mendel' ? PALETTE.terracotta : PALETTE.brassDark;

  return (
    <group name={`covered-stop-${id}`}>
      {/* Turned or bevelled walnut plinth resting strictly on the table top (y = 0). */}
      <mesh name={`covered-base-${id}`} geometry={geometries.base} castShadow receiveShadow>
        <meshStandardMaterial
          {...MATERIALS.walnut}
          color="#e8ded3"
          vertexColors
          map={textures.woodMap}
          normalMap={textures.woodNormal}
          normalScale={WOOD_GRAIN}
          roughness={1}
          roughnessMap={textures.woodRoughness}
        />
      </mesh>

      {/* Thin inlaid brass waist trim around the wooden plinth. */}
      <mesh name={`covered-trim-${id}`} geometry={geometries.brassTrim} castShadow receiveShadow>
        <meshStandardMaterial {...MATERIALS.brass} metalness={0.92} roughness={0.32} />
      </mesh>

      {/* Hidden silhouette apparatus inside (gives subtle grounded hints if viewed near the hem). */}
      <mesh name={`covered-props-${id}`} geometry={geometries.props} castShadow receiveShadow>
        <meshStandardMaterial color={propColor} roughness={0.62} metalness={id === 'mendel' ? 0 : 0.45} />
      </mesh>

      {/* Draped hand-woven linen cloth with natural gravity folds and soft breeze motion. */}
      <mesh name={`covered-cloth-${id}`} geometry={geometries.cloth} material={cloth.material} castShadow receiveShadow />
    </group>
  );
}
