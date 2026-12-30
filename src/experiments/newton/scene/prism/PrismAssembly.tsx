/**
 * Reusable hand-turned wooden stand with brass telescopic rod, locking collar, crossbar yoke,
 * dual end-forks, brass pivot end-caps, and bevelled optical glass prism with faint inner light path.
 * Anchored firmly to ROOM.yFloor and adjusted dynamically in `useFrame` to any physics pose.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  CylinderGeometry,
  EdgesGeometry,
  Group,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { PRISM, ROOM } from '../../layout';
import type { GlassId } from '../../types';
import {
  createGlassEdgeMaterial,
  createGlassMaterial,
  createInnerBeamMaterial,
  setUniformNumber,
  updateGlassEdgeMaterial,
  updateGlassMaterial,
} from './glassMaterial';
import {
  buildPrismTriangle,
  createBeveledPrismGeometry,
  createBrassCollarGeometry,
  createCornerClawGeometry,
  createPrismEndCapGeometry,
  createTurnedColumnGeometry,
  createWoodBaseGeometry,
} from './prismGeometry';
import {
  DEFAULT_INNER_CHORD,
  presenceEase,
  STAND,
  standRodMetrics,
  type PrismPose,
} from './prismStandLayout';
import { createPrismTextures } from './prismTextures';

const DEG = Math.PI / 180;

/** Endpoints of the faint scattered light ray travelling inside the glass (prism-local XY). */
export interface InnerChord {
  entryX: number;
  entryY: number;
  exitX: number;
  exitY: number;
}

/** Dynamic snapshot read once per frame inside `useFrame` (never triggers React state updates). */
export interface DynamicPrismFrame {
  pose: PrismPose;
  glass: GlassId;
  presence: number;
  chord?: InnerChord;
}

/** Props for the shared PrismAssembly component. */
export interface PrismAssemblyProps {
  /** Position and rotation of the prism in the light plane z = 0 (initial / static value). */
  pose: PrismPose;
  /** Glass formula affecting body tint and edge sparkle/fire (initial / static value). */
  glass: GlassId;
  /** Floor emergence factor in 0..1 (1 = fully raised, 0 = tucked into the floor). */
  presence?: number;
  /** Optional internal beam endpoints in prism-local coordinates. */
  innerChord?: InnerChord;
  /** Optional per-frame reader wired to physics/glide so stands glide without React re-renders. */
  readFrame?: () => DynamicPrismFrame;
  /** Renders a recessed brass floor ring where the stand emerges/sinks. */
  showFloorRing?: boolean;
  /** Optional name for debugging and scene inspection. */
  name?: string;
}

/**
 * Renders one optical glass prism held at both ends by a hand-turned walnut & brass adjustable stand.
 */
export function PrismAssembly({
  pose,
  glass,
  presence = 1,
  innerChord = DEFAULT_INNER_CHORD,
  readFrame,
  showFloorRing = false,
  name = 'prism-assembly',
}: PrismAssemblyProps) {
  const outerRef = useRef<Group>(null);
  const rootRef = useRef<Group>(null);
  const glassGroupRef = useRef<Group>(null);
  const edgesRef = useRef<LineSegments>(null);
  const floorRingRef = useRef<Mesh>(null);
  const shadowRef = useRef<Mesh>(null);
  const colRef = useRef<Mesh>(null);
  const collarRef = useRef<Mesh>(null);
  const thumbRef = useRef<Group>(null);
  const rodRef = useRef<Mesh>(null);
  const hubRef = useRef<Mesh>(null);
  const crossbarRef = useRef<Mesh>(null);
  const armBackRef = useRef<Mesh>(null);
  const elbowBackRef = useRef<Mesh>(null);
  const pivotBackRef = useRef<Group>(null);
  const chordGroupRef = useRef<Group>(null);
  const innerBeamRef = useRef<Mesh>(null);
  const innerCoreRef = useRef<Mesh>(null);
  const lastGlassRef = useRef<GlassId>(glass);

  const metrics = useMemo(() => standRodMetrics(pose.y, PRISM.side), [pose.y]);
  const triangleVertices = useMemo(() => buildPrismTriangle(PRISM.side), []);

  const resources = useMemo(() => {
    const textures = createPrismTextures();
    const prismGeo = createBeveledPrismGeometry(PRISM.side, PRISM.length, 0.026);
    const edgeGeo = new EdgesGeometry(prismGeo, 28);
    const endCapGeo = createPrismEndCapGeometry(PRISM.side, STAND.capThickness);
    const clawGeo = createCornerClawGeometry(0.056, 0.088);
    const hubBossGeo = new CylinderGeometry(0.115, 0.115, STAND.capThickness + 0.02, 20);
    hubBossGeo.rotateX(Math.PI / 2);
    const spokeLen = PRISM.side / (2 * Math.sqrt(3));
    const spokeGeo = new CylinderGeometry(0.024, 0.024, spokeLen, 10);
    const baseGeo = createWoodBaseGeometry(STAND.baseRadius, STAND.baseHeight);
    const colGeo = createTurnedColumnGeometry(1.0, STAND.columnBaseRadius);
    const collarGeo = createBrassCollarGeometry(0.165, STAND.rodRadius + 0.004, 0.13);
    const rodGeo = new CylinderGeometry(STAND.rodRadius, STAND.rodRadius, 1.0, 20);
    const crossbarGeo = new CylinderGeometry(STAND.crossbarRadius, STAND.crossbarRadius, STAND.rearCrossbarLength, 16);
    crossbarGeo.rotateX(Math.PI / 2);
    const armGeo = new CylinderGeometry(STAND.armRadius, STAND.armRadius, 1.0, 14);
    const jointSphereGeo = new SphereGeometry(STAND.pivotPinRadius * 0.92, 16, 12);
    const pinGeo = new CylinderGeometry(STAND.pivotPinRadius, STAND.pivotPinRadius, 0.14, 18);
    pinGeo.rotateX(Math.PI / 2);
    const knobGeo = new CylinderGeometry(0.088, 0.076, 0.068, 22);
    knobGeo.rotateX(Math.PI / 2);
    const knobStemGeo = new CylinderGeometry(0.026, 0.026, 0.12, 12);
    const knobForwardStemGeo = new CylinderGeometry(0.026, 0.026, 0.10, 12);
    knobForwardStemGeo.rotateX(Math.PI / 2);
    const thumbStemGeo = new CylinderGeometry(0.02, 0.02, 0.11, 12);
    thumbStemGeo.rotateZ(Math.PI / 2);
    const thumbHeadGeo = new CylinderGeometry(0.048, 0.048, 0.026, 16);
    thumbHeadGeo.rotateZ(Math.PI / 2);
    const floorRingGeo = new TorusGeometry(STAND.baseRadius * 1.05, 0.024, 10, 48);
    floorRingGeo.rotateX(Math.PI / 2);
    const innerBeamGeo = new CylinderGeometry(0.052, 0.052, 1.0, 16, 1, true);
    const innerCoreGeo = new CylinderGeometry(0.016, 0.016, 1.0, 12, 1, true);
    const shadowGeo = new PlaneGeometry(STAND.baseRadius * 2.9, STAND.baseRadius * 2.9);
    shadowGeo.rotateX(-Math.PI / 2);

    const walnutMat = new MeshStandardMaterial({
      color: '#ffffff',
      map: textures.walnutMap,
      bumpMap: textures.walnutBump,
      bumpScale: 0.012,
      roughness: 0.44,
      metalness: 0.02,
    });

    const brassMat = new MeshStandardMaterial({
      ...MATERIALS.brass,
      bumpMap: textures.brassBump,
      bumpScale: 0.006,
      roughness: 0.28,
      metalness: 0.96,
    });

    const brassDarkMat = new MeshStandardMaterial({
      color: PALETTE.brassDark,
      bumpMap: textures.brassBump,
      bumpScale: 0.008,
      roughness: 0.42,
      metalness: 0.88,
    });

    const shadowMat = new MeshStandardMaterial({
      map: textures.shadowMap,
      transparent: true,
      depthWrite: false,
      roughness: 1,
      metalness: 0,
      opacity: 0.85,
    });

    const glassMat = createGlassMaterial(glass);
    const glassEdgeMat = createGlassEdgeMaterial(glass);
    const innerBeamMat = createInnerBeamMaterial();

    return {
      textures,
      prismGeo,
      edgeGeo,
      endCapGeo,
      clawGeo,
      hubBossGeo,
      spokeGeo,
      baseGeo,
      colGeo,
      collarGeo,
      rodGeo,
      crossbarGeo,
      armGeo,
      jointSphereGeo,
      pinGeo,
      knobGeo,
      knobStemGeo,
      knobForwardStemGeo,
      thumbStemGeo,
      thumbHeadGeo,
      floorRingGeo,
      innerBeamGeo,
      innerCoreGeo,
      shadowGeo,
      walnutMat,
      brassMat,
      brassDarkMat,
      shadowMat,
      glassMat,
      glassEdgeMat,
      innerBeamMat,
    };
    // Initial glass preset is applied once; subsequent changes go through updateGlassMaterial.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const animRefs = useRef<{
    glassMat: typeof resources.glassMat;
    glassEdgeMat: typeof resources.glassEdgeMat;
    innerBeamMat: typeof resources.innerBeamMat;
    shadowMat: typeof resources.shadowMat;
  } | null>(null);

  // Keep mutable shader references in a ref and update glass appearance cleanly on crown ↔ flint.
  useEffect(() => {
    animRefs.current = {
      glassMat: resources.glassMat,
      glassEdgeMat: resources.glassEdgeMat,
      innerBeamMat: resources.innerBeamMat,
      shadowMat: resources.shadowMat,
    };
    lastGlassRef.current = glass;
    updateGlassMaterial(resources.glassMat, glass);
    updateGlassEdgeMaterial(resources.glassEdgeMat, glass);
  }, [glass, resources]);

  // Dispose every GPU resource when the component unmounts.
  useEffect(() => {
    return () => {
      animRefs.current = null;
      resources.textures.dispose();
      resources.prismGeo.dispose();
      resources.edgeGeo.dispose();
      resources.endCapGeo.dispose();
      resources.clawGeo.dispose();
      resources.hubBossGeo.dispose();
      resources.spokeGeo.dispose();
      resources.baseGeo.dispose();
      resources.colGeo.dispose();
      resources.collarGeo.dispose();
      resources.rodGeo.dispose();
      resources.crossbarGeo.dispose();
      resources.armGeo.dispose();
      resources.jointSphereGeo.dispose();
      resources.pinGeo.dispose();
      resources.knobGeo.dispose();
      resources.knobStemGeo.dispose();
      resources.knobForwardStemGeo.dispose();
      resources.thumbStemGeo.dispose();
      resources.thumbHeadGeo.dispose();
      resources.floorRingGeo.dispose();
      resources.innerBeamGeo.dispose();
      resources.innerCoreGeo.dispose();
      resources.shadowGeo.dispose();
      resources.walnutMat.dispose();
      resources.brassMat.dispose();
      resources.brassDarkMat.dispose();
      resources.shadowMat.dispose();
      resources.glassMat.dispose();
      resources.glassEdgeMat.dispose();
      resources.innerBeamMat.dispose();
    };
  }, [resources]);

  // Animate stand height, prism pose, glass sparkle, internal chord, and floor rise/sink with zero allocations.
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const frame = readFrame ? readFrame() : null;
    const activePose = frame ? frame.pose : pose;
    const activeGlass = frame ? frame.glass : glass;
    const activePresence = frame ? frame.presence : presence;
    const activeChord = frame?.chord ?? innerChord;
    const eased = presenceEase(activePresence);
    const mats = animRefs.current;

    if (outerRef.current) {
      outerRef.current.position.x = activePose.x;
    }

    if (mats) {
      if (lastGlassRef.current !== activeGlass) {
        lastGlassRef.current = activeGlass;
        updateGlassMaterial(mats.glassMat, activeGlass);
        updateGlassEdgeMaterial(mats.glassEdgeMat, activeGlass);
      }
      setUniformNumber(mats.glassMat, 'uTime', t);
      setUniformNumber(mats.glassMat, 'uOpacity', Math.min(1, eased * 1.15));
      setUniformNumber(mats.glassEdgeMat, 'uOpacity', (activeGlass === 'flint' ? 0.52 : 0.42) * eased);
      setUniformNumber(mats.innerBeamMat, 'uOpacity', frame && !frame.chord ? 0 : eased);
      mats.shadowMat.opacity = 0.85 * eased;
    }

    if (floorRingRef.current) {
      // Keep floorboards untouched when stowed away or fully seated; only show hatch collar while moving.
      floorRingRef.current.visible = eased > 0.002 && eased < 0.998;
    }

    if (rootRef.current) {
      rootRef.current.visible = eased > 0.002;
      // Keep the glass prism and turned base undistorted while rising/sinking along the telescopic rod.
      const baseScale = eased < 0.25 ? Math.max(0.001, eased / 0.25) : 1;
      rootRef.current.scale.set(baseScale, baseScale, baseScale);
      rootRef.current.position.y = ROOM.yFloor;
    }

    // Telescopically lower the prism toward the base as presence drops from 1 -> 0 so the glass stays equilateral.
    const lowY = Math.max(ROOM.yFloor + STAND.baseHeight + PRISM.side * 0.62, 1.15);
    const visualY = lowY + (activePose.y - lowY) * eased;

    // Update adjustable wooden/brass stand height from the current pose.
    const m = standRodMetrics(visualY, PRISM.side);
    const rodH = Math.max(0.08, m.rodTopY - m.rodBottomY);
    const armH = Math.max(0.15, visualY - m.crossbarY);

    if (colRef.current) {
      colRef.current.position.y = m.baseTopY - 0.02;
      colRef.current.scale.y = m.columnHeight + 0.02;
    }
    if (collarRef.current) {
      collarRef.current.position.y = m.collarY - 0.02;
    }
    if (thumbRef.current) {
      thumbRef.current.position.y = m.collarY + 0.04;
    }
    if (rodRef.current) {
      rodRef.current.position.y = m.rodBottomY + rodH / 2;
      rodRef.current.scale.y = rodH;
    }
    if (hubRef.current) {
      hubRef.current.position.y = m.crossbarY - 0.065;
    }
    if (crossbarRef.current) {
      crossbarRef.current.position.y = m.crossbarY;
    }
    if (elbowBackRef.current) elbowBackRef.current.position.y = m.crossbarY;
    if (armBackRef.current) {
      armBackRef.current.position.y = m.crossbarY + armH / 2;
      armBackRef.current.scale.y = armH;
    }
    if (pivotBackRef.current) pivotBackRef.current.position.y = visualY;

    if (glassGroupRef.current) {
      glassGroupRef.current.position.y = visualY;
      glassGroupRef.current.rotation.z = activePose.angleDeg * DEG;
    }

    if (chordGroupRef.current && innerBeamRef.current && innerCoreRef.current) {
      const dx = activeChord.exitX - activeChord.entryX;
      const dy = activeChord.exitY - activeChord.entryY;
      const len = Math.max(0.04, Math.hypot(dx, dy));
      chordGroupRef.current.position.x = (activeChord.entryX + activeChord.exitX) * 0.5;
      chordGroupRef.current.position.y = (activeChord.entryY + activeChord.exitY) * 0.5;
      chordGroupRef.current.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
      innerBeamRef.current.scale.y = len;
      innerCoreRef.current.scale.y = len;
    }

    if (edgesRef.current) {
      edgesRef.current.visible = eased > 0.04;
    }
    if (shadowRef.current) {
      shadowRef.current.visible = eased > 0.02;
    }
  });

  const rodHeight = Math.max(0.1, metrics.rodTopY - metrics.rodBottomY);
  const rodCenterY = metrics.rodBottomY + rodHeight / 2;
  const armHeight = Math.max(0.15, pose.y - metrics.crossbarY);
  const armCenterY = metrics.crossbarY + armHeight / 2;
  const angleRad = pose.angleDeg * DEG;
  const capOffsetZ = PRISM.length / 2 + STAND.capThickness / 2 + 0.004;
  const initDx = innerChord.exitX - innerChord.entryX;
  const initDy = innerChord.exitY - innerChord.entryY;
  const initChordLen = Math.max(0.04, Math.hypot(initDx, initDy));

  return (
    <group ref={outerRef} name={name} position={[pose.x, 0, 0]}>
      {/* Recessed brass ring shown only while the second stand moves through the floor */}
      {showFloorRing && (
        <mesh
          ref={floorRingRef}
          geometry={resources.floorRingGeo}
          material={resources.brassDarkMat}
          position={[0, ROOM.yFloor + 0.006, 0]}
          visible={presence > 0.002 && presence < 0.998}
          receiveShadow
        />
      )}

      {/* Soft grounded contact shadow beneath the wooden stand base */}
      <mesh
        ref={shadowRef}
        geometry={resources.shadowGeo}
        material={resources.shadowMat}
        position={[0, ROOM.yFloor + 0.004, 0]}
        renderOrder={1}
      />

      <group ref={rootRef}>
        {/* Hand-turned walnut circular base seated cleanly on the floor */}
        <mesh
          geometry={resources.baseGeo}
          material={resources.walnutMat}
          position={[0, ROOM.yFloor, 0]}
          castShadow
          receiveShadow
        />

        {/* Brass base accent ring */}
        <mesh
          geometry={resources.floorRingGeo}
          material={resources.brassMat}
          position={[0, ROOM.yFloor + STAND.baseHeight * 0.62, 0]}
          scale={[0.66, 0.5, 0.66]}
          castShadow
        />

        {/* Outer hand-turned wooden pedestal column */}
        <mesh
          ref={colRef}
          geometry={resources.colGeo}
          material={resources.walnutMat}
          position={[0, metrics.baseTopY - 0.02, 0]}
          scale={[1, metrics.columnHeight + 0.02, 1]}
          castShadow
          receiveShadow
        />

        {/* Turned brass locking collar at the top of the wooden column */}
        <mesh
          ref={collarRef}
          geometry={resources.collarGeo}
          material={resources.brassMat}
          position={[0, metrics.collarY - 0.02, 0]}
          castShadow
          receiveShadow
        />

        {/* Knurled brass locking thumbscrew on the collar */}
        <group ref={thumbRef} position={[0.145, metrics.collarY + 0.04, 0]}>
          <mesh geometry={resources.thumbStemGeo} material={resources.brassDarkMat} castShadow />
          <mesh geometry={resources.thumbHeadGeo} material={resources.brassMat} position={[0.06, 0, 0]} castShadow />
        </group>

        {/* Telescopic inner brass rod adjusting smoothly to any prism height */}
        <mesh
          ref={rodRef}
          geometry={resources.rodGeo}
          material={resources.brassMat}
          position={[0, rodCenterY, 0]}
          scale={[1, rodHeight, 1]}
          castShadow
          receiveShadow
        />

        {/* Central brass hub where the rod meets the crossbar yoke */}
        <mesh
          ref={hubRef}
          geometry={resources.collarGeo}
          material={resources.brassDarkMat}
          position={[0, metrics.crossbarY - 0.065, 0]}
          scale={[0.72, 0.85, 0.72]}
          castShadow
        />

        {/* Cantilevered brass arm running only toward the BACK end (z < 0), leaving the front glass clear */}
        <mesh
          ref={crossbarRef}
          geometry={resources.crossbarGeo}
          material={resources.brassMat}
          position={[0, metrics.crossbarY, -STAND.rearCrossbarLength / 2]}
          castShadow
          receiveShadow
        />

        {/* Single rear upright brass arm and pivot holding the prism strictly from the back end */}
        <group>
          <mesh
            ref={elbowBackRef}
            geometry={resources.jointSphereGeo}
            material={resources.brassDarkMat}
            position={[0, metrics.crossbarY, -metrics.armZ]}
            castShadow
          />
          <mesh
            ref={armBackRef}
            geometry={resources.armGeo}
            material={resources.brassMat}
            position={[0, armCenterY, -metrics.armZ]}
            scale={[1, armHeight, 1]}
            castShadow
            receiveShadow
          />
          <group ref={pivotBackRef} position={[0, pose.y, 0]}>
            <mesh
              geometry={resources.jointSphereGeo}
              material={resources.brassDarkMat}
              position={[0, 0, -metrics.armZ]}
              scale={[1.2, 1.2, 1.2]}
              castShadow
            />
            <mesh
              geometry={resources.pinGeo}
              material={resources.brassMat}
              position={[0, 0, -(capOffsetZ + 0.03)]}
              castShadow
            />
            <mesh
              geometry={resources.jointSphereGeo}
              material={resources.brassDarkMat}
              position={[0, 0, -(metrics.armZ + 0.025)]}
              scale={[0.58, 0.58, 0.58]}
              castShadow
            />
          </group>
        </group>

        {/* Rotating prism assembly: rear bezel & spokes, front corner claws only, apex turning knob, clear glass */}
        <group ref={glassGroupRef} position={[0, pose.y, 0]} rotation={[0, 0, angleRad]}>
          {/* Hollow triangular brass bezel frame, central pivot boss, and 3 spokes at the BACK end only */}
          <group position={[0, 0, -capOffsetZ]}>
            <mesh geometry={resources.endCapGeo} material={resources.brassMat} castShadow receiveShadow />
            <mesh geometry={resources.hubBossGeo} material={resources.brassDarkMat} castShadow />
            {[0, 1, 2].map((idx) => {
              const theta = -Math.PI / 2 + idx * ((Math.PI * 2) / 3);
              const spokeR = (PRISM.side / (2 * Math.sqrt(3))) * 0.5;
              return (
                <mesh
                  key={idx}
                  geometry={resources.spokeGeo}
                  material={resources.brassMat}
                  position={[Math.cos(theta) * spokeR, Math.sin(theta) * spokeR, 0]}
                  rotation={[0, 0, theta + Math.PI / 2]}
                  castShadow
                />
              );
            })}
          </group>

          {/* Three small brass corner claws at the FRONT tips only so the front triangle is completely free */}
          {triangleVertices.map((v, idx) => {
            const rotZ = Math.atan2(v.y, v.x) - Math.PI / 2;
            return (
              <mesh
                key={idx}
                geometry={resources.clawGeo}
                material={resources.brassMat}
                position={[v.x, v.y, PRISM.length / 2 - 0.025]}
                rotation={[0, 0, rotZ]}
                castShadow
              />
            );
          })}

          {/* Finger-sized brass turning knob mounted on the apex corner claw (matches knobPosition(pose)) */}
          <group position={[0, STAND.knobRadius, 0]}>
            <mesh
              geometry={resources.knobStemGeo}
              material={resources.brassDarkMat}
              position={[0, -0.055, PRISM.length / 2 - 0.02]}
              castShadow
            />
            <mesh
              geometry={resources.knobForwardStemGeo}
              material={resources.brassDarkMat}
              position={[0, 0, PRISM.length / 2 + 0.015]}
              castShadow
            />
            <mesh
              geometry={resources.knobGeo}
              material={resources.brassMat}
              position={[0, 0, STAND.knobZ]}
              castShadow
            />
          </group>

          {/* Faint bright path of light travelling through the glass */}
          <group
            ref={chordGroupRef}
            position={[(innerChord.entryX + innerChord.exitX) * 0.5, (innerChord.entryY + innerChord.exitY) * 0.5, 0]}
            rotation={[0, 0, Math.atan2(initDy, initDx) - Math.PI / 2]}
          >
            <mesh
              ref={innerBeamRef}
              geometry={resources.innerBeamGeo}
              material={resources.innerBeamMat}
              scale={[1, initChordLen, 1]}
              renderOrder={2}
            />
            <mesh
              ref={innerCoreRef}
              geometry={resources.innerCoreGeo}
              material={resources.innerBeamMat}
              scale={[1, initChordLen, 1]}
              renderOrder={2}
            />
          </group>

          {/* Optical glass prism body */}
          <mesh
            geometry={resources.prismGeo}
            material={resources.glassMat}
            renderOrder={3}
          />

          {/* Crisp bright edge highlights along every bevelled arris */}
          <lineSegments
            ref={edgesRef}
            geometry={resources.edgeGeo}
            material={resources.glassEdgeMat}
            renderOrder={4}
          />
        </group>
      </group>
    </group>
  );
}
