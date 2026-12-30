/**
 * Upright aperture board with a real round hole rimmed in brass, mounted on twin brass rails
 * and a turned wooden base. Rises smoothly from and sinks into the floor by its presence (0..1).
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  TorusGeometry,
} from 'three';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { BOARD, ROOM } from '../../layout';
import { boardHoleY, shownSetup } from '../../physics';
import { createBoardGeometry } from './prismGeometry';
import { BOARD_STYLE, boardElevation, presenceEase } from './prismStandLayout';
import { createPrismTextures } from './prismTextures';

/** Optional overrides used in the standalone harness. */
export interface HoleBoardProps {
  /** Height of the aperture hole centre (defaults to physics `boardHoleY`). */
  holeY?: number;
  /** Floor emergence factor in 0..1 (defaults to `shownSetup.board`). */
  presence?: number;
}

/**
 * Renders Newton's wooden aperture board standing upright at BOARD.x,
 * adjusted in height so the hole centres on `holeY` and rising softly from the floor by `presence`.
 */
export function HoleBoard({ holeY, presence }: HoleBoardProps) {
  const rootRef = useRef<Group>(null);
  const slotRef = useRef<Mesh>(null);
  const boardGroupRef = useRef<Group>(null);
  const railLeftRef = useRef<Mesh>(null);
  const railRightRef = useRef<Mesh>(null);
  const crossTieRef = useRef<Mesh>(null);
  const clampLeftRef = useRef<Mesh>(null);
  const clampRightRef = useRef<Mesh>(null);
  const shadowRef = useRef<Mesh>(null);
  const shadowMatRef = useRef<MeshStandardMaterial | null>(null);

  const isControlled = holeY !== undefined || presence !== undefined;
  const initialHoleY =
    holeY ??
    boardHoleY({
      glass: shownSetup.glass,
      prismTurnDeg: shownSetup.turnDeg,
      boardNm: shownSetup.boardNm,
    });
  const elevation = useMemo(() => boardElevation(initialHoleY, BOARD.height), [initialHoleY]);

  const resources = useMemo(() => {
    const textures = createPrismTextures();
    const boardGeo = createBoardGeometry(BOARD_STYLE.width, BOARD.height, BOARD_STYLE.thickness, BOARD.holeRadius);
    const grommetGeo = new TorusGeometry(BOARD.holeRadius + 0.018, 0.025, 14, 36);
    grommetGeo.rotateY(Math.PI / 2);

    const baseGeo = new BoxGeometry(BOARD_STYLE.baseRadiusX * 2, BOARD_STYLE.baseHeight, BOARD_STYLE.baseLengthZ);
    const slotGeo = new BoxGeometry(BOARD_STYLE.baseRadiusX * 2.25, 0.018, BOARD_STYLE.baseLengthZ * 1.06);
    const railGeo = new CylinderGeometry(BOARD_STYLE.railRadius, BOARD_STYLE.railRadius, 1.0, 16);
    const crossTieGeo = new CylinderGeometry(0.028, 0.028, BOARD_STYLE.railOffsetZ * 2, 12);
    crossTieGeo.rotateX(Math.PI / 2);
    const footCollarGeo = new CylinderGeometry(0.068, 0.078, 0.09, 18);
    const clampGeo = new BoxGeometry(BOARD_STYLE.thickness + 0.05, 0.14, 0.11);
    const topCapGeo = new BoxGeometry(BOARD_STYLE.thickness + 0.03, 0.06, BOARD_STYLE.width + 0.04);
    const shadowGeo = new PlaneGeometry(BOARD_STYLE.baseRadiusX * 4.2, BOARD_STYLE.baseLengthZ * 1.35);
    shadowGeo.rotateX(-Math.PI / 2);

    const boardMat = new MeshStandardMaterial({
      color: '#ffffff',
      map: textures.boardMap,
      roughness: 0.84,
      metalness: 0.02,
    });

    const walnutMat = new MeshStandardMaterial({
      color: '#ffffff',
      map: textures.walnutMap,
      bumpMap: textures.walnutBump,
      bumpScale: 0.01,
      roughness: 0.48,
      metalness: 0.02,
    });

    const brassMat = new MeshStandardMaterial({
      ...MATERIALS.brass,
      bumpMap: textures.brassBump,
      bumpScale: 0.006,
      roughness: 0.3,
      metalness: 0.94,
    });

    const brassDarkMat = new MeshStandardMaterial({
      color: PALETTE.brassDark,
      roughness: 0.44,
      metalness: 0.86,
    });

    const shadowMat = new MeshStandardMaterial({
      map: textures.shadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    });

    return {
      textures,
      boardGeo,
      grommetGeo,
      baseGeo,
      slotGeo,
      railGeo,
      crossTieGeo,
      footCollarGeo,
      clampGeo,
      topCapGeo,
      shadowGeo,
      boardMat,
      walnutMat,
      brassMat,
      brassDarkMat,
      shadowMat,
    };
  }, []);

  useEffect(() => {
    shadowMatRef.current = resources.shadowMat;
    return () => {
      shadowMatRef.current = null;
      resources.textures.dispose();
      resources.boardGeo.dispose();
      resources.grommetGeo.dispose();
      resources.baseGeo.dispose();
      resources.slotGeo.dispose();
      resources.railGeo.dispose();
      resources.crossTieGeo.dispose();
      resources.footCollarGeo.dispose();
      resources.clampGeo.dispose();
      resources.topCapGeo.dispose();
      resources.shadowGeo.dispose();
      resources.boardMat.dispose();
      resources.walnutMat.dispose();
      resources.brassMat.dispose();
      resources.brassDarkMat.dispose();
      resources.shadowMat.dispose();
    };
  }, [resources]);

  useFrame(() => {
    const activePresence = isControlled ? (presence ?? 1) : shownSetup.board;
    const activeHoleY = isControlled
      ? initialHoleY
      : boardHoleY({
          glass: shownSetup.glass,
          prismTurnDeg: shownSetup.turnDeg,
          boardNm: shownSetup.boardNm,
        });
    const eased = presenceEase(activePresence);
    // Keep the board and round brass aperture undistorted; slide it down its rails as presence falls.
    const lowHoleY = ROOM.yFloor + BOARD.height / 2 + 0.12;
    const visualHoleY = lowHoleY + (activeHoleY - lowHoleY) * eased;
    const elev = boardElevation(visualHoleY, BOARD.height);
    const rCenterY = ROOM.yFloor + BOARD_STYLE.baseHeight * 0.4 + elev.railHeight / 2;

    if (shadowMatRef.current) {
      shadowMatRef.current.opacity = 0.78 * eased;
    }
    if (slotRef.current) {
      // Keep floorboards untouched when stowed away or fully seated; only show slot hatch while moving.
      slotRef.current.visible = eased > 0.002 && eased < 0.998;
    }
    if (rootRef.current) {
      rootRef.current.visible = eased > 0.002;
      const baseScale = eased < 0.25 ? Math.max(0.001, eased / 0.25) : 1;
      rootRef.current.scale.set(baseScale, baseScale, baseScale);
      rootRef.current.position.y = ROOM.yFloor;
    }
    if (boardGroupRef.current) {
      boardGroupRef.current.position.y = elev.boardCenterY;
    }
    if (railLeftRef.current) {
      railLeftRef.current.position.y = rCenterY;
      railLeftRef.current.scale.y = elev.railHeight;
    }
    if (railRightRef.current) {
      railRightRef.current.position.y = rCenterY;
      railRightRef.current.scale.y = elev.railHeight;
    }
    if (crossTieRef.current) {
      crossTieRef.current.position.y = ROOM.yFloor + BOARD_STYLE.baseHeight + elev.railHeight * 0.44;
    }
    if (clampLeftRef.current) clampLeftRef.current.position.y = elev.boardBottomY + 0.05;
    if (clampRightRef.current) clampRightRef.current.position.y = elev.boardBottomY + 0.05;
    if (shadowRef.current) {
      shadowRef.current.visible = eased > 0.02;
    }
  });

  const railCenterY = ROOM.yFloor + BOARD_STYLE.baseHeight * 0.4 + elevation.railHeight / 2;

  return (
    <group name="hole-board" position={[BOARD.x, 0, 0]}>
      {/* Recessed brass slot plate shown only while the board moves through the floor */}
      <mesh
        ref={slotRef}
        geometry={resources.slotGeo}
        material={resources.brassDarkMat}
        position={[0, ROOM.yFloor + 0.005, 0]}
        visible={(presence ?? shownSetup.board) > 0.002 && (presence ?? shownSetup.board) < 0.998}
        receiveShadow
      />

      {/* Soft floor contact shadow */}
      <mesh
        ref={shadowRef}
        geometry={resources.shadowGeo}
        material={resources.shadowMat}
        position={[0, ROOM.yFloor + 0.004, 0]}
        renderOrder={1}
      />

      <group ref={rootRef}>
        {/* Grounded wooden block base */}
        <mesh
          geometry={resources.baseGeo}
          material={resources.walnutMat}
          position={[0, ROOM.yFloor + BOARD_STYLE.baseHeight / 2, 0]}
          castShadow
          receiveShadow
        />

        {/* Twin vertical brass rails & clamps supporting the board */}
        {[-1, 1].map((side) => {
          const z = side * BOARD_STYLE.railOffsetZ;
          const isLeft = side === -1;
          return (
            <group key={side}>
              <mesh
                geometry={resources.footCollarGeo}
                material={resources.brassMat}
                position={[0, ROOM.yFloor + BOARD_STYLE.baseHeight + 0.04, z]}
                castShadow
              />
              <mesh
                ref={isLeft ? railLeftRef : railRightRef}
                geometry={resources.railGeo}
                material={resources.brassMat}
                position={[0, railCenterY, z]}
                scale={[1, elevation.railHeight, 1]}
                castShadow
                receiveShadow
              />
              <mesh
                ref={isLeft ? clampLeftRef : clampRightRef}
                geometry={resources.clampGeo}
                material={resources.brassDarkMat}
                position={[0, elevation.boardBottomY + 0.05, z]}
                castShadow
              />
            </group>
          );
        })}

        {/* Horizontal brass cross-tie stabilizing the twin support rails */}
        <mesh
          ref={crossTieRef}
          geometry={resources.crossTieGeo}
          material={resources.brassDarkMat}
          position={[0, ROOM.yFloor + BOARD_STYLE.baseHeight + elevation.railHeight * 0.44, 0]}
          castShadow
        />

        {/* Upright dark-oak board with real circular cut-out hole centred at holeY */}
        <group ref={boardGroupRef} position={[0, elevation.boardCenterY, 0]}>
          <mesh
            geometry={resources.boardGeo}
            material={resources.boardMat}
            castShadow
            receiveShadow
          />
          {/* Subtle brass top rim cap */}
          <mesh
            geometry={resources.topCapGeo}
            material={resources.brassDarkMat}
            position={[0, BOARD.height / 2 + 0.015, 0]}
            castShadow
          />
          {/* Brass aperture grommets on both faces so the hole catches the light */}
          <mesh
            geometry={resources.grommetGeo}
            material={resources.brassMat}
            position={[-BOARD_STYLE.thickness / 2 - 0.002, 0, 0]}
            castShadow
          />
          <mesh
            geometry={resources.grommetGeo}
            material={resources.brassMat}
            position={[BOARD_STYLE.thickness / 2 + 0.002, 0, 0]}
            castShadow
          />
        </group>
      </group>
    </group>
  );
}
