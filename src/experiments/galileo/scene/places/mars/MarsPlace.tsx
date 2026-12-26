/**
 * The Mars diorama place: butterscotch sky with distant mesas, rust-red dust and layered rocks,
 * a small rover whose camera mast scans around, a thin dust devil far away, and drifting dust.
 * Reuses the turned-wood rim, engraved brass plate, contact shade, and walnut table of the Earth diorama.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Vector2, type Group, type MeshStandardMaterial, type Texture } from 'three';
import { MATERIALS, PALETTE } from '../../../../../scene/look';
import { Table } from '../../../../../scene/table/Table';
import { bakeSurface } from '../../../../../scene/textures/bakeSurface';
import { WALNUT } from '../../../../../scene/textures/surfaces';
import { BASE_RADIUS, TABLE_Y } from '../../../layout';
import { buildContactShade, buildPlate, buildRim } from '../../ground/groundGeometry';
import { BRASS_PLATE } from '../../ground/groundSurfaces';
import { applyGroundWipe, type GroundWipeUniforms } from '../groundWipe';
import { createDustDevil, createMarsDust } from './marsAtmosphere';
import { buildMarsEdge, buildMarsRocks, buildMarsSurface } from './marsGeometry';
import { createMarsRover } from './marsRover';
import { MarsSky } from './MarsSky';
import { MARS_BUMPS, MARS_EDGE_LAYERS, MARS_GROUND_PAINT, MARS_ROCK_SURFACE } from './marsSurfaces';

/** Same brass plate angle as on Earth. */
const PLATE_ANGLE = 0.1;
/** Same darker rim tint as on Earth so the base stands out from the table. */
const RIM_TINT = '#c9b0a0';
/** Bump scales matching the Mars terrain, sedimentary rock, and shared rim/plate. */
const BUMPS = {
  mars: new Vector2(1.35, 1.35),
  rock: new Vector2(1.15, 1.15),
  wood: new Vector2(0.6, 0.6),
  plate: new Vector2(1.0, 1.0),
} as const;

/** Repeats a baked texture evenly in both axes. */
function repeated(texture: Texture, count: number): Texture {
  texture.repeat.set(count, count);
  return texture;
}

/** Bakes (once per renderer) all textures used by MarsPlace. Shared textures must not be disposed. */
function bakeMars(gl: Parameters<typeof bakeSurface>[0]) {
  return {
    ground: bakeSurface(gl, MARS_GROUND_PAINT, 'map'),
    bumps: repeated(bakeSurface(gl, MARS_BUMPS, 'normalMap'), (BASE_RADIUS * 2) / MARS_BUMPS.size[0]),
    rock: bakeSurface(gl, MARS_ROCK_SURFACE, 'map'),
    rockNormal: bakeSurface(gl, MARS_ROCK_SURFACE, 'normalMap'),
    rockRoughness: bakeSurface(gl, MARS_ROCK_SURFACE, 'roughnessMap'),
    edge: bakeSurface(gl, MARS_EDGE_LAYERS, 'map'),
    edgeNormal: bakeSurface(gl, MARS_EDGE_LAYERS, 'normalMap'),
    wood: bakeSurface(gl, WALNUT, 'map'),
    woodNormal: bakeSurface(gl, WALNUT, 'normalMap'),
    woodRoughness: bakeSurface(gl, WALNUT, 'roughnessMap'),
    plate: bakeSurface(gl, BRASS_PLATE, 'map'),
    plateNormal: bakeSurface(gl, BRASS_PLATE, 'normalMap'),
    plateRoughness: bakeSurface(gl, BRASS_PLATE, 'roughnessMap'),
  };
}

export interface MarsPlaceProps {
  /** Optional fixed time in seconds for deterministic captures and tests. */
  atSeconds?: number;
  /** Whether to render the shared walnut table (disabled when PlaceStage renders one static table). */
  table?: boolean;
  /** Whether to render the rim, brass plate, and contact shade (disabled when PlaceStage renders one shared base). */
  baseParts?: boolean;
  /** Optional radial ground wipe uniforms for clean transitions. */
  wipe?: GroundWipeUniforms;
  /** Optional fold scale ref for primary prop (rover). */
  primaryScaleRef?: RefObject<number>;
  /** Optional fold scale ref for secondary props (rocks). */
  secondaryScaleRef?: RefObject<number>;
  /** Optional opacity ref for drifting dust and the distant dust devil. */
  airOpacityRef?: RefObject<number>;
  /** Optional opacity ref for the Mars sky dome. */
  skyOpacityRef?: RefObject<number>;
  /** Optional renderOrder offset for the Mars sky when cross-fading over another sky. */
  skyOrderOffset?: number;
}

/** Complete Mars environment around the Galileo drop rig. */
export function MarsPlace({
  atSeconds,
  table = true,
  baseParts = true,
  wipe,
  primaryScaleRef,
  secondaryScaleRef,
  airOpacityRef,
  skyOpacityRef,
  skyOrderOffset = 0,
}: MarsPlaceProps) {
  const gl = useThree((state) => state.gl);
  const width = useThree((state) => state.size.width);
  const detailed = width >= 700;

  const textures = useMemo(() => bakeMars(gl), [gl]);
  const shapes = useMemo(() => ({
    surface: buildMarsSurface(detailed),
    edge: buildMarsEdge(detailed),
    rocks: buildMarsRocks(detailed),
    rim: buildRim(detailed ? 128 : 64),
    plate: buildPlate(PLATE_ANGLE, detailed ? 28 : 16),
    shade: buildContactShade(detailed ? 96 : 48),
  }), [detailed]);

  const rover = useMemo(() => createMarsRover(detailed), [detailed]);
  const dustDevil = useMemo(() => createDustDevil(detailed), [detailed]);
  const dust = useMemo(() => createMarsDust(detailed), [detailed]);

  const elapsed = useRef(0);
  const primaryGroupRef = useRef<Group>(null);
  const secondaryGroupRef = useRef<Group>(null);
  const airGroupRef = useRef<Group>(null);
  const surfaceMatRef = useRef<MeshStandardMaterial>(null);
  const edgeMatRef = useRef<MeshStandardMaterial>(null);

  useEffect(() => {
    if (!wipe) return;
    if (surfaceMatRef.current) applyGroundWipe(surfaceMatRef.current, wipe);
    if (edgeMatRef.current) applyGroundWipe(edgeMatRef.current, wipe);
  }, [wipe]);

  useEffect(() => () => {
    Object.values(shapes).forEach((s) => s.dispose());
  }, [shapes]);

  useEffect(() => () => {
    rover.dispose();
    dustDevil.dispose();
    dust.dispose();
  }, [rover, dustDevil, dust]);

  useFrame((_, delta) => {
    elapsed.current += Math.min(delta, 0.1);
    const t = atSeconds ?? elapsed.current;
    rover.update(t);
    dustDevil.update(t);
    dust.update(t);

    const pScale = primaryScaleRef?.current ?? 1;
    if (primaryGroupRef.current) {
      primaryGroupRef.current.visible = pScale > 0.005;
      primaryGroupRef.current.scale.set(1, Math.max(0.001, pScale), 1);
    }
    const sScale = secondaryScaleRef?.current ?? 1;
    if (secondaryGroupRef.current) {
      secondaryGroupRef.current.visible = sScale > 0.005;
      secondaryGroupRef.current.scale.set(1, Math.max(0.001, sScale), 1);
    }
    const air = airOpacityRef?.current ?? 1;
    if (airGroupRef.current) airGroupRef.current.visible = air > 0.02;
  });

  return (
    <group name="mars-place">
      <MarsSky opacityRef={skyOpacityRef} renderOrderOffset={skyOrderOffset} />

      {/* Undulating rust-red terrain (flat y = 0 under the rig and drop lane). */}
      <mesh name="mars-surface" geometry={shapes.surface} receiveShadow>
        <meshStandardMaterial
          ref={surfaceMatRef}
          color="#ffffff"
          map={textures.ground}
          normalMap={textures.bumps}
          normalScale={BUMPS.mars}
          roughness={0.94}
          metalness={0}
        />
      </mesh>

      {/* Stratified geological cut edge. */}
      <mesh name="mars-edge" geometry={shapes.edge} receiveShadow castShadow>
        <meshStandardMaterial
          ref={edgeMatRef}
          color="#ffffff"
          map={textures.edge}
          normalMap={textures.edgeNormal}
          roughness={0.92}
          metalness={0}
        />
      </mesh>

      {/* Layered mesas, outcrops, rubble, boulders, and pebbles (single merged draw call). */}
      <group ref={secondaryGroupRef} name="mars-secondary">
        <mesh name="mars-rocks" geometry={shapes.rocks} receiveShadow castShadow>
          <meshStandardMaterial
            color="#ffffff"
            vertexColors
            map={textures.rock}
            normalMap={textures.rockNormal}
            normalScale={BUMPS.rock}
            roughness={1}
            roughnessMap={textures.rockRoughness}
            metalness={0}
          />
        </mesh>
      </group>

      {/* Shared turned-wood rim, brass plate, contact shade, and walnut table. */}
      {baseParts && (
        <>
          <mesh name="mars-rim" geometry={shapes.rim} receiveShadow castShadow>
            <meshStandardMaterial
              {...MATERIALS.walnut}
              color={RIM_TINT}
              map={textures.wood}
              normalMap={textures.woodNormal}
              normalScale={BUMPS.wood}
              roughness={0.8}
              roughnessMap={textures.woodRoughness}
            />
          </mesh>
          <mesh name="mars-plate" geometry={shapes.plate} receiveShadow>
            <meshStandardMaterial
              {...MATERIALS.brass}
              color="#ffffff"
              map={textures.plate}
              normalMap={textures.plateNormal}
              normalScale={BUMPS.plate}
              roughness={1}
              roughnessMap={textures.plateRoughness}
            />
          </mesh>
          <mesh name="mars-contact-shade" geometry={shapes.shade}>
            <meshBasicMaterial
              color={PALETTE.walnutDark}
              vertexColors
              transparent
              depthWrite={false}
              polygonOffset
              polygonOffsetFactor={-1}
            />
          </mesh>
        </>
      )}
      {table && <Table topY={TABLE_Y} />}

      {/* Primary prop: miniature rover. */}
      <group ref={primaryGroupRef} name="mars-primary">
        <primitive object={rover.group} dispose={null} />
      </group>

      {/* Distant dust devil and drifting dust (never fold). */}
      <group ref={airGroupRef} name="mars-air">
        <primitive object={dustDevil.mesh} dispose={null} />
        <primitive object={dust.mesh} dispose={null} />
      </group>
    </group>
  );
}
