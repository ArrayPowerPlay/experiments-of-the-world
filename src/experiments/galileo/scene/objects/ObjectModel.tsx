/** Draws the drop objects, their after-images and the ties that hold them on the rope. */
import { useEffect, useMemo } from 'react';
import type { ObjectId } from '../../types';
import { ghostMaterial, objectParts, tieParts } from './library';
import { createGlowMaterial, ghostStep, type ObjectParts } from './materials';

/** Props of ObjectModel. */
export interface ObjectModelProps {
  id: ObjectId;
  /** 0..1 = opacity of an after-image; leave out for the real object. */
  ghost?: number;
  /** 0..1 = warm rim light that says "you can grab this". Not used for ghosts. */
  glow?: number;
}

/** Stops decoration from catching the pointer. */
function ignorePointer(): void { /* never hit */ }

/** The see-through after-image: light geometry, no shadow, never catches the pointer. */
function Ghost({ id, opacity }: { id: ObjectId; opacity: number }) {
  if (ghostStep(opacity) === 0) return null;
  return objectParts(id).ghost.map((part, i) => (
    <mesh key={part.geometry.uuid} geometry={part.geometry} material={ghostMaterial(id, i, opacity)} raycast={ignorePointer} />
  ));
}

/** The warm rim light, drawn over the same geometry. Its material belongs to this one copy, so it is freed with it. */
function Glow({ parts, strength }: { parts: ObjectParts; strength: number }) {
  const flat = parts.flat ?? false;
  const material = useMemo(() => createGlowMaterial(flat), [flat]);
  useEffect(() => () => material.dispose(), [material]);
  return parts.solid.map((part) => (
    <mesh key={part.geometry.uuid} geometry={part.geometry} material={material} material-uniforms-strength-value={strength}
      visible={strength > 0.001} raycast={ignorePointer} />
  ));
}

/**
 * Draws one object centred on its own middle, reaching from -displayRadius to +displayRadius.
 * (The feather is flatter: its lowest point is at -displayRadius, see feather.ts.)
 */
export function ObjectModel({ id, ghost, glow = 0 }: ObjectModelProps) {
  if (ghost !== undefined) return <group dispose={null}><Ghost id={id} opacity={ghost} /></group>;
  const parts = objectParts(id);
  return (
    <group>
      <group dispose={null}>
        {parts.solid.map((part) => (
          <mesh key={part.geometry.uuid} geometry={part.geometry} material={part.material} castShadow receiveShadow />
        ))}
      </group>
      <Glow parts={parts} strength={glow} />
    </group>
  );
}

/** Draws the rope sling, net, tape or threads round an object. Place it exactly like the ObjectModel; hide it once cut. */
export function ObjectTie({ id }: { id: ObjectId }) {
  return (
    <group dispose={null}>
      {tieParts(id).map((part) => (
        <mesh key={part.geometry.uuid} geometry={part.geometry} material={part.material} castShadow receiveShadow raycast={ignorePointer} />
      ))}
    </group>
  );
}
