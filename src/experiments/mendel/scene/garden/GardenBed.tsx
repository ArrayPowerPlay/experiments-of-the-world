/**
 * Raised oak-and-walnut monastery garden bed resting flush on `TABLE_Y = -0.45` with its rich
 * dark soil top at `y = 0`. Dressed with bevelled wood planks, corner brass brackets, terracotta
 * path stones, a low cream limestone monastery wall & terracotta-topped arch backdrop at `z = -2.95`,
 * wooden stake markers (`P`, `F1`, `F2`), terracotta flower pots, and a small copper watering can.
 */
import { useEffect, useMemo } from 'react';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { StaticMerge } from '../../../../scene/StaticMerge';
import { BED, TABLE_Y } from '../../layout';
import {
  createLimestoneTexture,
  createSoilTextures,
  createStakeLabelTexture,
  createWoodTexture,
} from './textures';

/** Precomputed positions of flat terracotta stepping pebbles leading from the vines to the tray. */
const PATH_STONES: readonly (readonly [number, number, number, number])[] = [
  [-1.05, 0.018, -0.35, 0.24],
  [-0.55, 0.018, -0.58, 0.19],
  [0.05, 0.018, -0.48, 0.26],
  [0.68, 0.018, -0.52, 0.21],
  [1.18, 0.018, -0.25, 0.23],
  [-1.45, 0.018, 0.42, 0.18],
  [1.48, 0.018, 0.36, 0.2],
  [-3.85, 0.018, 1.35, 0.22],
  [3.92, 0.018, 1.25, 0.2],
  [-3.45, 0.018, 0.52, 0.16],
  [3.52, 0.018, 0.48, 0.17],
];

/** Small wooden garden stake marker painted with a crisp label (`P`, `F1`, `F2`). */
function GardenStake({
  position,
  rotationY = 0,
  texture,
}: {
  position: readonly [number, number, number];
  rotationY?: number;
  texture: ReturnType<typeof createStakeLabelTexture>;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Wooden shaft planted firmly into soil (bottom at y = -0.08). */}
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.055, 0.48, 0.032]} />
        <meshStandardMaterial {...MATERIALS.woodDark} />
      </mesh>
      {/* Painted plank plaque */}
      <mesh position={[0, 0.34, 0.022]} castShadow receiveShadow>
        <boxGeometry args={[0.38, 0.2, 0.028]} />
        <meshStandardMaterial color="#e8dcc2" roughness={0.82} metalness={0} />
      </mesh>
      {/* Crisp painted label face */}
      <mesh position={[0, 0.34, 0.038]}>
        <planeGeometry args={[0.36, 0.18]} />
        <meshStandardMaterial map={texture} roughness={0.85} metalness={0} />
      </mesh>
    </group>
  );
}

/** Hand-thrown terracotta flower pot resting flush at `y = 0`. */
function TerracottaPot({ position, scale = 1 }: { position: readonly [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      {/* Pot body: height 0.36, bottom flush at y = 0 */}
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.19, 0.13, 0.36, 18]} />
        <meshStandardMaterial color={PALETTE.terracotta} roughness={0.86} metalness={0} />
      </mesh>
      {/* Rolled collar rim */}
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.21, 0.2, 0.065, 18]} />
        <meshStandardMaterial color="#c47247" roughness={0.82} metalness={0} />
      </mesh>
      {/* Dark soil inside pot */}
      <mesh position={[0, 0.355, 0]} receiveShadow>
        <cylinderGeometry args={[0.18, 0.18, 0.02, 16]} />
        <meshStandardMaterial color="#463125" roughness={0.98} metalness={0} />
      </mesh>
      {/* Small rosemary / herb tuft */}
      <mesh position={[0, 0.43, 0]} castShadow>
        <dodecahedronGeometry args={[0.1, 0]} />
        <meshStandardMaterial color="#5d7840" roughness={0.9} metalness={0} />
      </mesh>
      <mesh position={[0.07, 0.4, 0.04]} castShadow>
        <dodecahedronGeometry args={[0.075, 0]} />
        <meshStandardMaterial color="#6d8649" roughness={0.9} metalness={0} />
      </mesh>
    </group>
  );
}

/** Small hammered copper monastery watering can resting flush at `y = 0`. */
function WateringCan({ position, rotationY = 0 }: { position: readonly [number, number, number]; rotationY?: number }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Main body: height 0.42, bottom flush at y = 0 */}
      <mesh position={[0, 0.21, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.16, 0.19, 0.42, 18]} />
        <meshStandardMaterial color="#c87b4a" roughness={0.38} metalness={0.88} />
      </mesh>
      {/* Neck shoulder */}
      <mesh position={[0, 0.43, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.11, 0.16, 0.06, 16]} />
        <meshStandardMaterial color="#b86d3e" roughness={0.38} metalness={0.88} />
      </mesh>
      {/* Brass rim ring */}
      <mesh position={[0, 0.46, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.11, 0.015, 8, 18]} />
        <meshStandardMaterial {...MATERIALS.brass} />
      </mesh>
      {/* Angled pouring spout */}
      <mesh position={[0.24, 0.29, 0]} rotation={[0, 0, -0.78]} castShadow>
        <cylinderGeometry args={[0.025, 0.052, 0.42, 12]} />
        <meshStandardMaterial color="#c87b4a" roughness={0.38} metalness={0.88} />
      </mesh>
      {/* Brass sprinkler rose */}
      <mesh position={[0.41, 0.44, 0]} rotation={[0, 0, -0.78]} castShadow>
        <cylinderGeometry args={[0.068, 0.026, 0.075, 14]} />
        <meshStandardMaterial {...MATERIALS.brass} />
      </mesh>
      {/* Curved back handle */}
      <mesh position={[-0.19, 0.26, 0]} rotation={[0, 0, Math.PI * 0.5]} castShadow>
        <torusGeometry args={[0.14, 0.016, 8, 16, Math.PI]} />
        <meshStandardMaterial {...MATERIALS.brass} />
      </mesh>
      {/* Top carry arch */}
      <mesh position={[0, 0.47, 0]} castShadow>
        <torusGeometry args={[0.15, 0.014, 8, 16, Math.PI]} />
        <meshStandardMaterial {...MATERIALS.brass} />
      </mesh>
    </group>
  );
}

/** Static oak-and-walnut raised monastery garden bed with soil, stone arch backdrop, and props. */
export function GardenBed() {
  const bedW = BED.xMax - BED.xMin;
  const bedD = BED.zMax - BED.zMin;
  const rimThick = 0.26;
  const plinthBottom = TABLE_Y;
  const rimTop = BED.rimHeight;
  const wallH = rimTop - plinthBottom;
  const wallCenterY = (rimTop + plinthBottom) * 0.5;

  const textures = useMemo(() => {
    const oak = createWoodTexture('#b08252', '#704929', '#cca06d', 111, 2, 1);
    const walnut = createWoodTexture('#5e422b', '#362316', '#7b5a3c', 122, 2, 1);
    const soil = createSoilTextures(211);
    const stone = createLimestoneTexture(311);
    const stakeP = createStakeLabelTexture('P');
    const stakeF1 = createStakeLabelTexture('F1');
    const stakeF2 = createStakeLabelTexture('F2');
    return { oak, walnut, soil, stone, stakeP, stakeF1, stakeF2 };
  }, []);

  useEffect(() => {
    return () => {
      textures.oak.dispose();
      textures.walnut.dispose();
      textures.soil.map.dispose();
      textures.soil.bumpMap.dispose();
      textures.stone.dispose();
      textures.stakeP.dispose();
      textures.stakeF1.dispose();
      textures.stakeF2.dispose();
    };
  }, [textures]);

  const cornerPositions: readonly (readonly [number, number])[] = [
    [BED.xMin - 0.02, BED.zMin - 0.02],
    [BED.xMax + 0.02, BED.zMin - 0.02],
    [BED.xMin - 0.02, BED.zMax + 0.02],
    [BED.xMax + 0.02, BED.zMax + 0.02],
  ];

  return (
    <group name="garden-bed">
      {/* Rich dark garden soil filling the raised bed, top flush at y = 0 */}
      <mesh position={[0, -0.225, 0]} receiveShadow>
        <boxGeometry args={[bedW - rimThick * 1.4, 0.45, bedD - rimThick * 1.4]} />
        <meshStandardMaterial
          map={textures.soil.map}
          bumpMap={textures.soil.bumpMap}
          bumpScale={0.035}
          roughness={0.98}
          metalness={0}
        />
      </mesh>

      {/* Bevelled oak-and-walnut plank rims resting flush on TABLE_Y = -0.45 */}
      <StaticMerge>
        {/* Front & back planks */}
        <mesh position={[0, wallCenterY, BED.zMax - rimThick * 0.5]} castShadow receiveShadow>
          <boxGeometry args={[bedW, wallH, rimThick]} />
          <meshStandardMaterial map={textures.oak} roughness={0.62} metalness={0} />
        </mesh>
        <mesh position={[0, wallCenterY, BED.zMin + rimThick * 0.5]} castShadow receiveShadow>
          <boxGeometry args={[bedW, wallH, rimThick]} />
          <meshStandardMaterial map={textures.oak} roughness={0.62} metalness={0} />
        </mesh>
        {/* Left & right planks */}
        <mesh position={[BED.xMin + rimThick * 0.5, wallCenterY, 0]} castShadow receiveShadow>
          <boxGeometry args={[rimThick, wallH, bedD - rimThick * 2]} />
          <meshStandardMaterial map={textures.walnut} roughness={0.55} metalness={0} />
        </mesh>
        <mesh position={[BED.xMax - rimThick * 0.5, wallCenterY, 0]} castShadow receiveShadow>
          <boxGeometry args={[rimThick, wallH, bedD - rimThick * 2]} />
          <meshStandardMaterial map={textures.walnut} roughness={0.55} metalness={0} />
        </mesh>

        {/* Top walnut bevel coping cap */}
        <mesh position={[0, rimTop + 0.02, BED.zMax - rimThick * 0.5]} castShadow receiveShadow>
          <boxGeometry args={[bedW + 0.08, 0.045, rimThick + 0.06]} />
          <meshStandardMaterial map={textures.walnut} roughness={0.44} metalness={0} />
        </mesh>
        <mesh position={[0, rimTop + 0.02, BED.zMin + rimThick * 0.5]} castShadow receiveShadow>
          <boxGeometry args={[bedW + 0.08, 0.045, rimThick + 0.06]} />
          <meshStandardMaterial map={textures.walnut} roughness={0.44} metalness={0} />
        </mesh>
        <mesh position={[BED.xMin + rimThick * 0.5, rimTop + 0.02, 0]} castShadow receiveShadow>
          <boxGeometry args={[rimThick + 0.06, 0.045, bedD - rimThick * 1.8]} />
          <meshStandardMaterial map={textures.walnut} roughness={0.44} metalness={0} />
        </mesh>
        <mesh position={[BED.xMax - rimThick * 0.5, rimTop + 0.02, 0]} castShadow receiveShadow>
          <boxGeometry args={[rimThick + 0.06, 0.045, bedD - rimThick * 1.8]} />
          <meshStandardMaterial map={textures.walnut} roughness={0.44} metalness={0} />
        </mesh>

        {/* Solid dark walnut bottom base skirt resting flush on TABLE_Y */}
        <mesh position={[0, TABLE_Y + 0.04, 0]} receiveShadow>
          <boxGeometry args={[bedW + 0.14, 0.08, bedD + 0.14]} />
          <meshStandardMaterial {...MATERIALS.walnut} />
        </mesh>

        {/* Corner brass brackets & corner cap plates */}
        {cornerPositions.map(([cx, cz], i) => (
          <group key={i} position={[cx, wallCenterY, cz]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.14, wallH + 0.03, 0.14]} />
              <meshStandardMaterial {...MATERIALS.brass} />
            </mesh>
          </group>
        ))}

        {/* Terracotta path stepping pebbles between parent row and tray */}
        {PATH_STONES.map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]} rotation={[0, i * 0.9, 0]} receiveShadow>
            <cylinderGeometry args={[r, r * 1.08, 0.04, 9]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#c97e53' : '#bc9b7c'} roughness={0.88} metalness={0} />
          </mesh>
        ))}
      </StaticMerge>

      {/* Low cream limestone monastery wall & terracotta-topped arch backdrop at z = -2.95 */}
      <group name="monastery-wall" position={[0, 0, -2.92]}>
        {/* Main low limestone wall resting on soil at y = 0 */}
        <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
          <boxGeometry args={[9.6, 1.04, 0.34]} />
          <meshStandardMaterial map={textures.stone} roughness={0.86} metalness={0} />
        </mesh>
        {/* Terracotta roof coping tiles along the wall top */}
        <mesh position={[-3.3, 1.09, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.15, 0.11, 0.44]} />
          <meshStandardMaterial color={PALETTE.terracotta} roughness={0.84} metalness={0} />
        </mesh>
        <mesh position={[3.3, 1.09, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.15, 0.11, 0.44]} />
          <meshStandardMaterial color={PALETTE.terracotta} roughness={0.84} metalness={0} />
        </mesh>
        {/* Central abbey arch piers */}
        <mesh position={[-1.55, 1.15, 0.02]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 2.3, 0.44]} />
          <meshStandardMaterial map={textures.stone} roughness={0.84} metalness={0} />
        </mesh>
        <mesh position={[1.55, 1.15, 0.02]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 2.3, 0.44]} />
          <meshStandardMaterial map={textures.stone} roughness={0.84} metalness={0} />
        </mesh>
        {/* Stone semicircle arch header */}
        <mesh position={[0, 1.55, 0.02]} castShadow receiveShadow>
          <torusGeometry args={[1.55, 0.21, 12, 32, Math.PI]} />
          <meshStandardMaterial map={textures.stone} roughness={0.84} metalness={0} />
        </mesh>
        {/* Terracotta arch crown cap */}
        <mesh position={[0, 1.58, 0.02]} castShadow>
          <torusGeometry args={[1.72, 0.075, 8, 32, Math.PI]} />
          <meshStandardMaterial color={PALETTE.terracotta} roughness={0.84} metalness={0} />
        </mesh>
      </group>

      {/* Painted wooden garden stake markers */}
      <GardenStake position={[-3.7, 0, -0.5]} rotationY={0.28} texture={textures.stakeP} />
      <GardenStake position={[-1.6, 0, 0.52]} rotationY={0.18} texture={textures.stakeF1} />
      <GardenStake position={[1.65, 0, 0.52]} rotationY={-0.18} texture={textures.stakeF2} />

      {/* Hand-thrown terracotta pots & hammered copper watering can resting flush at y = 0 */}
      <TerracottaPot position={[-4.25, 0, -1.55]} scale={1.15} />
      <TerracottaPot position={[-4.0, 0, -0.95]} scale={0.78} />
      <TerracottaPot position={[4.2, 0, -1.4]} scale={0.95} />
      <WateringCan position={[3.88, 0, 1.9]} rotationY={-2.35} />
    </group>
  );
}
