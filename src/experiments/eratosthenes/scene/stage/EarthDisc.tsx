/**
 * The whole Earth, cut through its middle, behind the slab. Two small sticks stand on top, as far apart as the cities; their dark
 * threads run straight down and meet in the middle. The golden slice between them is copied around until the circle is full, and
 * the medal in the middle counts. Rise and count come from `view.count`; the flat world sends the disc down into its box again.
 * The third city stands on it at its true 36 degrees, and the same parallel sunlight reaches every stick.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Color, MeshBasicMaterial, Vector2, type Group, type Mesh, type MeshStandardMaterial, type ShaderMaterial } from 'three';
import { useI18n } from '../../../../i18n';
import { MATERIALS, PALETTE } from '../../../../scene/look';
import { createSpring, resetSpring, stepSpring } from '../../../../scene/motion/spring';
import { bakeSurface } from '../../../../scene/textures/bakeSurface';
import { WALNUT } from '../../../../scene/textures/surfaces';
import { useEraFormat } from '../../hud/useEraFormat';
import { BACK_STAGE, EARTH_STADIA, THIRD_STADIA } from '../../layout';
import { eraStore } from '../../state/labStore';
import { ERA_TEXTS } from '../../texts';
import { prefersCalm, view } from '../hands/hands';
import { ANGLE_GOLD, RAY_GOLD } from '../sun/gold';
import { CountPlate } from './countPlate';
import { MEDAL, MINI_STICK, buildDisc } from './discShape';
import { EARTH_CUT } from './discSurface';
import { createSliceGeometry, createSliceMaterial } from './sliceMaterial';
import { countShown, poseSlices } from './slices';
import { discShift, discSide, discSunk, stageChange } from './stagePlace';

const { discCenter, discRadius: R, z: STAGE_Z } = BACK_STAGE;
/** Lab seconds from success to the full circle (checked against `countAt`), and how long the gleam then takes to go round. */
export const FULL_AFTER_S = 5.1;
const GLEAM_S = 1.4;
/** Softness of the walk to the other side of Alexandria's stick, real seconds. */
const SIDE_SMOOTH_S = 0.8;
/** Length of the small sun rays above the points of the sticks, and their radius. */
const RAY = { above: 0.42, radius: 0.014 } as const;
const BUMPS = { cut: new Vector2(0.9, 0.9), wood: new Vector2(0.6, 0.6) } as const;
const TURN = 2 * Math.PI;

/** Turn on the disc of a place so many stadia north of Syene. */
const turnOf = (stadia: number): number => (stadia / EARTH_STADIA) * TURN;

/** One small stick with its thread to the middle and its ray of sunlight: turns around the middle of the disc. */
function Place({ geometry, thread, wood, ink, light }: {
  geometry: Shapes['stick']; thread: Shapes['thread']; wood: MeshStandardMaterialProps; ink: MeshBasicMaterial; light: MeshBasicMaterial;
}) {
  return (
    <group>
      <mesh geometry={geometry} position={[0, R - 0.01, MINI_STICK.z]}><meshStandardMaterial {...wood} color="#ffffff" vertexColors /></mesh>
      <mesh geometry={thread} material={ink} position={[0, MEDAL.radius, MEDAL.z - 0.03]} scale-y={R - MEDAL.radius} />
      <mesh material={light} position={[0, R + MINI_STICK.height, MINI_STICK.z]}><cylinderGeometry args={[RAY.radius, RAY.radius, 1, 6]} /></mesh>
    </group>
  );
}
type Shapes = ReturnType<typeof buildDisc>;
type MeshStandardMaterialProps = Partial<Pick<MeshStandardMaterial, 'roughness' | 'metalness'>>;

/** Leads the ray through the point of a stick that leans by `lean`, from above down to the ground; both in the stick's own axes. */
function aimRay(ray: Mesh, lean: number, sunRad: number): void {
  const angle = sunRad - lean;
  const below = MINI_STICK.height / Math.max(0.3, Math.cos(angle));
  const length = RAY.above + below;
  const middle = (RAY.above - below) / 2;
  ray.rotation.z = angle;
  ray.scale.y = length;
  ray.position.x = -Math.sin(angle) * middle;
  ray.position.y = R + MINI_STICK.height + Math.cos(angle) * middle;
}

/** Gives the graphics card the slices of this moment, and the place of the gleam that goes round once when the circle is full. */
function showSlices(gold: ShaderMaterial, lean: number): void {
  const { count, readings } = view;
  const { pose, grown, wave } = gold.uniforms;
  poseSlices(pose!.value as Float32Array, count.slices, readings.slices, lean);
  grown!.value = Math.min(1, count.slices);
  const { countFromS } = eraStore.getState();
  const gleam = countFromS === null || prefersCalm() ? 1 : (eraStore.now() - countFromS - FULL_AFTER_S) / GLEAM_S;
  wave!.value = count.done && gleam < 1 ? -0.35 + 1.7 * gleam : -9;
}

/** Disc, slices, medal, sticks, cradle and the walnut box. */
export function EarthDisc() {
  const gl = useThree((state) => state.gl);
  const { pick } = useI18n();
  const format = useEraFormat();
  const stage = useRef<Group>(null);
  const places = useRef<Group>(null);
  const made = useMemo(() => ({
    shapes: buildDisc(), slices: createSliceGeometry(), gold: createSliceMaterial(), plate: new CountPlate(),
    ink: new MeshBasicMaterial({ color: new Color(ANGLE_GOLD.edge), toneMapped: false }),
    light: new MeshBasicMaterial({ color: new Color(RAY_GOLD.core), toneMapped: false, transparent: true, opacity: 0.9, depthWrite: false }),
  }), []);
  useEffect(() => () => {
    Object.values(made.shapes).forEach((shape) => shape.dispose());
    [made.slices, made.gold, made.plate, made.ink, made.light].forEach((part) => part.dispose());
  }, [made]);
  const textures = useMemo(() => ({
    cut: bakeSurface(gl, EARTH_CUT, 'map'), cutBumps: bakeSurface(gl, EARTH_CUT, 'normalMap'),
    wood: bakeSurface(gl, WALNUT, 'map'), woodBumps: bakeSurface(gl, WALNUT, 'normalMap'),
  }), [gl]);
  /** What moves, and the number last painted; changed in place. */
  const state = useRef({ side: createSpring(NaN), change: { disc: 1, board: 0, sun: 0, ink: 0 }, count: NaN, distance: NaN });
  // Another language: the medal is painted again.
  useEffect(() => { state.current.count = NaN; }, [format]);

  useFrame((_, deltaS) => {
    const group = stage.current;
    if (!group || !places.current) return;
    const { side, change } = state.current;
    const { count, readings, distanceStadia, third, flat } = view;
    stageChange(flat, change);
    const rise = count.rise * change.disc;
    const goal = discSide(distanceStadia);
    // Hidden or with less motion it is simply on the right side.
    if (rise === 0 || Number.isNaN(side.value) || prefersCalm()) resetSpring(side, goal);
    else if (side.value !== goal) stepSpring(side, goal, SIDE_SMOOTH_S, Math.min(deltaS, 0.1));
    group.visible = rise > 0;
    if (!group.visible) return;
    group.position.x = discCenter.x + discShift(side.value, third);
    group.position.y = discCenter.y - discSunk(rise);

    const lean = (readings.differenceDeg * Math.PI) / 180;
    showSlices(made.gold, lean);

    const sunRad = (view.sunAngleDeg * Math.PI) / 180;
    places.current.children.forEach((place, i) => {
      place.rotation.z = i === 0 ? 0 : i === 1 ? lean : turnOf(THIRD_STADIA);
      place.visible = i < 2 || third > 0.5;
      aimRay(place.children[2] as Mesh, place.rotation.z, sunRad);
    });

    const shown = countShown(count.slices, readings.slices, count.done);
    if (shown === state.current.count && distanceStadia === state.current.distance) return;
    state.current.count = shown;
    state.current.distance = distanceStadia;
    made.plate.write(shown === 0
      ? { count: '?', stadia: '', unit: '' }
      : {
        count: count.done ? format.slices(shown) : format.whole(shown),
        stadia: format.whole(count.done ? readings.circumferenceStadia : shown * distanceStadia),
        unit: pick(ERA_TEXTS.stadia).replace('{value}', '').trim(),
      });
  });

  const { shapes } = made;
  const wood = <meshStandardMaterial {...MATERIALS.walnut} color="#c9b0a0" map={textures.wood} normalMap={textures.woodBumps} normalScale={BUMPS.wood} />;
  return (
    <group position-z={STAGE_Z} dispose={null}>
      <mesh geometry={shapes.box} castShadow receiveShadow>{wood}</mesh>
      <mesh geometry={shapes.slot}><meshBasicMaterial color={PALETTE.walnutDark} /></mesh>
      <group ref={stage} visible={false} name="earth disc">
        <mesh geometry={shapes.body}><meshStandardMaterial {...MATERIALS.soil} color="#ffffff" vertexColors /></mesh>
        <mesh geometry={shapes.cut}>
          <meshStandardMaterial {...MATERIALS.soil} color="#ffffff" map={textures.cut} normalMap={textures.cutBumps} normalScale={BUMPS.cut} />
        </mesh>
        <mesh geometry={shapes.cradle}><meshStandardMaterial {...MATERIALS.brass} /></mesh>
        <mesh geometry={made.slices} material={made.gold} frustumCulled={false} />
        <mesh geometry={shapes.medal}><meshStandardMaterial {...MATERIALS.brass} color={PALETTE.brassDark} /></mesh>
        <mesh geometry={shapes.medalRim}><meshStandardMaterial {...MATERIALS.brass} /></mesh>
        <mesh geometry={shapes.medalFace}><meshBasicMaterial color="#fbf3e2" map={made.plate.texture} toneMapped={false} /></mesh>
        <group ref={places}>
          {['syene', 'alexandria', 'third'].map((id) => (
            <Place key={id} geometry={shapes.stick} thread={shapes.thread} wood={MATERIALS.woodDark} ink={made.ink} light={made.light} />
          ))}
        </group>
      </group>
    </group>
  );
}
