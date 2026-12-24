/**
 * The well of Syene, cut in half on the front of the slab. Its light is worked out from the drawn sun point by point (wellMaterials.ts).
 * When the sun reaches the bottom for the first time the water flashes; the flash is a function of the lab time since that moment.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { MATERIALS } from '../../../../scene/look';
import { bakeSurface } from '../../../../scene/textures/bakeSurface';
import { LIMESTONE } from '../../../../scene/textures/surfaces';
import { WELL, sunDirection } from '../../layout';
import { eraStore } from '../../state/labStore';
import { prefersCalm, view } from '../hands/hands';
import { flashAt } from './wellLight';
import { createBeamMaterial, createShaftMaterial, createWellUniforms, type WellUniforms } from './wellMaterials';
import { buildBeam, buildLining, buildRing, buildShaft, buildThings } from './wellShape';

/** Longest step of the glimmer, so that it does not jump after a hidden tab. */
const LONGEST_FRAME = 0.1;

/** Remembers when the sun first reached the bottom. A new distance starts the count again, but not the flash. */
class WellLight {
  readonly uniforms: WellUniforms = createWellUniforms();
  private successS: number | null = null;

  /** Copies the drawn moment into the materials. */
  update(deltaS: number, calm: boolean): void {
    const { countFromS } = eraStore.getState();
    if (countFromS === null) this.successS = null;
    else this.successS ??= countFromS;
    const flash = flashAt(calm || this.successS === null ? -1 : eraStore.now() - this.successS);
    const [x, y] = sunDirection(view.sunAngleDeg);
    this.uniforms.uSun.value.set(x, y);
    this.uniforms.uBottom.value = view.readings.wellBottomShare;
    this.uniforms.uTime.value += Math.min(deltaS, LONGEST_FRAME) * (calm ? 0.25 : 1);
    this.uniforms.uFlash.value.set(flash.strength, flash.climb);
  }
}

/** Shaft, water, stones and the things beside it. */
export function Well() {
  const gl = useThree((state) => state.gl);
  const stone = useMemo(() => ({ map: bakeSurface(gl, LIMESTONE, 'map'), normalMap: bakeSurface(gl, LIMESTONE, 'normalMap') }), [gl]);
  const parts = useMemo(() => {
    const light = new WellLight();
    return {
      light,
      materials: { shaft: createShaftMaterial(light.uniforms), beam: createBeamMaterial(light.uniforms) },
      shapes: { shaft: buildShaft(), beam: buildBeam(), lining: buildLining(), ring: buildRing(), things: buildThings() },
    };
  }, []);
  useEffect(() => () => {
    Object.values(parts.materials).forEach((material) => material.dispose());
    Object.values(parts.shapes).forEach((shape) => shape.dispose());
  }, [parts]);
  useFrame((_, delta) => parts.light.update(delta, prefersCalm()));
  const { shapes, materials } = parts;
  return (
    <group position={[WELL.x, 0, WELL.z]}>
      <mesh geometry={shapes.shaft} material={materials.shaft} />
      <mesh geometry={shapes.beam} material={materials.beam} renderOrder={2} />
      <mesh geometry={shapes.lining}>
        <meshStandardMaterial {...MATERIALS.stone} {...stone} color="#ffffff" vertexColors />
      </mesh>
      <mesh geometry={shapes.ring} receiveShadow>
        <meshStandardMaterial {...MATERIALS.stone} />
      </mesh>
      <mesh geometry={shapes.things} castShadow receiveShadow>
        <meshStandardMaterial {...MATERIALS.stone} color="#ffffff" vertexColors />
      </mesh>
    </group>
  );
}
