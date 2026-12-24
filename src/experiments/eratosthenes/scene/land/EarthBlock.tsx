/** One piece of the Earth on its walnut plinth: sand on top, layers of rock on the cut, soft shade on the table. Stands still. */
import { useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { RepeatWrapping, Vector2, type Texture } from 'three';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { bakeSurface } from '../../../../scene/textures/bakeSurface';
import { WALNUT } from '../../../../scene/textures/surfaces';
import { SLAB } from '../../layout';
import { buildEarth, type EarthPiece } from './earthShape';
import { SAND_BUMPS, SAND_PAINT, STRATA } from './landSurfaces';
import { buildContactShade, buildPlinth, type PlinthPlan } from './plinth';

/** Strength of the bumps. The cut gets strong ones: it is seen in raking light. */
const BUMPS = { sand: new Vector2(0.8, 0.8), rock: new Vector2(1.1, 1.1), wood: new Vector2(0.6, 0.6) } as const;
/** The plinth is darker than the table, so the piece stands out. */
const PLINTH_TINT = '#c9b0a0';

/**
 * The ripples repeat every 4 units, while the paint lies over the whole slab. The shared texture itself is set up, not a copy:
 * only the pieces of the Earth use it, all with this same repeat.
 */
function rippleTexture(bumps: Texture): Texture {
  const texture = bumps;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set((SLAB.xMax - SLAB.xMin) / SAND_BUMPS.size[0], (SLAB.zMax - SLAB.zMin) / SAND_BUMPS.size[1]);
  return texture;
}

export interface EarthBlockProps {
  piece: EarthPiece;
  plinth: PlinthPlan;
}

/** Sand, rock and plinth: four draw calls and the shade. */
export function EarthBlock({ piece, plinth }: EarthBlockProps) {
  const gl = useThree((state) => state.gl);
  const textures = useMemo(() => ({
    sand: bakeSurface(gl, SAND_PAINT, 'map'),
    ripples: rippleTexture(bakeSurface(gl, SAND_BUMPS, 'normalMap')),
    rock: bakeSurface(gl, STRATA, 'map'),
    rockBumps: bakeSurface(gl, STRATA, 'normalMap'),
    wood: bakeSurface(gl, WALNUT, 'map'),
    woodBumps: bakeSurface(gl, WALNUT, 'normalMap'),
    woodRoughness: bakeSurface(gl, WALNUT, 'roughnessMap'),
  }), [gl]);
  const shapes = useMemo(() => ({ ...buildEarth(piece), plinth: buildPlinth(plinth), shade: buildContactShade(plinth) }), [piece, plinth]);
  useEffect(() => () => Object.values(shapes).forEach((shape) => shape.dispose()), [shapes]);
  const rock = { ...MATERIALS.soil, color: '#ffffff', map: textures.rock, normalMap: textures.rockBumps, normalScale: BUMPS.rock };
  return (
    <>
      <mesh geometry={shapes.top} receiveShadow>
        <meshStandardMaterial {...MATERIALS.soil} color="#ffffff" map={textures.sand} normalMap={textures.ripples} normalScale={BUMPS.sand} />
      </mesh>
      {/* The sun has no part towards the front, so shadows on this face would only be noise: it takes none. */}
      <mesh geometry={shapes.front}>
        <meshStandardMaterial {...rock} />
      </mesh>
      <mesh geometry={shapes.sides} castShadow receiveShadow>
        <meshStandardMaterial {...rock} />
      </mesh>
      <mesh geometry={shapes.plinth} castShadow receiveShadow>
        <meshStandardMaterial
          {...MATERIALS.walnut} color={PLINTH_TINT} map={textures.wood} normalMap={textures.woodBumps} normalScale={BUMPS.wood}
          roughness={0.8} roughnessMap={textures.woodRoughness}
        />
      </mesh>
      <mesh geometry={shapes.shade}>
        <meshBasicMaterial color={PALETTE.walnutDark} vertexColors transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
    </>
  );
}
