/**
 * Tall brass-and-glass vacuum chamber placed over the Galileo rig and landing lane,
 * paired with a small brass air pump whose vacuum gauge reads "0".
 *
 * Glass panes cast NO shadows, write NO depth, and disable raycasting so objects, ropes,
 * and after-images inside stay crisp and interactive while shadows remain undarkened.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { MeshBasicMaterial, MeshStandardMaterial } from 'three';
import { MATERIALS, PALETTE } from '../../../../../scene/look';
import { buildChamberGeometries } from './chamberGeometry';
import { createChamberGlassMaterial, updateChamberGlassTime } from './chamberGlass';
import { chamberBudget } from './chamberPlan';
import { createGaugeDialTexture } from './gaugeTexture';

/** Optional prop shared by all places. */
export interface ChamberProps {
  readonly atSeconds?: number;
}

/** Disables pointer raycasting so hands can grab objects and swipe ropes right through the glass. */
const noRaycast = () => undefined;

/** Tall glass vacuum chamber with brass edges and a small brass air pump beside it. */
export function Chamber({ atSeconds }: ChamberProps) {
  const viewportWidth = useThree((state) => state.size.width);
  const budget = useMemo(() => chamberBudget(viewportWidth), [viewportWidth]);

  const geometries = useMemo(() => buildChamberGeometries(budget), [budget]);
  const dialTexture = useMemo(() => createGaugeDialTexture(budget.gaugeTexturePx), [budget.gaugeTexturePx]);
  const glassMaterial = useMemo(() => createChamberGlassMaterial(), []);

  const materials = useMemo(
    () => ({
      brass: new MeshStandardMaterial({ ...MATERIALS.brass, roughness: 0.28, metalness: 0.96 }),
      darkMetal: new MeshStandardMaterial({ color: PALETTE.iron, roughness: 0.56, metalness: 0.72 }),
      walnut: new MeshStandardMaterial({ ...MATERIALS.walnut }),
      hose: new MeshStandardMaterial({ color: '#7a5438', roughness: 0.62, metalness: 0.35 }),
      dial: new MeshStandardMaterial({ map: dialTexture, color: '#ffffff', roughness: 0.85, metalness: 0 }),
      needle: new MeshBasicMaterial({ color: '#24201c' }),
      lens: new MeshStandardMaterial({
        color: '#e8f3f7',
        roughness: 0.08,
        metalness: 0.1,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }),
    }),
    [dialTexture],
  );

  // Dispose every GPU resource on unmount or when budget changes.
  useEffect(() => () => geometries.dispose(), [geometries]);
  useEffect(() => () => dialTexture.dispose(), [dialTexture]);
  useEffect(() => () => glassMaterial.dispose(), [glassMaterial]);
  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  // Gently drift the glass streak reflections with real time (or fixed `atSeconds` in harnesses).
  const elapsedRef = useRef(0);
  useFrame((_, delta) => {
    elapsedRef.current += Math.min(delta, 0.1);
    const t = atSeconds ?? elapsedRef.current;
    updateChamberGlassTime(glassMaterial, t);
  });

  return (
    <group name="vacuum-chamber">
      {/* Structural brass frame & pump body: casts crisp slender shadows. */}
      <mesh
        geometry={geometries.brass}
        material={materials.brass}
        castShadow
        receiveShadow
        raycast={noRaycast}
      />
      <mesh
        geometry={geometries.darkMetal}
        material={materials.darkMetal}
        castShadow
        receiveShadow
        raycast={noRaycast}
      />
      <mesh
        geometry={geometries.walnut}
        material={materials.walnut}
        castShadow
        receiveShadow
        raycast={noRaycast}
      />
      <mesh
        geometry={geometries.hose}
        material={materials.hose}
        castShadow
        receiveShadow
        raycast={noRaycast}
      />

      {/* Vacuum gauge dial, blued-steel needle at "0", and subtle glass lens. */}
      <mesh
        geometry={geometries.gaugeDial}
        material={materials.dial}
        receiveShadow
        raycast={noRaycast}
      />
      <mesh
        geometry={geometries.gaugeNeedle}
        material={materials.needle}
        renderOrder={1}
        raycast={noRaycast}
      />
      <mesh
        geometry={geometries.gaugeLens}
        material={materials.lens}
        renderOrder={2}
        raycast={noRaycast}
      />

      {/* Glass panes: no shadow cast, no shadow received, no depth write, no raycast. */}
      <mesh
        geometry={geometries.glass}
        material={glassMaterial}
        renderOrder={3}
        raycast={noRaycast}
      />
    </group>
  );
}
