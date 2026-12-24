/**
 * The three equal sticks: a slim lath of dark wood with a brass point, notched at every tenth of its height, so that
 * "the shadow is as long as so many tenths of the stick" can be counted. Shape and why it is one: stickShape.ts.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { CanvasTexture, SRGBColorSpace, type Group } from 'three';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { createRandom } from '../../../../scene/random';
import { STICK, placeOnEarth, thirdPlaceAt, type GroundPlace } from '../../layout';
import { view } from '../hands/hands';
import { createPoint, createShaft } from './stickShape';
import { useMoved } from './useMoved';

/** Texture size: around the lath, and along it. */
const GRAIN = { width: 128, height: 1024, fibres: 900 } as const;

/** Darker than polished brass: the point must stand out from sand and pale sky. */
const BRASS_POINT = '#b57d2a';

/** Paints long fibres on dark wood, and the ten notches. */
function paintGrain(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = GRAIN.width;
  canvas.height = GRAIN.height;
  const pen = canvas.getContext('2d');
  if (pen) {
    const random = createRandom(72);
    pen.fillStyle = PALETTE.woodDark;
    pen.fillRect(0, 0, GRAIN.width, GRAIN.height);
    for (let i = 0; i < GRAIN.fibres; i++) {
      pen.globalAlpha = 0.08 + random() * 0.2;
      pen.fillStyle = random() < 0.55 ? PALETTE.walnutDark : PALETTE.wood;
      pen.fillRect(random() * GRAIN.width, random() * GRAIN.height, 1 + random() * 1.5, 60 + random() * 320);
    }
    for (let tenth = 1; tenth < 10; tenth++) {
      const y = GRAIN.height * (1 - tenth / 10);
      pen.globalAlpha = 0.9;
      pen.fillStyle = PALETTE.walnutDark;
      pen.fillRect(0, y - 3, GRAIN.width, 5);
      pen.globalAlpha = 0.55;
      pen.fillStyle = PALETTE.woodLight;
      pen.fillRect(0, y + 2, GRAIN.width, 2);
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Moves a stick to its place. */
function stand(stick: Group, { x, y, tiltRad }: GroundPlace): void {
  stick.position.set(x, y, STICK.z);
  stick.rotation.z = tiltRad;
}

/** Syene, Alexandria and, when it is there, the third city: in this order. */
export function Sticks() {
  const sticks = useRef<Group>(null);
  const parts = useMemo(() => ({ shaft: createShaft(), point: createPoint(), grain: paintGrain() }), []);
  useEffect(() => () => Object.values(parts).forEach((part) => part.dispose()), [parts]);
  const moved = useMoved();
  useFrame(() => {
    const [syene, alexandria, third] = (sticks.current?.children ?? []) as Group[];
    if (!syene || !alexandria || !third || !moved()) return;
    stand(syene, placeOnEarth(0));
    stand(alexandria, placeOnEarth(view.distanceStadia));
    stand(third, thirdPlaceAt(view.third));
    third.visible = view.third > 0;
  });
  return (
    <group ref={sticks}>
      {['syene', 'alexandria', 'third'].map((id) => (
        <group key={id}>
          <mesh geometry={parts.shaft} castShadow receiveShadow dispose={null}>
            <meshStandardMaterial {...MATERIALS.woodDark} color="#ffffff" map={parts.grain} />
          </mesh>
          <mesh geometry={parts.point} castShadow dispose={null}>
            <meshStandardMaterial {...MATERIALS.brass} color={BRASS_POINT} emissive={BRASS_POINT} emissiveIntensity={0.22} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
