/**
 * The Moon diorama place: replaces tower, lawn, trees, clouds, birds and Earth sky.
 * Keeps the same round turned-wood base, engraved brass plate and walnut table,
 * topped with sculpted grey regolith, craters, boot prints, boulders, a small landing stage,
 * a folded rover, and a softly painted dark sky with warm stars and a slowly turning Earth.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Color, Euler, Matrix4, Quaternion, Vector2, Vector3, type Group, type InstancedMesh, type MeshStandardMaterial, type Texture } from 'three';
import { MATERIALS, PALETTE } from '../../../../../scene/look';
import { createRandom } from '../../../../../scene/random';
import { Table } from '../../../../../scene/table/Table';
import { bakeSurface } from '../../../../../scene/textures/bakeSurface';
import { WALNUT } from '../../../../../scene/textures/surfaces';
import { BASE_RADIUS, TABLE_Y } from '../../../layout';
import { buildContactShade, buildPlate, buildRim } from '../../ground/groundGeometry';
import { BRASS_PLATE } from '../../ground/groundSurfaces';
import { applyGroundWipe, type GroundWipeUniforms } from '../groundWipe';
import { buildLander } from './landerGeometry';
import { buildBootPrints, buildBoulderShape, buildMoonEdge, buildMoonSurface } from './moonGeometry';
import { LANDER, ROVER, moonBoulders, moonHeight } from './moonPlan';
import { MoonSky } from './MoonSky';
import { FOIL_SURFACE, MOON_COLORS, REGOLITH_BUMPS, REGOLITH_PAINT, ROCK_LAYERS } from './moonSurfaces';
import { buildRover } from './roverGeometry';

export interface MoonPlaceProps {
  /** Optional fixed time in seconds (drives Earth turn, foil glint and beacon lamp). */
  atSeconds?: number;
  /** Whether to render the shared walnut table (disabled when PlaceStage renders one static table). */
  table?: boolean;
  /** Whether to render the rim, brass plate, and contact shade (disabled when PlaceStage renders one shared base). */
  baseParts?: boolean;
  /** Optional radial ground wipe uniforms for clean transitions. */
  wipe?: GroundWipeUniforms;
  /** Optional fold scale ref for primary prop (lander). */
  primaryScaleRef?: RefObject<number>;
  /** Optional fold scale ref for secondary props (rover, boulders). */
  secondaryScaleRef?: RefObject<number>;
  /** Optional opacity ref for the Moon sky (dome). */
  skyOpacityRef?: RefObject<number>;
  /** Optional opacity ref for stars and the small Earth inside the Moon sky. */
  planetOpacityRef?: RefObject<number>;
  /** Optional renderOrder offset for the Moon sky when cross-fading over another sky. */
  skyOrderOffset?: number;
}

/** Plate angle matches the Earth diorama so the two bases align seamlessly during transitions. */
const PLATE_ANGLE = 0.1;
/** Slightly darker walnut rim tint to match the Earth Ground component. */
const RIM_TINT = '#c9b0a0';
/** Bump strengths for each lunar surface. */
const BUMPS = {
  regolith: new Vector2(1.05, 1.05),
  layers: new Vector2(0.9, 0.9),
  wood: new Vector2(0.6, 0.6),
  plate: new Vector2(1, 1),
} as const;

/** Repeats a tiling texture `count` times in both directions. */
function repeated(texture: Texture, count: number): Texture {
  texture.repeat.set(count, count);
  return texture;
}

/** Bakes (once per renderer) all procedural textures needed by the Moon place. */
function bakeMoonTextures(gl: Parameters<typeof bakeSurface>[0]) {
  return {
    regolith: bakeSurface(gl, REGOLITH_PAINT, 'map'),
    regolithNormal: repeated(
      bakeSurface(gl, REGOLITH_BUMPS, 'normalMap'),
      (BASE_RADIUS * 2) / REGOLITH_BUMPS.size[0],
    ),
    layers: bakeSurface(gl, ROCK_LAYERS, 'map'),
    layersNormal: bakeSurface(gl, ROCK_LAYERS, 'normalMap'),
    foil: {
      map: bakeSurface(gl, FOIL_SURFACE, 'map'),
      normalMap: bakeSurface(gl, FOIL_SURFACE, 'normalMap'),
      roughnessMap: bakeSurface(gl, FOIL_SURFACE, 'roughnessMap'),
    },
    wood: bakeSurface(gl, WALNUT, 'map'),
    woodNormal: bakeSurface(gl, WALNUT, 'normalMap'),
    woodRoughness: bakeSurface(gl, WALNUT, 'roughnessMap'),
    plate: bakeSurface(gl, BRASS_PLATE, 'map'),
    plateNormal: bakeSurface(gl, BRASS_PLATE, 'normalMap'),
    plateRoughness: bakeSurface(gl, BRASS_PLATE, 'roughnessMap'),
  };
}

/** Renders the complete Moon miniature on the walnut table with painted sky backdrop. */
export function MoonPlace({
  atSeconds,
  table = true,
  baseParts = true,
  wipe,
  primaryScaleRef,
  secondaryScaleRef,
  skyOpacityRef,
  planetOpacityRef,
  skyOrderOffset = 0,
}: MoonPlaceProps) {
  const gl = useThree((state) => state.gl);
  const width = useThree((state) => state.size.width);
  const compact = width < 700;
  const elapsedRef = useRef(0);
  const bouldersRef = useRef<InstancedMesh>(null);
  const primaryGroupRef = useRef<Group>(null);
  const secondaryGroupRef = useRef<Group>(null);
  const surfaceMatRef = useRef<MeshStandardMaterial>(null);
  const edgeMatRef = useRef<MeshStandardMaterial>(null);
  const bootsMatRef = useRef<MeshStandardMaterial>(null);

  const textures = useMemo(() => bakeMoonTextures(gl), [gl]);

  useEffect(() => {
    if (!wipe) return;
    if (surfaceMatRef.current) applyGroundWipe(surfaceMatRef.current, wipe);
    if (edgeMatRef.current) applyGroundWipe(edgeMatRef.current, wipe);
    if (bootsMatRef.current) applyGroundWipe(bootsMatRef.current, wipe);
  }, [wipe]);

  const shapes = useMemo(
    () => ({
      surface: buildMoonSurface(compact),
      edge: buildMoonEdge(compact),
      boots: buildBootPrints(),
      boulder: buildBoulderShape(71, compact ? 1 : 2),
      rim: buildRim(compact ? 84 : 128),
      plate: buildPlate(PLATE_ANGLE),
      shade: buildContactShade(compact ? 64 : 96),
    }),
    [compact],
  );

  const boulders = useMemo(() => moonBoulders(compact), [compact]);
  const lander = useMemo(() => buildLander(textures.foil), [textures.foil]);
  const rover = useMemo(() => buildRover(textures.foil), [textures.foil]);

  useEffect(() => {
    return () => {
      Object.values(shapes).forEach((s) => s.dispose());
    };
  }, [shapes]);

  useEffect(() => {
    return () => {
      lander.dispose();
      rover.dispose();
    };
  }, [lander, rover]);

  // Populate instanced boulder transforms and subtle muted rock tints once.
  useEffect(() => {
    const mesh = bouldersRef.current;
    if (!mesh) return;
    const rng = createRandom(1969);
    const matrix = new Matrix4();
    const pos = new Vector3();
    const quat = new Quaternion();
    const euler = new Euler();
    const scale = new Vector3();
    const color = new Color();

    boulders.forEach((b, i) => {
      const groundY = moonHeight(b.x, b.z);
      // Sink the rock slightly so it reads as settled into the dust, never floating.
      pos.set(b.x, groundY + b.radius * b.squash * 0.42, b.z);
      euler.set(b.tilt, b.yaw, b.tilt * 0.5);
      quat.setFromEuler(euler);
      scale.set(b.radius, b.radius * b.squash, b.radius * (0.85 + rng() * 0.3));
      matrix.compose(pos, quat, scale);
      mesh.setMatrixAt(i, matrix);

      const shade = 0.68 + rng() * 0.32;
      color.setRGB(shade, shade * 0.99, shade * 0.97);
      mesh.setColorAt(i, color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [boulders]);

  // Animate the blinking beacon lamp and the slow gold foil glint. No wind, nothing sways.
  useFrame((_, delta) => {
    elapsedRef.current += Math.min(delta, 0.1);
    lander.update(atSeconds ?? elapsedRef.current);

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
  });

  return (
    <group name="moon-place">
      <MoonSky
        atSeconds={atSeconds}
        compact={compact}
        opacityRef={skyOpacityRef}
        planetOpacityRef={planetOpacityRef}
        renderOrderOffset={skyOrderOffset}
      />

      {/* Sculpted grey regolith top surface */}
      <mesh geometry={shapes.surface} receiveShadow>
        <meshStandardMaterial
          ref={surfaceMatRef}
          color="#ffffff"
          map={textures.regolith}
          normalMap={textures.regolithNormal}
          normalScale={BUMPS.regolith}
          roughness={0.96}
          metalness={0}
        />
      </mesh>

      {/* Cut basalt and regolith rim wall */}
      <mesh geometry={shapes.edge} receiveShadow castShadow>
        <meshStandardMaterial
          ref={edgeMatRef}
          color="#ffffff"
          map={textures.layers}
          normalMap={textures.layersNormal}
          normalScale={BUMPS.layers}
          roughness={0.94}
          metalness={0}
        />
      </mesh>

      {/* Astronaut boot prints leading from the lander toward the drop lane */}
      <mesh geometry={shapes.boots} receiveShadow>
        <meshStandardMaterial
          ref={bootsMatRef}
          color={MOON_COLORS.regolithLight}
          vertexColors
          roughness={0.98}
          metalness={0}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* Secondary props fold slightly before/after the lander. */}
      <group ref={secondaryGroupRef} name="moon-secondary">
        {/* Instanced lunar boulders */}
        <instancedMesh
          ref={bouldersRef}
          args={[shapes.boulder, undefined, boulders.length]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#b4b1aa" roughness={0.92} metalness={0.02} />
        </instancedMesh>

        {/* Compact folded lunar rover */}
        <primitive
          object={rover.group}
          position={[ROVER.x, 0, ROVER.z]}
          rotation={[0, ROVER.yaw, 0]}
          dispose={null}
        />
      </group>

      {/* Primary prop: small Apollo-style landing stage */}
      <group ref={primaryGroupRef} name="moon-primary">
        <primitive
          object={lander.group}
          position={[LANDER.x, 0, LANDER.z]}
          rotation={[0, LANDER.yaw, 0]}
          dispose={null}
        />
      </group>

      {/* Same turned walnut rim, brass engraved plate, contact shade and table as Earth */}
      {baseParts && (
        <>
          <mesh geometry={shapes.rim} receiveShadow castShadow>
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
          <mesh geometry={shapes.plate} receiveShadow>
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
          <mesh geometry={shapes.shade}>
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
    </group>
  );
}
