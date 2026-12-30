/**
 * Handcrafted walnut seed-sorting tray resting flush on the garden bed at `TRAY_POS = [0, 0.08, 1.55]`.
 * Divided cleanly into left (**Yellow / Blended**) and right (**Green**) cream-linen-lined compartments.
 * Uses a single `InstancedMesh` so even 200 seeds render in 1 draw call using `seedDropPose(index, total, phenotype, elapsedS)`.
 * Features a crisp canvas-painted wooden-and-brass tally plaque on the front bevel showing live counts.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { CanvasTexture, Color, InstancedMesh, Object3D, SRGBColorSpace } from 'three';
import { MATERIALS } from '../../../../scene/look';
import { TRAY, TRAY_POS } from '../../layout';
import { seedDropPose } from '../../physics/glide';
import type { Phenotype, SeedRecord, TraitCounts } from '../../types';
import { createLinenTexture, createWoodTexture, drawTallyPlaque } from '../garden/textures';

const MAX_SEEDS = 200;
const dummy = new Object3D();
const tempColor = new Color();

const BASE_COLORS: Record<Phenotype, string> = {
  yellow: '#e8c448',
  green: '#5d8f44',
  blended: '#9fb148',
};

export interface SeedTrayProps {
  /** Current harvested seeds to render. */
  seeds: readonly SeedRecord[];
  /** Live counts shown on the front tally plaque. */
  counts: TraitCounts;
  /** Whether seeds have been spilled from the pod into the tray. */
  podOpen: boolean;
  /** Returns elapsed lab time (seconds) since the pod opened, or -1 if closed. */
  getOpenElapsed: () => number;
  /** If true, renders seeds immediately settled in their tray slots (used by `MendelMini`). */
  settled?: boolean;
}

/** Walnut seed-sorting tray with instanced falling/settled peas and live tally plaque. */
export function SeedTray({ seeds, counts, podOpen, getOpenElapsed, settled = false }: SeedTrayProps) {
  const meshRef = useRef<InstancedMesh>(null);
  const hilumRef = useRef<InstancedMesh>(null);

  // Procedural wood, linen, and live tally plaque textures.
  const textures = useMemo(() => {
    const walnut = createWoodTexture('#5c3f28', '#332014', '#7e5a3a', 511, 2, 1);
    const linen = createLinenTexture(522);
    const tallyCanvas = document.createElement('canvas');
    tallyCanvas.width = 512;
    tallyCanvas.height = 96;
    drawTallyPlaque(tallyCanvas, 0, 0, 0);
    const tallyTex = new CanvasTexture(tallyCanvas);
    tallyTex.colorSpace = SRGBColorSpace;
    tallyTex.anisotropy = 4;
    return { walnut, linen, tallyCanvas, tallyTex };
  }, []);

  useEffect(() => {
    return () => {
      textures.walnut.dispose();
      textures.linen.dispose();
      textures.tallyTex.dispose();
    };
  }, [textures]);

  // Redraw front tally plaque whenever counts change.
  useEffect(() => {
    const shownY = podOpen || settled ? counts.yellow : 0;
    const shownG = podOpen || settled ? counts.green : 0;
    const shownB = podOpen || settled ? counts.blended : 0;
    drawTallyPlaque(textures.tallyCanvas, shownY, shownG, shownB, textures.tallyTex);
  }, [counts.yellow, counts.green, counts.blended, podOpen, settled, textures]);

  // Update per-instance seed colours whenever the seed list changes.
  useEffect(() => {
    const mesh = meshRef.current;
    const hilum = hilumRef.current;
    if (!mesh || !hilum) return;

    const count = Math.min(MAX_SEEDS, seeds.length);
    for (let i = 0; i < count; i += 1) {
      const seed = seeds[i];
      if (!seed) continue;
      tempColor.set(BASE_COLORS[seed.phenotype]);
      // Subtle organic lightness variation per seed.
      const shift = (((i * 29) % 7) - 3) * 0.015;
      tempColor.offsetHSL(0, 0, shift);
      mesh.setColorAt(i, tempColor);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [seeds]);

  // Update seed positions every frame as pure function of elapsed lab time.
  useFrame(() => {
    const mesh = meshRef.current;
    const hilum = hilumRef.current;
    if (!mesh || !hilum) return;

    const count = Math.min(MAX_SEEDS, seeds.length);
    const active = (podOpen || settled) && count > 0;
    mesh.count = active ? count : 0;
    hilum.count = active ? count : 0;
    if (!active) return;

    const elapsed = settled ? 10 : getOpenElapsed();
    const total = count;

    for (let i = 0; i < count; i += 1) {
      const seed = seeds[i];
      if (!seed) continue;
      const pose = seedDropPose(i, total, seed.phenotype, elapsed);
      const r = 0.115 * pose.scale;
      dummy.position.set(pose.x, pose.y, pose.z);
      dummy.rotation.set(i * 0.4, i * 0.7, 0);
      dummy.scale.setScalar(r);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      // Tiny dark hilum seed scar spot sitting on top-front of each pea.
      dummy.position.set(pose.x, pose.y + r * 0.55, pose.z + r * 0.65);
      dummy.scale.set(r * 0.28, r * 0.16, r * 0.22);
      dummy.updateMatrix();
      hilum.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    hilum.instanceMatrix.needsUpdate = true;
  });

  const w = TRAY.width;
  const d = TRAY.depth;
  const h = TRAY.wallHeight;
  const wallT = 0.14;
  // Base bottom sits flush at y = 0 (since tray base height is 0.16, centered at TRAY_POS[1] = 0.08).
  const baseY = 0;

  return (
    <group name="seed-tray">
      <group position={[TRAY_POS[0], baseY, TRAY_POS[2]]}>
        {/* Solid walnut tray base resting flush on soil at y = 0 */}
        <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, 0.12, d]} />
          <meshStandardMaterial map={textures.walnut} roughness={0.44} metalness={0} />
        </mesh>

        {/* Cream linen felt lining inside the left and right compartments */}
        <mesh position={[-w * 0.25, 0.125, 0]} receiveShadow>
          <boxGeometry args={[w * 0.46, 0.02, d - wallT * 2.1]} />
          <meshStandardMaterial map={textures.linen} roughness={0.94} metalness={0} />
        </mesh>
        <mesh position={[w * 0.25, 0.125, 0]} receiveShadow>
          <boxGeometry args={[w * 0.46, 0.02, d - wallT * 2.1]} />
          <meshStandardMaterial map={textures.linen} roughness={0.94} metalness={0} />
        </mesh>

        {/* Four outer walnut rim walls */}
        <mesh position={[0, h * 0.5 + 0.04, d * 0.5 - wallT * 0.5]} castShadow receiveShadow>
          <boxGeometry args={[w, h, wallT]} />
          <meshStandardMaterial map={textures.walnut} roughness={0.42} metalness={0} />
        </mesh>
        <mesh position={[0, h * 0.5 + 0.04, -d * 0.5 + wallT * 0.5]} castShadow receiveShadow>
          <boxGeometry args={[w, h, wallT]} />
          <meshStandardMaterial map={textures.walnut} roughness={0.42} metalness={0} />
        </mesh>
        <mesh position={[-w * 0.5 + wallT * 0.5, h * 0.5 + 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[wallT, h, d - wallT * 2]} />
          <meshStandardMaterial map={textures.walnut} roughness={0.42} metalness={0} />
        </mesh>
        <mesh position={[w * 0.5 - wallT * 0.5, h * 0.5 + 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[wallT, h, d - wallT * 2]} />
          <meshStandardMaterial map={textures.walnut} roughness={0.42} metalness={0} />
        </mesh>

        {/* Centre walnut divider wall separating Yellow (left) and Green (right) */}
        <mesh position={[0, h * 0.5 + 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.1, h * 0.96, d - wallT * 1.8]} />
          <meshStandardMaterial map={textures.walnut} roughness={0.42} metalness={0} />
        </mesh>

        {/* Brass corner studs on the front tray face */}
        <mesh position={[-w * 0.48, 0.16, d * 0.5 + 0.01]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.02, 10]} />
          <meshStandardMaterial {...MATERIALS.brass} />
        </mesh>
        <mesh position={[w * 0.48, 0.16, d * 0.5 + 0.01]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.02, 10]} />
          <meshStandardMaterial {...MATERIALS.brass} />
        </mesh>

        {/* Crisp brass-framed live tally plaque on the front bevel */}
        <group position={[0, 0.16, d * 0.5 + 0.012]}>
          <mesh castShadow>
            <boxGeometry args={[1.66, 0.28, 0.025]} />
            <meshStandardMaterial {...MATERIALS.brass} />
          </mesh>
          <mesh position={[0, 0, 0.015]}>
            <planeGeometry args={[1.56, 0.24]} />
            <meshStandardMaterial map={textures.tallyTex} roughness={0.62} metalness={0} />
          </mesh>
        </group>
      </group>

      {/* Instanced pea seeds (world-space coordinates from `seedDropPose`) */}
      <instancedMesh ref={meshRef} args={[undefined, undefined, MAX_SEEDS]} castShadow receiveShadow>
        <sphereGeometry args={[1, 14, 12]} />
        <meshStandardMaterial roughness={0.34} metalness={0} />
      </instancedMesh>
      <instancedMesh ref={hilumRef} args={[undefined, undefined, MAX_SEEDS]}>
        <sphereGeometry args={[1, 6, 5]} />
        <meshStandardMaterial color="#4c3a26" roughness={0.9} metalness={0} />
      </instancedMesh>
    </group>
  );
}
