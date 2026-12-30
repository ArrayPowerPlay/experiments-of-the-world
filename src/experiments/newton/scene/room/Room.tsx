/**
 * The complete 1666 dark-room architecture for the Newton prism lesson:
 * cut-open like a doll's house on the walnut table, with oak plank floor, lime plaster walls,
 * structural timbers, cutaway ceiling joists, a sunlit golden-limestone exterior left wall with
 * a closed planked shutter pierced by the exact circular hole (`HOLE`), a quiet chalk-white right
 * wall (`WALL_X`) to catch the spectrum, and period study furniture tucked safely behind z = -0.8.
 */
import { useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { Vector2 } from 'three';
import { MATERIALS } from '../../../../scene/look';
import { bakeSurface } from '../../../../scene/textures/bakeSurface';
import { WALNUT } from '../../../../scene/textures/surfaces';
import { StaticMerge } from '../../../../scene/StaticMerge';
import { HOLE, ROOM } from '../../layout';
import { ROOM_COLORS, ROOM_SHELL } from './roomConstants';
import { RoomFurniture } from './RoomFurniture';
import {
  buildDioramaPlinth,
  buildExteriorStoneCladding,
  buildPiercedLeftWall,
  buildRoundedFloor,
  buildShutterWithHole,
  buildSizedBox,
} from './roomShell';
import {
  AGED_PLASTER,
  COTSWOLD_STONE,
  HEWN_TIMBER,
  OAK_PLANKS,
  SCREEN_PLASTER,
  SHUTTER_BOARDS,
} from './roomSurfaces';

const PLANK_BUMP = new Vector2(0.7, 0.7);
const PLASTER_BUMP = new Vector2(0.55, 0.55);
const STONE_BUMP = new Vector2(1.0, 1.0);
const TIMBER_BUMP = new Vector2(0.65, 0.65);

/** Vertical oak studs spaced cleanly around the desk, shelf and chest bays so no post crosses furniture or art. */
const BACK_STUD_XS = [-5.88, -4.6, -1.55, 0.8, 3.75, 5.88] as const;

/** Cutaway stub ceiling joists projecting only to ROOM_SHELL.joistEndZ (-2.05). */
const JOIST_XS = [-5.0, -3.0, -1.0, 1.0, 3.0, 5.0] as const;

/** Renders the physical 1666 room shell, shutter with hole, exterior stone surround, and desk/shelf furniture. */
export function Room() {
  const gl = useThree((s) => s.gl);

  // Only the floor is glossy enough for a roughness texture of its own: every texture costs time when the page opens.
  const tex = useMemo(() => ({
    planks: {
      map: bakeSurface(gl, OAK_PLANKS, 'map'),
      normalMap: bakeSurface(gl, OAK_PLANKS, 'normalMap'),
      roughnessMap: bakeSurface(gl, OAK_PLANKS, 'roughnessMap'),
    },
    plaster: {
      map: bakeSurface(gl, AGED_PLASTER, 'map'),
      normalMap: bakeSurface(gl, AGED_PLASTER, 'normalMap'),
    },
    screen: {
      map: bakeSurface(gl, SCREEN_PLASTER, 'map'),
      normalMap: bakeSurface(gl, SCREEN_PLASTER, 'normalMap'),
    },
    timber: {
      map: bakeSurface(gl, HEWN_TIMBER, 'map'),
      normalMap: bakeSurface(gl, HEWN_TIMBER, 'normalMap'),
    },
    stone: {
      map: bakeSurface(gl, COTSWOLD_STONE, 'map'),
      normalMap: bakeSurface(gl, COTSWOLD_STONE, 'normalMap'),
    },
    shutter: {
      map: bakeSurface(gl, SHUTTER_BOARDS, 'map'),
      normalMap: bakeSurface(gl, SHUTTER_BOARDS, 'normalMap'),
    },
    walnut: {
      map: bakeSurface(gl, WALNUT, 'map'),
      normalMap: bakeSurface(gl, WALNUT, 'normalMap'),
      roughnessMap: bakeSurface(gl, WALNUT, 'roughnessMap'),
    },
  }), [gl]);

  const geos = useMemo(() => ({
    plinth: buildDioramaPlinth(),
    leftWall: buildPiercedLeftWall(),
    exteriorStone: buildExteriorStoneCladding(),
    shutter: buildShutterWithHole(0.085),
    floor: buildRoundedFloor(),
    backWall: buildSizedBox(ROOM.xMax - ROOM.xMin + ROOM.wall * 2, ROOM.yTop, ROOM.wall, 5.2),
    rightWall: buildSizedBox(ROOM.wall, ROOM.yTop, ROOM.zFront - (ROOM.zBack - ROOM.wall), 5.0),
    rightStone: buildSizedBox(0.035, ROOM.yTop, ROOM.zFront - (ROOM.zBack - ROOM.wall), 4.4),
  }), []);

  useEffect(() => () => {
    Object.values(geos).forEach((g) => g.dispose());
  }, [geos]);

  const roomW = ROOM.xMax - ROOM.xMin;
  const roomD = ROOM.zFront - ROOM.zBack;
  const winW = ROOM_SHELL.winZMax - ROOM_SHELL.winZMin;
  const winH = ROOM_SHELL.winYMax - ROOM_SHELL.winYMin;
  const winCZ = (ROOM_SHELL.winZMin + ROOM_SHELL.winZMax) / 2;
  const winCY = (ROOM_SHELL.winYMin + ROOM_SHELL.winYMax) / 2;
  const leftLen = ROOM_SHELL.leftCutZ - (ROOM.zBack - ROOM.wall);
  const leftCZ = (ROOM_SHELL.leftCutZ + ROOM.zBack - ROOM.wall) / 2;
  const joistLen = ROOM_SHELL.joistEndZ - ROOM.zBack;
  const joistCZ = (ROOM_SHELL.joistEndZ + ROOM.zBack) / 2;

  return (
    <StaticMerge>
      <group name="newton-room">
        {/* === Crafted Walnut Diorama Plinth resting flat on TABLE_Y === */}
        <mesh name="room-plinth" geometry={geos.plinth} receiveShadow castShadow>
          <meshStandardMaterial
            {...MATERIALS.walnut}
            color={ROOM_COLORS.plinthTint}
            map={tex.walnut.map}
            normalMap={tex.walnut.normalMap}
            roughnessMap={tex.walnut.roughnessMap}
            roughness={0.62}
          />
        </mesh>

        {/* === Worn Honey-Oak Plank Floor with Rounded Front Edge (top strictly at ROOM.yFloor = 0) === */}
        <mesh
          name="room-floor"
          geometry={geos.floor}
          position={[0, ROOM.yFloor - 0.045, (ROOM.zBack + ROOM.zFront) / 2]}
          receiveShadow
        >
          <meshStandardMaterial
            color="#ffffff"
            map={tex.planks.map}
            normalMap={tex.planks.normalMap}
            normalScale={PLANK_BUMP}
            roughnessMap={tex.planks.roughnessMap}
            roughness={1}
          />
        </mesh>

        {/* === Back Wall: aged lime plaster + dark oak wainscot + studs + cutaway joists === */}
        <group name="back-wall">
          <mesh
            geometry={geos.backWall}
            position={[0, ROOM.yTop / 2, ROOM.zBack - ROOM.wall / 2]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color="#ffffff"
              map={tex.plaster.map}
              normalMap={tex.plaster.normalMap}
              normalScale={PLASTER_BUMP}
              roughness={0.94}
            />
          </mesh>

          {/* Exterior stone backing behind the back wall (visible when orbiting behind) */}
          <mesh position={[0, ROOM.yTop / 2, ROOM.zBack - ROOM.wall - 0.018]} receiveShadow>
            <boxGeometry args={[roomW + ROOM.wall * 2 + 0.04, ROOM.yTop, 0.036]} />
            <meshStandardMaterial
              color="#d8ceb8"
              map={tex.stone.map}
              normalMap={tex.stone.normalMap}
              roughness={0.9}
            />
          </mesh>

          {/* Dark oak lower wainscot panelling (quiet mid-oak so the desk separates cleanly) */}
          <mesh position={[0, ROOM_SHELL.wainscotH / 2, ROOM.zBack + 0.035]} receiveShadow castShadow>
            <boxGeometry args={[roomW, ROOM_SHELL.wainscotH, 0.07]} />
            <meshStandardMaterial
              color={ROOM_COLORS.wainscotBase}
              normalMap={tex.timber.normalMap}
              normalScale={TIMBER_BUMP}
              roughness={0.69}
            />
          </mesh>
          {/* Dado rail capping the wainscot */}
          <mesh position={[0, ROOM_SHELL.wainscotH + 0.04, ROOM.zBack + 0.06]} receiveShadow castShadow>
            <boxGeometry args={[roomW, 0.1, 0.12]} />
            <meshStandardMaterial color={ROOM_COLORS.timberDark} roughness={0.68} />
          </mesh>
          {/* Low baseboard */}
          <mesh position={[0, 0.11, ROOM.zBack + 0.075]} receiveShadow castShadow>
            <boxGeometry args={[roomW, 0.22, 0.05]} />
            <meshStandardMaterial color={ROOM_COLORS.timberDark} roughness={0.74} />
          </mesh>

          {/* Vertical structural oak studs */}
          {BACK_STUD_XS.map((sx) => (
            <mesh key={sx} position={[sx, ROOM.yTop / 2, ROOM.zBack + ROOM_SHELL.beamDepth / 2]} castShadow receiveShadow>
              <boxGeometry args={[0.24, ROOM.yTop, ROOM_SHELL.beamDepth]} />
              <meshStandardMaterial
                color="#cbb8a3"
                map={tex.timber.map}
                normalMap={tex.timber.normalMap}
                roughness={0.69}
              />
            </mesh>
          ))}

          {/* Heavy horizontal top tie beam along back wall */}
          <mesh position={[0, ROOM.yTop - 0.16, ROOM.zBack + 0.12]} castShadow receiveShadow>
            <boxGeometry args={[roomW + ROOM.wall * 2, 0.32, 0.24]} />
            <meshStandardMaterial
              color="#cbb8a3"
              map={tex.timber.map}
              normalMap={tex.timber.normalMap}
              roughness={0.67}
            />
          </mesh>

          {/* Short cutaway ceiling joists projecting only behind z = -2.05 */}
          {JOIST_XS.map((jx) => (
            <mesh key={jx} position={[jx, ROOM.yTop - 0.14, joistCZ]} castShadow receiveShadow>
              <boxGeometry args={[0.2, 0.24, joistLen]} />
              <meshStandardMaterial color={ROOM_COLORS.timberBase} roughness={0.76} />
            </mesh>
          ))}

          {/* Top warm timber-and-plaster cutaway cap */}
          <group position={[0, ROOM.yTop + 0.025, ROOM.zBack - ROOM.wall / 2]}>
            <mesh>
              <boxGeometry args={[roomW + ROOM.wall * 2 + 0.06, 0.05, 0.14]} />
              <meshStandardMaterial color={ROOM_COLORS.cutTimber} roughness={0.68} />
            </mesh>
            <mesh position={[0, 0, 0.11]}>
              <boxGeometry args={[roomW + ROOM.wall * 2 + 0.06, 0.05, 0.09]} />
              <meshStandardMaterial color={ROOM_COLORS.cutPlaster} roughness={0.86} />
            </mesh>
            <mesh position={[0, 0, -0.12]}>
              <boxGeometry args={[roomW + ROOM.wall * 2 + 0.06, 0.05, 0.11]} />
              <meshStandardMaterial color={ROOM_COLORS.exteriorStoneBase} roughness={0.84} />
            </mesh>
          </group>
        </group>

        {/* === Right Wall (`WALL_X = 6`): calm warm off-white plaster screen in shade === */}
        <group name="right-wall">
          <mesh
            geometry={geos.rightWall}
            position={[ROOM.xMax + ROOM.wall / 2, ROOM.yTop / 2, (ROOM.zBack - ROOM.wall + ROOM.zFront) / 2]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color="#ffffff"
              map={tex.screen.map}
              normalMap={tex.screen.normalMap}
              roughness={0.93}
            />
          </mesh>

          {/* Exterior golden stone face on outside of the right wall */}
          <mesh
            geometry={geos.rightStone}
            position={[ROOM.xMax + ROOM.wall + 0.018, ROOM.yTop / 2, (ROOM.zBack - ROOM.wall + ROOM.zFront) / 2]}
            receiveShadow
          >
            <meshStandardMaterial
              color="#ffffff"
              map={tex.stone.map}
              normalMap={tex.stone.normalMap}
              normalScale={STONE_BUMP}
              roughness={0.9}
            />
          </mesh>

          {/* Layered warm plaster-over-timber front corner cut edge */}
          <group position={[ROOM.xMax + ROOM.wall / 2, ROOM.yTop / 2, ROOM.zFront + 0.022]}>
            <mesh>
              <boxGeometry args={[0.14, ROOM.yTop, 0.044]} />
              <meshStandardMaterial color={ROOM_COLORS.cutTimber} roughness={0.68} />
            </mesh>
            <mesh position={[-0.11, 0, 0]}>
              <boxGeometry args={[0.09, ROOM.yTop, 0.044]} />
              <meshStandardMaterial color={ROOM_COLORS.cutPlaster} roughness={0.86} />
            </mesh>
            <mesh position={[0.12, 0, 0]}>
              <boxGeometry args={[0.11, ROOM.yTop, 0.044]} />
              <meshStandardMaterial color={ROOM_COLORS.exteriorStoneBase} roughness={0.84} />
            </mesh>
          </group>
          {/* Top warm timber-and-plaster cutaway cap */}
          <group position={[ROOM.xMax + ROOM.wall / 2, ROOM.yTop + 0.025, (ROOM.zBack - ROOM.wall + ROOM.zFront) / 2]}>
            <mesh>
              <boxGeometry args={[0.14, 0.05, roomD + ROOM.wall + 0.06]} />
              <meshStandardMaterial color={ROOM_COLORS.cutTimber} roughness={0.68} />
            </mesh>
            <mesh position={[-0.11, 0, 0]}>
              <boxGeometry args={[0.09, 0.05, roomD + ROOM.wall + 0.06]} />
              <meshStandardMaterial color={ROOM_COLORS.cutPlaster} roughness={0.86} />
            </mesh>
            <mesh position={[0.12, 0, 0]}>
              <boxGeometry args={[0.11, 0.05, roomD + ROOM.wall + 0.06]} />
              <meshStandardMaterial color={ROOM_COLORS.exteriorStoneBase} roughness={0.84} />
            </mesh>
          </group>
          {/* Low quiet baseboard strip painted flush along bottom outer edge (keeps x = 6.0 exact) */}
          <mesh position={[ROOM.xMax - 0.004, 0.09, (ROOM.zBack + ROOM.zFront) / 2]} receiveShadow>
            <boxGeometry args={[0.008, 0.18, roomD]} />
            <meshStandardMaterial color="#b3a48e" roughness={0.94} />
          </mesh>
        </group>

        {/* === Left Wall: pierced for window, cut cleanly at z = 0.7, sunlit stone exterior === */}
        <group name="left-wall">
          {/* Core interior plaster pierced wall */}
          <mesh
            geometry={geos.leftWall}
            position={[ROOM.xMin - ROOM.wall, 0, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color="#ffffff"
              map={tex.plaster.map}
              normalMap={tex.plaster.normalMap}
              normalScale={PLASTER_BUMP}
              roughness={0.94}
            />
          </mesh>

          {/* Sunlit Woolsthorpe golden limestone cladding on the outside face */}
          <mesh
            geometry={geos.exteriorStone}
            position={[ROOM.xMin - ROOM.wall - 0.036, 0, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color="#ffffff"
              map={tex.stone.map}
              normalMap={tex.stone.normalMap}
              normalScale={STONE_BUMP}
              roughness={0.9}
            />
          </mesh>

          {/* Layered cutaway edge at z = 0.7 showing warm plaster over oak timber over exterior stone */}
          <group position={[ROOM.xMin - ROOM.wall / 2 - 0.015, ROOM.yTop / 2, ROOM_SHELL.leftCutZ + 0.022]}>
            {/* Inner plaster layer */}
            <mesh position={[0.125, 0, 0]} receiveShadow>
              <boxGeometry args={[0.085, ROOM.yTop, 0.044]} />
              <meshStandardMaterial color={ROOM_COLORS.cutPlaster} roughness={0.86} />
            </mesh>
            {/* Warm honey-timber structural core */}
            <mesh position={[0.01, 0, 0]} receiveShadow>
              <boxGeometry args={[0.15, ROOM.yTop, 0.046]} />
              <meshStandardMaterial
                color={ROOM_COLORS.cutTimber}
                map={tex.timber.map}
                roughness={0.7}
              />
            </mesh>
            {/* Exterior limestone cladding edge */}
            <mesh position={[-0.125, 0, 0]} receiveShadow>
              <boxGeometry args={[0.115, ROOM.yTop, 0.044]} />
              <meshStandardMaterial color={ROOM_COLORS.exteriorStoneBase} roughness={0.84} />
            </mesh>
          </group>
          {/* Top warm timber-and-plaster cutaway cap */}
          <group position={[ROOM.xMin - ROOM.wall / 2 - 0.015, ROOM.yTop + 0.025, leftCZ]}>
            <mesh position={[0.125, 0, 0]}>
              <boxGeometry args={[0.085, 0.05, leftLen + 0.04]} />
              <meshStandardMaterial color={ROOM_COLORS.cutPlaster} roughness={0.86} />
            </mesh>
            <mesh position={[0.01, 0, 0]}>
              <boxGeometry args={[0.15, 0.05, leftLen + 0.04]} />
              <meshStandardMaterial color={ROOM_COLORS.cutTimber} roughness={0.68} />
            </mesh>
            <mesh position={[-0.125, 0, 0]}>
              <boxGeometry args={[0.115, 0.05, leftLen + 0.04]} />
              <meshStandardMaterial color={ROOM_COLORS.exteriorStoneBase} roughness={0.84} />
            </mesh>
          </group>

          {/* Low interior oak baseboard along left wall */}
          <mesh position={[ROOM.xMin + 0.025, 0.11, leftCZ]} receiveShadow castShadow>
            <boxGeometry args={[0.05, 0.22, leftLen - 0.05]} />
            <meshStandardMaterial color={ROOM_COLORS.timberDark} roughness={0.74} />
          </mesh>

          {/* === Window Frame, Sunlit Niche, Exterior Stone Sill & Lintel === */}
          {/* Exterior projecting stone sill */}
          <mesh position={[ROOM.xMin - ROOM.wall - 0.1, ROOM_SHELL.winYMin - 0.09, winCZ]} castShadow receiveShadow>
            <boxGeometry args={[0.28, 0.16, winW + 0.3]} />
            <meshStandardMaterial color="#e5cfa6" roughness={0.82} />
          </mesh>
          {/* Exterior projecting stone lintel */}
          <mesh position={[ROOM.xMin - ROOM.wall - 0.08, ROOM_SHELL.winYMax + 0.11, winCZ]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 0.2, winW + 0.34]} />
            <meshStandardMaterial color="#e5cfa6" roughness={0.8} />
          </mesh>
          {/* Exterior back stone jamb */}
          <mesh position={[ROOM.xMin - ROOM.wall - 0.055, winCY, ROOM_SHELL.winZMin - 0.09]} castShadow receiveShadow>
            <boxGeometry args={[0.12, winH + 0.04, 0.16]} />
            <meshStandardMaterial color={ROOM_COLORS.exteriorStoneBase} roughness={0.82} />
          </mesh>
          {/* Slim sunlit front stone jamb so the shutter stays clearly visible from the start view */}
          <mesh position={[ROOM.xMin - ROOM.wall - 0.03, winCY, ROOM_SHELL.winZMax + 0.07]} castShadow receiveShadow>
            <boxGeometry args={[0.075, winH + 0.04, 0.12]} />
            <meshStandardMaterial color="#e8d4ac" roughness={0.82} />
          </mesh>

          {/* Interior oak window sill */}
          <mesh position={[ROOM.xMin + 0.02, ROOM_SHELL.winYMin - 0.04, winCZ]} castShadow receiveShadow>
            <boxGeometry args={[0.2, 0.08, winW + 0.18]} />
            <meshStandardMaterial color={ROOM_COLORS.timberBase} roughness={0.68} />
          </mesh>
          {/* Interior dark oak header */}
          <mesh position={[ROOM.xMin + 0.02, ROOM_SHELL.winYMax + 0.05, winCZ]} castShadow receiveShadow>
            <boxGeometry args={[0.14, 0.1, winW + 0.18]} />
            <meshStandardMaterial color={ROOM_COLORS.timberDark} roughness={0.72} />
          </mesh>

          {/* Subtle warm sunlight glow peeking around the closed shutter seams inside the room */}
          <group position={[ROOM.xMin - 0.072, winCY, winCZ]} rotation={[0, Math.PI / 2, 0]}>
            <mesh position={[-winW / 2 - 0.01, 0, 0]}>
              <planeGeometry args={[0.045, winH + 0.06]} />
              <meshBasicMaterial color={ROOM_COLORS.shutterGlow} transparent opacity={0.52} depthWrite={false} />
            </mesh>
            <mesh position={[winW / 2 + 0.01, 0, 0]}>
              <planeGeometry args={[0.045, winH + 0.06]} />
              <meshBasicMaterial color={ROOM_COLORS.shutterGlow} transparent opacity={0.52} depthWrite={false} />
            </mesh>
            <mesh position={[0, winH / 2 + 0.01, 0]}>
              <planeGeometry args={[winW + 0.06, 0.045]} />
              <meshBasicMaterial color={ROOM_COLORS.shutterGlow} transparent opacity={0.48} depthWrite={false} />
            </mesh>
            <mesh position={[0, -winH / 2 - 0.01, 0]}>
              <planeGeometry args={[winW + 0.06, 0.045]} />
              <meshBasicMaterial color={ROOM_COLORS.shutterGlow} transparent opacity={0.48} depthWrite={false} />
            </mesh>
          </group>

          {/* === Closed Wooden Shutter with Real Circular Hole at HOLE (x=-6, y=6.6, z=0) === */}
          <group name="window-shutter">
            <mesh
              geometry={geos.shutter}
              position={[ROOM.xMin - 0.17, 0, 0]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial
                color="#ffffff"
                map={tex.shutter.map}
                normalMap={tex.shutter.normalMap}
                roughness={0.71}
              />
            </mesh>

            {/* Two horizontal oak battens on the inner face of the shutter (well above/below HOLE.y = 6.6) */}
            {[ROOM_SHELL.winYMin + 0.34, ROOM_SHELL.winYMax - 0.24].map((by, idx) => (
              <mesh key={idx} position={[ROOM.xMin - 0.065, by, winCZ]} castShadow receiveShadow>
                <boxGeometry args={[0.055, 0.15, winW - 0.06]} />
                <meshStandardMaterial color={ROOM_COLORS.timberBase} roughness={0.74} />
              </mesh>
            ))}

            {/* Forged iron strap hinges on the exterior face catching the golden sun */}
            {[ROOM_SHELL.winYMin + 0.42, ROOM_SHELL.winYMax - 0.38].map((hy, idx) => (
              <mesh key={idx} position={[ROOM.xMin - 0.19, hy, ROOM_SHELL.winZMin + 0.38]} castShadow>
                <boxGeometry args={[0.032, 0.085, 0.72]} />
                <meshStandardMaterial {...MATERIALS.iron} roughness={0.48} />
              </mesh>
            ))}
            {/* Iron shutter latch on the front inner edge */}
            <mesh position={[ROOM.xMin - 0.04, ROOM_SHELL.winYMin + 0.8, ROOM_SHELL.winZMax - 0.12]} castShadow>
              <boxGeometry args={[0.03, 0.06, 0.22]} />
              <meshStandardMaterial {...MATERIALS.iron} roughness={0.5} />
            </mesh>

            {/* Outer forged-brass collar framing the circular sunbeam hole on the sunlit exterior shutter face */}
            <mesh position={[HOLE.x - 0.188, HOLE.y, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
              <torusGeometry args={[HOLE.radius + 0.012, 0.022, 12, 32]} />
              <meshStandardMaterial {...MATERIALS.brass} roughness={0.34} />
            </mesh>
            {/* Inner brass collar lining the room-side edge of the circular sunbeam hole */}
            <mesh position={[HOLE.x - 0.072, HOLE.y, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[HOLE.radius + 0.01, 0.018, 12, 32]} />
              <meshStandardMaterial {...MATERIALS.brass} roughness={0.38} />
            </mesh>
            {/* Dark bored-wood interior aperture seen when looking into the shutter hole from outside */}
            <mesh position={[HOLE.x - 0.13, HOLE.y, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[HOLE.radius + 0.002, HOLE.radius + 0.002, 0.115, 28, 1, true]} />
              <meshStandardMaterial color="#1a140f" roughness={0.95} side={2} />
            </mesh>
            {/* Subtle dark backing disk slightly recessed inside the hole so it reads unmistakably as a round aperture from outside */}
            <mesh position={[HOLE.x - 0.18, HOLE.y, 0]} rotation={[0, -Math.PI / 2, 0]}>
              <circleGeometry args={[HOLE.radius + 0.001, 28]} />
              <meshBasicMaterial color="#140f0b" />
            </mesh>
            {/* Warm sunlit rim disc seen from INSIDE the dark room looking out toward the sun */}
            <mesh position={[HOLE.x - 0.078, HOLE.y, 0]} rotation={[0, Math.PI / 2, 0]}>
              <circleGeometry args={[HOLE.radius - 0.004, 28]} />
              <meshBasicMaterial color="#fff6dc" />
            </mesh>

            {/* Invisible shadow plug inside the shutter hole so direct sun casts no stray spot; the beam part draws the ray. */}
            <mesh position={[HOLE.x - 0.13, HOLE.y, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[HOLE.radius + 0.06, HOLE.radius + 0.06, 0.12, 16]} />
              <meshBasicMaterial colorWrite={false} depthWrite={false} />
            </mesh>
          </group>

          {/* Quiet exterior timber overhang above the window casting a real sunlit shadow line */}
          <mesh position={[ROOM.xMin - ROOM.wall - 0.22, ROOM.yTop - 0.16, winCZ]} castShadow receiveShadow>
            <boxGeometry args={[0.42, 0.18, winW + 1.0]} />
            <meshStandardMaterial color={ROOM_COLORS.timberDark} roughness={0.78} />
          </mesh>
        </group>

        {/*
         * Invisible shadow-casting ceiling slab: blocks overhead sunlight from flooding the cutaway room
         * and washing out the white screen wall, while remaining completely invisible from every camera angle.
         */}
        <mesh
          name="invisible-ceiling-blocker"
          position={[0, ROOM.yTop + 0.04, (ROOM.zBack - ROOM.wall + ROOM.zFront) / 2]}
          castShadow
        >
          <boxGeometry args={[roomW + ROOM.wall * 2 + 0.12, 0.08, roomD + ROOM.wall + 0.16]} />
          <meshBasicMaterial colorWrite={false} depthWrite={false} />
        </mesh>

        {/*
         * Invisible shadow-casting front extension of the left wall: blocks direct sun past the cutaway edge
         * (z = 0.7..2.4) so no saw-toothed patch lands on the front floor or lower right wall, while keeping
         * the exterior shutter, left stone wall, and surrounding table warmly sunlit.
         */}
        <mesh
          name="invisible-front-left-blocker"
          position={[ROOM.xMin - ROOM.wall / 2, ROOM.yTop / 2, (ROOM_SHELL.leftCutZ + ROOM.zFront + 0.14) / 2]}
          castShadow
        >
          <boxGeometry args={[ROOM.wall + 0.06, ROOM.yTop + 0.2, ROOM.zFront - ROOM_SHELL.leftCutZ + 0.26]} />
          <meshBasicMaterial colorWrite={false} depthWrite={false} />
        </mesh>

        {/* === Period Furniture tucked behind z = -0.8 === */}
        <RoomFurniture timber={tex.timber} />
      </group>
    </StaticMerge>
  );
}
