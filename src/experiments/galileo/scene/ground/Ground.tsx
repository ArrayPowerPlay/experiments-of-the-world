/**
 * The diorama base on its table: soil and lawn surface, cut edge with soil layers, paving with two landing places,
 * turned-wood rim with a brass plate, and the shared wooden table. Seven draw calls, plus three for shadows. All shapes stand still.
 */
import { useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Vector2, type MeshStandardMaterial, type Texture } from 'three';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { bakeSurface } from '../../../../scene/textures/bakeSurface';
import { LIMESTONE, WALNUT } from '../../../../scene/textures/surfaces';
import { Table } from '../../../../scene/table/Table';
import { BASE_RADIUS, TABLE_Y } from '../../layout';
import { applyGroundWipe, type GroundWipeUniforms } from '../places/groundWipe';
import type { CloudShadowUniforms } from '../life/cloudShadows';
import {
  buildContactShade, buildPlate, buildRim, buildSoilEdge, buildSoilSurface, buildStones,
} from './groundGeometry';
import { BRASS_PLATE, EARTH_BUMPS, GROUND_PAINT, SOIL_LAYERS } from './groundSurfaces';
import { layPaving } from './pavingLayout';

/** Where the plate sits, as an angle from the front (+z) towards +x. */
const PLATE_ANGLE = 0.1;
/** The rim is darker than the table, so the base stands out. */
const RIM_TINT = '#c9b0a0';
/** Strength of the bumps. */
const BUMPS = {
  earth: new Vector2(0.9, 0.9),
  stone: new Vector2(1, 1),
  wood: new Vector2(0.6, 0.6),
  plate: new Vector2(1, 1),
} as const;

/** Makes a texture repeat `count` times in both directions and returns it. */
function repeated(texture: Texture, count: number): Texture {
  texture.repeat.set(count, count);
  return texture;
}

/** Bakes (once per renderer) all textures of the ground. */
function bakeGround(gl: Parameters<typeof bakeSurface>[0]) {
  return {
    paint: bakeSurface(gl, GROUND_PAINT, 'map'),
    earth: repeated(bakeSurface(gl, EARTH_BUMPS, 'normalMap'), (BASE_RADIUS * 2) / EARTH_BUMPS.size[0]),
    layers: bakeSurface(gl, SOIL_LAYERS, 'map'),
    layersNormal: bakeSurface(gl, SOIL_LAYERS, 'normalMap'),
    stone: bakeSurface(gl, LIMESTONE, 'map'),
    stoneNormal: bakeSurface(gl, LIMESTONE, 'normalMap'),
    wood: bakeSurface(gl, WALNUT, 'map'),
    woodNormal: bakeSurface(gl, WALNUT, 'normalMap'),
    woodRoughness: bakeSurface(gl, WALNUT, 'roughnessMap'),
    plate: bakeSurface(gl, BRASS_PLATE, 'map'),
    plateNormal: bakeSurface(gl, BRASS_PLATE, 'normalMap'),
    plateRoughness: bakeSurface(gl, BRASS_PLATE, 'roughnessMap'),
  };
}

/** Builds all shapes of the ground. */
function buildGround() {
  return {
    soil: buildSoilSurface(),
    edge: buildSoilEdge(),
    stones: buildStones(layPaving()),
    rim: buildRim(),
    plate: buildPlate(PLATE_ANGLE),
    shade: buildContactShade(),
  };
}

/** Diorama base, optional table, paving and soil. */
export function Ground({
  table = true,
  baseParts = true,
  wipe,
  cloudShadow,
}: {
  table?: boolean;
  baseParts?: boolean;
  wipe?: GroundWipeUniforms;
  cloudShadow?: CloudShadowUniforms;
}) {
  const gl = useThree((state) => state.gl);
  const textures = useMemo(() => bakeGround(gl), [gl]);
  const shapes = useMemo(() => buildGround(), []);
  const soilMatRef = useRef<MeshStandardMaterial>(null);
  const edgeMatRef = useRef<MeshStandardMaterial>(null);
  const stonesMatRef = useRef<MeshStandardMaterial>(null);

  useEffect(() => () => Object.values(shapes).forEach((shape) => shape.dispose()), [shapes]);

  useEffect(() => {
    if (!wipe) return;
    if (soilMatRef.current) applyGroundWipe(soilMatRef.current, wipe, cloudShadow);
    if (edgeMatRef.current) applyGroundWipe(edgeMatRef.current, wipe);
    if (stonesMatRef.current) applyGroundWipe(stonesMatRef.current, wipe, cloudShadow);
  }, [wipe, cloudShadow]);

  return (
    <group name="ground">
      <mesh geometry={shapes.soil} receiveShadow>
        <meshStandardMaterial
          ref={soilMatRef}
          {...MATERIALS.soil} color="#ffffff" map={textures.paint} normalMap={textures.earth} normalScale={BUMPS.earth}
        />
      </mesh>
      <mesh geometry={shapes.edge} receiveShadow castShadow>
        <meshStandardMaterial
          ref={edgeMatRef}
          {...MATERIALS.soil} color="#ffffff" map={textures.layers} normalMap={textures.layersNormal}
        />
      </mesh>
      <mesh geometry={shapes.stones} receiveShadow castShadow>
        <meshStandardMaterial
          ref={stonesMatRef}
          {...MATERIALS.paving} color="#ffffff" vertexColors map={textures.stone}
          normalMap={textures.stoneNormal} normalScale={BUMPS.stone}
        />
      </mesh>
      {baseParts && (
        <>
          <mesh geometry={shapes.rim} receiveShadow castShadow>
            <meshStandardMaterial
              {...MATERIALS.walnut} color={RIM_TINT} map={textures.wood} normalMap={textures.woodNormal} normalScale={BUMPS.wood}
              roughness={0.8} roughnessMap={textures.woodRoughness}
            />
          </mesh>
          <mesh geometry={shapes.plate} receiveShadow>
            <meshStandardMaterial
              {...MATERIALS.brass} color="#ffffff" map={textures.plate} normalMap={textures.plateNormal} normalScale={BUMPS.plate}
              roughness={1} roughnessMap={textures.plateRoughness}
            />
          </mesh>
          <mesh geometry={shapes.shade}>
            <meshBasicMaterial
              color={PALETTE.walnutDark} vertexColors transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1}
            />
          </mesh>
        </>
      )}
      {table && <Table topY={TABLE_Y} />}
    </group>
  );
}
