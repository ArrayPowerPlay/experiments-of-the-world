/**
 * Quiet 17th-century furnishings for Newton's dark room: scholar's oak desk with books, open manuscript,
 * inkwell, quills, unlit candlestick and dividers; wooden chair; low wall shelf; corner chest; sepia sketch.
 * Every piece sits strictly behind z = -0.8 so the central light plane (z in [-0.8, 0.8], x in [-5.5, 6]) stays clear.
 */
import { useEffect, useMemo } from 'react';
import { DoubleSide } from 'three';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { createRandom } from '../../../../scene/random';
import { ROOM } from '../../layout';
import { DESK, ROOM_COLORS } from './roomConstants';
import { createFramedSketchTexture, createManuscriptTexture } from './roomSurfaces';
import type { Texture } from 'three';

export interface RoomFurnitureProps {
  /** Shared baked rough-hewn oak timber maps. */
  timber: { map: Texture; normalMap: Texture };
}

/** A single book descriptor placed on a shelf or desk stack. */
interface BookDef {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  rotZ: number;
  rotY: number;
  color: string;
}

/** Builds a row of muted, slightly irregular 17th-century leather volumes for the back-right wall shelf. */
function makeShelfBooks(shelfTopY: number, shelfZ: number): BookDef[] {
  const rand = createRandom(1666);
  const out: BookDef[] = [];
  let cursor = 1.18;
  let i = 0;
  while (cursor < 3.16) {
    const w = 0.085 + rand() * 0.065;
    const h = 0.56 + rand() * 0.24;
    const d = 0.32 + rand() * 0.07;
    const lean = i === 6 || i === 13 ? (rand() > 0.5 ? 0.14 : -0.14) : (rand() - 0.5) * 0.03;
    out.push({
      x: cursor + w / 2,
      y: shelfTopY + h / 2,
      z: shelfZ + (rand() - 0.5) * 0.035,
      w,
      h,
      d,
      rotZ: lean,
      rotY: (rand() - 0.5) * 0.04,
      color: ROOM_COLORS.bookColors[i % ROOM_COLORS.bookColors.length] ?? ROOM_COLORS.bookColors[0],
    });
    cursor += w + 0.012 + (lean !== 0 ? 0.05 : 0);
    i++;
  }
  return out;
}

/** Renders the desk, chair, shelf, chest and quiet wall sketch, all tucked behind the light path. */
export function RoomFurniture({ timber }: RoomFurnitureProps) {
  const manuscriptTex = useMemo(() => createManuscriptTexture(), []);
  const sketchTex = useMemo(() => createFramedSketchTexture(), []);
  const shelfTopY = 2.08;
  const shelfBooks = useMemo(() => makeShelfBooks(shelfTopY, -2.74), [shelfTopY]);

  useEffect(() => () => {
    manuscriptTex.dispose();
    sketchTex.dispose();
  }, [manuscriptTex, sketchTex]);

  const topY = DESK.height;
  const legH = DESK.height - DESK.topThick;
  const lx = DESK.width / 2 - 0.16;
  const lz = DESK.depth / 2 - 0.14;

  return (
    <group name="room-furniture">
      {/* === Scholar's Oak Desk (left-back, max z = -1.755) === */}
      <group name="scholar-desk" position={[DESK.x, 0, DESK.z]}>
        {/* Tabletop (warmer honey-oak than the wainscot behind it) */}
        <mesh position={[0, topY - DESK.topThick / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[DESK.width, DESK.topThick, DESK.depth]} />
          <meshStandardMaterial
            color="#f0dfd0"
            map={timber.map}
            normalMap={timber.normalMap}
            roughness={0.45}
          />
        </mesh>
        {/* Subtle edge trim apron beneath the tabletop */}
        <mesh position={[0, topY - DESK.topThick - 0.13, 0]} castShadow receiveShadow>
          <boxGeometry args={[DESK.width - 0.24, 0.26, DESK.depth - 0.22]} />
          <meshStandardMaterial color={ROOM_COLORS.timberBase} roughness={0.68} />
        </mesh>
        {/* Two recessed drawer fronts with small brass ring pulls */}
        {[-0.64, 0.64].map((dx, idx) => (
          <group key={idx} position={[dx, topY - DESK.topThick - 0.13, DESK.depth / 2 - 0.1]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[1.05, 0.19, 0.025]} />
              <meshStandardMaterial color={ROOM_COLORS.timberLight} roughness={0.64} />
            </mesh>
            <mesh position={[0, 0, 0.026]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <torusGeometry args={[0.036, 0.008, 8, 16]} />
              <meshStandardMaterial {...MATERIALS.brass} roughness={0.34} />
            </mesh>
          </group>
        ))}
        {/* Four sturdy turned/chamfered oak legs */}
        {([[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]] as const).map(([x, z], idx) => (
          <group key={idx} position={[x, legH / 2, z]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.12, legH, 0.12]} />
              <meshStandardMaterial
                color="#c8b49d"
                map={timber.map}
                roughness={0.7}
              />
            </mesh>
            <mesh position={[0, -legH / 2 + 0.06, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.15, 0.12, 0.15]} />
              <meshStandardMaterial color={ROOM_COLORS.timberDark} roughness={0.76} />
            </mesh>
          </group>
        ))}
        {/* Lower H-stretchers uniting the legs */}
        <mesh position={[-lx, 0.32, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.075, 0.075, DESK.depth - 0.28]} />
          <meshStandardMaterial color={ROOM_COLORS.timberBase} roughness={0.72} />
        </mesh>
        <mesh position={[lx, 0.32, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.075, 0.075, DESK.depth - 0.28]} />
          <meshStandardMaterial color={ROOM_COLORS.timberBase} roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.32, -0.06]} castShadow receiveShadow>
          <boxGeometry args={[DESK.width - 0.32, 0.075, 0.075]} />
          <meshStandardMaterial color={ROOM_COLORS.timberBase} roughness={0.72} />
        </mesh>

        {/* --- Props resting directly on topY --- */}
        {/* Stack of three leather-bound books on the left side */}
        <group position={[-0.92, topY, -0.08]}>
          <mesh position={[0, 0.055, 0]} rotation={[0, 0.12, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.62, 0.11, 0.44]} />
            <meshStandardMaterial color={ROOM_COLORS.bookColors[0]} roughness={0.82} />
          </mesh>
          <mesh position={[0.02, 0.155, -0.02]} rotation={[0, -0.08, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.56, 0.09, 0.4]} />
            <meshStandardMaterial color={ROOM_COLORS.bookColors[1]} roughness={0.84} />
          </mesh>
          <mesh position={[-0.01, 0.238, 0.01]} rotation={[0, 0.24, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.48, 0.075, 0.34]} />
            <meshStandardMaterial color={ROOM_COLORS.bookColors[2]} roughness={0.8} />
          </mesh>
          {/* Thin parchment page block visible at the fore-edge of bottom book */}
          <mesh position={[0.02, 0.055, 0.215]} rotation={[0, 0.12, 0]}>
            <boxGeometry args={[0.58, 0.082, 0.015]} />
            <meshStandardMaterial color={PALETTE.paper} roughness={0.92} />
          </mesh>
        </group>

        {/* Open manuscript notebook in the middle of the desk */}
        <group position={[0.08, topY + 0.004, 0.06]} rotation={[0, -0.09, 0]}>
          {/* Leather cover underneath */}
          <mesh position={[0, 0.01, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.92, 0.02, 0.62]} />
            <meshStandardMaterial color={ROOM_COLORS.bookColors[4]} roughness={0.82} />
          </mesh>
          {/* Left and right aged ivory pages */}
          <mesh position={[-0.22, 0.026, 0]} rotation={[0, 0, -0.04]} castShadow receiveShadow>
            <boxGeometry args={[0.42, 0.016, 0.56]} />
            <meshStandardMaterial map={manuscriptTex} roughness={0.9} />
          </mesh>
          <mesh position={[0.22, 0.026, 0]} rotation={[0, 0, 0.04]} castShadow receiveShadow>
            <boxGeometry args={[0.42, 0.016, 0.56]} />
            <meshStandardMaterial map={manuscriptTex} roughness={0.9} />
          </mesh>
        </group>

        {/* Loose parchment sheet slightly skewed */}
        <mesh position={[0.88, topY + 0.006, 0.16]} rotation={[-Math.PI / 2, 0, 0.34]} receiveShadow>
          <planeGeometry args={[0.46, 0.36]} />
          <meshStandardMaterial map={manuscriptTex} roughness={0.92} side={DoubleSide} />
        </mesh>

        {/* Glass/brass inkwell with a feathered quill resting in it */}
        <group position={[0.72, topY, -0.22]}>
          <mesh position={[0, 0.065, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.075, 0.095, 0.13, 14]} />
            <meshStandardMaterial color={ROOM_COLORS.ink} roughness={0.22} metalness={0.15} />
          </mesh>
          <mesh position={[0, 0.145, 0]} castShadow>
            <cylinderGeometry args={[0.042, 0.048, 0.036, 14]} />
            <meshStandardMaterial {...MATERIALS.brass} roughness={0.32} />
          </mesh>
          {/* Quill shaft + plume */}
          <group position={[0.02, 0.15, 0]} rotation={[0.18, 0.3, -0.34]}>
            <mesh position={[0, 0.22, 0]} castShadow>
              <cylinderGeometry args={[0.006, 0.011, 0.46, 6]} />
              <meshStandardMaterial color={ROOM_COLORS.quill} roughness={0.78} />
            </mesh>
            <mesh position={[0.018, 0.34, 0]} rotation={[0, 0, -0.08]} scale={[0.42, 1, 0.14]} castShadow>
              <sphereGeometry args={[0.16, 8, 8]} />
              <meshStandardMaterial color={ROOM_COLORS.quill} roughness={0.86} />
            </mesh>
          </group>
        </group>

        {/* Second quill lying across the loose parchment */}
        <group position={[0.92, topY + 0.014, 0.14]} rotation={[Math.PI / 2, 0.08, 0.9]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.005, 0.01, 0.42, 6]} />
            <meshStandardMaterial color={ROOM_COLORS.quill} roughness={0.78} />
          </mesh>
          <mesh position={[0.015, 0.12, 0]} scale={[0.38, 1, 0.12]}>
            <sphereGeometry args={[0.13, 8, 8]} />
            <meshStandardMaterial color={ROOM_COLORS.quill} roughness={0.88} />
          </mesh>
        </group>

        {/* Unlit brass candlestick with a beeswax stub (kept unlit so the sunbeam owns the light) */}
        <group position={[1.08, topY, -0.24]}>
          <mesh position={[0, 0.022, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.1, 0.14, 0.044, 18]} />
            <meshStandardMaterial {...MATERIALS.brass} roughness={0.34} />
          </mesh>
          <mesh position={[0, 0.15, 0]} castShadow>
            <cylinderGeometry args={[0.032, 0.048, 0.22, 14]} />
            <meshStandardMaterial {...MATERIALS.brass} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.265, 0]} castShadow>
            <cylinderGeometry args={[0.072, 0.045, 0.036, 16]} />
            <meshStandardMaterial {...MATERIALS.brass} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.36, 0]} castShadow>
            <cylinderGeometry args={[0.03, 0.034, 0.16, 12]} />
            <meshStandardMaterial color={ROOM_COLORS.beeswax} roughness={0.72} />
          </mesh>
          {/* Burnt wick */}
          <mesh position={[0, 0.452, 0]}>
            <cylinderGeometry args={[0.003, 0.003, 0.028, 6]} />
            <meshStandardMaterial color="#1d1a16" roughness={0.95} />
          </mesh>
        </group>
      </group>

      {/* === 17th-Century Slatted Oak Chair (tucked beside desk, max z approx -1.08) === */}
      <group name="scholar-chair" position={[-2.22, 0, -1.46]} rotation={[0, -0.46, 0]}>
        {/* Seat plank */}
        <mesh position={[0, 0.86, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.78, 0.07, 0.72]} />
          <meshStandardMaterial color={ROOM_COLORS.timberLight} roughness={0.68} />
        </mesh>
        {/* Legs */}
        {([[-0.31, -0.28], [0.31, -0.28], [-0.31, 0.28], [0.31, 0.28]] as const).map(([x, z], idx) => (
          <mesh key={idx} position={[x, 0.42, z]} castShadow receiveShadow>
            <boxGeometry args={[0.075, 0.84, 0.075]} />
            <meshStandardMaterial color={ROOM_COLORS.timberBase} roughness={0.72} />
          </mesh>
        ))}
        {/* Back uprights with finial caps */}
        {[-0.31, 0.31].map((x, idx) => (
          <group key={idx} position={[x, 1.38, -0.28]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.075, 1.04, 0.075]} />
              <meshStandardMaterial color={ROOM_COLORS.timberBase} roughness={0.72} />
            </mesh>
            <mesh position={[0, 0.56, 0]} castShadow>
              <sphereGeometry args={[0.052, 10, 8]} />
              <meshStandardMaterial color={ROOM_COLORS.timberDark} roughness={0.64} />
            </mesh>
          </group>
        ))}
        {/* Two curved/horizontal back slats */}
        {[1.26, 1.64].map((y, idx) => (
          <mesh key={idx} position={[0, y, -0.28]} castShadow receiveShadow>
            <boxGeometry args={[0.62, 0.14, 0.045]} />
            <meshStandardMaterial color={ROOM_COLORS.timberLight} roughness={0.7} />
          </mesh>
        ))}
        {/* Foot stretchers */}
        <mesh position={[0, 0.24, -0.28]} castShadow>
          <boxGeometry args={[0.62, 0.05, 0.05]} />
          <meshStandardMaterial color={ROOM_COLORS.timberDark} roughness={0.76} />
        </mesh>
        <mesh position={[0, 0.24, 0.28]} castShadow>
          <boxGeometry args={[0.62, 0.05, 0.05]} />
          <meshStandardMaterial color={ROOM_COLORS.timberDark} roughness={0.76} />
        </mesh>
      </group>

      {/* === Low Timber Wall Shelf with Quiet Volumes (centred inside back-right bay x = 0.8..3.75) === */}
      <group name="back-shelf">
        {/* Shelf plank */}
        <mesh position={[2.28, shelfTopY - 0.045, -2.7]} castShadow receiveShadow>
          <boxGeometry args={[2.45, 0.09, 0.54]} />
          <meshStandardMaterial color={ROOM_COLORS.timberBase} roughness={0.68} />
        </mesh>
        {/* Two carved wooden corbel brackets */}
        {[1.38, 3.18].map((bx, idx) => (
          <mesh key={idx} position={[bx, shelfTopY - 0.24, -2.78]} castShadow receiveShadow>
            <boxGeometry args={[0.1, 0.34, 0.36]} />
            <meshStandardMaterial color={ROOM_COLORS.timberDark} roughness={0.74} />
          </mesh>
        ))}
        {/* Muted leather-bound books */}
        {shelfBooks.map((b, idx) => (
          <mesh
            key={idx}
            position={[b.x, b.y, b.z]}
            rotation={[0, b.rotY, b.rotZ]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial color={b.color} roughness={0.86} />
          </mesh>
        ))}
        {/* Small brass sphere weight resting on the right end of the shelf */}
        <mesh position={[3.32, shelfTopY + 0.08, -2.66]} castShadow>
          <sphereGeometry args={[0.08, 16, 12]} />
          <meshStandardMaterial {...MATERIALS.brass} roughness={0.36} />
        </mesh>
      </group>

      {/* === Small Oak Storage Chest (centred inside far back-right bay x = 3.75..5.88) === */}
      <group name="storage-chest" position={[4.78, 0, -2.36]}>
        <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.45, 0.88, 0.78]} />
          <meshStandardMaterial
            color="#d8c0a2"
            map={timber.map}
            normalMap={timber.normalMap}
            roughness={0.56}
          />
        </mesh>
        {/* Lid overhang */}
        <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.52, 0.08, 0.84]} />
          <meshStandardMaterial color={ROOM_COLORS.timberLight} roughness={0.64} />
        </mesh>
        {/* Two iron strap bands + front lock plate */}
        {[-0.45, 0.45].map((ix, idx) => (
          <mesh key={idx} position={[ix, 0.46, 0.4]} castShadow>
            <boxGeometry args={[0.07, 0.86, 0.025]} />
            <meshStandardMaterial {...MATERIALS.iron} roughness={0.58} />
          </mesh>
        ))}
        <mesh position={[0, 0.68, 0.405]}>
          <boxGeometry args={[0.16, 0.14, 0.025]} />
          <meshStandardMaterial {...MATERIALS.brass} roughness={0.42} />
        </mesh>
      </group>

      {/* === Quiet Sepia Optics Sketch centred between the two posts above the desk (bay x = -4.6..-1.55) === */}
      <group name="framed-sketch" position={[-3.08, 3.35, ROOM.zBack + 0.028]}>
        {/* Outer timber frame */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.58, 1.2, 0.045]} />
          <meshStandardMaterial color={ROOM_COLORS.timberDark} roughness={0.72} />
        </mesh>
        {/* Muted sepia drawing inside */}
        <mesh position={[0, 0, 0.026]}>
          <planeGeometry args={[1.42, 1.04]} />
          <meshStandardMaterial map={sketchTex} roughness={0.94} />
        </mesh>
      </group>
    </group>
  );
}
